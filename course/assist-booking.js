const code = (s) => s.raw[0].slice(1)

export default {
  id: 'booking',
  title: 'Room bookings across time zones',
  level: 3,
  minutes: 40,
  about: 'A studio rents out rooms. Half-open intervals, clock changes and a slow import.',
  skills: ['Dates and zones', 'Feature', 'Large input'],
  files: {
    'README.md': code`
# Studio bookings

Books rehearsal rooms by the hour.

- src/zone.js converts between the clock on the wall and a moment in time.
- src/calendar.js adds bookings and refuses clashes.
- src/import.js checks a list of bookings from another system.

## Rules

- A booking is { id, room, start, end }. Start and end are moments in milliseconds, as from Date.now().
- People type times as they see them on the wall: 2026-03-02T18:00, in the time zone of the studio.
- The end isn't part of a booking. One can end at 18:00 and the next can start at 18:00.
- A calendar is a plain list. Functions return a new one.
- "Every Monday at 18:00" means 18:00 on the wall, also after the clocks change.
`,
    'src/zone.js': code`
const formats = new Map()
function formatFor(zone) {
  if (!formats.has(zone)) {
    formats.set(zone, new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    }))
  }
  return formats.get(zone)
}

// A moment as wall clock text: toWall(0, 'UTC') is '1970-01-01T00:00'.
export function toWall(ms, zone) {
  const p = Object.fromEntries(formatFor(zone).formatToParts(ms).map((x) => [x.type, x.value]))
  return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute
}

const offsetAt = (ms, zone) => Date.parse(toWall(ms, zone) + 'Z') - Math.floor(ms / 60000) * 60000

// Wall clock text to a moment. The second step corrects the offset near a clock change.
export function fromWall(wall, zone) {
  const guess = Date.parse(wall + 'Z')
  if (Number.isNaN(guess)) throw new Error('Not a date: ' + wall)
  return guess - offsetAt(guess - offsetAt(guess, zone), zone)
}
`,
    'src/calendar.js': code`
export const overlaps = (a, b) => a.room === b.room && a.start <= b.end && b.start <= a.end

export function addBooking(calendar, booking) {
  if (booking.end <= booking.start) throw new Error('The end has to come after the start')
  const clash = calendar.find((b) => overlaps(b, booking))
  if (clash) throw new Error('Clashes with ' + clash.id)
  return [...calendar, booking]
}
`,
    'src/import.js': code`
import { overlaps } from './calendar.js'

// The ids of all bookings that clash with at least one other, in the order of the list.
export function clashingIds(bookings) {
  return bookings
    .filter((b) => bookings.some((other) => other !== b && overlaps(b, other)))
    .map((b) => b.id)
}
`,
    'tests/calendar.test.js': code`
import { test, expect } from 'vitest'
import { toWall, fromWall } from '../src/zone.js'
import { addBooking } from '../src/calendar.js'
import { clashingIds } from '../src/import.js'

const hour = 3600000
const booking = (id, room, start, end) => ({ id, room, start: start * hour, end: end * hour })

test('converts wall clock time in summer and winter', () => {
  expect(fromWall('2026-01-15T18:00', 'America/New_York')).toBe(Date.UTC(2026, 0, 15, 23))
  expect(fromWall('2026-07-15T18:00', 'America/New_York')).toBe(Date.UTC(2026, 6, 15, 22))
  expect(toWall(Date.UTC(2026, 6, 15, 22), 'Europe/Berlin')).toBe('2026-07-16T00:00')
})

test('refuses two bookings at the same time in one room', () => {
  const calendar = addBooking([], booking('a', 'blue', 10, 12))
  expect(() => addBooking(calendar, booking('b', 'blue', 11, 13))).toThrow('Clashes with a')
  expect(addBooking(calendar, booking('c', 'red', 11, 13))).toHaveLength(2)
})

test('lists the clashes of an import', () => {
  const list = [booking('a', 'blue', 14, 16), booking('b', 'red', 9, 10), booking('c', 'blue', 15, 17)]
  expect(clashingIds(list)).toEqual(['a', 'c'])
})
`,
  },
  starter: code`
import { test, expect } from 'vitest'
import { fromWall, toWall } from '../src/zone.js'
import { addBooking, overlaps } from '../src/calendar.js'
import { clashingIds } from '../src/import.js'

const hour = 3600000

test('my check', () => {
  const a = { id: 'a', room: 'blue', start: 10 * hour, end: 12 * hour }
})
`,
  stages: [
    {
      id: 'read',
      kind: 'question',
      title: 'Get to know the code',
      look: ['src/zone.js'],
      ask: 'A studio in Berlin is one hour ahead of UTC in winter. What does `fromWall("2026-01-10T00:30", "Europe/Berlin")` stand for?',
      options: [
        'January 10, 00:30 UTC',
        'January 9, 23:30 UTC',
        'January 10, 01:30 UTC',
        'January 10, 00:30 on your own computer',
      ],
      right: 1,
      why: 'Berlin’s clock is ahead, so its wall shows 00:30 when it’s still 23:30 in UTC. `fromWall` subtracts the offset. Your computer’s own zone plays no part.',
      requests: [
        {
          id: 'ask-zone',
          style: 'explain',
          text: 'Why does fromWall work out the offset twice?',
          reply:
            'It first treats the wall time as if it were UTC, which gives a guess that is a few hours off. Near a clock change, the offset at the guess can differ from the offset at the real moment. So it corrects the guess and looks up the offset once more.',
        },
      ],
    },
    {
      id: 'touching',
      kind: 'build',
      title: 'Allow bookings back to back',
      look: ['src/calendar.js'],
      brief:
        'The studio can’t sell the hour from 12:00 when another booking ends at 12:00. The app says that they clash.',
      wants: ['Bookings that only touch don’t clash, on either side.', 'Real overlaps are still refused.'],
      tests: {
        'tests/touching.test.js': code`
import { test, expect } from 'vitest'
import { addBooking } from '../src/calendar.js'

const hour = 3600000

test('a booking can start when the one before ends', () => {
  const calendar = [{ id: 'a', room: 'blue', start: 10 * hour, end: 12 * hour }]
  const next = { id: 'b', room: 'blue', start: 12 * hour, end: 13 * hour }
  expect(addBooking(calendar, next)).toHaveLength(2)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { addBooking } from '../src/calendar.js'

const hour = 3600000
const a = { id: 'a', room: 'blue', start: 10 * hour, end: 12 * hour }

test('a booking can end when the next one starts', () => {
  expect(addBooking([a], { id: 'b', room: 'blue', start: 9 * hour, end: 10 * hour })).toHaveLength(2)
})

test('a booking inside another one still clashes', () => {
  expect(() => addBooking([a], { id: 'b', room: 'blue', start: 11 * hour, end: 11.5 * hour })).toThrow('Clashes with a')
})
`,
      requests: [
        {
          id: 'loose',
          style: 'vague',
          text: 'Two bookings back to back should be allowed. Fix the overlap check.',
          reply:
            'The check treated the end as part of the booking. A booking that starts exactly when another one ends is now allowed. It took one character, and the new test passes.',
          patch: [['src/calendar.js', 'b.start <= a.end', 'b.start < a.end']],
          flaw: {
            title: 'It fixes only one side',
            where: 'src/calendar.js, a.start <= b.end',
            why: 'The check has two comparisons, and the patch changes one. A booking right after another one works now. A booking right before one is still refused, because `a.start <= b.end` is true when they touch. The visible test only covers the first case.',
            checks: ['a booking can end when the next one starts'],
            habit:
              'If something has two sides, such as before and after, test both. A one-sided fix often passes a one-sided test.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'The end isn’t part of a booking. Change both comparisons in overlaps so that touching bookings never clash, whichever comes first.',
          reply:
            'Both comparisons are strict now. Two bookings clash only if each one starts before the other one ends.',
          patch: [
            [
              'src/calendar.js',
              'a.start <= b.end && b.start <= a.end',
              'a.start < b.end && b.start < a.end',
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'In overlaps, which booking is a and which is b?',
          reply:
            'addBooking calls overlaps(b, booking), so inside the function a is the booking that is already there and b is the new one. The check itself should give the same answer either way round.',
        },
        {
          id: 'tests',
          style: 'tests',
          text: 'Add tests for bookings that touch, on both sides. Leave the code alone.',
          reply: 'I added one test with both orders. It fails until both sides are fixed.',
          patch: [
            [
              'tests/both-sides.test.js',
              null,
              code`
import { test, expect } from 'vitest'
import { overlaps } from '../src/calendar.js'

test('touching bookings do not overlap, in either order', () => {
  const early = { room: 'blue', start: 0, end: 10 }
  const late = { room: 'blue', start: 10, end: 20 }
  expect(overlaps(early, late)).toBe(false)
  expect(overlaps(late, early)).toBe(false)
})
`,
            ],
          ],
        },
      ],
    },
    {
      id: 'weekly',
      kind: 'build',
      title: 'Repeat a booking every week',
      look: ['src/zone.js', 'src/calendar.js'],
      brief:
        'Add src/repeat.js with addWeekly(calendar, first, weeks, zone). The first booking is { id, room, wall, minutes }, for example with the wall time 2026-01-05T18:00.',
      wants: [
        'It returns a calendar with one booking per week. Their ids are band-1, band-2 and so on.',
        'If one week clashes, it throws and nothing is saved.',
        'The README’s rule for weekly bookings holds.',
      ],
      adds: { 'src/repeat.js': '// addWeekly(calendar, first, weeks, zone)\n' },
      tests: {
        'tests/weekly.test.js': code`
import { test, expect } from 'vitest'
import { addWeekly } from '../src/repeat.js'
import { toWall } from '../src/zone.js'

const zone = 'America/New_York'
const band = { id: 'band', room: 'blue', wall: '2026-01-05T18:00', minutes: 90 }

test('books the same time for three weeks', () => {
  const calendar = addWeekly([], band, 3, zone)
  expect(calendar.map((b) => b.id)).toEqual(['band-1', 'band-2', 'band-3'])
  expect(calendar.map((b) => toWall(b.start, zone))).toEqual([
    '2026-01-05T18:00', '2026-01-12T18:00', '2026-01-19T18:00',
  ])
  expect(calendar[0].end - calendar[0].start).toBe(90 * 60000)
})

test('refuses the whole series when one week clashes', () => {
  const calendar = addWeekly([], { ...band, id: 'choir', wall: '2026-01-12T19:00' }, 1, zone)
  expect(() => addWeekly(calendar, band, 3, zone)).toThrow('Clashes with choir-1')
  expect(calendar).toHaveLength(1)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { addWeekly } from '../src/repeat.js'
import { toWall } from '../src/zone.js'

const series = (wall, weeks, zone) =>
  addWeekly([], { id: 'x', room: 'blue', wall, minutes: 60 }, weeks, zone).map((b) => toWall(b.start, zone))

test('keeps the time on the wall when the clocks change', () => {
  expect(series('2026-03-02T18:00', 2, 'America/New_York')).toEqual(['2026-03-02T18:00', '2026-03-09T18:00'])
  expect(series('2026-10-19T18:00', 2, 'Europe/Berlin')).toEqual(['2026-10-19T18:00', '2026-10-26T18:00'])
})

test('goes on into the next month', () => {
  expect(series('2026-01-26T18:00', 2, 'America/New_York')).toEqual(['2026-01-26T18:00', '2026-02-02T18:00'])
})
`,
      requests: [
        {
          id: 'precise',
          style: 'precise',
          text: 'Add addWeekly in src/repeat.js. Convert the first wall time with fromWall, then add seven days in milliseconds for each week. Use addBooking for each one.',
          reply:
            'Added as you described. fromWall runs once, each week is seven days later, and addBooking refuses clashes. The calendar is only returned at the end, so an error saves nothing.',
          patch: [
            [
              'src/repeat.js',
              null,
              code`
import { addBooking } from './calendar.js'
import { fromWall } from './zone.js'

const week = 7 * 24 * 60 * 60 * 1000

export function addWeekly(calendar, { id, room, wall, minutes }, weeks, zone) {
  const first = fromWall(wall, zone)
  let next = calendar
  for (let i = 0; i < weeks; i++) {
    const start = first + i * week
    next = addBooking(next, { id: id + '-' + (i + 1), room, start, end: start + minutes * 60000 })
  }
  return next
}
`,
            ],
          ],
          flaw: {
            title: 'A week isn’t always 168 hours',
            where: 'src/repeat.js, first + i * week',
            why: 'In the week when the clocks change, seven days have 167 or 169 hours. After March 8, 2026, the 18:00 rehearsal in New York moves to 19:00. The README asks for the time on the wall. Here the mistake was in your request: the assistant did exactly what it was told. Move the date first, then convert each week.',
            checks: ['keeps the time on the wall when the clocks change'],
            habit:
              'A precise request can be precisely wrong. Say what has to be true at the end, and check any “how” you add yourself.',
          },
        },
        {
          id: 'loose',
          style: 'vague',
          text: 'Add weekly bookings in src/repeat.js. The test shows how it should work.',
          reply:
            'addWeekly is in place. It moves the day forward by seven for each week and converts every date by itself, so changes between summer and winter time are handled.',
          patch: [
            [
              'src/repeat.js',
              null,
              code`
import { addBooking } from './calendar.js'
import { fromWall } from './zone.js'

export function addWeekly(calendar, { id, room, wall, minutes }, weeks, zone) {
  const [date, time] = wall.split('T')
  const [year, month, day] = date.split('-')
  let next = calendar
  for (let i = 0; i < weeks; i++) {
    const later = String(Number(day) + i * 7).padStart(2, '0')
    const start = fromWall(year + '-' + month + '-' + later + 'T' + time, zone)
    next = addBooking(next, { id: id + '-' + (i + 1), room, start, end: start + minutes * 60000 })
  }
  return next
}
`,
            ],
          ],
          flaw: {
            title: 'It stops at the end of the month',
            where: 'src/repeat.js, Number(day) + i * 7',
            why: 'Adding seven to the day works until the month is over. January 26 plus a week gives January 33, which isn’t a date, so `fromWall` throws. The visible test stays inside January. The answer is right about summer time, which makes it sound safe.',
            checks: ['goes on into the next month'],
            habit: 'For dates, always try the end of a month, the end of a year and a clock change.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'Add addWeekly in src/repeat.js. Every week must start at the same time on the wall, across clock changes and month ends. So move the calendar date first, then convert each date with fromWall.',
          reply:
            'Added. A small helper moves the date in UTC, where every day has 24 hours, so month ends work. Each new wall time is then converted by itself, which keeps 18:00 at 18:00 after a clock change.',
          patch: [
            [
              'src/repeat.js',
              null,
              code`
import { addBooking } from './calendar.js'
import { fromWall, toWall } from './zone.js'

const day = 24 * 60 * 60 * 1000

// Moves the date and keeps the time on the wall. UTC has no clock changes.
const laterBy = (wall, days) => toWall(Date.parse(wall + 'Z') + days * day, 'UTC')

export function addWeekly(calendar, { id, room, wall, minutes }, weeks, zone) {
  let next = calendar
  for (let i = 0; i < weeks; i++) {
    const start = fromWall(laterBy(wall, i * 7), zone)
    next = addBooking(next, { id: id + '-' + (i + 1), room, start, end: start + minutes * 60000 })
  }
  return next
}
`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'What makes “every Monday at 18:00” harder than adding seven days?',
          reply:
            'A booking is stored as a moment, but people mean the time on the wall. Twice a year, in many places, a week is an hour shorter or longer. Months also have different lengths, so the date has to roll over.',
        },
      ],
    },
    {
      id: 'large',
      kind: 'build',
      title: 'Check a large import',
      look: ['src/import.js'],
      brief:
        'A chain of studios wants to import 200,000 bookings. clashingIds compares every booking with every other one and takes hours.',
      wants: [
        'The work grows about as fast as sorting the list, not with its square.',
        'The result stays the same: every booking that clashes, in the order of the list.',
      ],
      tests: {
        'tests/large.test.js': code`
import { test, expect } from 'vitest'
import { clashingIds } from '../src/import.js'

// Counts how often a start is read, so the result doesn't depend on your computer.
test('stays fast for a long list', () => {
  const size = 3000
  let reads = 0
  const list = Array.from({ length: size }, (_, i) => ({
    id: i,
    room: 'room-' + (i % 5),
    get start() { reads++; return i * 10 },
    end: i * 10 + (i === 100 ? 60 : 50),
  }))
  expect(clashingIds(list)).toEqual([100, 105])
  expect(reads).toBeLessThan(size * 60)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { clashingIds } from '../src/import.js'

const booking = (id, start, end, room = 'blue') => ({ id, room, start, end })

test('finds clashes with a long booking', () => {
  const list = [booking('day', 0, 100), booking('a', 10, 20), booking('b', 30, 40), booking('c', 120, 130)]
  expect(clashingIds(list)).toEqual(['day', 'a', 'b'])
})

test('keeps the order of the list and leaves it alone', () => {
  const list = [booking('late', 50, 70), booking('other', 0, 90, 'red'), booking('early', 40, 60)]
  expect(clashingIds(list)).toEqual(['late', 'early'])
  expect(list.map((b) => b.id)).toEqual(['late', 'other', 'early'])
})
`,
      requests: [
        {
          id: 'sorted',
          style: 'precise',
          text: 'Make clashingIds fast. Sort a copy by room and start, then compare each booking with the one before it. Return the ids in the order of the original list.',
          reply:
            'Done. After sorting, bookings that clash are next to each other, so one comparison per booking is enough. The ids go into a Set, and the original list is filtered at the end, which keeps its order.',
          patch: [
            [
              'src/import.js',
              `  return bookings
    .filter((b) => bookings.some((other) => other !== b && overlaps(b, other)))
    .map((b) => b.id)`,
              `  const sorted = [...bookings].sort((a, b) => a.room.localeCompare(b.room) || a.start - b.start)
  const found = new Set()
  for (let i = 1; i < sorted.length; i++) {
    if (overlaps(sorted[i - 1], sorted[i])) found.add(sorted[i - 1]).add(sorted[i])
  }
  return bookings.filter((b) => found.has(b)).map((b) => b.id)`,
            ],
          ],
          flaw: {
            title: 'It only looks at the neighbor',
            where: 'src/import.js, sorted[i - 1] in the loop',
            why: 'A long booking can clash with several later ones. Take a full day, a short booking in the morning and another one in the afternoon. The afternoon is compared with the morning only, so its clash with the full day is missed. Remember the booking that ends last so far, and compare with that one.',
            checks: ['finds clashes with a long booking'],
            habit:
              'When a fast version replaces a slow one, run both on many random inputs and compare. The slow one is your best test.',
          },
        },
        {
          id: 'sweep',
          style: 'limits',
          sound: true,
          text: 'Make clashingIds fast. Sort a copy by room and start. While you go through it, remember the booking that ends last in this room and compare with that one, because a long booking can clash with several others.',
          reply:
            'Done. The loop carries the booking with the latest end so far. If the next one starts before that end, both are marked. The sort takes most of the time, and the original order is kept.',
          patch: [
            [
              'src/import.js',
              `  return bookings
    .filter((b) => bookings.some((other) => other !== b && overlaps(b, other)))
    .map((b) => b.id)`,
              `  const sorted = [...bookings].sort((a, b) => a.room.localeCompare(b.room) || a.start - b.start)
  const found = new Set()
  let longest = sorted[0]
  for (const b of sorted.slice(1)) {
    if (overlaps(longest, b)) found.add(longest).add(b)
    if (b.room !== longest.room || b.end > longest.end) longest = b
  }
  return bookings.filter((b) => found.has(b)).map((b) => b.id)`,
            ],
          ],
        },
        {
          id: 'loose',
          style: 'vague',
          fails: true,
          text: 'clashingIds is too slow. Speed it up.',
          reply:
            'I grouped the bookings by room first, so each one is only compared with others in the same room. With many rooms, that saves most of the work.',
          patch: [
            [
              'src/import.js',
              `  return bookings
    .filter((b) => bookings.some((other) => other !== b && overlaps(b, other)))`,
              `  const rooms = Map.groupBy(bookings, (b) => b.room)
  return bookings
    .filter((b) => rooms.get(b.room).some((other) => other !== b && overlaps(b, other)))`,
            ],
          ],
        },
        {
          id: 'tests',
          style: 'tests',
          text: 'Write a test with a full-day booking and two short ones inside it that don’t touch each other.',
          reply: 'I added that case. All three have to be in the result.',
          patch: [
            [
              'tests/full-day.test.js',
              null,
              code`
import { test, expect } from 'vitest'
import { clashingIds } from '../src/import.js'

test('a full day clashes with every booking inside it', () => {
  const list = [
    { id: 'day', room: 'blue', start: 0, end: 100 },
    { id: 'morning', room: 'blue', start: 10, end: 20 },
    { id: 'evening', room: 'blue', start: 80, end: 90 },
  ]
  expect(clashingIds(list)).toEqual(['day', 'morning', 'evening'])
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
      ask: 'Bookings are stored as moments in UTC. A country decides to stop changing its clocks next spring. What happens to bookings that are already saved, and would you store something else?',
      points: [
        'A moment stays the same, but the clock on the wall will show another hour. The 18:00 booking turns into 17:00 or 19:00.',
        'For future bookings, the wall time and the zone name are what people agreed on. Store both.',
        'The moment is still useful for sorting and for finding clashes. Work it out again when the zone rules change.',
        'For things in the past, such as a log or an invoice, the moment alone is right.',
      ],
      sample:
        'The saved moments don’t move, but the clocks do, so an 18:00 booking would show up an hour off. For future bookings I’d store the wall time and the zone name, because that’s what the customer agreed to. I’d keep the moment as well, to sort and to find clashes, and recompute it when the zone data changes. It’s one more thing to keep in step, so I’d do it only for bookings and not for logs.',
    },
  ],
}
