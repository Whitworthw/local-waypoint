'use strict'
// Isolated test of returning from older drills with existing activity and XP.
const { chromium, webkit } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
;(async () => {
  const browser = await (process.argv.includes('--webkit') ? webkit : chromium).launch()
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(6000)
    const lab = base + 'practice.html#'
    await page.goto(lab + 'interview')
    await page.locator('#interview textarea').first().fill('return []')
    await page.goto(lab + 'cram')
    await page.click('#cramStart')
    await page.locator('#cramChoices button').first().click()
    await page.goto(lab + 'report')
    await page.click('#transfer summary')
    const [save] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Save progress' }).click(),
    ])
    const file = await save.path()
    const data = JSON.parse(fs.readFileSync(file))
    assert.equal(data.mock.search.parts[0].draft, 'return []')
    assert.equal(data.crams[0].answers.length, 1)
    const other = await browser.newPage()
    other.setDefaultTimeout(6000)
    other.on('dialog', (d) => d.accept())
    await other.goto(lab + 'report')
    await other.click('#transfer summary')
    await other.locator('#transfer input[type=file]').setInputFiles(file)
    await other.getByText('Progress loaded.').waitFor()
    await other.goto(lab + 'interview')
    assert.equal(await other.locator('#interview textarea').first().inputValue(), 'return []')
    await other.goto(base + '#progress')
    await other.getByText('1 day streak').waitFor()
    console.log('PASS transfer for practice, mock drafts, cram activity')
    // Simulate historic practice in an empty test profile.
    await page.evaluate(() => {
      localStorage.setItem('js-refresher-30-v1', JSON.stringify({ passed: { 1: true } }))
      localStorage.setItem(
        'js-method-practice-v1',
        JSON.stringify({
          topics: {
            map: [
              {
                parts: [
                  { n: 0, events: [{ type: 'run', status: 'passed', at: new Date().toISOString() }] },
                ],
              },
            ],
          },
        }),
      )
    })
    await page.goto(base + '#progress')
    await page.getByText('10 XP earned').waitFor()
    await page.evaluate(() => {
      localStorage.removeItem('js-refresher-30-v1')
    })
    await page.reload()
    await page.getByText('10 XP earned').waitFor()
    await page.goto(base + '#lab')
    await page.getByText('1/10', { exact: true }).waitFor()
    await page.goto(base + '#path')
    await page.getByLabel('Search lessons').click()
    await page.locator('dialog input').fill('Grid tracks')
    await page.locator('dialog input').press('Enter')
    await page.getByText('Think in Grid tracks', { exact: true }).waitFor()
    console.log('PASS prior activity deduplication, credits retained and lesson search')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
