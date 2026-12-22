import { areas, eventById, events } from './company-events.js'

// Rules of Runway. One call to tick() is one week. Everything is plain data, so a game can be
// saved at any moment and tested without a screen.
export const products = [
  { id: 'habits', name: 'Habit app', text: 'Many users, small prices', market: 1.3, price: 5 },
  { id: 'shops', name: 'Tools for shops', text: 'Fewer customers who pay well', market: 0.75, price: 11 },
  { id: 'learning', name: 'Learning kit', text: 'Steady growth in every season', market: 1, price: 7.5 },
  { id: 'booking', name: 'Booking service', text: 'Quality matters most', market: 0.9, price: 9 },
]
export const roles = {
  engineer: { name: 'Engineer', salary: 1200, build: 1, fix: 0.9, sell: 0.1, support: 0.3 },
  designer: { name: 'Designer', salary: 1050, build: 0.7, fix: 0.6, sell: 0.4, support: 0.4 },
  marketer: { name: 'Marketer', salary: 950, build: 0.15, fix: 0.1, sell: 1.1, support: 0.4 },
  support: { name: 'Support', salary: 780, build: 0.1, fix: 0.3, sell: 0.4, support: 1.3 },
  operations: { name: 'Operations', salary: 1000, build: 0.3, fix: 0.8, sell: 0.4, support: 0.9 },
}
const names =
  'Ivy Omar Lena Sam Priya Ben Noor Kai Mia Theo Zoe Raj Ana Eli Uma Leo Tess Juan Hana Max Nia Finn Rosa Amir'.split(
    ' ',
  )
