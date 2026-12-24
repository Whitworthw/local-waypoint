'use strict'
// Back-end lessons: other right answers must pass, tempting wrong ones must fail with a named check,
// and the numbers in the lessons and sample answers must add up.
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { lessonById, byUnit } = require('../course/catalog.js')

const failed = async (id, code) => {
  const misses = []
  for (const [label, test] of lessonById[id].tests) {
    let ok = false
    try {
      const script = '"use strict";(async () => {' + code + '\nreturn (' + test + ')})()'
      const context = { structuredClone, setTimeout, clearTimeout }
      ok = !!(await vm.runInNewContext(script, context, { timeout: 2000 }))
    } catch {}
    if (!ok) misses.push(label)
  }
  return misses
}
const ring = lessonById['scale-ring'].solution.split('function createRing')[0]

// Written the way other people would write them.
const right = {
  'scale-estimate': [
    `const estimate = (o) => {
      const w = (o.people * o.perPerson * o.peak) / 86400, r = w * o.readsPerWrite
      return { writes: Math.ceil(w), reads: Math.ceil(r), out: Math.ceil((r * o.bytes) / 1000000),
        storage: Number(((o.people * o.perPerson * o.bytes * o.days * o.copies) / 1e12).toFixed(1)) }
    }
    const result = estimate({ people: 2000000, perPerson: 5, readsPerWrite: 100, bytes: 1000, peak: 4, days: 365, copies: 3 })`,
    `function estimate({ people, perPerson, readsPerWrite, bytes, peak, days, copies }) {
      const writes = (people / 86400) * perPerson * peak
      const reads = readsPerWrite * writes
      const out = (reads / 1e6) * bytes
      const storage = ((((people * perPerson) / 1e6) * bytes) / 1e6) * days * copies
      return { writes: Math.ceil(writes), reads: Math.ceil(reads), out: Math.ceil(out), storage: Math.round(storage * 10) / 10 }
    }
    const result = estimate({ people: 2000000, perPerson: 5, readsPerWrite: 100, bytes: 1000, peak: 4, days: 365, copies: 3 })`,
    `function estimate({ people, perPerson, readsPerWrite, bytes, peak, days, copies }) {
      const perSecond = peak / 86400
      const writes = people * perPerson * perSecond
      const reads = people * perPerson * readsPerWrite * perSecond
      const out = (people * perPerson * readsPerWrite * bytes * perSecond) / 1e6
      return { writes: Math.ceil(writes), reads: Math.ceil(reads), out: Math.ceil(out),
        storage: +((people * perPerson * bytes * days * copies) / 1e12).toFixed(1) }
    }
    const result = estimate({ people: 2000000, perPerson: 5, readsPerWrite: 100, bytes: 1000, peak: 4, days: 365, copies: 3 })`,
  ],
  'scale-cache': [
    // An async get, a version per key and two maps.
    `function createCache(load, ttl) {
      const values = new Map(), running = new Map(), version = new Map()
      return {
        async get(key, now) {
          const hit = values.get(key)
          if (hit && now < hit.at + ttl) return hit.value
          const busy = running.get(key)
          if (busy && now < busy.at + ttl) return busy.job
          const v = version.get(key) || 0
          const mine = { at: now }
          running.set(key, mine)
          mine.job = (async () => {
            try {
              const value = await load(key)
              if ((version.get(key) || 0) === v) values.set(key, { value, at: now })
              return value
            } finally {
              if (running.get(key) === mine) running.delete(key)
            }
          })()
          return mine.job
        },
        drop(key) {
          version.set(key, (version.get(key) || 0) + 1)
          values.delete(key)
          running.delete(key)
        },
      }
    }`,
    // Marks a failed item as expired and leaves it in the map.
    `const createCache = (load, ttl) => {
      const items = {}
      return {
        get(key, now) {
          let item = items[key]
          if (!item || item.failed || now - item.at >= ttl) {
            const fresh = { at: now }
            fresh.value = load(key).catch((e) => { fresh.failed = true; throw e })
            items[key] = item = fresh
          }
          return item.value
        },
        drop(key) { delete items[key] },
      }
    }`,
  ],
  'scale-ring': [
    // Binary search.
    ring +
      `function createRing(servers, points, hash) {
      const ring = servers
        .flatMap((s) => Array.from({ length: points }, (_, i) => [hash(s + '#' + i), s]))
        .sort(([a], [b]) => a - b)
      return (key) => {
        const h = hash(key)
        let low = 0, high = ring.length
        while (low < high) {
          const mid = (low + high) >> 1
          if (ring[mid][0] < h) low = mid + 1
          else high = mid
        }
        return ring[low % ring.length][1]
      }
    }`,
    // The smallest distance clockwise, without sorting.
    ring +
      `function createRing(servers, points, hash) {
      return (key) => {
        const h = hash(key)
        let best, far = Infinity
        for (const s of servers) for (let i = 0; i < points; i++) {
          const p = hash(s + '#' + i)
          const d = p >= h ? p - h : p - h + 2 ** 32
          if (d < far) { far = d; best = s }
        }
        return best
      }
    }`,
  ],
  'scale-queue': [
    `async function receive({ id, attempt }, { run, done, dead, tries }) {
      if (!done.has(id)) {
        try { await run({ id, attempt }); done.add(id) }
        catch (error) {
          const last = attempt >= tries || error.permanent === true
          if (!last) return 'retry'
          dead.push({ id, reason: error.message })
        }
      }
      return 'ack'
    }`,
    `const receive = (m, o) => {
      if (o.done.has(m.id)) return Promise.resolve('ack')
      return o.run(m).then(() => { o.done.add(m.id); return 'ack' }, (e) => {
        if (e.permanent || m.attempt >= o.tries) { o.dead.push({ id: m.id, reason: e.message }); return 'ack' }
        return 'retry'
      })
    }`,
  ],
  'scale-limit': [
    // Stores the moment when the bucket will be full again.
    `function createLimiter(size, perSecond) {
      const full = {}
      return (caller, cost, now) => {
        const at = Math.max(full[caller] ?? now, now)
        const tokens = size - ((at - now) / 1000) * perSecond
        if (tokens < cost) return { ok: false, wait: Math.ceil((cost - tokens) / perSecond) }
        full[caller] = at + (cost / perSecond) * 1000
        return { ok: true, wait: 0 }
      }
    }`,
    // Leaves the bucket alone when it refuses.
    `function createLimiter(size, perSecond) {
      const buckets = new Map()
      return (caller, cost, now) => {
        const b = buckets.get(caller) || { t: size, at: now }
        const t = Math.min(size, b.t + ((now - b.at) * perSecond) / 1000)
        if (t < cost) return { ok: false, wait: Math.ceil((cost - t) / perSecond) }
        buckets.set(caller, { t: t - cost, at: now })
        return { ok: true, wait: 0 }
      }
    }`,
  ],
  'api-route': [
    `const tasks = { 7: { id: 7, title: 'Ship' } }
    function handle({ method, path }) {
      const [empty, name, id, ...more] = path.split('/')
      if (empty !== '' || name !== 'tasks' || !id || more.length) return { status: 404 }
      if (method !== 'GET') return { status: 405, headers: { Allow: 'GET' } }
      return id in tasks ? { status: 200, body: tasks[id] } : { status: 404 }
    }`,
  ],
  'api-idempotent': [
    `function once(charge) {
      const saved = {}
      return (key, amount) => (saved[key] ??= charge(amount).catch((e) => { delete saved[key]; throw e }))
    }`,
  ],
  'api-cursor': [
    `function page(posts, limit, after = Infinity) {
      const found = [...posts].sort((a, b) => b.id - a.id).filter((p) => p.id < after).slice(0, limit + 1)
      const more = found.length > limit
      if (more) found.pop()
      return { items: found, next: more ? found[found.length - 1].id : null }
    }`,
  ],
  'api-limit': [
    `function limiter(size, perSecond) {
      const full = new Map()
      return (caller, now) => {
        const at = Math.max(full.get(caller) ?? 0, now) + 1000 / perSecond
        if (at - now > (size * 1000) / perSecond) return false
        full.set(caller, at)
        return true
      }
    }`,
  ],
}

