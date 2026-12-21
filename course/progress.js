import { units, lessons, lessonById, byUnit, paths } from './catalog.js'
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
  (location.protocol === 'file:' ? '' : '/practice.html' + (fresh ? '?fresh=1' : '')) + '#' + hash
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
const ids = ['general', ...lessons.map((l) => l.id)]
export const records = {}
for (const id of ids) {
  const r = read(key + id)
  records[id] = valid(r, id) ? r : {}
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
  const disk = read(key + id)
  return valid(disk, id) && Object.keys(disk).length ? merge(records[id], disk) : records[id]
}
export function change(id, patch, event) {
  const old = current(id),
    at = Date.now()
  const r = { ...old, ...patch, updated: at }
  if (event) r.events = [...(old.events || []), { ...event, at }]
  records[id] = r
  save(key + id, r)
  notify()
}
window.addEventListener('storage', (e) => {
  if (fresh) return
  if (e.key === pathKey) activePath = paths.find((p) => p.id === read(pathKey, '')) || paths[0]
  if (e.key?.startsWith(key)) {
    const id = e.key.slice(key.length),
      r = read(e.key)
    if (ids.includes(id) && valid(r, id)) records[id] = current(id)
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
export function restore(data) {
  if (
    data?.format !== 'waypoint-v1' ||
    !data.course ||
    typeof data.course !== 'object' ||
    Array.isArray(data.course)
  )
    throw Error('Select a Waypoint backup JSON file.')
  const rows = Object.entries(data.course)
  if (data.credit && !validLedger(data.credit))
    throw Error('Invalid practice credit. No data was imported.')
  if (!rows.length || rows.some(([id, v]) => !ids.includes(id) || !valid(v, id)))
    throw Error('This backup contains invalid or unknown lessons. No data was imported.')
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
  notify()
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
  download('waypoint-' + day(0) + '.json', {
    format: 'waypoint-v1',
    saved: new Date(),
    course: records,
    path: activePath.id,
    appVersion: APP_VERSION,
    credit: ledger(),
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
export function stats() {
  const seen = recent(lessons)
  const done = lessons.filter(passes)
  const count = done.length
  const milestones = units.filter((u) => countUnit(u) === u.lessons.length)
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
  let streak = 0,
    offset = days.has(day(0)) ? 0 : -1
  while (days.has(day(offset - streak))) streak++
  const xp = count * 25 + milestones.length * 75 + wins.size * 5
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
    ['Summit', 'Finish the whole path.', count === lessons.length, 'peak'],
  ].map(([label, task, won, icon]) => ({ label, task, won, icon }))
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
  }
}
