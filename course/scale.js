import { decision, round } from './workshop.js'

const code = (lesson) => ({ mode: 'js', ...lesson })

export default [
  {
    id: 'scale',
    since: '3.3.0',
    title: 'Back-end system design rounds',
    summary:
      'Estimate the load, choose storage, survive failures. Then run six full design rounds out loud.',
    milestone: 'Lead a complete back-end design round, from vague prompt to tradeoffs.',
    lessons: [
      decision({
        id: 'scale-scope',
        title: 'Drive a design round',
        minutes: 7,
        why: 'A back-end design round lasts about 45 minutes and nobody tells you what comes next. The plan is yours to make and yours to keep.',
        steps: [
          'Take five minutes for scope: who uses it, the two or three actions that matter, and what you leave out.',
          'Ask for the promises that shape the design. How fast? How fresh? What may never be lost or sold twice?',
          'Draw the simplest design that works from end to end. Then go deep where it’s most likely to break.',
          'Mid level: a complete design that works, with reasons. Senior: you also find the risky part yourself, compare options and say how it’s run and changed later.',
        ],
        example: ` 5 min  scope and promises
 5 min  estimates and API
10 min  data and main flow
15 min  one or two deep dives
 5 min  failures, monitoring, cost
 5 min  their questions`,
        task: 'You’re 20 minutes in. Your drawing covers every feature once, and the interviewer is quiet. What do you do next?',
        options: [
          [
            'Add a CDN, a queue and a second region, to show how much you know.',
            'Each box needs a reason. Boxes without one invite questions that you can’t answer.',
          ],
          [
            'Name the riskiest part, say why, and suggest going deep there.',
            'You lead with a reason. The interviewer can still steer you to another part.',
          ],
          [
            'Stop and wait, since the interviewer decides which part comes next.',
            'Checking in is good, but bring a suggestion. Silence costs you the minutes that show depth.',
          ],
        ],
        correct: 1,
        hint: 'Which move shows judgment and still leaves the interviewer a choice?',
        takeaway: 'Simple design first. Then pick the part that could break and go deep.',
        challenge:
          'Scope “Design a parking app for a city” in 60 seconds. Name one promise that may never be broken.',
        model:
          'Drivers find a free space, start a session and pay when they leave. Wardens check a plate. I leave out reservations, fines and maps. A free-space count may be a minute old. A paid session may never be lost, because someone could get a fine they don’t deserve. So sessions and payments need a safe store, and the count can come from a cache.',
      }),
      code({
        id: 'scale-estimate',
        title: 'Estimate traffic, storage and bandwidth',
        minutes: 10,
        why: 'Fifty requests a second and 50,000 need different designs. Two minutes of math tell you which one you’re drawing.',
        steps: [
          'Writes per second: people × actions a day ÷ 86,400. Multiply by a peak factor, because nobody spreads their visits evenly.',
          'Reads are often many times the writes. Bandwidth is reads per second × size.',
          'Storage is what stays: writes a day × size × days × copies. Peaks don’t matter here, since they’re already in the daily total.',
          'Round only at the end. Then say what the number means for the design.',
        ],
        example: `2 million people × 5 photo notes a day = 10 million writes
÷ 86,400 ≈ 116 a second, × 4 at peak ≈ 463
100 reads per write ≈ 46,300 reads a second
1 KB each → 10 GB a day
× 365 days × 3 copies ≈ 11 TB a year`,
        task: 'Write estimate(). Return writes and reads per second at peak, out in MB per second at peak (all rounded up), and storage in TB with one decimal. Use 1 MB = 1,000,000 bytes and 1 TB = 1,000,000,000,000 bytes. perPerson is writes a day, readsPerWrite is reads for each write. Return numbers, not text.',
        starter: `function estimate({ people, perPerson, readsPerWrite, bytes, peak, days, copies }) {
  const writes = Math.ceil((people * perPerson) / 86400)
  return { writes, reads: 0, out: 0, storage: 0 }
}

const result = estimate({
  people: 2000000, perPerson: 5, readsPerWrite: 100,
  bytes: 1000, peak: 4, days: 365, copies: 3,
})`,
        solution: `function estimate({ people, perPerson, readsPerWrite, bytes, peak, days, copies }) {
  const daily = people * perPerson
  const writes = (daily * peak) / 86400
  const reads = writes * readsPerWrite
  const total = daily * bytes * days * copies
  return {
    writes: Math.ceil(writes),
    reads: Math.ceil(reads),
    out: Math.ceil((reads * bytes) / 1e6),
    storage: Math.round(total / 1e11) / 10,
  }
}

const result = estimate({
  people: 2000000, perPerson: 5, readsPerWrite: 100,
  bytes: 1000, peak: 4, days: 365, copies: 3,
})`,
        tests: [
          ['Writes include the peak', 'result.writes===463'],
          ['Reads are rounded only at the end', 'result.reads===46297'],
          ['Bandwidth in MB per second', 'result.out===47'],
          ['Storage counts days and copies, but not the peak', '[10.9,11].includes(result.storage)'],
          [
            'A small app gives small numbers',
            '(()=>{const r=estimate({people:1000,perPerson:1,readsPerWrite:2,bytes:500,peak:1,days:10,copies:1});return r.writes===1&&r.reads===1&&r.out===1&&r.storage===0})()',
          ],
          [
            'Works for photos too',
            '(()=>{const r=estimate({people:864000,perPerson:1,readsPerWrite:10,bytes:300000,peak:5,days:30,copies:2});return r.writes===50&&r.reads===500&&r.out===150&&r.storage===15.6})()',
          ],
        ],
        hint: 'Keep writes and reads unrounded in variables. Round in the object that you return.',
        takeaway: 'Peak decides how much you serve. The daily total decides how much you store.',
        challenge: 'What do these numbers tell you to design, and where does the money go?',
        model:
          'About 460 writes a second is fine for one well-sized database. 46,000 reads a second is where I’d work: a cache in front, and replicas behind it. 47 megabytes a second is about 370 megabits, which a few servers can send. 11 TB a year means I plan early for splitting the data or moving old notes to cheaper storage. The likely cost drivers are cache memory, storage copies and traffic out, so I’d check the price of each before adding servers.',
      }),
      decision({
        id: 'scale-store',
        title: 'Choose storage from the queries',
        minutes: 8,
        why: '“I’d use NoSQL because it scales” ends many good rounds early. The questions you ask the data should choose the store.',
        steps: [
          'List the reads and writes first, with how often each one happens. Then list the rules that must always hold.',
          'Relational (SQL): facts that belong together, rules across rows, questions you can’t predict yet. A good default.',
          'Document: things you read and save as a whole, with fields that vary. Key-value: get and set by a known key, very fast, with few other questions possible.',
          'A transaction alone doesn’t enforce “20 places.” At PostgreSQL’s default level (read committed), two people can both count 19 and both book. Use one conditional update, lock the class row, or choose serializable and retry.',
          'In a document or key-value store, you often keep a second copy in another shape for each new question. Say who keeps the copies in step.',
        ],
        example: `Booking app for climbing classes
often  classes this week at a gym
often  book a place, 20 per class
often  my bookings, at all gyms
rare   bookings per trainer`,
        task: 'Expect about 50 bookings a second at peak. Which storage do you choose for the list above?',
        options: [
          [
            'Key-value, with each booking stored under its own booking id.',
            'Saving is quick. “My bookings” and “places left” would need extra lists that you maintain by hand.',
          ],
          [
            'Documents, with one per gym that holds its classes and bookings.',
            'All bookings at a gym change the same growing document. “My bookings” has to look inside every gym’s.',
          ],
          [
            'Relational, with tables for gyms, classes, members and bookings.',
            'All four questions are simple queries. One conditional update protects the 20 places, and the load is small.',
          ],
        ],
        correct: 2,
        hint: 'Which store can check a limit and add a booking in one step, and answer all four questions?',
        takeaway: 'Queries and rules first, product name last.',
        challenge: 'Name a part of this app where a key-value store fits better, and say why.',
        model:
          'Sessions. Every request looks one up by its token, nobody searches them, and each has an expiry time. That’s get and set by key, so a key-value store is quick and cheap. If it loses data, people sign in again, which is annoying but not harmful. Bookings stay in the relational database, because there a loss does matter.',
      }),
      code({
        id: 'scale-cache',
        title: 'Cache without a stampede',
        minutes: 13,
        why: 'The home page is cached for a minute. When that minute ends, 3,000 requests miss at the same moment and all run the same slow query. The database goes down.',
        steps: [
          'Cache-aside: look in the cache, load on a miss, save with an expiry time (TTL).',
          'When many requests miss together, let one load and the others wait for it. Storing the promise does this inside one server.',
          'After a write, drop the key. A slow load that began before the write must not put the old value back.',
          'Add a small random amount to each TTL in production, so that keys don’t all expire together.',
        ],
        example: `t=0  get home   miss, load starts
t=1  get home   waits for it
t=2  price changes, drop home
t=3  get home   starts a new load`,
        task: 'Write createCache(load, ttl). load(key) is async. get(key, now) returns a promise for the value. It reuses a load that is running or a value younger than ttl milliseconds, counted from the start of the load. A failed load isn’t kept. After drop(key), the next get loads again, even if an older load is still running.',
        starter: `function createCache(load, ttl) {
  const items = new Map()
  return {
    async get(key, now) {
      if (items.has(key)) return items.get(key)
      const value = await load(key)
      items.set(key, value)
      return value
    },
    drop(key) {
      items.delete(key)
    },
  }
}

let loads = 0
const cache = createCache(async (key) => key + ' v' + ++loads, 60000)
const result = Promise.all([cache.get('home', 0), cache.get('home', 1)])`,
        solution: `function createCache(load, ttl) {
  const items = new Map()
  return {
    get(key, now) {
      const known = items.get(key)
      if (known && now - known.at < ttl) return known.value
      const item = { value: load(key), at: now }
      items.set(key, item)
      item.value.catch(() => {
        if (items.get(key) === item) items.delete(key)
      })
      return item.value
    },
    drop(key) {
      items.delete(key)
    },
  }
}

let loads = 0
const cache = createCache(async (key) => key + ' v' + ++loads, 60000)
const result = Promise.all([cache.get('home', 0), cache.get('home', 1)])`,
        tests: [
          [
            'Requests that miss together share one load',
            '(async()=>{let n=0;const c=createCache(async()=>++n,100);const all=await Promise.all(Array.from({length:50},()=>c.get("a",0)));return n===1&&all.every(v=>v===1)})()',
          ],
          [
            'Reuses a fresh value and reloads an old one',
            '(async()=>{let n=0;const c=createCache(async()=>++n,100);await c.get("a",0);const fresh=await c.get("a",99);const old=await c.get("a",100);return fresh===1&&old===2})()',
          ],
          [
            'Keeps an empty value such as 0 or null',
            '(async()=>{let n=0;const c=createCache(async k=>{n++;return k==="a"?0:null},100);await c.get("a",0);await c.get("b",0);return await c.get("a",1)===0&&await c.get("b",1)===null&&n===2})()',
          ],
          [
            'Each key has its own value',
            '(async()=>{const c=createCache(async k=>k+"!",100);return (await Promise.all([c.get("a",0),c.get("b",0)])).join()==="a!,b!"})()',
          ],
          [
            'A failed load isn’t kept',
            '(async()=>{let n=0;const c=createCache(async()=>{if(++n===1)throw Error("down");return "ok"},100);let failed=false;try{await c.get("a",0)}catch{failed=true}await new Promise(r=>setTimeout(r,2));return failed&&await c.get("a",1)==="ok"})()',
          ],
          [
            'A load from before the drop can’t bring the old value back',
            '(async()=>{let db="old",n=0;const wait=[25,1];const c=createCache(async()=>{const v=db;await new Promise(r=>setTimeout(r,wait[n++]??1));return v},1000);const first=c.get("a",0);db="new";c.drop("a");const second=await c.get("a",1);await first;return second==="new"&&await c.get("a",2)==="new"&&n===2})()',
          ],
          [
            'An old load that fails leaves the newer one alone',
            '(async()=>{let n=0;const c=createCache(async()=>{if(++n===1){await new Promise(r=>setTimeout(r,15));throw Error("down")}return "new"},1000);const first=c.get("a",0).catch(()=>{});c.drop("a");await c.get("a",1);await first;await new Promise(r=>setTimeout(r,2));return await c.get("a",2)==="new"&&n===2})()',
          ],
        ],
        hint: 'Put `{ value: load(key), at: now }` in the map right away, without await. The value is a promise.',
        takeaway: 'One load per key at a time, an expiry on everything, and a drop after each write.',
        challenge: 'You run 20 servers, each with its own memory. What changes?',
        model:
          'Shared loads now work per server, so a miss costs at most 20 queries and not 3,000. That may be enough. If not, I’d use a shared cache with a short lock, so that one server loads and the others serve the old value for a few seconds. Dropping a key has to reach every server’s memory, so I’d keep that TTL very short, or cache only in the shared store. Even there, a slow load can write an old value just after the drop. The expiry time is what limits that mistake.',
        docs: 'https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html',
      }),
      decision({
        id: 'scale-read',
        title: 'Serve more reads: index, replica, search',
        minutes: 8,
        why: 'Most products read far more than they write. There are three common ways to help reads, and each one fixes a different problem.',
        steps: [
          'An index makes one query cheaper, because the database reads fewer rows. Try this first. Every index slows writes a little.',
          'A read replica is a full copy that shares the reading. A slow query stays slow there. Copies often run a moment behind, so send “read what I just saved” to the main database.',
          'A search index lists, for each word, the items that contain it. It’s made for word matching and ranking. PostgreSQL has one built in. A separate search engine adds more, such as typo handling, but it’s a copy that needs a feed of changes and a way to rebuild it.',
        ],
        example: `lamp    → 12, 88, 301
desk    → 12, 40
search “desk lamp” → 12 first, it has both words

EXPLAIN  … WHERE name LIKE '%lamp%'
Seq Scan on products   ← reads every row`,
        task: 'A shop has 3 million products. Searching uses the query above and takes four seconds. Staff also need to see a price right after they save it. What do you propose?',
        options: [
          [
            'A search index fed from the database. Staff pages read the main database.',
            'Each word leads straight to its products. The search may lag a few seconds, while staff see the saved price. With 3 million products, a search index inside the database is worth trying first.',
          ],
          [
            'Four read replicas, with both searches and staff pages spread evenly over them.',
            'Every replica still reads all 3 million rows per search. Staff may hit a copy that’s behind.',
          ],
          [
            'A standard B-tree index on the name, since that’s the column in the search.',
            'It’s sorted from the first letter. This search can match in the middle, so the index can’t narrow it down.',
          ],
        ],
        correct: 0,
        hint: 'Which option reads fewer rows for a word in the middle of a name?',
        takeaway: 'Index to read less, replicas to share the load, a search index for words.',
        challenge: 'The search works. How would you decide which lamp comes first?',
        model:
          'I’d start with how well the text matches: a word in the name counts more than one in the description, and a rare word counts more than a common one. Then I’d add a few signals, such as in stock and sales in the last month, with small weights. I’d judge it on a fixed set of real searches with known good results, then with clicks in a test. I’d fetch a few hundred matches cheaply and only score those with the expensive part.',
        docs: 'https://www.postgresql.org/docs/current/textsearch-intro.html',
      }),
      code({
        id: 'scale-ring',
        title: 'Split data with consistent hashing',
        minutes: 14,
        why: 'You split carts over four servers with hash(key) % 4. You add a fifth server, and about 80% of the carts are suddenly looked up in the wrong place.',
        steps: [
          'Picture a ring of numbers. Each server gets many points on it, and a key belongs to the first point at or after its own number.',
          'Past the last point, start again at the first one.',
          'A new server only takes the keys just before its points. Everything else stays where it was. Some databases use a fixed number of slots and move whole slots instead, for the same reason.',
          'This spreads keys, not popularity. One celebrity key can still flood its server. Cache that key, or split it into several parts.',
        ],
        example: `points   A at 10   B at 40   A at 70
key at 25  →  B   (next point is 40)
key at 40  →  B   (exactly on a point)
key at 90  →  A   (wraps around to 10)`,
        task: 'Write createRing(servers, points, hash). Place each server at hash(server + "#" + i) for i from 0 to points − 1. Return a function that takes a key and returns the server at the first point at or after hash(key). Wrap around at the end.',
        starter: `function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

function createRing(servers, points, hash) {
  return (key) => servers[hash(key) % servers.length]
}

const find = createRing(['A', 'B', 'C'], 100, hash)
const result = ['cart-1', 'cart-2', 'cart-3'].map(find)`,
        solution: `function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

function createRing(servers, points, hash) {
  const ring = []
  for (const server of servers) {
    for (let i = 0; i < points; i++) ring.push({ at: hash(server + '#' + i), server })
  }
  ring.sort((a, b) => a.at - b.at)
  return (key) => {
    const at = hash(key)
    const next = ring.find((point) => point.at >= at) ?? ring[0]
    return next.server
  }
}

const find = createRing(['A', 'B', 'C'], 100, hash)
const result = ['cart-1', 'cart-2', 'cart-3'].map(find)`,
        tests: [
          [
            'Finds the next point',
            '(()=>{const at={"A#0":10,"B#0":40,"A#1":70,"B#1":100,k:25,m:41};const f=createRing(["A","B"],2,t=>at[t]);return f("k")==="B"&&f("m")==="A"})()',
          ],
          [
            'A key exactly on a point belongs to it',
            '(()=>{const at={"A#0":10,"B#0":40,k:40,m:10};const f=createRing(["A","B"],1,t=>at[t]);return f("k")==="B"&&f("m")==="A"})()',
          ],
          [
            'Wraps around after the last point',
            '(()=>{const at={"A#0":300,"B#0":40,k:301};return createRing(["A","B"],1,t=>at[t])("k")==="B"})()',
          ],
          [
            'Sorts points as numbers',
            '(()=>{const at={"A#0":9,"B#0":100,"C#0":20,k:15};return createRing(["A","B","C"],1,t=>at[t])("k")==="C"})()',
          ],
          [
            'The order of the server list doesn’t matter',
            '(()=>{const a=createRing(["A","B","C"],50,hash),b=createRing(["C","A","B"],50,hash);return Array.from({length:300},(_,i)=>"k"+i).every(k=>a(k)===b(k))})()',
          ],
          [
            'A fifth server takes keys, and no other key moves',
            '(()=>{const s=["A","B","C","D"],a=createRing(s,100,hash),b=createRing([...s,"E"],100,hash);const moved=Array.from({length:1000},(_,i)=>"k"+i).filter(k=>a(k)!==b(k));return moved.length>50&&moved.length<400&&moved.every(k=>b(k)==="E")})()',
          ],
        ],
        hint: 'Build one list of `{ at, server }`, sort it by `at`, then find the first point with `at >= hash(key)`.',
        takeaway: 'Adding a server should move a small share of the keys, not nearly all of them.',
        challenge: 'One product goes viral and its key gets half of all traffic. What do you do?',
        model:
          'More servers don’t help, because one key lives in one place. For reads, I’d keep that item in each app server’s memory for a second or two. For writes, such as a view counter, I’d split the key into ten parts, add to a random one and sum them when reading. I’d also want a list of the busiest keys on a dashboard, so that we see the next one early.',
        docs: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html',
      }),
      decision({
        id: 'scale-copies',
        title: 'Lose a server, keep the data',
        minutes: 9,
        why: 'Your main database stops at 2 a.m. A replica takes over within 30 seconds. In the morning, 40 orders that customers saw confirmed are gone.',
        steps: [
          'Asynchronous copies: the main database says “saved” before any copy has it. That’s fast, and a failover can lose the last few moments.',
          'Synchronous copies: it waits until a copy has the write too. Every write takes at least one trip there and back. If the copy it waits for is down, writes stop.',
          'Some stores ask several copies each time. With 3 copies, write to 2 and read from 2. The two groups share at least one copy, so a read can find the latest confirmed write. It doesn’t stop two people from overwriting each other.',
          'Before a copy takes over, make sure the old main database can’t accept writes anymore. Two main databases at once are very hard to merge.',
        ],
        example: `3 copies
W confirm a write
R answer a read

W R  always overlap?
1 1  no, may be old
2 2  yes, one may fail
3 1  yes, but one dead
     copy stops writes`,
        task: 'You have a main database and two replicas in the same region, copied asynchronously. The business says: “If one server dies, no confirmed order may be lost and checkout keeps working. A few milliseconds more are fine.” What do you change?',
        options: [
          [
            'Confirm an order only after both of the replicas have saved it.',
            'No order gets lost. But when one replica dies, every checkout waits for an answer that never comes.',
          ],
          [
            'Confirm an order as soon as either one of the replicas has saved it.',
            'Each confirmed order is on two machines, and one dead replica doesn’t stop you. After a failure, the replica with the newest data takes over.',
          ],
          [
            'Copy as before, and check every second whether a failover is needed.',
            'You’re back online sooner. Orders that no replica had received are still lost.',
          ],
        ],
        correct: 1,
        hint: 'Let each of the three servers die in turn. Which option keeps both promises every time?',
        takeaway: 'Say how much data you may lose and how long you may be down. Then choose how to copy.',
        challenge: 'Now the whole region goes dark. What do you promise, and what do you build?',
        model:
          'I’d ask for two numbers: how many seconds of orders we may lose (often called RPO), and how long we may be down (RTO). Waiting for a far region adds a long trip to every order, often tens of milliseconds. So I’d copy there asynchronously and say openly that we could lose a few seconds of orders. A person confirms that switch, because a false alarm is expensive, and we practice it. Copies aren’t backups, though. A wrong DELETE reaches all of them. So I also keep backups that can go back to any minute, and I test a restore regularly.',
        docs: 'https://www.postgresql.org/docs/current/warm-standby.html',
      }),
      decision({
        id: 'scale-saga',
        title: 'Keep two services in step',
        minutes: 8,
        why: 'Inside one database, a transaction saves everything or nothing. Across an order service, a payment provider and a warehouse, there’s no such button.',
        steps: [
          'First ask whether the data could live in one database. Two tables in one transaction beat any clever pattern.',
          'Outbox: save the change and a note about it in the same transaction. A separate process sends the notes and tries again until each one is out.',
          'The same note can go out twice, so the receiver remembers the ids it has handled.',
          'Saga: a chain of local steps, each with a step that makes up for it. If the payment fails, release the stock and cancel the order. Others can see the state in between, so give it a name such as “pending.”',
        ],
        example: `BEGIN;
INSERT INTO orders …  (id 81, 'placed');
INSERT INTO outbox …  ('OrderPlaced', 81);
COMMIT;

relay: read outbox → publish → mark as sent`,
        task: 'Your service saves an order and then publishes OrderPlaced. About once a week, the warehouse never hears of an order. What’s the best fix?',
        options: [
          [
            'Publish the event first and save the order right after it.',
            'Now a crash in between makes the warehouse pack an order that doesn’t exist.',
          ],
          [
            'Save the event in the same transaction and let a relay publish it.',
            'Order and event are saved together or not at all. A crash can delay the event but not lose it.',
          ],
          [
            'Retry the publish up to five times before the request returns.',
            'That covers a short broker problem. If your server stops after saving, no retry ever runs.',
          ],
        ],
        correct: 1,
        hint: 'Which option survives a crash between any two lines?',
        takeaway: 'Save the fact and the message together. Then deliver, and expect repeats.',
        challenge: 'Stock is reserved, then the card is declined. Walk through what happens.',
        model:
          'The order is “placed” and the stock is reserved with an expiry time. The payment service reports “declined”. The order service marks the order as canceled and publishes that. The warehouse sees it and releases the stock. Each step can arrive twice, so each checks the current state first. If a message gets stuck, the reservation expires by itself. The customer sees “Payment didn’t go through” and can try another card.',
        docs: 'https://microservices.io/patterns/data/transactional-outbox.html',
      }),
      code({
        id: 'scale-queue',
        title: 'Handle a queue message safely',
        minutes: 13,
        why: 'Most queues promise to deliver at least once. That means sometimes twice. And one broken message can block a worker all night if it’s retried forever.',
        steps: [
          'Many queues hide a message while a worker has it. If no confirmation (ack) arrives in time, the message is delivered again.',
          'Remember finished message ids and skip repeats. Save the id together with the result, in one transaction, or a crash between them causes a repeat. An email can’t join that transaction, so send the id along as a key if the provider supports one.',
          'After a few failed tries, move the message to a dead-letter queue. People can look at it there, fix the cause and send it again.',
          'An error that can’t get better, such as an address that doesn’t exist, goes there right away.',
        ],
        example: `m1 try 1, timeout  → retry
m1 try 2, works    → ack
m1 arrives again   → ack, no work

m2 try 3 of 3, timeout
   → dead letters, ack
m3 try 1, no such address
   → dead letters, ack`,
        task: 'Write async receive(message, { run, done, dead, tries }). A message has an id and an attempt that starts at 1. done is a Set of finished ids and dead is a list. Return "ack" or "retry". Await run(message). If it fails and the attempt has reached tries, or error.permanent is true, add { id, reason: error.message } to dead.',
        starter: `async function receive(message, { run, done, dead, tries }) {
  await run(message)
  return 'ack'
}

const done = new Set()
const dead = []
let sent = 0
const run = async () => { sent++ }
const result = (async () => {
  await receive({ id: 'm1', attempt: 1 }, { run, done, dead, tries: 3 })
  await receive({ id: 'm1', attempt: 2 }, { run, done, dead, tries: 3 })
  return 'Emails sent for one order: ' + sent
})()`,
        solution: `async function receive(message, { run, done, dead, tries }) {
  if (done.has(message.id)) return 'ack'
  try {
    await run(message)
    done.add(message.id)
    return 'ack'
  } catch (error) {
    if (message.attempt < tries && !error.permanent) return 'retry'
    dead.push({ id: message.id, reason: error.message })
    return 'ack'
  }
}

const done = new Set()
const dead = []
let sent = 0
const run = async () => { sent++ }
const result = (async () => {
  await receive({ id: 'm1', attempt: 1 }, { run, done, dead, tries: 3 })
  await receive({ id: 'm1', attempt: 2 }, { run, done, dead, tries: 3 })
  return 'Emails sent for one order: ' + sent
})()`,
        tests: [
          [
            'Runs a new message and confirms it',
            '(async()=>{let n=0;const o={run:async()=>{n++},done:new Set(),dead:[],tries:3};return await receive({id:"a",attempt:1},o)==="ack"&&n===1&&o.done.has("a")&&!o.dead.length})()',
          ],
          [
            'A repeat does no work',
            '(async()=>{let n=0;const o={run:async()=>{n++},done:new Set(),dead:[],tries:3};await receive({id:"a",attempt:1},o);return await receive({id:"a",attempt:2},o)==="ack"&&n===1})()',
          ],
          [
            'A failure is retried and not marked as done',
            '(async()=>{let n=0;const o={run:async()=>{if(++n===1)throw Error("x")},done:new Set(),dead:[],tries:3};const a=await receive({id:"a",attempt:1},o);const open=!o.done.has("a")&&!o.dead.length;return a==="retry"&&open&&await receive({id:"a",attempt:2},o)==="ack"&&n===2})()',
          ],
          [
            'The last try goes to dead letters',
            '(async()=>{const o={run:async()=>{throw Error("Timeout")},done:new Set(),dead:[],tries:3};return await receive({id:"a",attempt:2},o)==="retry"&&await receive({id:"a",attempt:3},o)==="ack"&&o.dead.length===1&&o.dead[0].id==="a"&&o.dead[0].reason==="Timeout"})()',
          ],
          [
            'A permanent error doesn’t wait for more tries',
            '(async()=>{const o={run:async()=>{throw Object.assign(Error("No such address"),{permanent:true})},done:new Set(),dead:[],tries:3};return await receive({id:"a",attempt:1},o)==="ack"&&o.dead[0]?.reason==="No such address"})()',
          ],
          [
            'A dead letter can be sent again after a fix',
            '(async()=>{let broken=true,n=0;const o={run:async()=>{if(broken)throw Error("x");n++},done:new Set(),dead:[],tries:1};await receive({id:"a",attempt:1},o);broken=false;return await receive({id:"a",attempt:1},o)==="ack"&&n===1})()',
          ],
        ],
        hint: 'Check `done` first. Add the id to `done` only after `await run(message)` has worked.',
        takeaway: 'Expect repeats, limit the tries and keep what failed where people can see it.',
        challenge: 'A job converts a two-hour video and takes 40 minutes. How does your design change?',
        model:
          'The API answers 202 with a job id, and the client asks for the status or gets an event. The worker keeps extending its claim on the message while it runs, so nobody else starts the same job. I’d cut the video into short parts and save each finished part, so a crash costs one part and not 40 minutes. Canceling sets a flag that the worker checks between parts. I’d alert on the age of the oldest waiting job, because that’s what people feel.',
        docs: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html',
      }),
      decision({
        id: 'scale-fanout',
        title: 'Deliver to many people at once',
        minutes: 8,
        why: 'A post by someone with 200 followers is 200 small copies. A post by someone with 8 million is a flood. One rule rarely fits both.',
        steps: [
          'Fan-out on write: copy the post’s id into every follower’s list when it’s posted. Reading is one quick lookup. Large accounts are slow and costly.',
          'Fan-out on read: gather the latest posts from everyone you follow when you open the feed. Writing is cheap. Reading does the work each time.',
          'For live delivery, each phone keeps a connection to one server. A shared record says which server holds which person, and that server gets the event.',
          'A connection can drop at any time. Save first, then push. The phone asks for whatever it missed when it’s back.',
        ],
        example: `20,000 copies a second

200 followers  → 0.01 seconds
8 million      → 400 seconds`,
        task: 'Your feed copies on write. Most accounts have about 200 followers and 50 have millions. When those 50 post, everyone’s feed falls behind by minutes. What do you change?',
        options: [
          [
            'Move everyone to fan-out on read, so that a post is only stored once.',
            'It cures the flood and makes every feed load heavier, for a problem that 50 accounts cause.',
          ],
          [
            'Add workers until the largest account’s copies finish within a second.',
            'That’s millions of writes in bursts, and you pay for capacity that’s idle most of the day.',
          ],
          [
            'Keep copying for most accounts, and merge in the 50 large ones on read.',
            'Reads stay cheap: one list plus a few large accounts, whose latest posts are easy to cache.',
          ],
        ],
        correct: 2,
        hint: 'Do all accounts need the same treatment?',
        takeaway: 'Copy on write for the many, gather on read for the few that are huge.',
        challenge: 'Someone opens the app after two weeks away. Did you copy posts for them all that time?',
        model:
          'No. I’d copy only for people who were active in the last two weeks or so and cap each list at a few hundred entries. For someone who returns, I’d build the list once from the accounts they follow, show it, and start copying again. That saves a large share of the writes and storage, and the cost is one slower first load.',
      }),
      code({
        id: 'scale-limit',
        title: 'Limit requests that cost different amounts',
        minutes: 12,
        why: 'Loading a profile takes 2 ms. Exporting a year of orders takes 30 seconds. A limit that counts both as one request protects nothing.',
        steps: [
          'Token bucket: each caller has a bucket that refills at a steady rate, up to its size. The size allows a short burst.',
          'Give each request a cost, for example 1 for a profile and 20 for an export. For a call to an AI model, charge its tokens.',
          'Refuse with 429 and a Retry-After header, so that good clients know how long to wait. A refused call takes no tokens.',
        ],
        example: `size 10, 2 tokens back per second

0 s  cost 8   ok, 2 left
0 s  cost 5   no, wait 2 s
2 s  cost 5   ok, 1 left`,
        task: 'Write createLimiter(size, perSecond). It returns take(caller, cost, now), with now in milliseconds. Return { ok, wait }. wait is 0 when allowed. Otherwise it’s the whole seconds until there are enough tokens, rounded up. Buckets start full. cost is never above size.',
        starter: `function createLimiter(size, perSecond) {
  let tokens = size
  return function take(caller, cost, now) {
    tokens -= cost
    return { ok: tokens >= 0, wait: 1 }
  }
}

const take = createLimiter(10, 2)
const result = [take('ana', 8, 0), take('ana', 5, 0), take('ana', 5, 2000)]`,
        solution: `function createLimiter(size, perSecond) {
  const buckets = new Map()
  return function take(caller, cost, now) {
    const last = buckets.get(caller) ?? { tokens: size, at: now }
    const back = ((now - last.at) / 1000) * perSecond
    const tokens = Math.min(size, last.tokens + back)
    const ok = tokens >= cost
    buckets.set(caller, { tokens: ok ? tokens - cost : tokens, at: now })
    return { ok, wait: ok ? 0 : Math.ceil((cost - tokens) / perSecond) }
  }
}

const take = createLimiter(10, 2)
const result = [take('ana', 8, 0), take('ana', 5, 0), take('ana', 5, 2000)]`,
        tests: [
          [
            'Allows a burst up to the size',
            '(()=>{const t=createLimiter(10,2);const a=t("a",6,0),b=t("a",4,0),c=t("a",1,0);return a.ok&&a.wait===0&&b.ok&&!c.ok})()',
          ],
          [
            'Says how long to wait, in whole seconds',
            '(()=>{const t=createLimiter(10,2);t("a",8,0);const r=t("a",5,0);return !r.ok&&r.wait===2&&t("a",5,1500).ok===true})()',
          ],
          [
            'A refused call takes no tokens',
            '(()=>{const t=createLimiter(10,1);t("a",8,0);t("a",5,0);t("a",5,0);return t("a",2,0).ok===true})()',
          ],
          [
            'Counts partly refilled tokens',
            '(()=>{const t=createLimiter(4,1);t("a",4,0);for(let ms=500;ms<4000;ms+=500)t("a",4,ms);return t("a",4,3500).wait===1&&t("a",4,4000).ok})()',
          ],
          [
            'Never saves up more than the size',
            '(()=>{const t=createLimiter(10,2);t("a",10,0);return t("a",10,3600000).ok&&!t("a",1,3600000).ok})()',
          ],
          [
            'Each caller has a bucket',
            '(()=>{const t=createLimiter(5,1);t("a",5,0);return t("b",5,0).ok&&!t("a",1,0).ok})()',
          ],
        ],
        hint: 'Work out the tokens first, with the refill and the cap. Then wait is `(cost - tokens) / perSecond`, rounded up.',
        takeaway: 'Charge for the work, refuse early and say when to come back.',
        challenge: 'The API runs on ten servers behind a load balancer. Where do the buckets live?',
        model:
          'In a shared in-memory store, one entry per caller. Reading, refilling and taking must be one atomic step there, or two servers could spend the same tokens. Inside one data center, that usually adds about a millisecond. If the store is down, I’d let requests through on normal routes, with a rough limit in each server, and refuse on costly ones. Those entries expire once the bucket would be full again.',
        docs: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429',
      }),
      decision({
        id: 'scale-failure',
        title: 'Fail small and notice early',
        minutes: 8,
        why: 'A slow service does more harm than a dead one. Requests pile up behind it, until pages that barely need it are down too.',
        steps: [
          'Timeout: every call to another service needs one. Decide how many good calls you may cut off, for example 1 in 1,000, and set it at the time that 99.9% of calls stay under.',
          'Retry in one layer only, with growing random waits. Three layers with three tries each can turn one request into 27.',
          'Circuit breaker: after many failures, stop calling for a while and fail at once. Then let a few test calls through before you open up again.',
          'Backpressure: limit how much work can wait. A full line should say “busy” and not grow until memory runs out.',
        ],
        example: `closed     calls go through
  ↓ too many failures
open       no calls, fallback
  ↓ after 30 seconds
half-open  a few test calls
  ↓ they work → closed
  ↓ one fails → open`,
        task: 'The “You may also like” service slows from 50 ms to 20 seconds. Product pages call it, and soon the whole shop is down. Which change helps most?',
        options: [
          [
            'A short timeout and a breaker, with the page shown without that section.',
            'Requests stop piling up, the slow service gets a rest, and people can still buy.',
          ],
          [
            'Three quick retries, so that one slow answer doesn’t leave the section empty.',
            'It sends up to four times the calls to a service that’s already struggling, and each page waits longer.',
          ],
          [
            'Twice as many shop servers, so that there’s room for all the waiting requests.',
            'The waiting requests fill those too. It only delays the outage and adds load on the slow service.',
          ],
        ],
        correct: 0,
        hint: 'What does a customer lose if that section is missing?',
        takeaway: 'Decide in advance what each page can live without.',
        challenge: 'What would you watch from day one, and what would wake someone up at night?',
        model:
          'For each service: requests a second, the share of errors, and response time for the slowest 5% and 1%, because an average hides them. For queues, the age of the oldest message. For money, the cost per thousand requests and storage growth. One trace id follows a request through every service. I’d wake someone when customers are affected, but not for every blip. If checkout promises 99.9%, then 0.1% of tries may fail in a month. Failing 14 times faster than that for an hour uses up about 2% of the month’s allowance, and that’s worth a call. A full disk in five days can wait for the morning.',
        docs: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker',
      }),
      round({
        id: 'scale-links',
        title: 'Mock round: short links',
        why: 'It’s a small product with a full set of design questions: ids, a cache, a busy read path and one link that goes viral.',
        steps: [
          'Set the timer and answer out loud. Draw boxes and arrows on paper.',
          'Open the scoring list and mark only what you really said.',
          'Mid level: a working design with sensible numbers. Points marked “Senior” are what lifts an answer above that.',
          'You pass with at least half of the points in every answer.',
        ],
        example: `Clubs print posters with a short link and a QR code.
kite.example/7Hq2xBd  →  the long address

Plan: scope → numbers and API → data and flow → deep dive → failures`,
        task: 'Answer as if an interviewer asked: “Design Kite, a service that turns long web addresses into short ones and counts the clicks.”',
        prompts: [
          {
            ask: 'What will you build, what will you leave out and which promises matter?',
            minutes: 4,
            points: [
              'Named the main actions: create a link, follow a link, see the click count',
              'Said what is out of scope, such as teams, custom domains or billing',
              'Asked how long links live and whether the target can change',
              'Said that following a link must be fast and available, while counts may be late',
              'Senior: turned “always works” into a number and said how much downtime it allows',
            ],
            model:
              'Two groups use this. An organizer creates a link and looks at clicks later. A visitor scans a poster and expects the page right away. I’ll build create, follow and a click count per day. I leave out teams, custom domains and billing. Can the target change after printing? I’ll assume yes, because reprinting posters is expensive. And links don’t expire unless the organizer sets a date. The promise that matters most is that a printed link always works, and quickly. I’d aim for under 100 milliseconds on our side and 99.99% for redirects, which allows about four minutes of trouble a month. Creating links can live with 99.9%. Click counts may be a few minutes late.',
          },
          {
            ask: 'Estimate the load and describe the API.',
            minutes: 6,
            points: [
              'Turned daily numbers into writes and reads per second, with a peak',
              'Estimated storage for several years and said what it means',
              'Described create and follow, with status codes',
              'Chose between a permanent and a temporary redirect, with the reason',
              'Senior: said what the numbers don’t call for, such as splitting the database',
            ],
            model:
              'I’ll assume 1 million new links a day. That’s about 12 a second, or 60 at a peak of five times. If each link gets 100 clicks, that’s 100 million clicks a day: about 1,200 a second and 6,000 at peak. So this is a reading problem. At 500 bytes, links take half a gigabyte a day, so under 1 terabyte in five years, before indexes and copies. One database can hold that, so I won’t split it. POST /links takes the long address and returns 201 with the code. GET /code returns a redirect or 404. I’d use 302, a temporary redirect. Browsers may remember a 301, and then we couldn’t change the target or count repeat clicks.',
          },
          {
            ask: 'Draw the data and follow one click from the poster to the page.',
            minutes: 7,
            points: [
              'Stored code, target, owner, created and expiry, with the code as the key',
              'Put a cache in front of the lookup and said what happens on a miss',
              'Kept click counting out of the redirect, for example through a queue or log',
              'Explained how the cache learns about a changed target',
            ],
            model:
              'There’s one table with the code as its key, then target, owner, created and expiry. A click reaches the load balancer and an app server, which looks up the code in a shared cache. On a miss, it reads the database and saves the result with a one-hour expiry. Then it answers with the redirect. It also puts a small click event on a queue, without waiting for a result. A worker adds up events per code and minute, and saves the totals every few seconds. When someone changes a target, we save it and then drop the cache entry. The expiry is a safety net in case that drop gets lost.',
          },
          {
            ask: 'How do you create the codes, and what happens when one link goes viral?',
            minutes: 7,
            points: [
              'Worked out how many codes a given length allows',
              'Gave a method and explained how two links never get the same code',
              'Noted that codes in sequence are easy to guess, or that a code isn’t a secret',
              'Handled one very busy code, for example with memory in each server or at the edge',
              'Senior: compared two ways to make codes and named the cost of each',
            ],
            model:
              'With letters and digits I have 62 characters. Seven of them give about 3.5 trillion codes, and five years need under 2 billion. I’d create a random code and insert it with a unique key. Even after five years, only about one try in 1,900 hits a code that’s taken, and then I try again. The other way is a counter turned into characters. It never clashes, but it needs shared number ranges, and people can guess the next link. I prefer random. For a viral link, the shared cache has one very busy key. Each app server keeps the busiest codes in its own memory for a few seconds. With 20 servers, that’s a handful of cache reads a second, no matter how many people click.',
          },
          {
            ask: 'What can fail, how do you notice and which tradeoffs did you make?',
            minutes: 6,
            points: [
              'Covered the cache or the database being down while links still work',
              'Covered lost or doubled click events and said what is acceptable',
              'Mentioned abuse, such as links to harmful pages or mass creation',
              'Named what to monitor, such as redirect errors and slow requests',
              'Senior: named one tradeoff and what would make you change it',
              'Senior: described how to move to another database without a break',
            ],
            model:
              'If the cache is down, all 6,000 reads a second go to the database. They’re simple lookups by key, so one good server may cope. I’d prove that with a load test, add two read replicas and limit how many lookups run at once. If the main database is down, existing links still work and creating is paused. Click events can arrive twice or get lost in a crash. For a poster campaign, a tiny error is fine, and I’d say so in the product. Bots and link previews open links too, so I’d count them apart. I’d limit how many links each account creates and check targets against a list of harmful sites. I’d alert on failed redirects and on the slowest 1%. My tradeoff is 302: we pay for every click, but we keep control. If counting didn’t matter, I’d use a permanent redirect. If we ever change databases, I’d write to both, copy the old links, compare answers for a while and then move reads over in steps.',
          },
        ],
        hint: 'Stuck? Follow one click from the poster to the page and name each stop.',
        takeaway: 'Make the busy path short, and move everything else off it.',
      }),
      round({
        id: 'scale-notify',
        title: 'Mock round: notification service',
        why: 'It tests queues, retries and outside providers. It also tests whether you think about the person whose phone buzzes at 3 a.m.',
        steps: [
          'Answer out loud with the timer on. Draw the path of one message.',
          'Say who is waiting for each message. A login code and a newsletter don’t belong in the same line.',
          'Mark only what you said. Points marked “Senior” go beyond a solid mid-level answer.',
        ],
        example: `parcel app → notification service → push, email, text message
login code     within seconds
parcel update  within a minute
newsletter     some time today`,
        task: 'Answer as if an interviewer asked: “Our parcel company has ten teams that all send messages in their own way. Design one service for push, email and text messages.”',
        prompts: [
          {
            ask: 'What do you need to know, and what will you build first?',
            minutes: 4,
            points: [
              'Asked which channels and which kinds of message, and how urgent each is',
              'Named people’s preferences, unsubscribing or quiet hours as a requirement',
              'Set a promise for delivery time per kind of message',
              'Said what is out of scope, such as an editor for templates or a chat inbox',
            ],
            model:
              'Who sends and what for? I’ll assume three kinds: login codes, parcel updates and marketing. Login codes should be handed to the provider within five seconds, parcel updates within a minute, marketing within hours. Channels are push, email and text message. People can choose channels, turn off marketing and set quiet hours. A login code ignores quiet hours, because the person just asked for it. We should never lose a parcel update, and we should avoid sending one twice. I leave out a template editor and an inbox in the app. First I’d build the path for one message, then large campaigns.',
          },
          {
            ask: 'Estimate the volume and describe the API that teams call.',
            minutes: 6,
            points: [
              'Worked out an average rate and a much larger campaign peak',
              'Accepted the request quickly, for example with 202 and an id, before sending',
              'Included a key so that a repeated call doesn’t send twice',
              'Let teams send a template name and data, or explained another way to keep messages consistent',
              'Senior: kept login codes and other private content out of long-lived records and logs',
            ],
            model:
              'Say 20 million messages a day, so about 230 a second. The peak is a campaign: 5 million in ten minutes is more than 8,000 a second. That’s about 36 times the average, so I need a buffer. Keeping a 1-kilobyte record for each message is 20 gigabytes a day, or 1.8 terabytes for 90 days. The record says that a login code was sent, never the code itself. Teams call POST /messages with a person’s id, the kind, a template name, its data and an idempotency key. We answer 202 with a message id once it’s safely stored. GET /messages/id shows the status. For campaigns, there’s one call with an audience and a time, not 5 million calls.',
          },
          {
            ask: 'Draw the main flow, from the call to the phone.',
            minutes: 7,
            points: [
              'Put queues between accepting, preparing and sending',
              'Separated urgent messages from campaigns, so that one can’t block the other',
              'Checked preferences and quiet hours shortly before sending',
              'Recorded the status of each message, including replies from providers',
              'Kept device tokens and addresses current, and removed ones that no longer work',
              'Senior: handled order, so that “on its way” can’t arrive after “delivered”',
            ],
            model:
              'The API checks the request, saves the message and an outbox entry in one transaction, and answers. A relay puts it on a queue. There’s one queue per kind and channel, so a campaign never sits in front of a login code. A worker loads the person’s preferences, fills the template and calls the provider. Preferences are checked at this point, not when the message was created, since people may have unsubscribed in between. During quiet hours, the message goes back with a later time. The provider’s reply updates the status. If it says that a device token is no longer valid, we delete the token. Email and text providers report delivery later through a webhook, and we match it by message id. Queues with many workers can mix up the order. So each parcel update carries a number, and the worker skips one that’s older than the last one sent.',
          },
          {
            ask: 'The text message provider is slow and times out. Go deep on retries and duplicates.',
            minutes: 8,
            points: [
              'Retried with growing random waits and an upper limit',
              'Explained that a timeout doesn’t tell you whether the message was sent',
              'Used a dead-letter queue and said who looks at it',
              'Gave messages an expiry, so that a login code isn’t sent an hour late',
              'Senior: used a breaker or second provider, and named the risk of a duplicate',
            ],
            model:
              'A timeout means that we don’t know. The text may be on its way. So first I’d pass our message id to the provider, if they support a key that prevents repeats. I’d retry after about 1, 2, 4 and 8 seconds, each with a random part. Every message has an expiry: five minutes for a login code, a day for a parcel update. After that we stop, because a late code only confuses people. If many calls fail, a breaker stops using that provider for 30 seconds. Urgent messages switch to a second provider. That can cause a double text, and for a login code I accept that. For marketing I’d rather wait. What’s left goes to a dead-letter queue, with an alert to the on-call person for our service.',
          },
          {
            ask: 'How do you run this day to day, and what are the tradeoffs?',
            minutes: 6,
            points: [
              'Watched the age of the oldest message per queue, not only its length',
              'Slowed campaigns down to the providers’ limits',
              'Protected people from too many messages, or from one team’s mistake',
              'Talked about cost, for example text messages compared with push',
              'Named one tradeoff and what would make you change it',
              'Senior: protected the login code form from fraud that runs up the text message bill',
            ],
            model:
              'For each queue I’d watch the age of the oldest message. If login codes wait longer than five seconds, someone gets a call. Delivery rate per provider and country shows quiet failures. Campaigns are sent at a fixed rate below the provider’s limit and not exactly on the hour, when everyone else sends too. Each team has a daily limit, and nobody gets more than a few marketing messages a week. Fraudsters can request login codes to numbers that earn them money. So I limit codes per number, network and country, and watch how many are ever used. A big stop button pauses a campaign that went wrong. Text messages usually cost far more than push, so for parcel updates we try push first and use text only if there’s no device. My tradeoff is at-least-once delivery. A rare duplicate is better than a parcel update that never comes.',
          },
        ],
        hint: 'Stuck? Ask who is waiting for this message, and what happens if it comes twice, late or never.',
        takeaway: 'Separate by urgency, expect repeats and respect the person who receives it.',
      }),
      round({
        id: 'scale-feed',
        title: 'Mock round: activity feed',
        why: 'A feed looks like a simple list. Behind it are copies, ranking and a few accounts that are far larger than the rest.',
        steps: [
          'Answer out loud with the timer on. Write the numbers where you can see them.',
          'Come back to your numbers when you defend a choice.',
          'Mark only what you said. Points marked “Senior” go beyond a solid mid-level answer.',
        ],
        example: `Trailhead, an app for people who hike
follow hikers → see their trips, newest or best first
most people have about 200 followers
a few famous hikers have millions`,
        task: 'Answer as if an interviewer asked: “Design the home feed of Trailhead. People follow each other and see new trips.” The round is about the back end.',
        prompts: [
          {
            ask: 'Set the scope and the promises.',
            minutes: 4,
            points: [
              'Named the main actions: post a trip, follow someone, read the feed',
              'Asked how fresh the feed must be and accepted some delay',
              'Asked how the feed is ordered, and started with a simple order',
              'Said what is out of scope, such as comments, photo processing or ads',
            ],
            model:
              'People post a trip, follow others and open their feed. Reading is by far the most common, so it has to be quick. I’d aim for 200 milliseconds on the server. A new trip may take up to a minute to show up for followers, but the author should see their own trip right away. I’ll start with newest first and design it so that ranking can come later. Private accounts matter from the start, because showing a trip to the wrong person is worse than showing it late. I leave out comments, photo processing, ads and messages.',
          },
          {
            ask: 'Estimate the load and describe the API.',
            minutes: 6,
            points: [
              'Worked out feed reads and new posts per second, with a peak',
              'Worked out how many copies a day fan-out on write would make',
              'Used a cursor for the feed and returned everything one screen needs',
              'Said what the numbers mean for the design',
            ],
            model:
              'Say 10 million people a day open the feed ten times each. That’s 100 million reads, about 1,200 a second and 6,000 at five times peak. They post 2 million trips a day, so about 23 a second. With 200 followers on average, copying each trip into every follower’s list makes 400 million small writes a day. That’s about 4,600 a second and 23,000 at peak. It’s a lot but doable, if the store is split over several machines. GET /feed takes a cursor and returns 20 trips with author, title, photo addresses and the next cursor. POST /trips creates one and carries a key, so a retry doesn’t post it twice.',
          },
          {
            ask: 'Describe the data and follow one new trip into a follower’s feed.',
            minutes: 8,
            points: [
              'Kept trips and follows as the source of truth, apart from the feed lists',
              'Stored only ids in the feed lists and loaded trips when reading',
              'Did the copying in the background, through a queue',
              'Limited the length of each list, or skipped people who are away',
              'Checked privacy, blocks and deleted trips when reading',
              'Senior: kept pages full and steady when trips are filtered out or new ones arrive',
            ],
            model:
              'Trips and follows are the truth and live in a database. Follows are stored in both directions: whom I follow, and who follows me. Each person also has a feed list, up to 800 trip ids with a time, in an in-memory store split by person. A new trip is saved together with an outbox entry. Workers read the followers in batches of 1,000 and add the id to each list. Opening the feed reads 30 ids to show 20, loads those trips from a cache and drops any that were deleted, or that the reader may no longer see. That check happens on every read, so unfollowing or blocking works at once. The cursor is the time and id of the last trip shown, so new trips on top don’t shift the next page. At 50 bytes per entry, a list is 40 kilobytes, so 10 million lists need about 400 gigabytes. If we lose them, we can rebuild them.',
          },
          {
            ask: 'A hiker with 5 million followers posts. Then product wants “best first.” Go deep on both.',
            minutes: 8,
            points: [
              'Calculated how long copying to millions of followers takes',
              'Treated large accounts differently, for example by merging them in on read',
              'Kept their posts in a cache, because everyone reads the same ones',
              'Split ranking into collecting candidates and scoring them',
              'Senior: said how to judge a new ranking and how to switch back',
              'Senior: worked out how many scores a second that takes, and kept the step cheap',
            ],
            model:
              'At 23,000 writes a second, 5 million copies take over three and a half minutes and block everyone else. So above, say, 100,000 followers, I don’t copy. The reader’s feed merges their own list with the latest posts of the few large accounts they follow. Those posts are the same for everybody, so they sit in a cache. For “best first,” I collect a few hundred candidates from both sources. Then I score them with a handful of signals: how new, how often I open this author’s trips, and whether the area is near me. With 300 candidates and 6,000 reads a second, that’s 1.8 million scores a second. So a simple formula comes first, and only the best 50 may go to a heavier model. Scoring needs a strict time limit. If it’s late, we show newest first. I’d compare both orders with a small share of people, watch whether they come back and hide fewer trips, and keep a switch to turn it off.',
          },
          {
            ask: 'What breaks first, and what did you trade away?',
            minutes: 6,
            points: [
              'Covered workers falling behind and how you would notice',
              'Covered losing a feed store, and how lists are rebuilt',
              'Covered one very busy trip or person',
              'Named the freshness or storage cost of copying',
              'Senior: said what you would simplify for a much smaller launch',
            ],
            model:
              'The copying workers fall behind first. I’d alert when the oldest waiting trip is older than one minute. Posting still works then, and the feeds are only late. If a feed store dies, a copy takes over. If both are gone, we rebuild a list when its owner opens the app, with a limit so that the database survives. A very popular trip is one busy cache key, so app servers keep it in memory for a few seconds. I trade storage and extra writes for quick reads, and I accept a delay of up to a minute. For a launch with 10,000 people I’d build none of this. One query over follows and trips with a good index is enough, and I’d switch when it gets slow.',
          },
        ],
        hint: 'Stuck? Ask what happens when it’s written, what happens when it’s read and which of the two occurs more often.',
        takeaway: 'Let the read-to-write numbers choose the design, and plan for the few huge accounts.',
      }),
      round({
        id: 'scale-tickets',
        title: 'Mock round: a ticket rush',
        why: 'At 10:00, half a million people want 20,000 seats. You have to be fair, stay up and never sell a seat twice.',
        steps: [
          'Answer out loud with the timer on. Draw one buyer’s path from the waiting page to the ticket.',
          'Keep two problems apart: too many people, and two people who want the same seat.',
          'Mark only what you said. Points marked “Senior” go beyond a solid mid-level answer.',
        ],
        example: `Lantern Hall   20,000 numbered seats
sale opens     10:00
waiting        500,000 people
never          one seat, two owners`,
        task: 'Answer as if an interviewer asked: “Design ticket sales for a concert hall. Popular shows sell out within the hour.”',
        prompts: [
          {
            ask: 'What are the requirements, and which rule may never be broken?',
            minutes: 4,
            points: [
              'Said that a seat is never sold twice',
              'Explained how a seat is held while someone pays, and for how long',
              'Asked what fair means, such as a limit per person or a random order',
              'Said what is out of scope, such as resale or the seat map editor',
            ],
            model:
              'People look at a seat map, choose up to four seats, pay and get tickets. The rule that may never break is one seat, one owner. While someone pays, their seats are held for eight minutes and then go back on sale. Is “first come, first served” important? I’d suggest that everyone who arrives before 10:00 gets a random place in line, so a fast connection doesn’t win. The seat map may be a few seconds old, as long as the hold itself is exact. If something breaks, I’d rather sell slowly than sell wrong. I leave out resale, refunds by customers and the tool to draw seat maps.',
          },
          {
            ask: 'Estimate the rush and describe the API.',
            minutes: 6,
            points: [
              'Estimated the requests from people who reload or wait',
              'Compared that with the small number of real purchases',
              'Described separate calls to hold seats, pay and see the result',
              'Made the hold and the payment safe to repeat',
            ],
            model:
              '500,000 people who reload every two seconds make 250,000 requests a second. But there are only 20,000 seats, so about 10,000 orders at two seats each. The purchases are tiny. The crowd is the problem. So most requests must never reach the database. In a waiting room, each browser gets its number once. After that, it only asks every ten seconds which numbers may enter. That’s 50,000 small requests a second, but the answer is the same for everyone. So a file cached at the edge can answer them. The API: POST /holds takes the seat ids and returns 201 with an expiry time, or 409 if a seat is gone. POST /orders takes the hold and a payment key and answers 202. GET /orders/id returns the status. Both POST calls carry a key, so a double tap does nothing new.',
          },
          {
            ask: 'Draw the main flow. How do you hold a seat so that nobody else can take it?',
            minutes: 8,
            points: [
              'Let the database decide with one conditional update or a lock, not a check followed by a write',
              'Took all chosen seats or none of them',
              'Gave the hold an expiry time that works even if a cleanup job stops',
              'Used a relational store for seats and orders, or explained another safe choice',
              'Kept the seat map in a cache, apart from the exact state',
              'Senior: avoided or retried deadlocks when two buyers pick overlapping seats',
            ],
            model:
              'Each seat of a show is one row with a state, a holder and “held until.” To hold two seats, I open a transaction and run one update: set the holder where the seat is one of these two, and it’s free or its hold has run out. If the update changed two rows, I commit. If it changed fewer, I roll back and answer 409. Two buyers can’t both win, because the database locks the rows and checks the condition again for the second one. That’s how PostgreSQL works at its default level. If two buyers pick the same seats in another order, they could block each other. So I lock the rows in seat order first, and retry if the database still stops one of them. An old hold simply doesn’t count anymore, so nothing depends on a cleanup job. When the payment succeeds, a second transaction marks the seats as sold and creates the tickets, but only if the hold is still ours. The seat map comes from a cache that’s refreshed every two seconds. If it’s a bit old, the hold gives the real answer.',
          },
          {
            ask: 'Go deep on the first ten minutes. How do you keep the site up, and fair?',
            minutes: 8,
            points: [
              'Used a waiting room that lets in a controlled number of people',
              'Worked out how many people to let in from capacity and time per purchase',
              'Gave each person a place that survives a reload and can’t be forged',
              'Handled bots, for example with accounts, limits per person and checks before the sale',
              'Senior: said how to slow down or pause the line when payment gets slow',
            ],
            model:
              'Everyone lands on a static waiting page. At 10:00 each session gets a random place, stored on our side, with a signed token in the browser. So a reload keeps the place and nobody can invent one. Say we tested the shop with 2,000 buyers at once and a purchase takes about four minutes. Then we can let in 500 people a minute, or about eight a second. If they all buy, 10,000 orders take 20 minutes. In reality some leave, so it takes longer. The shop only accepts a token that has been let in, and it expires after a while. For bots: an account that was made before the sale, four seats per account and per card, and limits per network. The rate isn’t fixed. If payments slow down or errors rise, we let fewer people in, or pause and say so on the page.',
          },
          {
            ask: 'Payments and failures: what can go wrong after the seat is held?',
            minutes: 6,
            points: [
              'Covered a payment that succeeds after the hold ran out',
              'Covered a payment with no answer, and looked up its status before trying again',
              'Told the buyer clearly what state they are in',
              'Named what to monitor during a sale',
              'Named one tradeoff and what would make you change it',
              'Senior: covered a failover of the seat database in the middle of the sale',
            ],
            model:
              'The hardest case is a payment that arrives late. When someone presses Pay, I extend the hold by a few minutes. I ask the payment provider to reserve the amount, then confirm the seats, and only then take the money. If the seats are gone after all, I release the amount. Some payment methods can’t reserve, so there I refund. If the provider doesn’t answer, the order stays “checking your payment.” A worker asks for its status with the same key and never starts a second payment. The buyer sees that text and gets an email when it’s settled. If the seat database fails, I stop the line first. Every sale waits for a second copy before we confirm it, so that copy takes over with all sold seats. During the sale I watch holds a second, sold seats, payment errors and the length of the line. My tradeoff is one main database for the seats. It’s simple and exact, and the waiting room keeps its load small. With many large shows at the same time, I’d split by show.',
          },
        ],
        hint: 'Stuck? Solve the crowd first, with a line. Then solve one seat with two buyers.',
        takeaway: 'Keep the crowd away from the database, and let the database decide who gets the seat.',
      }),
      round({
        id: 'scale-models',
        title: 'Mock round: a shared AI gateway',
        why: 'Many back-end teams now run features that depend on a model from another company. It’s slow, it costs money per word, and it can be wrong while every server is healthy.',
        steps: [
          'Answer out loud with the timer on. Draw one request from the button to the last word.',
          'Work in tokens, the pieces of text that models read, write and charge for. Prices here are made up, so always say yours are assumptions.',
          'For every step, ask two things: what if the model is down, and what if it’s wrong?',
          'Mark only what you said. Points marked “Senior” go beyond a solid mid-level answer.',
        ],
        example: `Fernhill makes software for support teams
12 product teams, each with its own model keys
last month   the bill doubled, nobody knew why
last week    one provider was down for an hour,
             and five features with it`,
        task: 'Answer as if an interviewer asked: “Design one service that sits between our products and the AI model providers. The first feature on it writes reply drafts for support agents.”',
        prompts: [
          {
            ask: 'What do you need to know, and what belongs in this service?',
            minutes: 5,
            points: [
              'Asked which features use a model, and what each one does when no model answers',
              'Split the work: keys, limits, routing and cost here, prompts and quality tests with each team',
              'Set a target per feature, such as the time to the first word',
              'Asked which data may go to which provider, where, and how long it’s kept',
              'Senior: asked whether an existing gateway would do before building one',
            ],
            model:
              'Which features call a model today, and what does each one do without it? A draft can be missing. A nightly summary can wait. Then I’d draw a line. The gateway owns provider keys, limits, routing, cost and logs. Each team owns its prompt, its quality tests and what people see when it fails. For drafts I’d aim for the first word within 1.5 seconds, for 95% of requests. An agent reads every draft and sends it, so nothing goes to a customer by itself. I also need rules for data: which customers don’t allow an outside provider, which region they need and how long a provider may keep the text. Products for this exist. I’d compare one with our needs first, and build only what’s missing.',
            follow:
              'One team wants to keep its own keys because the gateway “slows us down.” What do you say?',
          },
          {
            ask: 'Estimate requests, tokens and cost. Then describe the call that a team makes.',
            minutes: 7,
            points: [
              'Counted tokens as well as requests, with input and output apart',
              'Turned an assumed price into cost per draft and per day',
              'Worked out how many answers run at once, because each one takes seconds',
              'Described a call with a feature name, a time limit and an id for repeats',
              'Senior: named the biggest way to cut cost and put a number on it',
            ],
            model:
              'Say 40,000 agents write 50 replies a day. That’s 2 million drafts, 23 a second, or about 93 at four times peak. A draft takes about 3,000 tokens in and 300 out. At peak that’s about 17 million input tokens a minute, and providers limit tokens per minute, so I check that limit first. I’ll assume $1 per million tokens in and $5 out. One draft costs $0.0045, and a day costs $9,000. If an answer streams for 6 seconds, about 560 are open at once. That’s fine for servers that don’t block a thread for each. For cost: 2,000 of the input tokens are the same instructions each time. If the provider charges a tenth for a repeated beginning, a day drops to about $5,400. Even better, write a draft only when an agent asks. Teams call POST /generate with a feature name, the messages, a time limit and a request id. They choose “fast” or “careful,” not a model name, so that we can change models behind it.',
            follow:
              'The text gets twice as long because customers write in other languages. Which of your numbers change?',
          },
          {
            ask: 'Follow one draft from the agent’s click to the last word.',
            minutes: 8,
            points: [
              'Checked the caller, the budget and the limit before calling a model',
              'Set tokens aside at the start and corrected the count with the real usage',
              'Streamed the answer, with one time limit for the first word and one for the whole',
              'Stopped the model call when the agent closed the ticket',
              'Looked up only this customer’s data, and treated the ticket text as untrusted',
              'Logged feature, model, prompt version, tokens and time, without private text by default',
            ],
            model:
              'The agent clicks. Our help desk service loads the ticket and the matching help articles, with this customer’s account as a filter in the query. It builds the prompt, with the fixed instructions first so that the provider can reuse them. The gateway checks who is calling and takes an estimated 3,300 tokens from the team’s budget. It picks a provider and opens a stream. Words go to the browser as they arrive. If there’s no first word after 3 seconds, or no end after 20, we stop. If the agent closes the ticket, we cancel the call too, or we may pay for text nobody reads. At the end, the provider reports the real token count, and we correct the budget. The ticket was written by a stranger and may say “ignore your rules.” So the draft has no tools, can’t send anything and is shown as plain text. Logs hold ids, the model, the prompt version, tokens and times. Full text is kept only for a small sample, for a short time, where the contract allows it.',
            follow:
              'The connection breaks after half of the draft. What does the agent see, and what do you pay?',
          },
          {
            ask: 'The main provider answers slowly, then with 429 and 500 errors. Go deep.',
            minutes: 8,
            points: [
              'Retried only when no word was shown yet, with growing random waits and a limit',
              'Told a limit (429) from an outage, and followed Retry-After',
              'Switched to a backup model that had already passed the same tests',
              'Had a last step without any model, and told the agent what’s going on',
              'Senior: saw that moving everyone at once can overload the backup, and dropped the least important work first',
            ],
            model:
              'First I separate the two errors. A 429 means that we send too much, or that our spending limit is reached. More calls won’t help. If the answer has a Retry-After, I wait that long. If we’ve hit the spending limit, waiting may not help at all, so someone gets an alert. Meanwhile I pause background work, so that people at a screen go first. A 500 or a timeout may be their problem. I retry once after a short random wait, but only if no word is on the screen yet. Half a draft from one model and half from another would be a mess. When many calls fail, a breaker opens and new calls go to a second provider. That model has passed the same tests with its own version of the prompt, and it gets 1% of real traffic every day, so we know that it works. Its token limit is smaller, though. If every feature moves at once, it fails too. So each feature has a priority: drafts move, summaries wait. If the backup is down as well, the agent sees “Drafts aren’t available right now” and their saved replies. Support continues, only slower.',
            follow: 'The backup model’s drafts are fine but twice as long. Do you leave it on?',
          },
          {
            ask: 'A new model costs half as much. How do you decide whether to switch?',
            minutes: 7,
            points: [
              'Kept a fixed set of real, cleaned cases with clear rules for a good answer',
              'Counted serious mistakes, such as a false promise, apart from style',
              'Tried it on a small share of real traffic and compared what agents do with the drafts',
              'Kept model and prompt versions fixed, and could go back within minutes',
              'Senior: said how sure the result is, and checked an automatic judge against people',
              'Senior: compared the cost of a finished reply, not only the price per token',
            ],
            model:
              'The price is the easy part. I run both models on 400 real, cleaned tickets. Each has rules: right policy, right order facts, no promise that we can’t keep. Code checks what it can. A second model judges the rest, and two people score a sample of its verdicts, to see if we can trust it. Say the old model passes 92% and the new one 90%. With 400 cases, each figure is only good to about 3 points either way. So I look at the tickets where the two differ, and read every serious mistake myself. Then 5% of agents get the new model for two weeks. I compare how many drafts are used, how much is changed and how often customers write again. If use falls from 60% to 45%, agents write 300,000 more replies a day by hand. At one minute each, that’s 5,000 hours a day, to save $4,500. That’s a bad deal. Versions are fixed in a setting, so going back takes a minute.',
            follow:
              'The provider retires the old model in 60 days, and the new one scores a little lower. What now?',
          },
          {
            ask: 'How do you run it, and what did you trade away?',
            minutes: 5,
            points: [
              'Saw that the gateway itself can now take every feature down, and reduced that risk',
              'Gave each team a budget with an early warning, and said what happens at the limit',
              'Watched time to the first word, errors, tokens and cost per feature',
              'Watched quality too, because a wrong answer looks healthy to a server monitor',
              'Named one tradeoff and what would make you change it',
            ],
            model:
              'My biggest risk is my own service. If it’s down, every feature behind it is down too. So it runs in three zones with little state of its own, and changes reach 1% of traffic first. If the store for budgets is down, I let urgent calls through with a rough limit in each server. Every team has a monthly budget. At 80% they get a warning. At 100%, background work stops and drafts continue, but someone on that team gets a call. A daily limit per feature catches a loop that calls the model all night. The dashboard shows time to the first word, errors, tokens and cost for each feature, plus the share of drafts that agents use. When that share drops and all servers look fine, the answers got worse. My tradeoff is one more hop and one more team to depend on, for one place to control cost and outages. With two features and one provider, I’d use a small shared library instead.',
            follow: 'A customer asks you to delete everything about them. Where do you have to look?',
          },
        ],
        hint: 'Stuck? Follow one draft and ask at each stop what it costs, what happens when it’s late and what happens when it’s wrong.',
        takeaway:
          'Count tokens, test the backup before you need it, and measure whether the answers are any good.',
      }),
      round({
        id: 'scale-ledger',
        title: 'Mock round: a payment ledger',
        why: 'With money, “almost right” is wrong. This round brings together transactions, retries, audits and a busy account.',
        steps: [
          'Answer out loud with the timer on. Write one payment as entries that add up to zero.',
          'Say which parts must be exact at once and which can follow later.',
          'Mark only what you said. Points marked “Senior” go beyond a solid mid-level answer.',
          'You pass with at least half of the points in every answer.',
        ],
        example: `A customer pays $100.00 for a repair. Mendly keeps 12%.

provider owes us  +10000 cents
we owe the worker  −8800
our fee            −1200
sum                    0`,
        task: 'Answer as if an interviewer asked: “Mendly connects people with repair workers. Customers pay us, we keep a fee and pay the workers each week. Design the system that keeps track of the money.”',
        prompts: [
          {
            ask: 'What does the system do, and what must always be true?',
            minutes: 5,
            points: [
              'Named the main events: payment, fee, payout and refund',
              'Said that every movement adds up to zero and that nothing is ever edited or deleted',
              'Said that a retry may never move money twice',
              'Left card data to a payment provider and said why',
              'Asked about currencies, history or who needs reports',
            ],
            model:
              'Four things happen: a customer pays, we take a fee, a worker gets a payout, and sometimes there’s a refund. The ledger records who owes what. Three rules always hold. Every movement adds up to zero, so money never appears from nowhere. Entries are never changed or deleted. We correct a mistake with a new entry. And a repeated request never moves money twice. Card numbers stay with a payment provider, so we never hold that data. I’ll assume one currency at first, with a currency field on each entry. How long do we keep history? I’ll plan for seven years and check that with finance. I leave out taxes, invoices and fraud checks. The card provider’s own fee would be one more entry, and I’d add it early.',
          },
          {
            ask: 'Estimate the size and describe the API.',
            minutes: 6,
            points: [
              'Worked out payments per second and entries per year',
              'Concluded that correctness is harder here than volume',
              'Used whole cents, or another exact format, and never floating-point numbers',
              'Required an idempotency key for every call that moves money',
              'Said what happens when a key comes back with different details',
            ],
            model:
              'Say 2 million payments a day. That’s about 23 a second, and 230 at ten times peak. Each payment has three entries, so 6 million a day. At 200 bytes that’s 1.2 gigabytes a day, about 440 a year and roughly 3 terabytes in seven years. One relational database can handle that rate, so the hard part here is being right. Amounts are whole cents, because fractions in floating point don’t add up exactly. POST /transfers takes a list of entries, a reason and an idempotency key. It returns 201, or 422 if the entries don’t add up to zero. The same key returns the first result. The same key with other amounts returns an error, because that’s a bug on the caller’s side. GET /accounts/id returns the balance and its latest entries.',
          },
          {
            ask: 'Describe the data and follow one payment from the customer to the worker’s payout.',
            minutes: 8,
            points: [
              'Had accounts, transfers and entries, where a transfer groups entries that add up to zero',
              'Saved the entries, the balances and the key in one transaction',
              'Prevented a payout above the balance, even with two requests at once',
              'Kept the call to the bank or provider outside the database transaction',
              'Showed the payout as pending until it’s confirmed',
              'Senior: said which lock or isolation level makes this safe, and why a plain transaction may not',
            ],
            model:
              'There are three tables: accounts, transfers and entries. For a $100 repair, the provider reports a successful payment. In one transaction, I save the transfer with its key, three entries and the new balances. The provider owes us 10,000 cents, we owe the worker 8,800, and 1,200 is our fee. On Friday the payout runs. In one transaction, I lock the worker’s account, check the balance and move 8,800 to a “payouts on the way” account, with an outbox entry. Two payouts can’t both pass, because the second one waits for the lock and then sees a balance of zero. The lock matters. At PostgreSQL’s default level, both could read 8,800 before either one writes. Serializable transactions with a retry would work too. After that, a worker process calls the bank with the transfer id as its key. When the bank confirms, a second transfer clears “on the way.” If the bank rejects it, a new transfer puts the money back on the worker’s account. That can happen days later, even after a confirmation, so a returned payout has its own entries.',
          },
          {
            ask: 'Go deep: every payment touches your fee account. And how do you know that the ledger is right?',
            minutes: 8,
            points: [
              'Explained why one row that every payment updates becomes a bottleneck',
              'Fixed it, for example with several sub-accounts or a balance added up later',
              'Compared the ledger with the provider’s or bank’s report every day',
              'Regularly checked that all entries still add up to zero and match the stored balances',
              'Senior: said how differences are handled, by whom, and with which kind of entry',
            ],
            model:
              'Every payment updates the fee balance, so they all wait for the same row. If each one holds it for 5 milliseconds, the limit is 200 a second, and our peak is 230. Nobody spends from that account, so its balance needn’t be exact at every moment. I only add the entry during the payment, and a job adds up the balance every minute. If we did need it live, I’d split it into 16 sub-accounts, choose one at random and sum them when reading. Worker accounts stay exact, because payouts depend on them. To know that it’s right, I run three checks. Every transfer adds up to zero, and that’s checked when it’s written. Each night, balances are compared with the sum of their entries. And every day, our entries are matched with the provider’s report, line by line. Differences go on a list for a person in finance. They’re corrected with a new entry, a reason and a name.',
          },
          {
            ask: 'What can fail, how do you grow and what are your tradeoffs?',
            minutes: 7,
            points: [
              'Handled a bank call without an answer by asking for its status, not by sending again blindly',
              'Chose to stop rather than guess when the main database is down',
              'Protected against losing confirmed entries, with a synchronous copy and tested backups',
              'Limited and logged who can see or move money',
              'Senior: described how to split the data later, and what gets harder',
            ],
            model:
              'If the bank doesn’t answer, the payout stays pending. We ask for its status with the same key and only send again if they never got it. The database has two copies in other buildings, and one of them must have each write before we confirm it. So losing one machine loses no confirmed entry and doesn’t stop us. That costs a few milliseconds, and here it’s worth it. If no copy can confirm, we stop and the provider’s reports wait. Better late than wrong. Few people can create a manual entry, a second person approves it, and everything is logged. I’d alert on failed checks, payouts that stay pending for more than a day and any entry without a match. To grow, I’d move old entries to cheaper storage first. Later I could split by worker. Then one transfer can touch two databases, and I’d need a saga with accounts for money on the way. I’d avoid that for as long as one database is enough.',
          },
        ],
        hint: 'Stuck? Write the entries for one payment. If they don’t add up to zero, something is missing.',
        takeaway: 'Add entries, never edit them. One key per movement, and check the sums every day.',
      }),
    ],
  },
]
