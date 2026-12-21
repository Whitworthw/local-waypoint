'use strict'
// Updating, going back and moving backups between versions, with a stand-in for browser storage.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { version } = require('../package.json')
const file = path.join(__dirname, '../course/upgrade.js')
const source = fs.readFileSync(file, 'utf8')

class Storage {
  constructor(data = {}, limit = Infinity) {
    this.map = new Map(Object.entries(data))
    this.limit = limit
  }
  get length() {
    return this.map.size
  }
  key(i) {
    return [...this.map.keys()][i] ?? null
  }
  getItem(k) {
    return this.map.get(k) ?? null
  }
  setItem(k, v) {
    const size = [...this.map].reduce((sum, [a, b]) => sum + (a === k ? 0 : a.length + b.length), 0)
    if (size + k.length + String(v).length > this.limit) throw Error('QuotaExceededError')
    this.map.set(k, String(v))
  }
  removeItem(k) {
    this.map.delete(k)
  }
  get json() {
    return Object.fromEntries(this.map)
  }
}
function upgrade(localStorage, to = version, search = '') {
  const window = {}
  vm.runInNewContext(source.replaceAll('WP_VERSION', to), {
    window,
    localStorage,
    location: { search },
    URLSearchParams,
  })
  return window.waypointUpdate
}
const at = Date.now() - 86400000
const old = {
  'waypoint.v1.js-quantity': JSON.stringify({ passed: at, updated: at, draft: 'const result = 5' }),
  'waypoint.v1.path': '"marketing"',
  'waypoint.v1.credit': JSON.stringify({ wins: ['d-map-0', 'r1'], days: ['2026-12-1'] }),
  'vanillajs-28-v1': JSON.stringify({ done: [0], current: 1, drafts: { 0: 'x' } }),
  'js-practice-theme': 'light',
  'someone-elses-key': 'keep',
}
const stampOf = (s) => JSON.parse(s.getItem('waypoint.version'))

// Without earlier work there is nothing to copy and nothing to announce.
let store = new Storage()
let state = upgrade(store)
assert.deepEqual(Object.keys(store.json), ['waypoint.version'])
assert.equal(state.stamp.version, version)
assert.equal(state.stamp.from, undefined)

// Work saved by 3.0.0, which left no version, is copied once and stays as it was.
store = new Storage(old)
state = upgrade(store)
assert.equal(state.stamp.from, '3.0.0')
assert.equal(state.stamp.copied, true)
const copy = JSON.parse(store.getItem('waypoint.snapshot'))
assert.equal(copy.version, '3.0.0')
assert.deepEqual(
  Object.keys(copy.data).sort(),
  Object.keys(old)
    .filter((k) => /^waypoint|-v1$/.test(k))
    .sort(),
)
for (const [k, v] of Object.entries(old)) assert.equal(store.getItem(k), v)
const before = store.json
upgrade(store)
assert.deepEqual(store.json, before, 'the same version changes nothing')

// The next update replaces the copy. An older copy of the app leaves it alone.
store.setItem('waypoint.v1.js-label', '{"passed":' + at + '}')
state = upgrade(store, '9.10.0')
assert.equal(state.stamp.from, version)
assert.ok(JSON.parse(store.getItem('waypoint.snapshot')).data['waypoint.v1.js-label'])
const later = store.json
state = upgrade(store, '9.9.0')
assert.equal(state.newer, '9.10.0')
assert.deepEqual(store.json, later)

// Full, oversized, blocked and damaged storage never stop the page.
store = new Storage(old, Object.entries(old).flat().join('').length + 40)
state = upgrade(store)
assert.equal(state.stamp.copied, false)
assert.equal(store.getItem('waypoint.snapshot'), null)
for (const [k, v] of Object.entries(old)) assert.equal(store.getItem(k), v)
store = new Storage({ ...old, 'waypoint.v1.js-label': JSON.stringify({ draft: 'x'.repeat(900000) }) })
assert.equal(upgrade(store).stamp.copied, false)
for (const bad of ['{bad', 'null', '5', '{"version":7}', '{"version":"latest"}']) {
  store = new Storage({ ...old, 'waypoint.version': bad })
  assert.equal(upgrade(store).stamp.from, '3.0.0', bad)
}
const denied = new Proxy({}, { get: () => { throw Error('SecurityError') } }) // prettier-ignore
assert.equal(upgrade(denied).stamp, null)
store = new Storage(old)
upgrade(store, version, '?fresh=1')
assert.deepEqual(store.json, old, 'practice mode saves nothing')

