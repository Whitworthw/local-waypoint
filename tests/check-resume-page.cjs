'use strict'
// The résumé check, the About page and erasing in a browser.
const assert = require('node:assert/strict')
const { zipSync, strToU8 } = require('fflate')
const { chromium, webkit } = require('playwright')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('waypoint.v1.app:resume')))
const ad = `Senior Front-End Engineer
What you'll do
- Build ticket screens with our design system
Requirements
- 5+ years of experience with React and TypeScript
- Experience with Go or Java
- You care about accessibility`
const resume = `Sam Rivera
sam@example.com · github.com/sam-example

EXPERIENCE
Front-End Engineer, Harbor Tickets — Mar 2021 – Present
• Responsible for the checkout pages in React and Redux
• Cut checkout load time from 4.1 s to 1.6 s by loading images late
• Built an accessible date picker that 12 teams use
• Kept the component library tidy for the other teams in the company
• Ran a weekly review with design and support, and fixed the three most common complaints first

SKILLS
JavaScript, TypeScript, React, MySQL, Git, Figma

EDUCATION
B.A. English, Portland State University, 2017`

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
const para = (text, list) =>
  `<w:p><w:pPr>${list ? '<w:numPr><w:ilvl w:val="0"/></w:numPr>' : ''}</w:pPr><w:r><w:t xml:space="preserve">${text.replace(/&/g, '&amp;')}</w:t></w:r></w:p>`
function docx({ header = '', table = false } = {}) {
  const lines = resume.split('\n').filter((l) => !header || !l.includes('@'))
  const body = lines.map((l) => para(l.replace(/^• /, ''), l.startsWith('•'))).join('')
  const files = {
    'word/document.xml': strToU8(
      `<?xml version="1.0"?><w:document ${W}><w:body>${table ? `<w:tbl><w:tr><w:tc>${body}</w:tc></w:tr></w:tbl>` : body}</w:body></w:document>`,
    ),
  }
  if (header) files['word/header1.xml'] = strToU8(`<w:hdr ${W}>${para(header)}</w:hdr>`)
  return Buffer.from(zipSync(files))
}
const check = (p) => p.getByRole('button', { name: 'Check my résumé' }).click()
const file = (p, name, buffer) =>
  p.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/octet-stream', buffer })

