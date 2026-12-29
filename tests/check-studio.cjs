'use strict'
// The playground, both games, micro tests, careers and page layout in a browser.
// Each scenario gets its own empty browser profile, so they can run together.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { lessons } = require('../course/catalog.js')
const { templates } = require('../course/pens.js')
const { levels } = require('../course/arcade-levels.js')
const { questions } = require('../course/quiz.js')
const { roles } = require('../course/careers-data.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const saved = (p, name) => p.evaluate((k) => JSON.parse(localStorage.getItem('waypoint.v1.app:' + k)), name)
const write = async (p, text) => {
  await p.locator('.benchCode .cm-content').fill(text)
}
const lines = (p) => p.locator('.consoleLines')

const scenarios = {
  async 'playground cannot reach the app'(p) {
    await p.goto(base + '#playground')
    await p.evaluate(() => localStorage.setItem('waypoint.v1.canary', 'safe'))
    const requests = []
    p.on('response', (r) => /example\.com/.test(r.url()) && requests.push(r.url()))
    await p.getByRole('switch', { name: 'Auto-run' }).uncheck()
    await p.getByRole('tab', { name: 'JS' }).click()
    await write(
      p,
      `const attempt = async (name, f) => { try { await f(); console.log(name + ' worked') } catch { console.log(name + ' blocked') } }
await attempt('storage', () => localStorage.setItem('waypoint.v1.canary', 'gone'))
await attempt('parent', () => parent.document.body.remove())
await attempt('parent storage', () => parent.localStorage.clear())
await attempt('top', () => { top.location.href = 'https://example.com/' })
await attempt('fetch', () => fetch('https://example.com/'))
await attempt('cookie', () => { document.cookie = 'a=1' })
parent.postMessage({ pen: 'guess', type: 'log', text: 'spoofed' }, '*')
new Image().src = 'https://example.com/x.png'
console.log('end')`,
    )
    await p.getByRole('button', { name: 'Run', exact: true }).click()
    await lines(p).getByText('end', { exact: true }).waitFor()
    const text = await lines(p).innerText()
    for (const name of ['storage', 'parent', 'parent storage', 'top', 'fetch', 'cookie'])
      assert.ok(text.includes(name + ' blocked'), name + '\n' + text)
    assert.ok(!text.includes('spoofed'))
    assert.deepEqual(requests, [])
    assert.equal(await p.evaluate(() => localStorage.getItem('waypoint.v1.canary')), 'safe')
    assert.ok(p.url().startsWith(base))
  },
  async 'playground stops endless loops and shows errors'(p) {
    await p.goto(base + '#playground')
    await p.getByRole('tab', { name: 'JS' }).click()
    await write(p, 'let n = 0\nwhile (true) n++')
    await lines(p).locator('.error').first().waitFor({ timeout: 15000 })
    await write(p, "const list = [1, 2]\nconsole.log(list, { a: 1 }, 'ok')\nmissing()")
    await lines(p)
      .getByText(/missing/)
      .first()
      .waitFor()
    await write(p, 'const total = 20 + 22')
    await p.waitForTimeout(900)
    const ask = p.getByLabel('Run a line of code')
    await ask.fill('total / 2')
    await ask.press('Enter')
    await lines(p).locator('.answer', { hasText: '21' }).waitFor()
    await ask.press('ArrowUp')
    assert.equal(await ask.inputValue(), 'total / 2')
  },
  async 'every template runs and pens are kept'(p) {
    for (const t of templates) {
      await p.goto(base + '#playground/new/' + t.id)
      await p.reload()
      await p.waitForTimeout(1100)
      assert.equal(await lines(p).locator('.error').count(), 0, t.id + ' ' + (await lines(p).innerText()))
    }
    await p.goto(base + '#playground')
    await p.getByLabel('Pen name').fill('Keep me')
    await p.getByRole('tab', { name: 'CSS' }).click()
    await write(p, 'body { color: tomato }')
    await p.waitForTimeout(700)
    await p.reload()
    assert.equal(await p.getByLabel('Pen name').inputValue(), 'Keep me')
    await p.getByRole('tab', { name: 'CSS' }).click()
    assert.match(await p.locator('.benchCode .cm-content').innerText(), /tomato/)
    await p.getByRole('button', { name: 'Pens' }).click()
    const count = await p.locator('.penRow').count()
    await p
      .getByRole('button', { name: /^Delete/ })
      .first()
      .click()
    assert.equal(await p.locator('.penRow').count(), count - 1)
    await p.getByRole('button', { name: 'Undo' }).click()
    assert.equal(await p.locator('.penRow').count(), count)
    // Work from a lesson opens as its own pen.
    await p.goto(base + '#playground/new/js-quantity')
    await p.reload()
    assert.match(await p.locator('.benchCode .cm-content').innerText(), /\w/)
  },
  async 'arcade level in relaxed mode'(p) {
    await p.goto(base + '#arcade')
    await p.getByRole('switch', { name: /Relaxed/ }).check()
    const level = levels[0]
    await p.goto(base + '#arcade/' + level.id)
    await p.getByRole('button', { name: 'Launch' }).click()
    for (let i = 0; i < 6; i++) {
      const texts = await p.locator('.calmField .comet').allTextContents()
      const q = level.blast.find((b) => b.options.every((o) => texts.includes(o)))
      await p
        .locator('.calmField .comet')
        .and(p.getByText(q.options[0], { exact: true }))
        .click()
      await p.locator('.verdict.yes').waitFor()
      await p.locator('.verdict').waitFor({ state: 'detached' })
    }
    for (const t of level.build.tokens)
      await p
        .locator('.calmField .comet:enabled')
        .getByText(t, { exact: true })
        .or(p.locator('.calmField .comet:enabled').and(p.getByText(t, { exact: true })))
        .first()
        .click()
    await p.locator('.bossCode button').nth(level.boss.bug).click()
    await p
      .locator('.fixes .comet')
      .and(p.getByText(level.boss.fixes[0].trim(), { exact: true }))
      .click()
    await p.locator('.arcadeEnd').waitFor()
    assert.equal((await saved(p, 'arcade')).levels[level.id], 3)
  },
  async 'arcade level with the ship'(p) {
    await p.addInitScript(() => {
      if (top === self) Math.random = () => 0.9999
    })
    const level = levels[2]
    await p.goto(base + '#arcade/' + level.id)
    await p.getByRole('button', { name: 'Launch' }).click()
    for (let i = 0; i < 6; i++) {
      await p.waitForTimeout(150)
      await p.keyboard.press('1')
      await p.locator('.verdict.yes').waitFor()
      await p.locator('.verdict').waitFor({ state: 'detached' })
    }
    await p.keyboard.press('p')
    await p.getByRole('button', { name: 'Resume' }).last().click()
    // A slow computer flies slower, so wait for each hit and not for a fixed time.
    const built = p.locator('.snippet.built')
    for (let i = 0; i < level.build.tokens.length; i++) {
      const before = await built.innerText()
      await p.keyboard.press('1')
      await p.waitForFunction((text) => document.querySelector('.built')?.innerText !== text, before)
    }
    await p.locator('.bossCode').waitFor()
  },
  async 'company keeps its week after a reload'(p) {
    await p.goto(base + '#company')
    await p.getByLabel('Company name').fill('Paper Boat')
    await p.getByRole('button', { name: 'Open the doors' }).click()
    for (let i = 0; i < 40; i++) {
      const dialog = p.locator('dialog.deskDialog')
      if (await dialog.count()) await dialog.locator('.optionRow, .btn.primary').first().click()
      else if ((await saved(p, 'company')).game.week >= 6) break
      else await p.getByRole('button', { name: 'Next week' }).click()
      await p.waitForTimeout(40)
    }
    const { game } = await saved(p, 'company')
    assert.ok(game.week >= 6 && game.decisions.length > 0)
    await p.reload()
    await p.locator('.week1').waitFor()
    assert.match(await p.locator('.week1').innerText(), new RegExp('week ' + game.week + '$'))
    // A damaged game starts over instead of breaking the page.
    await p.evaluate(() =>
      localStorage.setItem('waypoint.v1.app:company', '{"game":{"v":1,"team":[]},"at":1}'),
    )
    await p.reload()
    await p.getByRole('button', { name: 'Open the doors' }).waitFor()
  },
  async 'micro test repeats what was missed'(p) {
    await p.goto(base + '#quick/test/js')
    let wrong = 0
    for (let i = 0; i < 20 && (await p.locator('.quizBody').count()); i++) {
      const ask = await p.locator('.quizBody .ask').innerText()
      const options = await p.locator('.quickChoices button > span:last-child').allInnerTexts()
      const q = questions.find(
        (v) =>
          v.unit === 'js' &&
          ask.includes(v.ask.replaceAll('`', '')) &&
          v.options.every((o) => options.some((x) => x.trim() === o.replaceAll('`', ''))),
      )
      assert.ok(q, ask)
      const right = options.findIndex((o) => o.trim() === q.options[0].replaceAll('`', ''))
      await p
        .locator('.quickChoices button')
        .nth(wrong ? right : (right + 1) % options.length)
        .click()
      wrong = 1
      await p.locator('.quizNext .btn.primary').click()
      await p.waitForTimeout(60)
    }
    await p.locator('.bigScore').waitFor()
    const { cards, runs } = await saved(p, 'quick')
    assert.equal(runs.length, 1)
    assert.equal(runs[0].right, runs[0].total - 1)
    assert.equal(Object.keys(cards).length, runs[0].total)
  },
  async 'pages fit from 320 to 1440 pixels'(p) {
    const routes = [
      'path',
      'how',
      'quick',
      'quick/check',
      'quick/test/vercel',
      'quick/cram/vercel',
      'play',
      'arcade',
      'arcade/react-1',
      'company',
      'careers',
      'careers/sources',
      'progress',
      'saved',
      'playground',
      'learn/sql-filter',
      'learn/hr-structured',
      'learn/tsc-shapes',
      'learn/hr-round',
      ...roles.map((r) => 'careers/' + r.id),
    ]
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      for (const route of routes) {
        await p.goto(base + '#' + route)
        await p.locator('main h1').waitFor({ state: 'attached' })
        const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(wide <= 0, `${route} is ${wide} px too wide at ${width}`)
      }
    }
    // Unknown addresses lead somewhere useful.
    for (const route of [
      'learn/nope',
      'arcade/nope',
      'careers/nope',
      'quick/test/nope',
      'playground/nope',
      'x/y',
    ])
      (await p.goto(base + '#' + route), await p.locator('main h1').waitFor({ state: 'attached' }))
  },
}
async function main() {
  assert.ok(lessons.length)
  const browser = await engine.launch()
  let failed = 0
  try {
    await Promise.all(
      Object.entries(scenarios).map(async ([name, scenario]) => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
        const p = await context.newPage()
        p.setDefaultTimeout(9000)
        const errors = []
        p.on('pageerror', (e) => errors.push(e.message))
        try {
          await scenario(p)
          assert.deepEqual(errors, [])
          console.log('PASS ' + name)
        } catch (e) {
          failed++
          console.error('FAIL ' + name + '\n' + e.message.slice(0, 900) + '\n' + errors.join('\n'))
        }
        await context.close()
      }),
    )
  } finally {
    await browser.close()
  }
  if (failed) process.exitCode = 1
}
main()
