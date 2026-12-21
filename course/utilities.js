import { decision } from './workshop.js'
const code = (lesson) => ({ mode: 'js', ...lesson })
const mdn = 'https://developer.mozilla.org/en-US/docs/'
const pause = 'const pause=ms=>new Promise(r=>setTimeout(r,ms));'

export default [
  {
    id: 'utilities',
    since: '3.1.0',
    title: 'JavaScript under the hood',
    summary: 'Write the helpers front-end interviews ask for. Explain timers, promises and `this`.',
    milestone: 'Retry a failing request with a limit, a growing wait and a way to give up early.',
    lessons: [
      decision({
        id: 'util-order',
        title: 'Predict what runs first',
        minutes: 6,
        why: 'A save button shows “Saved” before the save finishes. To fix it, you need to know what JavaScript runs now and what waits its turn.',
        steps: [
          'Your current code always runs to the end first. Nothing interrupts it.',
          'Then the browser empties the microtask queue. Promise callbacks and the code after `await` wait there.',
          'Only then does it take the next task, such as a timer or a click. A `setTimeout` of 0 still waits for every microtask.',
        ],
        example:
          "console.log('A')\nsetTimeout(() => console.log('B'), 0)\nPromise.resolve().then(() => console.log('C'))\nconsole.log('D')",
        task: 'What does the example print?',
        options: [
          [
            'A, C, D, B',
            'The promise is already resolved, but its callback still waits until the current code finishes. D comes first.',
          ],
          [
            'A, D, B, C',
            'The timer was scheduled first, but it is a task. Microtasks such as C run before the next task.',
          ],
          ['A, D, C, B', 'A and D run now. C is a microtask, so it runs next. B is a task and goes last.'],
        ],
        correct: 2,
        hint: 'Sort the lines into three groups: now, microtask, task.',
        takeaway: 'Current code, then microtasks, then the next task.',
        challenge:
          'An endless chain of promise callbacks freezes the page. An endless chain of timers does not. Explain why.',
        model:
          'The browser empties the whole microtask queue before it does anything else. If each callback adds another, the queue never empties, so clicks and painting wait forever. Each timer is a separate task. Between tasks the browser can paint and respond to input.',
        docs: mdn + 'Web/API/HTML_DOM_API/Microtask_guide',
      }),
      code({
        id: 'util-this',
        title: 'Keep `this` attached',
        minutes: 6,
        why: 'A counter works when you call it and breaks when you pass it to another function. The method lost track of its object on the way.',
        steps: [
          'For a regular function, `this` is set by the call. In `cart.add()`, `this` is `cart`. Pass `cart.add` alone and that link is gone.',
          'An arrow function has no `this` of its own. It uses the one from where it was written.',
          'You can also use `cart.add.bind(cart)`, which returns a function that is tied to `cart`. A click handler receives the event as its argument, so write `onClick={() => cart.add()}` there.',
        ],
        example: `const user = {
  name: 'Ana',
  greet() { return 'Hi ' + this.name }
}
const loose = user.greet
loose()                 // TypeError in a module
const tied = () => user.greet()
tied()                  // 'Hi Ana'`,
        task: 'Fix handlerFor(counter) so that it returns a function that works when someone calls it on its own. Pass its argument on to add.',
        starter: `class Counter {
  count = 0
  add(step = 1) {
    this.count += step
    return this.count
  }
}
function handlerFor(counter) {
  return counter.add
}
const addLater = handlerFor(new Counter())
const result = addLater(2)`,
        solution: `class Counter {
  count = 0
  add(step = 1) {
    this.count += step
    return this.count
  }
}
function handlerFor(counter) {
  return (step) => counter.add(step)
}
const addLater = handlerFor(new Counter())
const result = addLater(2)`,
        tests: [
          ['The loose function works', 'result===2'],
          [
            'Each handler keeps its own counter',
            '(()=>{const a=new Counter(),b=new Counter(),x=handlerFor(a),y=handlerFor(b);x();x();y();return a.count===2&&b.count===1})()',
          ],
          ['The default step still applies', 'handlerFor(new Counter())()===1'],
          [
            'Calling it through another object changes nothing',
            '(()=>{const c=new Counter();const o={count:50,run:handlerFor(c)};return o.run()===1&&o.count===50})()',
          ],
        ],
        hint: 'Return an arrow function that calls `counter.add(step)`. The dot sets `this`.',
        takeaway: 'Look at the call, not the definition, to find `this`.',
        docs: mdn + 'Web/JavaScript/Reference/Operators/this',
      }),
      code({
        id: 'util-debounce',
        title: 'Write debounce',
        minutes: 9,
        why: 'A search box sends a request for every letter. Debounce waits for a pause in typing, then runs once.',
        steps: [
          'Keep one timer in a closure. Every call cancels the last timer and starts a new one.',
          'When the timer finally fires, use the arguments from the latest call.',
          'Offer `cancel()`. A screen that goes away should stop its waiting search.',
        ],
        example: `calls    s  se  sea        seat
timer    ×  ×   ✓ runs     ✓ runs
result           'sea'      'seat'`,
        task: 'Write debounce(run, wait). Return a function that calls run once, wait milliseconds after the latest call, with the latest arguments. Give the function a cancel method that drops a waiting call.',
        starter: `function debounce(run, wait) {
  const later = (...args) => run(...args)
  later.cancel = () => {}
  return later
}
const seen = []
const search = debounce(text => seen.push(text), 20)
search('s')
search('se')
search('sea')
const result = new Promise(done => setTimeout(() => done(seen), 60))`,
        solution: `function debounce(run, wait) {
  let timer
  const later = (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => run(...args), wait)
  }
  later.cancel = () => clearTimeout(timer)
  return later
}
const seen = []
const search = debounce(text => seen.push(text), 20)
search('s')
search('se')
search('sea')
const result = new Promise(done => setTimeout(() => done(seen), 60))`,
        tests: [
          ['A burst runs once with the latest text', '(await result).join()==="sea"'],
          [
            'Nothing runs before the pause',
            `(async()=>{${pause}const got=[];const d=debounce(v=>got.push(v),60);d(1);await pause(5);const early=got.length;await pause(110);return early===0&&got.join()==='1'})()`,
          ],
          [
            'A new call restarts the wait',
            `(async()=>{${pause}const got=[];const d=debounce(v=>got.push(v),90);d(1);await pause(50);d(2);await pause(55);const early=got.length;await pause(100);return early===0&&got.join()==='2'})()`,
          ],
          [
            'Runs again after a pause',
            `(async()=>{${pause}const got=[];const d=debounce(v=>got.push(v),15);d(1);await pause(60);d(2);await pause(60);return got.join()==='1,2'})()`,
          ],
          [
            'cancel drops the waiting call',
            `(async()=>{${pause}const got=[];const d=debounce(v=>got.push(v),15);d(1);d.cancel();await pause(50);d(2);await pause(50);return got.join()==='2'})()`,
          ],
          [
            'Two debounced functions do not share a timer',
            `(async()=>{${pause}const got=[];const a=debounce(v=>got.push(v),15),b=debounce(v=>got.push(v),15);a('a');b('b');await pause(60);return got.sort().join()==='a,b'})()`,
          ],
          [
            'Passes every argument on',
            `(async()=>{${pause}let got;const d=debounce((...x)=>{got=x},10);d(1,2,3);await pause(40);return got.join()==='1,2,3'})()`,
          ],
        ],
        hint: 'Declare `let timer` outside the returned function. Start each call with `clearTimeout(timer)`.',
        takeaway: 'Debounce waits for quiet. Use it when only the last event matters.',
        challenge:
          'Debounce does not fix every search bug. What can still go wrong after the request is sent?',
        model:
          'Two requests can still be in flight, and the older reply can arrive last. I would cancel the previous request with an AbortController or ignore any reply that is not for the latest query. I would also show that a search is running and keep the previous results on screen until new ones arrive.',
        docs: mdn + 'Glossary/Debounce',
      }),
      code({
        id: 'util-throttle',
        title: 'Write throttle',
        minutes: 10,
        why: 'A page updates a progress bar while someone scrolls. Debounce would freeze the bar until they stop. Throttle keeps it moving at a steady rate.',
        steps: [
          'Run the first call at once, then start a waiting period.',
          'During the wait, remember only the latest arguments.',
          'When the wait ends, run the remembered call if there is one and wait again. Otherwise the final position would be lost.',
        ],
        example: `calls   1  2  3        4
time    0  10 20   50  200
runs    1          3   4`,
        task: 'Write throttle(run, wait). Run the first call immediately. After that, run at most once per wait. If calls arrive during the wait, run the latest one when the wait ends.',
        starter: `function throttle(run, wait) {
  return (...args) => run(...args)
}
const seen = []
const move = throttle(x => seen.push(x), 30)
move(1)
move(2)
move(3)
const result = new Promise(done => setTimeout(() => done(seen), 90))`,
        solution: `function throttle(run, wait) {
  let waiting = false
  let latest = null
  const finish = () => {
    if (latest) {
      const args = latest
      latest = null
      setTimeout(finish, wait)
      run(...args)
    } else waiting = false
  }
  return (...args) => {
    if (waiting) {
      latest = args
      return
    }
    waiting = true
    setTimeout(finish, wait)
    run(...args)
  }
}
const seen = []
const move = throttle(x => seen.push(x), 30)
move(1)
move(2)
move(3)
const result = new Promise(done => setTimeout(() => done(seen), 90))`,
        tests: [
          ['Runs the first and the latest call', '(await result).join()==="1,3"'],
          [
            'The first call runs at once',
            '(()=>{const got=[];throttle(v=>got.push(v),50)(7);return got.join()==="7"})()',
          ],
          [
            'A single call runs once',
            `(async()=>{${pause}const got=[];throttle(v=>got.push(v),15)(1);await pause(70);return got.join()==='1'})()`,
          ],
          [
            'A call after a long pause runs at once',
            `(async()=>{${pause}const got=[];const t=throttle(v=>got.push(v),15);t(1);await pause(70);t(2);return got.join()==='1,2'})()`,
          ],
          [
            'The late call starts a new wait',
            `(async()=>{${pause}const got=[];const t=throttle(v=>got.push(v),70);t(1);t(2);await pause(90);const second=got.join();t(3);const held=got.join();await pause(120);return second==='1,2'&&held==='1,2'&&got.join()==='1,2,3'})()`,
          ],
          [
            'Steady calls keep running',
            `(async()=>{${pause}const got=[];const t=throttle(v=>got.push(v),40);for(let i=0;i<12;i++){t(i);await pause(10)}await pause(90);return got[0]===0&&got.at(-1)===11&&got.length>=3&&got.length<=8})()`,
          ],
        ],
        hint: 'Use a `waiting` flag and a `latest` list of arguments. When the timer ends, either run `latest` and start another wait, or clear the flag.',
        takeaway: 'Throttle keeps a steady rate. Decide what happens to the last call.',
        docs: mdn + 'Glossary/Throttle',
      }),
      code({
        id: 'util-memoize',
        title: 'Remember an expensive answer',
        minutes: 7,
        why: 'A price formatter runs for every row on every render. The same input always gives the same text, so one calculation is enough.',
        steps: [
          'Memoize a function by storing each result under its input. Only do this when the same input always gives the same result.',
          'Ask the cache with `has`. A stored `undefined`, `0` or empty text is still an answer.',
          'If the function throws, store nothing, so a later call can try again. Remember that this cache grows forever unless you limit it.',
        ],
        example: `const square = memoize(n => n * n)
square(4)  // works it out: 16
square(4)  // remembered:   16`,
        task: 'Write memoize(work) for a function with one argument. Run work once per different argument and return the stored result after that. Do not store anything when work throws.',
        starter: `function memoize(work) {
  return work
}
let runs = 0
const square = memoize(n => { runs++; return n * n })
square(4)
square(4)
const result = runs`,
        solution: `function memoize(work) {
  const answers = new Map()
  return (input) => {
    if (!answers.has(input)) answers.set(input, work(input))
    return answers.get(input)
  }
}
let runs = 0
const square = memoize(n => { runs++; return n * n })
square(4)
square(4)
const result = runs`,
        tests: [
          ['Works out each input once', 'result===1&&square(4)===16&&square(5)===25'],
          [
            'Remembers undefined and 0',
            '(()=>{let n=0;const f=memoize(x=>{n++;return x?0:undefined});f(0);f(1);f(0);f(1);return n===2&&f(1)===0&&f(0)===undefined})()',
          ],
          [
            'Keeps 1 and "1" apart',
            '(()=>{const f=memoize(x=>typeof x);return f(1)==="number"&&f("1")==="string"})()',
          ],
          [
            'Tries again after an error',
            '(()=>{let n=0;const f=memoize(()=>{if(++n===1)throw Error("no");return "ok"});try{f(1);return false}catch{}return f(1)==="ok"&&n===2})()',
          ],
          [
            'Each function has its own memory',
            '(()=>{const a=memoize(x=>x+1),b=memoize(x=>x+2);a(1);return b(1)===3})()',
          ],
        ],
        hint: 'Create the `Map` once, outside the function you return. An object would turn 1 and "1" into the same key.',
        takeaway: 'Cache pure work. Decide how entries leave before you ship it.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Map/has',
      }),
      code({
        id: 'util-emitter',
        title: 'Build an event emitter',
        minutes: 8,
        why: 'A cart, a header badge and an analytics logger all care when an item is added. An emitter lets the cart announce it without knowing who listens.',
        steps: [
          'Store a set of listeners for each event name.',
          'Return an unsubscribe function from `on`. A component can call it when it goes away.',
          'A listener may unsubscribe while the event is running. That must not make the next listener miss its turn.',
        ],
        example: `const off = cart.on('add', item => showToast(item))
cart.emit('add', 'Mug')   // toast
off()
cart.emit('add', 'Pen')   // nothing`,
        task: 'Write createEmitter(). on(name, listener) adds a listener and returns a function that removes it. emit(name, ...values) calls each listener for that name in the order they were added.',
        starter: `function createEmitter() {
  return {
    on(name, listener) {},
    emit(name, ...values) {}
  }
}
const seen = []
const cart = createEmitter()
cart.on('add', item => seen.push(item))
cart.emit('add', 'Mug')
const result = seen`,
        solution: `function createEmitter() {
  const events = new Map()
  return {
    on(name, listener) {
      if (!events.has(name)) events.set(name, new Set())
      events.get(name).add(listener)
      return () => events.get(name).delete(listener)
    },
    emit(name, ...values) {
      for (const listener of [...(events.get(name) ?? [])]) listener(...values)
    }
  }
}
const seen = []
const cart = createEmitter()
cart.on('add', item => seen.push(item))
cart.emit('add', 'Mug')
const result = seen`,
        tests: [
          ['Listeners receive the value', 'seen.join()==="Mug"'],
          [
            'Listeners run in order with every value',
            '(()=>{const e=createEmitter(),got=[];e.on("x",(a,b)=>got.push("1"+a+b));e.on("x",a=>got.push("2"+a));e.emit("x","p","q");return got.join()==="1pq,2p"})()',
          ],
          [
            'Unsubscribing removes only that listener',
            '(()=>{const e=createEmitter(),got=[];const off=e.on("x",()=>got.push(1));e.on("x",()=>got.push(2));off();off();e.emit("x");return got.join()==="2"})()',
          ],
          [
            'A listener can remove itself without skipping the next',
            '(()=>{const e=createEmitter(),got=[];const off=e.on("x",()=>{got.push("once");off()});e.on("x",()=>got.push("next"));e.emit("x");e.emit("x");return got.join()==="once,next,next"})()',
          ],
          [
            'Names do not mix',
            '(()=>{const e=createEmitter();let n=0;e.on("a",()=>n++);e.emit("b");return n===0})()',
          ],
          ['Emitting with no listeners is fine', '(()=>{createEmitter().emit("nobody",1);return true})()'],
        ],
        hint: 'Loop over a copy, `[...listeners]`, so removing one during the loop is safe.',
        takeaway: 'Every subscription needs a way out. Return it from the same call.',
      }),
      code({
        id: 'util-equal',
        title: 'Compare two values deeply',
        minutes: 9,
        why: 'A settings form should enable Save only when something changed. Two objects with the same contents are still different objects, so `===` says false.',
        steps: [
          'Start with `Object.is(a, b)`. It settles most simple values and treats NaN as equal to NaN.',
          'If either side is not an object, or is null, the values differ. An array and a plain object also differ.',
          'Compare the number of keys, then check that each key exists on both sides and holds equal values. Recursion handles the levels below.',
        ],
        example: `same({ a: 1, b: [2] }, { b: [2], a: 1 })   // true
same({ a: undefined }, {})                  // false
same([1], { 0: 1 })                         // false`,
        task: 'Write same(a, b) for plain objects, arrays and simple values. Key order does not matter. A key that holds undefined is different from a missing key.',
        starter: `function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}
const result = same({ a: 1, b: [2] }, { b: [2], a: 1 })`,
        solution: `function same(a, b) {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  if (keys.length !== Object.keys(b).length) return false
  return keys.every(key => Object.hasOwn(b, key) && same(a[key], b[key]))
}
const result = same({ a: 1, b: [2] }, { b: [2], a: 1 })`,
        tests: [
          ['Key order does not matter', 'result===true'],
          [
            'Finds a difference deep inside',
            'same({a:{b:[1,{c:2}]}},{a:{b:[1,{c:3}]}})===false&&same({a:{b:[1,{c:2}]}},{a:{b:[1,{c:2}]}})===true',
          ],
          [
            'A missing key is not undefined',
            'same({a:undefined},{b:undefined})===false&&same({a:undefined},{})===false',
          ],
          [
            'NaN equals NaN and null is safe',
            'same([NaN],[NaN])===true&&same(null,{})===false&&same(null,null)===true',
          ],
          ['Arrays and objects differ', 'same([1],{0:1})===false&&same([],{})===false'],
          ['Arrays compare in order', 'same([1,2],[2,1])===false&&same([1,2],[1,2,3])===false'],
          ['1 and "1" differ', 'same({a:1},{a:"1"})===false'],
        ],
        hint: 'After the object checks, compare `Object.keys(...).length`, then use `every` with `Object.hasOwn(b, key)` and a call to `same`.',
        takeaway: 'Handle the simple cases first. Then let recursion do the nesting.',
        challenge: 'What would you ask before using this on real data?',
        model:
          'Can the data contain dates, Maps, class instances or loops back to itself? This version would treat two different dates as equal, because neither has its own keys. For a form, I might track which fields changed instead, since that also tells me what to send.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Object/is',
      }),
      code({
        id: 'util-all',
        title: 'Write your own Promise.all',
        minutes: 9,
        why: 'A dashboard loads three panels at once. Rebuilding `Promise.all` shows whether you know how results, order and errors travel through promises.',
        steps: [
          'Return a new promise. Count the results that are still missing.',
          'Store each result at its own position. The fastest one may be last in the list.',
          'Reject on the first error. Wrap each item with `Promise.resolve`, because a plain value is allowed too. An empty list resolves right away.',
        ],
        example: `items     [slow, 5, fast]
arrives   5, fast, slow
result    [slow, 5, fast]   (input order)`,
        task: 'Write all(items) without using Promise.all. Resolve with every result in input order. Reject with the first error. Accept plain values and an empty list.',
        starter: `function all(items) {
  return new Promise((resolve, reject) => {
    const results = []
    items.forEach(item => item.then(value => results.push(value)))
    resolve(results)
  })
}
const later = (value, ms) => new Promise(done => setTimeout(() => done(value), ms))
const result = all([later('slow', 30), later('fast', 5)])`,
        solution: `function all(items) {
  return new Promise((resolve, reject) => {
    const results = []
    let missing = items.length
    if (!missing) resolve(results)
    items.forEach((item, i) => {
      Promise.resolve(item).then(value => {
        results[i] = value
        missing--
        if (!missing) resolve(results)
      }, reject)
    })
  })
}
const later = (value, ms) => new Promise(done => setTimeout(() => done(value), ms))
const result = all([later('slow', 30), later('fast', 5)])`,
        tests: [
          ['Results keep the input order', '(await result).join()==="slow,fast"'],
          [
            'Your code does the work',
            '(async()=>{const real=Promise.all;Promise.all=()=>{throw Error("Write it without Promise.all")};try{return (await all([later(1,2),later(2,1)])).join()==="1,2"}finally{Promise.all=real}})()',
          ],
          [
            'Plain values and undefined are fine',
            '(async()=>{const r=await all([1,later(undefined,2),3]);return r.length===3&&r[0]===1&&r[1]===undefined&&r[2]===3})()',
          ],
          [
            'An empty list resolves',
            '(async()=>{const r=await Promise.race([all([]),later("stuck",100)]);return Array.isArray(r)&&r.length===0})()',
          ],
          [
            'The first error wins',
            '(async()=>{const fail=(m,ms)=>new Promise((_,no)=>setTimeout(()=>no(Error(m)),ms));try{await Promise.race([all([fail("late",40),later(1,5),fail("early",10)].map(p=>(p.catch(()=>{}),p))),later("stuck",200)]);return false}catch(e){return e.message==="early"}})()',
          ],
          [
            'Takes as long as the slowest item, not the sum',
            '(async()=>{const t=Date.now();await all([later(1,60),later(2,60),later(3,60)]);return Date.now()-t<150})()',
          ],
        ],
        hint: 'Write `results[i] = value`, not `push`. Resolve when the counter reaches 0, and once at the start if the list is empty.',
        takeaway: 'Count what is missing. Store results by position. Send the first error out.',
        challenge: 'When would you choose Promise.allSettled for the dashboard?',
        model:
          'With Promise.all, one failing panel hides two good ones. If the panels are independent, allSettled gives me a status for each, so I can show the two that loaded and a retry on the third. I would keep Promise.all when the screen makes no sense without every result.',
        docs: mdn + 'Web/JavaScript/Reference/Global_Objects/Promise/all',
      }),
      code({
        id: 'util-pool',
        title: 'Limit work in progress',
        minutes: 11,
        why: 'Someone drops 200 photos on an uploader. Starting all of them at once can stall the page and overload the server. Three at a time keeps things moving.',
        steps: [
          'Take functions, not promises. A promise has already started its work.',
          'Start a few workers. Each one takes the next task, waits for it, then takes another.',
          'Save each result at the task’s own position, so the output order matches the input.',
        ],
        example: `limit 2
worker 1   task 0 ───── task 2 ──
worker 2   task 1 ── task 3 ──────`,
        task: 'Write pool(tasks, limit). tasks is a list of functions that return promises. Run at most limit at a time, start the next one as soon as a place is free, and resolve with every result in input order.',
        starter: `async function pool(tasks, limit) {
  return Promise.all(tasks.map(task => task()))
}
let active = 0
let most = 0
const upload = (name, ms) => async () => {
  active++
  most = Math.max(most, active)
  await new Promise(done => setTimeout(done, ms))
  active--
  return name
}
const done = await pool([upload('a', 30), upload('b', 5), upload('c', 5), upload('d', 5)], 2)
const result = { done, most }`,
        solution: `async function pool(tasks, limit) {
  const results = []
  let next = 0
  async function worker() {
    while (next < tasks.length) {
      const i = next++
      results[i] = await tasks[i]()
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
  return results
}
let active = 0
let most = 0
const upload = (name, ms) => async () => {
  active++
  most = Math.max(most, active)
  await new Promise(done => setTimeout(done, ms))
  active--
  return name
}
const done = await pool([upload('a', 30), upload('b', 5), upload('c', 5), upload('d', 5)], 2)
const result = { done, most }`,
        tests: [
          ['Never runs more than the limit', 'result.most===2'],
          ['Results keep the input order', 'result.done.join()==="a,b,c,d"'],
          [
            'A free place is used at once',
            '(async()=>{const order=[];const t=(n,ms)=>async()=>{order.push("start "+n);await new Promise(r=>setTimeout(r,ms));order.push("end "+n);return n};await pool([t(0,80),t(1,5),t(2,5),t(3,5)],2);return order.at(-1)==="end 0"})()',
          ],
          ['Fewer tasks than the limit is fine', '(await pool([async()=>1],5)).join()==="1"'],
          ['No tasks gives an empty list', '(await pool([],3)).length===0'],
          [
            'An error reaches the caller',
            '(async()=>{try{await pool([async()=>1,async()=>{throw Error("full")}],1);return false}catch(e){return e.message==="full"}})()',
          ],
        ],
        hint: 'Write an async `worker` with a loop that takes `next++`. Start `limit` workers and wait for all of them.',
        takeaway: 'Pass functions when you want to control when the work starts.',
        docs: mdn + 'Web/JavaScript/Guide/Using_promises',
      }),
      code({
        id: 'util-retry',
        title: 'Retry with care',
        minutes: 13,
        why: 'A save fails once in a while and works on the second try. Retrying at once, forever, turns a small outage into a large one.',
        steps: [
          'Retry only when a second try could help. A lost connection or a 503 might clear up. A 400 means the request itself is wrong.',
          'Wait longer each time: 200 ms, 400 ms, 800 ms. This is exponential backoff. Real clients add a random amount so they do not all come back together.',
          'Set a limit and pass the last error on. Only retry a write that is safe to repeat, for example one that carries an idempotency key.',
        ],
        example: `try 1  503   wait 200
try 2  503   wait 400
try 3  200   done`,
        task: 'Write retry(task, { tries, wait, sleep, canRetry }). Call task up to tries times. After a failure, wait with sleep(ms), starting at wait and doubling each time. Stop at once if canRetry(error) is false. When you give up, throw the latest error. Do not sleep after the last try.',
        starter: `async function retry(task, { tries, wait, sleep, canRetry }) {
  return task()
}
const waits = []
const sleep = async ms => { waits.push(ms) }
let calls = 0
const save = async () => {
  if (++calls < 3) throw Object.assign(Error('Busy'), { status: 503 })
  return 'Saved'
}
const canRetry = error => !error.status || error.status >= 500
let result
try {
  result = await retry(save, { tries: 4, wait: 200, sleep, canRetry })
} catch (e) {
  result = e.message
}`,
        solution: `async function retry(task, { tries, wait, sleep, canRetry }) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task()
    } catch (error) {
      if (attempt >= tries || !canRetry(error)) throw error
      await sleep(wait * 2 ** (attempt - 1))
    }
  }
}
const waits = []
const sleep = async ms => { waits.push(ms) }
let calls = 0
const save = async () => {
  if (++calls < 3) throw Object.assign(Error('Busy'), { status: 503 })
  return 'Saved'
}
const canRetry = error => !error.status || error.status >= 500
let result
try {
  result = await retry(save, { tries: 4, wait: 200, sleep, canRetry })
} catch (e) {
  result = e.message
}`,
        tests: [
          [
            'Succeeds on the third try with growing waits',
            'result==="Saved"&&calls===3&&waits.join()==="200,400"',
          ],
          [
            'Gives up after the limit with the latest error',
            '(async()=>{let n=0;const w=[];try{await retry(async()=>{throw Error("try "+(++n))},{tries:4,wait:10,sleep:async ms=>w.push(ms),canRetry:()=>true});return false}catch(e){return n===4&&e.message==="try 4"&&w.join()==="10,20,40"}})()',
          ],
          [
            'A request that cannot succeed is sent once',
            '(async()=>{let n=0,slept=0;try{await retry(async()=>{n++;throw Object.assign(Error("Bad"),{status:400})},{tries:5,wait:10,sleep:async()=>{slept++},canRetry});return false}catch(e){return n===1&&slept===0&&e.status===400}})()',
          ],
          [
            'A first success never waits',
            '(async()=>{let slept=0;const v=await retry(async()=>0,{tries:3,wait:10,sleep:async()=>{slept++},canRetry:()=>true});return v===0&&slept===0})()',
          ],
          [
            'Each wait finishes before the next try',
            '(async()=>{const log=[];let n=0;await retry(async()=>{log.push("try");if(++n<2)throw Error("x")},{tries:2,wait:20,sleep:ms=>new Promise(r=>setTimeout(()=>{log.push("slept");r()},ms)),canRetry:()=>true});return log.join()==="try,slept,try"})()',
          ],
          [
            'One try means no retry',
            '(async()=>{let n=0;try{await retry(async()=>{n++;throw Error("x")},{tries:1,wait:1,sleep:async()=>{throw Error("slept")},canRetry:()=>true});return false}catch(e){return n===1&&e.message==="x"}})()',
          ],
        ],
        hint: 'Loop with an attempt counter. Use `return await task()` inside `try`, or the catch block never sees the error.',
        takeaway: 'A good retry knows when to wait, when to stop and when never to start.',
        challenge: 'Your team wants to add this to the “Place order” button. What do you ask first?',
        model:
          'What happens if the first request worked but its reply was lost? A retry could charge the customer twice. I would send an idempotency key with the order, so the server can recognize a repeat. I would also cap the total time, tell the customer what is happening and add a random delay so that thousands of clients do not retry at the same moment.',
        docs: mdn + 'Web/HTTP/Reference/Status/503',
      }),
    ],
  },
]
