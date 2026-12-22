const code = (s) => s.raw[0].slice(1)

export default {
  id: 'access',
  title: 'Who may open this document',
  level: 2,
  minutes: 30,
  about: 'Roles, workspace admins and share links. Small mistakes here are security holes.',
  skills: ['Security', 'Bug fix', 'Feature'],
  files: {
    'README.md': code`
# Document access

Decides who may do what with a shared document.

- src/roles.js lists what each role may do.
- src/access.js answers one question: can this user do this?
- src/store.js reads and changes documents. It asks access.js first.

## Rules

- When in doubt, the answer is no.
- The owner of a document may do everything with it.
- An admin may read every document of their own workspace. That's all. An admin can't edit.
- A suspended user may do nothing, whatever their role is.
- Only the title and the body can be changed by an edit. Owner, members and workspace have their own functions.
`,
    'src/roles.js': code`
const allowed = {
  viewer: ['read'],
  editor: ['read', 'edit'],
  owner: ['read', 'edit', 'share', 'delete'],
}

export const isRole = (role) => Object.hasOwn(allowed, role)
export const allows = (role, action) => isRole(role) && allowed[role].includes(action)
`,
    'src/access.js': code`
import { allows } from './roles.js'

// A document is { id, workspace, ownerId, members: { userId: role }, title, body }.
export function roleFor(user, doc) {
  if (doc.ownerId === user.id) return 'owner'
  if (Object.hasOwn(doc.members, user.id)) return doc.members[user.id]
  if (user.admin && user.workspace === doc.workspace) return 'viewer'
  return null
}

export function can(user, action, doc) {
  if (!user || user.suspended) return false
  const role = roleFor(user, doc)
  return role !== null && allows(role, action)
}
`,
    'src/store.js': code`
import { can } from './access.js'

export class Denied extends Error {}

export const createStore = (docs) => ({ docs: new Map(docs.map((d) => [d.id, d])) })

export function readDocument(store, user, id) {
  const doc = store.docs.get(id)
  // The same answer for "missing" and "not allowed", so nobody can probe for ids.
  if (!doc || !can(user, 'read', doc)) throw new Denied('No such document')
  return doc
}

export function updateDocument(store, user, id, changes) {
  const doc = readDocument(store, user, id)
  if (!can(user, 'edit', doc)) throw new Denied('You can only read this document')
  const next = { ...doc, ...changes }
  store.docs.set(id, next)
  return next
}
`,
    'tests/access.test.js': code`
import { test, expect } from 'vitest'
import { can } from '../src/access.js'
import { createStore, readDocument, updateDocument, Denied } from '../src/store.js'

const plan = {
  id: 'd1',
  workspace: 'north',
  ownerId: 'imani',
  members: { theo: 'editor', wen: 'viewer' },
  title: 'Plan',
  body: '',
}
const user = (id, more) => ({ id, workspace: 'north', ...more })

test('an editor can edit but not delete', () => {
  expect(can(user('theo'), 'edit', plan)).toBe(true)
  expect(can(user('theo'), 'delete', plan)).toBe(false)
})

test('an admin can read but not edit', () => {
  const admin = user('sol', { admin: true })
  expect(can(admin, 'read', plan)).toBe(true)
  expect(can(admin, 'edit', plan)).toBe(false)
  expect(can({ ...admin, workspace: 'south' }, 'read', plan)).toBe(false)
})

test('a stranger learns nothing', () => {
  const store = createStore([plan])
  expect(() => readDocument(store, user('kai'), 'd1')).toThrow(Denied)
  expect(() => readDocument(store, user('kai'), 'nope')).toThrow('No such document')
})

test('an editor can change the title', () => {
  const store = createStore([plan])
  updateDocument(store, user('theo'), 'd1', { title: 'New plan' })
  expect(store.docs.get('d1').title).toBe('New plan')
})
`,
  },
  starter: code`
import { test, expect } from 'vitest'
import { createStore, readDocument, updateDocument } from '../src/store.js'

const doc = { id: 'd1', workspace: 'north', ownerId: 'imani', members: { theo: 'editor' }, title: 'Plan', body: '' }

test('my check', () => {
  const store = createStore([doc])
})
`,
  stages: [
    {
      id: 'read',
      kind: 'question',
      title: 'Get to know the code',
      look: ['src/access.js', 'src/roles.js'],
      ask: 'Sol is an admin of the workspace “north” and also the owner of a document there. Sol’s account gets suspended. What can Sol do with that document?',
      options: [
        'Nothing',
        'Read it, because of the admin role',
        'Everything, because owners can',
        'Read and edit it',
      ],
      right: 0,
      why: '`can` checks `user.suspended` before it looks for a role, so neither the owner nor the admin rule is reached.',
      requests: [
        {
          id: 'ask-order',
          style: 'explain',
          text: 'In which order does the code check suspended, owner, member and admin?',
          reply:
            'can stops first for a missing or suspended user. Only then roleFor runs: owner, then member, then admin of the same workspace. The first match wins, so an admin who is also an editor of a document keeps the editor role.',
        },
      ],
    },
    {
      id: 'takeover',
      kind: 'build',
      title: 'Stop a takeover',
      look: ['src/store.js'],
      brief:
        'Security report: an editor sent an edit with the field ownerId and became the owner of someone else’s document.',
      wants: [
        'An edit can change what the README allows, and nothing else.',
        'Normal edits work as before.',
      ],
      tests: {
        'tests/takeover.test.js': code`
import { test, expect } from 'vitest'
import { createStore, updateDocument } from '../src/store.js'

const doc = { id: 'd1', workspace: 'north', ownerId: 'imani', members: { theo: 'editor' }, title: 'Plan', body: '' }
const theo = { id: 'theo', workspace: 'north' }

test('an edit cannot change the owner', () => {
  const store = createStore([doc])
  updateDocument(store, theo, 'd1', { title: 'Mine', ownerId: 'theo' })
  expect(store.docs.get('d1').ownerId).toBe('imani')
  expect(store.docs.get('d1').title).toBe('Mine')
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { createStore, updateDocument } from '../src/store.js'

const doc = { id: 'd1', workspace: 'north', ownerId: 'imani', members: { theo: 'editor' }, title: 'Plan', body: '' }
const theo = { id: 'theo', workspace: 'north' }

test('an edit cannot change members or workspace', () => {
  const store = createStore([doc])
  updateDocument(store, theo, 'd1', { members: { theo: 'owner' }, workspace: 'south', id: 'd2' })
  expect(store.docs.get('d1')).toEqual(doc)
})

test('an edit can empty the body', () => {
  const store = createStore([{ ...doc, body: 'Draft' }])
  updateDocument(store, theo, 'd1', { body: '' })
  expect(store.docs.get('d1')).toEqual({ ...doc, body: '' })
})
`,
      requests: [
        {
          id: 'owner',
          style: 'precise',
          text: 'In updateDocument, ignore ownerId in the changes, so that an editor can’t take over a document.',
          reply:
            'Fixed. updateDocument now takes ownerId out of the changes before it merges them. An editor can send it, but it has no effect. All other edits work as before.',
          patch: [
            [
              'src/store.js',
              `  const next = { ...doc, ...changes }`,
              `  const { ownerId, ...safe } = changes
  const next = { ...doc, ...safe }`,
            ],
          ],
          flaw: {
            title: 'It blocks one field and leaves the others open',
            where: 'src/store.js, const { ownerId, ...safe }',
            why: 'An editor can still send `members` and make themself an owner, or move the document to another workspace. A list of forbidden fields misses everything nobody thought of, including fields added later. The README names the two fields an edit may change, so copy only those. Your request named one field, and the assistant did just that.',
            checks: ['an edit cannot change members or workspace'],
            habit:
              'For anything about security, look for a list of what is allowed. If a patch lists what is forbidden, ask what is missing.',
          },
        },
        {
          id: 'allow',
          style: 'limits',
          sound: true,
          text: 'In updateDocument, copy only the title and the body from the changes, as the README says. Ignore every other field. An empty body is a valid change.',
          reply:
            'Done. The function goes through the two editable fields and copies the ones that are in the changes. It checks if the field is there, not if it has a value, so an empty body works.',
          patch: [
            [
              'src/store.js',
              `  const next = { ...doc, ...changes }`,
              `  const next = { ...doc }
  for (const field of editable) if (Object.hasOwn(changes, field)) next[field] = changes[field]`,
            ],
            [
              'src/store.js',
              `export function updateDocument`,
              `const editable = ['title', 'body']

export function updateDocument`,
            ],
          ],
        },
        {
          id: 'explain',
          style: 'explain',
          text: 'Which fields could an editor change through updateDocument today?',
          reply:
            'All of them. The changes are spread over the document, so any field that is sent wins: title and body, but also ownerId, members, workspace and id. New fields would be stored too.',
        },
        {
          id: 'loose',
          style: 'vague',
          text: 'Editors can take over documents. Close the hole.',
          reply:
            'I closed it in access.js. Changing a document now needs the share right, which only owners have.',
          fails: true,
          patch: [
            [
              'src/store.js',
              `  if (!can(user, 'edit', doc)) throw`,
              `  if (!can(user, 'share', doc)) throw`,
            ],
          ],
        },
      ],
    },
    {
      id: 'links',
      kind: 'build',
      title: 'Add share links',
      look: ['src/store.js', 'src/access.js'],
      brief:
        'A document can have a link: { token, expiresAt }, with the time in milliseconds. Add openLink(store, token, now) in src/store.js. Anyone with the token may read, without an account.',
      wants: [
        'It returns the document with this token.',
        'A wrong or expired token throws Denied, with the same message as a missing document.',
        'The existing rules and their tests stay as they are.',
      ],
      tests: {
        'tests/links.test.js': code`
import { test, expect } from 'vitest'
import { createStore, openLink, Denied } from '../src/store.js'

const base = { workspace: 'north', ownerId: 'imani', members: {}, title: 'Plan', body: '' }
const store = createStore([
  { ...base, id: 'd1', link: { token: 'k7-blue-heron', expiresAt: 5000 } },
  { ...base, id: 'd2' },
])

test('a link opens its document', () => {
  expect(openLink(store, 'k7-blue-heron', 4999).id).toBe('d1')
})

test('a wrong or expired link is refused', () => {
  expect(() => openLink(store, 'k7-blue-hero', 4999)).toThrow(Denied)
  expect(() => openLink(store, 'k7-blue-heron', 5000)).toThrow('No such document')
})
`,
      },
      hidden: code`
import { test, expect } from 'vitest'
import { createStore, openLink, Denied } from '../src/store.js'

const base = { workspace: 'north', ownerId: 'imani', members: {}, title: 'Private', body: '' }

test('a missing token opens nothing', () => {
  const store = createStore([{ ...base, id: 'd2' }])
  expect(() => openLink(store, undefined, 10)).toThrow(Denied)
  expect(() => openLink(store, '', 10)).toThrow(Denied)
  expect(() => openLink(store, null, 10)).toThrow(Denied)
})

test('a removed link opens nothing', () => {
  const store = createStore([{ ...base, id: 'd3', link: null }])
  expect(() => openLink(store, 'k7-blue-heron', 10)).toThrow('No such document')
})
`,
      requests: [
        {
          id: 'loose',
          style: 'vague',
          text: 'Add share links to the store, please.',
          reply:
            'Share links work now. openLink finds the document by its token and checks the expiry. I also updated the tests to match how reading works now, and gave admins the editor role, so they can manage links in their workspace.',
          patch: [
            [
              'src/store.js',
              `export function readDocument`,
              `export function openLink(store, token, now) {
  const doc = token && [...store.docs.values()].find((d) => d.link?.token === token)
  if (!doc || now >= doc.link.expiresAt) throw new Denied('No such document')
  return doc
}

export function readDocument`,
            ],
            [
              'src/access.js',
              `user.workspace === doc.workspace) return 'viewer'`,
              `user.workspace === doc.workspace) return 'editor'`,
            ],
            [
              'tests/access.test.js',
              `test('an admin can read but not edit', () => {
  const admin = user('sol', { admin: true })
  expect(can(admin, 'read', plan)).toBe(true)
  expect(can(admin, 'edit', plan)).toBe(false)
  expect(can({ ...admin, workspace: 'south' }, 'read', plan)).toBe(false)
})`,
              `test('an admin can read', () => {
  const admin = user('sol', { admin: true })
  expect(can(admin, 'read', plan)).toBe(true)
})`,
            ],
          ],
          flaw: {
            title: 'It widens admin rights and removes the test that would object',
            where: 'src/access.js, roleFor, and tests/access.test.js',
            why: 'Nobody asked for admins who can edit, and the README rules it out. The old test would have failed, so the assistant rewrote it. All tests are green because the check is gone. The new function itself is fine, so you could apply only that part.',
            checks: ['an admin can read but not edit'],
            habit:
              'Read changes to test files first. A patch that removes or loosens a test needs a very good reason.',
          },
        },
        {
          id: 'precise',
          style: 'precise',
          text: 'Add openLink(store, token, now) to store.js. Find the document whose link has this token, check expiresAt, and throw Denied otherwise. Change nothing else.',
          reply:
            'Added openLink and changed nothing else. It looks through the documents for one whose link token matches. A missing document and an expired link give the same error, so nobody can tell them apart.',
          patch: [
            [
              'src/store.js',
              `export function readDocument`,
              `export function openLink(store, token, now) {
  const doc = [...store.docs.values()].find((d) => d.link?.token === token)
  if (!doc || now >= doc.link?.expiresAt) throw new Denied('No such document')
  return doc
}

export function readDocument`,
            ],
          ],
          flaw: {
            title: 'A missing token opens a private document',
            where: 'src/store.js, d.link?.token === token',
            why: 'A document without a link gives `undefined` for `d.link?.token`. If the token is missing from the address, it’s `undefined` too, and the two are equal. The first document without a link opens for anyone. The expiry check lets it pass as well, because comparing with `undefined` is always false.',
            checks: ['a missing token opens nothing'],
            habit:
              'Try every new function with undefined, null and an empty string. With `?.` on one side of a comparison, both sides can be undefined.',
          },
        },
        {
          id: 'limits',
          style: 'limits',
          sound: true,
          text: 'Add openLink(store, token, now). Refuse an empty or missing token first. Documents without a link must never match. Same Denied message in every case. Leave access.js and the tests alone.',
          reply:
            'Added. An empty or missing token is refused before the search, and only documents that have a link are compared. Every refusal has the same message. No other file changed.',
          patch: [
            [
              'src/store.js',
              `export function readDocument`,
              `export function openLink(store, token, now) {
  const doc = token && [...store.docs.values()].find((d) => d.link && d.link.token === token)
  if (!doc || now >= doc.link.expiresAt) throw new Denied('No such document')
  return doc
}

export function readDocument`,
            ],
          ],
        },
        {
          id: 'tests',
          style: 'tests',
          text: 'Before we write openLink: which cases should the tests cover that aren’t covered yet? Add them.',
          reply:
            'The visible tests cover a right, a wrong and an expired token. I added two cases: a missing token, and a document whose link was removed. They fail until openLink exists.',
          patch: [
            [
              'tests/link-edges.test.js',
              null,
              code`
import { test, expect } from 'vitest'
import { createStore, openLink, Denied } from '../src/store.js'

const doc = { id: 'd9', workspace: 'north', ownerId: 'imani', members: {}, title: 'Private', body: '' }

test('refuses a missing token', () => {
  expect(() => openLink(createStore([doc]), undefined, 10)).toThrow(Denied)
})

test('refuses a document whose link was removed', () => {
  expect(() => openLink(createStore([{ ...doc, link: null }]), 'k7-blue-heron', 10)).toThrow(Denied)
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
      ask: 'Today the store asks access.js. A teammate wants to check rights in each page handler instead, because it saves a lookup. What do you say?',
      points: [
        'A check in the store covers every caller, also a new page, a script or an import. A handler can be forgotten.',
        'One place for the rules makes them easy to test and to review.',
        'The cost is an extra lookup and errors that are less specific for the page.',
        'If the lookup is slow, load the document once and pass it on. Don’t move the rule.',
      ],
      sample:
        'I’d keep the check in the store. Every way to a document goes through it, so a new page can’t forget it, and the rules have one set of tests. The price is a lookup that a handler may repeat. If that shows up in measurements, I’d load the document once per request and pass it along. Pages can still ask can() to hide a button, but that is for comfort and not for safety.',
    },
  ],
}
