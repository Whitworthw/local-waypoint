'use strict'
// The story bank in a browser: writing, notes, deleting, coverage, practice and recording.
// Each scenario gets its own empty browser profile. Chrome plays a made-up microphone.
const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')
const { fieldById } = require('../course/stories-data.js')
const useWebkit = process.argv.includes('--webkit')
const base = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('waypoint.v1.app:stories')))
const text = {
  situation: 'The clinic moved in June, and patients kept going to the old address.',
  task: 'I looked after the front desk, so I wanted nobody to miss an appointment.',
  action:
    'I called everyone with an appointment that week. Some never pick up, so I also put a map on the old door instead of only a note. My colleague Dele wanted to send letters, but they would have come too late.',
  result: 'Missed appointments went from nine to two in a week. I counted them in the calendar.',
  lesson: 'I ask where people look first, and I put the message there.',
}
const item = (id, title, tags, patch = {}) => ({
  ...text,
  id,
  title,
  tags,
  at: Date.now() - 1000,
  gone: false,
  ...patch,
})
async function seed(p, items, runs = []) {
  await p.goto(base + '#stories')
  await p.locator('main h1').waitFor()
  await p.evaluate((v) => localStorage.setItem('waypoint.v1.app:stories', JSON.stringify(v)), {
    items,
    runs,
    at: Date.now(),
  })
  await p.reload()
  await p.locator('main h1').waitFor()
}
// The page heading changes with every address, so wait for the one we expect.
const go = async (p, hash, heading) => {
  await p.goto(base + '#stories' + hash)
  await p.getByRole('heading', { level: 1, name: heading }).waitFor()
}
const button = (p, name) => p.getByRole('button', { name })
const link = (p, name) => p.getByRole('link', { name })
// Moves the clock of the page forward without waiting.
const skip = (p, seconds) =>
  p.evaluate((s) => {
    const real = Date.now
    Date.now = () => real() + s * 1000
  }, seconds)
