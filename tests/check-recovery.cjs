'use strict'
// Keyboard focus, saved work in two tabs, full storage and damaged records.
// Each scenario gets its own empty browser profile, so they can run together.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { lessonById } = require('../course/catalog.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const lab = base + 'practice.html#'
const focused = (p) =>
  p.evaluate(() => document.activeElement.tagName + ' ' + document.activeElement.innerText)
const onHeading = (p) =>
  p.waitForFunction(
    () => document.activeElement.tagName === 'H1' && document.activeElement.closest('main') !== null,
  )
// Stop writes without filling the disk quota. Reads keep working.
const full = (p, on) =>
  p.evaluate((on) => {
    window.realSetItem ??= Storage.prototype.setItem
    Storage.prototype.setItem = on
      ? () => {
          throw new DOMException('Full', 'QuotaExceededError')
        }
      : window.realSetItem
  }, on)

const scenarios = {
  async 'search and focus'(p) {
    await p.goto(base + '#path')
    await p.locator('.hero').waitFor()
    await p.keyboard.press('ControlOrMeta+k')
    await p.locator('dialog input:focus').waitFor()
    await p.keyboard.type('zzzz')
    await p.getByText('No matches. Try fewer words.').waitFor()
    await p.locator('dialog input').fill('react focus')
    await p.getByText(/^\d+ match(es)?$/).waitFor()
    await p.locator('dialog input').fill(lessonById['layout-minmax'].title)
    await p.getByText('1 match', { exact: true }).waitFor()
    await p.keyboard.press('Enter')
    await p.waitForURL('**/#learn/layout-minmax')
    await p.locator('dialog').waitFor({ state: 'detached' })
    await onHeading(p)
    await p.locator('.study footer a').last().click()
    await p.waitForURL((url) => !url.hash.endsWith('layout-minmax'))
    await onHeading(p)
    await p.goto(base + '#path')
    await p.locator('.pathSwitch').focus()
    await p.keyboard.press('Enter')
    await p.locator('dialog[open]').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('.pathSwitch:focus').waitFor()
    await p.keyboard.press('Enter')
    await p.locator('.pathOptions button').nth(1).click()
    await p.locator('.pathSwitch:focus').waitFor()
  },
  async 'long attempt history'(p) {
    await p.goto(base + '#path')
    await p.evaluate(() => {
      const now = Date.now()
      const events = Array.from({ length: 200 }, (_, i) => ({
        type: 'check',
        ok: i % 2 === 1,
        at: now - (200 - i) * 60000,
        draft: 'const attempt = ' + i,
        feedback: 'Attempt ' + i,
      }))
      const record = { visited: now, updated: now, draft: 'const result = 1', events }
      localStorage.setItem('waypoint.v1.js-quantity', JSON.stringify(record))
    })
    await p.goto('about:blank')
    await p.goto(base + '#learn/js-quantity')
    const attempts = p.locator('.attempts')
    await attempts.getByText('Attempt history (200)').waitFor()
    assert.equal(await attempts.locator('details').count(), 0, 'closed history builds nothing')
    await attempts.locator('summary').first().click()
    // The toggle event comes a moment after the click.
    await attempts.locator('details').nth(199).waitFor({ state: 'attached' })
    assert.equal(await attempts.locator('details').count(), 200)
    assert.equal(await attempts.locator('pre, .cm-editor').count(), 0, 'closed attempts build nothing')
    await attempts.locator('details summary').first().click()
    await attempts.getByText('Attempt 199').waitFor()
  },
  async 'two tabs on one exercise'(p) {
    const q = await p.context().newPage()
    q.setDefaultTimeout(8000)
    for (const [hash, box] of [
      ['drills/map', '#drills textarea'],
      ['interview', '#interview textarea'],
    ]) {
      await p.goto(lab + hash)
      await q.goto(lab + hash)
      await q.locator(box).first().waitFor()
      const answer = 'return "typed in the first tab"'
      await p.locator(box).first().fill(answer)
      await q.waitForFunction(
        ([box, answer]) => document.querySelector(box)?.value === answer,
        [box, answer],
      )
      await q
        .locator(box)
        .first()
        .fill(answer + ' ')
      await p.waitForFunction(
        ([box, answer]) => document.querySelector(box)?.value === answer,
        [box, answer + ' '],
      )
      await p.reload()
      assert.equal(await p.locator(box).first().inputValue(), answer + ' ', hash)
      await p.goto('about:blank')
      await q.goto('about:blank')
    }
  },
  async 'full storage'(p) {
    await p.goto(base + '#learn/js-quantity')
    await p.locator('.cm-content').waitFor()
    await full(p, true)
    await p.locator('.cm-content').fill('const result = 5')
    await p.locator('.warning').waitFor()
    await full(p, false)
    await p.locator('.cm-content').fill('const result = 6')
    await p.locator('.warning').waitFor({ state: 'detached' })
    await p.goto(lab + 'drills/map')
    const note = p.locator('#drillSave')
    const saved = await note.innerText()
    await full(p, true)
    await p.locator('#drills textarea').first().fill('return 1')
    await p.waitForFunction((saved) => document.querySelector('#drillSave').innerText !== saved, saved)
    await full(p, false)
    await p.locator('#drills textarea').first().fill('return 2')
    await p.waitForFunction((saved) => document.querySelector('#drillSave').innerText === saved, saved)
  },
  async 'damaged records'(p) {
    for (const value of ['{"done":5}', '{"drafts":7}', 'null', '[1]', '{bad']) {
      await p.goto(base + '#path')
      await p.evaluate((value) => localStorage.setItem('vanillajs-28-v1', value), value)
      for (const hash of ['refresher', 'drills/map', 'interview']) {
        await p.goto('about:blank')
        await p.goto(lab + hash)
        await p.locator('main h1:visible').first().waitFor()
      }
    }
    await p.goto(base + '#progress')
    await p
      .locator('input[type=file]')
      .setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('not json') })
    await p.getByText('This file isn’t a Waypoint backup.').waitFor()
  },
  async 'names and React messages'(p) {
    await p.goto(lab + 'practice')
    await p.locator('#choose').waitFor({ state: 'attached' })
    assert.equal(await p.locator('#choose').getAttribute('aria-label'), 'Exercise')
    assert.match(await p.locator('.brand').getAttribute('aria-label'), /^Local Waypoint v\d/)
    await p.goto(base + '#learn/react-submit')
    await p
      .locator('.cm-content')
      .fill('function App() {\n  return <Missing />\n}\nconst Missing = undefined')
    await p.locator('.actionRow .primary').click()
    await p.locator('.miss').waitFor()
    assert.doesNotMatch(await p.locator('.miss').innerText(), /Minified|https?:/)
  },
}

async function test() {
  const browser = await engine.launch()
  try {
    const results = await Promise.allSettled(
      Object.entries(scenarios).map(async ([name, run]) => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 860 } })
        const p = await context.newPage()
        p.setDefaultTimeout(8000)
        const errors = []
        p.on('pageerror', (e) => errors.push(e.message))
        try {
          await run(p)
          assert.deepEqual(errors, [])
        } catch (e) {
          e.message =
            name + ' (focus on ' + (await focused(p).catch(() => '?')).slice(0, 60) + '): ' + e.message
          throw e
        }
        console.log('PASS ' + name)
      }),
    )
    const failed = results.filter((r) => r.status === 'rejected')
    for (const r of failed) console.error(r.reason)
    assert.equal(failed.length, 0, failed.length + ' scenarios failed')
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
