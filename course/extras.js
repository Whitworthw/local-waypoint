// Saved state for everything that is not a lesson: micro tests, plans, games and pens.
// Each kind cleans what it reads and knows how to merge two copies, so a damaged record
// or an old backup can never break a page. Pure code, so the tests run it in Node.
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')
const count = (v, max = 1e9) => (Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), max) : 0)
const at = (v) => (Number.isFinite(v) && v > 0 && v < Date.now() + 400 * 86400000 ? v : 0)
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback)

export const minutesChoices = [2, 10, 25]
const cleaners = {
  // Micro tests. cards: { questionId: { box, due, right, wrong, at } }
  quick(v) {
    const cards = {}
    for (const [id, c] of Object.entries(isObject(v.cards) ? v.cards : {}))
      if (/^[a-z0-9-]{1,60}$/.test(id) && isObject(c))
        cards[id] = {
          box: count(c.box, 5),
          due: at(c.due),
          right: count(c.right),
          wrong: count(c.wrong),
          at: at(c.at),
        }
    const runs = (Array.isArray(v.runs) ? v.runs : [])
      .filter((r) => isObject(r) && at(r.at))
      .slice(-60)
      .map((r) => ({
        at: r.at,
        kind: text(r.kind, 20),
        unit: text(r.unit, 40),
        right: count(r.right, 999),
        total: count(r.total, 999),
      }))
    return { cards, runs }
  },
  // Daily plan and comfort settings.
  comfort(v) {
    return {
      minutes: oneOf(v.minutes, minutesChoices, 10),
      steps: v.steps !== false,
      calm: v.calm === true,
      score: v.score !== false,
      cue: text(v.cue, 120),
      action: text(v.action, 120),
      sound: v.sound === true,
      at: at(v.at),
    }
  },
  // Arcade. levels: { levelId: stars }, spare parts to spend, upgrades owned.
  arcade(v) {
    const levels = {}
    for (const [id, n] of Object.entries(isObject(v.levels) ? v.levels : {}))
      if (/^[a-z0-9-]{1,40}$/.test(id)) levels[id] = count(n, 3)
    const upgrades = {}
    for (const [id, n] of Object.entries(isObject(v.upgrades) ? v.upgrades : {}))
      if (/^[a-z]{1,20}$/.test(id)) upgrades[id] = count(n, 3)
    return {
      levels,
      upgrades,
      parts: count(v.parts, 99999),
      best: count(v.best),
      relaxed: v.relaxed === true ? true : v.relaxed === false ? false : null,
      at: at(v.at),
    }
  },
  // Company game. The engine validates its own save, so keep it as plain data here.
  company(v) {
    return {
      game: isObject(v.game) ? v.game : null,
      best: count(v.best),
      finished: count(v.finished, 9999),
      seen: (Array.isArray(v.seen) ? v.seen : [])
        .filter((s) => typeof s === 'string' && s.length < 50)
        .slice(0, 400),
      at: at(v.at),
    }
  },
  playground(v) {
    const pens = (Array.isArray(v.pens) ? v.pens : [])
      .filter((p) => isObject(p) && /^[a-z0-9]{4,24}$/.test(p.id) && at(p.at))
      .slice(0, 60)
      .map((p) => ({
        id: p.id,
        name: text(p.name, 60) || 'Untitled',
        kind: oneOf(p.kind, ['web', 'react', 'ts'], 'web'),
        html: text(p.html, 200000),
        css: text(p.css, 200000),
        js: text(p.js, 200000),
        at: p.at,
        gone: p.gone === true,
      }))
    return { pens, open: text(v.open, 24), at: at(v.at) }
  },
}
export const extraNames = Object.keys(cleaners)
export const clean = (name, value) => cleaners[name](isObject(value) ? value : {})

const newer = (a, b) => (b.at > a.at ? b : a)
const mergers = {
  quick(a, b) {
    const cards = { ...a.cards }
    for (const [id, c] of Object.entries(b.cards))
      if (!cards[id] || c.at > cards[id].at) cards[id] = c
    const runs = [...new Map([...a.runs, ...b.runs].map((r) => [r.at, r])).values()]
      .sort((x, y) => x.at - y.at)
      .slice(-60)
    return { cards, runs }
  },
  comfort: newer,
  arcade(a, b) {
    const top = (x, y) => {
      const all = { ...x }
      for (const [k, n] of Object.entries(y)) all[k] = Math.max(all[k] || 0, n)
      return all
    }
    const last = newer(a, b)
    return {
      ...last,
      levels: top(a.levels, b.levels),
      upgrades: top(a.upgrades, b.upgrades),
      best: Math.max(a.best, b.best),
    }
  },
  company(a, b) {
    const last = newer(a, b)
    return {
      ...last,
      game: last.game || a.game || b.game,
      best: Math.max(a.best, b.best),
      finished: Math.max(a.finished, b.finished),
      seen: [...new Set([...a.seen, ...b.seen])],
    }
  },
  playground(a, b) {
    const pens = new Map(a.pens.map((p) => [p.id, p]))
    for (const p of b.pens) if (!pens.has(p.id) || p.at > pens.get(p.id).at) pens.set(p.id, p)
    return { ...newer(a, b), pens: [...pens.values()].sort((x, y) => y.at - x.at) }
  },
}
export const mergeExtra = (name, a, b) => mergers[name](clean(name, a), clean(name, b))

// Spaced review. A right answer moves a card up one box and pushes it further away.
// A miss brings it back in the same sitting and again tomorrow.
const gaps = [0, 1, 3, 7, 16, 35]
export function review(card, ok, now = Date.now()) {
  const c = card || { box: 0, right: 0, wrong: 0 }
  const box = ok ? Math.min(c.box + 1, 5) : 0
  const start = new Date(now)
  start.setHours(4, 0, 0, 0)
  const due = start.getTime() + (ok ? gaps[box] : 1) * 86400000
  return { box, due, right: c.right + (ok ? 1 : 0), wrong: c.wrong + (ok ? 0 : 1), at: now }
}
export const isDue = (card, now = Date.now()) => !!card && card.due <= now
