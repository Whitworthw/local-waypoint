'use strict'
// Draws the icons and the link preview of the web edition into course/site/. Run it after a design change:
//   node scripts/icons.cjs
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { once } = require('node:events')
const { chromium } = require('playwright')
const { build } = require('./build.cjs')
const serve = require('../server/static.cjs')
const out = path.join(__dirname, '../course/site')

/* global document */
const icon = (size, room) =>
  `<body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:#1b1c27"><img src="/mark.svg" style="width:${size * room}px"></body>`
const preview = (shot) => `<style>
  @font-face { font-family: DM; src: url(/sans.woff2); font-weight: 100 1000 }
  body { margin: 0; width: 1200px; height: 627px; position: relative; overflow: hidden; color: #f1f1fa;
    font-family: DM; background: #12131b }
  .range { position: absolute; inset: auto 0 0 0; width: 100%; opacity: .8; mask-image: linear-gradient(transparent, #000 70%) }
  .text { position: absolute; left: 64px; top: 62px; width: 610px }
  .name { display: flex; align-items: center; gap: 16px; font-size: 30px; font-weight: 700; letter-spacing: -.03em }
  h1 { font-size: 72px; line-height: 1.02; letter-spacing: -.045em; margin: 54px 0 24px; font-weight: 740 }
  p { font-size: 29px; line-height: 1.38; margin: 0; color: #d3d5e4 }
  .phone { position: absolute; right: 74px; top: 52px; width: 340px; height: 640px; border-radius: 40px 40px 0 0;
    border: 9px solid #34374a; border-bottom: 0; overflow: hidden; box-shadow: 0 30px 90px #000c }
  .phone img { width: 100%; display: block }
</style>
<img class="range" src="/range.svg">
<div class="text"><div class="name"><img src="/mark.svg" width="52">Local Waypoint</div>
<h1>Practice for the job you want</h1>
<p>Short lessons, coding problems, mock interviews and a résumé check. Free, and private to your device.</p></div>
<div class="phone"><img src="data:image/png;base64,${shot}"></div>`

async function run() {
  const files = build()
  const server = http.createServer((req, res) => {
    if (req.url !== '/blank') return serve(files, req, res)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end('<!doctype html>')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch()
  try {
    const draw = async (file, width, height, html) => {
      const page = await browser.newPage({ viewport: { width, height } })
      await page.goto(base + 'blank')
      await page.setContent(html, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(out, file) })
      await page.close()
    }
    fs.mkdirSync(out, { recursive: true })
    for (const size of [180, 192, 512]) await draw(`icon-${size}.png`, size, size, icon(size, 0.68))
    await draw('icon-mask.png', 512, 512, icon(512, 0.5))
    const phone = await browser.newPage({
      viewport: { width: 390, height: 760 },
      deviceScaleFactor: 2,
      isMobile: true,
    })
    await phone.goto(base + '#careers')
    await phone.waitForTimeout(900)
    const shot = (await phone.screenshot()).toString('base64')
    await draw('preview.png', 1200, 627, preview(shot))
  } finally {
    await browser.close()
    server.close()
  }
  console.log('Icons and the link preview are in course/site/.')
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
