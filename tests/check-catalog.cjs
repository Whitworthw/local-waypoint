'use strict'
const assert = require('node:assert/strict')
const { lessons, units, paths, byUnit } = require('../course/catalog.js')
const { gradeBoard, describeBoard } = require('../course/workshop.js')
const { build, version, name } = require('../scripts/build.cjs')
assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length)
assert.equal(new Set(paths.map((p) => p.id)).size, paths.length)
assert.deepEqual(paths[0].lessons, lessons)
for (const p of paths) {
  assert.ok(p.modules.every(Boolean))
  assert.ok(p.lessons.length > 0)
  assert.equal(new Set(p.lessons).size, p.lessons.length)
}
for (const m of units) {
  assert.ok(
    paths.slice(1).some((p) => p.modules.includes(m)),
    m.id,
  )
  assert.ok(m.milestone && m.lessons.at(-1).final)
}
for (const l of lessons) {
  assert.ok(byUnit[l.unit] && /^[a-z0-9-]+$/.test(l.id), l.id)
  for (const key of ['title', 'why', 'task', 'hint', 'takeaway', 'example'])
    assert.ok(l[key]?.trim(), l.id + ' ' + key)
  assert.ok(l.steps.length >= 2 && l.minutes > 0, l.id)
  if (l.docs) assert.equal(new URL(l.docs).protocol, 'https:')
  if (l.mode === 'choice') {
    assert.equal(l.choices.length, l.reasons.length)
    assert.ok(l.choices[l.correct] && l.reasons[l.correct] && l.model && l.challenge, l.id)
  } else if (l.mode === 'board') {
    const moves = l.cards.map((c) => c.to)
    assert.ok(gradeBoard(l, moves).ok)
    assert.ok(
      !gradeBoard(
        l,
        l.cards.map(() => 0),
      ).ok,
    )
    assert.ok(describeBoard(l, moves).includes(l.cards[0].id))
    for (let i = 0; i < moves.length; i++) {
      assert.ok(
        !gradeBoard(
          l,
          moves.map((a, j) => (j === i ? (a + 1) % l.columns.length : a)),
        ).ok,
      )
    }
    if (l.capacity)
      assert.match(
        gradeBoard(
          l,
          moves.map(() => 1),
        ).feedback,
        /capacity|points/,
      )
  } else
    assert.ok(
      ['js', 'react', 'html'].includes(l.mode) && l.solution && l.starter !== l.solution && l.tests.length,
      l.id,
    )
}
// Picking the longest option every time should not be a way to pass.
const picks = lessons.filter((l) => l.mode === 'choice')
const longest = picks.filter((l) =>
  l.choices.every((c, i) => i === l.correct || c.length < l.choices[l.correct].length),
)
assert.ok(
  longest.length < picks.length / 2,
  'the longest option is right in ' + longest.length + ' of ' + picks.length + ' lessons',
)
const site = build()
for (const file of ['index.html', 'practice.html']) {
  assert.ok(site[file].includes(name) && site[file].includes(version))
  assert.ok(site[file].includes("connect-src 'none'"))
  assert.ok(!site[file].includes('data-gateway data-session'))
}
console.log(
  'Validated',
  lessons.length,
  'lessons,',
  units.length,
  'modules,',
  paths.length - 1,
  'career paths and version',
  version,
)
