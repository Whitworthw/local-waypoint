'use strict'

// Run with Node 22+ using node check-drills.cjs [app-directory].
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(process.argv[2] || __dirname + '/../lab')
const read = (file) => fs.readFileSync(path.join(root, file + '.js'), 'utf8')
const harness = read('course').match(/^(?:async\s+)?function\s+testHarness\s*\([\s\S]*?^\}/m)?.[0]
assert(harness, 'Cannot find testHarness in course.js')

// Share the same globals as the bundled scripts, without creating any UI.
const context = vm.createContext({ structuredClone })
for (const file of [
  'method-notes',
  'reps-core',
  'reps-async',
  'reps-find',
  'reps-order',
  'reps-values',
  'reps-slice',
  'ui-closures',
  'closure-course',
]) {
  vm.runInContext(read(file), context, { filename: file + '.js' })
}
vm.runInContext('class CodingExercise {}', context)
vm.runInContext(read('drills'), context, { filename: 'drills.js' })
const { drillBank, drillTask, topicGroups, hintSyntax, banks } = vm.runInContext(
  '({drillBank, drillTask, topicGroups, hintSyntax, banks:[coreReps,asyncReps,findReps,orderReps,valueReps,sliceReps]})',
  context,
)
const text = (s) => typeof s === 'string' && s.trim().length > 0
const prompts = new Set()

// Exercise the actual worker checks in isolation from all answer-bank globals.
async function run(task, body, id, preview = false) {
  const cases = preview ? task.cases.slice(0, 1) : task.cases
  const input = structuredClone(cases)
  let result
  const signature = task.factory
    ? 'const solve = function ' + task.factory
    : (task.async ? 'async ' : '') + 'function solve'
  const code =
    '"use strict";\n' +
    signature +
    '(' +
    task.params.join(',') +
    ') {\n' +
    body +
    '\n};\n' +
    harness +
    '\ntestHarness(input, ' +
    preview +
    ', ' +
    Boolean(task.factory) +
    ')'
  await vm.runInNewContext(
    code,
    {
      input,
      structuredClone,
      postMessage: (data) => {
        result = structuredClone(data)
      },
    },
    { filename: id, timeout: 2000 },
  )
  const reports = preview ? result?.reports : result
  assert.equal(reports?.length, input.length, id + ' worker result count')
  assert.deepEqual(input, cases, id + ' answer modified a test input')
  return result
}

async function check(key, n) {
  const id = key + ' #' + (n + 1)
  const card = drillBank[key][n]
  assert(Array.isArray(card) && card.length === 4, id + ' card shape')
  const [prompt, answer, cases, why] = card
  assert(text(prompt) && text(why) && typeof answer === 'function', id + ' missing card content')
  const normalized = prompt.trim().replace(/\s+/g, ' ').toLowerCase()
  assert(!prompts.has(normalized), id + ' duplicate prompt: ' + prompt)
  prompts.add(normalized)
  assert(Array.isArray(cases) && cases.length === 3, id + ' needs three inputs')
  const original = structuredClone(cases)
  assert.equal(new Set(original.map((args) => JSON.stringify(args))).size, 3, id + ' repeated inputs')

  const task = await drillTask(key, n)
  assert.deepEqual(structuredClone(cases), original, id + ' task generation changed its inputs')
  assert(
    Array.isArray(task.params) &&
      task.params.length &&
      task.params.every((p) => text(p) && /^[A-Za-z_$][\w$]*$/.test(p)),
    id + ' invalid parameters',
  )
  assert.equal(task.params.length, answer.length, id + ' parameter count')
  for (const field of ['prompt', 'solution', 'hint', 'why'])
    assert(text(task[field]), id + ' missing ' + field)
  assert(Array.isArray(task.keys) && task.keys.length, id + ' missing hint keys')
  for (const k of task.keys) assert(Object.hasOwn(hintSyntax, k), id + ' unknown hint ' + k)
  assert(Array.isArray(task.cases) && task.cases.length === 3, id + ' needs three generated test cases')

  const tests = structuredClone(task.cases)
  assert.deepEqual(JSON.parse(JSON.stringify(tests)), tests, id + ' test data must round-trip through JSON')
  for (const [i, pair] of tests.entries()) {
    const label = id + ' case ' + (i + 1)
    assert(Array.isArray(pair) && pair.length === 2, label + ' expected args and output')
    const [args, expected] = pair
    assert(Array.isArray(args) && args.length === task.params.length, label + ' argument count')
    assert.deepEqual(args, original[i], label + ' wrong input')
    const actual = await answer(...args)
    assert.deepEqual(args, original[i], label + ' reference changed its input')
    assert(!Array.isArray(actual) || !args.includes(actual), label + ' reference reused an input array')
    assert.deepEqual(structuredClone(actual), expected, label + ' wrong expected answer')
  }

  const exercise = { ...task, cases: tests }
  const reports = await run(exercise, task.solution, id)
  reports.forEach((report, i) =>
    assert.equal(
      report.pass,
      true,
      id +
        ' case ' +
        (i + 1) +
        ' expected ' +
        JSON.stringify(tests[i][1]) +
        ', got ' +
        report.actual +
        ' ' +
        (report.issue || ''),
    ),
  )
  const fixed = await run(exercise, 'return ' + JSON.stringify(tests[0][1]) + ';', id)
  assert(
    fixed.some((result) => !result.pass),
    id + ' accepts a constant answer',
  )
}

