'use strict'
// The interview room without a browser: rules, scores, saved sessions and texts.
const assert = require('node:assert/strict')
const e = require('../course/room-engine.js')
const data = require('../course/room-data.js')
const { problems, problemById } = require('../course/bank/index.js')
const { lessonById, lessons } = require('../course/catalog.js')
const { roles } = require('../course/careers-data.js')
const { clean } = require('../course/extras.js')
const minute = 60000
const problem = problemById['first-repeat']
const start = (more = {}) =>
  e.startCoding({ problem, lang: 'js', length: 20, person: 'warm', now: 1e12, ...more })
// Moves the clock in steps of five seconds, like the page does.
const wait = (r, ms) => {
  for (let i = 0; i < ms; i += 5000) r = e.tick(r, r.last + 5000)
  return r
}
const said = (r) => r.chat.filter((c) => c.who === 'them').map((c) => c.text)
const pass = { ok: true, passed: 9, total: 9 }
const right = problem.cost.time
const parts = (card) => Object.fromEntries(card.parts.map((d) => [d.id, d]))
const texts = (card) => card.parts.flatMap((d) => d.items.map((i) => i.text)).join('\n')

const tests = {
  'texts are complete'() {
    for (const [event, voices] of Object.entries(data.lines))
      for (const { id } of data.people) {
        const all = [voices[id]].flat()
        assert.ok(all.length && all.every((t) => t.length > 3), event + ' ' + id)
      }
    const all = JSON.stringify(data)
    assert.ok(!/[—!]/.test(all.replace(/“[^”]*”/g, '')), 'dash or exclamation mark')
    for (const [id, list] of [...Object.entries(data.followUps), ...Object.entries(data.moreFollowUps)]) {
      assert.equal(lessonById[id]?.mode, 'round', id)
      assert.equal(list.length, lessonById[id].prompts.length, id)
    }
    for (const role of roles) assert.ok(data.loops[role.id], role.id + ' has no loop')
    for (const role of Object.keys(data.loops)) {
      const steps = e.loopSteps(role)
      assert.ok(steps.length >= 4, role)
      assert.equal(new Set(steps.map((s) => s.topic || Math.random())).size, steps.length)
    }
    for (const l of lessons.filter((l) => l.mode === 'round')) {
      assert.ok(e.talkById[l.id])
      l.prompts.forEach((_, i) => assert.ok(e.followUp(l, i).length > 10, l.id))
    }
  },
  'every problem has fair cost options'() {
    for (const p of problems)
      for (const part of ['time', 'space']) {
        const options = e.costOptions(p, part)
        assert.equal(options.length, 4, p.id)
        assert.equal(new Set(options).size, 4, p.id)
        assert.equal(options.filter((o) => e.sameCost(o, p.cost[part])).length, 1, p.id)
        assert.deepEqual(options, e.costOptions(p, part))
      }
  },
  'a typed question finds its answer'() {
    for (const p of problems)
      p.ask.forEach(([q], i) => assert.equal(e.matchQuestion(p, q), i, p.id + ': ' + q))
    const r = e.say(start(), 'Could the list be empty as well?')
    assert.deepEqual(r.asked, [1])
    assert.equal(said(r).at(-1), problem.ask[1][1])
    assert.deepEqual(e.say(start(), 'What is the weather?').asked, [])
    assert.match(said(e.say(start(), 'How much time do we have left?')).at(-1), /20 minutes/)
  },
  'the interviewer reacts to silence, once in a while'() {
    let r = wait(start(), 145000)
    assert.equal(r.seen.includes('silence'), false)
    r = wait(r, 10000)
    assert.match(said(r).at(-1), /thinking about/)
    const count = (x) => x.seen.filter((s) => s === 'silence').length
    assert.equal(count(wait(r, 200000)), 1)
    // Work resets the wait, and the fast interviewer asks sooner than the quiet one.
    let busy = start()
    for (let i = 0; i < 8; i++) busy = e.touch(wait(busy, 60000))
    assert.equal(count(busy), 0)
    assert.equal(count(wait(start({ person: 'fast' }), 95000)), 1)
    assert.equal(count(wait(start({ person: 'quiet' }), 95000)), 0)
    assert.ok(count(wait(start({ length: 45 }), 60 * minute)) <= 4)
  },
  'time runs low, then over, and each is said once'() {
    const r = wait(start(), 25 * minute)
    for (const name of ['low', 'over', 'half'])
      assert.equal(r.seen.filter((s) => s === name).length, 1, name)
    assert.ok(e.left(r) < 0)
    assert.equal(r.stage, 'clarify')
  },
  'a pause or a closed tab stops the clock'() {
    let r = wait(start(), minute)
    r = e.pause(r, r.last)
    const { spent } = r
    r = e.tick(r, r.last + 10 * minute)
    assert.equal(r.spent, spent)
    r = e.resume(r, r.stoppedAt + 10 * minute)
    assert.equal(r.pauses[0].ms, 10 * minute)
    // A quick reload keeps counting. A long gap doesn't.
    assert.equal(e.tick(r, r.last + 20000).spent, spent + 20000)
    const away = e.tick(r, r.last + 8 * 60 * minute)
    assert.equal(away.running, false)
    assert.equal(away.why, 'away')
    assert.equal(away.spent, spent)
    assert.match(e.scorecard(away).notes[0], /doesn’t change your scores/)
    // A clock that was set back does no harm.
    assert.equal(e.tick(r, r.last - 1e9).spent, spent)
  },
  'no plan leads to a question, not to a wall'() {
    let r = e.toPlan(start())
    assert.match(said(r).join(' '), /assum/)
    r = e.toCode(r)
    assert.equal(r.stage, 'plan')
    assert.match(said(r).at(-1), /idea in one or two sentences/)
    r = e.toCode(r)
    assert.equal(r.stage, 'code')
    assert.equal(r.planned, false)
  },
  'a strong round'() {
    let r = start()
    problem.ask.forEach(([, , yes], i) => yes && (r = e.ask(r, i)))
    r = e.toPlan(r)
    r = { ...r, plan: 'I walk through the list once and keep a set of badges I saw.', cost: right }
    r = e.toCode(r)
    assert.equal(r.stage, 'code')
    r = { ...r, cases: 'empty list\nno repeat' }
    r = e.ran(r, { ok: true, custom: true })
    r = e.submitted(r, pass)
    assert.equal(r.stage, 'explain')
    r = e.openFollow({ ...r, time: right, space: problem.cost.space })
    assert.equal(said(r).at(-1), problem.follow[0])
    r = e.toSelf({ ...r, followMark: 2 })
    assert.equal(e.selfOpen(r), 2)
    r = e.setSelf(e.setSelf(r, 'aloud', 2), 'read', 2)
    const card = e.scorecard(r)
    assert.deepEqual(card.scores, { solving: 4, coding: 4, checking: 4, clear: 4 })
    assert.equal(card.reading, 'ready')
    assert.match(texts(card), /You asked 3 of 3 useful questions/)
    assert.match(texts(card), /You named the cost before you coded/)
    assert.equal(e.nextStep(r, card).href, '#room/coding/2')
  },
  'a failing round says what happened'() {
    let r = e.toCode(e.toCode(e.toPlan(e.ask(start(), 3))))
    r = e.submitted(r, { ok: false, passed: 3, total: 9, input: [[]] })
    assert.match(said(r).join(' '), /Which input would break this/)
    assert.equal(r.stage, 'code')
    r = e.help(r)
    assert.equal(said(r).at(-1), problem.hints[0])
    r = e.toSelf(e.toExplain(r))
    const card = e.scorecard(r)
    assert.match(texts(card), /Your first submit failed on an empty list/)
    assert.match(texts(card), /You asked 0 of 3 useful questions/)
    assert.match(texts(card), /You used 1 hint/)
    assert.equal(card.reading, 'not')
    const next = e.nextStep(r, card)
    assert.ok(next.href.startsWith('#learn/') && lessonById[next.href.slice(7)])
    // Fixing it afterward counts.
    const fixed = e.submitted(e.help(r).stage === 'self' ? { ...r, stage: 'code' } : r, pass)
    assert.match(texts(e.scorecard(fixed)), /You found the mistake and fixed it/)
  },
  'an empty round gets no verdict'() {
    const card = e.scorecard(e.toSelf(start()))
    assert.equal(card.reading, 'short')
  },
  'the editor result is read correctly'() {
    const read = e.readResult
    assert.deepEqual(read({ results: [{ ok: true }], passed: 1, total: 1 }), {
      ok: true,
      passed: 1,
      total: 1,
      slow: false,
      error: false,
      input: null,
      custom: false,
    })
    assert.equal(read({ error: 'Unexpected token', results: [], passed: 0, total: 5 }).error, true)
    assert.deepEqual(
      read({ results: [{ ok: true }, { ok: false, args: [[]] }], passed: 1, total: 4 }).input,
      [[]],
    )
    const slow = read({
      results: [{ ok: false, late: true, big: true, error: 'x', args: [[1]] }],
      total: 2,
      passed: 1,
      slow: true,
    })
    assert.ok(slow.slow && !slow.error && slow.input === null)
    assert.equal(read({ results: [{ ok: true, own: true }], passed: 1, total: 1 }).custom, true)
    assert.equal(read(undefined).ok, false)
    assert.equal(e.describeInput([[]]), 'an empty list')
    assert.equal(e.describeInput(['']), 'an empty text')
    assert.equal(
      e.describeInput(
        [
          [
            ['constructor', 2],
            ['put', 1],
          ],
        ][0],
      ),
      '1 call in a row',
    )
  },
  'each language keeps its code'() {
    let r = e.switchLang({ ...start(), code: 'mine' }, 'py')
    assert.match(r.code, /def first_repeat/)
    r = e.switchLang(r, 'js')
    assert.equal(r.code, 'mine')
    assert.equal(e.switchLang(r, 'cobol'), r)
  },
  'spoken rounds score what was said'() {
    for (const lesson of e.talkRounds) {
      let r = e.startTalk({ lesson, person: 'fast', now: 1e12 })
      for (let i = 0; i < lesson.prompts.length; i++) {
        assert.equal(r.q, i)
        r = e.nextQuestion(e.dig(wait(r, 2 * minute)))
      }
      assert.equal(r.stage, 'mark')
      const all = {
        ...r,
        answers: r.answers.map((a, i) => ({
          ...a,
          held: 2,
          hits: lesson.prompts[i].points.map((_, n) => n),
        })),
      }
      const yes = data.selfChecks[r.kind].reduce((x, [id]) => e.setSelf(x, id, 2), all)
      const best = e.scorecard(yes)
      assert.equal(best.reading, 'ready', lesson.id + JSON.stringify(best.scores))
      assert.ok(
        Object.values(best.scores).every((n) => n === 4),
        lesson.id + JSON.stringify(best.scores),
      )
      const none = { ...r, answers: r.answers.map((a) => ({ ...a, held: 0 })) }
      const worst = e.scorecard(none)
      assert.equal(worst.reading, 'not')
      assert.match(texts(worst), /Missing in/)
      for (const [x, card] of [
        [yes, best],
        [none, worst],
      ]) {
        const { href } = e.nextStep(x, card, () => false)
        const [page, id] = href.slice(1).split('/')
        assert.ok(page === 'learn' ? lessonById[id] : e.talkById[id], href)
      }
    }
  },
  'senior points are a bonus'() {
    const senior = (t) => t.startsWith('Senior:')
    const lesson = e.talkRounds.find((l) => l.prompts.some((p) => p.points.some(senior)))
    if (!lesson) return
    const r = e.finishTalk({
      ...e.startTalk({ lesson, person: 'warm' }),
      q: lesson.prompts.length - 1,
    })
    const answers = r.answers.map((a, i) => ({
      ...a,
      hits: lesson.prompts[i].points.flatMap((t, n) => (senior(t) ? [] : [n])),
    }))
    const card = e.scorecard({ ...r, answers })
    assert.equal(card.scores.design, 4)
    assert.ok(!texts(card).includes('Missing in'))
  },
  'an answer that runs long is stopped once'() {
    const lesson = e.talkById['story-round']
    const r = wait(e.startTalk({ lesson, person: 'fast', now: 1e12 }), 6 * minute)
    assert.equal(r.seen.filter((s) => s === 'long0').length, 1)
    assert.ok(!r.seen.includes('silence'))
  },
  'problems vary'() {
    const pick = (o) => e.pickProblem({ random: () => 0, ...o })
    const first = pick({ level: 1 })
    assert.equal(first.level, 1)
    assert.notEqual(pick({ level: 1, solved: { [first.id]: {} } }).id, first.id)
    assert.notEqual(pick({ level: 1, runs: [{ topic: first.id }] }).id, first.id)
    const everything = Object.fromEntries(problems.map((p) => [p.id, {}]))
    assert.ok(pick({ level: 2, solved: everything }).id)
  },
  'a saved session survives'() {
    let r = e.toCode(e.toPlan(e.ask(start({ now: Date.now() }), 1)))
    r = { ...r, plan: 'A plan', code: 'let x = 1' }
    const loop = e.startLoop('backend')
    const session = { prefs: e.cleanPrefs({ lang: 'py', person: 'quiet', hide: true }), loop, round: r }
    const saved = clean('room', { session: JSON.parse(JSON.stringify(e.writeSession(session))) }).session
    const back = e.readSession(saved)
    assert.deepEqual(back.round, JSON.parse(JSON.stringify(r)))
    assert.deepEqual(back.loop, loop)
    assert.deepEqual(back.prefs, session.prefs)
    assert.equal(back.damaged, false)
    const talk = e.startTalk({ lesson: e.talkById['design-round'], person: 'warm' })
    assert.deepEqual(e.readSession({ round: talk }).round, talk)
  },
  'a damaged session never breaks the page'() {
    const good = e.toCode(e.toPlan(start({ now: Date.now() })))
    const talk = e.startTalk({ lesson: e.talkById['story-round'], person: 'warm' })
    const junk = [null, undefined, 7, -1, NaN, '', 'x', [], [null], {}, { a: 1 }, true, 1e99]
    for (const v of junk) {
      const s = e.readSession(v)
      assert.equal(s.round, null)
      assert.ok(s.prefs.person)
    }
    // Replace every field with every kind of junk, then use the round.
    for (const base of [good, talk])
      for (const key of Object.keys(base))
        for (const v of junk) {
          const { round } = e.readSession({ round: { ...base, [key]: v } })
          if (!round) continue
          const played = e.say(e.tick(round.running ? round : e.resume(round)), 'hello')
          const done = e.scorecard(e.toSelf(played))
          assert.ok(
            Object.values(done.scores).every((n) => n >= 0 && n <= 4),
            key + ' ' + v,
          )
          assert.ok(e.nextStep(played, done).href)
        }
    assert.ok(e.readSession({ round: { ...good, topic: 'gone' } }).damaged)
    assert.ok(e.readSession({ round: { ...good, topic: 'constructor' } }).damaged)
    assert.ok(e.readSession({ loop: { role: 'constructor', at: 5, steps: [] } }).damaged)
    for (const key of ['role', 'at', 'steps'])
      for (const v of junk) e.loopNext(e.readSession({ loop: { ...e.startLoop('hr'), [key]: v } }).loop)
  },
  'a loop goes from round to round'() {
    let loop = e.startLoop('frontend')
    const count = loop.steps.length
    for (let i = 0; i < count; i++) {
      assert.equal(e.loopNext(loop), i)
      const r = { ...start(), step: i }
      loop = e.finishStep(loop, r, { scores: { solving: 3, coding: 3, checking: i ? 3 : 1, clear: 3 } })
    }
    assert.equal(e.loopNext(loop), -1)
    const result = e.loopReading(loop)
    assert.equal(result.weakest, 0)
    assert.equal(result.each.length, count)
  },
  'the first screen offers one fitting round'() {
    const none = e.readSession(null)
    assert.equal(e.recommend({ session: none, runs: [] }).type, 'coding')
    assert.deepEqual(e.recommend({ session: none, runs: [], role: 'hr' }).topic, 'hr-round')
    const run = { at: 5, kind: 'role', topic: 'hr-round', scores: { content: 2 } }
    assert.notEqual(e.recommend({ session: none, runs: [run], role: 'hr' }).topic, 'hr-round')
    assert.equal(e.recommend({ session: { ...none, round: start() }, runs: [] }).type, 'open')
    assert.equal(e.recommend({ session: { ...none, loop: e.startLoop('hr') }, runs: [] }).type, 'loop')
    const strong = {
      at: 5,
      kind: 'coding',
      topic: 'first-repeat',
      scores: { solving: 4, coding: 4, checking: 3, clear: 3 },
    }
    assert.equal(
      e.recommend({ session: none, runs: [strong, { ...run, topic: 'story-round', at: 9 }] }).level,
      2,
    )
  },
  'the interviewer knows the case'() {
    for (const [id, list] of Object.entries(data.facts)) {
      assert.equal(lessonById[id]?.mode, 'round', id)
      for (const [known, answer] of list) {
        new RegExp(known)
        assert.ok(answer.length > 10, id)
      }
    }
    const asks = [
      ['scale-links', 'Roughly how many links do people create?', /million new links/],
      ['scale-links', 'can the target change later', /can change/],
      ['scale-tickets', 'How long is a seat held?', /Eight minutes/],
      ['scale-feed', 'Is a small delay okay for the feed?', /minute late/],
      ['scale-ledger', 'Do we need more than one currency?', /One currency/],
      ['hr-round', 'Has Sam been told about this?', /Sam should know/],
      ['case-round', 'What changed on Monday?', /new server/],
      ['llm-round', 'What was the worst mistake so far?', /promised a refund/],
      ['sql-round', 'Who got the email?', /at random/],
      ['design-round', 'Do we care about slow networks?', /slow connection/],
    ]
    for (const [id, line, answer] of asks) {
      const r = e.say(e.startTalk({ lesson: e.talkById[id], person: 'warm' }), line)
      assert.match(said(r).at(-1), answer, line)
      assert.equal(r.asked.length, 1)
      assert.equal(r.answers[0].asks, 1)
      assert.match(texts(e.scorecard(e.finishTalk(r))), /You asked 1 useful question/)
      assert.match(said(e.dig(r)).at(-1), /asked before you answered/)
    }
    // Thinking aloud in the chat isn't a question.
    const talk = e.startTalk({ lesson: e.talkById['scale-links'], person: 'warm' })
    assert.deepEqual(e.say(talk, 'I would put a cache in front to make it fast.').asked, [])
    assert.match(
      said(e.say(e.startTalk({ lesson: e.talkById['story-round'], person: 'warm' }), 'Any job?')).at(-1),
      /your own experience/,
    )
  },
  'follow-ups react and change'() {
    const lesson = e.talkById['design-round']
    const talk = (more) => e.startTalk({ lesson, person: 'warm', now: 1e12, ...more })
    const last = (r) => said(e.dig(r)).at(-1)
    assert.match(last(talk()), /^Thanks. That was quick/)
    assert.equal(last(wait(talk(), 3 * minute)), e.followUp(lesson, 0))
    assert.match(last(wait(talk(), 8 * minute)), /A shorter one now/)
    assert.notEqual(e.followUp(lesson, 0), e.followUp(lesson, 0, 1))
    assert.equal(e.takeFor([{ topic: 'design-round' }], 'design-round'), 1)
    assert.ok(last(talk({ take: 1 })).endsWith(e.followUp(lesson, 0, 1)))
    // The question after the code follows from what happened.
    const code = (...results) => results.reduce(e.submitted, e.toCode(e.toCode(e.toPlan(start()))))
    const miss = { ok: false, passed: 3, total: 9 }
    assert.match(code(pass).back, /passed the first time/)
    assert.match(code({ ...miss, input: [[]] }, pass).back, /failed on an empty list/)
    assert.match(code({ ...miss, slow: true }, pass).back, /too slow/)
    assert.match(code({ ...miss, error: true }, pass).back, /error first/)
    assert.match(e.toExplain(code(miss, { ...miss, passed: 6 })).back, /passed 6 of 9/)
    assert.match(e.toExplain(start()).back, /no code yet/)
    assert.equal(e.submitted(e.help(code()), pass).back.startsWith('You took a hint'), true)
  },
  'a short round is a whole round'() {
    const lesson = e.talkById['scale-links']
    let r = e.startTalk({ lesson, person: 'fast', questions: 2, now: Date.now() })
    assert.equal(r.length, 12)
    assert.equal(e.readSession({ round: r }).round.answers.length, 2)
    for (let i = 0; i < 2; i++) r = e.nextQuestion(e.dig(wait(r, 4 * minute)))
    assert.equal(r.stage, 'mark')
    r = { ...r, answers: r.answers.map((a) => ({ ...a, held: 2, hits: [0, 1, 2, 3] })) }
    r = data.selfChecks.design.reduce((x, [id]) => e.setSelf(x, id, 2), r)
    const card = e.scorecard(r)
    assert.equal(card.title, 'A strong round')
    assert.equal(e.nextStep(r, card).label, 'Do the whole round')
  },
  'the scorecard says who saw what'() {
    const lesson = e.talkById['scale-links']
    let r = e.finishTalk({ ...e.startTalk({ lesson, person: 'warm' }), q: 4 })
    r = { ...r, answers: r.answers.map((a) => ({ ...a, held: 2, hits: [0, 1, 2, 3] })) }
    r = data.selfChecks.design.reduce((x, [id]) => e.setSelf(x, id, 2), r)
    const card = e.scorecard(r)
    const late = e.scorecard({ ...r, spent: 60 * minute })
    assert.equal(late.reading, 'close')
    assert.match(late.text, /60 minutes for 35/)
    // Perfect marks after no time at all aren't a strong round.
    assert.equal(card.reading, 'close')
    assert.match(card.text, /less than a minute of 35/)
    assert.match(texts(card), /Did you say them all out loud/)
    for (const i of card.parts.flatMap((d) => d.items))
      assert.equal(i.from, /^“|covered|follow-ups|Missing in/.test(i.text) ? 'you' : 'app', i.text)
  },
  'time warnings fit the moment'() {
    const near = (r) => said(wait({ ...r, spent: r.length * minute * 0.74, idle: 0 }, minute)).at(-1)
    const code = e.toCode(e.toCode(e.toPlan(start())))
    assert.match(near(code), /simple version/)
    assert.match(near(e.submitted(code, { ok: false, passed: 1, total: 3 })), /smallest input that fails/)
    assert.match(near(e.submitted(code, pass)), /last questions/)
    const talk = e.startTalk({ lesson: e.talkById['story-round'], person: 'warm', now: 1e12 })
    assert.match(near(talk), /5 questions to go/)
    assert.match(near({ ...talk, q: 4 }), /finish this one calmly/)
  },
  'history shows a trend and survives the store'() {
    const r = e.submitted(e.toCode(e.toCode(e.toPlan(start()))), pass)
    const card = e.scorecard(r)
    const run = e.runOf(r, card, e.nextStep(r, card))
    assert.deepEqual(clean('room', { runs: [run] }).runs[0], run)
    assert.equal(e.topicTitle(run), problem.title)
    const make = (n, at) => ({
      at,
      kind: 'coding',
      topic: 'first-repeat',
      scores: { solving: n, checking: n },
    })
    assert.equal(e.trend([make(1, 1)], 'coding'), null)
    assert.match(e.trend([make(1, 1), make(3, 2)], 'coding').text, /better/)
    assert.match(e.trend([make(3, 1), make(1, 2)], 'coding').text, /weaker/)
    assert.equal(e.topicTitle({ kind: 'role', topic: 'gone' }), 'Spoken round')
  },
}
let failed = 0
for (const [name, test] of Object.entries(tests)) {
  try {
    test()
    console.log('PASS ' + name)
  } catch (error) {
    failed++
    console.error('FAIL ' + name + '\n' + error.stack.slice(0, 900))
  }
}
if (failed) process.exitCode = 1
