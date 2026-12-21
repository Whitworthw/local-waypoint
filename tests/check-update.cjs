'use strict'
// Update in a real browser: open this version where 3.0.0 saved work, go back, and move one backup.
// Each scenario gets its own empty browser profile.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium, webkit } = require('playwright')
const { lessons, lessonById } = require('../course/catalog.js')
const { version } = require('../package.json')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const at = Date.now() - 3 * 86400000
const firstModule = lessons.filter((l) => l.unit === 'js')
// What 3.0.0 leaves in a browser. It saved no version and no list of earned milestones.
const old = {
  ...Object.fromEntries(
    firstModule.map((l) => [
      'waypoint.v1.' + l.id,
      {
        visited: at,
        updated: at,
        passed: at,
        draft: l.solution,
        events: [{ type: 'check', ok: true, at, draft: l.solution, feedback: 'Works' }],
      },
    ]),
  ),
  'waypoint.v1.team-story': {
    visited: at,
    updated: at,
    choice: 1,
    notes: 'Ask who the user is',
    saved: true,
  },
  'waypoint.v1.general': {
    updated: at,
    events: [{ type: 'chat', at, question: 'What is a token?', answer: 'A named value.' }],
  },
  'waypoint.v1.path': 'management',
  'waypoint.v1.credit': { wins: ['d-map-0', 'd-map-1', 'r0'], days: ['2026-1-5', '2026-1-6'] },
}
const settle = async (p, hash) => {
  await p.goto('about:blank')
  await p.goto(base + hash)
  await p.locator('main h1').first().waitFor()
}
async function seed(p, data) {
  // The image is a page of the same origin that runs none of the app.
  await p.goto(base + 'mark.svg')
  await p.evaluate((data) => {
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, JSON.stringify(v))
  }, data)
}
const stored = (p) => p.evaluate(() => ({ ...localStorage }))
const updates = async (p) => {
  await p.getByRole('button', { name: 'Settings', exact: true }).click()
  await p.getByRole('button', { name: /^Updates and what/ }).click()
  await p.getByRole('heading', { name: 'Updates', exact: true }).waitFor()
}
const backup = async (p) => {
  const [file] = await Promise.all([
    p.waitForEvent('download'),
    p.getByRole('button', { name: 'Save backup' }).click(),
  ])
  return file.path()
}

const scenarios = {
  async 'update keeps work and can go back'(p) {
    await seed(p, old)
    await settle(p, '#path')
    const notice = p.locator('.notice')
    await notice.getByText('Updated to v' + version).waitFor()
    // 8 lessons, one module and three practice answers.
    assert.match(await notice.innerText(), /8 lessons passed and 290 XP/)
    assert.match(await p.locator('.hero h1').innerText(), /Engineering Management/)
    await notice.getByRole('button', { name: 'See what’s new' }).click()
    await p.getByText('Saved by v3.0.0').waitFor()
    await p.keyboard.press('Escape')
    await notice.getByRole('button', { name: 'Dismiss' }).click()
    await settle(p, '#path')
    assert.equal(await notice.count(), 0)
    await settle(p, '#learn/team-story')
    await p.getByRole('button', { name: 'My notes' }).click()
    assert.equal(await p.getByLabel('Lesson notes').inputValue(), 'Ask who the user is')
    await settle(p, '#learn/js-quantity')
    await p.locator('.cm-line').first().waitFor()
    const lines = await p.locator('.cm-line').allTextContents()
    assert.equal(lines.join('\n').trim(), lessonById['js-quantity'].solution.trim())

    // New work, then back to the copy from before the update.
    await p.evaluate(() => localStorage.setItem('js-practice-theme', 'light'))
    await settle(p, '#learn/story-shape')
    await p.locator('.choices input, .choices button').nth(lessonById['story-shape'].correct).click()
    await p.locator('.actionRow .primary').click()
    await p.locator('.success').waitFor()
    assert.ok((await stored(p))['waypoint.v1.story-shape'])
    p.once('dialog', (d) => d.accept())
    await updates(p)
    await p.getByRole('button', { name: 'Restore this copy' }).click()
    await p.waitForFunction(() => !localStorage.getItem('waypoint.v1.story-shape'))
    await p.locator('main h1').first().waitFor()
    const now = await stored(p)
    for (const [k, v] of Object.entries(old))
      if (!/general|js-quantity|team-story/.test(k)) assert.deepEqual(JSON.parse(now[k]), v, k)
    assert.equal(now['js-practice-theme'], 'light')
  },
  async 'one backup moves everything'(p) {
    await seed(p, old)
    await p.goto(base + 'practice.html#interview')
    await p.locator('#interview textarea').first().fill('return ["kept"]')
    await settle(p, '#progress')
    const file = await backup(p)
    const data = JSON.parse(fs.readFileSync(file))
    assert.equal(data.appVersion, version)
    const other = await (await p.context().browser().newContext()).newPage()
    other.setDefaultTimeout(8000)
    other.on('dialog', (d) => d.accept())
    await settle(other, '#progress')
    await other.locator('input[type=file]').setInputFiles(file)
    await other.getByText('Practice lab work was loaded too.').waitFor()
    await other.getByText('290 XP earned').waitFor()
    await other.goto(base + 'practice.html#interview')
    assert.equal(await other.locator('#interview textarea').first().inputValue(), 'return ["kept"]')
    // The lab points a full backup to the right place.
    await other.goto(base + 'practice.html#report')
    await other.locator('#transfer summary').click()
    await other.locator('#transfer input[type=file]').setInputFiles(file)
    await other.getByText('Load it from Progress → Load backup.').waitFor()
    await other.context().close()
  },
  async 'an older copy leaves newer work alone'(p) {
    await seed(p, {
      ...old,
      'waypoint.version': { version: '99.1.0', at },
      'waypoint.v1.lesson-from-later': { passed: at, updated: at, draft: 'later' },
    })
    await settle(p, '#path')
    await p.locator('.notice').getByText('last saved by v99.1.0').waitFor()
    await settle(p, '#progress')
    const data = JSON.parse(fs.readFileSync(await backup(p)))
    assert.equal(data.added['lesson-from-later'].draft, 'later')
    const now = await stored(p)
    assert.equal(JSON.parse(now['waypoint.version']).version, '99.1.0')
    assert.equal(now['waypoint.snapshot'], undefined)
  },
  async 'a new learner sees no update message'(p) {
    await settle(p, '#path')
    assert.equal(await p.locator('.notice').count(), 0)
    await updates(p)
    assert.equal(await p.getByText('Progress from before the update').count(), 0)
    const link = p.getByRole('link', { name: /latest version/ })
    assert.equal(
      await link.getAttribute('href'),
      'https://github.com/Whitworthw/local-waypoint/releases/latest',
    )
  },
}

async function test() {
  const browser = await engine.launch()
  try {
    const results = await Promise.allSettled(
      Object.entries(scenarios).map(async ([name, run]) => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 860 } })
        const p = await context.newPage()
        p.setDefaultTimeout(8000)
        const errors = [],
          outside = []
        p.on('pageerror', (e) => errors.push(e.message))
        context.on('request', (r) => {
          if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith(base)) outside.push(r.url())
        })
        try {
          await run(p)
          assert.deepEqual(errors, [])
          assert.deepEqual(outside, [], 'nothing leaves this computer')
        } catch (e) {
          e.message = name + ': ' + e.message
          throw e
        }
        console.log('PASS ' + name)
      }),
    )
    const failed = results.filter((r) => r.status === 'rejected')
    for (const r of failed) console.error(r.reason)
    assert.equal(failed.length, 0, failed.length + ' scenarios failed')
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
