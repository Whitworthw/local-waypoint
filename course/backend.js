import { decision } from './workshop.js'

const js = (l) => ({ mode: 'js', ...l })
const mdn = 'https://developer.mozilla.org/en-US/docs/Web/HTTP/'

export default [
  {
    id: 'backend',
    since: '3.2.0',
    title: 'APIs & data storage',
    summary: 'Build the server side of a feature: requests, checks, storage, retries and limits.',
    milestone: 'Create an order endpoint that survives bad input, retries and a crash.',
    lessons: [
      js({
        id: 'api-route',
        title: 'Answer a request with the right status',
        minutes: 7,
        why: 'A client decides what to do from the status code. An error sent as 200 looks like success to every tool that watches it.',
        steps: [
          'A server gets a method, a path and sometimes a body. It returns a status, headers and a body.',
          '200 means it worked. 404 means there’s no such thing. 405 means the address exists but not for this method.',
          'Numbers that start with 4 say there’s a problem with the request. Numbers that start with 5 say the server failed.',
        ],
        example: `GET  /tasks/7   → 200 { "id": 7, "title": "Ship" }
GET  /tasks/99  → 404 { "error": "Task not found" }
PUT  /tasks/7   → 405 with Allow: GET`,
        task: 'Finish handle({ method, path }). GET /tasks/ID returns { status: 200, body: task }. An unknown ID returns status 404. Another method on that path returns 405. Any other path returns 404.',
        starter: `const tasks = { 7: { id: 7, title: 'Ship' } }

function handle({ method, path }) {
  const id = path.split('/')[2]
  return { status: 200, body: tasks[id] }
}

const result = handle({ method: 'GET', path: '/tasks/7' })`,
        solution: `const tasks = { 7: { id: 7, title: 'Ship' } }

function handle({ method, path }) {
  const match = /^\\/tasks\\/(\\d+)$/.exec(path)
  if (!match) return { status: 404, body: { error: 'Page not found' } }
  if (method !== 'GET') return { status: 405, headers: { Allow: 'GET' }, body: { error: 'Use GET' } }
  const task = tasks[match[1]]
  if (!task) return { status: 404, body: { error: 'Task not found' } }
  return { status: 200, body: task }
}

const result = handle({ method: 'GET', path: '/tasks/7' })`,
        tests: [
          [
            'Returns the task',
            '(()=>{const r=handle({method:"GET",path:"/tasks/7"});return r.status===200&&r.body.title==="Ship"})()',
          ],
          ['An unknown task is 404', 'handle({method:"GET",path:"/tasks/99"}).status===404'],
          ['The wrong method is 405', 'handle({method:"DELETE",path:"/tasks/7"}).status===405'],
          [
            'Another path is 404',
            'handle({method:"GET",path:"/people/7"}).status===404 && handle({method:"GET",path:"/"}).status===404',
          ],
          ['A longer path is not a match', 'handle({method:"GET",path:"/tasks/7/notes"}).status===404'],
        ],
        hint: 'Match the whole path with `/^\\/tasks\\/(\\d+)$/`. Check the path, then the method, then the task.',
        takeaway: 'Let the status code tell the truth, because machines read it first.',
        docs: mdn + 'Reference/Status',
      }),
      js({
        id: 'api-validate',
        title: 'Reject bad input with a useful answer',
        minutes: 8,
        why: 'Browser checks help honest users. Anyone can send a request directly, so the server has to check again.',
        steps: [
          'Check every field you use. Collect all problems, so that people fix the form once.',
          'Return 400 with a message per field. Say what to do, not only that it’s wrong. Some APIs use 422 here, so follow the one you work on.',
          'Keep only the fields you expect. Otherwise someone can add `isAdmin: true`.',
        ],
        example: `{
  "status": 400,
  "errors": { "email": "Enter an email address with an @" }
}`,
        task: 'Write createUser(input). name needs 1 to 50 characters after trimming. seats is a whole number from 1 to 20. Return { status: 400, errors } with one message per bad field, or { status: 201, user } with only name and seats.',
        starter: `function createUser(input) {
  return { status: 201, user: { ...input } }
}

const result = createUser({ name: ' Kim ', seats: 2, isAdmin: true })`,
        solution: `function createUser(input) {
  const errors = {}
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  if (!name || name.length > 50) errors.name = 'Enter a name of up to 50 characters'
  const seats = input?.seats
  if (!Number.isInteger(seats) || seats < 1 || seats > 20) errors.seats = 'Choose 1 to 20 seats'
  if (Object.keys(errors).length) return { status: 400, errors }
  return { status: 201, user: { name, seats } }
}

const result = createUser({ name: ' Kim ', seats: 2, isAdmin: true })`,
        tests: [
          ['Saves a trimmed name', 'createUser({name:" Kim ",seats:2}).user.name==="Kim"'],
          [
            'Drops fields you didn’t ask for',
            'Object.keys(createUser({name:"K",seats:2,isAdmin:true}).user).sort().join()==="name,seats"',
          ],
          [
            'Reports both problems at once',
            '(()=>{const r=createUser({name:"  ",seats:0});return r.status===400&&!!r.errors.name&&!!r.errors.seats})()',
          ],
          [
            'Rejects seats as text or a fraction',
            'createUser({name:"K",seats:"3"}).status===400 && createUser({name:"K",seats:1.5}).status===400',
          ],
          [
            'Allows the limits',
            'createUser({name:"K".repeat(50),seats:20}).status===201 && createUser({name:"K".repeat(51),seats:20}).status===400',
          ],
          [
            'Names only the field that is wrong',
            '(()=>{const a=createUser({name:"K",seats:21}),b=createUser({name:"",seats:2});return a.status===400&&!!a.errors.seats&&!a.errors.name&&!!b.errors.name&&!b.errors.seats})()',
          ],
          ['Survives an empty request', 'createUser(null).status===400 && createUser({}).status===400'],
        ],
        hint: 'Build the user from checked values. Never spread the input into it.',
        takeaway: 'Check on the server, report every problem at once, and copy only what you expect.',
        docs: mdn + 'Reference/Status/400',
      }),
      js({
        id: 'api-idempotent',
        title: 'Make a retry safe',
        minutes: 9,
        why: 'A phone loses signal after the payment went through. The app tries again. Without a key, the customer pays twice.',
        steps: [
          'The client makes a unique key for one attempt and sends the same key when it retries.',
          'The server saves the result under that key. When the key returns, it sends back the saved result. If the key returns with another amount, refuse it.',
          'Two copies can arrive at the same moment. Save the running work, not only the finished result. With several servers, a unique key in the database does this job.',
          'Free the key only when you know that nothing was charged. After a timeout you don’t know, so ask the payment provider first.',
        ],
        example: `POST /charges   Idempotency-Key: 9f2c   → 201, charged
(connection lost, the app retries)
POST /charges   Idempotency-Key: 9f2c   → 201, the same charge`,
        task: 'Write once(charge). It returns an async function (key, amount) that calls charge only once per key, even when two calls overlap. When charge throws, nothing was charged, so the same key may try again.',
        starter: `function once(charge) {
  return async (key, amount) => charge(amount)
}

let calls = 0
const pay = once(async (amount) => ({ id: ++calls, amount }))
const result = Promise.all([pay('a', 20), pay('a', 20)])`,
        solution: `function once(charge) {
  const saved = new Map()
  return async (key, amount) => {
    if (!saved.has(key)) {
      const work = charge(amount)
      saved.set(key, work)
      work.catch(() => saved.delete(key))
    }
    return saved.get(key)
  }
}

let calls = 0
const pay = once(async (amount) => ({ id: ++calls, amount }))
const result = Promise.all([pay('a', 20), pay('a', 20)])`,
        tests: [
          [
            'Two calls at once charge once',
            '(async()=>{let n=0;const p=once(async a=>({id:++n,a}));const [x,y]=await Promise.all([p("k",5),p("k",5)]);return n===1&&x.id===y.id})()',
          ],
          [
            'A later retry gets the first result',
            '(async()=>{let n=0;const p=once(async()=>++n);await p("k",5);return await p("k",5)===1&&n===1})()',
          ],
          [
            'A new key charges again',
            '(async()=>{let n=0;const p=once(async()=>++n);await p("a",5);await p("b",5);return n===2})()',
          ],
          [
            'A failed charge can be tried again',
            '(async()=>{let n=0;const p=once(async()=>{if(++n===1)throw Error("down");return "ok"});let failed=false;try{await p("k",5)}catch{failed=true}return failed&&await p("k",5)==="ok"})()',
          ],
        ],
        hint: 'Store the promise from `charge(amount)` right away. Remove it when it fails.',
        takeaway: 'One key per intent, one result per key. Then a retry can’t do harm.',
        docs: 'https://docs.stripe.com/api/idempotent_requests',
      }),
      js({
        id: 'api-cursor',
        title: 'Page through a list that keeps changing',
        minutes: 9,
        why: 'With “skip 20, take 20”, a new post at the top pushes everything down. People see the same item twice.',
        steps: [
          'A cursor says “continue after this item”. New items at the top don’t shift it, and the database doesn’t have to walk past everything you skip.',
          'Sort by something with no ties, for example date and then id.',
          'Ask for one item more than you show. If it comes back, there’s a next page.',
        ],
        example: `GET /posts?limit=2            → [9, 8], next: 8
(post 10 arrives)
GET /posts?limit=2&after=8    → [7, 6], next: 6`,
        task: 'Write page(posts, limit, after). Posts have a unique id. Return { items, next }, newest id first. items come after the cursor. next is the last id shown, or null when nothing follows.',
        starter: `function page(posts, limit, after) {
  const items = posts.slice(0, limit)
  return { items, next: items.at(-1).id }
}

const posts = [3, 5, 1, 4, 2].map((id) => ({ id }))
const result = page(posts, 2, 4)`,
        solution: `function page(posts, limit, after) {
  const rest = posts
    .filter((post) => after === undefined || post.id < after)
    .sort((a, b) => b.id - a.id)
  const items = rest.slice(0, limit)
  return { items, next: rest.length > limit ? items.at(-1).id : null }
}

const posts = [3, 5, 1, 4, 2].map((id) => ({ id }))
const result = page(posts, 2, 4)`,
        tests: [
          [
            'Starts with the newest',
            '(()=>{const r=page([3,5,1,4,2].map(id=>({id})),2);return r.items.map(p=>p.id).join()==="5,4"&&r.next===4})()',
          ],
          [
            'Continues after the cursor',
            '(()=>{const r=page([3,5,1,4,2].map(id=>({id})),2,4);return r.items.map(p=>p.id).join()==="3,2"&&r.next===2})()',
          ],
          [
            'The last page has no next',
            '(()=>{const r=page([3,5,1,4,2].map(id=>({id})),2,2);return r.items.map(p=>p.id).join()==="1"&&r.next===null})()',
          ],
          ['An exact fit has no next', 'page([{id:1},{id:2}],2).next===null'],
          [
            'Works after the cursor item was deleted',
            'page([1,2,5].map(id=>({id})),2,4).items.map(p=>p.id).join()==="2,1"',
          ],
          ['An empty list works', '(()=>{const r=page([],2);return r.items.length===0&&r.next===null})()'],
        ],
        hint: 'Filter by `post.id < after` instead of searching for the cursor item. It may be gone.',
        takeaway: 'Continue from an item, not from a count, when a list can change.',
      }),
      decision({
        id: 'api-index',
        title: 'Speed up a slow query',
        minutes: 6,
        why: 'The orders page took 40 ms at launch. Two million orders later it takes four seconds, and nobody changed the code.',
        steps: [
          'Without an index, the database reads every row to find a few. An index is a sorted lookup, like the one at the back of a book.',
          'Put the columns you compare with `=` first, then the one you sort by.',
          'Each index makes writes a bit slower and takes space. Add one for a query you measured.',
        ],
        example: `EXPLAIN ANALYZE
SELECT * FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC
LIMIT 20;

-- Seq Scan on orders … 2,000,000 rows  ← reads everything`,
        task: 'The query in the example is slow. Which change do you try first?',
        options: [
          [
            'One index on `created_at`, because the page sorts by date.',
            'The database could walk the dates from the newest, but it would pass thousands of other customers’ orders first.',
          ],
          [
            'A cache in front of the database that keeps each customer’s page for ten minutes.',
            'The first visit stays slow and new orders show up late. Fix the query before you hide it.',
          ],
          [
            'One index on `(customer_id, created_at)`.',
            'It jumps to the customer and finds the orders already sorted by date. The first 20 are right there.',
          ],
        ],
        correct: 2,
        hint: 'Which order of columns lets the database read just 20 rows?',
        takeaway: 'Read the query plan, then index for the filter first and the sort second.',
        challenge: 'The index works. A month later, imports are slow. What do you check?',
        model:
          'Every index has to be updated on each insert, so I’d list the indexes on that table and see which ones are never used. I’d drop those first. If the import is a large batch, I’d load it in chunks. I’d measure before and after each change.',
        docs: 'https://www.postgresql.org/docs/current/indexes-multicolumn.html',
      }),
      decision({
        id: 'api-transaction',
        title: 'Change two things or neither',
        minutes: 6,
        why: 'The seat was taken off the shelf and then the server crashed. No order exists, and the seat is gone.',
        steps: [
          'A transaction groups changes. Either all of them are saved or none.',
          'Two people can read “1 seat left” at the same time, even when each has a transaction. Put the check inside the update, so that only one succeeds.',
          'You can’t undo an email or a card charge. Keep outside calls out of the transaction and do them after it’s saved.',
        ],
        example: `BEGIN;
UPDATE events SET seats_left = seats_left - 1
  WHERE id = 7 AND seats_left > 0;  -- 0 rows changed? stop here
INSERT INTO orders …;
COMMIT;`,
        task: 'Your endpoint takes a seat, creates an order and sends a confirmation email. Where does each step go?',
        options: [
          [
            'All three in one transaction, so that a failed email also cancels the order.',
            'An email server can take 30 seconds. The seat stays locked for everyone, and an email that was sent can’t be taken back.',
          ],
          [
            'Seat and order in one transaction, with a note to send the email. A worker sends it.',
            'The two facts stay in step. The note is saved with them, so a crash can delay the email but not lose it.',
          ],
          [
            'Each on its own, with code that repairs the seat count when something fails.',
            'If the server crashes, the repair code doesn’t run either.',
          ],
        ],
        correct: 1,
        hint: 'Which steps can the database undo?',
        takeaway: 'Save facts together. Do outside work afterward, from a record that survives a crash.',
        challenge: 'The worker might send the same email twice. How do you handle that?',
        model:
          'I’d mark each message as sent right after sending. A crash between the two steps can still cause a duplicate, so I’d pass a unique key to the email provider if it supports one. For a confirmation, a rare second copy is acceptable. For a refund it wouldn’t be, so there the key is a must.',
        docs: 'https://www.postgresql.org/docs/current/tutorial-transactions.html',
      }),
      js({
        id: 'api-limit',
        title: 'Limit how often someone can call',
        minutes: 9,
        why: 'One script with a bug sends 500 requests a second and slows the site for everyone.',
        steps: [
          'Give each caller a bucket of tokens. A request takes one. An empty bucket means “wait”.',
          'Tokens come back at a steady rate, up to the size of the bucket. Short bursts are fine and long floods aren’t.',
          'You don’t need a timer. When a request arrives, work out how many tokens came back since the last one.',
          'Answer with 429 and say when to try again.',
        ],
        example: `size 3, one token back per second

0.0 s  ok ok ok  no
1.0 s  ok  no
9.0 s  ok ok ok  no    ← never more than 3`,
        task: 'Write limiter(size, perSecond). It returns allow(caller, now), with now in milliseconds. Return true and take a token, or false when there is none.',
        starter: `function limiter(size, perSecond) {
  let tokens = size
  return function allow(caller, now) {
    return tokens-- > 0
  }
}

const allow = limiter(2, 1)
const result = [0, 0, 0, 1000].map((t) => allow('ana', t))`,
        solution: `function limiter(size, perSecond) {
  const buckets = new Map()
  return function allow(caller, now) {
    const last = buckets.get(caller) ?? { tokens: size, at: now }
    const back = ((now - last.at) / 1000) * perSecond
    const tokens = Math.min(size, last.tokens + back)
    const ok = tokens >= 1
    buckets.set(caller, { tokens: ok ? tokens - 1 : tokens, at: now })
    return ok
  }
}

const allow = limiter(2, 1)
const result = [0, 0, 0, 1000].map((t) => allow('ana', t))`,
        tests: [
          [
            'Allows a burst, then stops',
            '(()=>{const a=limiter(2,1);return [0,0,0].map(t=>a("x",t)).join()==="true,true,false"})()',
          ],
          [
            'A token comes back after a second',
            '(()=>{const a=limiter(1,1);a("x",0);return a("x",500)===false&&a("x",1000)===true})()',
          ],
          [
            'Never saves up more than the size',
            '(()=>{const a=limiter(2,1);a("x",0);return [90000,90000,90000].map(t=>a("x",t)).join()==="true,true,false"})()',
          ],
          [
            'Each caller has a bucket',
            '(()=>{const a=limiter(1,1);a("x",0);return a("y",0)===true&&a("x",0)===false})()',
          ],
          [
            'A steady caller within the rate always gets through',
            '(()=>{const a=limiter(1,2);return Array.from({length:20},(_,i)=>a("x",i*500)).every(Boolean)})()',
          ],
        ],
        hint: 'Save the tokens and the time for each caller. Update both on every call, including refused ones.',
        takeaway: 'Count what came back since the last request, cap it, and keep one bucket per caller.',
        docs: mdn + 'Reference/Status/429',
      }),
      decision({
        id: 'api-secrets',
        title: 'Check who may do what',
        minutes: 6,
        why: 'Changing the number in `/invoices/1041` to 1042 showed another company’s invoice. It’s one of the most common serious bugs on the web.',
        steps: [
          'Signing in proves who someone is. It doesn’t prove that this invoice is theirs.',
          'Take the account from the session on the server. Never trust an account id that came with the request.',
          'Put the owner in the query itself, so that a forgotten check can’t leak a row.',
          'Return 404 for someone else’s item. A 403 confirms that it exists.',
        ],
        example: `// Unsafe: any signed-in person can read any invoice
db.invoice.find({ id })

// Safe: the row must also belong to this account
db.invoice.find({ id, accountId: session.accountId })`,
        task: 'You find an endpoint that loads invoices by id only. What’s the best fix?',
        options: [
          [
            'Replace the numbers with long random ids, so that nobody can guess another invoice’s address.',
            'Harder to guess, still open. Addresses leak through emails, logs and screenshots.',
          ],
          [
            'Hide the link in the interface for people who don’t own that invoice.',
            'The address still works for anyone who types it or calls the API.',
          ],
          [
            'Load by id and account, with the account from the session.',
            'The database only returns rows that belong to the person. A wrong id finds nothing.',
          ],
        ],
        correct: 2,
        hint: 'Which option still protects the invoice when an attacker knows its address?',
        takeaway: 'Check ownership on the server for every single item, in the query if you can.',
        challenge: 'You just found this bug in production. What do you do in the first hour?',
        model:
          'I’d tell the incident channel and the security contact right away, without posting real customer data. Then I’d ship the smallest fix, add a test that asks for another account’s invoice, and check the logs for requests that crossed accounts. Legal and the customer team decide who to notify, and they need facts from me quickly.',
        docs: 'https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/',
      }),
      js({
        id: 'api-order',
        title: 'Put it together: create an order',
        minutes: 12,
        why: 'Back-end rounds often end here: one endpoint with bad input, a retry and not enough stock.',
        steps: [
          'Go in order: check the input, look for the key, check the stock, then change data.',
          'Change nothing until every check has passed.',
          'Save the response under the key, so that a retry returns the same order. With a real database, the stock, the order and the key belong in one transaction.',
        ],
        example: `createOrder({ key: 'k1', item: 'mug', count: 2 })
→ 201 { id: 1, item: 'mug', count: 2 }

same key again → the same 201, and stock doesn’t change`,
        task: 'Write createOrder(store, request). Return 400 without a key or when count isn’t a whole number above 0. Return 404 for an unknown item and 409 when stock is too low. Otherwise lower the stock, save the order and return { status: 201, body: { id, item, count } }. The same key returns the first successful response.',
        starter: `function createOrder(store, { key, item, count }) {
  store.stock[item] -= count
  const body = { id: store.orders.length + 1, item, count }
  store.orders.push(body)
  return { status: 201, body }
}

const store = { stock: { mug: 5 }, orders: [], saved: {} }
const result = [createOrder(store, { key: 'k1', item: 'mug', count: 2 }), store.stock.mug]`,
        solution: `function createOrder(store, { key, item, count }) {
  if (!key) return { status: 400, body: { error: 'Send a key' } }
  if (!Number.isInteger(count) || count < 1) {
    return { status: 400, body: { error: 'Choose at least 1' } }
  }
  if (Object.hasOwn(store.saved, key)) return store.saved[key]
  if (!Object.hasOwn(store.stock, item)) return { status: 404, body: { error: 'No such item' } }
  if (store.stock[item] < count) return { status: 409, body: { error: 'Not enough in stock' } }

  store.stock[item] -= count
  const body = { id: store.orders.length + 1, item, count }
  store.orders.push(body)
  store.saved[key] = { status: 201, body }
  return store.saved[key]
}

const store = { stock: { mug: 5 }, orders: [], saved: {} }
const result = [createOrder(store, { key: 'k1', item: 'mug', count: 2 }), store.stock.mug]`,
        tests: [
          [
            'Creates an order and lowers stock',
            '(()=>{const s={stock:{mug:5},orders:[],saved:{}};const r=createOrder(s,{key:"a",item:"mug",count:2});return r.status===201&&r.body.id===1&&r.body.item==="mug"&&r.body.count===2&&s.stock.mug===3&&s.orders.length===1})()',
          ],
          [
            'A retry returns the same order, even when stock is now too low',
            '(()=>{const s={stock:{mug:3},orders:[],saved:{}};const a=createOrder(s,{key:"a",item:"mug",count:2}),b=createOrder(s,{key:"a",item:"mug",count:2});return b.status===201&&b.body.id===a.body.id&&s.stock.mug===1&&s.orders.length===1})()',
          ],
          [
            'Too little stock is 409 and changes nothing',
            '(()=>{const s={stock:{mug:1},orders:[],saved:{}};return createOrder(s,{key:"a",item:"mug",count:2}).status===409&&s.stock.mug===1&&!s.orders.length})()',
          ],
          [
            'The last one can be sold',
            '(()=>{const s={stock:{mug:2},orders:[],saved:{}};return createOrder(s,{key:"a",item:"mug",count:2}).status===201&&s.stock.mug===0})()',
          ],
          [
            'After a 409, the same key can succeed',
            '(()=>{const s={stock:{mug:1},orders:[],saved:{}};createOrder(s,{key:"a",item:"mug",count:2});s.stock.mug=9;return createOrder(s,{key:"a",item:"mug",count:2}).status===201})()',
          ],
          [
            'Rejects bad input',
            '(()=>{const s={stock:{mug:5},orders:[],saved:{}};return createOrder(s,{item:"mug",count:1}).status===400&&[0,-1,1.5,"2"].every((count,i)=>createOrder(s,{key:"b"+i,item:"mug",count}).status===400)&&s.stock.mug===5})()',
          ],
          [
            'An unknown item is 404',
            'createOrder({stock:{},orders:[],saved:{}},{key:"a",item:"hat",count:1}).status===404',
          ],
        ],
        hint: 'Save the response only when it worked. A failed attempt may be tried again with the same key.',
        takeaway: 'Check, look for the key, check stock, change data, save the answer. In that order.',
      }),
    ],
  },
]
