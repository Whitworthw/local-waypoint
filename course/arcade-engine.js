import { shuffle } from './quiz.js'

// Rules of Comet Coder, without any drawing. The same rules run the flying game and the calm version.
export const shop = [
  { id: 'shield', name: 'Extra shield', text: 'Start each level with one more', costs: [40, 90] },
  { id: 'slow', name: 'Slow field', text: 'Comets fall 25% slower', costs: [30, 70] },
  { id: 'scan', name: 'Scanner', text: 'Removes a wrong comet, twice a level', costs: [50, 110] },
]
const card = (q, random) => ({
  ...q,
  order: shuffle(
    q.options.map((_, i) => i),
    random,
  ),
})
export function start(level, { upgrades = {}, random = Math.random } = {}) {
  return {
    level,
    random,
    phase: 'teach',
    queue: shuffle(level.blast, random).map((q) => card(q, random)),
    solved: 0,
    shields: 3 + (upgrades.shield || 0),
    full: 3 + (upgrades.shield || 0),
    scans: (upgrades.scan || 0) * 2,
    fallTime: (13 - level.index * 0.16) * 1.25 ** (upgrades.slow || 0),
    misses: 0,
    rescued: 0,
    combo: 0,
    topCombo: 0,
    points: 0,
    missed: [],
    feedback: null,
    tokens: shuffle(
      [...level.build.tokens, ...level.build.decoys].map((text, id) => ({ id, text })),
      random,
    ),
    placed: [],
    slips: 0,
    boss: {
      step: 'line',
      fixes: shuffle(
        level.boss.fixes.map((_, i) => i),
        random,
      ),
      tried: [],
    },
  }
}
export const question = (run) => run.queue[0]
const lose = (run) => {
  const shields = Math.max(0, run.shields - 1)
  return { ...run, shields, misses: run.misses + 1, combo: 0, down: shields === 0 }
}
const gain = (run, base) => {
  const combo = run.combo + 1
  return {
    ...run,
    combo,
    topCombo: Math.max(run.topCombo, combo),
    points: run.points + base + Math.min(combo - 1, 5) * 5,
  }
}
export function begin(run) {
  return { ...run, phase: 'blast' }
}
// choice is the position on screen. null means that the right comet got away.
export function shoot(run, choice) {
  if (run.phase !== 'blast' || run.feedback || run.down) return run
  const q = question(run)
  const ok = choice !== null && q.order[choice] === 0
  const next = ok ? gain(run, 20) : lose(run)
  const missed =
    ok || run.missed.includes(q.ask + (q.code || '')) ? run.missed : [...run.missed, q.ask + (q.code || '')]
  return {
    ...next,
    missed,
    feedback: { ok, choice, right: q.order.indexOf(0), why: q.why, away: choice === null },
  }
}
// Continue after feedback. A miss comes back two questions later.
export function onward(run) {
  if (!run.feedback || run.down) return run
  const { ok } = run.feedback
  const [q, ...queue] = run.queue
  if (!ok) queue.splice(Math.min(2, queue.length), 0, card(q, run.random))
  const solved = run.solved + (ok ? 1 : 0)
  return { ...run, queue, solved, feedback: null, phase: queue.length ? 'blast' : 'build' }
}
// Out of shields is never the end. Repair and go on from the same place, for one star.
export const repair = (run) => onward({ ...run, down: false, rescued: run.rescued + 1, shields: 2 })
export function scan(run) {
  const q = question(run)
  if (run.phase !== 'blast' || !run.scans || run.feedback || q.order.length < 3) return run
  const gone = q.order.find((n) => n !== 0)
  return {
    ...run,
    scans: run.scans - 1,
    queue: [{ ...q, order: q.order.filter((n) => n !== gone) }, ...run.queue.slice(1)],
  }
}
export function place(run, id) {
  if (run.phase !== 'build' || run.placed.includes(id)) return run
  const token = run.tokens.find((t) => t.id === id)
  const wanted = run.level.build.tokens[run.placed.length]
  if (!token || token.text !== wanted)
    return { ...run, slips: run.slips + 1, combo: 0, misses: run.misses + (run.slips ? 0 : 1) }
  const placed = [...run.placed, id]
  const next = { ...gain(run, 10), placed }
  return placed.length === run.level.build.tokens.length ? { ...next, built: true } : next
}
export const toBoss = (run) => (run.built ? { ...run, phase: 'boss' } : run)
// After two slips, show the next piece.
export const hinted = (run) =>
  run.slips >= 2 && !run.built
    ? run.tokens.find(
        (t) => !run.placed.includes(t.id) && t.text === run.level.build.tokens[run.placed.length],
      )?.id
    : undefined
export function strike(run, pick) {
  if (run.phase !== 'boss' || run.feedback || run.down) return run
  const { boss } = run
  if (boss.step === 'line') {
    if (pick === run.level.boss.bug)
      return { ...gain(run, 30), boss: { step: 'fix', fixes: boss.fixes, tried: [] } }
    if (boss.tried.includes(pick)) return run
    return { ...lose(run), boss: { ...boss, tried: [...boss.tried, pick] } }
  }
  if (boss.fixes[pick] === 0) return { ...gain(run, 50), phase: 'won' }
  if (boss.tried.includes(pick)) return run
  return { ...lose(run), boss: { ...boss, tried: [...boss.tried, pick] } }
}
export function result(run, before = 0) {
  const stars = run.rescued ? 1 : run.misses === 0 ? 3 : run.misses <= 3 ? 2 : 1
  // The first clear pays most. Playing again still gives a little.
  const parts = 6 + stars * 4 + Math.max(0, stars - before) * 6
  return { stars, parts, points: run.points, topCombo: run.topCombo }
}
// The first level of each sector is always open, so a hard topic never blocks the rest.
export const isOpen = (level, cleared, levels) =>
  level.id.endsWith('-1') || !!cleared[level.id] || !!cleared[levels[level.index - 1].id]
