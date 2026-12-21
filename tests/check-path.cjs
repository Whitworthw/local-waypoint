'use strict'
// Run against an owned development preview with a throwaway browser context.
const { chromium, webkit } = require('playwright')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const { units: modules, lessons } = require('../course/catalog.js')
const at = async (page, hash) => {
  await page.goto(base + '#' + hash)
  await page.waitForSelector('h1')
}
const button = (p, name) => p.getByRole('button', { name, exact: true })
const full = process.argv.includes('--all')
const isWebkit = process.argv.includes('--webkit')
const url = (l) => 'learn/' + l.id
const run = async () => {
  const browser = await (isWebkit ? webkit : chromium).launch(
    isWebkit || !process.env.TEST_BROWSER ? {} : { executablePath: process.env.TEST_BROWSER },
  )
  try {
    const context = await browser.newContext({ viewport: { width: 1320, height: 850 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error('PAGE ERROR', e.message)
    })
    page.setDefaultTimeout(6000)
    await at(page, 'path')
    assert.equal(await page.locator('.unit').count(), modules.length)
    assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length)
    const list = full ? lessons : modules.map((m) => m.lessons[0])
    console.log('Testing', list.length, 'lessons')
    for (const l of list) {
      await at(page, url(l))
      await page.getByRole('heading', { name: l.title, exact: true }).waitFor()
      try {
        if (l.mode === 'board') {
          await button(page, 'Check board').click()
          await page.waitForSelector('.miss')
          for (const card of l.cards)
            await page.getByLabel('Move ' + card.id, { exact: true }).selectOption(String(card.to))
          await page.reload()
          await button(page, 'Check board').click()
        } else if (l.mode === 'round') {
          await button(page, 'Finish round').click()
          await page.waitForSelector('.miss')
          const questions = page.locator('.round > li')
          for (const [i, prompt] of l.prompts.entries()) {
            const question = questions.nth(i)
            await question.locator('textarea').fill('Notes ' + i)
            await question.getByRole('button', { name: 'Score it' }).click()
            // The last answer starts with too few points, which must not pass.
            const enough = Math.ceil(prompt.points.length / 2)
            const last = i === l.prompts.length - 1
            for (let n = 0; n < enough - (last ? 1 : 0); n++)
              await question.locator('input[type=checkbox]').nth(n).check()
          }
          await button(page, 'Finish round').click()
          await page.locator('.miss').getByText('cover at least half', { exact: false }).waitFor()
          await page.reload()
          await questions.last().locator('input[type=checkbox]').last().check()
          assert.equal(await questions.first().locator('textarea').inputValue(), 'Notes 0')
          await button(page, 'Finish round').click()
        } else if (l.mode === 'choice') {
          const choices = page.locator('.choices button')
          await choices.nth((l.correct + 1) % l.choices.length).click()
          await button(page, 'Check answer').click()
          await page.waitForSelector('.miss')
          await choices.nth(l.correct).click()
          await button(page, 'Check answer').click()
        } else {
          const code = page.locator('.cm-content')
          await code.waitFor()
          if (l.id === 'js-quantity') {
            await code.fill(l.starter + '\n// saved')
            await page.reload()
            await code.getByText('// saved').waitFor()
            await page.locator('.output').getByText('"21"').waitFor()
          }
          // An unfinished starter may throw. Only a finished exercise has to run without errors.
          const before = errors.length
          await page.locator('.actionRow .primary').click()
          await page.waitForSelector('.miss')
          errors.length = before
          await code.fill(l.solution)
          await page.locator('.actionRow .primary').click()
        }
        await page.waitForSelector('.success')
        if (l.id === 'js-quantity') {
          await page.locator('.actionRow .primary').click()
          await page.waitForSelector('.actionRow .primary:enabled')
          await button(page, 'Bookmark lesson').click()
          await button(page, 'Add note').click()
          await page.getByLabel('Lesson notes').fill('Keep zero')
          await button(page, 'Focus').click()
          await page.waitForSelector('.focused')
          await button(page, 'Exit focus').click()
        }
        console.log('PASS', l.id)
      } catch (e) {
        console.log(
          'FAIL',
          l.id,
          await page
            .locator('.exercise')
            .innerText()
            .catch(() => ''),
        )
        throw e
      }
    }
    await at(page, 'progress')
    await page.reload()
    const expected = list.length * 25 + (full ? modules.length * 75 : 0)
    await page.getByText(expected.toLocaleString('en-US') + ' XP earned', { exact: true }).waitFor()
    const backup = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Save backup').click(),
    ]).then((x) => x[0].path())
    const report = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Download report').click(),
    ]).then((x) => x[0].path())
    const data = JSON.parse(fs.readFileSync(report))
    assert.equal(data.count, list.length)
    assert.equal(data.xp, expected)
    assert.equal(data.details.length, list.length)
    const dest = await browser.newPage()
    dest.setDefaultTimeout(5000)
    await at(dest, 'progress')
    dest.on('dialog', (d) => d.accept())
    for (let i = 0; i < 2; i++) {
      await dest.locator('input[type=file]').setInputFiles(backup)
      await dest.getByText('Backup merged.', { exact: false }).waitFor()
      await dest.reload()
      await dest.getByText(expected.toLocaleString('en-US') + ' XP earned', { exact: true }).waitFor()
    }
    await at(dest, 'saved')
    await dest.getByText('Keep zero').waitFor()
    await at(dest, 'path')
    console.log('PASS backup, duplicate import, XP, saved notes and refresh')
    await dest.close()
    for (const width of [320, 390, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 })
      for (const h of [
        'path',
        'lab',
        'saved',
        'progress',
        'learn/js-quantity',
        'learn/board-release',
        'learn/ai-brief',
        'learn/team-plan',
        'learn/team-daily',
        'learn/layout-grid',
        'learn/ui-autocomplete',
        'learn/design-round',
        'learn/story-bank',
        'learn/case-sql',
      ]) {
        await at(page, h)
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(wide <= 1, 'Overflow at ' + width + ' ' + h + ' ' + wide)
      }
    }
    console.log('PASS responsive checks')
    for (const id of [
      'drills/map',
      'refresher',
      'interview',
      'cram',
      'report',
      'drills/uiClosures',
      'reference',
      'practice',
      'trace',
      'modern',
    ]) {
      await page.goto(base + 'practice.html#' + id)
      await page.waitForSelector('main>section:not([hidden])')
    }
    assert.deepEqual(errors, [])
    console.log('PASS practice tools')
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
