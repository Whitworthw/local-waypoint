import { bank } from './questions.js'
import { isDue } from './extras.js'

// Question ids come from their place in the module, so only ever add questions at the end.
export const questions = Object.entries(bank).flatMap(([unit, list]) =>
  list.map(([lesson, ask, code, options, why], i) => ({
    id: unit + '-q' + (i + 1),
    unit,
    lesson,
    ask,
    code,
    options,
    why,
  })),
)
export const questionById = Object.fromEntries(questions.map((q) => [q.id, q]))
export const byModule = (unit) => questions.filter((q) => q.unit === unit)

export function shuffle(list, random = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export const dueQuestions = (cards, now = Date.now()) =>
  questions.filter((q) => isDue(cards[q.id], now)).sort((a, b) => cards[a.id].due - cards[b.id].due)

// Weakest first: missed, then new, then due, then known. Ties are shuffled.
function weight(q, cards, now) {
  const c = cards[q.id]
  if (!c) return 1
  if (c.box === 0) return 0
  return isDue(c, now) ? 2 : 3 + c.box
}
export function pick(list, cards, size, random = Math.random, now = Date.now()) {
  return shuffle(list, random)
    .map((q) => [weight(q, cards, now), q])
    .sort((a, b) => a[0] - b[0])
    .slice(0, size)
    .map(([, q]) => q)
}
// A short check mixes reviews that are due with questions from lessons already opened.
export function shortCheck({ cards, seen, next, size = 5, random = Math.random, now = Date.now() }) {
  const due = dueQuestions(cards, now).slice(0, size)
  const chosen = new Set(due)
  const add = (list) => {
    for (const q of pick(
      list.filter((q) => !chosen.has(q)),
      cards,
      size - chosen.size,
      random,
      now,
    ))
      chosen.add(q)
  }
  add(questions.filter((q) => seen.includes(q.lesson) && !cards[q.id]))
  add(questions.filter((q) => q.unit === next.unit))
  return shuffle([...chosen], random)
}

// One sitting. A miss goes back in line a few questions later until it is answered right.
export function startRun(list, random = Math.random) {
  const line = list.map((q) => ({
    q,
    order: shuffle(
      q.options.map((_, i) => i),
      random,
    ),
    again: false,
  }))
  return { line, at: 0, answered: null, first: {}, total: list.length }
}
export const current = (run) => run.line[run.at]
export function answer(run, choice, random = Math.random) {
  if (run.answered || !current(run)) return run
  const { q, order } = current(run)
  const ok = order[choice] === 0
  const first = q.id in run.first ? run.first : { ...run.first, [q.id]: ok }
  const line = [...run.line]
  if (!ok)
    line.splice(Math.min(run.at + 3, line.length), 0, {
      q,
      order: shuffle(
        q.options.map((_, i) => i),
        random,
      ),
      again: true,
    })
  return { ...run, line, first, answered: { choice, ok, right: order.indexOf(0) } }
}
export const advance = (run) => (run.answered ? { ...run, at: run.at + 1, answered: null } : run)
export const finished = (run) => run.at >= run.line.length
export const score = (run) => Object.values(run.first).filter(Boolean).length
export const mastery = (unit, cards) => {
  const list = byModule(unit)
  return {
    total: list.length,
    known: list.filter((q) => cards[q.id]?.box >= 1).length,
    strong: list.filter((q) => cards[q.id]?.box >= 3).length,
  }
}

// Three sizes of day. Each ends with something finished.
export function dailyPlan({ minutes, due, next, levelReady = true }) {
  const plan = []
  if (due || minutes === 2) plan.push({ id: 'check', minutes: 2 })
  if (minutes >= 10) plan.push({ id: 'lesson', minutes: next.minutes })
  if (minutes >= 25) {
    plan.push({ id: 'test', minutes: 5, unit: next.unit })
    if (levelReady) plan.push({ id: 'arcade', minutes: 5 })
  }
  return plan
}
