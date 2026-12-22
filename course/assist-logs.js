const code = (s) => s.raw[0].slice(1)

export default {
  id: 'logs',
  title: 'Access log report',
  level: 1,
  minutes: 30,
  about: 'A script that reads server logs and says how the API is doing.',
  skills: ['Bug fix', 'Feature', 'Large input'],
  files: {
    'README.md': code`
# Access log report

Reads the access log of a small API and sums it up. A line looks like this:

    2026-11-03T09:14:07Z GET /orders/42?full=1 200 38ms

- src/parse.js turns lines into entries.
- src/stats.js has the calculations.
- src/report.js puts the report together.

## Rules

- The log comes from three servers. Lines can be out of order.
- An error is a status of 500 or above. A 404 is the caller's mistake, not ours.
- A percentile uses the nearest rank: the smallest value that at least p percent of all values don't exceed. For the values 1 to 20, p95 is 19.
- If two minutes are equally busy, the earlier one wins.
- Query strings are dropped. A line that can't be read is counted, not thrown away silently.
`,
    'src/parse.js': code`
const shape = /^(\S+) ([A-Z]+) (\S+) (\d{3}) (\d+)ms$/

// Returns { at, method, path, status, ms }, or null for a line that can't be read.
export function parseLine(line) {
  const found = shape.exec(line.trim())
  if (!found) return null
  const [, at, method, url, status, ms] = found
  return { at, method, path: url.split('?')[0], status: Number(status), ms: Number(ms) }
}

export function parseLog(text) {
  const entries = []
  let unread = 0
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    const entry = parseLine(line)
    if (entry) entries.push(entry)
    else unread++
  }
  return { entries, unread }
}
`,
    'src/stats.js': code`
export function percentile(values, p) {
  if (!values.length) return null
  const sorted = [...values].sort()
  const rank = Math.ceil((p / 100) * sorted.length)
  return sorted[Math.max(rank, 1) - 1]
}

export function errorCount(entries) {
  return entries.filter((e) => e.status >= 500).length
}

// The minute with the most requests, as { minute, count }.
export function busiestMinute(entries) {
  let best = null
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    const count = entries.filter((e) => e.at.slice(0, 16) === minute).length
    if (!best || count > best.count || (count === best.count && minute < best.minute)) {
      best = { minute, count }
    }
  }
  return best
}
`,
    'src/report.js': code`
import { parseLog } from './parse.js'
import { busiestMinute, errorCount, percentile } from './stats.js'

export function report(text) {
  const { entries, unread } = parseLog(text)
  return {
    requests: entries.length,
    unread,
    errors: errorCount(entries),
    p95: percentile(entries.map((e) => e.ms), 95),
    busiest: busiestMinute(entries),
  }
}
`,
    'tests/report.test.js': code`
import { test, expect } from 'vitest'
import { report } from '../src/report.js'
import { busiestMinute } from '../src/stats.js'

const log = [
  '2026-11-03T09:14:07Z GET /orders/42?full=1 200 38ms',
  '2026-11-03T09:14:09Z GET /orders/77 404 12ms',
  'server restarted',
  '2026-11-03T09:15:01Z POST /orders 500 91ms',
  '',
].join('\n')

test('counts requests, errors and lines it could not read', () => {
  const r = report(log)
  expect(r.requests).toBe(3)
  expect(r.unread).toBe(1)
  expect(r.errors).toBe(1)
})

test('finds the busiest minute', () => {
  expect(report(log).busiest).toEqual({ minute: '2026-11-03T09:14', count: 2 })
  expect(busiestMinute([])).toBeNull()
})
`,
  },
  starter: code`
import { test, expect } from 'vitest'
import { percentile, busiestMinute } from '../src/stats.js'

test('my check', () => {
  const values = [4, 1, 3, 2]
})
`,
  stages: [
    {
      id: 'read',
      kind: 'question',
      title: 'Get to know the code',
      look: ['src/parse.js', 'src/report.js'],
      ask: 'The log has this line: `2026-11-03T09:14:07Z GET /health 200 0.8ms`. What happens to it?',
      options: [
        'It counts as unread, and the report goes on',
        'It becomes an entry with 0.8 ms',
        'It becomes an entry with 0 ms',
        'The script stops with an error',
      ],
      right: 0,
      why: 'The pattern wants whole digits before `ms`, so `0.8ms` doesn’t match. `parseLine` returns null and `parseLog` adds one to `unread`.',
      requests: [
        {
          id: 'ask-line',
          style: 'explain',
          text: 'What does parseLine do with a duration such as 0.8ms?',
          reply:
            'The pattern accepts whole digits only for the duration. A value with a decimal point doesn’t match, so parseLine returns null and the line lands in the unread count.',
        },
      ],
    },
    {
      id: 'p95',
      kind: 'build',
      title: 'Fix the percentile',
      look: ['src/stats.js'],
      brief:
        'The report says that p95 is 91 ms, but a colleague saw several requests of more than 100 ms in the log.',
      wants: [
        'percentile returns the nearest rank, as the README explains.',
        'The list that is passed in stays in its order.',
      ],
      tests: {
        'tests/percentile.test.js': code`
import { test, expect } from 'vitest'
import { percentile } from '../src/stats.js'

test('p95 of values with two and three digits', () => {
  expect(percentile([91, 120, 38], 95)).toBe(120)
})

test('has no percentile for an empty list', () => {
  expect(percentile([], 95)).toBeNull()
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { percentile } from '../src/stats.js'

test('p95 of 1 to 20 is 19', () => {
  expect(percentile(Array.from({ length: 20 }, (_, i) => 20 - i), 95)).toBe(19)
})

test('percentile leaves the list in its order', () => {
  const values = [120, 9, 38]
  percentile(values, 50)
  expect(values).toEqual([120, 9, 38])
})
`,
      requests: [
        {
          id: 'tidy',
          style: 'precise',
          text: 'percentile sorts the numbers as text. Sort them as numbers, and make the function easier to read while you’re there.',
          reply:
            'Good catch, sort() without a function compares text, so 120 came before 38. It now sorts by value. I also simplified the index: it no longer needs the rank and the Math.max around it.',
          patch: [
            [
              'src/stats.js',
              `  const sorted = [...values].sort()
  const rank = Math.ceil((p / 100) * sorted.length)
  return sorted[Math.max(rank, 1) - 1]`,
              `  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.floor((p / 100) * sorted.length)
  return sorted[Math.min(index, sorted.length - 1)]`,
            ],
          ],
          flaw: {
            title: 'The index is off by one',
            where: 'src/stats.js, Math.floor in percentile',
            why: 'Rounding up and subtracting one isn’t the same as rounding down. When p percent of the length is a whole number, the new index is one too high. For 1 to 20, p95 becomes 20 instead of 19. With three values both ways agree, so the visible test can’t tell. The sort was the bug. The index was right before.',
            checks: ['p95 of 1 to 20 is 19'],
            habit:
              'If a patch changes more than the bug needs, check the extra part hardest. The README often has an example you can use.',
          },
        },
        {
          id: 'loose',
          style: 'vague',
          sound: true,
          text: 'p95 is wrong. Find out why and fix it.',
          reply:
            'sort() without a function compares numbers as text, so “120” comes before “38” and “91”. I passed a function that compares by value. Nothing else in percentile had to change.',
          patch: [['src/stats.js', '[...values].sort()', '[...values].sort((a, b) => a - b)']],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'Why does percentile use Math.ceil and then subtract one?',
          reply:
            'Math.ceil gives the rank, counted from one: the first position that covers at least p percent of the values. Arrays count from zero, so the code subtracts one. Math.max keeps p = 0 from giving -1.',
        },
        {
          id: 'tests',
          style: 'tests',
          text: 'Turn the example from the README into a test: for 1 to 20, p95 is 19. Don’t change the code.',
          reply:
            'I added that example as a test in a new file. It uses a mixed order, so it also checks the sort.',
          patch: [
            [
              'tests/nearest-rank.test.js',
              null,
              code`
import { test, expect } from 'vitest'
import { percentile } from '../src/stats.js'

test('uses the nearest rank from the README', () => {
  const values = [20, 3, 11, 1, 19, 7, 5, 14, 2, 16, 9, 4, 18, 6, 12, 8, 17, 10, 15, 13]
  expect(percentile(values, 95)).toBe(19)
})
`,
            ],
          ],
        },
      ],
    },
    {
      id: 'routes',
      kind: 'build',
      title: 'Report each route',
      look: ['src/stats.js', 'src/report.js'],
      brief:
        'Add a function byRoute in src/stats.js. It groups the entries by method and route, so that all orders count as one route.',
      wants: [
        'A path segment made of digits only becomes “:id”.',
        'Each row is { route, requests, errors, p95 }, for example with the route “GET /orders/:id”.',
        'The route with the most requests comes first.',
      ],
      tests: {
        'tests/routes.test.js': code`
import { test, expect } from 'vitest'
import { byRoute } from '../src/stats.js'

const entry = (method, path, status, ms) => ({ at: '2026-11-03T09:14:07Z', method, path, status, ms })

test('groups orders into one route', () => {
  const rows = byRoute([
    entry('POST', '/orders', 200, 80),
    entry('GET', '/orders/42', 200, 38),
    entry('GET', '/orders/77', 500, 110),
  ])
  expect(rows).toEqual([
    { route: 'GET /orders/:id', requests: 2, errors: 1, p95: 110 },
    { route: 'POST /orders', requests: 1, errors: 0, p95: 80 },
  ])
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { byRoute } from '../src/stats.js'

const entry = (path, status = 200) => ({ at: '2026-11-03T09:14:07Z', method: 'GET', path, status, ms: 10 })

test('replaces every number in a path', () => {
  const rows = byRoute([entry('/orders/42/items/7'), entry('/orders/42/items/8')])
  expect(rows.map((r) => r.route)).toEqual(['GET /orders/:id/items/:id'])
})

test('leaves names with digits alone', () => {
  expect(byRoute([entry('/v2/orders')])[0].route).toBe('GET /v2/orders')
})

test('a 404 is not an error of the route', () => {
  expect(byRoute([entry('/orders/9', 404), entry('/orders/8', 503)])[0].errors).toBe(1)
})
`,
      requests: [
        {
          id: 'loose',
          style: 'vague',
          text: 'Add byRoute to stats.js so that the new test passes.',
          reply:
            'byRoute is in place and the test passes. It groups by method and route, counts failed requests, uses percentile for p95 and sorts by the number of requests.',
          patch: [
            [
              'src/stats.js',
              `// The minute with the most requests`,
              `export function byRoute(entries) {
  const groups = new Map()
  for (const e of entries) {
    const path = e.path.split('/').map((s) => (/^\\d+$/.test(s) ? ':id' : s)).join('/')
    const route = e.method + ' ' + path
    if (!groups.has(route)) groups.set(route, [])
    groups.get(route).push(e)
  }
  return [...groups]
    .map(([route, list]) => ({
      route,
      requests: list.length,
      errors: list.filter((e) => e.status >= 400).length,
      p95: percentile(list.map((e) => e.ms), 95),
    }))
    .sort((a, b) => b.requests - a.requests)
}

// The minute with the most requests`,
            ],
          ],
          flaw: {
            title: 'It counts a 404 as an error',
            where: 'src/stats.js, e.status >= 400 in byRoute',
            why: 'The README says that an error is a status of 500 or above. The report would now contradict itself: errorCount follows the rule and byRoute doesn’t. The visible test has no 404, so it stays green. Calling errorCount would have kept the rule in one place.',
            checks: ['a 404 is not an error of the route'],
            habit:
              'Look for a rule that a patch writes a second time. If the project already has a function for it, the patch should call it.',
          },
        },
        {
          id: 'precise',
          style: 'precise',
          text: 'Add byRoute. Use a Map keyed by method and route, replace numbers in the path with :id, and reuse errorCount and percentile.',
          reply:
            'Added. A small helper builds the route name, and byRoute reuses errorCount and percentile, so the rules stay in one place. The rows are sorted by requests.',
          patch: [
            [
              'src/stats.js',
              `// The minute with the most requests`,
              `const routeOf = (e) => e.method + ' ' + e.path.replace(/\\/\\d+(?=\\/|$)/, '/:id')

export function byRoute(entries) {
  const groups = new Map()
  for (const e of entries) {
    const route = routeOf(e)
    if (!groups.has(route)) groups.set(route, [])
    groups.get(route).push(e)
  }
  return [...groups]
    .map(([route, list]) => ({
      route,
      requests: list.length,
      errors: errorCount(list),
      p95: percentile(list.map((e) => e.ms), 95),
    }))
    .sort((a, b) => b.requests - a.requests)
}

// The minute with the most requests`,
            ],
          ],
          flaw: {
            title: 'It replaces only the first number',
            where: 'src/stats.js, the pattern in routeOf',
            why: 'The pattern has no `g` flag, so replace stops after one match. The path /orders/42/items/7 becomes /orders/:id/items/7, and every item gets a route of its own. The visible test only has paths with one number.',
            checks: ['replaces every number in a path'],
            habit:
              'For every pattern and every loop, try zero, one and two matches. Tests often have just one.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'Add byRoute. Turn every all-digit segment into :id, also when a path has several, but leave /v2 alone. Reuse errorCount and percentile, because the README defines both.',
          reply:
            'Added. The path is split at each slash, so every segment is checked by itself: /orders/42/items/7 becomes /orders/:id/items/:id, and /v2 stays. Errors and p95 come from the existing functions.',
          patch: [
            [
              'src/stats.js',
              `// The minute with the most requests`,
              `const routeOf = (e) =>
  e.method + ' ' + e.path.split('/').map((s) => (/^\\d+$/.test(s) ? ':id' : s)).join('/')

export function byRoute(entries) {
  const groups = new Map()
  for (const e of entries) {
    const route = routeOf(e)
    if (!groups.has(route)) groups.set(route, [])
    groups.get(route).push(e)
  }
  return [...groups]
    .map(([route, list]) => ({
      route,
      requests: list.length,
      errors: errorCount(list),
      p95: percentile(list.map((e) => e.ms), 95),
    }))
    .sort((a, b) => b.requests - a.requests)
}

// The minute with the most requests`,
            ],
          ],
        },
      ],
    },
    {
      id: 'large',
      kind: 'build',
      title: 'Make it fast enough',
      look: ['src/stats.js'],
      brief:
        'The log of a busy day has two million lines, and the report never finishes. The slow part is busiestMinute.',
      wants: [
        'Each entry is read a fixed number of times, however long the log is.',
        'The result is the same as before, for every log.',
      ],
      tests: {
        'tests/large.test.js': code`
import { test, expect } from 'vitest'
import { busiestMinute } from '../src/stats.js'

// Counts how often the field "at" is read, so the result doesn't depend on your computer.
test('reads each entry only a few times', () => {
  const size = 3000
  let reads = 0
  const entries = Array.from({ length: size }, (_, i) => {
    const at = new Date(Date.UTC(2026, 10, 3, 0, 0, i)).toISOString()
    return { get at() { reads++; return at } }
  })
  expect(busiestMinute(entries)).toEqual({ minute: '2026-11-03T00:00', count: 60 })
  expect(reads).toBeLessThan(size * 5)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { busiestMinute } from '../src/stats.js'

const at = (time) => ({ at: '2026-11-03T' + time + 'Z' })

test('finds the busiest minute when lines are out of order', () => {
  const log = [at('09:14:01'), at('09:15:01'), at('09:15:02'), at('09:14:30'), at('09:14:59')]
  expect(busiestMinute(log)).toEqual({ minute: '2026-11-03T09:14', count: 3 })
})

test('the earlier of two equally busy minutes wins', () => {
  expect(busiestMinute([at('10:02:00'), at('10:01:00')])).toEqual({ minute: '2026-11-03T10:01', count: 1 })
})
`,
      requests: [
        {
          id: 'limits',
          style: 'limits',
          text: 'Rewrite busiestMinute so that it goes through the entries once. Don’t use extra memory for each minute, and keep the rule for ties.',
          reply:
            'It’s a single pass now. A log is written in time order, so requests from the same minute sit next to each other. The function counts the current run and compares it with the best one so far. It needs no extra memory, and the earlier minute still wins a tie.',
          patch: [
            [
              'src/stats.js',
              `  let best = null
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    const count = entries.filter((e) => e.at.slice(0, 16) === minute).length
    if (!best`,
              `  let best = null
  let last = null
  let count = 0
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    count = minute === last ? count + 1 : 1
    last = minute
    if (!best`,
            ],
          ],
          flaw: {
            title: 'It only works for a log in time order',
            where: 'src/stats.js, minute === last in busiestMinute',
            why: 'The README says that the log comes from three servers and lines can be out of order. Then one minute is split into several runs, and each run counts from one again. The answer states the assumption openly: “a log is written in time order”. Your own wish for no extra memory pushed it there.',
            checks: ['finds the busiest minute when lines are out of order'],
            habit:
              'Look for the sentence in an answer that states an assumption, and check it against the README before you read any code.',
          },
        },
        {
          id: 'map',
          style: 'precise',
          sound: true,
          text: 'Count the entries for each minute in a Map first, then pick the best minute. The lines can be out of order. On a tie, the earlier minute wins.',
          reply:
            'Done in two steps: one pass counts, a second pass over the minutes picks the best. The order of the lines doesn’t matter anymore. A day has at most 1,440 minutes, so the Map stays small.',
          patch: [
            [
              'src/stats.js',
              `  let best = null
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    const count = entries.filter((e) => e.at.slice(0, 16) === minute).length
    if (!best`,
              `  const counts = new Map()
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    counts.set(minute, (counts.get(minute) || 0) + 1)
  }
  let best = null
  for (const [minute, count] of counts) {
    if (!best`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'Why is busiestMinute slow? Don’t change anything yet.',
          reply:
            'For every entry it filters the whole list again. With n entries that makes n times n comparisons: 3,000 entries need 9 million, two million entries need 4 trillion. Counting once per minute brings it down to one step per entry.',
        },
        {
          id: 'loose',
          style: 'vague',
          fails: true,
          text: 'Make busiestMinute faster.',
          reply:
            'I skip a minute that was already counted, so the filter runs once per minute instead of once per entry. In a normal log that’s about 60 times less work.',
          patch: [
            [
              'src/stats.js',
              `  let best = null
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    const count`,
              `  let best = null
  const seen = new Set()
  for (const entry of entries) {
    const minute = entry.at.slice(0, 16)
    if (seen.has(minute)) continue
    seen.add(minute)
    const count`,
            ],
          ],
        },
      ],
    },
    {
      id: 'trade',
      kind: 'talk',
      title: 'Explain a trade-off',
      ask: 'The log grows to 20 GB a day. What would you change, and what do you lose?',
      points: [
        'Read the file line by line as a stream, so it never has to fit into memory.',
        'Counts, errors and the busiest minute work with small running totals.',
        'An exact p95 needs all values. Count durations in buckets instead, and accept a small error.',
        'You could also work out numbers per hour and combine them, but you can’t average percentiles.',
      ],
      sample:
        'I’d read the log as a stream, line by line. Counts, errors and the busiest minute only need small totals. The p95 is the hard one, because the exact value needs every duration. I’d count durations in buckets of, say, 5 ms. That uses little memory, buckets from several hours can be added up, and the result is off by at most one bucket.',
    },
  ],
}
