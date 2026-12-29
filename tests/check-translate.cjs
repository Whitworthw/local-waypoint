'use strict'
// The app while a browser translates the page. Chrome swaps every text for a <font> element, also in
// parts that appear later. This does the same without a network, then uses the app.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { lessonById } = require('../course/catalog.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'

function translatePage() {
  const skip = 'script, style, textarea, font, [translate="no"], .cm-editor'
  const translate = (root) => {
    if (root.nodeType === Node.TEXT_NODE ? root.parentElement?.closest(skip) : root.closest?.(skip)) return
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const texts = root.nodeType === Node.TEXT_NODE ? [root] : []
    while (walker.nextNode()) texts.push(walker.currentNode)
    for (const text of texts) {
      if (!text.data.trim() || !text.parentElement || text.parentElement.closest(skip)) continue
      const outer = document.createElement('font')
      const inner = document.createElement('font')
      inner.textContent = text.data.replace(/\S(?:[\s\S]*\S)?/, '«$&»')
      outer.append(inner)
      text.replaceWith(outer)
    }
  }
  translate(document.body)
  new MutationObserver((records) => {
    for (const { addedNodes } of records) for (const node of addedNodes) translate(node)
  }).observe(document.body, { childList: true, subtree: true })
}

async function test() {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 860 } })
    p.setDefaultTimeout(5000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const says = (selector, text) =>
      p.waitForFunction(
        ([selector, text]) =>
          document.querySelector(selector)?.innerText.replace(/\s+/g, ' ').includes(text),
        [selector, text],
      )
    const { solution } = lessonById['js-quantity']
    await p.goto(base + '#learn/js-quantity')
    await p.locator('h1').waitFor()
    await p.evaluate(translatePage)
    await says('h1', '«Read a number from text»')
    assert.equal(await p.locator('.guide li code').first().innerText(), '"2"', 'code stays as it is')

    await says('.stepMore', '«1» «of» «4»')
    await p.locator('.stepMore .btn').click()
    await says('.stepMore', '«2» «of» «4»')
    await p.locator('.footActions button').first().click()
    await says('.footActions', '«Hide solution»')
    await p.locator('.footActions button').first().click()
    await says('.footActions', '«See solution»')
    const check = p.locator('.actionRow .primary')
    await check.click()
    await says('.result', '«Try again»')
    await p.locator('.exercise .cm-content').fill(solution)
    await check.click()
    await says('.result', '«You got it»')
    assert.ok(!(await p.locator('.result').innerText()).includes('Try again'), 'the old result is gone')
    await says('.attempts summary', '2')
    console.log('PASS a translated lesson from the first step to a pass')

    for (const page of ['progress', 'lab', 'careers', 'quick', 'plan', 'stories', 'room', 'path']) {
      await p.evaluate((page) => (location.hash = page), page)
      await p.waitForFunction(() => document.activeElement?.tagName === 'H1')
      await p.locator('h1 font').first().waitFor()
    }
    console.log('PASS moving between translated pages')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