// Each one is a mistake people make. The check that catches it is named.
const wrong = [
  ['scale-estimate', '(daily * peak) / 86400', 'daily / 86400', 'Writes include the peak'],
  ['scale-estimate', 'writes * readsPerWrite', 'Math.ceil(writes) * readsPerWrite', 'Reads are rounded'],
  ['scale-estimate', '(reads * bytes) / 1e6', '(reads * bytes) / 1024 ** 2', 'Bandwidth'],
  ['scale-estimate', 'bytes * days * copies', 'bytes * days * copies * peak', 'Storage counts'],
  ['scale-estimate', 'bytes * days * copies', 'bytes * days', 'Storage counts'],
  ['scale-cache', 'now - known.at < ttl', 'now - known.at <= ttl', 'Reuses a fresh value'],
  ['scale-cache', 'if (items.get(key) === item) items.delete(key)', '', 'A failed load isn’t kept'],
  [
    'scale-cache',
    'if (items.get(key) === item) items.delete(key)',
    'items.delete(key)',
    'An old load that fails leaves the newer one alone',
  ],
  ['scale-ring', 'point.at >= at', 'point.at > at', 'A key exactly on a point'],
  ['scale-ring', ' ?? ring[0]', ' ?? ring.at(-1)', 'Wraps around'],
  ['scale-ring', 'a.at - b.at', 'String(a.at).localeCompare(String(b.at))', 'Sorts points as numbers'],
  ['scale-ring', "server + '#' + i", 'server', null],
  ['scale-queue', "if (done.has(message.id)) return 'ack'", '', 'A repeat does no work'],
  ['scale-queue', 'message.attempt < tries', 'message.attempt <= tries', 'The last try'],
  ['scale-queue', ' && !error.permanent', '', 'A permanent error'],
  ['scale-queue', 'dead.push(', 'done.add(message.id); dead.push(', 'A dead letter can be sent again'],
  ['scale-limit', 'ok ? tokens - cost : tokens', 'tokens - cost', 'A refused call takes no tokens'],
  ['scale-limit', 'Math.min(size, last.tokens + back)', 'last.tokens + back', 'Never saves up'],
  ['scale-limit', 'Math.min(size, last.tokens + back)', 'size', null],
  ['scale-limit', 'last.tokens + back', 'last.tokens + Math.floor(back)', 'Counts partly refilled'],
  ['scale-limit', 'cost - tokens) / perSecond', 'cost - tokens)', 'Says how long to wait'],
  ['api-cursor', 'post.id < after', 'post.id <= after', 'Continues after the cursor'],
  ['api-cursor', 'rest.length > limit', 'items.length === limit', 'An exact fit'],
  [
    'api-idempotent',
    'saved.set(key, work)',
    'work.then(() => saved.set(key, work), () => {})',
    'Two calls at once',
  ],
  ['api-order', 'store.saved[key] = { status: 201, body }', '', null],
]

