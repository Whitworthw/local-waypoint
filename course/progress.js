import { units, lessons, lessonById, byUnit, paths, renamed } from './catalog.js'
import { extraNames, clean, mergeExtra } from './extras.js'
export { units, lessons, lessonById, byUnit, paths }
export const duration = (ls) => ls.reduce((total, l) => total + l.minutes, 0)
export const durationText = (mins) =>
  mins >= 60 ? Math.floor(mins / 60) + 'h' + (mins % 60 ? ' ' + (mins % 60) + 'm' : '') : mins + ' min'
export const key = 'waypoint.v1.'
const today = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')
export const day = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return today(d)
}
export const fresh = new URLSearchParams(location.search).get('fresh') === '1'
export const labURL = (hash) =>
  (location.protocol === 'file:' ? '' : SITE_ROOT + 'practice.html' + (fresh ? '?fresh=1' : '')) +
  '#' +
  hash
export const labKeys = [
  'js-refresher-30-v1',
  'vanillajs-28-v1',
  'js-method-practice-v1',
  'js-ux-mock-v1',
  'js-morning-session-v1',
  'js-practice-history-v1',
  'js-tutor-conversations-v1',
]
const warning = 'Changes are only in this tab. Download a backup before closing.'
export let problem = fresh ? 'Practice mode. Changes stay in this tab.' : ''
const errors = new Set()
function read(name, fallback = {}) {
  if (fresh) return fallback
  try {
    return JSON.parse(localStorage.getItem(name)) ?? fallback
  } catch {
    problem = warning
    return fallback
  }
}
function save(name, record) {
  if (!fresh)
    try {
      localStorage.setItem(name, JSON.stringify(record))
      errors.delete(name)
      if (!errors.size) problem = ''
    } catch {
      errors.add(name)
      problem = warning
    }
}
const validAt = (x) => Number.isFinite(x) && x > 0 && x < Date.now() + 86400000
const validText = (f) => f === undefined || typeof f === 'string'
const valid = (r, id) =>
  r &&
  typeof r === 'object' &&
  !Array.isArray(r) &&
  ['draft', 'notes', 'answer', 'question'].every((k) => validText(r[k])) &&
  [r.updated, r.passed, r.visited].every((n) => n === undefined || validAt(n)) &&
  (r.moves === undefined ||
    (lessonById[id]?.mode === 'board' &&
      Array.isArray(r.moves) &&
      r.moves.length === lessonById[id].cards.length &&
      r.moves.every((n) => Number.isInteger(n) && n >= 0 && n < lessonById[id].columns.length))) &&
  (r.choice === undefined ||
    (Number.isInteger(r.choice) && r.choice >= 0 && r.choice < lessonById[id]?.choices?.length)) &&
  (r.events === undefined ||
    (Array.isArray(r.events) &&
      r.events.every(
        (e) =>
          validAt(e?.at) &&
          typeof e.type === 'string' &&
          (e.type !== 'chat' || (typeof e.question === 'string' && typeof e.answer === 'string')) &&
          (e.type !== 'check' || (typeof e.feedback === 'string' && typeof e.ok === 'boolean')) &&
          validText(e.question) &&
          validText(e.answer) &&
          validText(e.draft) &&
          validText(e.feedback),
      )))
