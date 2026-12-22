'use strict'
// Rules of the micro tests, both games and saved extras, without a browser.
const assert = require('node:assert/strict')
const { lessonById, units } = require('../course/catalog.js')
const quiz = require('../course/quiz.js')
const { levels, sectors } = require('../course/arcade-levels.js')
const arcade = require('../course/arcade-engine.js')
const company = require('../course/company-engine.js')
const { areas, eventById, events } = require('../course/company-events.js')
const careers = require('../course/careers-data.js')
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646

// Every module has a micro test, and the longest option is not a giveaway.
for (const u of units) assert.ok(quiz.byModule(u.id).length >= 5, u.id + ' needs five questions')
let longest = 0
for (const q of quiz.questions) {
  assert.ok(lessonById[q.lesson], q.id)
  assert.equal(new Set(q.options).size, q.options.length, q.id)
  if (q.options.slice(1).every((o) => o.length < q.options[0].length)) longest++
}
assert.ok(longest / quiz.questions.length < 0.5, `The right answer is the longest in ${longest} questions`)

// Comet Coder: each level can be won, also after losing every shield.
assert.equal(levels.length, sectors.length * 2)
for (const level of levels) {
  assert.ok(lessonById[level.lesson], level.id)
  for (const clumsy of [false, true]) {
    let run = arcade.begin(arcade.start(level, { random: seeded(level.index + 5) }))
    let turns = 0
    while (run.phase !== 'won' && turns++ < 300) {
      if (run.down) run = arcade.repair(run)
      else if (run.feedback) run = arcade.onward(run)
      else if (run.phase === 'blast') {
        const right = arcade.question(run).order.indexOf(0)
        const miss = clumsy && turns < 12
        run = arcade.shoot(run, miss ? (turns % 2 ? null : right === 0 ? 1 : 0) : right)
      } else if (run.phase === 'build') {
        if (run.built) run = arcade.toBoss(run)
        else {
          if (clumsy && run.slips < 2) {
            const wrong = run.tokens.find((t) => t.text !== level.build.tokens[run.placed.length])
            run = arcade.place(run, wrong.id)
          }
          const next = run.tokens.find(
            (t) => !run.placed.includes(t.id) && t.text === level.build.tokens[run.placed.length],
          )
          if (clumsy) assert.ok(arcade.hinted(run) !== undefined || run.slips < 2)
          run = arcade.place(run, next.id)
        }
      } else if (run.boss.step === 'line') run = arcade.strike(run, level.boss.bug)
      else run = arcade.strike(run, run.boss.fixes.indexOf(0))
    }
    assert.equal(run.phase, 'won', level.id)
    assert.equal(arcade.result(run).stars, clumsy ? 1 : 3, level.id)
  }
}

// Runway: every choice exists and leads somewhere, and a year always ends.
assert.deepEqual([...new Set(events.map((e) => e.area))].sort(), Object.keys(areas).sort())
for (const e of events) {
  assert.ok(lessonById[e.lesson], e.id)
  assert.equal(e.options.length, 3, e.id)
  assert.ok(e.options.some((o) => o.grade === 2) && e.options.some((o) => o.grade < 2), e.id)
}
const average = { good: 0, bad: 0 }
for (const style of ['good', 'bad'])
  for (let seed = 1; seed <= 12; seed++) {
    let g = company.newGame({ seed, product: company.products[seed % 4].id })
    for (let i = 0; g.waiting?.kind !== 'year'; i++) {
      assert.ok(i < 500, 'A year must end')
      const w = g.waiting
      const saved = company.readGame(JSON.parse(JSON.stringify(g)))
      assert.deepEqual(saved, g, 'A game can be saved at any step')
      const before = g
      if (!w) g = company.tick(g)
      else if (w.kind === 'goal') g = company.setGoal(g, company.goals[seed % 5].id)
      else if (w.kind === 'plan') g = company.plan(g, g.offers[0])
      else if (w.kind === 'ready')
        g = company.ship(g, style === 'good' && !g.release.tested ? 'test' : 'ship')
      else if (w.kind === 'event') {
        const grades = eventById[w.id].options.map((o) => o.grade)
        g = company.decide(g, grades.indexOf((style === 'good' ? Math.max : Math.min)(...grades)))
      } else g = company.carryOn(g)
      assert.notEqual(g, before)
      assert.ok(Number.isFinite(g.cash) && Number.isFinite(g.users) && g.users > 0)
      for (const k of ['morale', 'energy', 'quality', 'debt', 'rep']) assert.ok(g[k] >= 0 && g[k] <= 100, k)
    }
    average[style] += company.reportCard(g).total / 12
  }
assert.ok(average.good > average.bad + 25, 'Better decisions must score better')
for (const junk of [
  null,
  1,
  {},
  { v: 1 },
  { ...company.newGame({ seed: 1 }), team: [{}] },
  { ...company.newGame({ seed: 1 }), waiting: { kind: 'event', id: 'x' } },
])
  assert.equal(company.readGame(junk), null)

// Careers: links point at lessons and at sources that are on the list.
for (const r of careers.roles) {
  for (const [, id, unit] of r.skills) assert.equal(lessonById[id].unit, unit, id)
  for (const [, , id] of r.rounds) assert.ok(careers.sources[id], id)
}
assert.ok(Date.parse(careers.readOn) <= Date.now())
console.log(
  `PASS ${quiz.questions.length} questions, ${levels.length} arcade levels, ${events.length} company situations, ${careers.roles.length} roles`,
)
