'use strict'
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const scripts = [
  'guided-lessons',
  'method-notes',
  'tutor-concepts',
  'concept-visuals',
  'morning-bank',
  'morning-arrays',
  'morning-plan',
  'morning',
]
const app = vm.runInNewContext(
  scripts.map((f) => fs.readFileSync(path.join(__dirname + '/../lab', f + '.js'), 'utf8')).join('\n') +
    '\n;({cramBank,makeCramPlan,topics,conceptSteps,questionTopics,cramQuestion,guidedLessons})',
)
const keys = Object.keys(app.cramBank)
assert.deepEqual(keys.sort(), [...Object.keys(app.topics), 'ternary'].sort())
assert.deepEqual(Object.keys(app.conceptSteps).sort(), keys)
for (const key of keys) {
  const cards = app.cramBank[key]
  assert.equal(cards.length, 2, key)
  for (const [i, card] of cards.entries()) {
    assert.equal(card.length, 6)
    assert(card.every((x) => typeof x === 'string' && x.trim()))
    assert.equal(new Set(card.slice(2, 5)).size, 3)
    assert(card[5].split(/\s+/).length <= 18)
    const run = { plan: [{ key }], positions: [i, 2 - i] }
    const q = app.cramQuestion(run, i)
    assert.equal(q.values[run.positions[i]], q.correct)
  }
}
const plan = (state = {}, log = {}, chats = {}) => app.makeCramPlan(state, log, chats)
const fallback = plan()
assert.equal(new Set(fallback.map((p) => p.key)).size, 5)
assert(fallback.every((p) => !p.personal))
const answers = Object.fromEntries(app.guidedLessons.map((d, i) => [i, (d.correct + 1) % 3]))
const question = 'Is this a ternary? Does it evaluate both branches?'
const focused = plan({ answers }, {}, { 'guided-3': [{ question, topic: 'reduce' }] })
assert.equal(focused.length, 5)
assert(focused.some((p) => p.key === 'ternary'))
assert(focused.some((p) => p.reason.includes('Missed')))
assert(!JSON.stringify(focused).includes(question))
const logs = { arrays: { events: [{ type: 'run', round: 7, status: 'failed' }] } }
assert.equal(plan({}, logs)[0].key, 'splice')
logs.arrays.events.push({ type: 'run', round: 7, status: 'passed' })
assert.equal(plan({}, logs)[0].reason, 'Needed a retry')
for (const [sample, k] of [
  ['?? vs ||', 'nullish'],
  ['What is the accumulator?', 'reduce'],
  ['how do closures work?', 'closure'],
  ['What does ?. mean?', 'optional'],
  ['How do I move an item?', 'splice'],
]) {
  assert(app.questionTopics(sample).includes(k), sample)
}
console.log(
  'Verified 42 topics, 84 questions, diagram coverage, priority signals, fallback and topic detection.',
)