const watchTracks = (p) =>
  p.addInitScript(() => {
    window.tracks = []
    window.urls = { made: [], freed: [] }
    if (navigator.mediaDevices) {
      const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = async (o) => {
        const stream = await ask(o)
        window.tracks.push(...stream.getTracks())
        return stream
      }
    }
    const make = URL.createObjectURL.bind(URL)
    const free = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (b) => {
      const url = make(b)
      if (/^audio/.test(b.type)) window.urls.made.push(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      window.urls.freed.push(url)
      free(url)
    }
  })

const scenarios = {
  async 'from nothing to a first story'(p) {
    await go(p, '', 'Story bank')
    await link(p, 'Start').click()
    await p.getByRole('heading', { level: 1, name: 'Find a moment' }).waitFor()
    await button(p, 'A gap in work').click()
    await button(p, /make a plan when nothing/).click()
    assert.equal(await p.evaluate(() => document.activeElement.id), 'storiesTitle')
    await p.keyboard.type('The moved clinic')
    await p.keyboard.press('Enter')
    for (const [field, words] of Object.entries(text)) {
      const area = p.locator('main textarea')
      await p.getByRole('heading', { level: 1, name: fieldById[field].ask }).waitFor()
      await area.waitFor()
      assert.equal(await area.inputValue(), '')
      await area.fill(words)
      // Move on at once. The words must not depend on the autosave.
      await p.getByRole('link', { name: /^(Next: |See the whole story)/ }).click()
    }
    await p.getByRole('heading', { level: 1, name: 'The moved clinic' }).waitFor()
    const { items } = await saved(p)
    assert.equal(items.length, 1)
    for (const [field, words] of Object.entries(text)) assert.equal(items[0][field], words)
    assert.deepEqual(items[0].tags, ['ambiguity'])
    await p.getByText('Nothing to point out here.').waitFor()
    await button(p, 'A customer or user').click()
    await link(p, 'Story bank').click()
    await p.getByText('1 of 6 ready').waitFor()
    assert.deepEqual((await saved(p)).items[0].tags, ['ambiguity', 'customer'])
  },
  async 'autosave, reload and the back button'(p) {
    await seed(p, [item('one', 'Clinic', ['data'], { result: '', lesson: '' })])
    await link(p, 'Continue').click()
    await p.locator('main textarea').fill('A half sentence')
    await p.getByText('Saved', { exact: true }).waitFor()
    assert.equal((await saved(p)).items[0].result, 'A half sentence')
    await p.locator('main textarea').fill('A half sentence and more')
    await p.reload()
    assert.equal(await p.locator('main textarea').inputValue(), 'A half sentence and more')
    await link(p, /^Next/).click()
    await p.getByRole('heading', { level: 1, name: /differently now/ }).waitFor()
    await p.locator('main textarea').fill('Typed, then went back')
    await p.goBack()
    await p.getByRole('heading', { level: 1, name: /What changed/ }).waitFor()
    await p.goForward()
    await p.getByRole('heading', { level: 1, name: /differently now/ }).waitFor()
    assert.equal(await p.locator('main textarea').inputValue(), 'Typed, then went back')
  },
  async 'notes explain, and can be ignored'(p) {
    await seed(p, [item('one', 'Clinic', ['data'], { action: '' })])
    await go(p, '/write/one/action', /What did you do/)
    const area = p.locator('main textarea')
    await area.fill('We called everyone on the list and we put a map on the old door, but it was late.')
    await p.getByRole('heading', { name: 'This says “we”, but never “I”' }).waitFor()
    await button(p, /^Ignore this note: This says/).click()
    await p.getByRole('heading', { name: 'This says “we”, but never “I”' }).waitFor({ state: 'detached' })
    await p.reload()
    await button(p, 'Show 1 ignored note').click()
    await p.getByRole('heading', { name: 'This says “we”, but never “I”' }).waitFor()
    await area.fill('I called everyone on the list, and we put a map on the old door, but it was late.')
    await p.getByRole('heading', { name: /This says/ }).waitFor({ state: 'detached' })
    assert.equal(await area.inputValue(), (await saved(p)).items[0].action)
  },
  async 'delete, undo and stay deleted'(p) {
    await seed(p, [item('one', 'Clinic', ['data']), item('two', 'Letters', ['conflict'])])
    const remove = async () => {
      await go(p, '/story/one', 'Clinic')
      await button(p, 'Delete this story').click()
      await p.getByText('Deleted “Clinic”.').waitFor()
    }
    await remove()
    const gone = (await saved(p)).items.find((s) => s.id === 'one')
    assert.deepEqual([gone.gone, gone.title, gone.action, gone.tags], [true, '', '', []])
    await button(p, 'Undo').click()
    await link(p, /^Clinic/).waitFor()
    assert.equal((await saved(p)).items.find((s) => s.id === 'one').action, text.action)
    await remove()
    await p.reload()
    await link(p, /^Letters/).waitFor()
    assert.equal(await link(p, /^Clinic/).count(), 0)
    await go(p, '/story/one', 'That story isn’t here')
  },
  async 'examples never count, and themes show gaps'(p) {
    await go(p, '/example/example-line', /The Saturday pickup line/)
    await go(p, '/themes', 'What your stories cover')
    await p.getByText('0 of 12 covered.').waitFor()
    await go(p, '/evening', 'The evening before')
    await p.getByText('Nothing to show yet').waitFor()
    assert.equal(await saved(p), null)
    await seed(p, [item('one', 'Clinic', ['data', 'customer'])])
    await go(p, '/themes', 'What your stories cover')
    await p.getByText('2 of 12 covered.').waitFor()
    await link(p, 'Find a moment: Ethics or saying no').click()
    await p.getByText('Looking for:').waitFor()
    await button(p, /You said no to something/).click()
    await button(p, 'Write it down').click()
    await p.locator('main textarea').fill('x')
    await p.getByText('Saved', { exact: true }).waitFor()
    assert.deepEqual((await saved(p)).items[0].tags, ['ethics'])
  },
  async 'a timed answer without a microphone'(p) {
    await seed(p, [item('one', 'Clinic', ['data', 'customer'])])
    await go(p, '/practice', 'Practice out loud')
    await p.getByLabel('Role').selectOption('hr')
    await p.getByLabel('Theme').selectOption('customer')
    await button(p, 'Draw a question').click()
    await button(p, 'Start answering').waitFor()
    assert.equal(await button(p, /^Clinic/).getAttribute('aria-pressed'), 'true')
    await skip(p, 31)
    await p.getByText('Ready when you are.').waitFor()
    await button(p, 'Start answering').click()
    await button(p, 'I’m done').click()
    await p.getByText('under five seconds').waitFor()
    assert.deepEqual((await saved(p)).runs, [])
    await button(p, 'Start answering').click()
    await skip(p, 125)
    await p.getByText('Bring it to an end', { exact: true }).waitFor()
    await button(p, 'I’m done').click()
    await p.getByText('A good length.').waitFor()
    await p.getByLabel('I ended on purpose and then stopped').check()
    const [run] = (await saved(p)).runs
    assert.ok(run.seconds >= 125 && run.seconds < 130)
    assert.deepEqual([run.story, run.marks], ['one', ['stop']])
    await button(p, 'Answer in 45 seconds').click()
    await skip(p, 46)
    await p.getByText('That’s 45 seconds.').waitFor()
    await button(p, 'Next question').click()
    await button(p, 'Start answering').waitFor()
    await p.locator('.backLink').click()
    await p.getByText('Practiced: 1 of 50').waitFor()
    // An answer that nobody stops ends by itself.
    await go(p, '/practice/two-sides', /you and a coworker/)
    await button(p, 'Start answering').click()
    await skip(p, 400)
    await p.getByText('Long. Try it once more').waitFor()
    assert.equal((await saved(p)).runs[1].seconds, 300)
  },
  async 'recording stays in memory and goes away'(p) {
    if (useWebkit) return
    await p.context().grantPermissions(['microphone'], { origin: new URL(base).origin })
    await seed(p, [])
    const requests = []
    p.on('request', (r) => {
      // The logo of the page itself may load again. Anything else would be a leak.
      if (!/^(blob|data):/.test(r.url()) && r.url() !== base + 'mark.svg') requests.push(r.url())
    })
    await go(p, '/practice/most-proud', /most proud/)
    assert.equal(await p.evaluate(() => window.tracks.length), 0, 'No microphone before a press')
    await button(p, 'Record my answer').click()
    await p.getByText('Recording', { exact: true }).waitFor({ timeout: 25000 })
    await p.waitForFunction(() =>
      /scaleX\(0?\.?0*[1-9]|scaleX\(1/.test(document.querySelector('.storiesLevel span').style.transform),
    )
    await p.waitForTimeout(6000)
    await button(p, 'I’m done').click()
    const audio = p.locator('audio')
    await audio.waitFor()
    await p.getByText(/No pause longer than 3 seconds|Pauses couldn’t/).waitFor()
    await p.waitForFunction(() => {
      const a = document.querySelector('audio')
      return a.duration > 4 && a.duration < 12 && a.currentTime < 0.5
    })
    await audio.evaluate((a) => a.play())
    await p.waitForFunction(() => document.querySelector('audio').currentTime > 0.3)
    assert.ok(
      await p.evaluate(() => window.tracks.every((t) => t.readyState === 'ended')),
      'Microphone is off',
    )
    const everything = await p.evaluate(() => JSON.stringify({ ...localStorage }))
    assert.ok(!/blob:|base64|webm/.test(everything))
    await button(p, 'Delete the recording').click()
    await audio.waitFor({ state: 'detached' })
    const freed = () => p.evaluate(() => window.urls.made.every((u) => window.urls.freed.includes(u)))
    assert.ok(await freed())
    // Leaving in the middle turns the microphone off and keeps nothing.
    await button(p, 'Same one again').click()
    await button(p, 'Record my answer').click()
    await p.getByText('Recording', { exact: true }).waitFor({ timeout: 25000 })
    await p.locator('.backLink').click()
    await p.getByRole('heading', { level: 1, name: 'Practice out loud' }).waitFor()
    assert.ok(
      await p.evaluate(
        () => window.tracks.length === 2 && window.tracks.every((t) => t.readyState === 'ended'),
      ),
    )
    assert.ok(await freed())
    assert.equal((await saved(p)).runs.length, 1)
    assert.deepEqual(requests, [], 'Nothing leaves the page')
  },
  async 'no permission, no device and no support'(p) {
    const fail = (name) =>
      p.evaluate((n) => {
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', n))
      }, name)
    await go(p, '/practice/most-proud', /most proud/)
    for (const [name, message] of [
      ['NotAllowedError', 'The microphone is blocked'],
      ['NotFoundError', 'No microphone was found'],
      ['NotReadableError', 'Another app may be using'],
      ['AbortError', 'The microphone didn’t start'],
    ]) {
      await fail(name)
      await button(p, 'Record my answer').click()
      await p.getByRole('alert').filter({ hasText: message }).waitFor()
    }
    await p.evaluate(() => delete window.MediaRecorder)
    await button(p, 'Record my answer').click()
    await p.getByText('This browser can’t record here.').waitFor()
    await button(p, 'Start answering').click()
    await button(p, 'I’m done').waitFor()
  },
  async 'an ignored permission question, and a microphone that is cut off'(p) {
    if (useWebkit) return
    await go(p, '/practice/most-proud', /most proud/)
    await p.evaluate(() => {
      const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      window.real = ask
      navigator.mediaDevices.getUserMedia = (o) =>
        new Promise((done) => (window.allow = () => ask(o).then(done)))
    })
    await button(p, 'Record my answer').click()
    await button(p, 'Waiting for permission…').waitFor()
    await button(p, 'Start answering').click()
    await button(p, 'I’m done').waitFor()
    await p.evaluate(() => window.allow())
    await p.waitForFunction(() => window.tracks.length && window.tracks[0].readyState === 'ended')
    assert.equal(await p.locator('.storiesLevel').count(), 0, 'A late yes records nothing')
    await button(p, 'I’m done').click()
    await p.evaluate(() => (navigator.mediaDevices.getUserMedia = window.real))
    await button(p, 'Record my answer').click()
    await p.getByText('Recording', { exact: true }).waitFor({ timeout: 25000 })
    await p.waitForTimeout(1500)
    await p.evaluate(() => window.tracks.at(-1).stop())
    await p.getByRole('alert').filter({ hasText: 'cut off' }).waitFor()
    await skip(p, 20)
    await button(p, 'I’m done').click()
    await p.locator('audio').waitFor()
  },
  async 'storage that is full, and a story emptied on purpose'(p) {
    await seed(p, [item('one', '', [], { task: '', action: '', result: '', lesson: '' })])
    await go(p, '/write/one/situation', /going on/)
    await p.evaluate(() => {
      const real = Storage.prototype.setItem
      window.repair = () => (Storage.prototype.setItem = real)
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError')
      }
    })
    await p.locator('main textarea').fill('New words')
    await p.getByText('Not saved', { exact: true }).waitFor()
    await p.evaluate(() => window.repair())
    await p.locator('main textarea').fill('')
    await p.getByText('Saved', { exact: true }).waitFor()
    assert.equal((await saved(p)).items[0].situation, '')
  },
  async 'overview and text file'(p) {
    await seed(p, [
      item('one', 'Clinic', ['data', 'customer']),
      item('two', 'Half', ['conflict'], { result: '' }),
    ])
    await go(p, '/evening', 'The evening before')
    await p.getByRole('heading', { name: 'Clinic' }).waitFor()
    assert.equal(await p.getByRole('heading', { name: 'Half' }).count(), 0)
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      button(p, 'Download all stories as text').click(),
    ])
    assert.match(file.suggestedFilename(), /^stories-\d{4}-\d{1,2}-\d{1,2}\.txt$/)
    const content = require('node:fs').readFileSync(await file.path(), 'utf8')
    for (const part of ['Clinic', 'Half', text.action, 'A decision with data: Clinic'])
      assert.ok(content.includes(part), part)
  },
  async 'long words, odd addresses and narrow screens'(p) {
    const long = 'Supercalifragilistic'.repeat(5)
    await seed(
      p,
      [
        item('one', long, ['data', 'customer', 'conflict'], { action: long + ' ' + long }),
        item('two', '', ['lead']),
      ],
      [{ at: Date.now(), question: 'most-proud', story: 'one', seconds: 90, marks: ['stop'] }],
    )
    const views =
      '|/find|/find/ethics|/find/nope|/write/one/action|/write/nope|/story/one|/story/nope|/example/example-date|/example/nope|/themes|/practice|/practice/nope|/practice/mgr-perf/one|/evening|/nope'
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1280, 800],
    ]) {
      await p.setViewportSize({ width, height })
      for (const view of views.split('|')) {
        await p.goto(base + '#stories' + view)
        await p.locator('main h1').waitFor()
        await p.waitForTimeout(30)
        const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(wide <= 0, `${view} is ${wide} px too wide at ${width}`)
        const small = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              'main button, main input, main select, main textarea, main summary, main a',
            ),
          ]
            .filter((e) => {
              const box = e.getBoundingClientRect()
              const inline = getComputedStyle(e).display === 'inline'
              const labelled = e.type === 'checkbox'
              return box.width && !inline && !labelled && (box.height < 43.5 || box.width < 43.5)
            })
            .map((e) => e.textContent.slice(0, 40) + ' ' + e.className),
        )
        if (width === 320 && !/nope/.test(view)) assert.deepEqual(small, [], view + ' has small targets')
      }
    }
  },
}
async function main() {
  const browser = await (useWebkit
    ? webkit.launch()
    : chromium.launch({
        args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
      }))
  const only = process.env.ONLY
  let failed = 0
  try {
    for (const [name, scenario] of Object.entries(scenarios)) {
      if (only && !name.includes(only)) continue
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
      const p = await context.newPage()
      p.setDefaultTimeout(9000)
      await watchTracks(p)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      try {
        await scenario(p)
        assert.deepEqual(errors, [])
        console.log('PASS ' + name)
      } catch (e) {
        failed++
        console.error('FAIL ' + name + '\n' + e.message.slice(0, 900) + '\n' + errors.join('\n'))
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  if (failed) process.exitCode = 1
}
main()
