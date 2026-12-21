'use strict'
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')

const root = path.resolve(process.argv[2] || __dirname + '/../lab')
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
const harness = read('course.js').match(/^(?:async\s+)?function\s+testHarness\s*\([\s\S]*?^\}/m)?.[0]
const fmt = vm.runInNewContext(
  read('course.js').match(/^const fmt\s*=[\s\S]*?(?=^const inputText)/m)[0] + '\nfmt',
)
assert(harness, 'Cannot find testHarness in course.js')

async function check(d, guided) {
  const name = d.title
  assert(name && d.solution && d.hint && d.why && d.prompt, 'Missing lesson fields')
  assert(Array.isArray(d.cases) && d.cases.length > 1, name)
  assert(d.useCase && d.prompt.split(/(?<=[.!?])\s+(?=[A-Z])/).length <= 4, name + ' short instructions')
  assert.equal(d.caseLabels.length, d.cases.length, name + ' test scenarios')
  assert(
    d.caseLabels.every((label) => label.trim()),
    name + ' test labels',
  )
  assert(d.steps.length >= 2 && d.steps.length <= 4, name + ' short walkthrough')
  for (const [instruction, value] of d.steps) {
    assert(instruction.trim() && instruction.split(/\s+/).length <= 16, name + ' short step')
    assert(value.trim() && value.length <= 44, name + ' step result')
  }
  assert.equal(d.steps.at(-1)[1], fmt(d.cases[0][1]), name + ' worked example matches first test')
  if (guided) {
    assert(d.predictionUse && d.readCode && d.readCode.split(/\s+/).length <= 19, name + ' reading cue')
    assert(d.recall && d.snippet && d.explain && d.tip && d.example, name)
    assert.equal(d.choices.length, 3, name)
    assert.equal(new Set(d.choices).size, 3, name)
    assert(Number.isInteger(d.correct) && d.choices[d.correct] !== undefined, name)
  }
  for (const [args, want] of d.cases) {
    assert(Array.isArray(args) && args.length === d.params.length, name)
    assert.notEqual(want, undefined, name)
  }

  const signature = (d.async ? 'async ' : '') + 'function solve(' + d.params.join(',') + ')'
  async function run(body, cases = d.cases) {
    let reports
    const input = structuredClone(cases)
    const runner = new Function(
      'postMessage',
      '"use strict";\n' + signature + '{\n' + body + '\n}\n' + harness + '\nreturn testHarness;',
    )((r) => {
      reports = r
    })
    await runner(input)
    assert.equal(reports?.length, cases.length, name + ' report count')
    return { reports, input }
  }
  const { reports, input } = await run(d.solution)
  assert.deepEqual(input, d.cases, name + ' changed the input')
  reports.forEach((r, i) => assert.equal(r.pass, true, name + ' case ' + (i + 1) + ' ' + JSON.stringify(r)))
  const missing = await run('return;')
  assert(
    missing.reports.every((r) => !r.pass && r.issue),
    name + ' accepted missing return',
  )
  const fixed = await run('return ' + JSON.stringify(d.cases[0][1]) + ';')
  assert(
    fixed.reports.some((r) => !r.pass),
    name + ' accepted constant result',
  )
  const arrayCases = d.cases.filter(([args]) => Array.isArray(args[0]))
  if (arrayCases.length) {
    const same = await run('return arguments[0];', arrayCases)
    assert(
      same.reports.every((r) => !r.pass && r.issue),
      name + ' accepted input reference',
    )
    const changed = await run('arguments[0].push(42); return null;', arrayCases)
    assert(
      changed.reports.every((r) => !r.pass && r.issue),
      name + ' missed mutation',
    )
  }
}

async function main() {
  for (const [file, key] of [
    ['lessons.js', 'lessons'],
    ['guided-lessons.js', 'guidedLessons'],
  ]) {
    const guided = key === 'guidedLessons'
    if (guided && !fs.existsSync(path.join(root, file))) {
      console.log('Skipped guided-lessons.js (absent)')
      continue
    }
    const bank = structuredClone(vm.runInNewContext(read(file) + '\n' + key))
    const minutes = bank.reduce((sum, x) => sum + x.minutes, 0)
    assert.equal(bank.length, 10, file)
    if (guided) {
      assert.equal(minutes, 30)
      assert(
        bank.some((d) => d.async),
        'Missing async drill',
      )
    }
    for (const d of bank) await check(d, guided)
    console.log(
      file,
      bank.length,
      'lessons,',
      minutes,
      'min,',
      bank.flatMap((d) => d.cases).length,
      'solution cases passed. Input integrity and negative tests passed.',
    )
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
