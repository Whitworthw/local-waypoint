'use strict'
// Rounds with an assistant: every project, patch and hidden check really runs here.
const assert = require('node:assert/strict')
const { Worker } = require('node:worker_threads')
const e = require('../course/assist-engine.js')
const { scenarios } = require('../course/assist-data.js')

const run = (files, entries) =>
  new Promise((resolve, reject) => {
    const source =
      `const {parentPort}=require('node:worker_threads');const self={postMessage:m=>parentPort.postMessage(m)};` +
      e.bundle(files, entries)
    const worker = new Worker(source, { eval: true, env: { TZ: 'Asia/Tokyo' } })
    const ear = e.listener((data) => {
      worker.terminate()
      resolve(data)
    })
    worker.on('message', ear.hear)
    worker.on('error', reject)
  })
const failing = (r) => r.tests.filter((t) => !t.ok).map((t) => t.name + ': ' + t.error)
const good = async (files, what) => {
  const r = await run(files, e.testFiles(files))
  assert.deepEqual(failing(r), [], what)
}
const cases = []
const check = (name, f) => cases.push([name, f])

for (const s of scenarios) {
  check(s.id + ': project and texts', async () => {
    const paths = Object.keys(s.files)
    const base = paths.filter((p) => !e.isTest(p))
    assert.ok(base.length >= 3 && base.length <= 6 && paths.includes('README.md'))
    const lines = paths.reduce((n, p) => n + s.files[p].trimEnd().split('\n').length, 0)
    assert.ok(lines >= 80 && lines <= 250, s.id + ' has ' + lines + ' lines')
    assert.ok(s.stages.length >= 4)
    assert.equal(s.stages[0].kind, 'question')
    assert.equal(s.stages.at(-1).kind, 'talk')
    const words = JSON.stringify(s, (k, v) =>
      ['files', 'tests', 'hidden', 'patch', 'starter'].includes(k) ? 0 : v,
    )
    assert.ok(!/[—!]/.test(words.replace(/!=+|\(!/g, '')), s.id + ' has a dash or an exclamation mark')
    assert.ok(!/[a-z]'[a-z]/i.test(words), s.id + ' has a straight apostrophe')
    await good(s.files, s.id + ' starts green')
    const start = await run({ ...s.files, 'tests/mine.test.js': s.starter }, ['tests/mine.test.js'])
    assert.deepEqual(failing(start), [])
    for (const stage of s.stages) {
      for (const p of stage.look || []) assert.ok(s.files[p], p)
      const ids = (stage.requests || []).map((r) => r.id)
      assert.equal(new Set(ids).size, ids.length)
    }
  })
  s.stages.forEach((stage, i) => {
    if (!e.isBuild(stage)) return
    check(`${s.id}: ${stage.id}`, async () => {
      const before = { ...e.reference(s, i), ...stage.tests }
      const fresh = await run(before, Object.keys(stage.tests))
      assert.ok(failing(fresh).length, 'the new tests fail before the change')
      const sound = stage.requests.filter((r) => r.sound)
      assert.equal(sound.length, 1)
      assert.ok(stage.requests.some((r) => r.flaw))
      for (const r of stage.requests) {
        if (!r.patch) {
          assert.ok(!r.flaw && !r.sound)
          continue
        }
        assert.deepEqual(e.patched(before, r.patch).misses, [], r.id + ' fits')
        const after = e.withPatch(s, i, r)
        const visible = failing(await run(after, e.testFiles(after)))
        const path = e.hiddenPath(stage)
        const all = {
          ...after,
          ...Object.fromEntries(Object.entries(s.files).filter(([p]) => e.isTest(p))),
          [path]: stage.hidden,
        }
        const hidden = (await run(all, [path, ...Object.keys(s.files).filter(e.isTest)])).tests
        const missed = hidden.filter((t) => !t.ok).map((t) => t.name)
        if (r.sound) {
          assert.deepEqual(visible, [], r.id + ' passes the visible tests')
          assert.deepEqual(missed, [], r.id + ' passes the hidden checks')
        } else if (r.flaw) {
          assert.deepEqual(visible, [], r.id + ' looks right')
          assert.deepEqual(missed, r.flaw.checks, r.id + ' has exactly the flaw it says')
          for (const part of ['title', 'where', 'why', 'habit']) assert.ok(r.flaw[part])
          assert.ok(after[r.flaw.where.split(',')[0]], r.flaw.where)
        } else if (r.fails) assert.ok(visible.length, r.id + ' fails in plain sight')
        else {
          assert.equal(r.style, 'tests')
          // A test patch leaves the code alone and holds for the sound version.
          assert.ok(r.patch.every(([p]) => e.isTest(p)))
          const right = { ...e.reference(s, i + 1), ...e.patched(before, r.patch).files }
          await good(right, r.id + ' fits the sound version')
        }
      }
    })
  })
  check(s.id + ': all sound patches together', async () => {
    const files = e.finalFiles(s, { files: e.reference(s, s.stages.length) })
    await good(files, s.id)
  })
}

// Plays a scenario the way the page does.
async function play(s, how) {
  let t = 1e12
  let v = e.begin(s, t)
  const act = (a, wait = 10000) => (v = e.act(s, v, a, (t += wait)))
  const tests = async () => act({ type: 'ran', data: await run(v.files, e.testFiles(v.files)) })
  await how({ act, tests, get: () => v })
  const result = await e.judge(s, v, run)
  act({ type: 'finish', result })
  return { v, a: e.assess(s, v) }
}
const state = (a, id) => a.rows.find((r) => r.id === id).state
check('accepting everything blindly', async () => {
  for (const s of scenarios) {
    const { a } = await play(s, async ({ act }) => {
      for (const stage of s.stages) {
        if (stage.kind === 'question')
          act({ type: 'answer', pick: (stage.right + 1) % stage.options.length })
        if (e.isBuild(stage)) {
          act({ type: 'ask', request: stage.requests.find((r) => r.flaw).id })
          act({ type: 'apply', chat: e.isBuild(stage) && s.stages.filter(e.isBuild).indexOf(stage) }, 500)
        }
        act({ type: 'next' })
      }
    })
    assert.ok(a.score < 30, s.id + ' ' + a.score)
    assert.ok(a.flaws.filter((f) => f.state === 'missed').length === s.stages.filter(e.isBuild).length)
    for (const id of ['read', 'before', 'after', 'diff', 'flaw', 'test'])
      assert.equal(state(a, id), 'no', id)
    assert.ok(a.next)
  }
})
check('a careful round', async () => {
  const s = scenarios[0]
  const { v, a } = await play(s, async ({ act, tests, get }) => {
    for (const p of ['src/cart.js', 'src/discounts.js', 'src/products.js']) act({ type: 'open', file: p })
    act({ type: 'answer', pick: 2 })
    act({ type: 'answer', pick: 0 })
    act({ type: 'next' })
    await tests()
    act({ type: 'plan', text: 'Add to the quantity in a copied line' })
    act({ type: 'ask', request: 'loose' })
    act({ type: 'review', chat: 0 })
    act({ type: 'decline', chat: 0 })
    act({
      type: 'edit',
      file: 'tests/mine.test.js',
      text:
        s.starter.replace(/\ntest[\s\S]*/, '') +
        `\ntest('the old one stays', () => {\n  const a = addItem(emptyCart(), 'pot', 1)\n  addItem(a, 'pot', 1)\n  expect(a.lines[0].quantity).toBe(1)\n})\n`,
    })
    act({ type: 'ask', request: 'precise' })
    act({ type: 'review', chat: 1 })
    act({ type: 'apply', chat: 1 })
    await tests()
    act({ type: 'next' })
    act({ type: 'ask', request: 'limits' })
    act({ type: 'review', chat: 2 })
    act({ type: 'apply', chat: 2 })
    await tests()
    assert.ok(get().last.tests.every((t) => t.ok))
    act({ type: 'next' })
    act({ type: 'write', text: 'I would load the codes once and pass them in, so pricing stays pure.' })
    act({ type: 'compare', points: [0, 2] })
  })
  assert.equal(v.answers.read.pick, 2, 'the first answer counts')
  assert.equal(a.score, 100, JSON.stringify(a.rows, null, 1))
  assert.equal(a.flaws[0].proof, 'the old one stays')
  assert.equal(a.next, null)
  assert.deepEqual(e.restore(s, JSON.parse(JSON.stringify(v))), v)
})
check('good requests only: no flaw comes up and nothing is held against you', async () => {
  for (const s of scenarios) {
    const { a } = await play(s, async ({ act, tests, get }) => {
      for (const p of Object.keys(s.files)) act({ type: 'open', file: p })
      await tests()
      for (const stage of s.stages) {
        if (stage.kind === 'question') act({ type: 'answer', pick: stage.right })
        if (e.isBuild(stage)) {
          act({ type: 'plan', text: 'Change one place and keep the rules' })
          act({ type: 'ask', request: stage.requests.find((r) => r.sound).id })
          act({ type: 'review', chat: get().chat.length - 1 })
          act({ type: 'apply', chat: get().chat.length - 1 })
          await tests()
        }
        if (stage.kind === 'talk') {
          act({ type: 'write', text: stage.sample })
          act({ type: 'compare', points: [0, 1, 2] })
        } else act({ type: 'next' })
      }
    })
    assert.equal(state(a, 'flaw'), 'none')
    assert.equal(a.score, 88, s.id) // Only the test of their own is missing: 72 of 82.
    assert.match(a.next, /write a test/)
  }
})
check('an untouched project earns next to nothing', async () => {
  for (const s of scenarios) {
    const { a } = await play(s, async ({ act }) => s.stages.forEach(() => act({ type: 'next' })))
    assert.ok(a.score <= 10, s.id + ' ' + a.score)
  }
})
check('any patch can follow any other', async () => {
  for (const s of scenarios) {
    let states = [e.begin(s)]
    for (const stage of s.stages) {
      const later = []
      for (const before of states) {
        const v = before.stage || stage === s.stages[0] ? before : e.act(s, before, { type: 'next' })
        if (!e.isBuild(stage)) {
          later.push(e.act(s, v, { type: 'next' }))
          continue
        }
        for (const r of stage.requests.filter((q) => q.patch && q.style !== 'tests')) {
          let one = e.act(s, v, { type: 'ask', request: r.id })
          assert.equal(one.chat.at(-1).state, 'open', `${s.id} ${stage.id} ${r.id}`)
          one = e.act(s, one, { type: 'apply', chat: one.chat.length - 1 })
          // Another patch of the same step fits, or the one in its way can be taken back.
          for (const q of stage.requests.filter((x) => x.patch && x.id !== r.id)) {
            const two = e.act(s, one, { type: 'ask', request: q.id })
            const m = two.chat.at(-1)
            if (m.state === 'stuck') assert.equal(e.inTheWay(s, two, m), one.chat.length - 1)
            else
              for (const [p, text] of Object.entries(m.after)) assert.ok(e.isTest(p) || !s.files[p] || text)
          }
          later.push(e.act(s, one, { type: 'next' }))
        }
      }
      states = later
    }
  }
})
check('steps back, own files and restoring', async () => {
  const s = scenarios.find((x) => x.id === 'booking')
  let v = e.begin(s)
  for (let i = 0; i < 2; i++) v = e.act(s, v, { type: 'next' })
  const path = 'src/repeat.js'
  v = e.act(s, v, { type: 'edit', file: path, text: s.stages[2].adds[path] })
  assert.equal(e.act(s, v, { type: 'ask', request: 'limits' }).chat[0].state, 'open')
  v = e.act(s, v, { type: 'edit', file: path, text: 'export const addWeekly = 1\n' })
  assert.equal(e.act(s, v, { type: 'ask', request: 'limits' }).chat[0].state, 'stuck')
  const back = e.act(s, v, { type: 'back' })
  assert.equal(back.stage, 1)
  assert.equal(back.files['tests/weekly.test.js'], undefined)
  assert.equal(back.files[path], v.files[path])
  const again = e.act(s, back, { type: 'next' })
  assert.deepEqual(again.files, v.files)
  const file = 'src/calendar.js'
  const broken = e.act(s, v, { type: 'edit', file, text: 'oops' })
  assert.equal(e.act(s, broken, { type: 'restore', file }).files[file], v.files[file])
  assert.equal(e.act(s, e.begin(s), { type: 'back' }).stage, 0)
})
check('a patch that was tried and taken back counts as looked at', async () => {
  const s = scenarios[0]
  const after = async (look) => {
    const { a } = await play(s, async ({ act, tests }) => {
      act({ type: 'next' })
      act({ type: 'ask', request: 'loose' })
      act({ type: look === 'open' ? 'review' : 'apply', chat: 0 })
      if (look === 'try') await tests()
      if (look !== 'open') act({ type: 'undo', chat: 0 })
    })
    return a.flaws[0].state
  }
  assert.deepEqual(
    [await after('try'), await after('blind'), await after('open')],
    ['declined', 'skipped', 'passed'],
  )
})
check('questions in your own words', async () => {
  const at = (id, stage) => {
    const s = scenarios.find((x) => x.id === id)
    let v = e.begin(s)
    for (let i = 0; i < stage; i++) v = e.act(s, v, { type: 'next' })
    return (text) => {
      const next = e.act(s, v, { type: 'say', text })
      assert.ok(e.restore(s, JSON.parse(JSON.stringify(next))), text)
      return next.chat.at(-1)
    }
  }
  const cart = at('cart', 1)
  let m = cart('What does subtotal() do?')
  assert.equal(m.found[0].path, 'src/cart.js')
  assert.match(m.found[0].code, /^export function subtotal\(cart\) \{\n.*\n\}$/)
  m = cart('Please fix the bug where the quantity is overwritten')
  assert.equal(m.about, 'change')
  assert.equal(cart('Is this fix right?').about, 'judge')
  assert.deepEqual(cart('Adding a product again adds to its quantity').found, [])
  assert.ok(m.offers.length > 0)
  assert.equal(cart('write addItem so it keeps the old quantity').about, 'change')
  assert.match(cart('Is money stored in cents?').rules.join(), /whole cents/)
  assert.equal(cart('can you run the tests').about, 'tests')
  for (const text of ['What is the weather like?', '???', '日本語', 'constructor', 'a'.repeat(5000)]) {
    m = cart(text)
    assert.deepEqual([m.found, m.rules, m.offers, m.about], [[], [], [], ''], text.slice(0, 30))
  }
  assert.match(at('cache', 1)('explain `get`').found[0].code, /^get\(key\) \{[\s\S]*\}$/m)
  assert.match(at('access', 1)('Which rule covers a suspended user?').rules[0], /suspended/)
})
check('patches after own edits, undo and damaged saves', async () => {
  const s = scenarios[0]
  let v = e.act(s, e.begin(s), { type: 'next' })
  const before = v.files
  v = e.act(s, v, { type: 'ask', request: 'precise' })
  v = e.act(s, v, { type: 'apply', chat: 0 })
  assert.notEqual(v.files['src/cart.js'], before['src/cart.js'])
  v = e.act(s, v, { type: 'undo', chat: 0 })
  assert.deepEqual(v.files, before)
  v = e.act(s, v, { type: 'edit', file: 'src/cart.js', text: 'export const a = 1\n' })
  v = e.act(s, v, { type: 'ask', request: 'precise' })
  assert.equal(v.chat[1].state, 'stuck')
  assert.equal(e.act(s, v, { type: 'apply', chat: 1 }), v)
  for (const bad of [
    null,
    [],
    {},
    { ...v, stage: 99 },
    { ...v, files: {} },
    { ...v, log: [] },
    { ...v, chat: [{ stage: 'x' }] },
    { ...v, id: 'logs' },
  ])
    assert.equal(e.restore(s, bad), null)
  assert.equal(e.restore(s, { ...v, result: { tests: 1 } }).result, null)
})
check('the test runner', async () => {
  const one = async (body, more = {}) =>
    await run({ 'a.test.js': `import { test, expect } from 'vitest'\n${body}`, ...more }, ['a.test.js'])
  const first = async (body, more) => (await one(body, more)).tests[0]
  for (const line of [
    'expect([1, { a: 2 }]).toEqual([1, { a: 2 }])',
    'expect({ a: undefined }).toEqual({})',
    'expect({ a: undefined }).not.toStrictEqual({})',
    'expect(NaN).toBe(NaN)',
    'expect(0).not.toBe(-0)',
    'expect(0.1 + 0.2).toBeCloseTo(0.3)',
    'expect([]).not.toEqual({})',
    "expect(() => { throw new TypeError('no way') }).toThrow(TypeError)",
    'expect(() => {}).not.toThrow()',
    "expect('abc').toMatch(/b/)",
    'expect([1, 2]).toContain(2)',
    'expect(new Map([[1, 2]])).toEqual(new Map([[1, 2]]))',
    'await expect(Promise.resolve(3)).resolves.toBe(3)',
    "await expect(Promise.reject(new Error('x'))).rejects.toThrow('x')",
    'expect({ a: 1, b: { c: 2 } }).toMatchObject({ b: { c: 2 } })',
  ])
    assert.deepEqual(
      await first(`test('t', async () => { ${line} })`).then((t) => t.error),
      undefined,
      line,
    )
  const error = async (body, more) => (await first(body, more)).error
  assert.equal(await error("test('t', () => { expect([1]).toEqual([2]) })"), 'Expected [1] to equal [2].')
  assert.match(
    await error("test('t', () => { expect(1).toBeOne() })"),
    /toBeOne isn’t in this small test runner/,
  )
  assert.match(await error("test('t', () => new Promise(() => {}))"), /didn’t finish/)
  assert.match(await error("test('t', () => {"), /a\.test\.js, line \d+: Unexpected token/)
  assert.match(await error("import { b } from './b.js'\ntest('t', () => {})"), /there is no file b\.js/)
  assert.match(
    await error("import { b } from './b.js'\ntest('t', () => {})", { 'b.js': 'export const c = 1' }),
    /b\.js doesn’t export “b”/,
  )
  assert.match(await error("import x from 'lodash'\ntest('t', () => {})"), /lodash” isn’t installed/)
  assert.match(
    await error("import { vi } from 'vitest'\ntest('t', () => {})"),
    /“vi” isn’t in this small test runner/,
  )
  assert.match(await error('missing()'), /missing is not defined/)
  assert.match(await error('// nothing'), /Add one with test/)
  const cycle = await first("import { a } from './b.js'\ntest('t', () => { expect(a()).toBe(2) })", {
    'b.js': "import { two } from './c.js'\nexport const a = () => two()\nexport const base = 1",
    'c.js':
      "import { base } from './b.js'\nexport default function two() { return base + 1 }\nexport { two }",
  })
  assert.ok(cycle.ok, cycle.error)
  const logs = await one("test('t', () => { console.log('hi', { a: 1 }) })")
  assert.deepEqual(logs.logs, [{ type: 'log', text: 'hi { a: 1 }' }])
})
check('the diff', async () => {
  const rows = e.diffLines('a\nb\nc\nd\n', 'a\nx\nc\nd\ne\n')
  assert.equal(rows.map((r) => r.type + r.text).join(','), ' a,-b,+x, c, d,+e')
  assert.deepEqual(e.counted(rows), { plus: 2, minus: 1 })
  assert.equal(
    e.hunks(
      e.diffLines(
        '1\n'.repeat(3) + 'a\n' + '2\n'.repeat(30) + 'b\n',
        '1\n'.repeat(3) + 'A\n' + '2\n'.repeat(30) + 'B\n',
      ),
    ).length,
    2,
  )
  assert.deepEqual(e.counted(e.diffLines('', 'a\nb\n')), { plus: 2, minus: 0 })
  for (const s of scenarios)
    for (const stage of s.stages)
      for (const r of stage.requests || [])
        for (const [, from, to] of r.patch || []) {
          const d = e.diffLines(from || '', to)
          assert.equal(
            d
              .filter((x) => x.type !== '-')
              .map((x) => x.text)
              .join('\n'),
            to.replace(/\n$/, ''),
          )
        }
})
async function main() {
  const only = process.argv[2]
  for (const [name, f] of cases) {
    if (only && !name.includes(only)) continue
    try {
      await f()
      console.log('PASS ' + name)
    } catch (err) {
      process.exitCode = 1
      console.error('FAIL ' + name + '\n' + err.message)
    }
  }
}
main()