// A new version can change a board or a list of answers. Keep every part of the
// record that still fits, so an update never throws away notes, code or a pass.
function usable(r, id) {
  if (valid(r, id)) return r
  if (!r || typeof r !== 'object' || Array.isArray(r)) return {}
  const kept = Object.fromEntries(Object.entries(r).filter(([k, v]) => valid({ [k]: v }, id)))
  if (Array.isArray(r.events)) kept.events = r.events.filter((e) => valid({ events: [e] }, id))
  return kept
}
const ids = ['general', ...lessons.map((l) => l.id)]
const reserved = ['path', 'credit', 'earned']
const oldNames = (id) => Object.keys(renamed).filter((old) => renamed[old] === id)
export const records = {}
for (const id of ids) {
  records[id] = usable(read(key + id), id)
  for (const old of oldNames(id)) {
    const r = usable(read(key + old), id)
    if (Object.keys(r).length) records[id] = merge(records[id], r)
  }
}
// Work on lessons this version doesn't know, such as ones from a newer copy.
const lessonName = (id) => /^[a-z0-9-]+$/.test(id) && !reserved.includes(id)
const unknown = (id) => lessonName(id) && !ids.includes(id) && !Object.hasOwn(renamed, id)
function strangers() {
  const found = {}
  if (fresh) return found
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const name = localStorage.key(i)
      if (!name.startsWith(key) || !unknown(name.slice(key.length))) continue
      const r = read(name)
      if (r && typeof r === 'object' && !Array.isArray(r) && Object.keys(r).length)
        found[name.slice(key.length)] = r
    }
  } catch {}
  return found
}
const pathKey = key + 'path'
let activePath = paths.find((p) => p.id === read(pathKey, '')) || paths[0]
export function selectPath(id) {
  const path = paths.find((p) => p.id === id)
  if (!path || path === activePath) return
  activePath = path
  save(pathKey, path.id)
  notify()
}
export const practice = () => Object.fromEntries(labKeys.map((k) => [k, read(k, null)]))
export const state = { revision: 0, listeners: new Set() }
export function notify() {
  state.revision++
  for (const cb of state.listeners) cb()
}
export const subscribe = (cb) => {
  state.listeners.add(cb)
  return () => state.listeners.delete(cb)
}
export const snapshot = () => state.revision
function merge(old, incoming) {
  const events = [
    ...new Map(
      [...(old.events || []), ...(incoming.events || [])].map((e) => [e.at + '-' + e.type, e]),
    ).values(),
  ].sort((a, b) => a.at - b.at)
  const newer = (incoming.updated || 0) >= (old.updated || 0)
  return {
    ...(newer ? old : incoming),
    ...(newer ? incoming : old),
    events,
    passed:
      old.passed && incoming.passed ? Math.min(old.passed, incoming.passed) : old.passed || incoming.passed,
  }
}
function current(id) {
  const disk = usable(read(key + id), id)
  return Object.keys(disk).length ? merge(records[id], disk) : records[id]
}
export function change(id, patch, event) {
  const old = current(id),
    at = Date.now()
  const r = { ...old, ...patch, updated: at }
  if (event) r.events = [...(old.events || []), { ...event, at }]
  records[id] = r
  save(key + id, r)
  if (patch.passed) award()
  notify()
}
// Micro tests, the daily plan, games and pens. The colon keeps these names apart from
// lesson ids, so version 3.1.0 and earlier leave them alone.
const extraKey = (name) => key + 'app:' + name
export const extras = Object.fromEntries(
  extraNames.map((name) => [name, clean(name, read(extraKey(name)))]),
)
export function keep(name, patch) {
  const base = fresh ? extras[name] : mergeExtra(name, extras[name], read(extraKey(name)))
  extras[name] = clean(name, { ...base, ...patch, at: Date.now() })
  save(extraKey(name), extras[name])
  notify()
}
// Replace instead of merging, for state that must be able to go down, such as a finished game.
export function put(name, value) {
  extras[name] = clean(name, { ...value, at: Date.now() })
  save(extraKey(name), extras[name])
  notify()
}
// Any kind of practice counts as a day of learning.
export function markDay() {
  collect({ days: [day(0)], wins: [] })
  persist()
}
window.addEventListener('storage', (e) => {
  const name = extraNames.find((n) => e.key === extraKey(n))
  if (fresh || !name) return
  extras[name] = clean(name, read(extraKey(name)))
  notify()
})
window.addEventListener('storage', (e) => {
  if (fresh) return
  if (e.key === pathKey) activePath = paths.find((p) => p.id === read(pathKey, '')) || paths[0]
  if (e.key?.startsWith(key)) {
    const id = e.key.slice(key.length)
    if (ids.includes(id)) records[id] = current(id)
  }
  notify()
})
window.addEventListener('pageshow', () => {
  for (const id of ids) records[id] = current(id)
  notify()
})
// The ledger carries earned credit even if a timed round gets reset or the
// original practice data stays in a different browser. Never import code here.
function validLedger(v) {
  return (
    Array.isArray(v?.wins) &&
    Array.isArray(v?.days) &&
    v.wins.every((id) => typeof id === 'string' && /^(?:[ra]\d+|[dm]-[\w.]+-?\d+)$/.test(id)) &&
    v.days.every((d) => typeof d === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(d))
  )
}
const ledgerKey = key + 'credit'
const credit = { wins: new Set(), days: new Set() }
let dirty = false
function collect(v) {
  if (!validLedger(v)) return
  for (const k of ['wins', 'days'])
    for (const entry of v[k])
      if (!credit[k].has(entry)) {
        credit[k].add(entry)
        dirty = true
      }
}
const ledger = () => ({ wins: [...credit.wins], days: [...credit.days] })
function persist() {
  if (!dirty) return
  collect(read(ledgerKey))
  save(ledgerKey, ledger())
  dirty = false
}
function refreshPractice() {
  collect(read(ledgerKey))
  const days = new Set()
  const wins = labStats(days)
  collect({ days: [...days], wins: [...wins] })
  persist()
}
refreshPractice()
window.addEventListener('pageshow', () => {
  refreshPractice()
  notify()
})
window.addEventListener('storage', (e) => {
  if (e.key === ledgerKey || labKeys.includes(e.key)) {
    refreshPractice()
    notify()
  }
})
// A finished module or badge stays earned when an update adds lessons to it.
const earnedKey = key + 'earned'
const earned = new Set()
function award() {
  const saved = read(earnedKey, [])
  if (Array.isArray(saved)) for (const name of saved) if (typeof name === 'string') earned.add(name)
  const before = earned.size
  const { milestones, badges } = stats()
  for (const u of milestones) earned.add('module:' + u.id)
  for (const b of badges) if (b.won) earned.add('badge:' + b.icon)
  // Someone who finished the whole path before this version added lessons keeps Summit.
  const { stamp, compare } = update
  if (stamp?.from) {
    const old = lessons.filter((l) => !l.since || compare(l.since, stamp.from) <= 0)
    if (old.every((l) => records[l.id].passed <= stamp.at)) earned.add('badge:peak')
  }
  if (earned.size !== before) save(earnedKey, [...earned])
}
// upgrade.js runs first and notes which version saved the work in this browser.
const update = window.waypointUpdate || { stamp: null, newer: '', compare: () => 0, mine: () => false }
export const newer = update.newer
export const updated = () => (update.stamp?.from && !update.stamp.seen ? update.stamp : null)
export const isNew = (l) =>
  !!update.stamp?.from && !!l.since && update.compare(l.since, update.stamp.from) > 0
