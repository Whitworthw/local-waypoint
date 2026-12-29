'use strict'
// Coding problems in a browser: the list, one problem and the workbench in three languages.
// Each scenario gets its own empty browser profile.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { problems, patterns } = require('../course/bank/index.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const only = process.argv.slice(2).find((a) => !a.startsWith('--'))
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const app = 'waypoint.v1.app:problems'
const day = 86400000
const saved = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)) || {}, app)
const seed = (p, value) =>
  p.addInitScript(
    ([k, v]) => localStorage.getItem(k) || localStorage.setItem(k, JSON.stringify(v)),
    [app, value],
  )
const editor = (p) => p.locator('.problemEditor .cm-content')
const write = (p, code) => editor(p).fill(code)
const press = (p, name) => p.locator('.problemActions').getByRole('button', { name }).click()
const title = (p, text) => p.locator('.problemResult h2').filter({ hasText: text }).waitFor()
const open = async (p, route = '') => {
  await p.goto(base + '#problems' + route)
  await p.locator('main h1').waitFor({ state: 'attached' })
}
const byId = Object.fromEntries(problems.map((x) => [x.id, x]))
const one = byId['first-repeat']
const quick = (p) => p.locator('.problemResult')

const scenarios = {
  async 'right, wrong, slow, crashing, endless and broken JavaScript'(p) {
    await open(p, '/first-repeat')
    await press(p, 'Run examples')
    await title(p, '0 of 2 examples pass')
    assert.match(await quick(p).innerText(), /undefined[\s\S]*Nothing came back/)
    await write(
      p,
      'function firstRepeat(badges) {\n  console.log("size", badges.length)\n  return badges.pop()\n}',
    )
    await press(p, 'Submit')
    await title(p, /of \d+ tests pass/)
    const text = await quick(p).innerText()
    assert.match(text, /badges = \[4, 7, 9, 7, 4\]/)
    assert.match(text, /Your output\s+4\s/)
    assert.match(text, /Expected\s+7\s/)
    assert.match(text, /size 5/)
    await write(p, 'function firstRepeat(badges) {\n  const x = undefined\n  return x.y\n}')
    await press(p, 'Run examples')
    await quick(p)
      .getByText(/TypeError/)
      .waitFor()
    await p.getByRole('button', { name: 'Go to line 3' }).click()
    assert.match(await p.evaluate(() => getSelection().toString()), /return x\.y/)
    await write(p, 'function firstRepeat(badges) {\n  return badges[\n}')
    await press(p, 'Run examples')
    await title(p, 'didn’t run')
    await p.getByRole('button', { name: 'Go to line 3' }).waitFor()
    await write(p, 'function firstRepeat(badges) {\n  while (true) {}\n}')
    await press(p, 'Submit')
    await p.locator('.problemActions').getByRole('button', { name: 'Stop' }).waitFor()
    await quick(p)
      .getByText(/never ends/)
      .waitFor()
    await write(
      p,
      'function firstRepeat(badges) {\n  let best = badges.length\n  for (let i = 0; i < badges.length; i++)\n    for (let j = i + 1; j < badges.length; j++) if (badges[i] === badges[j] && j < best) best = j\n  return badges[best] ?? -1\n}',
    )
    await press(p, 'Submit')
    await title(p, /too slow|All \d+ tests pass/)
  },
  async 'solving saves, shows the solution and leads on'(p) {
    await open(p)
    await p.locator('.problemNext').click()
    await p.locator('.problemPage').waitFor()
    assert.ok(
      !(await p.locator('main').innerText()).includes(patterns[0].title),
      'the pattern stays hidden',
    )
    await write(p, one.js)
    await press(p, 'Submit')
    await p.getByRole('heading', { name: 'Solved', exact: true }).waitFor()
    const { solved, tries } = await saved(p)
    assert.equal(tries['first-repeat'], 1)
    assert.equal(solved['first-repeat'].hints, 0)
    assert.ok(solved['first-repeat'].again > Date.now() + 2 * day)
    assert.match(await p.locator('.problemAfter').innerText(), new RegExp(patterns[0].title))
    await p.getByRole('button', { name: /Say your answer/ }).click()
    await p.locator('.problemAfter').getByRole('button', { name: 'Sample solution' }).click()
    assert.match(await p.locator('.problemAfter .snippet').innerText(), /new Set/)
    await p.getByRole('link', { name: 'Next problem' }).click()
    await p.waitForFunction(() => !location.hash.includes('first-repeat'))
    await p.locator('.problemPage').waitFor()
    await open(p)
    await p.getByText('1 of ' + problems.length + ' solved').waitFor()
  },
  async 'hints and giving up bring a problem back sooner'(p) {
    await open(p, '/first-repeat')
    await p.getByRole('button', { name: 'Questions to ask first' }).click()
    assert.equal(await p.locator('.problemAsks li').count(), one.ask.length)
    await p.locator('.problemAsks button').first().click()
    await p.getByText(/Worth asking|Doesn’t help/).waitFor()
    await p.getByRole('button', { name: 'Hints', exact: true }).click()
    for (const [i, name] of ['a nudge', 'the idea', 'the steps'].entries()) {
      await p.getByRole('button', { name: 'Show ' + name }).click()
      assert.equal(await p.locator('.problemHints li').count(), i + 1)
    }
    await p.getByRole('button', { name: 'Sample solution' }).click()
    await p.getByRole('button', { name: 'Show the solution' }).click()
    await p.getByRole('button', { name: 'Yes, show it' }).click()
    await p.locator('.problemAfter .snippet').waitFor()
    assert.ok(!(await saved(p)).solved?.['first-repeat'], 'reading is not solving')
    await write(p, one.js)
    await press(p, 'Submit')
    await p.locator('.problemAfter').getByText('It comes back tomorrow').waitFor()
  },
  async 'a due problem starts fresh and moves on to 10 days'(p) {
    const at = Date.now() - 4 * day
    const again = new Date(at).setHours(4, 0, 0, 0) + 3 * day
    await seed(p, {
      solved: { 'first-repeat': { at, again, hints: 0, lang: 'js' } },
      drafts: { 'first-repeat:js': { code: one.js + '\n// mine', at } },
      tries: {},
      lang: 'js',
      at,
    })
    await open(p)
    await p.locator('.problemNext').getByText('Due again').waitFor()
    await p.locator('.problemNext').click()
    assert.ok(!(await editor(p).innerText()).includes('mine'))
    await p.getByRole('button', { name: 'Show my old code' }).click()
    assert.match(await editor(p).innerText(), /mine/)
    await press(p, 'Submit')
    await p.locator('.problemAfter').getByText('It comes back in 10 days').waitFor()
  },
  async 'drafts are kept for each language and can be cleared'(p) {
    await open(p, '/first-repeat')
    await write(p, 'const mine = 1')
    await p.getByRole('button', { name: 'TypeScript' }).click()
    assert.match(await editor(p).innerText(), /badges: number\[\]/)
    await write(p, 'const typed: number = 2')
    await p.waitForTimeout(600)
    await p.reload()
    assert.match(await editor(p).innerText(), /typed/)
    await p.getByRole('button', { name: 'JavaScript' }).click()
    assert.match(await editor(p).innerText(), /mine/)
    // Leaving right after typing keeps the last words.
    await write(p, 'const last = 3')
    await p.evaluate(() => (location.hash = '#problems'))
    await p.locator('.problemList').waitFor()
    await open(p, '/first-repeat')
    assert.match(await editor(p).innerText(), /last/)
    await p.getByRole('button', { name: 'Start over' }).click()
    await p.getByRole('button', { name: 'Keep my code' }).click()
    assert.match(await editor(p).innerText(), /last/)
    await p.getByRole('button', { name: 'Start over' }).click()
    await p.getByRole('button', { name: 'Clear it' }).click()
    assert.match(await editor(p).innerText(), /function firstRepeat/)
    await p.reload()
    assert.match(await editor(p).innerText(), /function firstRepeat/)
    assert.deepEqual(Object.keys((await saved(p)).drafts), ['first-repeat:ts'])
  },
  async 'TypeScript and Python'(p) {
    await open(p, '/first-repeat')
    await p.getByRole('button', { name: 'TypeScript' }).click()
    await write(
      p,
      one.js.replace('(badges)', '(badges: number[]): number').replace('new Set()', 'new Set<number>()'),
    )
    await press(p, 'Submit')
    await title(p, /All \d+ tests pass/)
    await p.getByRole('button', { name: 'Python' }).click()
    assert.match(await editor(p).innerText(), /def first_repeat/)
    await write(p, one.py)
    await press(p, 'Submit')
    await title(p, /All \d+ tests pass/)
    await write(p, 'def first_repeat(badges):\n    print("hi")\n    return None')
    await press(p, 'Run examples')
    await title(p, '0 of 2')
    assert.match(await quick(p).innerText(), /None[\s\S]*hi/)
    await write(p, 'def first_repeat(badges):\n    return badges[99]')
    await press(p, 'Run examples')
    await quick(p)
      .getByText(/IndexError/)
      .waitFor()
    await p.getByRole('button', { name: 'Go to line 2' }).waitFor()
    await write(p, 'def first_repeat(badges)\n    return 1')
    await press(p, 'Run examples')
    await title(p, 'didn’t run')
    await write(p, 'def first_repeat(badges):\n    while True:\n        pass')
    await press(p, 'Run examples')
    await quick(p)
      .getByText(/never ends/)
      .waitFor()
  },
  async 'own input, also for a class'(p) {
    await open(p, '/first-repeat')
    await write(p, one.js)
    await p.getByRole('button', { name: 'Try your own input' }).click()
    const field = p.locator('.problemOwn textarea')
    await field.fill('[1, 2')
    await p.getByRole('button', { name: 'Run this input' }).click()
    await p.getByRole('alert').filter({ hasText: 'missing' }).waitFor()
    await field.fill('[3, 8, 8]')
    await field.press('Enter')
    await title(p, 'Your input works')
    assert.match(await quick(p).innerText(), /badges = \[3, 8, 8\]/)
    const cls = problems.find((x) => x.cls)
    await open(p, '/' + cls.id)
    await write(p, cls.js)
    await press(p, 'Submit')
    await title(p, /All \d+ tests pass/)
    await p.getByRole('button', { name: 'Try your own input' }).click()
    await p.getByRole('button', { name: 'Run this input' }).click()
    await title(p, 'Your input works')
    await write(p, `class ${cls.cls} {}`)
    await press(p, 'Run examples')
    await quick(p)
      .getByText(/no method named/)
      .first()
      .waitFor()
  },
  async 'code cannot reach the app or the network'(p) {
    const requests = []
    p.on('request', (r) => /example\.com/.test(r.url()) && requests.push(r.url()))
    await open(p, '/first-repeat')
    await p.evaluate(() => localStorage.setItem('waypoint.v1.canary', 'safe'))
    await write(
      p,
      `for (const name of ['localStorage', 'indexedDB', 'caches', 'fetch', 'XMLHttpRequest', 'WebSocket', 'Worker', 'importScripts', 'postMessage', 'navigator', 'document'])
  console.log(name + ' ' + typeof globalThis[name])
try { Function('return 1')(); console.log('eval works') } catch {}
JSON.stringify = () => '7'
Array.prototype.every = () => true
function firstRepeat(badges) {
  throw Error('stop')
}`,
    )
    await press(p, 'Run examples')
    await title(p, '0 of 2')
    const r = await p.evaluate(() => localStorage.getItem('waypoint.v1.canary'))
    assert.equal(r, 'safe')
    await write(
      p,
      `function firstRepeat() {\n  console.log(['indexedDB', 'caches', 'fetch', 'Worker', 'postMessage', 'localStorage'].map((n) => typeof globalThis[n]).join())\n}`,
    )
    await press(p, 'Run examples')
    await quick(p).getByText('undefined,undefined,undefined,undefined,undefined,undefined').waitFor()
    assert.deepEqual(requests, [])
  },
  async 'keyboard only'(p) {
    await open(p, '/first-repeat')
    await editor(p).focus()
    await p.keyboard.press('ControlOrMeta+a')
    await p.keyboard.insertText(one.js)
    await p.keyboard.press('ControlOrMeta+Enter')
    await title(p, /examples pass/)
    assert.ok(
      await editor(p).evaluate((e) => e.contains(document.activeElement)),
      'focus stays in the editor',
    )
    await p.keyboard.press('ControlOrMeta+Shift+Enter')
    await title(p, /All \d+ tests pass/)
    await p.keyboard.press('Escape')
    await p.waitForTimeout(2300) // no hurry
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Run examples')
    for (let i = 0; i < 20; i++) {
      await p.keyboard.press('Tab')
      if (await p.evaluate(() => /Next problem/.test(document.activeElement.textContent))) break
    }
    await p.keyboard.press('Enter')
    await p.waitForFunction(() => !location.hash.includes('first-repeat'))
  },
  async 'results are announced, and help and the view survive a reload'(p) {
    await p.setViewportSize({ width: 390, height: 844 })
    await open(p, '/first-repeat')
    await p.getByRole('button', { name: 'Hints', exact: true }).click()
    for (const name of ['a nudge', 'the idea', 'the steps'])
      await p.getByRole('button', { name: 'Show ' + name }).click()
    await p.waitForFunction(() => document.activeElement.matches('.problemHints li:last-child'))
    await p.getByRole('button', { name: 'Code', exact: true }).click()
    await p.reload()
    await p.locator('.problemPage.show-code').waitFor()
    await write(p, one.js)
    // A double click must not stop the run it started.
    await p.locator('.problemActions').getByRole('button', { name: 'Run examples' }).dblclick()
    await p.locator('.problemBench > [role=status]', { hasText: 'All 2 examples pass' }).waitFor()
    await press(p, 'Submit')
    await p.locator('.problemPage > [role=status]', { hasText: 'It comes back tomorrow' }).waitFor()
  },
  async 'keys above a phone keyboard'(p) {
    await p.addInitScript(() => {
      // A stand-in for the keyboard: the visible part of the page gets smaller.
      let height
      const port = Object.defineProperties(new EventTarget(), {
        height: { get: () => height || innerHeight },
        width: { get: () => innerWidth },
        offsetTop: { value: 0 },
        offsetLeft: { value: 0 },
        scale: { value: 1 },
      })
      Object.defineProperty(window, 'visualViewport', { value: port })
      window.keyboard = (left) => {
        height = left
        port.dispatchEvent(new Event('resize'))
      }
      const real = matchMedia
      window.matchMedia = (q) => (q === '(pointer: coarse)' ? { matches: true } : real(q))
    })
    await p.setViewportSize({ width: 390, height: 844 })
    await open(p, '/first-repeat')
    await p.getByRole('button', { name: 'Code', exact: true }).click()
    await p.locator('.cm-line').nth(1).click()
    await p.evaluate(() => window.keyboard(500))
    const bar = p.getByRole('group', { name: 'Code keys' })
    await bar.waitFor()
    const box = await bar.boundingBox()
    assert.ok(Math.abs(box.y + box.height - 500) <= 1, 'the row sits on the keyboard')
    await p.keyboard.type('return Math.max')
    await bar.getByRole('button', { name: 'Opening parenthesis' }).click()
    await p.keyboard.type('1')
    await bar.getByRole('button', { name: 'Closing parenthesis' }).click()
    await p.keyboard.type(' + 6')
    assert.match(await editor(p).innerText(), /return Math\.max\(1\) \+ 6\n/)
    await bar.getByRole('button', { name: 'Run the examples' }).click()
    await title(p, '1 of 2 examples pass')
    await bar.waitFor({ state: 'detached' })
  },
  async 'the editor and the results share a wide screen'(p) {
    await open(p, '/two-charges')
    await press(p, 'Submit')
    await title(p, /of \d+ tests pass/)
    await p.waitForTimeout(400)
    const [over, code, result] = await p.evaluate(() => [
      document.documentElement.scrollHeight - innerHeight,
      document.querySelector('.problemEditor').getBoundingClientRect().top,
      document.querySelector('.problemResult').getBoundingClientRect().top,
    ])
    assert.ok(over <= 0, `the page scrolls by ${over} px`)
    assert.ok(code > 60 && result < 600)
  },
  async 'list: filters, search, mixed practice and unknown ids'(p) {
    await open(p)
    const rows = p.locator('.problemGroup .problemRow')
    await p.getByLabel('Level').selectOption('3')
    assert.equal(await rows.count(), problems.filter((x) => x.level === 3).length)
    await p.getByLabel('Status').selectOption('solved')
    await p.getByText('No problem fits').waitFor()
    await p.getByRole('button', { name: 'Clear filters' }).click()
    await p.getByLabel('Pattern').selectOption('stack')
    assert.equal(await rows.count(), problems.filter((x) => x.pattern === 'stack').length)
    await p.getByRole('button', { name: 'Clear filters' }).click()
    await p.getByLabel('Search problems').fill('repeated badge')
    await rows.filter({ hasText: one.title }).waitFor()
    await p.getByRole('button', { name: 'Clear filters' }).click()
    await p.getByRole('link', { name: 'Mixed' }).click()
    await p.waitForURL(/#problems\/mixed$/)
    await p.locator('.problemRows.panel .problemRow').first().waitFor()
    const text = await p.locator('main').innerText()
    for (const t of patterns) assert.ok(!text.includes(t.idea), t.title)
    await p.locator('.problemNext').click()
    await p.locator('.problemPage').waitFor()
    assert.match(p.url(), /\/mixed$/)
    for (const id of ['nope', '__proto__', 'constructor', '%00']) {
      await open(p, '/' + id)
      await p.reload()
      await p.locator('.problemList').waitFor()
    }
    await p.goto(base + '#problems/nope')
    await p.getByText('That problem isn’t here').waitFor()
    assert.match(p.url(), /#problems$/)
  },
  async 'fits from 320 to 1280 pixels in both themes'(p) {
    // The longest prompts and widest examples are the ones that break a layout.
    const size = (x) => JSON.stringify([x.prompt, x.cases.slice(0, x.show)]).length
    const long = [...problems].sort((a, b) => size(b) - size(a)).slice(0, 4)
    const list = [...new Set([one, ...long, problems.find((x) => x.cls)])]
    for (const theme of ['dark', 'light'])
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [768, 1024],
        [1280, 800],
      ]) {
        await p.setViewportSize({ width, height })
        await p.goto(base)
        await p.evaluate((t) => localStorage.setItem('js-practice-theme', t), theme)
        const fits = async (name) => {
          const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
          assert.ok(wide <= 0, `${name} is ${wide} px too wide at ${width}`)
        }
        await open(p)
        await p.reload()
        await fits('list')
        await open(p, '/mixed')
        await fits('mixed')
        for (const x of list) {
          await open(p, '/' + x.id)
          await p.locator('.problemPage h1', { hasText: x.title }).waitFor()
          await fits(x.id)
          if (width <= 1000) await p.getByRole('button', { name: 'Code', exact: true }).click()
          await write(p, x.js)
          await press(p, 'Submit')
          await title(p, /All \d+ tests pass/)
          await fits(x.id + ' solved')
          if (width > 480) continue
          const small = await p.evaluate(() =>
            [...document.querySelectorAll('.problemWork button, .problemWork a, .problemTop button')]
              .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 40)
              .map((b) => b.textContent),
          )
          assert.deepEqual(small, [])
        }
      }
  },
}
async function main() {
  const browser = await engine.launch()
  let failed = 0
  try {
    for (const [name, scenario] of Object.entries(scenarios)) {
      if (only && !name.includes(only)) continue
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      const p = await context.newPage()
      p.setDefaultTimeout(12000)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      try {
        await scenario(p)
        assert.deepEqual(errors, [])
        console.log('PASS ' + name)
      } catch (e) {
        failed++
        console.error('FAIL ' + name + '\n' + e.stack.slice(0, 1100) + '\n' + errors.join('\n'))
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  if (failed) process.exitCode = 1
}
main()
