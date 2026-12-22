'use strict'
// Saved extras survive damage and merge without losing work. Reviews are spaced. SQL gives the right rows.
const assert = require('node:assert/strict')
const { clean, extraNames, mergeExtra, review } = require('../course/extras.js')
const quiz = require('../course/quiz.js')
const sql = require('../course/sql.js')

for (const name of extraNames)
  for (const junk of [null, 5, 'x', [], { cards: 5, levels: [], pens: {}, seen: 3, runs: 'a', game: 4 }]) {
    const once = clean(name, junk)
    assert.deepEqual(clean(name, once), once, name)
    assert.deepEqual(mergeExtra(name, once, once), once, name)
  }
const now = Date.now()
const pen = (id, at, js, gone) => ({ id, at, js, gone, name: id, kind: 'web', html: '', css: '' })
let merged = mergeExtra(
  'playground',
  { pens: [pen('aaaa', now - 5, 'old'), pen('bbbb', now, 'only here')], at: now },
  { pens: [pen('aaaa', now, 'new'), pen('cccc', now, 'x', true)], at: now - 9 },
)
assert.equal(merged.pens.find((p) => p.id === 'aaaa').js, 'new')
assert.equal(merged.pens.length, 3)
assert.equal(merged.pens.find((p) => p.id === 'cccc').gone, true, 'A deleted pen stays deleted')
merged = mergeExtra(
  'arcade',
  { levels: { a: 3 }, parts: 5, at: now },
  { levels: { a: 1, b: 2 }, parts: 90, at: 5 },
)
assert.deepEqual([merged.levels, merged.parts], [{ a: 3, b: 2 }, 5], 'Stars stay, spent parts stay spent')

let card
const waits = []
for (let i = 0; i < 6; i++) {
  card = review(card, true, now)
  waits.push(card.due)
}
for (let i = 1; i < 5; i++) assert.ok(waits[i] > waits[i - 1], 'Each right answer waits longer')
card = review(card, false, now)
assert.equal(card.box, 0)

// A test ends only after every question was right once, and scores the first try.
let run = quiz.startRun(quiz.byModule('js').slice(0, 4))
let missed = false
for (let i = 0; !quiz.finished(run); i++) {
  assert.ok(i < 20)
  const { order } = quiz.current(run)
  const right = order.indexOf(0)
  run = quiz.answer(run, missed ? right : (right + 1) % order.length)
  missed = true
  run = quiz.advance(run)
}
assert.equal(quiz.score(run), 3)

const tables = {
  people: [
    { id: 1, name: 'Ana', team: 1, pay: 50 },
    { id: 2, name: 'Bo', team: 1, pay: 70 },
    { id: 3, name: 'Cy', team: null, pay: null },
  ],
  teams: [
    { id: 1, label: 'Web' },
    { id: 2, label: 'Data' },
  ],
}
for (const [query, expected] of [
  ['SELECT name FROM people WHERE pay > 40 ORDER BY pay DESC', [['Bo'], ['Ana']]],
  ['SELECT count(*), count(pay), avg(pay) FROM people', [[3, 2, 60]]],
  [
    'SELECT t.label, count(p.id) AS n FROM teams t LEFT JOIN people p ON p.team = t.id GROUP BY t.label ORDER BY n',
    [
      ['Data', 0],
      ['Web', 2],
    ],
  ],
  ['SELECT name FROM people WHERE team = NULL', []],
  ['SELECT name FROM people WHERE team IS NULL', [['Cy']]],
  [
    'WITH x AS (SELECT * FROM people WHERE pay IS NOT NULL) SELECT name, sum(pay) OVER (ORDER BY id) AS s FROM x',
    [
      ['Ana', 50],
      ['Bo', 120],
    ],
  ],
]) {
  const out = sql.run(query, tables)
  const rows = Array.isArray(out) ? out : out.rows
  assert.deepEqual(
    rows.map((r) => (Array.isArray(r) ? r : Object.values(r))),
    expected,
    query,
  )
}
assert.throws(() => sql.run('SELECT nope FROM people', tables))
console.log('PASS damaged saves, merging, spaced review, scoring and SQL')
