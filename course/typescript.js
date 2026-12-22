import { decision } from './workshop.js'

const docs = 'https://www.typescriptlang.org/docs/handbook/'
// Types are stripped before the code runs, as Node and bundlers do. The checks test behavior.
const ts = (l) => ({ mode: 'js', ts: true, ...l })

export default [
  {
    id: 'typescript',
    since: '3.2.0',
    title: 'TypeScript for product code',
    summary: 'Describe data, narrow it safely and catch mistakes before anyone clicks.',
    milestone: 'Type and guard a payment flow so that no state is forgotten.',
    lessons: [
      ts({
        id: 'tsc-shapes',
        title: 'Describe the shape of a record',
        minutes: 6,
        why: 'A teammate passes a price as text and the total becomes "1020". A type catches that in the editor, before a customer sees it.',
        steps: [
          'Name the shape with `type`. List each field and what it holds.',
          'Put the type after a colon: `(item: CartItem)`. Add `[]` for a list of them.',
          'A question mark makes a field optional: `note?: string`. The value may then be `undefined`, so give it a fallback.',
        ],
        example: `type Guest = { name: string; seats?: number }

function seats(guests: Guest[]): number {
  return guests.reduce((n, g) => n + (g.seats ?? 1), 0)
}

seats([{ name: 'Ana' }, { name: 'Bo', seats: 2 }]) // 3`,
        task: 'Finish the CartItem type with price, a number, and quantity, an optional number. Then make cartTotal multiply price by quantity. A missing quantity counts as 1.',
        starter: `type CartItem = {
  name: string
}

function cartTotal(items: CartItem[]): number {
  return 0
}

const result = cartTotal([
  { name: 'Mug', price: 12 },
  { name: 'Pen', price: 3, quantity: 4 },
])`,
        solution: `type CartItem = {
  name: string
  price: number
  quantity?: number
}

function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0)
}

const result = cartTotal([
  { name: 'Mug', price: 12 },
  { name: 'Pen', price: 3, quantity: 4 },
])`,
        tests: [
          ['Adds price times quantity', 'cartTotal([{name:"a",price:5,quantity:3}])===15'],
          ['A missing quantity counts as 1', 'cartTotal([{name:"a",price:5},{name:"b",price:2}])===7'],
          ['A quantity of 0 stays 0', 'cartTotal([{name:"a",price:5,quantity:0}])===0'],
          ['An empty cart is 0', 'cartTotal([])===0'],
        ],
        hint: 'Use `item.quantity ?? 1`. With `||`, a quantity of 0 would turn into 1.',
        takeaway: 'Name the shape of your data once, and every place that uses it gets checked.',
        docs: docs + '2/objects.html',
      }),
      ts({
        id: 'tsc-union',
        title: 'Allow only the values you mean',
        minutes: 6,
        why: 'A status typed as `string` accepts "shiped". A union of exact words does not.',
        steps: [
          'Join exact values with a bar: `type Size = "s" | "m" | "l"`.',
          '`Record<Size, string>` is an object that must have an entry for every size. Forget one and TypeScript complains.',
          'Data from outside is still just data. Check it at the edge before you treat it as the union.',
        ],
        example: `type Plan = 'free' | 'team'
const seats: Record<Plan, number> = { free: 1, team: 20 }

const isPlan = (v: string): v is Plan => Object.hasOwn(seats, v)
isPlan('gold') // false`,
        task: 'Give the three statuses these labels: draft is "Draft", review is "In review", live is "Published". Then make labelFor return "Unknown" for any other text.',
        starter: `type Status = 'draft' | 'review' | 'live'

const labels: Partial<Record<Status, string>> = {
  draft: 'Draft',
}

function labelFor(status: string): string {
  return labels[status as Status]
}

const result = ['draft', 'review', 'gone'].map(labelFor)`,
        solution: `type Status = 'draft' | 'review' | 'live'

const labels: Record<Status, string> = {
  draft: 'Draft',
  review: 'In review',
  live: 'Published',
}

const isStatus = (value: string): value is Status => Object.hasOwn(labels, value)

function labelFor(status: string): string {
  return isStatus(status) ? labels[status] : 'Unknown'
}

const result = ['draft', 'review', 'gone'].map(labelFor)`,
        tests: [
          [
            'Labels every status',
            '["draft","review","live"].map(labelFor).join()==="Draft,In review,Published"',
          ],
          ['Unknown text gets a safe label', 'labelFor("gone")==="Unknown"'],
          ['Names built into objects are unknown too', 'labelFor("toString")==="Unknown"'],
        ],
        hint: 'Check with `Object.hasOwn(labels, status)`. The `in` operator would also find `toString`.',
        takeaway:
          'Use a union for a fixed set of values, and a Record to prove that you covered all of them.',
        docs: docs + '2/everyday-types.html#union-types',
      }),
      ts({
        id: 'tsc-narrow',
        title: 'Narrow a value before you use it',
        minutes: 6,
        why: 'An API sends an id as a number in one place and as text in another. Calling `.trim()` without a check crashes on every number.',
        steps: [
          'A union such as `string | number | null` only allows what all of its members can do.',
          'Check with `typeof` or compare with `null`. Inside that branch, TypeScript knows which member you have.',
          'Handle the empty case first and return early. The rest of the function gets simpler.',
        ],
        example: `function initials(name: string | null): string {
  if (name === null) return '?'
  // name is a string from here on
  return name.slice(0, 2).toUpperCase()
}`,
        task: 'Write cleanId(value). A number becomes text. Text loses the spaces around it. null, undefined and text with nothing left return null.',
        starter: `function cleanId(value: string | number | null | undefined): string | null {
  return value.trim()
}

const result = cleanId('  42 ')`,
        solution: `function cleanId(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return String(value)
  return value.trim() || null
}

const result = cleanId('  42 ')`,
        tests: [
          ['Trims text', 'cleanId("  42 ")==="42"'],
          ['Turns a number into text', 'cleanId(7)==="7"'],
          ['Keeps the number 0', 'cleanId(0)==="0"'],
          ['Missing values return null', 'cleanId(null)===null && cleanId(undefined)===null'],
          ['Blank text returns null', 'cleanId("   ")===null'],
        ],
        hint: 'Check for null and undefined by name. `if (!value)` would also catch the number 0.',
        takeaway: 'Test the type first, then use what that branch allows.',
        docs: docs + '2/narrowing.html',
      }),
      ts({
        id: 'tsc-states',
        title: 'Make impossible states impossible',
        minutes: 8,
        why: 'Three separate flags, loading, error and data, allow eight combinations. Only four make sense, and the others are bugs waiting to be shown.',
        steps: [
          'Give each real state its own shape and a shared `status` field with an exact word.',
          'Put `data` only on the ready state and `message` only on the failed state.',
          'Switch on `status`. In each case TypeScript knows which fields exist.',
          'End with `const missed: never = state`. If someone adds a state later, that line stops the build.',
        ],
        example: `type Upload =
  | { status: 'waiting' }
  | { status: 'sending'; percent: number }

const text = (u: Upload) =>
  u.status === 'sending' ? u.percent + '%' : 'Waiting'`,
        task: 'Finish view(state). loading shows "Loading…". failed shows its message. ready shows the count, such as "2 results" or "1 result", and "No results" for an empty list. idle shows an empty string.',
        starter: `type Search =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; items: string[] }

function view(state: Search): string {
  switch (state.status) {
    case 'loading':
      return 'Loading…'
    default:
      return ''
  }
}

const result = view({ status: 'ready', items: ['a', 'b'] })`,
        solution: `type Search =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; items: string[] }

function view(state: Search): string {
  switch (state.status) {
    case 'idle':
      return ''
    case 'loading':
      return 'Loading…'
    case 'failed':
      return state.message
    case 'ready':
      if (!state.items.length) return 'No results'
      return state.items.length + (state.items.length === 1 ? ' result' : ' results')
    default: {
      const missed: never = state
      return missed
    }
  }
}

const result = view({ status: 'ready', items: ['a', 'b'] })`,
        tests: [
          ['Counts results', 'view({status:"ready",items:["a","b"]})==="2 results"'],
          ['One result is singular', 'view({status:"ready",items:["a"]})==="1 result"'],
          ['An empty list has its own text', 'view({status:"ready",items:[]})==="No results"'],
          ['A failure shows its message', 'view({status:"failed",message:"Offline"})==="Offline"'],
          [
            'Loading and idle differ',
            'view({status:"loading"})==="Loading…" && view({status:"idle"})===""',
          ],
        ],
        hint: 'Add one case per status. Check for an empty list before you count.',
        takeaway:
          'One status field with one shape per state removes the combinations that should never happen.',
        docs: docs + '2/narrowing.html#discriminated-unions',
      }),
      ts({
        id: 'tsc-generic',
        title: 'Write one helper for many types',
        minutes: 8,
        why: 'You need to group orders by status today and people by team tomorrow. A generic helper keeps the item type instead of turning everything into `any`.',
        steps: [
          'A type parameter is a blank that the caller fills in: `function first<T>(list: T[]): T | undefined`.',
          'TypeScript usually works out `T` from the arguments, so callers don’t write it.',
          'Use a function argument for the part that differs, such as how to get the group’s name.',
        ],
        example: `function last<T>(list: T[]): T | undefined {
  return list.at(-1)
}
last([1, 2, 3])        // number | undefined
last(['a', 'b'])       // string | undefined`,
        task: 'Write groupBy(list, getKey). Return an object with one list per key, in the original order.',
        starter: `function groupBy<T>(list: T[], getKey: (item: T) => string): Record<string, T[]> {
  const groups: Record<string, T[]> = {}
  return groups
}

const result = groupBy(['ant', 'bee', 'ape'], (word) => word[0])`,
        solution: `function groupBy<T>(list: T[], getKey: (item: T) => string): Record<string, T[]> {
  const groups: Record<string, T[]> = {}
  for (const item of list) {
    const key = getKey(item)
    groups[key] ??= []
    groups[key].push(item)
  }
  return groups
}

const result = groupBy(['ant', 'bee', 'ape'], (word) => word[0])`,
        tests: [
          [
            'Groups in order',
            'JSON.stringify(groupBy(["ant","bee","ape"],w=>w[0]))===\'{"a":["ant","ape"],"b":["bee"]}\'',
          ],
          [
            'Works for objects',
            'groupBy([{t:"x",n:1},{t:"y",n:2},{t:"x",n:3}],o=>o.t).x.map(o=>o.n).join()==="1,3"',
          ],
          ['An empty list gives an empty object', 'Object.keys(groupBy([],x=>x)).length===0'],
          ['Leaves the input alone', '(()=>{const a=["b","a"];groupBy(a,x=>x);return a.join()==="b,a"})()'],
        ],
        hint: '`groups[key] ??= []` creates the list the first time you see a key.',
        takeaway: 'Use a type parameter when the logic is the same and only the item type changes.',
        docs: docs + '2/generics.html',
      }),
      ts({
        id: 'tsc-derive',
        title: 'Derive a type instead of copying it',
        minutes: 6,
        why: 'Someone adds a field to User. The hand-copied UserPreview type stays old, and nobody notices for a month.',
        steps: [
          '`Pick<User, "id" | "name">` keeps some fields. `Omit<User, "email">` drops some.',
          '`Partial<User>` makes every field optional. That fits an edit form that sends only what changed.',
          'A type only describes. Removing a private field still needs code that builds a new object.',
        ],
        example: `type Post = { id: string; title: string; body: string }
type Draft = Partial<Omit<Post, 'id'>>

const edit = (post: Post, change: Draft): Post => ({ ...post, ...change })`,
        task: 'Write publicProfile(user). Return only id and name, typed with Pick. The email and the role must not be in the object at all.',
        starter: `type User = { id: string; name: string; email: string; role: string }
type Profile = Pick<User, 'id' | 'name'>

function publicProfile(user: User): Profile {
  return user
}

const result = publicProfile({ id: 'u1', name: 'Noor', email: 'noor@example.com', role: 'admin' })`,
        solution: `type User = { id: string; name: string; email: string; role: string }
type Profile = Pick<User, 'id' | 'name'>

function publicProfile(user: User): Profile {
  const { id, name } = user
  return { id, name }
}

const result = publicProfile({ id: 'u1', name: 'Noor', email: 'noor@example.com', role: 'admin' })`,
        tests: [
          [
            'Keeps id and name',
            '(()=>{const p=publicProfile({id:"1",name:"A",email:"e",role:"r"});return p.id==="1"&&p.name==="A"})()',
          ],
          ['The email is really gone', '!("email" in publicProfile({id:"1",name:"A",email:"e",role:"r"}))'],
          [
            'Fields added later stay private',
            'Object.keys(publicProfile({id:"1",name:"A",email:"e",role:"r",phone:"5"})).sort().join()==="id,name"',
          ],
        ],
        hint: 'The starter compiles, because a User has everything a Profile needs. It still leaks. Build a new object.',
        takeaway: 'Derive related types from one source, and remember that types never remove data.',
        docs: docs + 'utility-types.html',
      }),
      decision({
        id: 'tsc-unknown',
        title: 'Handle data you don’t control',
        minutes: 5,
        why: 'A partner’s API drops a field on a Friday. Your types said it was always there, so the page crashed instead of showing a message.',
        steps: [
          '`any` switches checking off for everything it touches. `unknown` makes you check before you use the value.',
          '`as Order` is a promise to the compiler, not a test. It changes nothing when the code runs.',
          'Check data once, where it enters: parse, test the fields, then pass a trusted type inward.',
        ],
        example: `const data: unknown = await response.json()
const order = parseOrder(data)   // throws or returns an Order
showOrder(order)                 // safe from here on`,
        task: 'A response from a partner becomes an Order in your app. Which approach protects the page when a field goes missing?',
        options: [
          [
            'Type it as `unknown`, check the fields at the edge, then return an Order.',
            'A bad response is caught in one place, where you can show a message and log what changed.',
          ],
          [
            'Write `(await res.json()) as Order`, so that every later use is typed.',
            'The cast silences the compiler. At run time the missing field is still missing, and the crash moves deeper into your code.',
          ],
          [
            'Make every field on Order optional, so that nothing can be assumed anywhere.',
            'Now each component has to handle fields that are required in practice, and real gaps look normal.',
          ],
        ],
        correct: 0,
        hint: 'Which option runs a check while the program is running?',
        takeaway: 'Types describe what you believe. At the edge of your app, check it.',
        challenge:
          'Your team casts API data with `as` in 60 places. How would you improve that without stopping other work?',
        model:
          'I would start with the two or three responses that caused incidents or handle money. I’d add one parse function per response and make our fetch helper return unknown, so new code has to check. A lint rule can warn on new casts. We’d convert the rest when we touch those files, and I’d track how many are left.',
        docs: docs + 'release-notes/typescript-3-0.html',
      }),
      ts({
        id: 'tsc-payment',
        title: 'Type a payment flow end to end',
        minutes: 10,
        why: 'Interviewers and reviewers look at the edges: a bad response, a declined card, a state that nobody handled.',
        steps: [
          'Start with `unknown`. Check that it is an object before you read a field.',
          'Return a union, so the caller has to deal with failure: `{ ok: true, … } | { ok: false, … }`.',
          'Keep money as whole cents. Reject anything that isn’t a whole number of zero or more.',
        ],
        example: `type Parsed = { ok: true; age: number } | { ok: false; reason: string }

function parseAge(value: unknown): Parsed {
  if (typeof value !== 'number') return { ok: false, reason: 'Not a number' }
  return { ok: true, age: value }
}`,
        task: 'Write parsePayment(data). A good payment has status "paid" and cents, a whole number of 0 or more. Return { ok: true, cents }. For status "declined" return { ok: false, reason: "Declined" }. For everything else return { ok: false, reason: "Unexpected response" }.',
        starter: `type Payment = { ok: true; cents: number } | { ok: false; reason: string }

function parsePayment(data: unknown): Payment {
  return { ok: true, cents: (data as any).cents }
}

const result = [{ status: 'paid', cents: 1200 }, { status: 'declined' }, null].map(parsePayment)`,
        solution: `type Payment = { ok: true; cents: number } | { ok: false; reason: string }

function parsePayment(data: unknown): Payment {
  const bad: Payment = { ok: false, reason: 'Unexpected response' }
  if (typeof data !== 'object' || data === null) return bad
  const { status, cents } = data as Record<string, unknown>
  if (status === 'declined') return { ok: false, reason: 'Declined' }
  if (status !== 'paid') return bad
  if (typeof cents !== 'number' || !Number.isInteger(cents) || cents < 0) return bad
  return { ok: true, cents }
}

const result = [{ status: 'paid', cents: 1200 }, { status: 'declined' }, null].map(parsePayment)`,
        tests: [
          [
            'Accepts a paid response',
            '(()=>{const p=parsePayment({status:"paid",cents:1200});return p.ok&&p.cents===1200})()',
          ],
          ['Accepts a free order', 'parsePayment({status:"paid",cents:0}).ok===true'],
          [
            'Explains a declined card',
            '(()=>{const p=parsePayment({status:"declined"});return p.ok===false&&p.reason==="Declined"})()',
          ],
          [
            'Survives null and plain text',
            '[null,undefined,"paid",5].every(v=>{const p=parsePayment(v);return p.ok===false&&p.reason==="Unexpected response"})',
          ],
          [
            'Rejects cents that are text, negative or not whole',
            '["12",-1,1.5,NaN].every(cents=>{const p=parsePayment({status:"paid",cents});return p.ok===false&&p.reason==="Unexpected response"})',
          ],
          ['Rejects a status it doesn’t know', 'parsePayment({status:"pending",cents:5}).ok===false'],
        ],
        hint: '`typeof null` is "object", so check for null as well. `Number.isInteger` rejects text, NaN and fractions.',
        takeaway:
          'Parse at the edge, return success or a reason, and let the types make callers handle both.',
        docs: docs + '2/narrowing.html',
      }),
    ],
  },
]