// [round, words that must be there, the value they claim, the calculation, allowed difference]
const day = 86400
const sums = [
  ['scale-links', 'about 12 a second', 12, 1e6 / day, 0.5],
  ['scale-links', 'about 1,200 a second', 1200, 1e8 / day, 50],
  ['scale-links', 'about four minutes of trouble a month', 4, 30 * 24 * 60 * 0.0001, 0.5],
  ['scale-links', 'about 3.5 trillion codes', 3.5e12, 62 ** 7, 5e10],
  ['scale-links', 'one try in 1,900', 1900, 62 ** 7 / (1e6 * 365 * 5), 50],
  ['scale-notify', 'about 230 a second', 230, 20e6 / day, 2],
  ['scale-notify', 'more than 8,000 a second', 8000, 5e6 / 600, 400],
  ['scale-notify', '1.8 terabytes for 90 days', 1.8e12, 20e6 * 1000 * 90, 1],
  ['scale-feed', 'about 4,600 a second', 4600, (2e6 * 200) / day, 50],
  ['scale-feed', 'over three and a half minutes', 3.5, 5e6 / 23000 / 60, 0.15],
  ['scale-feed', 'about 400 gigabytes', 400e9, 800 * 50 * 1e7, 1],
  ['scale-feed', '1.8 million scores a second', 1.8e6, 300 * 6000, 1],
  ['scale-tickets', '250,000 requests a second', 250000, 5e5 / 2, 1],
  ['scale-tickets', '50,000 small requests a second', 50000, 5e5 / 10, 1],
  ['scale-tickets', '500 people a minute', 500, 2000 / 4, 1],
  ['scale-models', '23 a second, or about 93', 93, (4 * 2e6) / day, 0.5],
  ['scale-models', 'about 17 million input tokens a minute', 17e6, ((4 * 2e6) / day) * 60 * 3000, 5e5],
  ['scale-models', 'costs $0.0045', 0.0045, (3000 * 1 + 300 * 5) / 1e6, 1e-9],
  ['scale-models', 'a day costs $9,000', 9000, (2e6 * (3000 + 300 * 5)) / 1e6, 1e-6],
  ['scale-models', 'about $5,400', 5400, (2e6 * (1000 + 2000 * 0.1 + 300 * 5)) / 1e6, 1e-6],
  ['scale-models', 'about 560 are open', 560, ((4 * 2e6) / day) * 6, 10],
  ['scale-models', 'about 3 points', 3, 196 * Math.sqrt((0.91 * 0.09) / 400), 0.3],
  ['scale-models', '5,000 hours a day, to save $4,500', 5000, ((0.6 - 0.45) * 2e6) / 60, 1e-6],
  ['scale-ledger', 'roughly 3 terabytes in seven years', 3e12, 6e6 * 200 * 365 * 7, 1e11],
  ['scale-ledger', 'the limit is 200 a second', 200, 1000 / 5, 1e-9],
]

