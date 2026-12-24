// The interview room without a page: a round is plain data, and every function returns a new one.
// Time only counts while a round is open and running, so a pause or a closed tab costs nothing.
import { byUnit, lessonById, lessons } from './catalog.js'
import { levels, patterns, problemById, problems, starter } from './bank/index.js'
import {
  dimensions,
  facts,
  followUps,
  genericFollowUps,
  lines,
  lookBacks,
  loopFallback,
  loops,
  marks,
  moreFollowUps,
  personById,
  people,
  readings,
  selfChecks,
} from './room-data.js'

export const lengths = [20, 35, 45]
export const languages = [
  ['js', 'JavaScript'],
  ['ts', 'TypeScript'],
  ['py', 'Python'],
]
export const codingStages = ['clarify', 'plan', 'code', 'explain', 'self', 'score']
export const talkStages = ['talk', 'mark', 'self', 'score']
// A longer gap than this means that the tab was closed or the computer slept.
export const AWAY = 150000
const MINUTE = 60000

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const count = (v, max = 1e9) => (Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), max) : 0)
const list = (v) => (Array.isArray(v) ? v : [])
const within = (n, max) => Number.isInteger(n) && n >= 0 && n < max
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const hash = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
export const minutesText = (ms) => {
  const m = Math.round(ms / MINUTE)
  return m < 1 ? 'less than a minute' : plural(m, 'minute')
}
const onlyText = (ms) => (ms < MINUTE ? 'less than a minute' : 'only ' + minutesText(ms))
// The same list in the same order for the same seed, so a reload shows what was there before.
export function shuffled(items, seed) {
  let n = hash(seed)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0
    const j = (n >>> 8) % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// ---- What can be practiced

const designUnits = ['design', 'library', 'scale', 'models', 'architecture', 'platform', 'backend']
export const talkRounds = lessons.filter((l) => l.mode === 'round')
export const kindOf = (l) => (designUnits.includes(l.unit) ? 'design' : 'role')
export const roundTitle = (l) => {
  const title = l.title.replace(/^Mock (round|conversation): /, '')
  return title[0].toUpperCase() + title.slice(1)
}
export const talkById = Object.fromEntries(talkRounds.map((l) => [l.id, l]))
// `take` 1 is the second set, for a round that was done before.
export const followUp = (lesson, i, take = 0) => {
  if (take && moreFollowUps[lesson.id]?.[i]) return moreFollowUps[lesson.id][i]
  if (typeof lesson.prompts[i].follow === 'string') return lesson.prompts[i].follow
  const generic = genericFollowUps[kindOf(lesson)]
  return followUps[lesson.id]?.[i] || generic[i % generic.length]
}
export const talkMinutes = (l, questions = l.prompts.length) =>
  l.prompts.slice(0, questions).reduce((n, p) => n + p.minutes + 1, 0)
// A short round has the first two questions.
export const SHORT = 2
export const takeFor = (runs, id) => runs.filter((r) => r.topic === id).length % 2
export const hasFacts = (id) => Object.hasOwn(facts, id)
const promptsOf = (r) => talkById[r.topic].prompts.slice(0, r.answers.length)

// Prefers problems that weren't solved or used in a round lately. `level` 0 means any.
export function pickProblem({ level = 0, lang = 'js', runs = [], solved = {}, random = Math.random }) {
  const fits = problems.filter((p) => (!level || p.level === level) && (lang !== 'py' || p.py))
  const pool = fits.length ? fits : problems
  const recent = runs.slice(-12).map((r) => r.topic)
  const fresh = pool.filter((p) => !recent.includes(p.id) && !solved[p.id])
  const other = pool.filter((p) => !recent.includes(p.id))
  const from = fresh.length ? fresh : other.length ? other : pool
  return from[Math.min(from.length - 1, Math.floor(random() * from.length))]
}

// ---- Costs

const ladder = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)']
const flat = (s) => s.replace(/[\s·*×]/g, '').toLowerCase()
export const sameCost = (a, b) => flat(a) === flat(b)
// Splits 'O(n) per call' into the cost and the words after it.
function splitCost(value) {
  const start = value.indexOf('O(')
  if (start < 0) return ['', value]
  let open = 0
  for (let i = start + 1; i < value.length; i++) {
    if (value[i] === '(') open++
    if (value[i] === ')' && --open === 0) return [value.slice(start, i + 1), value.slice(i + 1)]
  }
  return [value.slice(start), '']
}
// Letters other than n need a word of explanation.
export const usesLetters = (problem) =>
  ['time', 'space'].some((k) => /[a-z]/i.test(splitCost(problem.cost[k])[0].slice(2).replace(/log|n/g, '')))
export function costOptions(problem, part = 'time') {
  const right = problem.cost[part]
  const [cost, after] = splitCost(right)
  const at = ladder.findIndex((c) => sameCost(c, cost))
  let options
  if (at >= 0) {
    // Three neighbors, and the right one isn't always in the same place.
    const from = Math.max(0, Math.min(ladder.length - 4, at - (hash(problem.id + part) % 4)))
    options = ladder.slice(from, from + 4)
  } else {
    const names = [
      ...new Set(
        cost
          .slice(2)
          .replace(/log/g, '+')
          .match(/[a-z]+(?: [a-z]+)*/gi) || ['n'],
      ),
    ]
    const [a, b] = names
    const by = cost.includes('×') ? ' × ' : ' · '
    const ideas = b
      ? [`O(${a} + ${b})`, `O(${a}${by}${b})`, `O(${a}²)`, `O(${a} log ${a})`, `O(${a})`, `O(${b})`]
      : ladder.slice(1, -1).map((c) => c.replace('(n', '(' + a).replace('log n', 'log ' + a))
    const wrong = shuffled(
      ideas.filter((c) => !sameCost(c, cost)),
      problem.id + part,
    ).slice(0, 3)
    options = shuffled([cost || right, ...wrong], problem.id + part + 'x')
  }
  return options.map((c) => (sameCost(c, cost) ? right : c + after))
}

// ---- A round

const blank = () => ({
  spent: 0,
  idle: 0,
  running: true,
  stoppedAt: 0,
  why: '',
  pauses: [],
  saved: false,
  chat: [],
  seen: [],
})
const add = (r, who, line) =>
  line ? { ...r, chat: [...r.chat, { who, text: line.slice(0, 600), at: r.spent }].slice(-120) } : r