export function dismissUpdate() {
  update.stamp = { ...update.stamp, seen: true }
  save(update.stampKey, update.stamp)
  notify()
}
const readCopy = () => {
  const copy = read(update.copyKey, null)
  return copy && typeof copy.version === 'string' && copy.data && typeof copy.data === 'object'
    ? copy
    : null
}
export const savedCopy = () => {
  const copy = fresh ? null : readCopy()
  return copy && { version: copy.version, at: copy.at }
}
export function removeCopy() {
  try {
    localStorage.removeItem(update.copyKey)
  } catch {}
  notify()
}
// Put back exactly what the last version had saved. Undo everything if storage refuses.
export function putCopyBack() {
  const { data } = readCopy()
  const before = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (update.mine(k)) before[k] = localStorage.getItem(k)
  }
  const write = (next, last) => {
    for (const k of Object.keys(last)) if (!Object.hasOwn(next, k)) localStorage.removeItem(k)
    for (const [k, v] of Object.entries(next)) if (update.mine(k)) localStorage.setItem(k, v)
  }
  try {
    write(data, before)
  } catch {
    write(before, data)
    throw Error('Couldn’t restore the copy. Your current progress is unchanged.')
  }
}
// Everything this app saved in this browser. In the offline file other pages may share the
// storage, so only remove names that belong here.
export const isOurs = (k) =>
  k.startsWith('waypoint.') || update.mine(k) || /^js-(?:practice-theme|practice-focus|tutor-mode)$/.test(k)
