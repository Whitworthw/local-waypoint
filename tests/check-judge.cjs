'use strict'
// The judge of the coding problems in Node: right, wrong, slow, crashing, endless and broken
// solutions in every language. A worker thread stands in for the browser's worker.
// Add --bank to run every sample solution in every language as well.
const assert = require('node:assert/strict')
const { resolveObjectURL } = require('node:buffer')
const { Worker: Thread } = require('node:worker_threads')
const path = require('node:path')
const { buildSync } = require('esbuild')

globalThis.Worker = class {
  constructor(url) {
    this.queue = []
    resolveObjectURL(url)
      .text()
      .then((code) => {
        if (this.gone) return
        const setup = `{const {parentPort}=require('node:worker_threads'),heard=[];globalThis.self=globalThis
self.postMessage=m=>parentPort.postMessage(m);self.addEventListener=(t,f)=>heard.push(f)
parentPort.on('message',data=>{heard.forEach(f=>f({data}));self.onmessage?.({data})})}
(0,eval)(${JSON.stringify(code)})`
        this.thread = new Thread(setup, { eval: true })
        this.thread.on('message', (data) => this.onmessage?.({ data }))
        this.thread.on('error', (e) => this.onerror?.({ message: e.message }))
        for (const m of this.queue) this.thread.postMessage(m)
      })
  }
  postMessage(m) {
    this.thread ? this.thread.postMessage(m) : this.queue.push(m)
  }
  terminate() {
    this.gone = true
    this.thread?.terminate()
  }
}
globalThis.PY_ENGINE = buildSync({
  absWorkingDir: path.join(__dirname, '..'),
  entryPoints: ['course/python.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  globalName: 'WaypointPython',
}).outputFiles[0].text

const J = require('../course/judge.js')
const { problems, patterns, starter } = require('../course/bank/index.js')
const run = (p, lang, code, cases) => new Promise((done) => J.judge(p, lang, code, { cases }, done))

// Small problems of our own, so the checks don't depend on the bank.
const base = { pattern: 'lookup', level: 1, minutes: 10, show: 2 }
const pair = {
  ...base,
  id: 'pair',
  fn: 'findPair',
  params: [
    ['list', 'number[]'],
    ['goal', 'number'],
  ],
  out: 'number[]',
  cases: [
    [[[2, 7, 11], 9], [0, 1], 'Two and seven.'],
    [
      [[3, 3], 6],
      [0, 1],
    ],
    [
      [[1, 2, 3], 5],
      [1, 2],
    ],
  ],
  big: '() => [Array.from({ length: 200000 }, (_, i) => i), 399997]',
  js: 'function findPair(list, goal) {\n  const seen = new Map()\n  for (const [i, n] of list.entries()) {\n    if (seen.has(goal - n)) return [seen.get(goal - n), i]\n    seen.set(n, i)\n  }\n}',
  py: 'def find_pair(list, goal):\n    seen = {}\n    for i, n in enumerate(list):\n        if goal - n in seen:\n            return [seen[goal - n], i]\n        seen[n] = i',
}
const flip = {
  ...base,
  id: 'flip',
  fn: 'flipTree',
  params: [['root', 'tree']],
  out: 'tree',
  cases: [
    [[[1, 2, 3, null, 4]], [1, 3, 2, null, null, 4]],
    [[[]], []],
    [[[1, 2]], [1, null, 2]],
  ],
  js: 'function flipTree(root) {\n  if (!root) return null\n  const { left, right } = root\n  root.left = flipTree(right)\n  root.right = flipTree(left)\n  return root\n}',
  py: 'def flip_tree(root):\n    if not root:\n        return None\n    root.left, root.right = flip_tree(root.right), flip_tree(root.left)\n    return root',
}
const turn = {
  ...base,
  id: 'turn',
  fn: 'turnList',
  params: [['head', 'list']],
  out: 'list',
  cases: [
    [[[1, 2, 3]], [3, 2, 1]],
    [[[]], []],
    [[[5]], [5]],
  ],
  js: 'function turnList(head) {\n  let last = null\n  while (head) [head.next, last, head] = [last, head, head.next]\n  return last\n}',
  py: 'def turn_list(head):\n    last = None\n    while head:\n        following = head.next\n        head.next = last\n        last = head\n        head = following\n    return last',
}
const box = {
  ...base,
  id: 'box',
  cls: 'CountBox',
  methods: [
    ['constructor', [['start', 'number']]],
    ['addMany', [['n', 'number']], 'void'],
    ['total', [], 'number'],
  ],
  cases: [
    [
      [['constructor', 2], ['addMany', 3], ['total']],
      [null, null, 5],
    ],
    [
      [['constructor', 0], ['total']],
      [null, 0],
    ],
    [
      [['constructor', 1], ['addMany', 1], ['addMany', 1], ['total']],
      [null, null, null, 3],
    ],
  ],
  js: 'class CountBox {\n  constructor(start) {\n    this.n = start\n  }\n  addMany(n) {\n    this.n += n\n  }\n  total() {\n    return this.n\n  }\n}',
  py: 'class CountBox:\n    def __init__(self, start):\n        self.n = start\n\n    def add_many(self, n):\n        self.n += n\n\n    def total(self):\n        return self.n',
}
const either = {
  ...base,
  id: 'either',
  fn: 'anyEven',
  params: [['list', 'number[]']],
  out: 'number',
  cases: [
    [[[1, 2, 4]], 2],
    [[[6, 3]], 6],
    [[[8]], 8],
  ],
  valid: '(out, args) => out % 2 === 0 && args[0].includes(out)',
  js: 'function anyEven(list) {\n  return list.find((n) => n % 2 === 0)\n}',
  py: 'def any_even(list):\n    for n in list:\n        if n % 2 == 0:\n            return n',
}
const samples = [pair, flip, turn, box, either]

const checks = {
  async 'sample solutions pass in JavaScript and TypeScript'() {
    for (const p of samples)
      for (const lang of ['js', 'ts']) {
        const r = await run(p, lang, p.js, 'all')
        assert.equal(r.error, undefined)
        assert.equal(
          r.passed,
          r.total,
          p.id + ' ' + lang + ' ' + JSON.stringify(r.results.find((x) => !x.ok)),
        )
        assert.equal(r.total, p.cases.length + (p.big ? 1 : 0))
        assert.equal((await run(p, lang, p.js, 'examples')).total, p.show)
      }
    const typed =
      'function findPair(list: number[], goal: number): number[] {\n  const at: Map<number, number> = new Map()\n  for (let i = 0; i < list.length; i++) {\n    if (at.has(goal - list[i])) return [at.get(goal - list[i])!, i]\n    at.set(list[i], i)\n  }\n  return []\n}'
    assert.equal((await run(pair, 'ts', typed, 'all')).passed, 4)
  },
  async 'wrong answers show the original input'() {
    const r = await run(
      pair,
      'js',
      'function findPair(list, goal) {\n  console.log("goal", goal, [1, "a"])\n  list.length = 0\n  return [0, 1]\n}',
      'all',
    )
    assert.equal(r.passed, 2)
    assert.equal(r.results.length, 3)
    const miss = r.results[2]
    assert.deepEqual(miss.args, [[1, 2, 3], 5])
    assert.deepEqual(
      [miss.got, miss.want],
      [
        [0, 1],
        [1, 2],
      ],
    )
    assert.deepEqual(miss.logs, ['goal 5 [1, "a"]'])
    assert.equal(r.results[0].shown, true)
    assert.equal(miss.shown, false)
    assert.equal(r.results[0].why, 'Two and seven.')
    assert.equal(
      (await run(either, 'js', 'const anyEven = (list) => list.findLast((n) => n % 2 === 0)', 'all'))
        .passed,
      3,
    )
    assert.equal((await run(either, 'js', 'const anyEven = () => 7', 'all')).passed, 0)
    const none = await run(pair, 'js', starter(pair, 'js'), 'examples')
    assert.equal(none.passed, 0)
    assert.equal(none.results[0].got, undefined)
  },
  async 'errors name the line'() {
    const at = async (p, lang, code, line, words) => {
      const r = await run(p, lang, code, 'examples')
      const e = r.error ? r : r.results[0]
      assert.match(e.error, words, lang + ' ' + code)
      assert.equal(e.line, line, e.error)
    }
    await at(
      pair,
      'js',
      'function findPair(list) {\n  const a = null\n  return a.length\n}',
      3,
      /TypeError/,
    )
    await at(
      pair,
      'ts',
      'function findPair(list: number[]) {\n  type A = number\n  let a: any\n  return a.length\n}',
      4,
      /TypeError/,
    )
    await at(pair, 'js', 'const n = 1\nn.x.y\nfunction findPair() {}', 2, /TypeError/)
    await at(pair, 'js', 'function findPair(list) {\n  return list.length +\n}', 3, /“}”/)
    await at(pair, 'js', 'function findPair(list) {\n  return 1\n', 2, /ends too early/)
    await at(pair, 'ts', 'function findPair(list: number[]) {\n  const = 4\n}', 2, /Syntax error/)
    await at(pair, 'js', 'export function findPair() {}', 1, /Leave out import/)
    await at(pair, 'js', 'function findPair() {\n  return import("/app.js")\n}', 2, /can’t import/)
    await at(pair, 'js', 'function findPair() {\n  total = 1\n}', 2, /total is not defined/)
    await at(pair, 'js', 'function other() {}', undefined, /named `findPair`/)
    await at(pair, 'js', '', undefined, /named `findPair`/)
    await at(pair, 'js', 'function findPair(a) {\n  return findPair(a)\n}', 2, /calls itself/)
    await at(pair, 'js', 'function findPair(a) {\n  throw "no"\n}', undefined, /threw "no"/)
    await at(pair, 'js', 'async function findPair() {\n  return [0, 1]\n}', undefined, /promise/)
    await at(
      turn,
      'js',
      'function turnList(head) {\n  if (head) head.next = head\n  return head\n}',
      undefined,
      /loops back/,
    )
    await at(box, 'js', 'class CountBox {}', undefined, /no method named addMany/)
    // Breaking out of the wrapper is a syntax error, not a trick.
    await at(pair, 'js', '}; (() => {', 1, /Syntax error/)
  },
  async 'endless and slow code stops'() {
    const from = Date.now()
    const r = await run(
      pair,
      'js',
      'function findPair(list, goal) {\n  while (goal === 6) {}\n  return [0, 1]\n}',
      'all',
    )
    assert.ok(Date.now() - from < 6000)
    assert.equal(r.results.length, 2)
    assert.equal(r.results[1].late, true)
    assert.deepEqual(r.results[1].args, [[3, 3], 6])
    assert.equal(r.slow, false)
    const slow = await run(
      pair,
      'js',
      'function findPair(list, goal) {\n  for (let i = 0; i < list.length; i++)\n    for (let j = i + 1; j < list.length; j++) if (list[i] + list[j] === goal) return [i, j]\n}',
      'all',
    )
    assert.equal(slow.slow, true)
    assert.equal(slow.passed, 3)
    assert.equal(slow.results.at(-1).big, true)
    assert.match((await run(pair, 'js', 'while (true) {}', 'all')).error, /didn’t finish loading/)
  },
  async 'tests typed by the learner get an expected value'() {
    const r = await run(pair, 'js', 'const findPair = () => [0, 1]', [
      [[4, 5], 9],
      [[1, 1, 8], 9],
    ])
    assert.deepEqual(
      r.results.map((x) => [x.ok, x.want, x.own]),
      [
        [true, [0, 1], true],
        [false, [1, 2], true],
      ],
    )
    const calls = [['constructor', 4], ['addMany', 6], ['total']]
    assert.deepEqual((await run(box, 'js', box.js, [calls])).results[0].want, [null, null, 10])
  },
  async 'no easy way to fake a pass or leave the worker'() {
    const tricks = [
      'JSON.stringify = () => "[0,1]"; Array.prototype.every = () => true',
      'self.postMessage && self.postMessage({ i: 0, got: [0, 1] })',
      'Object.is = () => true; Array.isArray = () => true; Map.prototype.get = () => 1',
    ]
    for (const t of tricks) {
      const r = await run(pair, 'js', t + '\nfunction findPair() { return [9, 9] }', 'all')
      assert.equal(r.passed, 0, t)
    }
    const names = [
      'fetch',
      'indexedDB',
      'caches',
      'Worker',
      'WebSocket',
      'XMLHttpRequest',
      'importScripts',
      'postMessage',
      'navigator',
      'BroadcastChannel',
    ]
    const seen = await run(
      pair,
      'js',
      `function findPair() { return ${JSON.stringify(names)}.filter((n) => typeof self[n] !== 'undefined') }`,
      'examples',
    )
    assert.deepEqual(seen.results[0].got, [])
  },
  async 'stopping a run keeps it quiet'() {
    let called = 0
    const stop = J.judge(pair, 'js', pair.js, {}, () => called++)
    stop()
    await new Promise((r) => setTimeout(r, 300))
    assert.equal(called, 0)
  },
  'values are compared by the rule of the problem'() {
    const as = (compare) => (a, b) => J.same({ compare }, a, b)
    assert.ok(as()([1, [2]], [1, [2]]) && !as()('1', 1) && !as()([1, 2], [2, 1]) && as()(-0, 0))
    assert.ok(!as()(undefined, 0) && !as()(NaN, null) && !as()(new Set([1]), [1]))
    assert.ok(
      as('order')([[2], [1]], [[1], [2]]) && !as('order')([[1, 2]], [[2, 1]]) && !as('order')(null, []),
    )
    assert.ok(!as('order')([1, 1, 2], [1, 2, 2]) && !as('order')(undefined, [1]))
    assert.ok(as('deep')([[2, 1], [3]], [[3], [1, 2]]) && !as('deep')([[1, 1]], [[1]]))
    assert.ok(
      as('close')(0.1 + 0.2, 0.3) &&
        !as('close')(0.31, 0.3) &&
        !as('close')('0.3', 0.3) &&
        !as('close')(null, [1]),
    )
    // The bank's own checker agrees.
    const { same } = require('../scripts/bank.cjs')
    for (const [compare, a, b] of [
      [undefined, [1], [1]],
      ['order', [2, 1], [1, 2]],
      ['deep', [[2, 1]], [[1, 2]]],
      ['close', 0.30000001, 0.3],
      [undefined, 'a', 'b'],
    ])
      assert.equal(J.same({ compare }, a, b), same({ compare }, a, b))
  },
  'values are written in the notation of the language'() {
    assert.equal(J.show([true, null, 'a"b'], 'js'), '[true, null, "a\\"b"]')
    assert.equal(J.show([true, null, 'a"b'], 'py'), '[True, None, "a\\"b"]')
    assert.match(J.show(Array.from({ length: 5000 }, (_, i) => i)), /11, … 5,000 in total]$/)
    assert.equal(J.show(undefined), 'undefined')
    assert.equal(J.showCall(box, ['addMany', 3], 'py'), 'add_many(3)')
    assert.equal(J.showCall(box, ['constructor', 3], 'js'), 'new CountBox(3)')
  },
  'typed input is read in both notations'() {
    assert.deepEqual(J.readArg("[1, None, 'a', True,]".replace("'a', True,", '2'), 'tree'), [1, null, 2])
    assert.deepEqual(J.readArg('[“a”, \'b\', "c\\n"]', 'string[]'), ['a', 'b', 'c\n'])
    assert.equal(J.readArg(' -1_000.5 ', 'number'), -1000.5)
    assert.equal(J.readArg('True', 'boolean'), true)
    for (const [text, type] of [
      ['', 'number'],
      ['[1, 2', 'number[]'],
      ['[1 2]', 'number[]'],
      ['1 2', 'number'],
      ['abc', 'string'],
      ['"abc', 'string'],
      ['"a"', 'number'],
      ['[1, "a"]', 'number[]'],
      ['[null, 1]', 'tree'],
      ['[1]; alert(1)', 'number[]'],
      ['[1]', 'number[][]'],
    ])
      assert.throws(() => J.readArg(text, type), /\w.*[.]$/, text)
    assert.deepEqual(J.readCalls(box, 'CountBox(2)\nadd_many(3)\n\ntotal()'), [
      ['constructor', 2],
      ['addMany', 3],
      ['total'],
    ])
    for (const text of [
      '',
      'addMany(1)',
      'CountBox()',
      'CountBox(1)\nnope()',
      'CountBox(1)\nadd_many("a")',
      'CountBox(1)\nCountBox(1)',
      'CountBox(1)\nhm',
    ])
      assert.throws(() => J.readCalls(box, text), /\w/, text)
  },
  'solved problems come back later and later'() {
    const day = 86400000
    const t = new Date(2026, 11, 22, 23, 30).getTime()
    const days = (s, from) => (s.again - new Date(from).setHours(4, 0, 0, 0)) / day
    let s = J.schedule(undefined, {}, t)
    assert.equal(days(s, t), 3)
    assert.deepEqual(J.schedule(s, { hints: 3 }, t + day), s)
    assert.ok(!J.isBack(s, t + 2 * day) && J.isBack(s, t + 3 * day))
    s = J.schedule(s, {}, t + 3 * day)
    assert.equal(Math.round(days(s, t + 3 * day)), 10)
    s = J.schedule(s, {}, t + 20 * day)
    assert.equal(Math.round(days(s, t + 20 * day)), 30)
    s = J.schedule(s, {}, t + 60 * day)
    assert.equal(s.again, 0)
    assert.equal(days(J.schedule(undefined, { hints: 1 }, t), t), 2)
    assert.equal(days(J.schedule(undefined, { hints: 9 }, t), t), 1)
  },
  'one next problem is always picked'() {
    const p = (id, pattern, level) => ({ id, pattern, level })
    const list = [p('h', 'lookup', 3), p('b', 'lookup', 2), p('a', 'lookup', 1), p('c', 'stack', 1)]
    const empty = { solved: {}, drafts: {}, tries: {} }
    const pick = (state, o) => {
      const r = J.pickNext(list, patterns, { ...empty, ...state }, o)
      return r.problem.id + ' ' + r.reason
    }
    const now = Date.now()
    assert.deepEqual(
      J.order(list, patterns)
        .map((x) => x.id)
        .join(''),
      'abch',
    )
    assert.equal(pick({}), 'a new')
    assert.equal(pick({ drafts: { 'c:py': { code: '', at: 5 } } }), 'c open')
    assert.equal(pick({ drafts: { 'c:py': { code: '', at: 5 } } }, { skip: ['a'], after: true }), 'b new')
    assert.equal(pick({ solved: { a: { at: now, again: now + 1e6 } } }), 'b new')
    assert.equal(pick({ solved: { a: { at: now, again: now - 1 } } }), 'a back')
    const all = Object.fromEntries(list.map((x, i) => [x.id, { at: now - i, again: 0 }]))
    assert.equal(pick({ solved: all }), 'c done')
    assert.equal(J.mixed(list, 'x').length, 4)
    assert.deepEqual(J.mixed(list, 'x'), J.mixed([...list].reverse(), 'x'))
  },
}
const python = {
  async 'Python: right, wrong, slow, crashing, endless and broken'() {
    for (const p of samples) {
      const r = await run(p, 'py', p.py, 'all')
      assert.equal(r.error, undefined, p.id + ' ' + r.error)
      assert.equal(r.passed, r.total, p.id + ' ' + JSON.stringify(r.results.find((x) => !x.ok)))
    }
    const wrong = await run(
      pair,
      'py',
      'def find_pair(list, goal):\n    print("goal", goal)\n    list.clear()\n    return [0, 1]',
      'all',
    )
    assert.equal(wrong.passed, 2)
    assert.deepEqual(wrong.results[2].args, [[1, 2, 3], 5])
    assert.deepEqual(wrong.results[2].logs, ['goal 5'])
    const crash = await run(
      pair,
      'py',
      'def find_pair(list, goal):\n    x = None\n    return x[0]',
      'examples',
    )
    assert.equal(crash.results[0].line, 3)
    assert.match(crash.results[0].error, /TypeError/)
    const broken = await run(
      pair,
      'py',
      'def find_pair(list, goal):\n    if goal\n        return 1',
      'examples',
    )
    assert.equal(broken.line, 2)
    assert.match(broken.error, /\w/)
    assert.match((await run(pair, 'py', 'x = 1', 'examples')).error, /named `find_pair`/)
    const loop = await run(
      pair,
      'py',
      'def find_pair(list, goal):\n    while True:\n        pass',
      'examples',
    )
    assert.equal(loop.results[0].late, true)
    const slow = await run(
      pair,
      'py',
      'def find_pair(list, goal):\n    for i in range(len(list)):\n        for j in range(i + 1, len(list)):\n            if list[i] + list[j] == goal:\n                return [i, j]',
      'all',
    )
    assert.equal(slow.slow, true)
  },
}
async function bank() {
  let failed = 0
  for (const p of problems)
    for (const lang of ['js', 'ts', 'py']) {
      const from = Date.now()
      const r = await run(p, lang, lang === 'py' ? p.py : p.js, 'all')
      const bad = r.error || r.passed !== r.total
      const big = r.results.find((x) => x.big)
      if (bad || (big && big.ms > J.limits[lang] / 3)) {
        if (bad) failed++
        const miss = r.results.find((x) => !x.ok)
        console.log(
          (bad ? 'FAIL ' : 'slow ') +
            p.id +
            ' ' +
            lang +
            ' ' +
            (Date.now() - from) +
            ' ms, large ' +
            Math.round(big?.ms || 0),
          r.error || miss?.error || (miss ? J.show(miss.got) + ' instead of ' + J.show(miss.want) : ''),
        )
      }
    }
  console.log(problems.length + ' problems, ' + failed + ' failed runs')
  return failed
}
async function main() {
  let failed = 0
  const only = process.argv.includes('--bank') ? {} : { ...checks, ...python }
  for (const [name, check] of Object.entries(only))
    try {
      await check()
      console.log('PASS ' + name)
    } catch (e) {
      failed++
      console.error('FAIL ' + name + '\n' + e.stack.slice(0, 900))
    }
  if (process.argv.includes('--bank')) failed += await bank()
  J.release()
  process.exit(failed ? 1 : 0)
}
main()