export function lineFor(r, event, parts = {}) {
  let line = lines[event][r.person]
  // Start with the first version, then take turns.
  if (Array.isArray(line)) line = line[r.chat.filter((c) => line.includes(c.text)).length % line.length]
  return line.replace(/\{(\w+)\}/g, (_, k) => parts[k] ?? '')
}
const them = (r, event, parts) => add(r, 'them', lineFor(r, event, parts))
const saw = (r, name) => ({ ...r, seen: [...r.seen, name] })
const times = (r, name) => r.seen.filter((s) => s === name).length
const active = (r) => ({ ...r, idle: r.spent })
export const total = (r) => r.length * MINUTE
export const left = (r) => total(r) - r.spent
// Far too quick for what was planned, whatever the marks say.
export const thin = (r) => r.kind !== 'coding' && r.spent < total(r) / 5
const isOver = (r) => ['self', 'score', 'mark'].includes(r.stage)

export function startCoding({ problem, lang, length, person, hide = false, step = -1, now = Date.now() }) {
  const r = {
    ...blank(),
    kind: 'coding',
    topic: problem.id,
    level: problem.level,
    stage: 'clarify',
    at: now,
    last: now,
    length,
    person,
    hide,
    step,
    lang,
    code: starter(problem, lang),
    drafts: {},
    asked: [],
    plan: '',
    cost: '',
    planned: false,
    cases: '',
    hints: 0,
    runs: [],
    submits: [],
    space: '',
    time: '',
    follow: '',
    followMark: -1,
    opened: false,
    back: '',
    self: {},
  }
  return them(r, 'hello', { minutes: length })
}
export function startTalk({
  lesson,
  person,
  hide = false,
  step = -1,
  questions = lesson.prompts.length,
  take = 0,
  now = Date.now(),
}) {
  const r = {
    ...blank(),
    kind: kindOf(lesson),
    topic: lesson.id,
    stage: 'talk',
    at: now,
    last: now,
    length: talkMinutes(lesson, questions),
    person,
    hide,
    step,
    q: 0,
    reached: 0,
    digging: false,
    take,
    asked: [],
    answers: lesson.prompts
      .slice(0, questions)
      .map(() => ({ notes: '', more: '', ms: 0, asks: 0, hits: [], held: -1 })),
    self: {},
  }
  return them(r, 'helloTalk', { count: r.answers.length, minutes: r.length })
}

export function pause(r, now = Date.now()) {
  if (!r.running) return r
  const after = tick(r, now)
  return after.running ? { ...after, running: false, stoppedAt: now, why: 'pause' } : after
}
export function resume(r, now = Date.now()) {
  if (r.running) return r
  const ms = Math.max(0, now - r.stoppedAt)
  const pauses = [...r.pauses, { ms, why: r.why || 'pause' }].slice(-40)
  return active(them({ ...r, running: true, last: now, stoppedAt: 0, why: '', pauses }, 'back'))
}
// The same warning helps in a different way, depending on where someone is.
const lowLine = (r) =>
  r.kind !== 'coding'
    ? r.q + 1 < r.answers.length
      ? 'lowTalk'
      : 'lowLast'
    : r.stage === 'explain'
      ? 'lowExplain'
      : r.submits.length
        ? 'lowTried'
        : 'low'
// Call this every few seconds. It moves the clock and lets the interviewer react to it.
export function tick(r, now = Date.now()) {
  if (!r.running || isOver(r)) return r.running && now !== r.last ? { ...r, last: now } : r
  const gap = now - r.last
  if (gap < 0) return { ...r, last: now }
  if (gap > AWAY) return { ...r, running: false, stoppedAt: r.last, last: now, why: 'away' }
  let next = { ...r, spent: r.spent + gap, last: now }
  if (r.kind !== 'coding')
    next.answers = r.answers.map((a, i) => (i === r.q ? { ...a, ms: a.ms + gap } : a))
  const rest = left(next)
  const say = (name, line, parts) => {
    next = active(saw(them(next, line, parts), name))
  }
  if (rest <= 0) {
    if (!next.seen.includes('over')) say('over', 'over')
    return next
  }
  if (rest <= total(next) / 4) {
    if (!next.seen.includes('low'))
      say('low', lowLine(r), { left: minutesText(rest), open: plural(r.answers?.length - r.q, 'question') })
    return next
  }
  if (r.kind === 'coding') {
    if (rest <= total(next) / 2 && ['clarify', 'plan'].includes(r.stage) && !next.seen.includes('half')) {
      say('half', 'half')
      return next
    }
    // Asks at most four times, and waits longer after each one.
    const asked = times(next, 'silence')
    const wait =
      personById[r.person].quiet * 1000 * (1 + asked) + (next.seen.includes('minute') ? 60000 : 0)
    if (asked < 4 && next.spent - next.idle >= wait) say('silence', 'silence')
  } else {
    const minutes = talkById[r.topic].prompts[r.q].minutes + (r.digging ? 1 : 0)
    if (next.answers[r.q].ms > minutes * 1.3 * MINUTE && !next.seen.includes('long' + r.q))
      say('long' + r.q, r.q + 1 < r.answers.length ? 'long' : 'longLast')
  }
  return next
}
export const touch = active

// ---- The conversation

