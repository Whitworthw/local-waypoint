'use strict'

// Run with node tests/check-interviews.cjs [app-directory]. No browser or network needed.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const root = path.resolve(process.argv[2] || __dirname + '/../lab')
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
const harness = read('course.js').match(/^(?:async\s+)?function\s+testHarness\s*\([\s\S]*?^\}/m)?.[0]
assert(harness, 'Cannot find testHarness in course.js')
const { interviewBank, hintSyntax } = structuredClone(
  vm.runInNewContext(
    read('method-notes.js') + '\n' + read('interview-bank.js') + '\n;({interviewBank, hintSyntax})',
  ),
)
const text = (value) => typeof value === 'string' && value.trim().length > 0

// Match the site's solve signature and worker message without starting the UI.
async function run(part, body, cases = part.cases) {
  let reports
  const input = structuredClone(cases)
  const source =
    '"use strict";\nfunction solve(' +
    part.params.join(',') +
    ') {\n' +
    body +
    '\n}\n' +
    harness +
    '\ntestHarness(input)'
  await vm.runInNewContext(
    source,
    {
      input,
      postMessage: (value) => {
        reports = value
      },
    },
    { filename: part.title, timeout: 2000 },
  )
  assert.equal(reports?.length, cases.length, part.title + ' report count')
  return { reports, input }
}

async function checkPart(part) {
  const name = part.title
  for (const k of ['title', 'prompt', 'starter', 'hint', 'solution', 'why']) {
    assert(text(part[k]), name + ' missing ' + k)
  }
  assert(part.starter.trimStart().startsWith('//'), name + ' starter must be a comment')
  assert(Array.isArray(part.params) && part.params.length && part.params.every(text), name + ' parameters')
  assert(Array.isArray(part.keys) && part.keys.length, name + ' hint keys')
  for (const key of part.keys) {
    assert(Object.hasOwn(hintSyntax, key), name + ' unknown hint key ' + key)
    assert(text(hintSyntax[key].call) && text(hintSyntax[key].read), name + ' incomplete hint ' + key)
  }
  assert(Array.isArray(part.cases) && part.cases.length >= 4, name + ' needs at least four cases')
  for (const [i, test] of part.cases.entries()) {
    const label = name + ' case ' + (i + 1)
    assert(Array.isArray(test) && test.length === 2, label + ' must contain input and expected output')
    assert(Array.isArray(test[0]) && test[0].length === part.params.length, label + ' argument count')
  }

  const { reports, input } = await run(part, part.solution)
  assert.deepEqual(input, part.cases, name + ' solution changed its input')
  reports.forEach((report, i) =>
    assert(
      report.pass,
      name +
        ' case ' +
        (i + 1) +
        ' expected ' +
        JSON.stringify(part.cases[i][1]) +
        ', got ' +
        report.actual +
        ' ' +
        (report.issue || ''),
    ),
  )

  const missing = await run(part, 'return;')
  assert(
    missing.reports.every((r) => !r.pass && r.issue),
    name + ' accepted a missing answer',
  )
  const fixed = await run(part, 'return ' + JSON.stringify(part.cases[0][1]) + ';')
  assert(
    fixed.reports.some((r) => !r.pass),
    name + ' accepted a constant answer',
  )
  const lists = part.cases.filter(([args]) => Array.isArray(args[0]))
  if (lists.length) {
    const reused = await run(part, 'return arguments[0];', lists)
    assert(
      reused.reports.every((r) => !r.pass && r.issue),
      name + ' missed a reused input array',
    )
    const changed = await run(part, 'arguments[0].push(0); return null;', lists)
    assert(
      changed.reports.every((r) => !r.pass && r.issue),
      name + ' missed an input change',
    )
  }
}

async function main() {
  assert.deepEqual(
    JSON.parse(JSON.stringify(interviewBank)),
    interviewBank,
    'Mock data must round-trip through JSON',
  )
  assert.deepEqual(
    interviewBank.map((mock) => mock.id),
    ['search', 'tree', 'cards'],
    'Mock IDs or order changed',
  )
  for (const mock of interviewBank) {
    const name = mock.id
    assert(text(mock.title) && text(mock.scenario), name + ' title and scenario')
    assert(
      Array.isArray(mock.clarify) && mock.clarify.length === 2 && mock.clarify.every(text),
      name + ' clarifying questions',
    )
    assert.deepEqual(
      mock.parts.map((part) => part.minutes),
      [10, 15, 15],
      name + ' stage timing',
    )
    assert.equal(mock.followups.length, 3, name + ' follow-up count')
    for (const [i, pair] of mock.followups.entries()) {
      const id = name + ' follow-up ' + (i + 1)
      assert(Array.isArray(pair) && pair.length === 2 && pair.every(text), id + ' question and answer')
      // Follow-ups refer to real DOM elements, so check syntax without running them.
      new vm.Script(pair[1], { filename: id })
    }
    for (const part of mock.parts) await checkPart(part)
    console.log(
      name,
      '40 minutes,',
      mock.parts.flatMap((p) => p.cases).length,
      'solution cases, input checks, negative tests and follow-up syntax passed.',
    )
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
