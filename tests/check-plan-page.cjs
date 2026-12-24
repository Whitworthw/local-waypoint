'use strict'
// The interview plan in a browser: from a job ad to a plan, progress, calendar file and paper.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { chromium, webkit } = require('playwright')
const { localDay, dayNumber, isoDay, startOf } = require('../course/plan-engine.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const saved = (p, name) => p.evaluate((k) => JSON.parse(localStorage.getItem('waypoint.v1.app:' + k)), name)
const from = (n) => isoDay(dayNumber(localDay()) + n)
const ad = `Senior Front-End Engineer
Osprey Rail, remote

What you'll do
- Build ticket screens with our design system

Requirements
- 5+ years of experience with React and TypeScript
- Experience with Go or Java
- You care about accessibility

Nice to have
- React Native
- SQL

How we interview
A live coding round, a take-home and a chat with the team.`
// Put a plan in storage and open the page.
async function open(p, plan = {}, more = {}) {
  await p.goto(base + '#plan')
  await p.evaluate(
    ([plan, more]) => {
      localStorage.setItem('waypoint.v1.app:plan', JSON.stringify(plan))
      for (const [k, v] of Object.entries(more)) localStorage.setItem('waypoint.v1.' + k, JSON.stringify(v))
    },
    [
      {
        role: 'frontend',
        minutes: 30,
        started: from(0),
        date: from(24),
        skills: [],
        ad: '',
        done: [],
        at: Date.now(),
        ...plan,
      },
      more,
    ],
  )
  await p.reload()
  await p.locator('main h1').waitFor()
}
const next = (p) => p.getByRole('region', { name: 'Next step' })

const scenarios = {
  async 'from a job ad to a plan'(p) {
    const requests = []
    await p.goto(base + '#plan')
    p.on('request', (r) => requests.push(r.url()))
    await p.getByRole('button', { name: 'Read the ad' }).click()
    await p.getByText('Paste an ad first').waitFor()
    await p.getByLabel('Job ad').fill('Fry the onions, then add the rice and wait for twenty minutes.')
    await p.getByRole('button', { name: 'Read the ad' }).click()
    await p.getByText('doesn’t look like a job ad').waitFor()
    await p.getByLabel('Job ad').fill(ad)
    await p.getByRole('button', { name: 'Read the ad' }).click()
    await p.getByRole('heading', { name: 'Three quick choices' }).waitFor()
    assert.equal(await p.getByLabel('Role', { exact: true }).inputValue(), 'frontend')
    const list = p.getByRole('region', { name: 'What the ad asks for' })
    await list.getByText('Senior, 5+ years').waitFor()
    for (const gap of ['Java', 'Go', 'React Native or Flutter'])
      await p.locator('.planGaps').getByText(gap, { exact: true }).waitFor()
    await list
      .locator('li')
      .filter({ has: p.locator('strong', { hasText: 'TypeScript' }) })
      .locator('summary')
      .click()
    await list
      .locator('p:visible', { hasText: '5+ years of experience with React and TypeScript' })
      .waitFor()
    await list.getByRole('button', { name: 'Remove SQL' }).click()
    await list.getByRole('button', { name: 'Put back SQL' }).waitFor()
    await list.getByLabel('Add a skill').selectOption('git')
    await list.getByRole('button', { name: 'Remove Git and code review' }).waitFor()
    // Every round says why it is there, and a wrong one goes away with one click.
    const rounds = p.getByRole('region', { name: 'Rounds to practice' })
    await rounds.getByText('From the ad: “live coding”').waitFor()
    await rounds.getByText('take-home task').waitFor()
    await rounds.getByRole('checkbox', { name: /^System design/ }).uncheck()
    await rounds.getByText('Not in your plan').waitFor()
    await p.getByLabel('Interview date').fill(from(-3))
    await p.getByRole('button', { name: 'Make my plan' }).click()
    // The browser or the page explains a date in the past. Either way nothing is saved.
    assert.equal(((await saved(p, 'plan')) || {}).role || '', '')
    await p.getByLabel('Interview date').fill(from(24))
    await p.getByRole('button', { name: '60 min' }).click()
    await p.getByLabel('Company (optional)').fill('Osprey Rail')
    await p.getByRole('button', { name: 'Make my plan' }).click()
    await p.getByRole('heading', { name: '24 days left' }).waitFor()
    const plan = await saved(p, 'plan')
    assert.ok(plan.skills.includes('git') && plan.skills.includes('react') && !plan.skills.includes('sql'))
    assert.deepEqual([plan.date, plan.minutes, plan.started], [from(24), 60, from(0)])
    assert.ok(plan.skills.includes('no-round-design'))
    assert.equal(await p.locator('.planReady').getByText('System design').count(), 0)
    await p.reload()
    await p.getByRole('heading', { name: '24 days left' }).waitFor()
    await p.getByRole('heading', { name: 'Not taught here' }).waitFor()
    assert.equal(await next(p).locator('.btn.primary').count(), 1)
    // Changing the plan keeps the choices, and removing it asks first.
    await p.getByRole('link', { name: 'Change', exact: true }).click()
    assert.equal(await p.getByLabel('Company (optional)').inputValue(), 'Osprey Rail')
    await p.getByRole('button', { name: 'Put back SQL' }).waitFor()
    await p.getByRole('button', { name: '15 min' }).click()
    await p.getByRole('button', { name: 'Save the plan' }).click()
    await p.getByRole('heading', { name: '24 days left' }).waitFor()
    assert.equal((await saved(p, 'plan')).minutes, 15)
    await p.getByRole('link', { name: 'Change', exact: true }).click()
    await p.getByRole('button', { name: 'Remove this plan' }).click()
    assert.equal((await saved(p, 'plan')).role, 'frontend')
    await p.getByRole('button', { name: /Press again/ }).click()
    await p.getByLabel('Job ad').waitFor()
    assert.equal((await saved(p, 'plan')).role, '')
    assert.deepEqual(
      requests.filter((u) => !u.startsWith(base) && !/^(blob|data):/.test(u)),
      [],
    )
  },
  async 'no ad and no date'(p) {
    await p.goto(base + '#plan')
    await p.getByRole('button', { name: 'Continue without an ad' }).click()
    await p.getByRole('button', { name: 'Make my plan' }).click()
    await p.getByText('Pick a role').waitFor()
    await p.getByLabel('Role', { exact: true }).selectOption('hr')
    await p.getByRole('button', { name: 'Make my plan' }).click()
    await p.getByText('no date yet').waitFor()
    assert.equal(await p.locator('.planWeek').count(), 3)
    assert.equal(await p.locator('.planReady li').count(), 2)
  },
  async 'real progress ticks the list'(p) {
    await open(p)
    const title = await next(p).locator('h2').innerText()
    const href = await next(p).locator('.btn.primary').getAttribute('href')
    assert.match(href, /^#learn\//)
    const total = await next(p).locator('.planItem').count()
    const at = Date.now()
    await open(p, {}, { [href.slice(7)]: { passed: at, visited: at, updated: at } })
    assert.equal(await next(p).locator('.planItem').count(), total)
    assert.equal(await next(p).locator('.planItem.done').count(), 1)
    assert.notEqual(await next(p).locator('h2').innerText(), title)
    await next(p)
      .getByText(`1 of ${total + 1} done today`)
      .waitFor()
  },
  async 'the day before, the day itself and after'(p) {
    await open(p, { date: from(1), started: from(-9) })
    await p.getByRole('heading', { name: 'Tomorrow', exact: true }).waitFor()
    await next(p).getByRole('button', { name: 'Mark as done' }).click()
    await next(p)
      .getByText(/1 of \d done today/)
      .waitFor()
    const box = next(p).getByRole('button', { name: 'Done: Get everything ready' })
    assert.equal(await box.getAttribute('aria-pressed'), 'true')
    await box.click()
    await next(p).getByRole('heading', { name: 'Get everything ready' }).waitFor()
    assert.deepEqual((await saved(p, 'plan')).done, [])
    await next(p).getByText('Welcome back').waitFor()
    await open(p, { date: from(0), started: from(-9) })
    await p.getByRole('heading', { name: 'It’s today' }).waitFor()
    await open(p, { date: from(-2), started: from(-9) })
    await p.getByRole('link', { name: 'Set a new date' }).click()
    await p.getByRole('heading', { name: 'Change your plan' }).waitFor()
  },
  async 'a tight plan can grow'(p) {
    await open(p, { minutes: 15, date: from(12) })
    const button = p.getByRole('button', { name: /Fit them in with/ })
    await button.click()
    await p.getByRole('heading', { name: 'The core fits' }).waitFor()
    assert.ok((await saved(p, 'plan')).minutes > 15)
  },
  async 'calendar file and paper'(p) {
    await open(p, { company: 'Lund, Hart & Co' })
    await p.locator('.planExport summary').click()
    await p.getByLabel('Start time (optional)').fill('18:30')
    await p.getByLabel('Days').selectOption('366')
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      p.getByRole('button', { name: 'Save calendar file' }).click(),
    ])
    assert.match(file.suggestedFilename(), /^interview-plan-[\d-]+\.ics$/)
    const text = readFileSync(await file.path(), 'utf8').replace(/\r\n /g, '')
    assert.equal(text.match(/BEGIN:VEVENT/g).length, 25)
    assert.ok(text.includes('SUMMARY:Interview: Lund\\, Hart & Co'))
    const [, y, m, d, h, min] = text.match(/^DTSTART:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)00Z/m)
    assert.equal(Date.UTC(+y, m - 1, +d, +h, +min), startOf(from(0)) + 18.5 * 3600000)
    await p.evaluate(() => dispatchEvent(new Event('beforeprint')))
    await p.emulateMedia({ media: 'print' })
    assert.equal(await p.locator('.planWeek:not([open])').count(), 0)
    assert.equal(await p.locator('header, .top').first().isVisible(), false)
    assert.equal(await p.locator('.planWeek .planDay').last().isVisible(), true)
    await p.emulateMedia({ media: 'screen' })
    await p.evaluate(() => dispatchEvent(new Event('afterprint')))
    assert.equal(await p.locator('.planWeek[open]').count(), 0)
  },
  async 'phones, targets and odd data'(p) {
    for (const width of [320, 390, 768, 1280]) {
      await p.setViewportSize({ width, height: 800 })
      for (const [route, plan] of [
        [
          '#plan',
          {
            ad,
            skills: ['react', 'typescript'],
            company: 'Averyveryverylongcompanynamewithoutspaces Incorporated',
          },
        ],
        ['#plan/edit', { ad, skills: ['react'] }],
        ['#plan', { role: 'nope' }],
        ['#plan', { date: '2027-02-31', role: 'data' }],
      ]) {
        await open(p, plan)
        await p.goto(base + route)
        await p.evaluate(() => document.querySelectorAll('main details').forEach((d) => (d.open = true)))
        const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(wide <= 0, `${route} is ${wide} px too wide at ${width}`)
        if (width > 390) continue
        const small = await p.evaluate(() =>
          [...document.querySelectorAll('main :is(button, select, input, a.btn, .planItem a)')]
            .map((e) => [e, (e.type === 'checkbox' ? e.closest('label') : e).getBoundingClientRect()])
            .filter(([, r]) => r.width && (r.height < 43.5 || r.width < 43.5))
            .map(([e, r]) => (e.textContent || e.id) + ' ' + r.width + 'x' + r.height),
        )
        assert.deepEqual(small, [], route + ' at ' + width)
      }
    }
  },
}
async function main() {
  const browser = await engine.launch()
  let failed = 0
  try {
    for (const [name, scenario] of Object.entries(scenarios)) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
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