// The course reads the same storage.
let saved
class Blob {
  constructor(parts) {
    saved = parts.join('')
  }
}
let count = 0
async function course(data, limit) {
  const store = data instanceof Storage ? data : new Storage(data, limit)
  Object.assign(globalThis, {
    localStorage: store,
    location: { search: '', protocol: 'file:' },
    window: { waypointUpdate: upgrade(store), addEventListener() {} },
    document: { createElement: () => ({ click() {} }) },
    APP_VERSION: version,
    Blob,
  })
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => {}
  return { store, ...(await import('../course/progress.js?' + count++)) }
}
const failed = (run, text) => assert.throws(run, (e) => e.message.includes(text))
const event = { type: 'check', ok: true, at, feedback: 'Good', draft: 'x' }
async function test() {
  let app = await course(old)
  assert.equal(app.stats().count, 1)
  assert.equal(app.stats().path.id, 'marketing')
  assert.equal(app.updated().from, '3.0.0')
  assert.equal(app.isNew(app.lessonById['code-window']), true)
  assert.equal(app.isNew(app.lessonById['js-quantity']), false)
  assert.equal(app.savedCopy().version, '3.0.0')
  app.dismissUpdate()
  assert.equal(app.updated(), null)
  assert.equal(stampOf(app.store).seen, true)

  // Go back to the copy, which also removes work done since.
  app.change('js-label', { passed: Date.now() })
  app.putCopyBack()
  for (const k of Object.keys(copy.data)) assert.equal(app.store.getItem(k), old[k], k)
  assert.equal(app.store.getItem('waypoint.v1.js-label'), null)
  assert.equal(app.store.getItem('someone-elses-key'), 'keep')
  app.removeCopy()
  assert.equal(app.savedCopy(), null)

  // Finished modules and Summit stay earned after the course grows.
  const everything = Object.fromEntries(
    fs
      .readFileSync(path.join(__dirname, 'lessons-3.0.0.txt'), 'utf8')
      .trim()
      .split('\n')
      .map((id) => ['waypoint.v1.' + id, JSON.stringify({ passed: at, updated: at })]),
  )
  app = await course(everything)
  app.change('js-quantity', { visited: Date.now(), passed: at })
  const won = (app) => app.stats().badges.find((b) => b.icon === 'peak').won
  assert.equal(won(app), true)
  assert.equal(app.stats().milestones.length, 17)
  app = await course(new Storage({ ...app.store.json }))
  assert.equal(won(app), true, 'after a reload')
  app = await course(Object.fromEntries(Object.entries(everything).slice(1)))
  assert.equal(won(app), false)

  // A backup from this version holds the course and the lab. 3.0.0 finds only lessons it knows in `course`.
  app = await course(old)
  app.change('code-window', { passed: at + 5, draft: 'new work' }, { ...event })
  app.backup()
  const full = JSON.parse(saved)
  assert.equal(full.appVersion, version)
  assert.ok(full.added['code-window'] && !full.course['code-window'])
  assert.ok(full.course['js-quantity'] && full.practice['vanillajs-28-v1'])
  app = await course({})
  assert.deepEqual(app.restore(full), { later: 0, practice: 'loaded' })
  assert.equal(app.stats().count, 2)
  assert.equal(app.stats().path.id, 'marketing')
  assert.deepEqual(JSON.parse(app.store.getItem('vanillajs-28-v1')).done, [0])

  // Existing lab work needs a yes before it is replaced.
  app = await course({ 'vanillajs-28-v1': JSON.stringify({ done: [2], drafts: { 2: 'mine' } }) })
  assert.equal(app.restore(full, () => false).practice, 'kept')
  assert.deepEqual(JSON.parse(app.store.getItem('vanillajs-28-v1')).done, [2])
  assert.equal(app.restore(full, () => true).practice, 'loaded')

  // Lessons from a later version are kept, travel in the next backup and never count here.
  const future = {
    ...full,
    added: { ...full.added, 'from-the-future': { passed: at, updated: at, draft: 'z' } },
  }
  app = await course({})
  assert.equal(app.restore(future).later, 1)
  assert.equal(app.stats().count, 2)
  app.backup()
  assert.equal(JSON.parse(saved).added['from-the-future'].draft, 'z')

  // Bad files change nothing.
  app = await course(old)
  const untouched = app.store.json
  for (const bad of [
    null,
    {},
    { format: 'waypoint-v1' },
    { format: 'waypoint-v1', course: {} },
    { format: 'waypoint-v1', course: { 'js-quantity': 5 } },
    { format: 'waypoint-v1', course: { 'js-quantity': { draft: 7 } } },
    { format: 'waypoint-v1', course: { 'Not An Id': {} } },
    { ...full, credit: { wins: ['<img>'], days: [] } },
  ])
    assert.throws(() => app.restore(bad), JSON.stringify(bad)?.slice(0, 60))
  assert.deepEqual(app.store.json, untouched)

  // A lesson whose shape changed keeps every part that still fits.
  const changed = { choice: 9, moves: [9], notes: 'mine', passed: at, events: [event, { at: 'x' }] }
  app = await course({ 'waypoint.v1.team-story': JSON.stringify(changed) })
  assert.equal(app.records['team-story'].notes, 'mine')
  assert.equal(app.records['team-story'].passed, at)
  assert.equal(app.records['team-story'].choice, undefined)
  assert.equal(app.records['team-story'].events.length, 1)

  // If practice work does not fit, the lab stays as it was.
  const mine = { 'vanillajs-28-v1': JSON.stringify({ done: [2], drafts: { 2: 'mine' } }) }
  app = await course(mine, 60000)
  const heavy = structuredClone(full)
  heavy.practice['js-tutor-conversations-v1'] = { cram: [{ question: 'x'.repeat(80000), answer: '' }] }
  failed(() => app.restore(heavy), 'didn’t fit')
  assert.equal(app.store.getItem('vanillajs-28-v1'), mine['vanillajs-28-v1'])
  console.log(
    'PASS version changes, rollback copy, kept milestones, backups across versions and damaged data',
  )
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
