const code = (s) => s.raw[0].slice(1)

export default {
  id: 'queue',
  title: 'Sync queue with retries',
  level: 2,
  minutes: 30,
  about: 'A notes app that works offline and sends its changes later. Order and timing matter.',
  skills: ['Async code', 'Bug fix', 'Feature'],
  files: {
    'README.md': code`
# Notes sync

The app saves changes while it's offline and sends them later, one after the other.

- src/queue.js holds the waiting changes and sends them in order.
- src/send.js sends one change and tries again when that makes sense.
- src/backoff.js says how long to wait before the next try.

## Rules

- A change is { id, noteId, type, body }. The type is create, edit or delete.
- Changes leave in the order in which they were made. The next one waits until the one before is done.
- Try again after a network error (send throws), a 429 or any status of 500 or above. The wait doubles each time.
- Any other status that isn't a success is final. Another try can't help.
- While queue.busy is true, the first change is on its way to the server. Don't touch it.
`,
    'src/backoff.js': code`
// 1 s, 2 s, 4 s and so on, but never more than 30 s.
export function delayFor(attempt) {
  return Math.min(1000 * 2 ** (attempt - 1), 30000)
}
`,
    'src/send.js': code`
import { delayFor } from './backoff.js'

// "send" resolves to { status } or throws when there is no network.
export async function sendWithRetry(change, send, { wait, tries = 4 }) {
  for (let attempt = 1; ; attempt++) {
    let status = 0
    try {
      status = (await send(change)).status
    } catch {
      // No network. Status stays 0.
    }
    if (status >= 200 && status < 300) return { ok: true, status }
    if (attempt === tries) return { ok: false, status }
    await wait(delayFor(attempt))
  }
}
`,
    'src/queue.js': code`
import { sendWithRetry } from './send.js'

export const createQueue = () => ({ items: [], failed: [], busy: false })

export function enqueue(queue, change) {
  queue.items.push(change)
}

// Sends everything that waits. A second call while one is running does nothing.
export async function flush(queue, send, options) {
  if (queue.busy) return
  queue.busy = true
  try {
    while (queue.items.length) {
      const { ok } = await sendWithRetry(queue.items[0], send, options)
      const change = queue.items.shift()
      if (!ok) queue.failed.push(change)
    }
  } finally {
    queue.busy = false
  }
}
`,
    'tests/queue.test.js': code`
import { test, expect } from 'vitest'
import { createQueue, enqueue, flush } from '../src/queue.js'

const edit = (id, noteId, body = '') => ({ id, noteId, type: 'edit', body })
const wait = async () => {}

test('sends changes in order', async () => {
  const queue = createQueue()
  const sent = []
  enqueue(queue, edit(1, 'a'))
  enqueue(queue, edit(2, 'b'))
  await flush(queue, async (c) => { sent.push(c.id); return { status: 200 } }, { wait })
  expect(sent).toEqual([1, 2])
  expect(queue.items).toEqual([])
})

test('waits longer each time and then gives up', async () => {
  const queue = createQueue()
  const waits = []
  enqueue(queue, edit(1, 'a'))
  await flush(queue, async () => ({ status: 503 }), { wait: async (ms) => { waits.push(ms) } })
  expect(waits).toEqual([1000, 2000, 4000])
  expect(queue.failed).toHaveLength(1)
})
`,
  },
  starter: code`
import { test, expect } from 'vitest'
import { createQueue, enqueue, flush } from '../src/queue.js'

const edit = (id, noteId, body = '') => ({ id, noteId, type: 'edit', body })

test('my check', async () => {
  const queue = createQueue()
  enqueue(queue, edit(1, 'a'))
})
`,
  stages: [
    {
      id: 'read',
      kind: 'question',
      title: 'Get to know the code',
      look: ['src/queue.js', 'src/send.js'],
      ask: 'Two changes wait. The server answers 503 to the first one, every time. What happens to the second?',
      options: [
        'It’s sent after the first one has failed four times',
        'It’s sent while the first one waits',
        'It’s never sent',
        'It moves to `failed` together with the first',
      ],
      right: 0,
      why: '`flush` awaits `sendWithRetry` for the first change. After four tries it returns `ok: false`, the change moves to `failed`, and the loop goes on with the second.',
      requests: [
        {
          id: 'ask-second',
          style: 'explain',
          text: 'Does a change that keeps failing block the ones behind it?',
          reply:
            'Yes, for good. The loop always works on queue.items[0]. A change that can’t be sent stays at the front, so nothing behind it ever leaves.',
          claim:
            'The assistant said that a failing change blocks the queue for good. `flush` calls `shift()` whether the send worked or not, so the next change gets its turn.',
        },
      ],
    },
    {
      id: 'final',
      kind: 'build',
      title: 'Stop retries that can’t help',
      look: ['src/send.js'],
      brief:
        'The server refuses some notes with a 422, because they’re too long. The app still tries four times and waits seven seconds before it tells the user.',
      wants: [
        'A final refusal is reported at once.',
        'All other rules for retries in the README still hold.',
      ],
      tests: {
        'tests/final.test.js': code`
import { test, expect } from 'vitest'
import { sendWithRetry } from '../src/send.js'

test('does not try again after a 422', async () => {
  let calls = 0
  const result = await sendWithRetry({ id: 1 }, async () => { calls++; return { status: 422 } }, { wait: async () => {} })
  expect(result).toEqual({ ok: false, status: 422 })
  expect(calls).toBe(1)
})

test('tries again after a network error', async () => {
  let calls = 0
  const send = async () => {
    if (++calls < 3) throw new Error('offline')
    return { status: 201 }
  }
  const result = await sendWithRetry({ id: 1 }, send, { wait: async () => {} })
  expect(result).toEqual({ ok: true, status: 201 })
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { sendWithRetry } from '../src/send.js'

test('waits before the next try', async () => {
  const steps = []
  const send = async () => { steps.push('send'); return { status: steps.length > 3 ? 200 : 500 } }
  const wait = () => new Promise((done) => setTimeout(() => { steps.push('waited'); done() }, 5))
  await sendWithRetry({ id: 1 }, send, { wait })
  expect(steps).toEqual(['send', 'waited', 'send', 'waited', 'send'])
})

test('tries again after a 429', async () => {
  let calls = 0
  const send = async () => ({ status: ++calls === 1 ? 429 : 200 })
  const result = await sendWithRetry({ id: 1 }, send, { wait: async () => {} })
  expect(result).toEqual({ ok: true, status: 200 })
})
`,
      requests: [
        {
          id: 'precise',
          style: 'precise',
          text: 'Only try again after a network error, a 429 or a 5xx. Return at once for everything else. Turn the endless loop into one with a clear end.',
          reply:
            'Done. A small helper decides if a status is temporary, and the loop now counts up to the number of tries, so its end is easy to see. A 422 returns after the first call.',
          patch: [
            [
              'src/send.js',
              `// "send" resolves`,
              `const isTemporary = (status) => status === 0 || status === 429 || status >= 500

// "send" resolves`,
            ],
            [
              'src/send.js',
              `  for (let attempt = 1; ; attempt++) {
    let status = 0
    try {`,
              `  let status = 0
  for (let attempt = 1; attempt <= tries; attempt++) {
    if (attempt > 1) wait(delayFor(attempt - 1))
    status = 0
    try {`,
            ],
            [
              'src/send.js',
              `    if (attempt === tries) return { ok: false, status }
    await wait(delayFor(attempt))
  }
}`,
              `    if (!isTemporary(status)) break
  }
  return { ok: false, status }
}`,
            ],
          ],
          flaw: {
            title: 'The wait has lost its await',
            where: 'src/send.js, wait(delayFor(attempt - 1))',
            why: 'Without `await`, the timer starts and the loop goes straight on. All four tries hit a struggling server at once. The tests use a wait that takes no time and only note the numbers, so they pass. The rule for the status is right. The rewrite of the loop broke the timing.',
            checks: ['waits before the next try'],
            habit:
              'In async code, check every call that returns a promise for its await, most of all in lines that moved.',
          },
        },
        {
          id: 'loose',
          style: 'vague',
          text: 'It retries 422 errors, which makes no sense. Fix that.',
          reply:
            'Right, a 422 is the client’s fault, and so is every status in the 400s. sendWithRetry now returns at once for a status from 400 to 499 and keeps trying for server and network errors.',
          patch: [
            [
              'src/send.js',
              `    if (attempt === tries) return`,
              `    if (status >= 400 && status < 500) return { ok: false, status }
    if (attempt === tries) return`,
            ],
          ],
          flaw: {
            title: 'It gives up on a 429',
            where: 'src/send.js, status >= 400 && status < 500',
            why: 'A 429 means “too many requests, come back later”. It’s in the 400s, but waiting does help, and the README lists it. With this patch, a busy moment on the server would move notes to the failed list. No visible test sends a 429.',
            checks: ['tries again after a 429'],
            habit:
              'When a patch handles a whole range, go through the exceptions in the README one by one.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'Add one check to sendWithRetry: if the status isn’t temporary, return at once. Temporary means a network error, 429, or 500 and above. Leave the loop as it is.',
          reply: 'Added a helper and one line. The loop, the waits and the number of tries are unchanged.',
          patch: [
            [
              'src/send.js',
              `// "send" resolves`,
              `const isTemporary = (status) => status === 0 || status === 429 || status >= 500

// "send" resolves`,
            ],
            [
              'src/send.js',
              `    if (attempt === tries) return`,
              `    if (attempt === tries || !isTemporary(status)) return`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'Which statuses lead to another try today, and which should?',
          reply:
            'Today every status outside 200 to 299 leads to another try, up to four in all. By the README, only a network error, a 429 and statuses of 500 or above should. A 400, 401, 404 or 422 should be final.',
        },
      ],
    },
    {
      id: 'merge',
      kind: 'build',
      title: 'Merge edits of the same note',
      look: ['src/queue.js'],
      brief:
        'Someone types for ten minutes on a train, and the queue fills up with 200 edits of one note. Only the newest text matters. Change enqueue so that a new edit replaces a waiting edit of the same note.',
      wants: [
        'The newer edit takes the place of the older one.',
        'Only an edit can be replaced, never a create or a delete.',
        'No change gets lost, and the README’s rules still hold.',
      ],
      tests: {
        'tests/merge.test.js': code`
import { test, expect } from 'vitest'
import { createQueue, enqueue } from '../src/queue.js'

const edit = (id, noteId, body) => ({ id, noteId, type: 'edit', body })

test('a newer edit replaces a waiting edit of the same note', () => {
  const queue = createQueue()
  enqueue(queue, edit(1, 'a', 'He'))
  enqueue(queue, edit(2, 'b', 'List'))
  enqueue(queue, edit(3, 'a', 'Hello'))
  expect(queue.items).toEqual([edit(3, 'a', 'Hello'), edit(2, 'b', 'List')])
})

test('a delete is added at the end', () => {
  const queue = createQueue()
  enqueue(queue, edit(1, 'a', 'Hello'))
  enqueue(queue, { id: 2, noteId: 'a', type: 'delete' })
  expect(queue.items).toHaveLength(2)
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { createQueue, enqueue, flush } from '../src/queue.js'

const edit = (id, noteId, body) => ({ id, noteId, type: 'edit', body })

test('an edit made during sending still reaches the server', async () => {
  const queue = createQueue()
  const sent = []
  enqueue(queue, edit(1, 'a', 'Hello'))
  await flush(
    queue,
    async (change) => {
      sent.push(change.body)
      if (sent.length === 1) enqueue(queue, edit(2, 'a', 'Hello there'))
      return { status: 200 }
    },
    { wait: async () => {} },
  )
  expect(sent).toEqual(['Hello', 'Hello there'])
})

test('an edit does not replace a create', () => {
  const queue = createQueue()
  enqueue(queue, { id: 1, noteId: 'a', type: 'create', body: '' })
  enqueue(queue, edit(2, 'a', 'Hello'))
  expect(queue.items.map((c) => c.type)).toEqual(['create', 'edit'])
})
`,
      requests: [
        {
          id: 'precise',
          style: 'precise',
          text: 'In enqueue: if the new change is an edit and an edit of the same note is waiting, replace that one in its place. Otherwise add the change at the end.',
          reply:
            'Done. enqueue looks for a waiting edit of the same note and swaps it for the new one. Creates and deletes are never replaced, and everything else goes to the end as before.',
          patch: [
            [
              'src/queue.js',
              `  queue.items.push(change)`,
              `  const index =
    change.type === 'edit'
      ? queue.items.findIndex((c) => c.type === 'edit' && c.noteId === change.noteId)
      : -1
  if (index >= 0) queue.items[index] = change
  else queue.items.push(change)`,
            ],
          ],
          flaw: {
            title: 'It replaces a change that is being sent',
            where: 'src/queue.js, queue.items[index] = change',
            why: 'While `busy` is true, the first change is on its way. The patch swaps it in the list, but the server still gets the old text. When the send is done, `shift()` removes the new edit, and it never leaves the device. The README warns about this case, and no visible test adds an edit during sending.',
            checks: ['an edit made during sending still reaches the server'],
            habit:
              'In async code, ask what else can happen between two lines with an await. Then write a test that makes it happen.',
          },
        },
        {
          id: 'loose',
          style: 'vague',
          text: 'Merge changes to the same note in the queue so that we send less.',
          reply:
            'enqueue now keeps one waiting change per note. A newer change replaces the older one, unless it’s a delete. Changes that are being sent are left alone.',
          patch: [
            [
              'src/queue.js',
              `  queue.items.push(change)`,
              `  const start = queue.busy ? 1 : 0
  const index = queue.items.findIndex((c, i) => i >= start && c.noteId === change.noteId)
  if (index >= 0 && change.type !== 'delete') queue.items[index] = change
  else queue.items.push(change)`,
            ],
          ],
          flaw: {
            title: 'It throws away the create',
            where: 'src/queue.js, findIndex by noteId only',
            why: 'The search doesn’t look at the type of the waiting change. If someone writes a new note offline and types on, the edit replaces the create. The server then gets an edit for a note it has never heard of. The visible tests only have edits waiting.',
            checks: ['an edit does not replace a create'],
            habit:
              'List the kinds of data a function can meet, here create, edit and delete. Then walk through each pair.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'In enqueue, let a new edit replace a waiting edit of the same note. Skip the first item while queue.busy is true, because it’s being sent. Never replace a create or a delete.',
          reply:
            'Done. While the queue is busy, the search starts at the second item, so a change on its way stays as it is and the new edit waits behind it.',
          patch: [
            [
              'src/queue.js',
              `  queue.items.push(change)`,
              `  const first = queue.busy ? 1 : 0
  const index = queue.items.findIndex(
    (c, i) => i >= first && c.type === 'edit' && change.type === 'edit' && c.noteId === change.noteId,
  )
  if (index >= 0) queue.items[index] = change
  else queue.items.push(change)`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'What could go wrong if enqueue changes the list while flush is running?',
          reply:
            'flush reads queue.items[0], waits for the server and then calls shift(). If the first item is swapped in between, shift removes the new one, although only the old one was sent. Adding at the end is safe, and so is changing items after the first.',
        },
      ],
    },
    {
      id: 'trade',
      kind: 'talk',
      title: 'Explain a trade-off',
      ask: 'A request times out, but the server had already saved the change. The app sends it again. What do you do about it?',
      points: [
        'After a timeout, the app can’t know if the change was saved. Trying again can do it twice, giving up can lose it.',
        'For notes, twice is better than never. So send at least once, and make a repeat harmless.',
        'Send the id of the change along. The server remembers ids it has handled and answers a repeat with the first result.',
        'The server has to keep those ids for a while, which costs storage and needs a time limit.',
      ],
      sample:
        'After a timeout we can’t tell if the change arrived. I’d rather send twice than lose a note, so I’d keep the retry and make a repeat harmless. Every change already has an id. The server stores the ids it has handled and answers a repeat with the same result. That costs a small table and a decision on how long to keep the ids. I’d take longer than the longest time a phone is likely to be offline.',
    },
  ],
}
