'use strict'
const { chromium, webkit } = require('playwright')
const { once } = require('node:events')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { unzipSync } = require('fflate')
const assert = require('node:assert/strict')
const { lessons, lessonById } = require('../course/catalog.js')
const { problems } = require('../course/bank/index.js')
const { version } = require('../package.json')
const { createLocal } = require('../server/local.cjs')
const { execFileSync } = require('node:child_process')
const engine = process.argv.includes('--webkit') ? webkit : chromium
async function test() {
  const root = path.join(__dirname, '..')
  execFileSync(process.execPath, ['scripts/release.cjs'], { cwd: root })
  const archive = unzipSync(fs.readFileSync(path.join(root, 'artifacts/local-waypoint.zip')))
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-offline-'))
  const file = path.join(dir, 'Local Waypoint.html')
  const site = {}
  for (const [entry, bytes] of Object.entries(archive)) {
    assert.match(
      entry,
      /^Local Waypoint\/(dist\/[a-z.0-9]+|server\/[a-z]+\.cjs|start\.cjs|Start here\.txt|LICENSE\.txt|Third-party notices\.txt|Local Waypoint\.html)$/,
    )
    if (entry.endsWith('/Local Waypoint.html')) fs.writeFileSync(file, bytes)
    if (entry.includes('/dist/')) site[path.basename(entry)] = Buffer.from(bytes)
  }
  const guide = Buffer.from(archive['Local Waypoint/Start here.txt']).toString()
  assert.ok(guide.startsWith('Local Waypoint v' + version) && guide.includes('Update to a newer version'))
  assert.match(Buffer.from(archive['Local Waypoint/LICENSE.txt']).toString(), /MIT License[\s\S]+AS IS/)
  const browser = await engine.launch()
  const key = 'sk-' + require('node:crypto').randomBytes(24).toString('hex')
  let calls = 0
  const server = createLocal(site, key, async (url, opts) => {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions')
    assert.equal(opts.headers.Authorization, 'Bearer ' + key)
    assert.ok(!opts.body.includes(key))
    calls++
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'A clear example with a button.' }, finish_reason: 'stop' }],
      }),
    }
  })
  try {
    const p = await browser.newPage()
    p.setDefaultTimeout(7500)
    const errors = [],
      blocked = [],
      network = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => /Content Security Policy/.test(m.text()) && blocked.push(m.text()))
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) network.push(r.url())
    })
    await p.goto(pathToFileURL(file).href)
    await p.getByRole('button', { name: 'Choose a role' }).waitFor()
    await p.goto(pathToFileURL(file).href + '#learn/js-quantity')
    await p.locator('.cm-content').fill(lessonById['js-quantity'].solution)
    await p.locator('.actionRow .primary').click()
    await p.locator('.success').waitFor()
    await p.locator('nav a[href="#lab"]').click()
    await p.locator('a[href="#drills/map"]').click()
    await p.waitForSelector('#drills:not([hidden])')
    await p.locator('#tutorOpen').click()
    assert.equal(await p.locator('#tutorSelector').isVisible(), false)
    await p.locator('#tutorClose').click()
    await p.locator('#labBack').click()
    await p.locator('.pathSwitch').waitFor()
    assert.match(
      await p.locator('.measure').innerText(),
      new RegExp('1\\s*/\\s*' + lessons.length + ' lessons'),
    )
    assert.equal(await p.locator('.notice').count(), 0, 'a first visit is no update')
    await p.goto(pathToFileURL(file).href + '#learn/studio-status')
    await p.locator('.cm-content').fill(lessonById['studio-status'].solution)
    await p.locator('.actionRow .primary').click()
    await p.locator('.success').waitFor()
    // Python becomes JavaScript in one worker and runs in another. Both have to start from a file.
    const problem = problems.find((x) => x.id === 'first-repeat')
    await p.goto(pathToFileURL(file).href + '#problems/' + problem.id)
    await p.getByRole('button', { name: 'Python' }).click()
    await p.locator('.problemEditor .cm-content').fill(problem.py)
    await p.locator('.problemActions').getByRole('button', { name: 'Submit' }).click()
    await p
      .locator('.problemResult h2')
      .filter({ hasText: /All \d+ tests pass/ })
      .waitFor()
    assert.deepEqual(blocked, [])
    assert.deepEqual(network, [])
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port + '/'
    await p.goto(base + '#learn/team-daily')
    await p.locator('.tools .tutor').click()
    const input = p.getByLabel('Ask a question', { exact: true })
    await input.fill(key)
    assert.equal(await input.inputValue(), '')
    assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes(key))
    await input.fill('What is a blocker?')
    await p.getByRole('button', { name: 'Send', exact: true }).click()
    await p.locator('.chat').getByText('A clear example with a button.').waitFor()
    await p.goto(base + 'practice.html#refresher')
    await p.locator('#tutorOpen').click()
    await p.locator('#tutorSelector').selectOption('ai')
    await p.locator('#tutorInput').fill('Please explain')
    await p.locator('#tutorSend').click()
    await p.locator('#tutorLog').getByText('A clear example with a button.').waitFor()
    assert.equal(calls, 2)
    assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage))).includes(key))
    assert.ok(!(await p.content()).includes(key))
    assert.ok(network.every((url) => url.startsWith(base)))
    assert.deepEqual(errors, [])
    console.log(
      'PASS distribution, offline file, zero outbound requests, browser persistence and locally mocked tutor in both views',
    )
  } finally {
    server.closeAllConnections()
    server.close()
    await browser.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
