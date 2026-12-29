'use strict'
// Accessibility on every kind of page: axe at WCAG 2.2 AA in both themes, no sideways scrolling,
// and keyboard focus that is never hidden under a bar.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { chromium, webkit } = require('playwright')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
const pages =
  `path learn/js-copy learn/react-props learn/start-culture learn/team-plan learn/sql-round learn/py-text learn/dom-submit quick quick/check problems
problems/first-repeat lab playground play arcade company careers careers/frontend careers/sources plan stories
stories/find resume room assist progress saved how about practice.html#refresher practice.html#drills
practice.html#reference practice.html#report`.split(/\s+/)
const views = [
  { width: 390, height: 780, theme: 'dark' },
  { width: 1280, height: 800, theme: 'light' },
]

// Presses Tab and returns the controls that something else covers.
async function hidden(p) {
  const found = new Set()
  for (let i = 0; i < 30; i++) {
    await p.keyboard.press('Tab')
    const name = await p.evaluate(() => {
      const e = document.activeElement
      const box = e?.getBoundingClientRect()
      // An editor is taller than the screen, and a file field or a skip link has no size of its own.
      if (
        !e ||
        e === document.body ||
        e.closest('.cm-editor, textarea, iframe') ||
        box.width < 2 ||
        box.height > 400
      )
        return ''
      const seen = [0.2, 0.5, 0.8].filter((part) => {
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height * part)
        return top && (e.contains(top) || top.contains(e) || top.closest('label')?.contains(e))
      })
      return seen.length > 1
        ? ''
        : (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40)
    })
    if (name) found.add(name)
  }
  return [...found]
}

async function check(browser, { width, height, theme }, page) {
  const context = await browser.newContext({
    viewport: { width, height },
    bypassCSP: true,
    reducedMotion: 'reduce',
  })
  const p = await context.newPage()
  p.setDefaultTimeout(20000)
  await p.addInitScript((t) => {
    if (location.origin.startsWith('http')) localStorage.setItem('js-practice-theme', t)
  }, theme)
  await p.goto(base + (page.includes('.html') ? page : '#' + page))
  await p.locator('main, #work, body main').first().waitFor()
  await p.waitForTimeout(250)
  await p.evaluate(axe)
  const problems = await p.evaluate(
    (tags) =>
      window.axe.run(document, { runOnly: { type: 'tag', values: tags }, iframes: false }).then((r) =>
        r.violations.map(
          (v) =>
            v.id +
            ': ' +
            v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join(' | '),
        ),
      ),
    tags,
  )
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (wide > 0) problems.push('scrolls sideways by ' + wide + ' px')
  if (!page.includes('.html') && !/^(?:arcade|playground)$/.test(page))
    for (const name of await hidden(p)) problems.push('focus is covered on “' + name + '”')
  await context.close()
  return problems.map((text) => `${page} at ${width} px, ${theme}: ${text}`)
}

async function run() {
  const browser = await engine.launch()
  const jobs = views.flatMap((v) => pages.map((page) => [v, page]))
  const total = jobs.length
  const problems = []
  try {
    const worker = async () => {
      for (let job; (job = jobs.shift());) problems.push(...(await check(browser, ...job)))
    }
    await Promise.all([worker(), worker(), worker()])
  } finally {
    await browser.close()
  }
  assert.deepEqual(problems, [])
  console.log('Accessibility: ' + total + ' views with axe, page width and keyboard focus.')
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