const scenarios = {
  async 'from two texts to a better line'(p) {
    await p.goto(base + '#careers')
    const requests = []
    p.on('request', (r) => requests.push(r.url()))
    await p.getByRole('link', { name: /Résumé check/ }).click()
    await check(p)
    await p.getByText('Paste your résumé first.').waitFor()
    await p.getByLabel('Your résumé').fill(ad + '\nYou’ll love it. We’re looking for you. '.repeat(9))
    await check(p)
    await p.getByText('looks like a job ad').waitFor()
    await p.getByLabel('Your résumé').fill(resume)
    await p.getByLabel('Job ad').fill('Fry the onions, then add the rice.')
    await check(p)
    await p.getByText('doesn’t look like a job ad').waitFor()
    await p.getByLabel('Job ad').fill(ad)
    await check(p)
    const heading = p.getByRole('heading', { name: 'Your résumé check' })
    await heading.waitFor()
    assert.ok(await heading.evaluate((e) => e === document.activeElement), 'the result has the focus')
    const group = (name) => p.locator('.resumeGroup', { has: p.getByRole('heading', { name }) })
    await group('In your work').getByText('React', { exact: true }).waitFor()
    await group('Only in a list').getByText('TypeScript', { exact: true }).waitFor()
    await group('Not in your résumé').getByText('The ad accepts this or Java').waitFor()
    await group('in other words').getByText('You write “accessible”').waitFor()

    // Rewrite the weak line, then take it back.
    const lines = p.locator('.resumeLines').first()
    await lines.getByRole('button', { name: /^Rewrite: Responsible for/ }).click()
    const field = p.getByLabel('Rewrite this line')
    assert.ok(await field.evaluate((e) => e === document.activeElement), 'typing starts at once')
    await field.fill('Rebuilt the checkout pages in React and TypeScript, which 40 venues use')
    await p.getByRole('button', { name: 'Save line' }).click()
    await p.getByText('No line stands out as weak').waitFor()
    await group('In your work').getByText('TypeScript', { exact: true }).waitFor()
    assert.match(
      (await saved(p)).text,
      /\n• Rebuilt the checkout pages in React and TypeScript, which 40 venues use\n• Cut/,
    )
    await p.getByRole('button', { name: 'Undo' }).click()
    await lines.getByRole('button', { name: /^Rewrite: Responsible for/ }).waitFor()
    assert.equal((await saved(p)).text, resume)

    assert.deepEqual(
      requests.filter((url) => !/\.(?:svg|woff2)$/.test(url)),
      [],
      'nothing is sent',
    )

    // It’s there after a reload, and the ad can start a plan.
    await p.reload()
    await heading.waitFor()
    await p.getByRole('link', { name: /Prepare for this job/ }).click()
    assert.equal(await p.getByLabel('Job ad').inputValue(), ad)

    // Not part of a study report. Part of a backup.
    await p.goto(base + '#progress')
    const pressed = async (name) => {
      const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name }).click()])
      return require('node:fs').readFileSync(await d.path(), 'utf8')
    }
    assert.ok(!(await pressed('Download report')).includes('Harbor Tickets'))
    assert.ok((await pressed('Save backup')).includes('Harbor Tickets'))

    // Deleting takes two presses.
    await p.goto(base + '#resume')
    await p.getByRole('button', { name: 'Delete this résumé here' }).click()
    await p.getByRole('button', { name: /Press again/ }).click()
    await p.getByLabel('Your résumé').waitFor()
    assert.equal(await p.getByLabel('Your résumé').inputValue(), '')
    assert.equal((await saved(p)).text, '')
  },
  async 'Word files'(p) {
    await p.goto(base + '#resume')
    await file(p, 'resume.docx', docx())
    await p.getByText('The text is in the box above').waitFor()
    assert.equal(await p.getByLabel('Your résumé').inputValue(), resume)
    await file(p, 'resume.docx', docx({ header: 'Sam Rivera · sam@example.com', table: true }))
    await p.waitForFunction(() => !document.getElementById('resumeText').value.includes('@'))
    await check(p)
    await p.getByText('contact details are in the page header').waitFor()
    await p.getByText('Your file uses a table').waitFor()
    await p.getByText('No email address in this text').waitFor()
    await p.getByRole('button', { name: 'Change the text' }).click()
    for (const [name, data, message] of [
      ['resume.pdf', Buffer.from('%PDF-1.7'), 'A PDF can’t be opened here'],
      ['resume.doc', Buffer.from('old'), 'Pick a .docx file'],
      ['resume.docx', Buffer.from('not a zip'), 'couldn’t be read'],
      ['resume.docx', Buffer.from(zipSync({ 'a.txt': strToU8('x') })), 'couldn’t be read'],
      ['resume.docx', Buffer.from(zipSync({ 'word/document.xml': strToU8('<w:p') })), 'couldn’t be read'],
      [
        'resume.docx',
        Buffer.from(zipSync({ 'word/document.xml': strToU8(`<w:document ${W}><w:body/></w:document>`) })),
        'No text was found',
      ],
    ]) {
      await file(p, name, data)
      await p.getByText(message).waitFor()
    }
  },
  async 'about, privacy and erasing'(p) {
    await p.goto(base + '#path')
    await p.evaluate(() => {
      localStorage.setItem('waypoint.v1.js-copy', JSON.stringify({ notes: 'mine', updated: 5 }))
      localStorage.setItem('waypoint.snapshot', '{}')
      localStorage.setItem('js-refresher-30-v1', '{}')
      localStorage.setItem('js-practice-theme', 'light')
      localStorage.setItem('another-page', 'keep me')
    })
    await p.reload()
    await p.getByRole('contentinfo').getByRole('link', { name: 'About and privacy' }).click()
    await p.getByRole('heading', { name: 'About and privacy' }).waitFor()
    await p.getByText('isn’t connected to, sponsored by or approved by').waitFor()
    await p.getByText('Libraries and fonts from others').click()
    await p.getByRole('region', { name: 'License texts' }).getByText('MIT License').first().waitFor()
    p.once('dialog', (d) => d.dismiss())
    await p.getByRole('button', { name: 'Erase all my data' }).click()
    assert.ok(await p.evaluate(() => localStorage.getItem('waypoint.v1.js-copy')))
    p.once('dialog', (d) => d.accept())
    await Promise.all([
      p.waitForEvent('load'),
      p.getByRole('button', { name: 'Erase all my data' }).click(),
    ])
    await p.getByRole('heading', { name: 'About and privacy' }).waitFor()
    const left = await p.evaluate(() => Object.fromEntries(Object.entries(localStorage)))
    assert.equal(left['another-page'], 'keep me', 'another page’s data stays')
    // The version stamp comes back with the reload. Work doesn’t.
    assert.deepEqual(Object.keys(left).sort(), ['another-page', 'waypoint.version'])
    assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark')
  },
}

async function run() {
  const browser = await engine.launch()
  const errors = []
  try {
    for (const [name, scenario] of Object.entries(scenarios))
      for (const width of [390, 1280]) {
        const context = await browser.newContext({
          viewport: { width, height: 844 },
          acceptDownloads: true,
        })
        const p = await context.newPage()
        p.setDefaultTimeout(15000)
        p.on('pageerror', (e) => errors.push(name + ': ' + e.message))
        p.on('console', (m) => m.type() === 'error' && errors.push(name + ': ' + m.text()))
        try {
          await scenario(p)
        } catch (e) {
          e.message = name + ' at ' + width + ' px: ' + e.message
          throw e
        }
        const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(wide <= 0, name + ' scrolls sideways at ' + width + ' px')
        await context.close()
      }
  } finally {
    await browser.close()
  }
  assert.deepEqual(errors, [])
  console.log(
    'Résumé check, About page and erasing: ' + Object.keys(scenarios).length + ' scenarios in 2 widths.',
  )
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