const common = new Set(
  'a an and any are as at be been but by can could do does for from get give go have how i if in into is it its just may me my of on one or please should so some than that the their them then there these they this to two us was we what when where which who why will with would you your'.split(
    ' ',
  ),
)
const words = (s) =>
  new Set(
    (s.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter((w) => !common.has(w))
      .map((w) => w.replace(/(ies|es|s|ed|ing|ly)$/, '') || w),
  )
// Finds the prepared question that a typed one means, or -1.
export function matchQuestion(problem, line) {
  const exact = problem.ask.findIndex(([q]) => q === line)
  if (exact >= 0) return exact
  const said = words(line)
  let best = -1,
    top = 0
  problem.ask.forEach(([q], i) => {
    const known = words(q)
    const shared = [...known].filter((w) => said.has(w)).length
    const share = shared / Math.max(1, Math.min(known.size, said.size))
    if (
      (shared >= 2 || (shared === 1 && Math.min(known.size, said.size) <= 2)) &&
      share > top &&
      share >= 0.5
    ) {
      best = i
      top = share
    }
  })
  return best
}
export function ask(r, i, words) {
  const entry = problemById[r.topic].ask[i]
  if (!entry || r.asked.includes(i)) return r
  return active(add(add({ ...r, asked: [...r.asked, i] }, 'me', words || entry[0]), 'them', entry[1]))
}
// Finds what the interviewer knows about a question in a spoken round, or -1.
const asks =
  /\?|^(and |so |also )?(who|what|when|where|which|why|how|do|does|did|is|are|can|could|should|may|will|has|have|was|were)\b|\b(tell me|know|assume)\b/i
export function matchFact(id, line, asked = []) {
  if (!hasFacts(id) || !asks.test(line)) return -1
  let best = -1,
    top = 0
  facts[id].forEach(([known], i) => {
    const found = line.toLowerCase().match(new RegExp('\\b(' + known + ')s?\\b', 'g')) || []
    // A question that is still open wins against one that was answered.
    const score = new Set(found).size + (asked.includes(i) ? 0 : 0.5)
    if (found.length && score > top) {
      best = i
      top = score
    }
  })
  return best
}
export function say(r, line) {
  line = line.trim().slice(0, 400)
  if (!line) return r
  const problem = r.kind === 'coding' ? problemById[r.topic] : null
  if (problem) {
    const i = matchQuestion(problem, line)
    if (i >= 0 && !r.asked.includes(i)) return ask(r, i, line)
    if (i >= 0) return active(add(add(r, 'me', line), 'them', problem.ask[i][1]))
  }
  let told = active(saw(add(r, 'me', line), 'said'))
  if (/\bhow (much|long).*(time|left)|\btime (is )?left\b/i.test(line))
    return add(
      told,
      'them',
      left(r) > 0 ? 'About ' + minutesText(left(r)) + '.' : 'We’re over time already.',
    )
  if (problem && /\b(stuck|hint|help|no idea|lost)\b/i.test(line)) return them(told, 'offer')
  if (/\b(a|one) (minute|moment|second)\b/i.test(line)) return them(saw(told, 'minute'), 'minute')
  if (!problem) {
    const i = matchFact(r.topic, line, r.asked)
    if (i >= 0) {
      const { q } = r
      told = {
        ...told,
        asked: [...new Set([...r.asked, i])],
        answers: r.answers.map((a, n) => (n === q ? { ...a, asks: Math.min(99, a.asks + 1) } : a)),
      }
      return add(told, 'them', facts[r.topic][i][1])
    }
  }
  if (/\?\s*$/.test(line)) return them(told, problem || hasFacts(r.topic) ? 'unknown' : 'yours')
  return them(told, 'nod')
}
export function quickReply(r, id, line) {
  const told = active(saw(add(r, 'me', line), 'said'))
  return id === 'stuck'
    ? them(told, 'offer')
    : id === 'minute'
      ? them(saw(told, 'minute'), 'minute')
      : them(told, 'compare')
}
export function help(r) {
  const hint = problemById[r.topic].hints[r.hints]
  if (!hint) return r
  const next = them({ ...r, hints: r.hints + 1 }, 'help')
  return active(add(next, 'them', hint))
}

// ---- Coding round

export function toPlan(r) {
  if (r.stage !== 'clarify') return r
  return active(them(them({ ...r, stage: 'plan' }, r.asked.length ? 'nod' : 'noQuestions'), 'plan'))
}
export const planned = (r) => r.plan.trim().split(/\s+/).filter(Boolean).length >= 6
// The interviewer asks once for a missing plan or cost. After that, the learner decides.
export function toCode(r) {
  if (r.stage !== 'plan') return r
  const go = { ...r, stage: 'code', planned: planned(r) }
  if (!planned(r)) {
    if (!r.seen.includes('noPlan')) return active(saw(them(r, 'noPlan'), 'noPlan'))
    return active(them(r.plan.trim() ? add(go, 'me', r.plan.trim()) : go, 'noPlanTwice'))
  }
  if (!r.cost && !r.seen.includes('noCost')) return active(saw(them(r, 'noCost'), 'noCost'))
  const told = add(go, 'me', r.plan.trim() + (r.cost ? ' I expect ' + r.cost + ' time.' : ''))
  return active(them(told, 'code'))
}

const nothing = (v) => v === null || v === undefined
// Puts the input that failed into words, such as 'an empty list'.
export function describeInput(args) {
  if (!Array.isArray(args) || !args.length) return ''
  const calls =
    args.every((c) => Array.isArray(c) && typeof c[0] === 'string') && args[0][0] === 'constructor'
  if (calls) return plural(args.length - 1, 'call') + ' in a row'
  const first = args[0]
  if (args.some((a) => Array.isArray(a) && !a.length)) return 'an empty list'
  if (args.some((a) => a === '')) return 'an empty text'
  if (args.some(nothing)) return 'a missing value'
  if (Array.isArray(first) && first.length === 1) return 'a list with one item'
  if (
    Array.isArray(first) &&
    first.every((v) => typeof v !== 'object') &&
    new Set(first).size < first.length
  )
    return 'a list with repeated values'
  if (args.flat(2).some((v) => typeof v === 'number' && v < 0)) return 'a negative number'
  if (typeof first === 'string' && first.length === 1) return 'a text with one character'
  return ''
}
// Brings the result of course/judge.js down to the few facts that a round needs.
export function readResult(data) {
  const { results = [], passed = 0, total = 0, error, slow = false } = data || {}
  const miss = results.find((x) => !x.ok)
  return {
    ok: !error && total > 0 && passed === total,
    passed,
    total,
    slow,
    error: !slow && !!(error || miss?.error),
    input: miss && !miss.big ? miss.args : null,
    custom: !error && results.some((x) => x.own),
  }
}
export function ran(r, result) {
  if (r.stage !== 'code') return r
  const run = { at: r.spent, ok: !!result.ok, custom: !!result.custom }
  let next = active({ ...r, runs: [...r.runs, run].slice(-60) })
  if (!r.submits.length && !r.seen.includes('ran') && !result.error)
    next = saw(them(next, 'ranFirst'), 'ran')
  return next
}
export function submitted(r, result) {
  if (r.stage !== 'code') return r
  const entry = {
    at: r.spent,
    ok: !!result.ok,
    passed: count(result.passed, 999),
    total: count(result.total, 999),
    error: !!result.error,
    slow: !!result.slow,
    what: describeInput(result.input),
  }
  const failedBefore = r.submits.some((s) => !s.ok)
  let next = active({ ...r, submits: [...r.submits, entry].slice(-40) })
  if (!r.submits.length && !r.runs.length) next = them(next, 'unrun')
  if (entry.ok)
    return them(
      { ...next, stage: 'explain', back: lookBack(next) },
      failedBefore ? 'passedAfter' : 'passed',
    )
  return them(next, entry.slow ? 'slow' : entry.error ? 'crashed' : 'failed')
}
export const solved = (r) => r.submits.some((s) => s.ok)
export const toExplain = (r) =>
  ['clarify', 'plan', 'code'].includes(r.stage)
    ? active(them({ ...r, stage: 'explain', back: lookBack(r) }, 'stopCode'))
    : r
// The first question about the code follows from what happened while it was written.
export function lookBack(r) {
  const failed = r.submits.filter((s) => !s.ok)
  const last = r.submits.at(-1)
  const words = (id, parts = {}) => lookBacks[id].replace(/\{(\w+)\}/g, (_, k) => parts[k] ?? '')
  if (solved(r)) {
    if (failed.some((s) => s.slow)) return words('slow')
    if (failed[0]?.error) return words('error')
    if (failed[0]) return failed[0].what ? words('input', failed[0]) : words('failed')
    if (r.hints) return words('hint')
    if (r.cost && !sameCost(r.cost, problemById[r.topic].cost.time))
      return words('changed', { cost: r.cost })
    return words('clean')
  }
  if (!last) return words(r.stage === 'code' && r.runs.length ? 'openCode' : 'openPlan')
  if (last.slow) return words('openSlow')
  if (last.error) return words('openError')
  const best = failed.reduce((a, b) => (b.passed > a.passed ? b : a))
  return words('openFailed', best)
}
export function openFollow(r) {
  if (r.stage !== 'explain' || r.opened) return r
  const [question] = problemById[r.topic].follow
  return active(add(them({ ...r, opened: true }, 'followUp'), 'them', question))
}

// ---- Spoken round

export function dig(r) {
  if (r.stage !== 'talk' || r.digging) return r
  const { ms, asks: asked } = r.answers[r.q]
  const { minutes } = talkById[r.topic].prompts[r.q]
  // One short reaction to the answer, and the same one not again and again.
  const event = r.seen.includes('long' + r.q)
    ? 'rambled'
    : asked && !r.seen.includes('curious')
      ? 'curious'
      : ms < (minutes * MINUTE) / 4 && times(r, 'brief') < 2
        ? 'brief'
        : ''
  const question = followUp(talkById[r.topic], r.q, r.take)
  const next = event ? saw(r, event) : r
  return active(add({ ...next, digging: true }, 'them', (event ? lineFor(r, event) + ' ' : '') + question))
}
export function nextQuestion(r) {
  if (r.stage !== 'talk') return r
  if (r.q + 1 >= r.answers.length) return finishTalk(r)
  return active(them({ ...r, q: r.q + 1, digging: false }, 'next'))
}
// `q` counts through the questions once more while the learner marks the answers.
// A question that never came up counts as open and doesn't have to be marked.
export const finishTalk = (r) =>
  them(
    {
      ...r,
      stage: 'mark',
      digging: false,
      reached: r.q + 1,
      q: 0,
      answers: r.answers.map((a, i) => (i > r.q ? { ...a, held: 0 } : a)),
    },
    'bye',
  )
export const answered = (r, i) => {
  const a = r.answers[i]
  return a.ms > 20000 || !!a.notes.trim() || a.hits.length > 0
}

// ---- After the round

export const toSelf = (r) =>
  r.kind === 'coding' ? them({ ...r, stage: 'self' }, 'bye') : { ...r, stage: 'self' }
export const setSelf = (r, id, value) => ({ ...r, self: { ...r.self, [id]: value } })
export const selfOpen = (r) => selfChecks[r.kind].filter(([id]) => !within(r.self[id], 3)).length

// One line of the scorecard. `good` true, false, or null for something that's only noted.
// `from` says whether the app saw it or the learner marked it.
const item = (good, words, points = 0) => ({ good, text: words, points, from: 'app' })
const own = (...args) => ({ ...item(...args), from: 'you' })
const capped = (items) =>
  Math.max(0, Math.min(4, Math.round(items.reduce((n, i) => n + i.points, 0) + Number.EPSILON)))
const dimension = (id, items) => ({
  id,
  name: dimensions[id][0],
  about: dimensions[id][1],
  score: capped(items),
  items,
})
const judged = (r, dim, worth) =>
  selfChecks[r.kind]
    .filter(([, , d]) => d === dim)
    .map(([id, words]) => {
      const v = within(r.self[id], 3) ? r.self[id] : 0
      return own(v === 2 ? true : v ? null : false, '“' + words + '” ' + marks[v] + '.', (worth * v) / 2)
    })
const late = (r) => r.spent - total(r)
const timeItem = (r) =>
  late(r) > MINUTE
    ? item(null, 'You went over by ' + minutesText(late(r)) + '.', -0.5)
    : item(true, 'You used ' + minutesText(r.spent) + ' of ' + r.length + '.')

function codingScores(r) {
  const p = problemById[r.topic]
  const useful = p.ask.flatMap(([, , yes], i) => (yes ? [i] : []))
  const got = r.asked.filter((i) => useful.includes(i)).length
  const off = r.asked.length - got
  const first = r.submits[0]
  const done = solved(r)
  const failed = r.submits.filter((s) => !s.ok)
  const best = Math.max(0, ...r.submits.map((s) => (s.total ? s.passed / s.total : 0)))
  const costRight = !!r.cost && sameCost(r.cost, p.cost.time)
  const explained = [r.time && sameCost(r.time, p.cost.time), r.space && sameCost(r.space, p.cost.space)]
  const before = r.runs.filter((x) => !first || x.at <= first.at)
  const tried = before.some((x) => x.custom)
  const named = r.cases.split(/[\n;]+/).filter((c) => c.trim().length > 1).length
  const failure = (s) =>
    s.slow
      ? 'was too slow on a large input'
      : s.error
        ? 'stopped with an error' + (s.what ? ' on ' + s.what : '')
        : 'failed' +
          (s.what
            ? ' on ' + s.what
            : s.total
              ? ' ' + (s.total - s.passed) + ' of ' + s.total + ' cases'
              : '')

  const solving = [
    r.planned
      ? item(true, 'You explained an approach before you coded.', 1)
      : item(false, 'You started to code without describing an approach.'),
    !r.cost
      ? item(false, 'You didn’t name a cost before you coded.')
      : costRight
        ? item(true, 'You named the cost before you coded: ' + r.cost + '.', 0.5)
        : item(
            null,
            'You expected ' + r.cost + ' time. The sample solution takes ' + p.cost.time + '.',
            0.25,
          ),
    done
      ? item(true, 'Your approach solved it, also for large inputs.', 1.5)
      : failed.some((s) => s.slow)
        ? item(null, 'Your approach gave right answers but was too slow.', 0.75)
        : item(false, 'You didn’t get to a solution that passes.'),
    item(
      explained.every(Boolean) ? true : explained.some(Boolean) ? null : false,
      explained.every(Boolean)
        ? 'You explained time and space correctly at the end.'
        : 'Time is ' +
            p.cost.time +
            ' and space is ' +
            p.cost.space +
            ' for the sample solution. You got ' +
            explained.filter(Boolean).length +
            ' of 2.',
      explained.filter(Boolean).length / 2,
    ),
  ]
  if (r.hints)
    solving.push(
      item(
        null,
        'You used ' + plural(r.hints, 'hint') + '. That’s allowed, and it costs a little.',
        -0.5 * r.hints,
      ),
    )
  else if (done) solving.push(item(true, 'You got there without a hint.'))

  const coding = done
    ? [
        item(true, 'Your code passes every case.', 2.5),
        failed.length
          ? item(
              null,
              'It took ' + plural(r.submits.length, 'submit') + '.',
              Math.max(0, 0.75 - 0.25 * failed.length),
            )
          : item(true, 'It passed on the first submit.', 0.75),
      ]
    : first
      ? [
          item(
            best >= 0.5 ? null : false,
            'Your best submit passed ' + Math.round(best * 100) + '% of the cases.',
            best * 2,
          ),
        ]
      : [
          r.runs.some((x) => x.ok)
            ? item(null, 'Your code ran, but you didn’t submit it.', 1)
            : item(false, 'There was no code to check.'),
        ]
  if (first) coding.push(...judged(r, 'coding', 0.75))
  coding.push(timeItem(r))

  const checking = [
    named >= 2
      ? item(true, 'You listed ' + named + ' cases to check.', 1)
      : named
        ? item(null, 'You listed one case to check. Two or three are better.', 0.5)
        : item(false, 'You didn’t say which cases you’d check.'),
    before.length
      ? item(true, 'You ran your code before you submitted it.', 1)
      : item(false, first ? 'You submitted without a run of your own.' : 'You didn’t run your code.'),
    tried
      ? item(true, 'You tried an input of your own.', 1)
      : item(false, 'You only used the examples you were given.'),
  ]
  if (first?.ok) checking.push(item(true, 'Your first submit had no mistakes left.', 1))
  else if (first) {
    checking.push(item(false, 'Your first submit ' + failure(first) + '.'))
    if (done) checking.push(item(true, 'You found the mistake and fixed it.', 0.5))
  }

  const clear = [
    item(
      got === useful.length ? true : got ? null : false,
      'You asked ' + got + ' of ' + useful.length + ' useful questions.',
      useful.length ? got / useful.length : 1,
    ),
  ]
  if (off) clear.push(item(false, 'You asked one question that didn’t help with the task.', -0.25))
  clear.push(
    r.planned
      ? item(true, 'You said what you were going to do before you did it.', 0.75)
      : item(false, 'Nobody heard your approach before the code.'),
    ...judged(r, 'clear', 1.5),
    r.followMark < 0
      ? item(false, 'The follow-up question stayed open.')
      : own(
          [false, null, true][r.followMark],
          'The follow-up: your answer matched the sample ' +
            ['only a little', 'partly', 'well'][r.followMark] +
            '.',
          r.followMark * 0.375,
        ),
  )
  return [
    dimension('solving', solving),
    dimension('coding', coding),
    dimension('checking', checking),
    dimension('clear', clear),
  ]
}
function talkScores(r) {
  const prompts = promptsOf(r)
  // Points for senior roles count when they came up, and nobody loses anything without them.
  const senior = (point) => point.startsWith('Senior:')
  const expected = (i) =>
    prompts[i].points.filter((p, n) => !senior(p) || r.answers[i].hits.includes(n)).length
  const part = (from, to) => {
    let hits = 0,
      all = 0
    for (let i = from; i < to; i++) {
      hits += r.answers[i].hits.length
      all += expected(i)
    }
    return { hits, all, share: all ? hits / all : 0 }
  }
  const cover = (c, words, worth) =>
    own(
      c.share >= 0.75 ? true : c.share >= 0.5 ? null : false,
      words + ' ' + c.hits + ' of ' + c.all + ' points.',
      c.share * worth,
    )
  const held = r.answers.filter((a) => a.held === 2).length
  const partly = r.answers.filter((a) => a.held === 1).length
  const n = prompts.length
  const depthItems = (worth) =>
    own(
      held === n ? true : held + partly ? null : false,
      'You had a good answer to ' +
        held +
        ' of ' +
        n +
        ' follow-ups' +
        (partly ? ', and part of one to ' + partly : '') +
        '.',
      ((held + partly / 2) / n) * worth,
    )
  const open = prompts.filter((_, i) => !answered(r, i)).length
  const missed = open
    ? [item(false, plural(open, 'question') + (open === 1 ? ' has' : ' have') + ' no answer.')]
    : []
  const slow = r.answers.filter((a, i) => a.ms > (prompts[i].minutes + 1) * 1.3 * MINUTE).length
  // Many points in a few seconds don't fit together, so say it instead of believing it.
  const quick = r.answers.findIndex((a) => a.hits.length > 2 && a.ms < 30000)
  const doubt =
    quick < 0
      ? []
      : [
          item(
            null,
            'You marked ' +
              r.answers[quick].hits.length +
              ' points on “' +
              prompts[quick].ask +
              '”, but it took only ' +
              plural(Math.round(r.answers[quick].ms / 1000), 'second') +
              '. Did you say them all out loud?',
          ),
        ]
  const known = facts[r.topic]?.length || 0
  const asked = r.asked.length
  const questions = known
    ? [
        asked
          ? item(asked > 1 || null, 'You asked ' + plural(asked, 'useful question') + ' about the case.')
          : item(
              null,
              'You didn’t ask about the case in the conversation. ' +
                (r.kind === 'design'
                  ? 'Two or three questions change the design.'
                  : 'One or two show that you listen.'),
            ),
      ]
    : []
  const clear = dimension('clear', [
    ...judged(r, 'clear', 1.75),
    slow
      ? item(null, plural(slow, 'answer') + ' ran much longer than planned.', 0)
      : item(!open || null, 'No answer ran much longer than planned.', open ? 0 : 0.5),
    r.spent < total(r) / 4
      ? item(
          null,
          'You used ' + onlyText(r.spent) + ' of ' + r.length + '. Spoken answers need more room.',
          thin(r) ? -1 : 0,
        )
      : timeItem(r),
    ...doubt,
  ])
  const weakest = r.answers
    .map((a, i) => ({ i, share: a.hits.length / expected(i) }))
    .sort((a, b) => a.share - b.share)[0]
  const gap =
    weakest.share < 0.75
      ? [
          own(
            false,
            'Missing in “' +
              prompts[weakest.i].ask +
              '”: ' +
              prompts[weakest.i].points.find(
                (p, k) => !senior(p) && !r.answers[weakest.i].hits.includes(k),
              ) +
              '.',
          ),
        ]
      : []
  if (r.kind === 'design')
    return [
      dimension('scope', [
        cover(part(0, 1), 'Your opening covered', 4),
        ...(weakest.i === 0 ? gap : []),
        ...questions,
      ]),
      dimension('design', [
        cover(part(1, n), 'Your design covered', 4),
        ...(weakest.i === 0 ? [] : gap),
        ...missed,
      ]),
      dimension('depth', [depthItems(3), ...judged(r, 'depth', 1)]),
      clear,
    ]
  return [
    dimension('content', [cover(part(0, n), 'Your answers covered', 4), ...gap, ...missed, ...questions]),
    dimension('proof', judged(r, 'proof', 4 / 3)),
    dimension('depth', [depthItems(4)]),
    clear,
  ]
}
// The title of a finished round in a loop.
export const verdict = (s) => {
  const id = readingOf(s.scores, s.solved)
  return readings[id === 'ready' && s.kind !== 'coding' ? 'strong' : id][0]
}
export const enough = (r) =>
  r.kind === 'coding'
    ? r.submits.length > 0 || (r.planned && r.spent > 5 * MINUTE)
    : r.answers.filter((_, i) => answered(r, i)).length * 2 >= r.answers.length
const average = (scores) => {
  const all = Object.values(scores)
  return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0
}
// What the app saw has to fit before a round can count as a strong one.
const overrun = (r) => r.spent > total(r) * 1.25
const held = (r) => !overrun(r) && (r.kind === 'coding' ? solved(r) : !thin(r))
// Used for one round and for old ones, where only the four numbers are left.
export function readingOf(scores, passed = true) {
  const all = Object.values(scores)
  if (!all.length) return 'short'
  const mean = average(scores)
  return mean >= 3 && Math.min(...all) >= 2 && passed ? 'ready' : mean >= 2 ? 'close' : 'not'
}
export function scorecard(r) {
  const parts = r.kind === 'coding' ? codingScores(r) : talkScores(r)
  const scores = Object.fromEntries(parts.map((d) => [d.id, d.score]))
  const id = enough(r) ? readingOf(scores, held(r)) : 'short'
  const talk = r.kind !== 'coding'
  const [title, text] = readings[talk && id === 'ready' ? 'strong' : id]
  const strong = id === 'close' && readingOf(scores) === 'ready'
  const rushed = strong && thin(r)
  const late = strong && overrun(r) && (talk || solved(r))
  const notes = []
  const paused = r.pauses.reduce((n, p) => n + p.ms, 0)
  if (r.pauses.length)
    notes.push(
      'You paused ' +
        (r.pauses.length === 1 ? 'once' : r.pauses.length + ' times') +
        ', for ' +
        (paused > 90 * MINUTE ? plural(Math.round(paused / 60 / MINUTE), 'hour') : minutesText(paused)) +
        ' in total. That doesn’t change your scores.',
    )
  return {
    parts,
    scores,
    average: average(scores),
    reading: id,
    title,
    text: rushed
      ? 'Your marks are strong, but the round took ' +
        onlyText(r.spent) +
        ' of ' +
        r.length +
        '. Do it once at full length to be sure.'
      : late
        ? 'The content was strong, but you needed ' +
          minutesText(r.spent) +
          ' for ' +
          r.length +
          '. A real interviewer would have ended it earlier.'
        : text,
    notes,
  }
}

// Exactly one thing to do next. `passed` says whether a lesson is already done.
export function nextStep(r, card, passed = () => false) {
  const weakest = [...card.parts].sort((a, b) => a.score - b.score)[0]
  const lesson = (id, why) => ({ label: lessonById[id].title, why, href: '#learn/' + id })
  if (r.kind === 'coding') {
    const p = problemById[r.topic]
    if (card.reading === 'short')
      return {
        label: 'Start a shorter round',
        why: 'Twenty minutes with a warm-up problem is a good way back in.',
        href: '#room/coding/1',
      }
    if (card.reading === 'ready')
      return p.level < 3
        ? {
            label: 'Try a ' + levels[p.level].toLowerCase() + ' problem next week',
            why: 'This level is solid. A gap of some days shows whether it sticks.',
            href: '#room/coding/' + (p.level + 1),
          }
        : {
            label: 'Do a full loop',
            why: 'Hard problems are fine now. Practice several rounds in a row.',
            href: '#room/loop',
          }
    if (weakest.id === 'solving' || !solved(r)) {
      const pattern = patterns.find((x) => x.id === p.pattern)
      if (pattern && lessonById[pattern.lesson])
        return {
          label: 'Practice ' + pattern.title.toLowerCase(),
          why: 'That was the idea behind this problem. Learn it once, then you’ll recognize it.',
          href: '#learn/' + pattern.lesson,
        }
    }
    if (weakest.id === 'coding')
      return {
        label: 'Solve “' + p.title + '” once more',
        why: 'Write it again without a clock, from memory. That makes the next one faster.',
        href: '#problems/' + p.id,
      }
    if (weakest.id === 'checking')
      return lesson(
        'test-assert',
        'Your code is ahead of your checks. This lesson trains you to look for the input that breaks it.',
      )
    return passed('code-clarify')
      ? lesson('loop-stuck', 'You can do the work. This lesson helps you to keep talking while you do it.')
      : lesson('code-clarify', 'You can do the work. This lesson helps others to follow it.')
  }
  const l = talkById[r.topic]
  const again = (why) => ({ label: 'Repeat this round next week', why, href: '#room/' + l.id })
  if (card.reading === 'short')
    return {
      label: 'Try the first two questions',
      why: 'A short round is enough to get back in. Rough answers count too.',
      href: '#room/' + l.id,
    }
  if (r.answers.length < l.prompts.length && card.reading !== 'not')
    return {
      label: 'Do the whole round',
      why:
        'The first questions went well enough. All ' +
        l.prompts.length +
        ' take about ' +
        talkMinutes(l) +
        ' minutes.',
      href: '#room/' + l.id,
    }
  if (card.reading === 'ready')
    return again('It went well. Next time the follow-ups are different, so you’ll see whether it holds.')
  if (weakest.id === 'proof')
    return lesson(
      passed('story-bank') ? 'story-impact' : 'story-bank',
      'Your answers need real situations. Collect a few and they fit many questions.',
    )
  if (weakest.id === 'clear')
    return lesson(
      'story-shape',
      'Your content is ahead of your delivery. This lesson gives an answer a clear shape.',
    )
  if (overrun(r) && card.reading === 'close')
    return {
      ...again('Lead with the main point and stop there. The interviewer asks if they want more.'),
      label: 'Do this round again, in ' + r.length + ' minutes',
    }
  if (thin(r) && card.reading === 'close')
    return {
      ...again('Take your time with each answer, and say it out loud. Then the marks mean more.'),
      label: 'Do this round at full length',
    }
  const others = byUnit[l.unit].lessons.filter((x) => x.mode !== 'round')
  const target = others.find((x) => !passed(x.id))
  return target
    ? lesson(
        target.id,
        'It belongs to the same topic and fills the gap that showed most: ' +
          weakest.name.toLowerCase() +
          '.',
      )
    : again('You know the material. Now say it out loud until it comes easily.')
}
export function runOf(r, card, next, now = Date.now()) {
  const miss = card.parts.flatMap((d) => d.items).find((i) => i.good === false)
  return {
    at: now,
    kind: r.kind,
    topic: r.topic,
    minutes: Math.max(1, Math.round(r.spent / MINUTE)),
    scores: card.scores,
    note: [card.title + '.', miss?.text, 'Next: ' + next.label + '.'].filter(Boolean).join(' '),
  }
}
export const topicTitle = (run) =>
  run.kind === 'coding'
    ? problemById[run.topic]?.title || 'Coding problem'
    : talkById[run.topic]
      ? roundTitle(talkById[run.topic])
      : 'Spoken round'
// Compares the last round of a kind with the ones before it.
export function trend(runs, kind) {
  const same = runs.filter((r) => r.kind === kind && Object.keys(r.scores).length)
  if (same.length < 2) return null
  const last = same.at(-1)
  const before = same.slice(-5, -1)
  const changes = Object.keys(last.scores)
    .filter((id) => dimensions[id] && before.some((r) => id in r.scores))
    .map((id) => {
      const known = before.filter((r) => id in r.scores)
      return {
        id,
        name: dimensions[id][0],
        by: last.scores[id] - known.reduce((n, r) => n + r.scores[id], 0) / known.length,
      }
    })
  const by = average(last.scores) - before.reduce((n, r) => n + average(r.scores), 0) / before.length
  const most = [...changes].sort((a, b) => b.by - a.by)
  return {
    by,
    text:
      by > 0.2
        ? 'Your last round was better than the ones before. ' + most[0].name + ' grew the most.'
        : by < -0.2
          ? 'Your last round was weaker than the ones before. That happens. Look at ' +
            most.at(-1).name.toLowerCase() +
            ' first.'
          : 'Your last round was about as good as the ones before.',
  }
}
export const averageOf = (run) => average(run.scores)

// ---- Full loop

const newest = () => talkRounds.find((l) => l.unit === 'scale') || talkById['llm-round'] || talkRounds[0]
export function loopSteps(role) {
  const used = new Set()
  return (loops[role] || loopFallback)
    .map((s) => (typeof s === 'number' ? { kind: 'coding', level: s, topic: '' } : { id: s }))
    .map((s) => {
      if (s.kind) return s
      const l = s.id === '@scale' ? newest() : talkById[s.id]
      return l && { kind: kindOf(l), level: 0, topic: l.id }
    })
    .filter((s) => s && (s.kind === 'coding' || (!used.has(s.topic) && used.add(s.topic))))
    .map((s) => ({ ...s, at: 0, scores: {}, solved: false }))
}
export const startLoop = (role, now = Date.now()) => ({ role, at: now, steps: loopSteps(role) })
export const loopNext = (loop) => (loop ? loop.steps.findIndex((s) => !s.at) : -1)
export const loopStepTitle = (s) =>
  s.kind === 'coding' ? 'Coding, ' + levels[s.level - 1].toLowerCase() : roundTitle(talkById[s.topic])
export const loopStepMinutes = (s) =>
  s.kind === 'coding' ? codingLength(s.level) : talkMinutes(talkById[s.topic])
export const codingLength = (level) => [35, 20, 35, 45][level] || 35
export const finishStep = (loop, r, card, now = Date.now()) => ({
  ...loop,
  steps: loop.steps.map((s, i) =>
    i === r.step ? { ...s, at: now, topic: r.topic, scores: card.scores, solved: held(r) } : s,
  ),
})
export function loopReading(loop) {
  const each = loop.steps.map((s) => (s.at ? readingOf(s.scores, s.solved) : ''))
  const good = each.filter((x) => x === 'ready').length
  const weak = each.filter((x) => x === 'not' || x === 'short').length
  const id = weak ? 'not' : good * 2 >= each.length ? 'ready' : 'close'
  const low = loop.steps
    .map((s, i) => ({ s, i, mean: average(s.scores) }))
    .sort((a, b) => a.mean - b.mean)[0]
  return { id, each, weakest: low.i }
}

// ---- Saved session

const isId = (v) => typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v)
const cleanScores = (v) =>
  Object.fromEntries(
    Object.entries(isObject(v) ? v : {})
      .filter(([k]) => Object.hasOwn(dimensions, k))
      .map(([k, n]) => [k, count(n, 4)]),
  )