export const focusNames = {
  build: ['Build', 'Finish the next release'],
  fix: ['Repair', 'Better quality, less old mess'],
  sell: ['Sell', 'Bring in new customers'],
  support: ['Help', 'Answer customers'],
}
export const ideas = [
  { name: 'Faster start', size: 55, gain: 9, risk: 0.1 },
  { name: 'Sharing', size: 80, gain: 15, risk: 0.25 },
  { name: 'Phone version', size: 120, gain: 24, risk: 0.35 },
  { name: 'Reminders', size: 45, gain: 7, risk: 0.1 },
  { name: 'Reports', size: 70, gain: 12, risk: 0.15 },
  { name: 'Team accounts', size: 130, gain: 26, risk: 0.4 },
  { name: 'Templates', size: 50, gain: 8, risk: 0.1 },
  { name: 'Payments', size: 100, gain: 20, risk: 0.35 },
  { name: 'New design', size: 90, gain: 14, risk: 0.3 },
  { name: 'Import tool', size: 60, gain: 10, risk: 0.2 },
  { name: 'Offline mode', size: 110, gain: 20, risk: 0.35 },
  { name: 'Search', size: 65, gain: 11, risk: 0.15 },
]
export const goals = [
  { id: 'grow', name: 'Grow', text: '40% more customers', check: (g, q) => g.users >= q.users * 1.4 },
  { id: 'care', name: 'Customers love it', text: 'Quality of 65 or more', check: (g) => g.quality >= 65 },
  { id: 'team', name: 'Healthy team', text: 'Morale of 70 or more', check: (g) => g.morale >= 70 },
  {
    id: 'money',
    name: 'Stand on our own feet',
    text: 'Cover 80% of the costs',
    check: (g) => g.income >= g.costs * 0.8,
  },
  { id: 'ship', name: 'Ship', text: 'Finish 2 releases', check: (g, q) => g.releases >= q.releases + 2 },
]
export const priceNames = ['Low', 'Fair', 'High']
const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n))
// A small seeded generator, so a saved game continues in the same way.
function roll(g) {
  g.seed = (g.seed + 0x6d2b79f5) | 0
  let t = Math.imul(g.seed ^ (g.seed >>> 15), 1 | g.seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const choose = (g, list) => list[Math.floor(roll(g) * list.length)]
function person(g, role, skill) {
  const used = g.team.map((p) => p.name).concat(g.pool?.map((p) => p.name) || [])
  const free = names.filter((n) => !used.includes(n))
  const level = skill ?? 1 + Math.floor(roll(g) * 3)
  g.count++
  return {
    id: g.count,
    name: choose(g, free.length ? free : names),
    role,
    skill: level,
    salary: Math.round((roles[role].salary * (0.75 + level * 0.18)) / 50) * 50,
    weeks: 0,
  }
}
export function newGame({ name = 'My company', product = 'learning', seed = Date.now() } = {}) {
  const g = {
    v: 1,
    seed: seed | 0,
    name: String(name).trim().slice(0, 30) || 'My company',
    product,
    week: 1,
    cash: 75000,
    users: 40,
    morale: 72,
    energy: 90,
    quality: 52,
    debt: 8,
    rep: 50,
    price: 1,
    team: [],
    pool: [],
    count: 0,
    focus: { build: 5, fix: 1, sell: 2, support: 1 },
    release: null,
    offers: [],
    done: [],
    releases: 0,
    income: 0,
    costs: 0,
    seen: [],
    later: [],
    log: [],
    decisions: [],
    goal: null,
    goalsMet: 0,
    goalsSet: 0,
    history: [],
    waiting: null,
    loans: 0,
    nextEvent: 3,
    lastYear: null,
  }
  g.team.push({ ...person(g, 'engineer', 2), name: 'You', salary: 400 })
  g.team.push(person(g, 'designer', 2))
  refill(g)
  offer(g)
  g.waiting = { kind: 'goal' }
  note(g, `${g.name} opens its doors. Well, its kitchen.`)
  return g
}
const note = (g, text, kind = '') => {
  g.log = [{ week: g.week, text, kind }, ...g.log].slice(0, 40)
}
function refill(g) {
  const keys = Object.keys(roles)
  g.pool = []
  while (g.pool.length < 3)
    g.pool.push(person(g, g.pool.length ? choose(g, keys) : g.team.length % 3 ? 'marketer' : 'engineer'))
}
function offer(g) {
  const free = ideas.filter((i) => !g.done.includes(i.name))
  const from = free.length >= 3 ? free : ideas
  const list = [...from]
  g.offers = []
  while (g.offers.length < 3) g.offers.push(list.splice(Math.floor(roll(g) * list.length), 1)[0].name)
}
const productOf = (g) => products.find((p) => p.id === g.product) || products[2]
export const ideaByName = Object.fromEntries(ideas.map((i) => [i.name, i]))
// What the team gets done in a week, for each kind of work.
export function power(g) {
  const total = Object.values(g.focus).reduce((a, b) => a + b, 0) || 1
  const spirit = 0.55 + g.morale / 220 + g.energy / 400
  const out = {}
  for (const k of ['build', 'fix', 'sell', 'support']) {
    const skill = g.team.reduce(
      (sum, p) => sum + roles[p.role][k] * (0.7 + p.skill * 0.3) * (p.weeks < 3 ? 0.5 : 1),
      0,
    )
    // Many people on one thing get in each other's way.
    out[k] = Math.pow(skill, 0.92) * (g.focus[k] / total) * 7 * spirit
  }
  out.build *= 1 - g.debt / 170
  return out
}
export const weeklyCosts = (g) =>
  g.team.reduce((s, p) => s + p.salary, 0) + 250 + g.team.length * 90 + g.users * 0.35
export const weeklyIncome = (g) => {
  const { price } = productOf(g)
  return g.users * price * [0.72, 1, 1.35][g.price] * 0.72
}
export const runway = (g) => {
  const loss = weeklyCosts(g) - weeklyIncome(g)
  return loss <= 0 ? Infinity : Math.max(0, Math.floor(g.cash / loss))
}
export const supportLoad = (g) => Math.round((g.users / 150 / Math.max(0.15, power(g).support)) * 100)
export const stage = (g) => (g.team.length <= 3 ? 0 : g.team.length <= 6 ? 1 : 2)
export const yearOf = (g) => Math.ceil(g.week / 52)

const fill = (g, text, who) => text.replaceAll('{name}', who)
function apply(g, effects = {}) {
  for (const [k, n] of Object.entries(effects)) {
    if (k === 'cash') g.cash += n
    else if (k === 'users') g.users = Math.max(5, g.users * (1 + n / 100))
    else if (k === 'progress') {
      if (g.release)
        g.release.done = clamp(g.release.done + (n / 100) * g.release.size, 0, g.release.size * 0.97)
    } else if (k === 'skill') {
      const p = g.team.at(-1)
      if (p) p.skill = clamp(p.skill + n, 1, 3)
    } else if (k === 'price') g.price = clamp(n, 0, 2)
    else if (k in g) g[k] = clamp(g[k] + n)
  }
}
const copy = (g) => structuredClone(g)
export function decide(game, index) {
  const g = copy(game)
  if (g.waiting?.kind !== 'event') return game
  const event = eventById[g.waiting.id],
    option = event?.options[index]
  if (!option) return game
  const who = g.waiting.who
  apply(g, option.effects)
  if (option.later) g.later.push({ week: g.week + option.later.weeks, id: event.id, index, who })
  g.seen = [...g.seen, event.id]
  g.decisions = [
    ...g.decisions,
    { id: event.id, area: event.area, grade: option.grade, week: g.week },
  ].slice(-200)
  g.nextEvent = g.week + 2 + Math.floor(roll(g) * 2)
  note(g, `“${event.title}” ${fill(g, option.label, who)}`, ['bad', '', 'good'][option.grade])
  g.waiting = {
    kind: 'outcome',
    id: event.id,
    index,
    text: fill(g, option.outcome, who),
    effects: option.effects,
    later: !!option.later && option.grade < 2,
  }
  return g
}
export function carryOn(game) {
  const g = copy(game)
  if (['outcome', 'news', 'shipped', 'goalDone', 'loan'].includes(g.waiting?.kind)) {
    const again = g.waiting.then
    g.waiting = again ? { kind: again } : null
  }
  return g
}
export function setGoal(game, id) {
  const g = copy(game)
  if (g.waiting?.kind !== 'goal' || !goals.some((x) => x.id === id)) return game
  g.goal = {
    id,
    users: g.users,
    releases: g.releases,
    week: g.week,
    end: g.week + 13 - ((g.week - 1) % 13),
  }
  g.goalsSet++
  g.waiting = g.release ? null : { kind: 'plan' }
  return g
}
export function plan(game, name) {
  const g = copy(game)
  const idea = ideaByName[name]
  if (g.release || !idea || !g.offers.includes(name)) return game
  // The real size is a bit different from the plan. That's the lesson.
  g.release = {
    name,
    size: idea.size * (0.95 + roll(g) * idea.risk * 1.5),
    plan: idea.size,
    done: 0,
    start: g.week,
    tested: 0,
  }
  if (g.waiting?.kind === 'plan') g.waiting = null
  note(g, 'Work on “' + name + '” begins.')
  return g
}
export function ship(game, how) {
  const g = copy(game)
  if (g.waiting?.kind !== 'ready') return game
  const { release } = g,
    idea = ideaByName[release.name]
  if (how === 'test') {
    release.tested++
    g.quality = clamp(g.quality + 1)
    g.waiting = null
    release.hold = g.week + 1
    return g
  }
  const bugs = clamp(
    (g.debt / 100 + idea.risk + (60 - g.quality) / 150) * [1, 0.35, 0.15][Math.min(2, release.tested)],
    0,
    1,
  )
  const trouble = roll(g) < bugs
  const lift = idea.gain * (0.7 + g.rep / 160) * (trouble ? 0.35 : 1)
  g.users = g.users * (1 + lift / 100) + idea.gain * 2.2 * productOf(g).market * (trouble ? 0.4 : 1)
  g.quality = clamp(g.quality + (trouble ? -8 : 2.5))
  g.rep = clamp(g.rep + (trouble ? -5 : 3))
  g.debt = clamp(g.debt + idea.risk * 12 + (release.tested ? 1 : 4))
  g.morale = clamp(g.morale + (trouble ? -3 : 5))
  g.releases++
  g.done = [...g.done, release.name].slice(-9)
  const weeks = g.week - release.start + 1
  note(g, `“${release.name}” is live after ${weeks} weeks.`, trouble ? 'bad' : 'good')
  g.release = null
  offer(g)
  g.waiting = {
    kind: 'shipped',
    name: idea.name,
    trouble,
    weeks,
    tested: release.tested,
    over: Math.round((release.size / release.plan - 1) * 100) || 0,
    then: 'plan',
  }
  return g
}
export function hire(game, id) {
  const p = game.pool.find((c) => c.id === id)
  if (!p || game.team.length >= 10) return game
  const g = copy(game)
  g.pool = g.pool.filter((c) => c.id !== id)
  g.team.push({ ...p, weeks: 0 })
  g.cash -= 1500
  note(g, p.name + ' joins as ' + roles[p.role].name.toLowerCase() + '.', 'good')
  return g
}
export function letGo(game, id) {
  const p = game.team.find((c) => c.id === id)
  if (!p || p.name === 'You') return game
  const g = copy(game)
  g.team = g.team.filter((c) => c.id !== id)
  // Four weeks of pay, and the others notice.
  g.cash -= p.salary * 4
  g.morale = clamp(g.morale - 9)
  note(g, p.name + ' leaves with four weeks of pay.', 'bad')
  return g
}
export function setFocus(game, key, amount) {
  if (!(key in game.focus)) return game
  return { ...game, focus: { ...game.focus, [key]: clamp(Math.round(amount), 0, 6) } }
}
export const setPrice = (game, price) => ({ ...game, price: clamp(price, 0, 2) })

function pickEvent(g) {
  const fits = events.filter((e) => !e.when || e.when(g))
  const fresh = fits.filter((e) => !g.seen.includes(e.id))
  // After everything was seen, the oldest ones may come back.
  const list = fresh.length ? fresh : fits.filter((e) => !g.seen.slice(-20).includes(e.id))
  if (!list.length) return null
  // Prefer the area with the fewest decisions, so every year covers all five.
  const count = (area) => g.decisions.filter((d) => d.area === area).length
  const low = Math.min(...list.map((e) => count(e.area)))
  return choose(
    g,
    list.filter((e) => count(e.area) <= low + 1),
  )
}
export function tick(game) {
  if (game.waiting) return game
  const g = copy(game)
  const p = power(g),
    { market } = productOf(g)
  // Money
  g.costs = weeklyCosts(g)
  g.income = weeklyIncome(g)
  g.cash += g.income - g.costs
  // Work
  if (g.release) g.release.done = Math.min(g.release.size, g.release.done + p.build)
  g.quality = clamp(g.quality + p.fix * 0.26 - 0.35 - g.debt * 0.008)
  g.debt = clamp(g.debt + p.build * 0.045 - p.fix * 0.3)
  // Customers
  const load = supportLoad(g)
  if (load > 130) g.rep = clamp(g.rep - Math.min(2, (load - 130) / 120))
  else g.rep = clamp(g.rep + 0.15)
  g.rep = clamp(g.rep + (g.quality - g.rep) * 0.025)
  const joins =
    (p.sell * 4 + g.users * 0.032 * Math.max(0, 1 - g.users / 18000)) *
    (0.35 + g.rep / 90) *
    market *
    [1.2, 1, 0.8][g.price]
  const leaves =
    g.users *
    (0.012 + Math.max(0, 62 - g.quality) * 0.0007 + (load > 130 ? 0.006 : 0) + [0, 0.002, 0.008][g.price])
  g.users = Math.max(5, g.users + joins - leaves)
  // People
  const worry = g.cash < 15000 && g.income < g.costs ? 1 : 0
  g.energy = clamp(g.energy + (86 - g.energy) * 0.07 - (load > 150 ? 1.5 : 0))
  g.morale = clamp(g.morale + (66 - g.morale) * 0.035 + (g.energy < 50 ? -1.2 : 0) - worry - g.debt * 0.004)
  for (const t of g.team) t.weeks++
  g.history = [...g.history, [Math.round(g.cash), Math.round(g.users)]].slice(-104)
  g.week++
  if (g.week % 4 === 1) refill(g)

  // At most one thing asks for attention each week. The most urgent goes first.
  if (g.cash < 0) {
    g.loans++
    if (g.loans <= 2) {
      g.cash += g.loans === 1 ? 60000 : 40000
      g.rep = clamp(g.rep - 6)
      g.waiting = { kind: 'loan' }
      note(g, 'The money ran out. An investor steps in.', 'bad')
    } else g.waiting = { kind: 'year', broke: true }
    return g
  }
  const due = g.later.find((l) => l.week <= g.week)
  if (due) {
    const later = eventById[due.id]?.options[due.index]?.later
    g.later = g.later.filter((l) => l !== due)
    if (later) {
      apply(g, later.effects)
      g.waiting = { kind: 'news', id: due.id, text: fill(g, later.text, due.who), effects: later.effects }
      note(g, g.waiting.text, 'bad')
      return g
    }
  }
  const week = (g.week - 1) % 52
  if (g.goal && g.week >= g.goal.end) {
    const goal = goals.find((x) => x.id === g.goal.id)
    const met = goal.check(g, g.goal)
    if (met) {
      g.goalsMet++
      g.morale = clamp(g.morale + 6)
      g.rep = clamp(g.rep + 3)
    }
    note(g, `Goal “${goal.name}”: ${met ? 'reached' : 'missed'}.`, met ? 'good' : 'bad')
    g.goal = null
    g.waiting = { kind: 'goalDone', id: goal.id, met, then: week === 0 ? 'year' : 'goal' }
    return g
  }
  if (week === 0) {
    g.waiting = { kind: 'year' }
    return g
  }
  if (g.release && g.release.done >= g.release.size && !(g.release.hold > g.week)) {
    g.waiting = { kind: 'ready' }
    return g
  }
  if (g.week >= g.nextEvent) {
    const event = pickEvent(g)
    const others = g.team.filter((t) => t.name !== 'You')
    if (event)
      g.waiting = {
        kind: 'event',
        id: event.id,
        who: others.length ? choose(g, others).name : 'Sam',
        order: [0, 1, 2].sort(() => roll(g) - 0.5),
      }
  }
  return g
}
// Report card for the last year, from decisions and from how the company is doing.
export function reportCard(g) {
  const from = g.lastYear?.week ?? 0
  const recent = g.decisions.filter((d) => d.week >= from)
  const state = {
    people: g.morale,
    planning: g.goalsSet ? (g.goalsMet / g.goalsSet) * 60 + Math.min(40, g.releases * 8) : 40,
    operations: clamp(g.quality * 0.7 + (100 - g.debt) * 0.3 - Math.max(0, supportLoad(g) - 130) * 0.1),
    product: clamp(Math.log10(Math.max(10, g.users) / 10) * 42),
    money: clamp(
      35 + (g.income / Math.max(1, g.costs)) * 40 + (g.cash > 60000 ? 20 : g.cash / 4000) - g.loans * 15,
    ),
  }
  const scores = Object.keys(areas).map((area) => {
    const mine = recent.filter((d) => d.area === area)
    const calls = mine.length ? (mine.reduce((s, d) => s + d.grade, 0) / mine.length / 2) * 100 : null
    return {
      area,
      name: areas[area],
      score: Math.round(calls === null ? state[area] : calls * 0.6 + state[area] * 0.4),
      calls: mine.length,
    }
  })
  const total = Math.round(scores.reduce((s, a) => s + a.score, 0) / scores.length)
  const weak = recent.filter((d) => d.grade < 2).sort((a, b) => a.grade - b.grade)
  return {
    scores,
    total,
    grade: total >= 85 ? 'A' : total >= 72 ? 'B' : total >= 58 ? 'C' : 'D',
    good: recent.filter((d) => d.grade === 2).length,
    all: recent.length,
    lessons: [...new Set(weak.map((d) => eventById[d.id]?.lesson).filter(Boolean))].slice(0, 4),
    broke: !!g.waiting?.broke,
  }
}
export function nextYear(game) {
  const g = copy(game)
  if (g.waiting?.kind !== 'year' || g.waiting.broke) return game
  g.lastYear = { week: g.week }
  g.goalsMet = g.goalsSet = 0
  g.waiting = { kind: 'goal' }
  note(g, `Year ${yearOf(g)} begins.`)
  return g
}
// A saved game must have every field in the right shape. Otherwise start over instead of breaking.
export function readGame(v) {
  try {
    const num = (x) => Number.isFinite(x)
    const ok =
      v &&
      v.v === 1 &&
      [
        'seed',
        'week',
        'cash',
        'users',
        'morale',
        'energy',
        'quality',
        'debt',
        'rep',
        'price',
        'count',
        'releases',
        'income',
        'costs',
        'goalsMet',
        'goalsSet',
        'loans',
        'nextEvent',
      ].every((k) => num(v[k])) &&
      typeof v.name === 'string' &&
      ['pool', 'team'].every(
        (k) =>
          Array.isArray(v[k]) &&
          v[k].every(
            (p) =>
              roles[p.role] && num(p.skill) && num(p.salary) && num(p.weeks) && typeof p.name === 'string',
          ),
      ) &&
      v.team.length > 0 &&
      ['offers', 'done', 'seen', 'later', 'log', 'decisions', 'history'].every((k) =>
        Array.isArray(v[k]),
      ) &&
      v.offers.every((n) => ideaByName[n]) &&
      v.history.every((h) => Array.isArray(h) && h.every(num)) &&
      v.log.every((l) => typeof l.text === 'string') &&
      ['build', 'fix', 'sell', 'support'].every((k) => num(v.focus?.[k])) &&
      (!v.release ||
        (ideaByName[v.release.name] &&
          num(v.release.size) &&
          num(v.release.done) &&
          num(v.release.plan))) &&
      (!v.goal || goals.some((x) => x.id === v.goal.id)) &&
      (!v.waiting ||
        [
          'goal',
          'plan',
          'ready',
          'shipped',
          'event',
          'outcome',
          'news',
          'goalDone',
          'loan',
          'year',
        ].includes(v.waiting.kind)) &&
      (!['event', 'outcome', 'news'].includes(v.waiting?.kind) || eventById[v.waiting.id]) &&
      (v.waiting?.kind !== 'event' ||
        (Array.isArray(v.waiting.order) && v.waiting.order.every((i) => [0, 1, 2].includes(i)))) &&
      (v.waiting?.kind !== 'outcome' || !!eventById[v.waiting.id].options[v.waiting.index]) &&
      (v.waiting?.kind !== 'ready' || !!v.release)
    return ok ? structuredClone(v) : null
  } catch {
    return null
  }
}
