'use strict'
// The pages and the code runners in WebKitGTK or Firefox. Optional, see docs/development.md.
//   xvfb-run -a node tests/tools/check-engine.cjs [address or path of the offline file]
//   node tests/tools/check-engine.cjs --firefox [address or path of the offline file]
const assert = require('node:assert/strict')
const { launch, sleep, watch } = require('./webdriver.cjs')
const { lessonById } = require('../../course/catalog.js')
const { problems } = require('../../course/bank/index.js')
const engine = process.argv.includes('--firefox') ? 'firefox' : 'webkitgtk'
const target =
  process.argv.slice(2).find((a) => !a.startsWith('--')) || process.env.TEST_URL || 'http://127.0.0.1:4173/'
const one = problems.find((p) => p.id === 'first-repeat')
// A Firefox window doesn't get narrower than this.
const sizes = [
  ...(engine === 'firefox'
    ? [[500, 844]]
    : [
        [320, 640],
        [390, 844],
      ]),
  [1280, 860],
]
const pages =
  'path progress lab saved quick play arcade arcade/values-1 company playground careers problems room room/coding assist assist/cart plan stories how resume about learn/js-quantity learn/find-scam problems/first-repeat'
const labPages = 'refresher drills/map interview report'

async function open(p, url, hash) {
  // The offline file reloads itself between the course and the lab, so start over each time.
  await p.goto('about:blank')
  await p.goto(url + '#' + hash)
}
async function solve(p, lang, code) {
  await p.eval((lang) => {
    window.before = document.querySelector('.problemResult')
    document.querySelector(`.problemEditorHead [aria-label="${lang}"]`).click()
  }, lang)
  await sleep(100)
  await p.fill('.problemEditor .cm-content', code)
  await p.click('.problemActions button', 'Submit')
  return p.until(() => {
    const now = document.querySelector('.problemResult')
    return now && now !== window.before && now.innerText
  })
}

async function test() {
  const site = await watch(target)
  let p
  try {
    p = await launch({ engine })
    for (const [width, height] of sizes) {
      await p.resize(width, height)
      for (const hash of [...pages.split(' '), ...labPages.split(' ')]) {
        await open(p, site.url, hash)
        await p.find('h1, h2')
        const wide = await p.eval(async () => {
          await document.fonts.ready
          return document.documentElement.scrollWidth - innerWidth
        })
        assert.ok(wide <= 0, `#${hash} is ${wide}px too wide at ${width}px`)
      }
    }
    console.log('PASS pages open and fit at ' + sizes.map(([w]) => w).join(', ') + ' pixels')

    await open(p, site.url, 'problems/first-repeat')
    await p.find('.problemEditor .cm-content')
    for (const [lang, code, found] of [
      ['JavaScript', one.js, /All \d+ tests pass/],
      ['JavaScript', 'function firstRepeat(a) {\n  return a.pop()\n}', /[1-9] of \d+ tests pass/],
      [
        'JavaScript',
        'function firstRepeat(a) {\n  return firstRepeat(a)\n}',
        /keeps calling itself|calls itself too many times/,
      ],
      ['TypeScript', one.js.replace('(badges)', '(badges: number[]): number'), /All \d+ tests pass/],
      ['Python', one.py, /All \d+ tests pass/],
      [
        'Python',
        'def pick(a):\n    n = 99\n    return a[n]\n\ndef first_repeat(badges):\n    return pick(badges)',
        /IndexError[\s\S]*Line 3/,
      ],
      ['Python', 'def first_repeat(badges):\n    return first_repeat(badges)', /calls itself/],
      ['Python', 'def first_repeat(badges):\n    while True:\n        pass', /never ends/],
    ]) {
      let text = await solve(p, lang, code)
      // The details of the first wrong test appear a moment after the count.
      for (let i = 0; i < 20 && !found.test(text); i++) {
        await sleep(100)
        text = await p.eval(() => document.querySelector('.problemResult')?.innerText || '')
      }
      assert.match(text, found, lang + '\n' + code)
    }
    await p.reload()
    await p.find('.problemPage')
    const solved = await p.eval(
      () => !!JSON.parse(localStorage.getItem('waypoint.v1.app:problems')).solved['first-repeat'],
    )
    assert.ok(solved, 'a solved problem survives a reload')
    console.log('PASS a problem in three languages: right, wrong, crashing and endless code')

    for (const id of ['js-quantity', 'py-lists', 'sql-group', 'react-props', 'studio-status']) {
      await open(p, site.url, 'learn/' + id)
      await p.fill('.exercise .cm-content', lessonById[id].solution)
      await p.click('.actionRow .primary')
      await p.find('.result .success')
    }
    console.log('PASS lessons in JavaScript, Python, SQL, React and HTML')
    assert.deepEqual(await p.errors(), [])
    console.log('PASS no script errors and no blocked requests')
  } finally {
    await p?.close()
    site.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
