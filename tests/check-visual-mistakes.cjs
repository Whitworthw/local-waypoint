'use strict'
// Open visual lessons with plausible wrong answers. The checks must catch each one.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { lessonById } = require('../course/catalog.js')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const mistakes = [
  ['layout-minmax', 'minmax(0, 1fr)', '1fr', 'automatic minimum width'],
  [
    'layout-minmax',
    'overflow-wrap: anywhere',
    'overflow-wrap: anywhere; white-space: nowrap; overflow: hidden',
    'cut-off name',
  ],
  ['react-jsx', '{total - done}', '3', 'typed number'],
  ['tokens-spacing', 'gap: var(--card-inset)', 'gap: var(--space-3)', 'gap skips the semantic token'],
  [
    'systems-button',
    '{...rest}',
    'onClick={rest.onClick} disabled={rest.disabled}',
    'dropped native props',
  ],
  ['react-submit', 'old => [...old, item]', 'old => (old.push(item), [...old])', 'mutated list'],
  ['systems-contract', 'if (!matches("false")) return false', '', 'unchecked starting state'],
  ['ui-autocomplete', '(active + 1) % found.length', 'Math.min(active + 1, found.length - 1)', 'no wrap'],
  ['llm-stream', 't => t + piece', 'piece', 'only the last piece'],
  ['web-xss', 'textContent', 'innerHTML', 'comment as HTML'],
  ['motion-canvas', 'Math.round(width * ratio)', 'width', 'blurry width'],
  ['ui-tabs', 'tabIndex={t.id === selected ? 0 : -1}', '', 'every tab in the Tab order'],
  ['ui-tree', '<p>Empty</p>', 'null', 'silent empty folder'],
]
async function test() {
  const browser = await engine.launch()
  try {
    const results = await Promise.allSettled(
      mistakes.map(async ([id, find, replace, name]) => {
        const l = lessonById[id]
        assert.ok(l.solution.includes(find), id + ' solution changed')
        const context = await browser.newContext()
        const p = await context.newPage()
        p.setDefaultTimeout(12000)
        await p.goto(base + '#learn/' + id)
        await p.locator('.cm-content').fill(l.solution.replace(find, replace))
        await p.locator('.actionRow .primary').click()
        await p.locator('.miss, .success').first().waitFor()
        assert.equal(await p.locator('.success').count(), 0, id + ' accepts: ' + name)
        console.log('PASS ' + id + ' rejects: ' + name)
      }),
    )
    const failed = results.filter((r) => r.status === 'rejected')
    for (const r of failed) console.error(r.reason.message)
    assert.equal(failed.length, 0, failed.length + ' checks failed')
  } finally {
    await browser.close()
  }
}
test().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
