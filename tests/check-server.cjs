'use strict'
const assert = require('node:assert/strict')
const { mkdtempSync, rmSync, statSync, chmodSync } = require('node:fs')
const { tmpdir } = require('node:os')
const path = require('node:path')
const { once } = require('node:events')
const { request } = require('node:http')
const { settings } = require('../server/key.cjs')
const { createLocal } = require('../server/local.cjs')
const { build } = require('../scripts/build.cjs')
const fake = 'sk-' + require('node:crypto').randomBytes(24).toString('hex')
async function test() {
  const home = mkdtempSync(path.join(tmpdir(), 'wp-test-'))
  try {
    const store = settings(home)
    assert.equal(store.load(), '')
    assert.throws(() => store.save('invalid'))
    store.save(fake)
    assert.equal(store.load(), fake)
    assert.throws(() => store.save(fake))
    if (process.platform !== 'win32') {
      const f = path.join(home, '.local-waypoint', 'openai.key')
      assert.equal(statSync(f).mode & 0o777, 0o600)
      chmodSync(f, 0o644)
      assert.throws(() => store.load())
      chmodSync(f, 0o600)
    }
    store.remove()
    assert.equal(store.load(), '')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
  const site = build()
  for (const asset of Object.values(site)) assert.ok(!asset.includes(fake))
  let count = 0,
    payload,
    correctKey,
    upstream = 200,
    badText = false
  const mock = async (url, options) => {
    count++
    payload = JSON.parse(options.body)
    correctKey =
      options.headers.Authorization === 'Bearer ' + fake &&
      url === 'https://api.openai.com/v1/chat/completions'
    assert.equal(options.redirect, 'error')
    assert.equal(payload.store, false)
    return {
      ok: upstream === 200,
      status: upstream,
      json: async () => ({
        choices: [{ message: { content: badText ? fake : 'Test reply' }, finish_reason: 'stop' }],
      }),
    }
  }
  for (const key of ['', fake]) {
    const server = createLocal(site, key, mock)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    try {
      const html = await (await fetch(origin)).text()
      assert.ok(!html.includes(fake) && !html.includes('data-session'))
      for (const file of [
        '/.env',
        '/.env.local',
        '/package.json',
        '/server/key.cjs',
        '/openai.key',
        '/scripts/build.cjs',
        '/constructor',
        '/../.git/config',
      ]) {
        assert.equal((await fetch(origin + file)).status, 404)
      }
      const visit = (host) =>
        new Promise((resolve, reject) => {
          request(origin + '/', { headers: { host, 'Sec-Fetch-Mode': 'navigate' } }, (r) => {
            let text = ''
            r.on('data', (v) => (text += v))
            r.on('end', () => resolve({ status: r.statusCode, text }))
          })
            .on('error', reject)
            .end()
        })
      assert.equal((await visit('example.test')).status, 403)
      const page = await visit(new URL(origin).host)
      assert.ok(!page.text.includes(fake))
      const session = page.text.match(/data-session="([^"]+)"/)?.[1]
      const send = async (extras = {}, data = { question: 'Explain map', context: 'Example only' }) => {
        const r = await fetch(origin + '/api/tutor', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: origin,
            'X-JS-Practice': 'tutor',
            'X-Waypoint-Session': session || '',
            ...extras,
          },
          body: typeof data === 'string' ? data : JSON.stringify(data),
        })
        const text = await r.text()
        assert.ok(!text.includes(fake))
        return r.status
      }
      if (!key) {
        assert.ok(!session && !page.text.includes('data-gateway'))
        assert.equal(await send(), 503)
        continue
      }
      assert.ok(session)
      assert.equal(await send({ Origin: 'https://example.test' }), 403)
      assert.equal(await send({ 'X-Waypoint-Session': 'wrong' }), 403)
      assert.equal(await send({ 'Content-Type': 'text/plain' }), 403)
      assert.equal(await send({ 'X-JS-Practice': '' }), 403)
      assert.equal(await send({}, 'no json'), 400)
      assert.equal(await send({}, 'x'.repeat(25000)), 413)
      assert.equal(await send({}, { context: 'missing question' }), 400)
      assert.equal(await send({}, { context: fake, question: 'Keep private' }), 400)
      assert.equal(count, 0)
      assert.equal(
        await send(
          {},
          {
            question: 'Help',
            context: 'Example',
            model: 'other',
            history: Array.from({ length: 9 }, (_, i) => ({ question: String(i), answer: 'A' })),
          },
        ),
        200,
      )
      assert.ok(correctKey)
      assert.equal(payload.model, 'gpt-6-luna')
      assert.equal(payload.messages.length, 8)
      assert.ok(!JSON.stringify(payload).includes(fake))
      badText = true
      assert.equal(await send(), 502)
      badText = false
      for (const [code, want] of [
        [401, 401],
        [429, 429],
        [500, 502],
      ]) {
        upstream = code
        assert.equal(await send(), want)
      }
      upstream = 200
      for (let i = 0; i < 7; i++) assert.equal(await send(), 200)
      assert.equal(await send(), 429)
      assert.equal(count, 12)
    } finally {
      server.closeAllConnections()
      server.close()
    }
  }
  console.log('PASS key lifetime, origin and session checks, request limits, mock tutor and redaction')
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
