'use strict'
const assert = require('node:assert/strict')
const { paths, lessonById } = require('../course/catalog.js')
const { name, version } = require('../scripts/build.cjs')
const { chromium, webkit } = require('playwright')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const button = (p, name) => p.getByRole('button', { name, exact: true })
const pick = async (p, n) => {
  await p.locator('.pathSwitch').click()
  await p.locator('.pathOptions button').nth(n).click()
  await p.getByRole('heading', { name: paths[n].title, exact: true }).waitFor()
}
async function test() {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ viewport: { width: 1350, height: 900 } })
    p.setDefaultTimeout(8000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(base + '#path')
    await p.locator('.identity').waitFor()
    assert.equal(await p.locator('.identity').textContent(), name + 'v' + version)
    for (const [i, path] of paths.entries()) {
      await pick(p, i)
      assert.equal(await p.locator('.unit').count(), path.modules.length)
      assert.equal(await p.locator('.hero .primary').getAttribute('href'), '#learn/' + path.lessons[0].id)
      await p.reload()
      await p.getByRole('heading', { name: path.title, exact: true }).waitFor()
      assert.equal(await p.locator('.unit').count(), path.modules.length)
    }
    await p.goto(base + '#progress')
    await p.locator('.weekrow').waitFor()
    const heights = await p.evaluate(() =>
      [...document.querySelectorAll('.weekrow i')].map((e) => Math.round(e.getBoundingClientRect().top)),
    )
    assert.equal(heights.length, 7)
    assert.equal(new Set(heights).size, 1, 'the seven days stand in one row')
    await p.goto(base + '#learn/team-plan')
    const lesson = lessonById['team-plan']
    for (const c of lesson.cards) await p.getByLabel('Move ' + c.id).selectOption('1')
    await button(p, 'Check board').click()
    await p.locator('.miss').waitFor()
    assert.match(await p.locator('.miss').textContent(), /points/)
    for (const c of lesson.cards) await p.getByLabel('Move ' + c.id).selectOption(String(c.to))
    await button(p, 'Check board').click()
    await p.locator('.success').waitFor()
    await p.getByLabel('Your response').fill('Keep two points for support')
    await p.reload()
    await p.locator('.success').waitFor()
    assert.equal(await p.getByLabel('Your response').inputValue(), 'Keep two points for support')
    await p.goto(base + '#path')
    await pick(p, 4)
    assert.match(
      await p.locator('.measure').innerText(),
      new RegExp('1\\s*/\\s*' + paths[4].lessons.length + ' lessons'),
    )
    await p.goto(base + '#learn/team-close')
    await p.locator('.study footer a').last().click()
    await p.waitForURL('**/#learn/quality-conflict')
    await p.goto(base + '#learn/studio-dialog')
    await p.locator('.cm-content').fill(lessonById['studio-dialog'].solution)
    const frame = p.frameLocator('iframe[title="Live preview"]')
    await frame.locator('dialog[aria-labelledby]').waitFor({ state: 'attached' })
    await frame.getByText('Preview', { exact: true }).click()
    await frame.getByText('Cancel', { exact: true }).waitFor()
    assert.equal(await frame.locator('body').evaluate(() => document.activeElement.id), 'cancel')
    await p.keyboard.press('Escape')
    await frame.locator('dialog').waitFor({ state: 'hidden' })
    await frame.locator('#launch:focus').waitFor()
    await p.goto(base + '#learn/studio-status')
    await p.locator('.cm-content').fill(lessonById['studio-status'].solution)
    await frame.getByRole('status').waitFor()
    await frame.getByRole('button', { name: 'Save' }).focus()
    await p.keyboard.press('Enter')
    await frame.getByText('1 saved', { exact: true }).waitFor()
    await frame.locator('button:focus').waitFor()
    // Safari slows down timers in frames outside the window, so checks ran out of time there.
    const checks = await p.locator('iframe[title="Exercise checks"]').boundingBox()
    assert.ok(checks.x >= 0 && checks.x < 1320 && checks.y >= 0 && checks.y < 850, 'checks run in view')
    await p.goto(base + '#path')
    await button(p, 'Settings').click()
    await p.locator('dialog .version').waitFor()
    await button(p, 'Use light mode').click()
    await button(p, 'Close').click()
    await p.reload()
    assert.equal(await p.locator('html').getAttribute('data-theme'), 'light')
    for (const width of [320, 375, 390, 768, 820, 941, 1000, 1101, 1280]) {
      await p.setViewportSize({ width, height: 820 })
      await p.goto(base + '#path')
      await p.locator('.pathSwitch').click()
      assert.ok(
        await p.evaluate(
          () =>
            document.querySelector('dialog').scrollWidth <=
            document.querySelector('dialog').clientWidth + 1,
        ),
        'picker ' + width,
      )
      await button(p, 'Close').click()
      await button(p, 'Ask tutor').click()
      assert.ok(
        await p.evaluate(
          () =>
            document.querySelector('dialog').scrollWidth <=
            document.querySelector('dialog').clientWidth + 1,
        ),
        'tutor ' + width,
      )
      await button(p, 'Close').click()
      for (const hash of ['#path', 'practice.html#refresher', 'practice.html#drills/map']) {
        await p.goto(base + hash)
        await p.locator('header').waitFor()
        await p.evaluate(() => document.fonts.ready)
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(overflow <= 1, 'Overflow on ' + width + ' ' + hash + ' by ' + overflow + 'px')
      }
    }
    assert.deepEqual(errors, [])
    console.log(
      'PASS path selection, role-specific order, board decisions, keyboard focus, theme, dialogs and navigation',
    )
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