const run = async () => {
  let others = 0
  for (const u of ['scale', 'backend'])
    for (const l of byUnit[u].lessons.filter((l) => l.tests)) {
      assert.deepEqual(await failed(l.id, l.solution), [], l.id + ' solution')
      assert.ok((await failed(l.id, l.starter)).length, l.id + ' accepts its starter')
    }
  for (const [id, list] of Object.entries(right))
    for (const [i, code] of list.entries()) {
      assert.deepEqual(await failed(id, code), [], id + ' refuses right answer ' + (i + 1))
      others++
    }
  for (const [id, find, replace, label] of wrong) {
    const { solution } = lessonById[id]
    assert.ok(solution.includes(find), id + ' solution changed: ' + find)
    const misses = await failed(id, solution.replace(find, replace))
    assert.ok(misses.length, id + ' accepts: ' + replace)
    if (label)
      assert.ok(
        misses.some((m) => m.startsWith(label)),
        id + ': ' + misses,
      )
  }
  for (const [id, words, claim, value, slack] of sums) {
    assert.ok(
      lessonById[id].prompts.some((p) => p.model.includes(words)),
      id + ' no longer says: ' + words,
    )
    assert.ok(Math.abs(claim - value) <= slack, id + ': ' + words + ', but it’s ' + value)
  }
  console.log('PASS', others, 'other right answers and', wrong.length, 'mistakes,', sums.length, 'sums')
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
