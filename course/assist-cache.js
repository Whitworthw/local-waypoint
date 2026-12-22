const code = (s) => s.raw[0].slice(1)

export default {
  id: 'cache',
  title: 'Cache in front of a slow service',
  level: 3,
  minutes: 40,
  about: 'Prices and stock come from a slow service. A cache helps, until it serves the wrong thing.',
  skills: ['Async code', 'Caching', 'Large input'],
  files: {
    'README.md': code`
# Product cache

Keeps answers of a slow product service in memory for a while.

- src/cache.js is a small cache with a size limit and an expiry time.
- src/keys.js builds the key for a request.
- src/catalog.js asks the cache first and the service second.

## Rules

- cache.get returns undefined when there is no fresh value. Everything else is a real value, also 0, false, an empty text and null. The service answers null for a product that doesn't exist.
- A value expires a fixed time after it was saved. Reading it doesn't make it live longer.
- When the cache is full, the value that was used longest ago goes first. Reading counts as using.
- Prices depend on the customer group. One group must never see the price of another.
- The store can be anything that works like a Map. Tests pass one that counts steps.
`,
    'src/cache.js': code`
export function createCache({ max = 100, ttl = 60000, now = Date.now, store = new Map() } = {}) {
  let tick = 0

  function evict() {
    let oldest = null
    for (const [key, entry] of store) {
      if (oldest === null || entry.used < store.get(oldest).used) oldest = key
    }
    store.delete(oldest)
  }

  return {
    get(key) {
      const entry = store.get(key)
      if (!entry) return undefined
      if (now() >= entry.expires) {
        store.delete(key)
        return undefined
      }
      entry.used = ++tick
      return entry.value
    },
    set(key, value) {
      if (!store.has(key) && store.size >= max) evict()
      store.set(key, { value, expires: now() + ttl, used: ++tick })
    },
  }
}
`,
    'src/keys.js': code`
// The parts of a request that change its answer.
export const priceKey = (id, group) => 'price:' + group + ':' + id
export const stockKey = (id) => 'stock:' + id
`,
    'src/catalog.js': code`
import { priceKey, stockKey } from './keys.js'

// "service" has price(id, group) and stock(id). Both return a promise.
export function createCatalog(service, cache) {
  async function cached(key, load) {
    const hit = cache.get(key)
    if (hit) return hit
    const value = await load()
    cache.set(key, value)
    return value
  }

  return {
    price: (id, group) => cached(priceKey(id, group), () => service.price(id, group)),
    stock: (id) => cached(stockKey(id), () => service.stock(id)),
  }
}
`,
    'tests/catalog.test.js': code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'
import { createCatalog } from '../src/catalog.js'

test('asks the service once and then uses the cache', async () => {
  let calls = 0
  const catalog = createCatalog({ price: async () => { calls++; return 1250 } }, createCache())
  expect(await catalog.price('lamp', 'retail')).toBe(1250)
  expect(await catalog.price('lamp', 'retail')).toBe(1250)
  expect(calls).toBe(1)
})

test('a value expires', () => {
  let time = 0
  const cache = createCache({ ttl: 50, now: () => time })
  cache.set('a', 1)
  time = 30
  cache.set('b', 2)
  time = 50
  expect(cache.get('a')).toBeUndefined()
  expect(cache.get('b')).toBe(2)
})

test('a full cache drops the oldest value', () => {
  const cache = createCache({ max: 2 })
  cache.set('a', 1)
  cache.set('b', 2)
  cache.set('c', 3)
  expect(cache.get('a')).toBeUndefined()
  expect(cache.get('c')).toBe(3)
})
`,
  },
  starter: code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'
import { createCatalog } from '../src/catalog.js'

test('my check', async () => {
  const cache = createCache({ max: 2 })
})
`,
  stages: [
    {
      id: 'read',
      kind: 'question',
      title: 'Get to know the code',
      look: ['src/cache.js'],
      ask: 'A cache has a `ttl` of 50. A value is saved at time 0 and read at 40. What does a read at 60 return?',
      options: [
        'undefined',
        'The value, because the read at 40 renewed it',
        'null',
        'The value, because nothing else pushed it out',
      ],
      right: 0,
      why: '`get` updates `used`, but not `expires`. The value expires 50 after it was saved, however often it’s read.',
      requests: [
        {
          id: 'ask-ttl',
          style: 'explain',
          text: 'Does reading a value make it live longer?',
          reply:
            'Yes. get() updates the entry on each read, so a value that is read often stays in the cache and doesn’t expire. That’s usual for this kind of cache.',
          claim:
            'The assistant said that reading makes a value live longer. `get` only updates `used`, which decides what is dropped when the cache is full. The expiry stays.',
        },
      ],
    },
    {
      id: 'zero',
      kind: 'build',
      title: 'Cache a stock of zero',
      look: ['src/catalog.js'],
      brief:
        'The service is under heavy load. Half of the requests ask for the stock of sold-out products, again and again.',
      wants: [
        'Every real value is cached, as the README defines it.',
        'A value that isn’t in the cache is still loaded.',
      ],
      tests: {
        'tests/zero.test.js': code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'
import { createCatalog } from '../src/catalog.js'

test('a stock of zero is cached', async () => {
  let calls = 0
  const catalog = createCatalog({ stock: async () => { calls++; return 0 } }, createCache())
  expect(await catalog.stock('lamp')).toBe(0)
  expect(await catalog.stock('lamp')).toBe(0)
  expect(calls).toBe(1)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'
import { createCatalog } from '../src/catalog.js'

test('a product that does not exist is cached too', async () => {
  let calls = 0
  const catalog = createCatalog({ stock: async () => { calls++; return null } }, createCache())
  expect(await catalog.stock('ghost')).toBeNull()
  expect(await catalog.stock('ghost')).toBeNull()
  expect(calls).toBe(1)
})
`,
      requests: [
        {
          id: 'explain',
          style: 'explain',
          text: 'Which values does cached() load again although they’re in the cache?',
          reply:
            'All values that count as false in an if: 0, false, an empty text and null. The line “if (hit)” can’t tell them from undefined, which is what the cache returns when it has nothing.',
        },
        {
          id: 'precise',
          style: 'precise',
          text: 'In cached, the check if (hit) skips 0. Change it so that a stock of 0 counts as a hit.',
          reply:
            'Fixed with one small change. The check now asks if there is a value at all, so 0 counts as a hit.',
          patch: [['src/catalog.js', `if (hit) return hit`, `if (hit != null) return hit`]],
          flaw: {
            title: 'It treats null as “not in the cache”',
            where: 'src/catalog.js, hit != null',
            why: '`!= null` is false for both undefined and null. The service answers null for a product that doesn’t exist, so each request for such a product still goes to the service. The README says that only undefined means “nothing there”. Your request spoke about 0 only.',
            checks: ['a product that does not exist is cached too'],
            habit:
              'When a check decides about empty values, go through 0, false, an empty text, null and undefined one by one.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'In cached, only undefined means that the value isn’t in the cache. Every other value is a hit, also 0, false and null.',
          reply: 'Done. The check compares with undefined, exactly as the README describes it.',
          patch: [['src/catalog.js', `if (hit) return hit`, `if (hit !== undefined) return hit`]],
        },
        {
          id: 'loose',
          style: 'vague',
          fails: true,
          text: 'The service gets too many stock requests. Reduce them.',
          reply:
            'I raised the default expiry from one minute to ten minutes, so each value is loaded less often.',
          patch: [['src/cache.js', `ttl = 60000`, `ttl = 600000`]],
        },
      ],
    },
    {
      id: 'share',
      kind: 'build',
      title: 'Load each value once',
      look: ['src/catalog.js', 'src/keys.js'],
      brief:
        'When a popular price expires, 500 requests arrive before the service has answered the first one. All 500 go to the service. Requests that come in while a value is loading should share that load.',
      wants: [
        'Requests for the same value at the same time lead to one call.',
        'A failed load isn’t remembered.',
        'The README’s rules still hold.',
      ],
      tests: {
        'tests/share.test.js': code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'
import { createCatalog } from '../src/catalog.js'

test('requests at the same time share one call', async () => {
  let calls = 0
  const service = { price: async (id) => { calls++; return id.length * 100 } }
  const catalog = createCatalog(service, createCache())
  const prices = await Promise.all([
    catalog.price('lamp', 'retail'), catalog.price('lamp', 'retail'), catalog.price('chair', 'retail'),
  ])
  expect(prices).toEqual([400, 400, 500])
  expect(calls).toBe(2)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'
import { createCatalog } from '../src/catalog.js'

test('tries again after a load has failed', async () => {
  let calls = 0
  const service = { price: async () => { if (++calls === 1) throw new Error('busy'); return 900 } }
  const catalog = createCatalog(service, createCache())
  await expect(catalog.price('lamp', 'retail')).rejects.toThrow('busy')
  expect(await catalog.price('lamp', 'retail')).toBe(900)
})

test('two customer groups never share a price', async () => {
  const service = { price: async (id, group) => (group === 'trade' ? 700 : 900) }
  const catalog = createCatalog(service, createCache())
  const prices = await Promise.all([catalog.price('lamp', 'trade'), catalog.price('lamp', 'retail')])
  expect(prices).toEqual([700, 900])
})
`,
      requests: [
        {
          id: 'limits',
          style: 'limits',
          text: 'In createCatalog, keep a Map of loads that are running, by cache key. If one is running for a key, return its promise. Remove it when the value has arrived.',
          reply:
            'Done. Running loads are kept by the same key as the cache, so prices of different groups stay apart. When a value arrives, it goes into the cache and the entry leaves the Map.',
          patch: [
            [
              'src/catalog.js',
              `  async function cached(key, load) {`,
              `  const running = new Map()

  async function cached(key, load) {`,
            ],
            [
              'src/catalog.js',
              `    const value = await load()
    cache.set(key, value)
    return value
  }`,
              `    if (running.has(key)) return running.get(key)
    const promise = load().then((value) => {
      cache.set(key, value)
      running.delete(key)
      return value
    })
    running.set(key, promise)
    return promise
  }`,
            ],
          ],
          flaw: {
            title: 'One failure stays forever',
            where: 'src/catalog.js, running.delete(key) inside then',
            why: 'The entry is only removed when the load works. If the service fails once, the rejected promise stays in the Map. Every later request for that price gets the old error, until the app restarts. Use `finally` to clean up in both cases. Your request said “when the value has arrived”, and the assistant took it at its word.',
            checks: ['tries again after a load has failed'],
            habit:
              'For every cleanup, ask if it also runs after an error. Look for `finally`, or for what is missing without it.',
          },
        },
        {
          id: 'loose',
          style: 'vague',
          text: 'Make sure we don’t send the same request twice at the same time.',
          reply:
            'price() now remembers the running request for a product, and later calls wait for the same promise. A finally block clears it, so errors aren’t kept.',
          patch: [
            [
              'src/catalog.js',
              `  return {
    price: (id, group) => cached(priceKey(id, group), () => service.price(id, group)),`,
              `  const running = new Map()
  function price(id, group) {
    if (!running.has(id)) {
      const load = cached(priceKey(id, group), () => service.price(id, group))
      running.set(id, load.finally(() => running.delete(id)))
    }
    return running.get(id)
  }

  return {
    price,`,
            ],
          ],
          flaw: {
            title: 'It mixes up customer groups',
            where: 'src/catalog.js, running.has(id)',
            why: 'The Map uses the product id alone. If a trade customer and a retail customer ask for the same lamp at the same time, the second one gets the price of the first. The cache itself is right, because `priceKey` includes the group. Whatever shares results has to use the full key.',
            checks: ['two customer groups never share a price'],
            habit:
              'When results are shared, list everything the answer depends on, and check that all of it is in the key.',
          },
        },
        {
          id: 'both',
          style: 'precise',
          sound: true,
          text: 'In cached, share a running load by its cache key. Clear it when the load is over, whether it worked or failed.',
          reply:
            'Done. The Map uses the full cache key, so groups stay apart. A finally block removes the entry after a success and after an error, so the next request can try again.',
          patch: [
            [
              'src/catalog.js',
              `  async function cached(key, load) {`,
              `  const running = new Map()

  async function loadInto(key, load) {
    try {
      const value = await load()
      cache.set(key, value)
      return value
    } finally {
      running.delete(key)
    }
  }

  async function cached(key, load) {`,
            ],
            [
              'src/catalog.js',
              `    const value = await load()
    cache.set(key, value)
    return value
  }

  return {`,
              `    if (!running.has(key)) running.set(key, loadInto(key, load))
    return running.get(key)
  }

  return {`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'Why doesn’t the cache itself stop 500 calls at the same time?',
          reply:
            'The cache gets its value only after the service has answered. Until then every request finds nothing and starts a load of its own. To share the work, you have to remember the promise, not just the value.',
        },
      ],
    },
    {
      id: 'large',
      kind: 'build',
      title: 'Make room faster',
      look: ['src/cache.js'],
      brief:
        'The cache now holds 200,000 values. When it’s full, every new value looks through all the others to find the one that was used longest ago.',
      wants: [
        'Making room takes a fixed number of steps.',
        'What is dropped, and when a value expires, stays the same.',
      ],
      tests: {
        'tests/large.test.js': code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'

let steps = 0
function* count(list) {
  for (const x of list) { steps++; yield x }
}
class CountingMap extends Map {
  [Symbol.iterator]() { return count(super.entries()) }
  entries() { return count(super.entries()) }
  keys() { return count(super.keys()) }
  values() { return count(super.values()) }
  forEach(f) { for (const [k, v] of this) f(v, k, this) }
}

test('a full cache makes room in a few steps', () => {
  const cache = createCache({ max: 1000, store: new CountingMap() })
  for (let i = 0; i < 3000; i++) cache.set('key-' + i, i)
  expect(cache.get('key-1999')).toBeUndefined()
  expect(cache.get('key-2000')).toBe(2000)
  expect(steps).toBeLessThan(10000)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'

test('a value that was just read stays', () => {
  const cache = createCache({ max: 2 })
  cache.set('a', 1)
  cache.set('b', 2)
  cache.get('a')
  cache.set('c', 3)
  expect(cache.get('a')).toBe(1)
  expect(cache.get('b')).toBeUndefined()
})

test('reading does not make a value live longer', () => {
  let time = 0
  const cache = createCache({ ttl: 50, now: () => time })
  cache.set('a', 1)
  time = 40
  cache.get('a')
  time = 60
  expect(cache.get('a')).toBeUndefined()
})
`,
      requests: [
        {
          id: 'loose',
          style: 'vague',
          text: 'evict() is slow when the cache is large. Make it fast.',
          reply:
            'A Map keeps its keys in the order in which they were added, so the first key is always the oldest. evict() now removes that one, and the counter isn’t needed anymore. That’s one step, whatever the size.',
          patch: [
            [
              'src/cache.js',
              `  let tick = 0

  function evict() {
    let oldest = null
    for (const [key, entry] of store) {
      if (oldest === null || entry.used < store.get(oldest).used) oldest = key
    }
    store.delete(oldest)
  }`,
              `  function evict() {
    store.delete(store.keys().next().value)
  }`,
            ],
            [
              'src/cache.js',
              `      entry.used = ++tick
`,
              ``,
            ],
            ['src/cache.js', `, used: ++tick }`, ` }`],
          ],
          flaw: {
            title: 'It forgets that reading counts as using',
            where: 'src/cache.js, evict and get',
            why: 'The first key is the one that was added first, which isn’t the one that was used longest ago. A popular value that was saved early now gets dropped first. The answer said “oldest” and quietly changed what that means. To keep the rule, `get` has to move the key to the end of the Map.',
            checks: ['a value that was just read stays'],
            habit:
              'After a change for speed, compare what a word like “oldest” meant before and what it means now.',
          },
        },
        {
          id: 'precise',
          style: 'precise',
          text: 'Use the order of the Map. Move a key to the end whenever it’s read or saved, and drop the first key when the cache is full.',
          reply:
            'Done. A small touch function saves the entry again at the end of the Map, and both get and set use it. The first key is now always the one that was used longest ago.',
          patch: [
            [
              'src/cache.js',
              `  let tick = 0

  function evict() {
    let oldest = null
    for (const [key, entry] of store) {
      if (oldest === null || entry.used < store.get(oldest).used) oldest = key
    }
    store.delete(oldest)
  }`,
              `  function touch(key, value) {
    store.delete(key)
    store.set(key, { value, expires: now() + ttl })
  }`,
            ],
            [
              'src/cache.js',
              `      entry.used = ++tick
      return`,
              `      touch(key, entry.value)
      return`,
            ],
            [
              'src/cache.js',
              `      if (!store.has(key) && store.size >= max) evict()
      store.set(key, { value, expires: now() + ttl, used: ++tick })`,
              `      if (!store.has(key) && store.size >= max) store.delete(store.keys().next().value)
      touch(key, value)`,
            ],
          ],
          flaw: {
            title: 'Reading now renews the expiry',
            where: 'src/cache.js, touch called from get',
            why: '`touch` writes a new expiry time, and `get` calls it. A price that is read once a minute would never expire, so customers could see last week’s price. The README rules that out. Move the same entry to the end and leave its `expires` as it was.',
            checks: ['reading does not make a value live longer'],
            habit:
              'When two functions start to share a helper, check that both really want everything it does.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'Use the order of the Map: on a read, move the same entry to the end without a new expiry. On a save, delete the key first. When the cache is full, drop the first key.',
          reply:
            'Done. get puts the same entry back at the end, so its expiry stays. set removes the key first, so a value that is saved again also moves to the end. Making room takes one step.',
          patch: [
            [
              'src/cache.js',
              `  let tick = 0

  function evict() {
    let oldest = null
    for (const [key, entry] of store) {
      if (oldest === null || entry.used < store.get(oldest).used) oldest = key
    }
    store.delete(oldest)
  }

`,
              `  // A Map keeps its order, so the first key is the one that was used longest ago.
`,
            ],
            [
              'src/cache.js',
              `      entry.used = ++tick
`,
              `      store.delete(key)
      store.set(key, entry)
`,
            ],
            [
              'src/cache.js',
              `      if (!store.has(key) && store.size >= max) evict()
      store.set(key, { value, expires: now() + ttl, used: ++tick })`,
              `      store.delete(key)
      if (store.size >= max) store.delete(store.keys().next().value)
      store.set(key, { value, expires: now() + ttl })`,
            ],
          ],
        },
        {
          id: 'tests',
          style: 'tests',
          text: 'Which rules of the README about dropping and expiring have no test yet? Add one for each.',
          reply:
            'Two rules had none: reading counts as using, and reading doesn’t renew the expiry. Both tests pass with the slow version, so they show if a faster one behaves differently.',
          patch: [
            [
              'tests/rules.test.js',
              null,
              code`
import { test, expect } from 'vitest'
import { createCache } from '../src/cache.js'

test('reading counts as using', () => {
  const cache = createCache({ max: 2 })
  cache.set('old', 1)
  cache.set('new', 2)
  cache.get('old')
  cache.set('newest', 3)
  expect(cache.get('old')).toBe(1)
})

test('reading does not renew the expiry', () => {
  let time = 0
  const cache = createCache({ ttl: 10, now: () => time })
  cache.set('a', 1)
  time = 9
  cache.get('a')
  time = 11
  expect(cache.get('a')).toBeUndefined()
})
`,
            ],
          ],
        },
      ],
    },
    {
      id: 'trade',
      kind: 'talk',
      title: 'Explain a trade-off',
      ask: 'The shop now runs on ten servers, each with its own cache in memory. Prices sometimes differ from page to page. Would you move to one shared cache?',
      points: [
        'With ten caches, each server can hold a different price until its own copy expires.',
        'A shared cache gives all servers the same answer and cuts the calls to the service.',
        'It also adds a network trip to each read and one more system that can fail. Decide what happens when it’s down.',
        'First ask how old a price may be. A shorter expiry, or a message when a price changes, may be enough.',
      ],
      sample:
        'I’d first ask how old a price may be. If a minute is fine, a short expiry may be enough. If customers notice the differences, I’d use one shared cache, so that all servers agree and the service gets fewer calls. The cost is a network trip for each read and a new system that can fail. In that case I’d go to the service directly, with a limit on the load. At checkout I’d always read the current price.',
    },
  ],
}
