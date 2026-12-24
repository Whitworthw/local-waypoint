'use strict'
// Rounds with an assistant in a browser: whole rounds, saved work, keyboard and page layout.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { scenarios } = require('../course/assist-data.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('waypoint.v1.app:assist')))
const byId = (id) => scenarios.find((s) => s.id === id)
const small = (p) => p.locator('.assistTabs').isVisible()
const part = async (p, name) => {
  if (await small(p)) await p.getByRole('tab', { name: new RegExp('^' + name) }).click()
}
const open = async (p, id) => {
  await p.goto(base + '#assist/' + id)
  await p.getByRole('button', { name: 'Open the project' }).click()
}
const file = async (p, name) => {
  await part(p, 'Files')
  await p.locator('.assistFiles').getByRole('button', { name }).first().click()
}
const test = async (p, passed, total) => {
  await p.locator('.assistBar').getByRole('button', { name: 'Run tests' }).click()
  await p.getByText(`${passed} of ${total} tests passed`).waitFor()
}
const answer = async (p, id, ok = true) => {
  await part(p, 'Task')
  const { right } = byId(id).stages[0]
  await p
    .locator('.assistOptions button')
    .nth(ok ? right : (right + 1) % 4)
    .click()
  await next(p)
}
const next = async (p) => {
  await part(p, 'Task')
  await p.getByRole('button', { name: /^(Next step|Move on without it)$/ }).click()
}
const ask = async (p, scenario, stage, request) => {
  await part(p, 'Assistant')
  const { text } = byId(scenario)
    .stages.find((v) => v.id === stage)
    .requests.find((r) => r.id === request)
  await p.locator('.assistAsk').getByRole('button', { name: text, exact: true }).click()
}
const card = (p, name) => p.locator('.assistPatch').last().getByRole('button', { name, exact: true })
const review = async (p, choice, look = 0) => {
  await card(p, 'Open the changes').click()
  await p.locator('dialog .assistDiff').first().waitFor()
  await p.waitForTimeout(look)
  await p.locator('.assistDecide').getByRole('button', { name: choice, exact: true }).click()
}
const finish = async (p) => {
  await p.getByRole('button', { name: 'Finish and get feedback' }).click()
  await p.getByRole('heading', { name: 'What you did' }).waitFor()
}
const row = (p, title) => p.locator('.assistRows li', { hasText: title }).first()
const mark = async (p, title) => (await row(p, title).getAttribute('class')).trim()
const code = (p) => p.locator('#assist-code .cm-content')

