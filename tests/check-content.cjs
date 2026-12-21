'use strict'
// Version notes, the maintenance tool and rules that keep saved work readable.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync, spawnSync } = require('node:child_process')
const { lessons, units, lessonById, renamed } = require('../course/catalog.js')
const { releases } = require('../course/releases.js')
const { version } = require('../package.json')
const lock = require('../package-lock.json')
const watchlist = require('../scripts/watchlist.cjs')
const { templates } = require('../scripts/content.cjs')
const root = path.join(__dirname, '..')
const run = (...args) => execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8' })

// One version everywhere.
assert.equal(releases[0].version, version)
assert.equal(lock.version, version)
assert.equal(lock.packages[''].version, version)
assert.match(
  fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'),
  new RegExp('^# Changelog\\n+## ' + version),
)
assert.equal(run('start.cjs', '--version').trim(), 'Local Waypoint v' + version)
for (const r of releases) {
  assert.match(r.version, /^\d+\.\d+\.\d+$/)
  assert.ok(r.notes.length && r.notes.every((t) => t.trim()))
}
const added = lessons.filter((l) => l.since === version).length
if (added)
  assert.ok(
    releases[0].notes.some((t) => t.startsWith(added + ' new lessons')),
    added + ' new lessons',
  )

// The lessons in 3.0.0. An id that disappears takes a learner's work with it,
// so keep it or map it in `renamed`. New lessons need `since` to stay out of old backups.
const first = fs.readFileSync(path.join(__dirname, 'lessons-3.0.0.txt'), 'utf8').trim().split('\n')
assert.equal(first.length, 131)
for (const id of first) assert.ok(lessonById[id] || lessonById[renamed[id]], id + ' is gone')
const known = releases.map((r) => r.version)
for (const l of lessons) {
  if (first.includes(l.id)) assert.equal(l.since, undefined, l.id)
  else assert.ok(known.includes(l.since), l.id + ' needs a since version')
}
for (const [old, now] of Object.entries(renamed)) assert.ok(!lessonById[old] && lessonById[now], old)
for (const u of units) assert.ok(!['path', 'credit', 'earned', 'general'].includes(u.id))
for (const id of ['path', 'credit', 'earned', 'general']) assert.ok(!lessonById[id], id + ' is reserved')

for (const [id, [checked, what]] of Object.entries(watchlist)) {
  assert.ok(lessonById[id], id)
  assert.ok(Number.isFinite(Date.parse(checked)) && Date.parse(checked) <= Date.now() + 86400000, id)
  assert.ok(what.trim(), id)
}
assert.match(
  run('scripts/content.cjs'),
  new RegExp(units.length + ' modules, ' + lessons.length + ' lessons'),
)
for (const kind of Object.keys(templates))
  assert.ok(run('scripts/content.cjs', 'new', kind, 'my-lesson').includes("'my-lesson'"), kind)
for (const args of [
  ['new', 'choice', lessons[0].id],
  ['new', 'poem', 'my-lesson'],
  ['new', 'choice', 'Bad Id'],
])
  assert.equal(spawnSync(process.execPath, ['scripts/content.cjs', ...args], { cwd: root }).status, 1)
console.log('PASS version notes, lesson ids since 3.0.0, watch list and content tool')
