'use strict'
// The judge of the coding problems in Node: right, wrong, slow, crashing, endless and broken
// solutions in every language. A worker thread stands in for the browser's worker.
// Add --bank to run every sample solution in every language as well.
const assert = require('node:assert/strict')
const { resolveObjectURL } = require('node:buffer')
const { Worker: Thread } = require('node:worker_threads')
const path = require('node:path')
const { buildSync } = require('esbuild')

let workers = 0 // running now
globalThis.Worker = class {
  constructor(url) {
    workers++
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
    if (!this.gone) workers--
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

// Mistakes that people really make, as changes to the sample solutions.
const mutants = [
  ['first-repeat', 'return -1', 'return 0'],
  [
    'first-repeat',
    'if (seen.has(badge)) return badge',
    'if (badges.indexOf(badge) !== badges.lastIndexOf(badge)) return badge',
  ],
  ['two-charges', 'if (firstAt.has(missing))', 'if (firstAt.get(missing))'],
  ['two-charges', 'total - charge in first_at', 'first_at.get(total - charge)', 'py'],
  ['same-boxes', "[...items].sort().join(',')", "items.join(',')"],
  ['same-boxes', ".join(',')", ".join('')"],
  ['close-gaps', 'next++', 'next += 2'],
  ['mirror-voucher', ' || mirrored(left, right - 1)', ''],
  ['widest-banner', 'posts[left] < posts[right]', 'posts[left] > posts[right]'],
  ['three-entries', 'if (i > 0 && sorted[i] === sorted[i - 1]) continue', ''],
  ['busiest-stretch', 'total > best', 'total >= best'],
  ['fresh-playlist', 'Math.max(start, last + 1)', 'last + 1'],
  ['goal-days', 'while (total', 'if (total'],
  ['formula-brackets', '!== partner[ch]', '=== undefined'],
  ['formula-brackets', 'open.length ? open.at(-1) : -1', '-1'],
  ['days-until-more', '] < orders[i]', '] <= orders[i]'],
  ['price-tier', '<= quantity', '< quantity'],
  ['log-spans', 'to + 1', 'to'],
  ['ring-log', 'ring[low] <= ring[middle]', 'ring[low] < ring[middle]'],
  ['newest-reply-first', 'return previous', 'return replies'],
  ['one-visitor-log', 'north || south', 'north'],
  ['cancel-from-the-back', 'return start.next', 'return jobs'],
  ['approval-levels', 'Math.max', 'Math.min'],
  ['settings-drift', 'live.val === approved.val', 'live'],
  ['lopsided-belts', '>= 2', '> 2'],
  ['largest-spill', "!== '#' || seen[row][col]", "!== '#' || col < 0"],
  ['robot-to-the-dock', 'wave = next', 'wave = next.slice(0, 1)'],
  ['nearest-help-desk', '[...desks]', '[desks[0]]'],
  ['largest-invoices', '.sort((a, b) => b - a)', '.sort().reverse()'],
  ['nearest-repair-crews', 'a.index > b.index', 'a.index < b.index'],
  ['outage-minutes', 'if (end <= covered) continue', ''],
  ['add-a-booking', 'block[1] < start', 'block[1] <= start'],
  ['loading-docks', '<= arrival', '< arrival'],
  ['speaking-order', 'orders.push([...order])', 'orders.push(order)'],
  ['exact-packs', 'add(i, left', 'add(i + 1, left'],
  ['welcome-bags', 'bag.length -= count', ''],
  ['promo-calendar', 'day - rest', 'day - 1'],
  ['credit-packs', 'fewest[credits] === Infinity ? -1 : fewest[credits]', 'fewest[credits]'],
  ['cheapest-aisle-route', '=== -1 ? Infinity', '=== -1 ? 0'],
  ['add-long-numbers', ' || carry)', ')'],
  ['add-long-numbers', /const digits = \[\][^]*join\(''\)/, 'return String(Number(a) + Number(b))'],
  ['turn-the-photo', 'pixels.reverse()', ''],
  ['live-viewers', '<= second - this.span', '< second - this.span'],
  ['profile-cache', 'this.names.delete(id)\n    this.names.set(id, name)\n    return name', 'return name'],
  ['settings-history', '[0] <= time', '[0] < time'],
  ['fresh-playlist', 'max(start, last_at.get(song, -1) + 1)', 'last_at.get(song, -1) + 1', 'py'],
  ['goal-days', 'while total', 'if total', 'py'],
  ['exact-packs', 'packs[:]', 'packs', 'py'],
  ['ring-log', '<= number < ring', '< number < ring', 'py'],
  ['approval-levels', 'return 1 + max', 'return max', 'py'],
  ['profile-cache', '        self.names.move_to_end(id)\n        return self', '        return self', 'py'],
  ['nearest-help-desk', 'queue.popleft()', 'queue.pop()', 'py'],
]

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
    await at(box, 'js', 'class CountBox {}', undefined, /no method named `addMany`/)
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
  async 'what comes back is checked and named in plain words'() {
    const says = async (p, code, words, lang = 'js') => {
      const r = await run(p, lang, code, 'examples')
      assert.equal(r.passed, 0, code)
      const { error } = r.error ? r : r.results[0]
      assert.match(error || '', words, code)
      assert.ok(!/undefined|target|harness/.test(error), error)
    }
    await says(
      pair,
      'const findPair = () => new Set([0, 1])',
      /returned a Set.*expect an array.*\[\.\.\.result\]/,
    )
    await says(pair, 'function* findPair() {\n  yield 0\n  yield 1\n}', /returned a generator/)
    await says(pair, 'const findPair = () => [Promise.resolve(0), 1]', /an array with a promise in it/)
    await says(pair, 'const findPair = () => ({ 0: 0, 1: 1 })', /returned an object/)
    await says(pair, 'const findPair = () => findPair', /returned a function/)
    await says(
      pair,
      'const findPair = () => {\n  const a = []\n  a.push(a)\n  return a\n}',
      /contains itself/,
    )
    await says(turn, 'const turnList = () => [3, 2, 1]', /returned an array.*first node of a linked list/)
    await says(turn, 'const turnList = (head) => (head ? head.val : 0)', /returned 1\. .*first node/)
    await says(flip, 'const flipTree = async (root) => root', /returned a promise/)
    await says(
      pair,
      'def find_pair(list, goal):\n    yield 0\n    yield 1',
      /returned a generator.*`list\(result\)`/,
      'py',
    )
    await says(pair, 'def find_pair(list, goal):\n    return {0, 1}', /returned a set.*expect a list/, 'py')
    await says(pair, 'def find_pair(list, goal):\n    return map(int, "01")', /returned a generator/, 'py')
    await says(
      pair,
      'def find_pair(list, goal):\n    a = []\n    a.append(a)\n    return a',
      /contains itself/,
      'py',
    )
    await says(
      turn,
      'def turn_list(head):\n    return [3, 2, 1]',
      /returned a list.*linked list, or None/,
      'py',
    )
    for (const code of ['[NaN, -Infinity]', '[0n, 1n]', '"0,1"', '[0, 1, undefined]', '["0", "1"]', 'null'])
      assert.equal((await run(pair, 'js', 'const findPair = () => ' + code, 'examples')).passed, 0, code)
    // These are fine.
    for (const code of ['new Int32Array([0, 1])', '[-0, 1.0]'])
      assert.equal((await run(pair, 'js', 'const findPair = () => ' + code, 'examples')).passed, 2, code)
    assert.equal(
      (await run(pair, 'py', 'def find_pair(list, goal):\n    return 0, 1', 'examples')).passed,
      2,
    )
    // Nothing came back: the page can say so for nodes, too.
    const none = await run(flip, 'js', 'function flipTree(root) {}', 'examples')
    assert.equal(none.results[0].got, undefined)
    assert.equal(none.passed, 1, 'no node is an empty tree')
    assert.equal((await run(flip, 'py', 'def flip_tree(root):\n    pass', 'examples')).results[0].got, null)
  },
  async 'loops in trees and lists are found in both languages'() {
    for (const [p, lang, code, words] of [
      [
        turn,
        'js',
        'function turnList(head) {\n  if (head) head.next = head\n  return head\n}',
        /^Your list loops/,
      ],
      [
        flip,
        'js',
        'function flipTree(root) {\n  if (root) root.left = root\n  return root\n}',
        /^Your tree loops/,
      ],
      [
        turn,
        'py',
        'def turn_list(head):\n    if head:\n        head.next = head\n    return head',
        /^Your list loops/,
      ],
      [
        flip,
        'py',
        'def flip_tree(root):\n    if root:\n        root.left = root\n    return root',
        /^Your tree loops/,
      ],
    ])
      assert.match((await run(p, lang, code, 'examples')).results[0].error, words)
  },
  async 'a class of the learner’s own works for nodes'() {
    const js =
      'class ListNode {\n  constructor(val, next) {\n    this.val = val\n    if (next) this.next = next\n  }\n}\nfunction turnList(head) {\n  let last\n  for (; head; head = head.next) last = new ListNode(head.val, last)\n  return last\n}'
    assert.equal((await run(turn, 'js', js, 'all')).passed, 3)
    const py =
      'class ListNode:\n    def __init__(self, val, next=None):\n        self.val = val\n        self.next = next\n\ndef turn_list(head):\n    last = None\n    while head:\n        last = ListNode(head.val, last)\n        head = head.next\n    return last'
    assert.equal((await run(turn, 'py', py, 'all')).passed, 3)
  },
  async 'a different name or place is explained'() {
    const says = async (p, lang, code, words) =>
      assert.match((await run(p, lang, code, 'examples')).error, words, code)
    await says(pair, 'js', 'function twoSum() {}', /named `findPair`. Your code has `twoSum`. Rename it/)
    await says(pair, 'ts', 'const findpair = (a: number[]) => a', /Your code has `findpair`/)
    await says(pair, 'js', 'class Solution {\n  findPair() {}\n}', /inside something else/)
    await says(pair, 'js', 'const findPair = 4', /something else/)
    await says(pair, 'js', 'class findPair {}', /something else/)
    await says(pair, 'js', 'let findPair', /no value yet/)
    await says(box, 'js', 'const CountBox = () => {}', /a class named `CountBox`/)
    await says(box, 'js', 'class Box {}', /has `Box`. Rename it to `CountBox`/)
    await says(
      pair,
      'py',
      'def findPair(list, goal):\n    pass',
      /Your code has `findPair`. Rename it to `find_pair`/,
    )
    await says(
      pair,
      'py',
      'class Solution:\n    def find_pair(self, list, goal):\n        pass',
      /top level/,
    )
    await says(pair, 'py', 'find_pair = 3', /something else/)
    await says(pair, 'js', pair.py, /looks like Python/)
    await says(pair, 'py', pair.js, /looks like JavaScript/)
    await says(pair, 'js', 'function findPair(list: number[]) {}', /uses TypeScript/)
    // Extra and missing parameters are the learner's choice in JavaScript.
    assert.equal(
      (await run(pair, 'js', 'const findPair = (list, goal, memo = {}) => [0, 1]', 'examples')).passed,
      2,
    )
    assert.equal((await run(pair, 'js', 'const findPair = () => [0, 1]', 'examples')).passed, 2)
    const short = await run(pair, 'py', 'def find_pair(list):\n    return [0, 1]', 'examples')
    assert.match(short.results[0].error, /takes 1 positional.*The tests call `find_pair\(list, goal\)`/)
    assert.equal(short.results[0].line, undefined)
  },
  async 'classes: void methods, missing methods and self'() {
    // What a void method gives back doesn't matter.
    const chain = box.js.replace('this.n += n', 'this.n += n\n    return this')
    assert.equal((await run(box, 'js', chain, 'all')).passed, 3)
    assert.equal(
      (await run(box, 'py', box.py.replace('+= n', '+= n\n        return self'), 'all')).passed,
      3,
    )
    const old =
      'function CountBox(start) {\n  this.n = start\n}\nCountBox.prototype.addMany = function (n) {\n  this.n += n\n}\nCountBox.prototype.total = function () {\n  return this.n\n}'
    assert.equal((await run(box, 'js', old, 'all')).passed, 3)
    const camel = (await run(box, 'py', box.py.replace('add_many', 'addMany'), 'examples')).results[0]
    assert.match(camel.error, /no method named `add_many`.*rename `addMany`/)
    assert.equal(camel.call, 1)
    const self = (await run(box, 'py', box.py.replace('self, n)', 'n)'), 'examples')).results[0]
    assert.match(self.error, /Is `self` missing/)
    const late = await run(box, 'js', box.js.replace('total()', 'async total()'), 'examples')
    assert.match(late.results[0].error, /Your method `total` returned a promise/)
    const crash = (await run(box, 'py', box.py.replace('self.n += n', 'self.m += n'), 'examples'))
      .results[0]
    assert.equal(crash.line, 6)
    assert.equal(crash.call, 1)
  },
  async 'TypeScript with every common kind of type'() {
    const code = `type Pair = [number, number]
interface Seen<T> {
  has(key: T): boolean
  get(key: T): number | undefined
  readonly size: number
}
enum Side {
  Left,
  Right = 'right',
}
abstract class Store<K extends number, V = number> {
  protected abstract name: string
  constructor(
    private readonly data: Map<K, V> = new Map<K, V>(),
    public side: Side = Side.Left,
  ) {}
  look(key: K): V | undefined {
    return this.data.get(key)
  }
  save(key: K, value: V): this {
    this.data.set(key, value)
    return this
  }
}
class Index extends Store<number> {
  protected override name = 'index'
  declare extra: string
}
function first<T,>(list: readonly T[], test: (item: T, i: number) => boolean): T | null
function first<T,>(list: readonly T[], test: (item: T, i: number) => boolean): T | null {
  for (const [i, item] of list.entries()) if (test(item, i)) return item
  return null
}
const empty = [] as const satisfies readonly number[]
function findPair(this: void, list: number[], goal: number, limit?: number): Pair | number[] {
  const at = new Index()
  if (at.side !== Side.Left || first<number>([1, 2], (n) => n > 1)! !== 2) throw Error('types')
  for (let i = 0; i < list.length; i++) {
    const other = at.look(goal - list[i])
    if (other !== undefined) return [other, i] as Pair
    if (at.look(list[i]) === undefined) at.save(<number>list[i], i)
  }
  return [...empty]
}`
    const r = await run(pair, 'ts', code, 'all')
    assert.equal(r.passed, 4, r.error || r.results.find((x) => !x.ok)?.error)
    const row = code.split('\n').findIndex((l) => l.includes('const at =')) + 1
    const crash = await run(
      pair,
      'ts',
      code.replace('const at =', '(null as any).x; const at ='),
      'examples',
    )
    assert.equal(crash.results[0].line, row)
    const broken = await run(pair, 'ts', code.replace('const at =', 'const at = ='), 'examples')
    assert.equal(broken.line, row)
  },
  async 'syntax errors point at the right line and say what to do'() {
    const at = async (lang, code, line, words) => {
      const r = await run(pair, lang, code, 'examples')
      assert.equal(r.line, line, code + ' ' + r.error)
      assert.match(r.error, words, code)
    }
    const body = (text) => 'function findPair(list, goal) {\n  const a = 1\n' + text + '\n}'
    for (const lang of ['js', 'ts']) {
      await at(lang, body('  const b = "abc'), 3, /missing its closing quote/)
      await at(lang, body('  if (a > 1 {\n    return a\n  }'), 3, /Syntax error/)
      await at(lang, body('  const a = 2'), 3, /“a” is already declared/)
      await at(lang, body('  break'), 3, /only works inside a loop/)
      await at(lang, 'function findPair() {\n}\nreturn 1', 3, /outside of any function/)
      await at(lang, body('/* never closed'), 3, /missing its closing \*\//)
      await at(lang, body('  const b = `abc'), 3, /backtick/)
    }
    await at('js', body('  const b = “abc”'), 3, /curly quote/)
    await at('js', body('  const b = 010'), 3, /Invalid number/)
    await at('js', '#!/usr/bin/env node\nfunction findPair() {}', 1, /Syntax error/)
    const py = (text) => 'def find_pair(list, goal):\n    a = 1\n' + text
    await at('py', py('    b = "abc\n    return b'), 3, /unterminated string/)
    await at('py', py('    b = [1, 2\n    return b'), 3, /never closed/)
    await at('py', py('      return a'), 3, /IndentationError/)
    await at('py', py('    if a = 1:\n        return a'), 3, /SyntaxError/)
  },
  async 'printing: a lot, at the top level and in code that never ends'() {
    const many = await run(
      pair,
      'js',
      'console.log("top")\nfunction findPair() {\n  for (let i = 0; i < 5000; i++) console.log(i)\n  return [0, 1]\n}',
      'examples',
    )
    assert.equal(many.passed, 2)
    const [one, two] = many.results.map((r) => r.logs)
    assert.deepEqual([one[0], one[1], one.length], ['top', '0', 101])
    assert.equal(one.at(-1), '… and 4,901 more lines')
    assert.deepEqual([two[0], two.at(-1)], ['0', '… and 4,900 more lines'])
    const loop = await run(
      pair,
      'js',
      'function findPair(list) {\n  let i = 0\n  while (i < 3) console.log(list, i)\n}',
      'examples',
    )
    assert.equal(loop.results[0].late, true)
    assert.equal(loop.results[0].logs[0], '[2, 7, 11] 0')
    const load = await run(pair, 'js', 'console.log("here")\nthrow Error("no")', 'examples')
    assert.deepEqual(load.logs, ['here'])
    assert.equal(load.line, 2)
    // Large and circular values can't hang the output.
    const deep =
      'let v = 1\nfor (let i = 0; i < 6; i++) v = Array(60).fill(v)\nconst me = {}\nme.me = me\nfunction findPair() {\n  console.log(v, me)\n  return [0, 1]\n}'
    assert.equal((await run(pair, 'js', deep, 'examples')).passed, 2)
  },
  async 'values that stay between tests are explained'() {
    for (const [lang, code] of [
      ['js', 'const seen = new Map()\n' + pair.js.replace('  const seen = new Map()\n', '')],
      ['py', pair.py.replace('goal):\n    seen = {}', 'goal, seen={}):')],
    ]) {
      const r = await run(pair, lang, code, 'all')
      const miss = r.results.find((x) => !x.ok)
      assert.ok(miss, lang)
      assert.match(miss.why, /passes when it runs alone/)
    }
    const plain = await run(pair, 'js', 'const findPair = () => [0, 1]', 'all')
    assert.doesNotMatch(plain.results[2].why || '', /alone/)
  },
  async 'deep recursion on the large input is not called endless'() {
    const code =
      'function findPair(list, goal) {\n  const go = (i, seen) => {\n    if (seen.has(goal - list[i])) return [seen.get(goal - list[i]), i]\n    seen.set(list[i], i)\n    return go(i + 1, seen)\n  }\n  return go(0, new Map())\n}'
    const r = await run(pair, 'js', code, 'all')
    assert.equal(r.passed, 3)
    assert.match(r.results.at(-1).error, /too deeply for this large input/)
    assert.equal(r.slow, false)
  },
  async 'known wrong solutions fail'() {
    const byId = Object.fromEntries(problems.map((p) => [p.id, p]))
    for (const [id, from, to, lang = 'js'] of mutants) {
      const p = byId[id]
      const code = p[lang].replace(from, () => to)
      assert.notEqual(code, p[lang], id + ' has changed. Update its mutant.')
      const r = await run(p, lang, code, 'all')
      assert.ok(r.error || r.passed < r.total, id + ' accepts ' + to)
      assert.ok(!r.error, id + ' ' + r.error)
      const miss = r.results.find((x) => !x.ok)
      assert.ok(miss.args && (miss.error || miss.want !== undefined), id)
    }
    assert.ok(new Set(mutants.map(([id]) => byId[id].pattern)).size === patterns.length, 'every pattern')
  },
  async 'workers are cleaned up, also after two runs at once'() {
    J.release()
    assert.equal(workers, 0)
    const both = await Promise.all([
      run(pair, 'js', pair.js, 'all'),
      run(pair, 'js', 'const findPair = () => [0, 1]', 'all'),
    ])
    assert.deepEqual(
      both.map((r) => r.passed),
      [4, 2],
    )
    assert.equal(workers, 1, 'only the referee stays')
    let calls = 0
    for (const code of ['while (true) {}', 'function (', pair.js]) {
      const stop = J.judge(pair, 'js', code, {}, () => calls++)
      if (code === pair.js) await new Promise((r) => setTimeout(r, 20))
      stop()
      stop()
    }
    const again = await run(pair, 'js', pair.js, 'all')
    assert.equal(again.passed, 4, 'a run after a stop works')
    assert.equal(calls, 0)
    assert.equal(workers, 1)
    J.release()
    assert.equal(workers, 0)
  },
  async 'the checking worker failing is not the learner’s mistake'() {
    const p = { ...either, id: 'stuck', valid: '() => { for (;;) {} }' }
    const r = await run(p, 'js', p.js, 'examples')
    assert.match(r.error, /Checking your answer took too long/)
  },
  'values are compared by the rule of the problem'() {
    const as = (compare) => (a, b) => J.same({ compare }, a, b)
    assert.ok(as()([1, [2]], [1, [2]]) && !as()('1', 1) && !as()([1, 2], [2, 1]) && as()(-0, 0))
    assert.ok(!as('order')([NaN], [null]) && !as('close')(NaN, 0))
    assert.ok(J.same({ out: 'tree' }, null, []) && !J.same({ out: 'tree' }, undefined, [1]))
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
    // Text methods work the same in the bundled engine.
    const words =
      'def find_pair(list, goal):\n    s = "a b"\n    return [s.index("a"), s.count("b") if s.strip().split() == ["a", "b"] else 9]'
    assert.equal((await run(pair, 'py', words, 'examples')).passed, 2)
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
  async 'Python: deep recursion and endless generators end in the errors of Python'() {
    // One call per number, so a list of 990 fits below the limit of 1000 and one of 1010 doesn’t.
    const deep = (n, more = '') =>
      `import sys\n${more}\ndef find_pair(list, goal):\n    def down(n):\n        return 0 if n == 0 else 1 + down(n - 1)\n    return [0, 1] if down(${n}) else []`
    assert.equal((await run(pair, 'py', deep(990), 'examples')).results[0].error, undefined)
    const over = (await run(pair, 'py', deep(1010), 'examples')).results[0]
    assert.match(over.error, /^RecursionError: .*1000/)
    assert.equal(over.line, 5)
    const raised = await run(pair, 'py', deep(1010, 'sys.setrecursionlimit(2000)'), 'examples')
    assert.equal(raised.results[0].error, undefined)
    const endless = await run(
      pair,
      'py',
      'from itertools import count\ndef find_pair(list, goal):\n    a = [\n        *count()]\n    return a',
      'examples',
    )
    assert.match(endless.results[0].error, /ran out of space/)
    assert.equal(endless.results[0].line, 3)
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