async function checkClosures() {
  assert.equal(drillBank.uiClosures.length, 10)
  let events = 0
  for (let n = 0; n < drillBank.uiClosures.length; n++) {
    const id = 'uiClosures #' + (n + 1)
    const task = structuredClone(await drillTask('uiClosures', n))
    for (const field of [
      'title',
      'goal',
      'prompt',
      'memory',
      'hint',
      'why',
      'factory',
      'handler',
      'template',
      'solution',
    ]) {
      assert(text(task[field]), id + ' missing ' + field)
    }
    assert(
      task.keys.includes('closure') && Object.hasOwn(hintSyntax, 'closure'),
      id + ' missing closure hint',
    )
    assert.equal(task.cases.length, 3, id + ' needs three sequences')
    assert.deepEqual(
      JSON.parse(JSON.stringify(task.cases)),
      task.cases,
      id + ' data must round-trip through JSON',
    )
    const reports = await run(task, task.solution, id)
    for (const [i, [args, expected]] of task.cases.entries()) {
      const label = id + ' case ' + (i + 1)
      const calls = args.at(-1)
      assert.equal(args.length, task.params.length + 1, label + ' factory parameters plus events')
      assert(
        calls.length &&
          calls.every((call) => Array.isArray(call) && call.length <= task.eventParams.length),
        label + ' invalid events',
      )
      assert.equal(expected.length, calls.length, label + ' needs one result per event')
      events += calls.length
      assert.equal(reports[i].pass, true, label + ' ' + (reports[i].issue || reports[i].actual))
      assert.deepEqual(JSON.parse(reports[i].actual), expected, label + ' displayed results')
    }
    const wrong = await run(task, 'return ' + JSON.stringify(task.cases[0][1]) + ';', id)
    assert(
      wrong.every((r) => !r.pass && /return a function/i.test(r.issue)),
      id + ' must require a handler',
    )
    const preview = await run(task, task.solution, id, true)
    assert.deepEqual(preview.reports, reports.slice(0, 1), id + ' preview disagrees with grading')
  }
  const counter = structuredClone(await drillTask('uiClosures', 0))
  const clicks = await run(
    counter,
    'let count = 0; return () => { console.log(++count); return count; };',
    'counter preview',
    true,
  )
  assert.deepEqual(clicks.logs, ['1', '2', '3'])
  assert.equal(clicks.reports[0].pass, true)
  const reset = await run(counter, 'return () => { let count = 0; return ++count; };', 'reset on every tap')
  assert.equal(reset[0].pass, false)
  assert.deepEqual(JSON.parse(reset[0].actual), [1, 1, 1])
  const missing = await run(counter, 'return () => {};', 'missing handler return')
  assert(missing.every((r) => !r.pass && /undefined/.test(r.issue)))
  console.log('10 UI closures, 30 cases,', events, 'events, preview and invalid-handler checks passed.')
}

async function main() {
  const previewTask = await drillTask('map', 0)
  const input = structuredClone(previewTask.cases.slice(0, 1))
  let preview
  await vm.runInNewContext(
    'function solve(heights){ console.log("Input", heights); ' +
      previewTask.solution +
      ' }\n' +
      harness +
      '\ntestHarness(input,true)',
    {
      input,
      postMessage: (value) => {
        preview = structuredClone(value)
      },
    },
    { timeout: 1000 },
  )
  assert(preview.reports.length === 1 && preview.reports[0].pass)
  assert.deepEqual(preview.logs, ['Input [2,5,8]'])
  const { drillScore, validDrillData } = vm.runInContext('({drillScore, validDrillData})', context)
  const run = {
    type: 'run',
    status: 'passed',
    code: 'return [];',
    message: '3 / 3 tests passed',
    at: '2025-01-01',
  }
  const part = { n: 0, draft: run.code, events: [run] }
  assert(drillScore(part).passed && !drillScore(part).review)
  assert(!drillScore({ ...part, draft: 'edited' }).passed, 'an edited answer needs another run')
  assert(
    !drillScore({ ...part, events: [run, { type: 'answer' }] }).review,
    'reading after passing is fine',
  )
  for (const event of [
    { type: 'hint' },
    { type: 'tutor' },
    { type: 'answer' },
    { type: 'skip' },
    { ...run, status: 'failed' },
  ]) {
    const score = drillScore({ ...part, events: [event, run] })
    assert(score.passed && score.review, event.type + ' before a pass must stay in the retry list')
  }
  const data = { last: 'map', topics: { map: [{ done: false, index: 0, parts: [part] }] } }
  assert(validDrillData(data))
  assert(!validDrillData({ ...data, last: 'constructor' }))
  assert(!validDrillData({ ...data, topics: { map: [{ done: false, index: 1, parts: [part] }] } }))
  const topics = [...topicGroups.flatMap((group) => group[1]), 'ternary'].sort()
  assert.equal(topics.length, 42)
  assert.deepEqual(
    [...banks].flatMap((bank) => Object.keys(bank)).sort(),
    topics,
    'duplicate or missing bank topics',
  )
  assert.deepEqual(Object.keys(drillBank).sort(), [...topics, 'uiClosures'].sort(), 'incomplete drillBank')
  for (const key of topics) {
    assert(Array.isArray(drillBank[key]) && drillBank[key].length === 10, key + ' needs ten questions')
    for (let n = 0; n < 10; n++) await check(key, n)
  }
  console.log(
    topics.length,
    'topics,',
    prompts.size,
    'unique questions,',
    prompts.size * 3,
    'solution cases, JSON, input integrity and constant-answer checks passed.',
  )
  await checkClosures()
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
