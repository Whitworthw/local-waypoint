'use strict'

// Run with Node 22+ in the practice app. Only the checked-in lesson data runs here.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const files = [
  'method-notes',
  'concept-visuals',
  'morning-bank',
  'morning-arrays',
  'morning-plan',
  'morning',
]
const source = files
  .map((f) => fs.readFileSync(path.join(__dirname + '/../lab', f + '.js'), 'utf8'))
  .join('\n')
const { topics, conceptSteps, morningBank, morningUses, morningArrays, arrayUses, cramQuestion } =
  vm.runInNewContext(
    source + '\n;({topics,conceptSteps,morningBank,morningUses,morningArrays,arrayUses,cramQuestion})',
  )

const text = (s) => typeof s === 'string' && s.trim().length > 0
const words = (s) => s.trim().split(/\s+/).length
const keys = (obj) => Object.keys(obj).sort()

// Each example ends with an expression. Isolate repeated variable names and support await.
async function checkResult(code, expected, id) {
  const lines = code.trim().split('\n')
  const expression = lines.pop()
  const run = () =>
    vm.runInNewContext(
      '(async () => {\n' + lines.join('\n') + '\nreturn ' + expression + '\n})()',
      {},
      { filename: id, timeout: 1000 },
    )
  if (expected.startsWith('Throws ')) {
    await assert.rejects(run, { name: expected.slice(7) }, id)
    return
  }
  // The answer choices include JS values such as undefined and { id: 4 }.
  const target = vm.runInNewContext('(' + expected + ')', {}, { timeout: 1000 })
  const actual = structuredClone(await run())
  assert.deepEqual(actual, structuredClone(target), id)
  return actual
}

function checkDiagram(key, value) {
  const [start, step, end, why] = conceptSteps[key]
  for (const row of [start, step, end]) {
    assert(Array.isArray(row) && row.length >= 2 && row.every(text), key + ' diagram row')
  }
  assert(text(why), key + ' diagram explanation')
  // Diagrams mark highlights with *, and may show the final value in an equation.
  const shown = Array.from(end.slice(1), (s) => s.replace(/^\*/, '').replace(/^.* = /, ''))
  const values = Array.isArray(value) ? value : [value]
  const labels = values.map((v) => (Array.isArray(v) ? JSON.stringify(v).replaceAll(',', ', ') : String(v)))
  if (key === 'join' && shown[0] === 'One string') {
    assert(why.includes(value), 'join diagram must show the whole path')
  } else {
    assert.deepEqual(shown, labels, key + ' diagram output')
  }
}

async function check() {
  assert.deepEqual(keys(conceptSteps), [...keys(topics), 'ternary'].sort())
  for (const [key, t] of Object.entries(topics)) {
    assert(text(t.useCase) && words(t.useCase) <= 20, key + ' UI scenario')
    assert(text(t.uiExample) && t.uiExample.split('\n').length <= 4, key + ' short example')
    const example = t.uiExample.match(/^([\s\S]+?)\s+\/\/\s+([^\n]+)$/)
    assert(example, key + ' needs a result comment on the last line')
    checkDiagram(key, await checkResult(example[1], example[2], key + ' UI example'))
  }
  checkDiagram('ternary', 'Close')

  const allKeys = [...keys(morningBank), ...keys(morningArrays)].sort()
  assert.deepEqual(allKeys, keys(conceptSteps), 'questions cover every diagram exactly once')
  let total = 0
  for (const [bank, uses] of [
    [morningBank, morningUses],
    [morningArrays, arrayUses],
  ]) {
    assert.deepEqual(keys(uses), keys(bank), 'scenarios match their bank')
    for (const [key, cards] of Object.entries(bank)) {
      assert.equal(cards.length, 2, key)
      assert.equal(uses[key].length, 2, key)
      assert.notEqual(uses[key][0], uses[key][1], key + ' repeated scenario')
      for (const [i, card] of cards.entries()) {
        const id = key + ' card ' + (i + 1)
        const [prompt, code, answer, a, b, tip] = card
        assert(card.length === 6 && card.every(text), id + ' card fields')
        assert(text(uses[key][i]) && uses[key][i] !== prompt, id + ' scenario')
        assert.equal(new Set([answer, a, b]).size, 3, id + ' choices')
        assert(words(tip) <= 18, id + ' takeaway')
        const q = cramQuestion({ plan: [{ key }], positions: [0, 2] }, i)
        assert.equal(q.useCase, uses[key][i], id + ' displayed scenario')
        assert.equal(q.prompt, prompt, id + ' displayed question')
        await checkResult(code, answer, id)
        total++
      }
    }
  }
  console.log(
    'Passed ' +
      keys(topics).length +
      ' UI examples, ' +
      allKeys.length +
      ' diagrams and ' +
      total +
      ' question scenarios and answers.',
  )
}

check().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
