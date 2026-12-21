'use strict'
const assert = require('node:assert/strict')
const { lessons, units, paths, byUnit } = require('../course/catalog.js')
const { gradeBoard, describeBoard, gradeRound, describeRound, readRound } = require('../course/workshop.js')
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
  } else if (l.mode === 'round') {
    assert.ok(l.prompts.length >= 3, l.id)
    for (const p of l.prompts) {
      assert.ok(p.ask?.trim() && p.model?.trim() && p.minutes > 0, l.id)
      assert.ok(p.points.length >= 2 && p.points.every((v) => v.trim()), l.id + ': ' + p.ask)
      assert.equal(new Set(p.points).size, p.points.length, l.id + ': ' + p.ask)
    }
    const all = l.prompts.map((p) => ({ notes: 'x', open: true, hits: p.points.map((_, n) => n) }))
    assert.ok(gradeRound(l, all).ok, l.id)
    for (let i = 0; i < all.length; i++) {
      assert.ok(!gradeRound(l, all.with(i, { ...all[i], open: false })).ok, l.id)
      assert.ok(!gradeRound(l, all.with(i, { ...all[i], hits: [] })).ok, l.id)
    }
    // Damaged or older answers must never break the lesson.
    for (const saved of [undefined, null, 5, [], [null], [{ hits: [99, 'a'], open: 'yes', notes: 4 }]]) {
      assert.equal(readRound(l, saved).length, l.prompts.length)
      assert.ok(!gradeRound(l, saved).ok)
    }
    assert.ok(describeRound(l, all).includes(l.prompts[0].ask))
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