const stamp = (v, now) => (Number.isFinite(v) && v > 0 && v <= now + MINUTE ? v : 0)
export function cleanPrefs(v) {
  const p = isObject(v) ? v : {}
  return {
    lang: languages.some(([id]) => id === p.lang) ? p.lang : '',
    level: within(p.level, 4) ? p.level : 1,
    length: lengths.includes(p.length) ? p.length : 0,
    person: Object.hasOwn(personById, p.person) ? p.person : people[0].id,
    hide: p.hide === true,
  }
}
function cleanRound(v, now) {
  if (!isObject(v) || !isId(v.topic)) return null
  const coding = v.kind === 'coding'
  const problem = coding && Object.hasOwn(problemById, v.topic) ? problemById[v.topic] : null
  const lesson = !coding && Object.hasOwn(talkById, v.topic) ? talkById[v.topic] : null
  if (!problem && !lesson) return null
  if (!(coding ? codingStages : talkStages).includes(v.stage)) return null
  const running = v.running !== false
  const last = stamp(v.last, now)
  const questions = coding
    ? 0
    : within(v.answers?.length - SHORT, 20)
      ? Math.min(v.answers.length, lesson.prompts.length)
      : lesson.prompts.length
  const r = {
    kind: coding ? 'coding' : kindOf(lesson),
    topic: v.topic,
    stage: v.stage,
    at: stamp(v.at, now) || now,
    last: last || now,
    length: coding ? (lengths.includes(v.length) ? v.length : 35) : talkMinutes(lesson, questions),
    person: Object.hasOwn(personById, v.person) ? v.person : people[0].id,
    hide: v.hide === true,
    step: within(v.step, 12) ? v.step : -1,
    spent: count(v.spent, 1000 * MINUTE),
    idle: 0,
    running,
    stoppedAt: running ? 0 : stamp(v.stoppedAt, now) || now,
    why: v.why === 'away' ? 'away' : running ? '' : 'pause',
    pauses: list(v.pauses)
      .filter(isObject)
      .slice(-40)
      .map((p) => ({ ms: count(p.ms, 400 * 86400000), why: p.why === 'away' ? 'away' : 'pause' })),
    chat: list(v.chat)
      .filter((c) => isObject(c) && ['them', 'me'].includes(c.who) && typeof c.text === 'string')
      .slice(-120)
      .map((c) => ({ who: c.who, text: text(c.text, 600), at: count(c.at) })),
    seen: list(v.seen)
      .filter((s) => typeof s === 'string' && s.length < 20)
      .slice(-200),
    self: Object.fromEntries(
      selfChecks[coding ? 'coding' : kindOf(lesson)]
        .filter(([id]) => within(v.self?.[id], 3))
        .map(([id]) => [id, v.self[id]]),
    ),
    saved: v.saved === true,
  }
  r.idle = Math.min(count(v.idle), r.spent)
  if (coding) {
    const lang = languages.some(([id]) => id === v.lang) ? v.lang : 'js'
    const costs = (part, value) => (costOptions(problem, part).includes(value) ? value : '')
    return {
      ...r,
      level: problem.level,
      lang,
      code: typeof v.code === 'string' ? v.code.slice(0, 40000) : starter(problem, lang),
      drafts: Object.fromEntries(
        languages
          .filter(([id]) => typeof v.drafts?.[id] === 'string')
          .map(([id]) => [id, v.drafts[id].slice(0, 40000)]),
      ),
      asked: [...new Set(list(v.asked).filter((i) => within(i, problem.ask.length)))],
      plan: text(v.plan, 4000),
      cost: costs('time', v.cost),
      planned: v.planned === true,
      cases: text(v.cases, 2000),
      hints: count(v.hints, problem.hints.length),
      runs: list(v.runs)
        .filter(isObject)
        .slice(-60)
        .map((x) => ({ at: count(x.at), ok: x.ok === true, custom: x.custom === true })),
      submits: list(v.submits)
        .filter(isObject)
        .slice(-40)
        .map((x) => ({
          at: count(x.at),
          ok: x.ok === true,
          passed: count(x.passed, 999),
          total: count(x.total, 999),
          error: x.error === true,
          slow: x.slow === true,
          what: text(x.what, 80),
        })),
      time: costs('time', v.time),
      space: costs('space', v.space),
      follow: text(v.follow, 4000),
      followMark: within(v.followMark, 3) ? v.followMark : -1,
      opened: v.opened === true,
      back: text(v.back, 300),
    }
  }
  return {
    ...r,
    q: within(v.q, questions) ? v.q : 0,
    reached: within(v.reached, questions + 1) ? v.reached : 0,
    digging: v.digging === true,
    take: v.take === 1 ? 1 : 0,
    asked: [...new Set(list(v.asked).filter((i) => within(i, facts[lesson.id]?.length || 0)))],
    answers: lesson.prompts.slice(0, questions).map((p, i) => {
      const a = isObject(list(v.answers)[i]) ? v.answers[i] : {}
      return {
        notes: text(a.notes, 6000),
        more: text(a.more, 4000),
        ms: count(a.ms, 1000 * MINUTE),
        hits: [...new Set(list(a.hits).filter((n) => within(n, p.points.length)))].sort((x, y) => x - y),
        held: within(a.held, 3) ? a.held : -1,
        asks: count(a.asks, 99),
      }
    }),
  }
}
function cleanLoop(v, now) {
  if (!isObject(v) || !Object.hasOwn(loops, v.role) || !stamp(v.at, now)) return null
  const steps = list(v.steps)
    .filter(
      (s) =>
        isObject(s) &&
        (s.kind === 'coding'
          ? within(s.level - 1, 3)
          : typeof s.topic === 'string' && Object.hasOwn(talkById, s.topic)),
    )
    .slice(0, 8)
    .map((s) => ({
      kind: s.kind === 'coding' ? 'coding' : kindOf(talkById[s.topic]),
      level: s.kind === 'coding' ? s.level : 0,
      topic: isId(s.topic) ? s.topic : '',
      at: stamp(s.at, now),
      scores: cleanScores(s.scores),
      solved: s.solved === true,
    }))
  return steps.length ? { role: v.role, at: v.at, steps } : null
}
// Reads whatever was saved. Every part that doesn't make sense is dropped, and the rest stays.
export function readSession(v, now = Date.now()) {
  const s = isObject(v) ? v : {}
  const loop = cleanLoop(s.loop, now)
  let round = cleanRound(s.round, now)
  if (round && round.step >= 0 && !loop?.steps[round.step]) round = { ...round, step: -1 }
  // Something was saved but nothing of it can be opened.
  const damaged = (!!v && !isObject(v)) || (!!s.round && !round) || (!!s.loop && !loop)
  return { prefs: cleanPrefs(s.prefs), loop, round, damaged }
}
export const writeSession = ({ prefs, loop, round }) => ({ prefs, loop, round })

