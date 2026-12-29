// Saved state for everything that is not a lesson: micro tests, plans, games and pens.
// Each kind cleans what it reads and knows how to merge two copies, so a damaged record
// or an old backup can never break a page. Pure code, so the tests run it in Node.
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')
const count = (v, max = 1e9) => (Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), max) : 0)
const at = (v) => (Number.isFinite(v) && v > 0 && v < Date.now() + 400 * 86400000 ? v : 0)
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback)

const isId = (v) => typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v)
const names = (v, max) => [...new Set((Array.isArray(v) ? v : []).filter(isId))].slice(0, max)
export const languages = ['js', 'ts', 'py']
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
  // Coding problems. drafts are kept for each language: { 'id:js': code }.
  problems(v) {
    const solved = {}
    for (const [id, s] of Object.entries(isObject(v.solved) ? v.solved : {}))
      if (isId(id) && isObject(s) && at(s.at))
        solved[id] = {
          at: s.at,
          lang: oneOf(s.lang, languages, 'js'),
          hints: count(s.hints, 9),
          again: at(s.again),
        }
    const drafts = {}
    for (const [id, d] of Object.entries(isObject(v.drafts) ? v.drafts : {}).slice(0, 600))
      if (/^[a-z0-9-]{1,60}:(js|ts|py)$/.test(id) && isObject(d) && typeof d.code === 'string')
        drafts[id] = { code: text(d.code, 40000), at: at(d.at) }
    const tries = {}
    for (const [id, n] of Object.entries(isObject(v.tries) ? v.tries : {}))
      if (isId(id)) tries[id] = count(n, 9999)
    return { solved, drafts, tries, lang: oneOf(v.lang, languages, 'js'), at: at(v.at) }
  },
  // Interview room. The engine in room-engine.js checks its own open session.
  room(v) {
    const runs = (Array.isArray(v.runs) ? v.runs : [])
      .filter((r) => isObject(r) && at(r.at))
      .slice(-100)
      .map((r) => ({
        at: r.at,
        kind: text(r.kind, 20),
        topic: text(r.topic, 60),
        minutes: count(r.minutes, 999),
        scores: Object.fromEntries(
          Object.entries(isObject(r.scores) ? r.scores : {})
            .filter(([k]) => /^[a-z]{1,20}$/.test(k))
            .map(([k, n]) => [k, count(n, 4)]),
        ),
        note: text(r.note, 600),
      }))
    return { session: isObject(v.session) ? v.session : null, runs, at: at(v.at) }
  },
  // Rounds with an assistant. done: { scenarioId: { at, score } }.
  assist(v) {
    const done = {}
    for (const [id, d] of Object.entries(isObject(v.done) ? v.done : {}))
      if (isId(id) && isObject(d) && at(d.at)) done[id] = { at: d.at, score: count(d.score, 100) }
    return { done, session: isObject(v.session) ? v.session : null, at: at(v.at) }
  },
  // Interview date, role and the skills found in a job ad.
  plan(v) {
    return {
      date: /^\d{4}-\d{2}-\d{2}$/.test(v.date) ? v.date : '',
      role: isId(v.role) ? v.role : '',
      company: text(v.company, 80),
      minutes: oneOf(v.minutes, [15, 30, 60, 90], 30),
      ad: text(v.ad, 12000),
      skills: names(v.skills, 60),
      started: /^\d{4}-\d{2}-\d{2}$/.test(v.started) ? v.started : '',
      done: names(v.done, 600),
      at: at(v.at),
    }
  },
  // The résumé check. The text can hold a name and an address, so it never goes into a study report.
  resume(v) {
    return { text: text(v.text, 20000), ad: text(v.ad, 12000), at: at(v.at) }
  },
  // Personal stories for behavioral rounds. A deleted story keeps its id, so a merge can't revive it.
  stories(v) {
    const items = (Array.isArray(v.items) ? v.items : [])
      .filter((s) => isObject(s) && isId(s.id) && at(s.at))
      .slice(0, 80)
      .map((s) => ({
        id: s.id,
        title: text(s.title, 120),
        tags: names(s.tags, 20),
        situation: text(s.situation, 3000),
        task: text(s.task, 3000),
        action: text(s.action, 5000),
        result: text(s.result, 3000),
        lesson: text(s.lesson, 2000),
        at: s.at,
        gone: s.gone === true,
      }))
    const runs = (Array.isArray(v.runs) ? v.runs : [])
      .filter((r) => isObject(r) && at(r.at))
      .slice(-100)
      .map((r) => ({
        at: r.at,
        question: text(r.question, 60),
        story: text(r.story, 60),
        seconds: count(r.seconds, 9999),
        marks: names(r.marks, 20),
      }))
    return { items, runs, at: at(v.at) }
  },
}
export const extraNames = Object.keys(cleaners)
export const clean = (name, value) => cleaners[name](isObject(value) ? value : {})

const newer = (a, b) => (b.at > a.at ? b : a)
const joinRuns = (a, b) =>
  [...new Map([...a, ...b].map((r) => [r.at, r])).values()].sort((x, y) => x.at - y.at).slice(-100)
const mergers = {
  quick(a, b) {
    const cards = { ...a.cards }
    for (const [id, c] of Object.entries(b.cards)) if (!cards[id] || c.at > cards[id].at) cards[id] = c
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
  problems(a, b) {
    const last = newer(a, b)
    const newest = (x, y) => {
      const all = { ...x }
      for (const [id, v] of Object.entries(y)) if (!all[id] || v.at > all[id].at) all[id] = v
      return all
    }
    const tries = { ...a.tries }
    for (const [id, n] of Object.entries(b.tries)) tries[id] = Math.max(tries[id] || 0, n)
    return { ...last, solved: newest(a.solved, b.solved), drafts: newest(a.drafts, b.drafts), tries }
  },
  room: (a, b) => ({ ...newer(a, b), runs: joinRuns(a.runs, b.runs) }),
  assist(a, b) {
    const done = { ...a.done }
    for (const [id, d] of Object.entries(b.done)) if (!done[id] || d.score > done[id].score) done[id] = d
    return { ...newer(a, b), done }
  },
  plan: newer,
  resume: newer,
  stories(a, b) {
    const items = new Map(a.items.map((s) => [s.id, s]))
    for (const s of b.items) if (!items.has(s.id) || s.at > items.get(s.id).at) items.set(s.id, s)
    return { ...newer(a, b), items: [...items.values()], runs: joinRuns(a.runs, b.runs) }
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
