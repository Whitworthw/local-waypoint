'use strict'
// The edition for a website, served from a folder as on GitHub Pages: links, offline use and updating.
const assert = require('node:assert/strict')
const http = require('node:http')
const { once } = require('node:events')
const { chromium } = require('playwright')
const { web } = require('../scripts/web.cjs')
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  png: 'image/png',
  woff2: 'font/woff2',
  webmanifest: 'application/manifest+json',
  txt: 'text/plain; charset=utf-8',
}
const folder = '/some/folder/'
let files
const missing = []
const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x')
  const name = pathname.startsWith(folder) ? pathname.slice(folder.length) || 'index.html' : null
  if (!name || !Object.hasOwn(files, name)) {
    missing.push(req.url)
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, { 'Content-Type': types[name.split('.').pop()] || 'application/octet-stream' })
  res.end(files[name])
})
const ready = (p) =>
  p.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.active))
const controlled = (p) => p.waitForFunction(() => !!navigator.serviceWorker.controller)

async function run() {
  const address = 'https://example.com/practice/'
  files = web(address)
  const page = files['index.html'].toString()
  // The preview that LinkedIn and others show.
  for (const part of [
    `<link rel="canonical" href="${address}" />`,
    `<meta property="og:image" content="${address}preview.png" />`,
    '<meta property="og:title"',
    '<meta name="description"',
  ])
    assert.ok(page.includes(part), part)
  assert.ok(!page.includes('data-gateway'), 'no tutor server on a website')
  assert.match(page, /connect-src 'none'/)
  const manifest = JSON.parse(files['manifest.webmanifest'])
  for (const i of manifest.icons) assert.ok(files[i.src], i.src)

  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + folder
  const browser = await chromium.launch()
  const errors = []
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const p = await context.newPage()
    p.setDefaultTimeout(20000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await p.goto(base)
    await p.getByRole('navigation', { name: 'Main' }).waitFor()
    await ready(p)

    // Every kind of page, and the lab in its own file.
    for (const [hash, name] of [
      ['#problems', 'Coding problems'],
      ['#resume', 'Résumé check'],
      ['#careers', 'Get hired in 2027'],
      ['#about', 'About and privacy'],
      ['#lab', 'Practice'],
    ]) {
      await p.goto(base + hash)
      await p.locator('h1', { hasText: name }).waitFor()
    }
    await p.getByRole('link', { name: /30-minute refresher/ }).click()
    await p.waitForURL(/folder\/practice\.html#refresher/)
    await p.locator('#labBack').click()
    await p.waitForURL(base)
    // An old link to the lab from outside the app.
    await p.goto('about:blank')
    await p.goto(base + '#drills')
    await p.waitForURL(/folder\/practice\.html#drills/)
    await p.goto(base + 'practice.html?fresh=1#drills')
    await p.locator('#labBack').click()
    await p.waitForURL(/folder\/\?fresh=1/)

    // The website explains its own way to update and offers no server setup.
    await p.goto(base + '#progress')
    await p.getByRole('button', { name: 'Settings', exact: true }).click()
    assert.equal(await p.getByText('Optional AI tutor').count(), 0)
    await p.getByRole('button', { name: /Updates and what/ }).click()
    await p.getByText('The website brings new versions by itself').waitFor()

    // Without a connection.
    await p.goto(base)
    await controlled(p)
    await context.setOffline(true)
    await p.goto(base + '#learn/js-copy')
    await p.reload()
    await p.locator('.cm-content').first().waitFor()
    await p.goto(base + 'practice.html#drills')
    await p.locator('#drills').waitFor()
    await context.setOffline(false)

    // A new version waits until the learner agrees.
    await p.goto(base)
    await p.evaluate(() => localStorage.setItem('kept', 'yes'))
    const next = web(address)
    next['index.html'] = next['index.html'].replace('<body>', '<body data-next>')
    next['sw.js'] = next['sw.js'].replace(/local-waypoint-[\w.-]+/, 'local-waypoint-9.9.9-next')
    files = next
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()))
    await p.getByText('A new version is ready.').waitFor()
    assert.equal(await p.locator('[data-next]').count(), 0)
    await Promise.all([p.waitForEvent('load'), p.getByRole('button', { name: 'Update now' }).click()])
    await p.locator('[data-next]').waitFor()
    assert.equal(await p.evaluate(() => localStorage.getItem('kept')), 'yes')
    const caches = await p.evaluate(() => window.caches.keys())
    assert.deepEqual(caches, ['local-waypoint-9.9.9-next'], 'old files are removed')
    await context.close()

    // Safari can delete saved work, so people hear about it once.
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    })
    const s = await phone.newPage()
    await s.goto(base)
    await s.getByText('Using Safari?').waitFor()
    await s.getByRole('button', { name: 'Dismiss' }).click()
    await s.reload()
    await s.getByRole('navigation', { name: 'Main' }).waitFor()
    assert.equal(await s.getByText('Using Safari?').count(), 0)
  } finally {
    await browser.close()
    server.close()
  }
  assert.deepEqual(missing, [], 'every address exists inside the folder')
  assert.deepEqual(errors, [])
  console.log('Web edition: folder links, link preview, offline use, updating and the Safari note.')
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
