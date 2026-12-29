'use strict'
// Whole interview rounds in a browser. Each scenario gets its own empty profile.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { problemById, snake } = require('../course/bank/index.js')
const { lessonById } = require('../course/catalog.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7)
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const key = 'waypoint.v1.app:room'
const saved = (p, name = 'room') =>
  p.evaluate((k) => JSON.parse(localStorage.getItem('waypoint.v1.app:' + k)), name)
const button = (p, name) => p.getByRole('button', { name })
const pick = (p, legend, option) =>
  p.getByRole('group', { name: legend }).getByRole('radio', { name: option, exact: true }).check()
const write = (p, text) => p.locator('.roomStage .cm-content').fill(text)
const latest = (p) => p.locator('.roomLog .them').last()
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)

async function begin(p, { lang, level = 'Warm-up' } = {}) {
  await p.goto(base + '#room/coding')
  if (lang) await pick(p, 'Language', lang)
  await pick(p, 'Level', level)
  await button(p, 'Start the round').click()
  await p.getByRole('heading', { name: 'What would you ask?' }).waitFor()
  const { session } = await saved(p)
  return problemById[session.round.topic]
}
async function plan(p, problem, cost = problem.cost.time) {
  await button(p, 'I’m ready to plan').click()
  await p
    .getByLabel('Your approach')
    .fill('I go through the input once and remember what I have already seen.')
  await pick(p, 'Time you expect it to take', cost)
  await button(p, 'Start coding').click()
  await p.locator('.roomStage .cm-content').waitFor()
}
async function explain(p, problem) {
  await p.getByRole('heading', { name: 'What does a strong solution cost?' }).waitFor()
  await pick(p, 'Time', problem.cost.time)
  await pick(p, 'Extra memory', problem.cost.space)
  await button(p, 'Next question').click()
  await p.getByRole('heading', { name: problem.follow[0].replaceAll('`', '') }).waitFor()
  await button(p, 'I’ve answered. Compare').click()
  await pick(p, 'Did your answer make the same point?', 'Yes')
  await button(p, 'Finish the interview').click()
}
async function judge(p, option = 'Yes') {
  await p.getByRole('heading', { name: 'What only you can judge' }).waitFor()
  for (const group of await p.locator('.roomPlan .roomPick').all())
    await group.getByRole('radio', { name: option, exact: true }).check()
  await button(p, 'See my scorecard').click()
  await p.locator('.roomScore').waitFor()
}