export function erase() {
  const names = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(isOurs)
  for (const k of names) localStorage.removeItem(k)
  sessionStorage.removeItem('js-tutor-questions')
}
// Practice lab work moves as one group, so its scores, code and history agree.
export const hasPractice = (data = practice()) => {
  const [guided, arrays, drills, mocks, crams, history, chats] = labKeys.map((k) => data?.[k])
  const some = (v) => !!v && typeof v === 'object' && Object.keys(v).length > 0
  return (
    [guided?.drafts, guided?.answers, guided?.passed, arrays?.drafts, arrays?.done].some(some) ||
    [drills?.topics, mocks, crams, chats].some(some) ||
    [history?.guided?.events, history?.arrays?.events].some(some)
  )
}
function restorePractice(data) {
  const undo = []
  try {
    for (const k of labKeys) {
      if (!data[k] || typeof data[k] !== 'object') continue
      const prior = localStorage.getItem(k)
      localStorage.setItem(k, JSON.stringify(data[k]))
      undo.push(() => (prior === null ? localStorage.removeItem(k) : localStorage.setItem(k, prior)))
    }
  } catch {
    for (const step of undo.reverse()) step()
    throw Error('Course work was merged. Practice work didn’t fit in this browser’s storage.')
  }
  refreshPractice()
}
export function restore(data, replacePractice = () => true) {
  if (
    data?.format !== 'waypoint-v1' ||
    !data.course ||
    typeof data.course !== 'object' ||
    Array.isArray(data.course)
  )
    throw Error('Select a Waypoint backup JSON file.')
  const sections = [data.course, data.added].filter((v) => v && typeof v === 'object' && !Array.isArray(v))
  const all = sections.flatMap((v) => Object.entries(v))
  // Rows from a newer version are kept as they are for when this copy is updated.
  const later = all.filter(([id, v]) => unknown(id) && v && typeof v === 'object' && !Array.isArray(v))
  const rows = all
    .filter(([id]) => !unknown(id))
    .map(([id, v]) => {
      const name = Object.hasOwn(renamed, id) ? renamed[id] : id
      return [name, usable(v, name), v]
    })
  if (data.credit && !validLedger(data.credit))
    throw Error('Invalid practice credit. No data was imported.')
  const broken = ([id, kept, v]) =>
    !ids.includes(id) ||
    !v ||
    typeof v !== 'object' ||
    Array.isArray(v) ||
    (Object.keys(v).length > 0 && !Object.keys(kept).length)
  if (!all.length || rows.length + later.length < all.length || rows.some(broken))
    throw Error('This backup contains invalid lessons. No data was imported.')
  if (typeof data.path === 'string') selectPath(data.path)
  if (data.credit) {
    collect(data.credit)
    persist()
  }
  for (const [id, entry] of rows) {
    if (!Object.keys(entry).length) continue
    records[id] = merge(current(id), entry)
    save(key + id, records[id])
  }
  const held = strangers()
  for (const [id, entry] of later) {
    if (!Object.keys(entry).length) continue
    save(key + id, (held[id]?.updated || 0) > (entry.updated || 0) ? held[id] : entry)
  }
  if (Array.isArray(data.earned)) {
    for (const name of data.earned)
      if (typeof name === 'string' && /^(module|badge):[a-z-]+$/.test(name)) earned.add(name)
    save(earnedKey, [...earned])
  }
  // Older versions ignore this section and newer ones may add to it.
  if (data.extras && typeof data.extras === 'object')
    for (const name of extraNames)
      if (data.extras[name]) {
        extras[name] = mergeExtra(name, extras[name], data.extras[name])
        save(extraKey(name), extras[name])
      }
  let labWork = 'none'
  if (!fresh && data.practice && typeof data.practice === 'object' && hasPractice(data.practice)) {
    labWork = !hasPractice() || replacePractice() ? 'loaded' : 'kept'
    if (labWork === 'loaded') restorePractice(data.practice)
  }
  award()
  notify()
  return { later: later.filter(([, v]) => Object.keys(v).length).length, practice: labWork }
}
export function download(name, data, type = 'application/json') {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(
    new Blob([type === 'application/json' ? JSON.stringify(data, null, 2) : data], { type }),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
export function backup() {
  // Version 3.0.0 refuses lessons it doesn't know. Keep later lessons in their own
  // section, so a backup made here still loads there if someone goes back.
  const course = { general: records.general },
    added = strangers()
  for (const l of lessons)
    if (Object.keys(records[l.id]).length) (l.since ? added : course)[l.id] = records[l.id]
  download('waypoint-' + day(0) + '.json', {
    format: 'waypoint-v1',
    saved: new Date(),
    course,
    added,
    path: activePath.id,
    appVersion: APP_VERSION,
    credit: ledger(),
    earned: [...earned],
    practice: practice(),
    extras,
  })
}
export function report() {
  const details = lessons
    .filter((l) => Object.keys(records[l.id]).length)
    .map((l) => ({
      module: byUnit[l.unit].title,
      lesson: l.title,
      task: l.task,
      challenge: l.challenge,
      choices: l.choices,
      board: l.cards?.map(({ id, title }, i) => ({
        id,
        title,
        column: l.columns[records[l.id].moves?.[i] ?? 0],
      })),
      questions: l.prompts?.map((p) => p.ask),
      checks: l.tests?.map(([name]) => name),
      ...records[l.id],
    }))
  const { count, xp, badges, streak } = stats()
  download('study-report-' + day(0) + '.json', {
    date: new Date(),
    path: activePath.id,
    appVersion: APP_VERSION,
    count,
    total: lessons.length,
    xp,
    badges: badges.filter((b) => b.won).map((b) => b.label),
    streak,
    details,
    otherChats: records.general.events,
    practice: practice(),
  })
}
export const passes = (l) => !!records[l.id].passed
export const recent = (ls) =>
  ls.filter((l) => records[l.id].visited).sort((a, b) => records[b.id].visited - records[a.id].visited)
export const remaining = () => lessons.filter((l) => !passes(l))
export const countUnit = (u) => u.lessons.filter(passes).length
function labStats(days) {
  const [guided, arrays, drills, mocks, crams, history] = labKeys.map((k) => read(k))
  const wins = new Set()
  function add(events, id) {
    for (const e of events || []) {
      if (e.type !== 'run') continue
      if (e.status === 'passed') wins.add(id || e.round)
      if (e.at && Number.isFinite(Date.parse(e.at))) days.add(today(new Date(e.at)))
    }
  }
  try {
    for (const run of Array.isArray(crams) ? crams : [])
      for (const answer of run.answers || [])
        if (answer?.at && Number.isFinite(Date.parse(answer.at))) days.add(today(new Date(answer.at)))
    for (const [i, passed] of Object.entries(guided.passed || {})) if (passed) wins.add('r' + i)
    for (const i of arrays.done || []) wins.add('a' + i)
    for (const group of ['guided', 'arrays'])
      for (const e of history[group]?.events || [])
        add([e], (group === 'guided' ? 'r' : 'a') + (e.round - 1))
    for (const [topic, rounds] of Object.entries(drills.topics || {}))
      for (const r of rounds) for (const part of r.parts) add(part.events, 'd-' + topic + '-' + part.n)
    for (const [id, m] of Object.entries(mocks)) m.parts.forEach((p, n) => add(p.events, 'm-' + id + n))
  } catch {}
  return wins
}
// Micro tests, the arcade and the company game add a little XP. Lessons stay worth the most.
function bonusPoints() {
  const quick = Object.values(extras.quick.cards).filter((c) => c.right).length * 2
  const arcade = Object.values(extras.arcade.levels).filter(Boolean).length * 10
  const company = extras.company.finished * 25
  const problems = Object.keys(extras.problems.solved).length * 15
  return { quick, arcade, company, problems, total: quick + arcade + company + problems }
}
export function stats() {
  const seen = recent(lessons)
  const done = lessons.filter(passes)
  const count = done.length
  const milestones = units.filter((u) => countUnit(u) === u.lessons.length || earned.has('module:' + u.id))
  const complete = (id) => milestones.some((u) => u.id === id)
  const days = new Set(),
    errors = new Set()
  let checks = 0
  for (const l of lessons) {
    const r = records[l.id]
    if (r.passed) days.add(today(new Date(r.passed)))
    let missed = false
    for (const e of r.events || []) {
      if (e.type === 'check') {
        checks++
        days.add(today(new Date(e.at)))
        if (!e.ok) missed = true
        else if (missed) errors.add(l.id)
      }
    }
  }
  for (const d of credit.days) days.add(d)
  const wins = credit.wins
  // One missed day a week does not end a streak. Coming back matters more than a perfect row.
  let streak = 0,
    rest = 1,
    back = days.has(day(0)) ? 0 : 1
  for (; ; back++) {
    if (days.has(day(-back))) {
      streak++
      if (streak % 7 === 0) rest = 1
    } else if (rest && streak && days.has(day(-back - 1))) rest--
    else break
  }
  const bonus = bonusPoints()
  const xp = count * 25 + milestones.length * 75 + wins.size * 5 + bonus.total
  const known = Object.values(extras.quick.cards).filter((c) => c.right).length
  const cleared = Object.values(extras.arcade.levels).filter(Boolean).length
  const badges = [
    ['First steps', 'Pass your first lesson.', count >= 1, 'star'],
    ['On a roll', 'Practice on three different days.', days.size >= 3, 'fire'],
    ['Trailblazer', 'Finish any module.', milestones.length >= 1, 'flag'],
    ['Persistence', 'Pass a lesson after a miss.', done.some((l) => errors.has(l.id)), 'redo'],
    ['In the zone', 'Pass 10 different practice exercises.', wins.size >= 10, 'bolt'],
    ['Grid guide', 'Complete the layout module.', complete('layout'), 'grid'],
    ['React builder', 'Finish every React lesson.', complete('react'), 'atom'],
    ['Sprint guide', 'Finish the Jira and Scrum sprint.', complete('team'), 'team'],
    ['Launch lead', 'Finish web platforms and growth.', complete('growth'), 'growth'],
    ['Pilot lead', 'Finish customer integrations and AI delivery.', complete('field'), 'field'],
    ['Prototyper', 'Complete the creative prototype module.', complete('studio'), 'studio'],
    [
      'Release owner',
      'Complete pull requests and production quality.',
      complete('production'),
      'production',
    ],
    ['Strategist', 'Complete web strategy and team leadership.', complete('strategy'), 'strategy'],
    ['Team lead', 'Complete the leadership module.', complete('leadership'), 'users'],
    ['App maker', 'Finish the React capstone.', complete('capstone'), 'rocket'],
    ['Pattern spotter', 'Finish the coding interview module.', complete('coding'), 'coding'],
    ['System thinker', 'Finish the front-end system design rounds.', complete('design'), 'design'],
    ['Product mind', 'Finish product sense and metrics.', complete('product'), 'product'],
    ['Storyteller', 'Finish the behavioral interview module.', complete('behavioral'), 'behavioral'],
    ['Quick thinker', 'Answer 50 micro test questions.', known >= 50, 'quick'],
    ['Pilot', 'Clear 6 arcade levels.', cleared >= 6, 'arcade'],
    ['Founder', 'Finish a year in the company game.', extras.company.finished >= 1, 'company'],
    ['Summit', 'Finish the whole path.', count === lessons.length, 'peak'],
  ].map(([label, task, won, icon]) => ({ label, task, won: won || earned.has('badge:' + icon), icon }))
  const route = activePath.lessons
  const left = route.filter((l) => !passes(l))
  const last = seen.find((l) => route.includes(l))
  const afterLast = last && left.find((l) => route.indexOf(l) > route.indexOf(last))
  const next = last && !passes(last) ? last : afterLast || left[0] || last || route[0]
  const path = {
    ...activePath,
    count: route.length - left.length,
    milestones: milestones.filter((u) => activePath.modules.includes(u)),
  }
  return {
    path,
    next,
    last,
    seen,
    count,
    days,
    streak,
    xp,
    level: 1 + Math.floor(xp / 250),
    milestones,
    badges,
    checks,
    wins,
    bonus,
  }
}
award()
window.addEventListener('pageshow', award)