// What to offer first: an open round, then the loop, then what was practiced least.
export function recommend({ session, runs, role = '', now = Date.now() }) {
  if (session.round && session.round.stage !== 'score') return { type: 'open' }
  if (loopNext(session.loop) >= 0) return { type: 'loop' }
  const plan = Object.hasOwn(loops, role)
    ? loopSteps(role)
    : [
        { kind: 'coding', level: 1 },
        { kind: 'role', topic: 'story-round' },
      ]
  const level = (kind) => {
    const good = runs.filter((r) => r.kind === kind && readingOf(r.scores) === 'ready')
    return Math.min(3, 1 + Math.max(0, ...good.map((r) => problemById[r.topic]?.level || 0)))
  }
  const last = (s) => {
    const same = runs.filter((r) => (s.kind === 'coding' ? r.kind === 'coding' : r.topic === s.topic))
    return same.at(-1)?.at || 0
  }
  const best = plan.map((s, i) => ({ s, i, at: last(s) })).sort((a, b) => a.at - b.at || a.i - b.i)[0]
  if (!best) return { type: 'coding', level: 1 }
  return best.s.kind === 'coding'
    ? {
        type: 'coding',
        level: level('coding'),
        again: best.at > 0,
        days: best.at ? Math.floor((now - best.at) / 86400000) : 0,
      }
    : {
        type: 'talk',
        topic: best.s.topic,
        again: best.at > 0,
        days: best.at ? Math.floor((now - best.at) / 86400000) : 0,
      }
}
// Each language keeps its own code.
export function switchLang(r, lang) {
  if (lang === r.lang || !languages.some(([id]) => id === lang)) return r
  const drafts = { ...r.drafts, [r.lang]: r.code }
  return active({ ...r, lang, drafts, code: drafts[lang] ?? starter(problemById[r.topic], lang) })
}