const scenarios = {
  async 'a coding round with a right solution'(p) {
    await p.goto(base + '#room')
    await p.locator('.roomFirst').click()
    assert.match(p.url(), /#room\/coding\/1$/)
    const problem = await begin(p)
    // The idea behind the problem stays a secret.
    const { patterns } = require('../course/bank/index.js')
    const title = patterns.find((x) => x.id === problem.pattern).title
    assert.ok(!(await p.locator('main').innerText()).includes(title))
    for (const [question, , useful] of problem.ask)
      if (useful) await button(p, question.replaceAll('`', '')).click()
    await plan(p, problem)
    await p.getByLabel('Cases you want to check').fill('smallest input\nnothing to find')
    await write(p, problem.js)
    await button(p, 'Try your own input').click()
    await button(p, 'Run this input').click()
    await p.locator('.problemResult').waitFor()
    assert.match(await latest(p).innerText(), /run it before you submit/)
    await button(p, 'Submit').click()
    await explain(p, problem)
    await judge(p)
    assert.equal(await p.locator('h1').innerText(), 'Ready for this level')
    const card = await p.locator('.roomCards').innerText()
    const n = problem.ask.filter((q) => q[2]).length
    for (const text of [
      `You asked ${n} of ${n} useful questions`,
      'You named the cost before you coded',
      'You tried an input of your own',
      'Your first submit had no mistakes left',
      'It passed on the first submit',
    ])
      assert.ok(card.includes(text), text + '\n' + card)
    const { runs } = await saved(p)
    assert.equal(runs.length, 1)
    assert.deepEqual(runs[0].scores, { solving: 4, coding: 4, checking: 4, clear: 4 })
    assert.ok((await saved(p, 'problems')).solved[problem.id])
    // The scorecard is still there after a reload, and it isn't counted twice.
    await p.reload()
    await p.locator('.roomCards').waitFor()
    assert.equal((await saved(p)).runs.length, 1)
    await button(p, 'Close').click()
    await p.locator('.roomRuns').getByText(problem.title).waitFor()
    assert.equal((await saved(p)).session.round, null)
  },
  async 'a coding round with a failing solution'(p) {
    const problem = await begin(p)
    await button(p, 'I’m ready to plan').click()
    await button(p, 'Start coding').click()
    assert.match(await latest(p).innerText(), /idea in one or two sentences/)
    await button(p, 'Start coding').click()
    await write(p, `function ${problem.fn}() { return 'wrong' }`)
    await button(p, 'Submit').click()
    await p.getByText(/Which input would break this/).waitFor()
    await button(p, 'Ask for help').click()
    assert.equal(
      (await latest(p).innerText()).replace(/^Noor:\s*/, ''),
      problem.hints[0].replaceAll('`', ''),
    )
    await button(p, 'Stop coding, talk about it').click()
    await explain(p, problem)
    await judge(p, 'No')
    assert.equal(await p.locator('h1').innerText(), 'Not yet')
    const card = await p.locator('.roomCards').innerText()
    for (const text of [
      'You started to code without describing an approach',
      'You submitted without a run of your own',
      'Your first submit failed',
      'You didn’t get to a solution that passes',
      'You used 1 hint',
    ])
      assert.ok(card.includes(text), text + '\n' + card)
    assert.equal(await p.locator('.roomNext a').count(), 1)
    await p.locator('.roomNext a').click()
    await p.locator('main h1').waitFor()
    assert.match(p.url(), /#learn\//)
    assert.ok(!(await saved(p, 'problems'))?.solved?.[problem.id])
  },
  async 'python, a mistake and the fix'(p) {
    const problem = await begin(p, { lang: 'Python' })
    await plan(p, problem)
    await write(p, `def ${snake(problem.fn)}(*args):\n    return missing_name`)
    await button(p, 'Submit').click()
    await p.getByText(/It stopped with an error/).waitFor()
    await write(p, problem.py)
    await button(p, 'Submit').click()
    await explain(p, problem)
    await judge(p)
    const card = await p.locator('.roomCards').innerText()
    assert.match(card, /Your first submit stopped with an error/)
    assert.match(card, /You found the mistake and fixed it/)
    assert.match(card, /It took 2 submits/)
  },
  async 'a system design round'(p) {
    await p.goto(base + '#room')
    await p.getByRole('link', { name: /System design/ }).click()
    await p.getByRole('link', { name: /Design a photo feed/ }).click()
    await button(p, 'Start the round').click()
    const { prompts } = lessonById['design-round']
    for (const [i, q] of prompts.entries()) {
      await p.getByRole('heading', { name: q.ask }).waitFor()
      await p.getByLabel('Notes').fill('Main point ' + i)
      await button(p, 'I’ve answered').click()
      await p.getByText(/· follow-up/).waitFor()
      await p.getByLabel('Notes').fill('More ' + i)
      await button(p, i + 1 < prompts.length ? 'Next question' : 'Finish the interview').click()
    }
    for (const [i] of prompts.entries()) {
      await p.getByText('Scoring question ' + (i + 1)).waitFor()
      assert.match(
        await p.locator('.roomNotes').innerText(),
        new RegExp('Main point ' + i + '[\\s\\S]*More ' + i),
      )
      const boxes = p.locator('.roomPoints input')
      for (let n = 0; n < (i ? 4 : 1); n++) await boxes.nth(n).check()
      await p
        .locator('.roomPlan .roomPick')
        .getByRole('radio', { name: i ? 'Yes' : 'Partly', exact: true })
        .check()
      await button(p, i + 1 < prompts.length ? 'Next' : 'Last step').click()
    }
    await judge(p)
    const card = await p.locator('.roomCards').innerText()
    assert.match(card, /Your opening covered 1 of 4 points/)
    assert.match(card, /Your design covered 16 of 16 points/)
    assert.match(card, /You had a good answer to 4 of 5 follow-ups, and part of one to 1/)
    const [run] = (await saved(p)).runs
    assert.equal(run.kind, 'design')
    assert.deepEqual([run.scores.scope, run.scores.design], [1, 4])
    assert.equal(await p.locator('h1').innerText(), 'Almost there')
  },
  async 'a round survives a reload and a long absence'(p) {
    const problem = await begin(p)
    await p.getByLabel(/^Say something/).fill('Something nobody prepared for?')
    await button(p, 'Send').click()
    await plan(p, problem)
    await write(p, '// half an idea')
    await p.getByLabel('Cases you want to check').fill('one')
    // Reload at once, before the short wait for typing is over.
    await p.reload()
    await p.locator('.roomStage .cm-content').waitFor()
    assert.match(await p.locator('.roomStage .cm-content').innerText(), /half an idea/)
    assert.equal(await p.getByLabel('Cases you want to check').inputValue(), 'one')
    assert.ok((await p.locator('.roomLog').innerText()).includes('Something nobody prepared for?'))
    // Come back the next day.
    await p.goto(base + '#room')
    await p.evaluate((k) => {
      const all = JSON.parse(localStorage.getItem(k))
      all.session.round.last -= 86400000
      all.session.round.at -= 86400000
      localStorage.setItem(k, JSON.stringify(all))
    }, key)
    await p.reload()
    await p.getByText('Your open round').waitFor()
    await p.locator('.roomFirst').click()
    await p.getByText('You were away, so the clock stopped.').waitFor()
    await button(p, 'Continue').click()
    assert.match(await p.locator('.roomStage .cm-content').innerText(), /half an idea/)
    const { round } = (await saved(p)).session
    assert.ok(round.spent < 60000, 'time ' + round.spent)
    assert.equal(round.pauses[0].why, 'away')
  },
  async 'a damaged session'(p) {
    await p.goto(base + '#room')
    const at = Date.now()
    const round = { kind: 'coding', topic: 'first-repeat', stage: 'code', at, last: at, spent: 1000 }
    for (const session of [
      { round: { kind: 'coding', topic: 'gone', stage: 'code' } },
      { round: { ...round, stage: 'moon' }, loop: 5, prefs: [] },
      {
        round: {
          ...round,
          chat: [null, 5, { who: 'them', text: {} }],
          submits: 'x',
          self: 9,
          asked: [99, 'a'],
        },
      },
      {
        round: {
          kind: 'design',
          topic: 'design-round',
          stage: 'mark',
          q: 77,
          answers: [null, 3],
          at,
          last: at,
        },
      },
      { round: { ...round, stage: 'score', person: 'nobody', lang: 'cobol', at: 'x' } },
      { loop: { role: 'hr', at, steps: [null, { kind: 'role', topic: 'constructor' }] } },
      [1, 2],
      'text',
    ]) {
      await p.evaluate(
        ([k, v]) => localStorage.setItem(k, v),
        [key, JSON.stringify({ session, runs: 'none', at })],
      )
      for (const route of ['room', 'room/live', 'room/loop', 'room/coding', 'room/history']) {
        await p.goto(base + '#' + route)
        await p.reload()
        await p.locator('main h1').waitFor({ state: 'attached' })
      }
    }
    await p.evaluate((k) => localStorage.setItem(k, '{broken'), key)
    await p.reload()
    await begin(p)
  },
  async 'a loop with a break'(p) {
    await p.goto(base + '#room/loop')
    await p.getByLabel('Role').selectOption('hr')
    await button(p, 'Start this loop').click()
    await button(p, 'Start round 1').click()
    // One question isn't enough for a score, so the round can only go on or go away.
    await p.getByLabel('Notes').fill('Something')
    await button(p, 'End this round early').click()
    await p.getByText(/isn’t enough to score yet/).waitFor()
    assert.equal(await button(p, 'Score it now').count(), 0)
    await button(p, 'Throw it away').click()
    await button(p, 'Start round 1').click()
    for (const name of ['Next question', 'Next question', 'Finish the interview']) {
      await p.getByLabel('Notes').fill('Something')
      await button(p, 'I’ve answered').click()
      await button(p, name).click()
    }
    const marks = p.locator('.roomPlan .roomPick')
    for (const name of ['Next', 'Next', 'Last step']) {
      await marks.getByRole('radio', { name: 'Yes', exact: true }).check()
      await button(p, name).click()
    }
    await judge(p, 'Partly')
    await button(p, 'Back to your loop').click()
    await p.getByText(/Take ten minutes first/).waitFor()
    await p.reload()
    await button(p, 'Start round 2').waitFor()
    await p.goto(base + '#room')
    await p.getByText('Next in your loop').waitFor()
    await p.goto(base + '#room/loop')
    await button(p, 'End this loop').click()
    await button(p, 'Yes, end the loop').click()
    await button(p, 'Start this loop').waitFor()
  },
  async 'the clock, a pause and silence'(p) {
    await p.clock.install()
    await begin(p)
    await button(p, 'Hide the clock').click()
    assert.equal(await p.getByRole('timer').count(), 0)
    await button(p, 'Show the clock').click()
    await p.getByRole('timer').waitFor()
    await button(p, 'Pause the round').click()
    await p.getByRole('heading', { name: 'Paused' }).waitFor()
    await p.clock.runFor(400000)
    await button(p, 'Continue').click()
    assert.ok((await saved(p)).session.round.spent < 60000)
    await p.clock.runFor(170000)
    await p.getByText('What are you thinking about?').waitFor()
    await button(p, 'I’m stuck.').click()
    await p.getByText(/I can give you a nudge/).waitFor()
    assert.equal(await button(p, 'I’m stuck.').count(), 0)
    await p.clock.runFor(1100000)
    await p.getByText(/That’s our time/).waitFor()
    assert.match(await p.getByRole('timer').innerText(), /^\+/)
    // A round can be thrown away.
    await button(p, 'End this round early').click()
    await button(p, 'Throw it away').click()
    await p.getByRole('heading', { name: 'Interview room' }).waitFor()
    assert.equal((await saved(p)).session.round, null)
  },
  async 'a second tab takes over, and back'(p) {
    const problem = await begin(p)
    await plan(p, problem)
    await write(p, '// from the first tab')
    await p.waitForTimeout(700)
    const q = await p.context().newPage()
    q.setDefaultTimeout(9000)
    await q.goto(base + '#room')
    await q.getByText('Your open round').waitFor()
    // Looking at the first screen elsewhere doesn't interrupt anything.
    assert.equal(await p.getByRole('heading', { name: 'Open in another tab' }).count(), 0)
    await q.locator('.roomFirst').click()
    await q.locator('.roomStage .cm-content').waitFor()
    await p.getByRole('heading', { name: 'Open in another tab' }).waitFor()
    await write(q, '// from the second tab')
    await q.waitForTimeout(700)
    await button(p, 'Continue here instead').click()
    assert.match(await p.locator('.roomStage .cm-content').innerText(), /from the second tab/)
    await q.getByRole('heading', { name: 'Open in another tab' }).waitFor()
    // The other tab throws the round away.
    await button(q, 'Continue here instead').click()
    await button(q, 'End this round early').click()
    await button(q, 'Throw it away').click()
    await p.getByRole('heading', { name: 'Interview room' }).waitFor()
    assert.equal((await saved(p)).session.round, null)
    await q.close()
  },
  async 'a short round with a question to the interviewer'(p) {
    await p.goto(base + '#room/scale-links')
    await p.getByRole('radio', { name: /First 2 questions/ }).check()
    await button(p, 'Start the round').click()
    await p.getByText('Question 1 of 2').waitFor()
    await button(p, /Something unclear/).click()
    await p.locator('.roomSay input:focus').waitFor()
    await p.keyboard.type('How many links a day?')
    await p.keyboard.press('Enter')
    assert.match(await latest(p).innerText(), /million new links/)
    await button(p, 'I’ve answered').click()
    await button(p, 'Next question').click()
    await button(p, 'I’ve answered').click()
    await button(p, 'Finish the interview').click()
    await p.getByText('Scoring question 1 of 2').waitFor()
  },
  async 'every step fits every screen'(p) {
    const sizes = [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1280, 800],
    ]
    const fits = async (name) => {
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height })
        await p.waitForTimeout(60)
        const extra = await wide(p)
        assert.ok(extra <= 0, `${name} is ${extra} px too wide at ${width}`)
      }
    }
    for (const route of [
      'room',
      'room/coding',
      'room/design',
      'room/role',
      'room/loop',
      'room/history',
      'room/hr-round',
      'room/nope',
    ]) {
      await p.goto(base + '#' + route)
      await p.locator('main h1').waitFor()
      await fits(route)
    }
    const problem = await begin(p, { level: 'Hard' })
    await fits('ask')
    await button(p, 'I’m ready to plan').click()
    await fits('plan')
    await button(p, 'Start coding').click()
    await button(p, 'Start coding').click()
    await fits('code')
    await button(p, 'Submit').click()
    await p.locator('.problemResult').waitFor()
    await fits('result')
    await button(p, 'Stop coding, talk about it').click()
    await fits('explain')
    await explain(p, problem)
    await fits('self')
    await judge(p)
    await fits('score')
  },
}
async function main() {
  const browser = await engine.launch()
  let failed = 0
  try {
    for (const [name, scenario] of Object.entries(scenarios)) {
      if (only && !name.includes(only)) continue
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      // The same problem every time.
      await context.addInitScript(() => {
        if (top === self) Math.random = () => 0.01
      })
      const p = await context.newPage()
      p.setDefaultTimeout(9000)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      try {
        await scenario(p)
        assert.deepEqual(errors, [])
        console.log('PASS ' + name)
      } catch (e) {
        failed++
        console.error('FAIL ' + name + '\n' + e.message.slice(0, 900) + '\n' + errors.join('\n'))
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  if (failed) process.exitCode = 1
}
main()