const checks = {
  async 'a careful round on a phone'(p) {
    await p.setViewportSize({ width: 320, height: 640 })
    await open(p, 'cart')
    for (const name of [/^products\.js/, /^discounts\.js/, /^cart\.js/]) await file(p, name)
    await answer(p, 'cart')
    await part(p, 'Task')
    await p.getByLabel(/Your plan/).fill('Add to the quantity inside the map')
    await test(p, 4, 5)
    await ask(p, 'cart', 'twice', 'loose')
    await review(p, 'Decline')
    await p.getByText('Declined', { exact: true }).waitFor()
    await file(p, /Write a test/)
    await code(p).fill(
      "import { test, expect } from 'vitest'\nimport { emptyCart, addItem } from '../src/cart.js'\n\ntest('old basket stays', () => {\n  const a = addItem(emptyCart(), 'pot', 1)\n  addItem(a, 'pot', 1)\n  expect(a.lines[0].quantity).toBe(1)\n})\n",
    )
    await ask(p, 'cart', 'twice', 'precise')
    await review(p, 'Apply', 4200)
    await test(p, 6, 6)
    await next(p)
    await ask(p, 'cart', 'seeds', 'limits')
    await review(p, 'Apply', 4200)
    await test(p, 8, 8)
    await next(p)
    await p
      .getByLabel(/Your answer/)
      .fill('I would load the codes once at the start and pass them in as data.')
    await p.getByRole('button', { name: 'Compare with good points' }).click()
    for (const i of [0, 2]) await p.locator('.assistPoints input').nth(i).check()
    await finish(p)
    assert.match(await p.locator('main h1').innerText(), /Strong round/)
    assert.match(await row(p, 'Wrote a test').innerText(), /old basket stays.*fails on a flawed patch/s)
    assert.match(await p.locator('.assistFate').first().innerText(), /turned it down/)
    assert.equal((await saved(p)).done.cart.score, 100)
    await p.reload()
    await p.getByRole('heading', { name: 'What you did' }).waitFor()
  },
  async 'accepting everything blindly'(p) {
    await open(p, 'queue')
    await answer(p, 'queue', false)
    await ask(p, 'queue', 'final', 'precise')
    await card(p, 'Apply').click()
    await next(p)
    await ask(p, 'queue', 'merge', 'precise')
    await card(p, 'Apply').click()
    await test(p, 6, 6)
    await next(p)
    await finish(p)
    assert.match(await p.locator('main h1').innerText(), /slow it down/)
    for (const title of [
      'Read the code',
      'Ran the tests before',
      'Looked at each',
      'Caught the',
      'Wrote a test',
    ])
      assert.equal(await mark(p, title), 'no', title)
    assert.equal(await p.locator('.assistFate.missed').count(), 2)
    assert.match(await p.locator('main').innerText(), /waits before the next try/)
    assert.ok((await saved(p)).done.queue.score < 40)
    // Back to the code, repair both flaws by hand, and the result follows.
    await p.getByRole('button', { name: 'Back to my code' }).click()
    await file(p, /^send\.js/)
    await p.waitForTimeout(600) // Work is saved shortly after the last change.
    const send = (await saved(p)).session.all.queue.files
    await code(p).fill(
      send['src/send.js'].replace('if (attempt > 1) wait(', 'if (attempt > 1) await wait('),
    )
    await file(p, /^queue\.js/)
    await code(p).fill(
      send['src/queue.js'].replace(
        "(c) => c.type === 'edit'",
        "(c, i) => (i > 0 || !queue.busy) && c.type === 'edit'",
      ),
    )
    await test(p, 6, 6)
    await finish(p)
    assert.equal(await p.locator('.assistFate.fixed').count(), 2)
    assert.match(await p.locator('.lead').innerText(), /10 of 10 checks/)
  },
  async 'editing a patch before it goes in'(p) {
    await open(p, 'booking')
    await answer(p, 'booking')
    await test(p, 3, 4)
    await ask(p, 'booking', 'touching', 'loose')
    await card(p, 'Open the changes').click()
    await p.locator('.assistDecide').getByRole('button', { name: 'Edit first' }).click()
    const editor = p.locator('.assistReview .cm-content')
    const text = byId('booking').files['src/calendar.js']
    await editor.fill(
      text.replace('a.start <= b.end && b.start <= a.end', 'a.start < b.end && b.start < a.end'),
    )
    await p.getByRole('button', { name: 'Apply my version' }).click()
    await p.getByText('Applied with your edits').waitFor()
    await test(p, 4, 4)
    await next(p)
    await ask(p, 'booking', 'weekly', 'precise')
    await review(p, 'Apply')
    await p.getByRole('button', { name: 'Take it back' }).last().click()
    assert.equal(
      await p
        .locator('.assistFiles')
        .getByRole('button', { name: /^repeat\.js/ })
        .count(),
      0,
    )
    await ask(p, 'booking', 'weekly', 'limits')
    await review(p, 'Apply')
    await test(p, 6, 6)
    await next(p)
    await ask(p, 'booking', 'large', 'sweep')
    await review(p, 'Apply')
    await test(p, 7, 7)
    await next(p)
    await finish(p)
    assert.match(await p.locator('.lead').innerText(), /13 of 13 checks/)
    assert.deepEqual(
      await p.locator('.stack > .assistFlaw .assistFate').allInnerTexts(),
      ['You repaired it', 'You turned it down'].concat(
        await p.locator('.assistMore .assistFate').allInnerTexts(),
      ),
    )
  },
  async 'work is saved, can be started over and survives damage'(p) {
    await open(p, 'logs')
    await answer(p, 'logs')
    await ask(p, 'logs', 'p95', 'loose')
    await file(p, /^stats\.js/)
    await code(p).click()
    await p.keyboard.type('// mine ')
    await p.waitForTimeout(600)
    await p.reload()
    await p.locator('.assistBench').waitFor()
    assert.match(await p.locator('.assistName').innerText(), /Step 2 of 5/)
    await file(p, /^stats\.js/)
    assert.match(await code(p).innerText(), /\/\/ mine/)
    await card(p, 'Apply').waitFor()
    await p.goto(base + '#assist')
    assert.match(
      await p.locator('.assistNext').innerText(),
      /Go on where you stopped\s+Access log report\s+Open, step 2 of 5/,
    )
    await p.locator('.assistNext').click()
    await p.getByRole('button', { name: 'Start over' }).click()
    await p.locator('dialog').getByRole('button', { name: 'Start over' }).click()
    await p.getByRole('button', { name: 'Open the project' }).waitFor()
    await p.waitForTimeout(600)
    assert.deepEqual((await saved(p)).session.all, {})
    for (const session of ['7', '{"all":3}', '{"all":{"logs":{"v":1,"id":"logs","stage":1}}}']) {
      await p.evaluate(
        (v) => localStorage.setItem('waypoint.v1.app:assist', `{"session":${v},"at":1}`),
        session,
      )
      await p.reload()
      await p.getByRole('button', { name: 'Open the project' }).waitFor()
    }
    await p.goto(base + '#assist/nope')
    await p.getByRole('heading', { name: 'Rounds with an AI assistant' }).waitFor()
  },
  async 'endless loops and broken code are reported'(p) {
    await open(p, 'cart')
    await file(p, /^products\.js/)
    const source = byId('cart').files['src/products.js']
    await code(p).fill(source + 'while (true) {}\n')
    await p.locator('.assistBar').getByRole('button', { name: 'Run tests' }).click()
    await p.getByText('Look for a loop that never ends').waitFor({ timeout: 15000 })
    await code(p).fill(source + 'const = 1\n')
    await test(p, 0, 1)
    await p.getByText(/src\/products\.js, line \d+: Unexpected token/).waitFor()
    // A patch no longer fits when the code around it is gone.
    await answer(p, 'cart')
    await file(p, /^cart\.js/)
    await code(p).fill('export const emptyCart = () => ({})\n')
    await ask(p, 'cart', 'twice', 'precise')
    await p.getByText('This patch doesn’t fit your version').waitFor()
  },
  async 'own words, own files and swapping patches'(p) {
    await open(p, 'cart')
    const say = async (text) => {
      await part(p, 'Assistant')
      await p.getByLabel('Or ask in your own words').fill(text)
      await p.keyboard.press('Enter')
    }
    const last = p.locator('.assistTurn').last()
    await say('What is the weather like?')
    assert.match(await last.innerText(), /I can’t answer that here/)
    await say('what does discountFor do')
    assert.match(await last.innerText(), /src\/discounts\.js, line 7[\s\S]*Math\.min/)
    await answer(p, 'cart')
    await say('Write a fix for the quantity in addItem')
    await last.getByRole('button', { name: byId('cart').stages[1].requests[0].text }).click()
    await card(p, 'Apply').click()
    await ask(p, 'cart', 'twice', 'precise')
    await p.getByText('an earlier patch changed the same code').waitFor()
    await p.getByRole('button', { name: 'Swap the earlier patch' }).click()
    await card(p, 'Apply').click()
    await test(p, 5, 5)
    await p.reload()
    await p.getByText('Taken back').waitFor()
    await p.getByRole('button', { name: 'Back to step 1' }).click()
    await p.getByRole('button', { name: 'Next step' }).click()
    await test(p, 5, 5)
    await open(p, 'booking')
    await answer(p, 'booking')
    await next(p)
    await p.getByRole('button', { name: 'Create repeat.js yourself' }).click()
    const source = byId('booking').stages[2].requests.find((r) => r.sound).patch[0][2]
    await code(p).fill(source)
    await test(p, 5, 6)
    await p.getByRole('button', { name: 'Back to step 2' }).click()
    await ask(p, 'booking', 'touching', 'limits')
    await card(p, 'Apply').click()
    await test(p, 4, 4)
  },
  async 'keyboard works on a small screen'(p) {
    await p.setViewportSize({ width: 390, height: 844 })
    await open(p, 'cache')
    await p.getByRole('tab', { name: 'Task' }).focus()
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Files')
    assert.ok(await p.locator('.assistFiles').isVisible())
    await p.getByRole('tab', { name: 'Task' }).click()
    await p.locator('.assistOptions button').first().focus()
    await p.keyboard.press('Enter')
    await p.getByRole('button', { name: 'Next step' }).focus()
    await p.keyboard.press('Enter')
    assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Cache a stock of zero')
    await p.locator('.assistTask').getByRole('button', { name: 'Run tests' }).focus()
    await p.keyboard.press('Enter')
    assert.match(await p.evaluate(() => document.activeElement.textContent), /^Tests/)
  },
  async 'every part fits from 320 to 1440 pixels'(p) {
    await p.goto(base + '#assist')
    await p.locator('main h1').waitFor()
    for (const s of scenarios) await open(p, s.id)
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1000, 700],
      [1280, 800],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      const fits = async (what) => {
        const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(wide <= 0, `${what} is ${wide} px too wide at ${width}`)
      }
      await p.goto(base + '#assist')
      await fits('overview')
      for (const s of scenarios) {
        await p.goto(base + '#assist/' + s.id)
        await p.locator('.assistBench').waitFor()
        for (const name of (await small(p)) ? ['Task', 'Files', 'Code', 'Tests', 'Assistant'] : ['']) {
          if (name) await part(p, name)
          await fits(s.id + ' ' + name)
          const inner = await p.evaluate(() =>
            [...document.querySelectorAll('.assistPart, .assistScroll, .assistTabs, .assistBar')]
              .filter((el) => el.getClientRects().length && el.scrollWidth > el.clientWidth + 1)
              .map((el) => el.className),
          )
          assert.deepEqual(inner, [], s.id + ' ' + name + ' at ' + width)
        }
      }
    }
  },
}
async function main() {
  const only = process.argv.slice(2).find((a) => !a.startsWith('--'))
  const browser = await engine.launch()
  let failed = 0
  try {
    for (const [name, scenario] of Object.entries(checks)) {
      if (only && !name.includes(only)) continue
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      const p = await context.newPage()
      p.setDefaultTimeout(9000)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      try {
        await scenario(p)
        assert.deepEqual(errors, [])
        console.log('PASS ' + name)
      } catch (e) {
        failed++
        console.error('FAIL ' + name + '\n' + e.message.slice(0, 900) + '\n' + errors.join('\n'))
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  if (failed) process.exitCode = 1
}
main()
