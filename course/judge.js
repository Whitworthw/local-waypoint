import { transform } from 'sucrase'
import { parse } from 'acorn'
import { simple } from 'acorn-walk'
import { snake } from './bank/index.js'

// Runs a learner's solution against the tests of a problem. No React in here.
// The learner's code gets its own worker and only ever sees the arguments. Expected values
// stay on this side, so there is nothing in the worker to cheat with.
export const limits = { js: 2500, ts: 2500, py: 6000 }
export const langNames = { js: 'JavaScript', ts: 'TypeScript', py: 'Python' }

// Plain data in, nodes for the solution, plain data out. scripts/bank.cjs does the same.
const nodes = `
class TreeNode{constructor(val=0,left=null,right=null){this.val=val;this.left=left;this.right=right}}
class ListNode{constructor(val=0,next=null){this.val=val;this.next=next}}
const toTree=a=>{if(!a||!a.length)return null;const root=new TreeNode(a[0]);const q=[root];let i=1;for(const n of q){if(i>=a.length)break;for(const side of ['left','right']){if(i<a.length){const v=a[i++];if(v!==null){n[side]=new TreeNode(v);q.push(n[side])}}}}return root}
const isNode=(v,k)=>typeof v==='object'&&'val' in v&&k in v
const fromTree=t=>{if(t==null)return [];if(!isNode(t,'left'))return t;const out=[];const q=[t];for(const n of q){if(out.length>4e5)throw Error('Your tree loops back on itself, so it never ends.');if(n){out.push(n.val);q.push(n.left,n.right)}else out.push(null)}while(out.length&&out.at(-1)===null)out.pop();return out}
const toList=a=>{let h=null;for(let i=a.length-1;i>=0;i--)h=new ListNode(a[i],h);return h}
const fromList=n=>{if(n==null)return [];if(!isNode(n,'next'))return n;const out=[],seen=new Set();for(;n;n=n.next){if(seen.has(n))throw Error('Your list loops back on itself, so it never ends.');seen.add(n);out.push(n.val)}return out}
const nested=t=>typeof t==='string'&&t.endsWith('[]')&&/tree|list/.test(t)
const into=(v,t)=>t==='tree'?toTree(v):t==='list'?toList(v):nested(t)?v.map(x=>into(x,t.slice(0,-2))):v
const from=(v,t)=>t==='tree'?fromTree(v):t==='list'?fromList(v):nested(t)&&Array.isArray(v)?v.map(x=>from(x,t.slice(0,-2))):v
`
const kindsOf = (p) => p.params?.map(([, type]) => type) || []
// Runs one case. `target` is the function or class.
const runner = (p) =>
  p.cls
    ? `const once=(target,args)=>{let o;const out=[];args.forEach(([m,...a],i)=>{call=i;if(!i){o=new target(...a);out.push(null)}else{if(typeof o[m]!=='function')throw Error('Your class has no method named '+m+'.');const r=o[m](...a);out.push(r===undefined?null:r)}});return out}`
    : `const kinds=${JSON.stringify(kindsOf(p))};const once=(target,args)=>from(target(...args.map((v,i)=>into(v,kinds[i]))),${JSON.stringify(p.out)})`

// Everything a solution has no use for: network, storage, messages and other threads.
const closed =
  'fetch,XMLHttpRequest,WebSocket,WebSocketStream,WebTransport,EventSource,importScripts,indexedDB,caches,cookieStore,BroadcastChannel,MessageChannel,Worker,SharedWorker,navigator,FileReaderSync,webkitRequestFileSystem,webkitRequestFileSystemSync,webkitResolveLocalFileSystemURL,webkitResolveLocalFileSystemSyncURL,Notification,close,postMessage,addEventListener,removeEventListener,dispatchEvent,onmessage,onmessageerror,onerror'
const harness = `
const post=self.postMessage.bind(self),listen=self.addEventListener.bind(self),clock=performance.now.bind(performance);
const parseText=JSON.parse,words=JSON.stringify;
for(const name of ${JSON.stringify(closed.split(','))}){
 for(let o=self;o&&o!==Object.prototype;o=Object.getPrototypeOf(o))try{delete o[name]}catch{}
 try{Object.defineProperty(self,name,{value:undefined,writable:false,configurable:false})}catch{}
}
let logs=[],hidden=0,call=0;
const print=t=>{if(logs.length<100)logs.push(String(t).slice(0,2000));else hidden++};
const answer=(i,run,explain)=>{
 logs=[];hidden=0;call=0;let reply;const from=clock();
 try{const got=run();reply={i,ms:clock()-from,got}}catch(e){reply={i,ms:clock()-from,call,...explain(e)}}
 reply.logs=hidden?[...logs,'… and '+hidden+' more lines']:logs;
 try{post(reply)}catch(e){
  const promise=reply.got instanceof Promise;
  post({i,ms:reply.ms,logs:reply.logs,call,error:promise?'Your function returned a promise. Return the value itself.':'Your function returned something that isn’t plain data, such as a function.'})
 }
};`
const explainJS = `const explain=e=>{try{return {error:e instanceof Error?e.name+': '+e.message:'Your code threw '+words(e),stack:String(e&&e.stack||'')}}catch{return {error:'Your code threw something that can’t be shown.'}}};`

function jsBody(p, code) {
  const name = p.cls || p.fn
  const before = `(take=>{${harness}${nodes}${explainJS}
const show=(v,deep=0)=>{
 if(typeof v==='string')return deep?words(v):v;
 if(typeof v==='bigint')return v+'n';
 if(typeof v==='function')return '['+(v.name||'function')+']';
 if(v===null||typeof v!=='object')return String(v);
 if(v instanceof Error)return v.name+': '+v.message;
 if(deep>4)return Array.isArray(v)?'[…]':'{…}';
 const some=(list,f)=>{const out=[];for(const x of list){if(out.length>=60){out.push('…');break}out.push(f(x))}return out.join(', ')};
 if(Array.isArray(v))return '['+some(v,x=>show(x,deep+1))+']';
 if(v instanceof Map)return 'Map('+v.size+') {'+some(v,([k,x])=>show(k,deep+1)+' => '+show(x,deep+1))+'}';
 if(v instanceof Set)return 'Set('+v.size+') {'+some(v,x=>show(x,deep+1))+'}';
 const kind=v.constructor&&v.constructor!==Object&&v.constructor.name?v.constructor.name+' ':'';
 return kind+'{ '+some(Object.keys(v),k=>k+': '+show(v[k],deep+1))+' }'
};
const log=(...a)=>{if(logs.length<100)print(a.map(x=>{try{return show(x)}catch{return '?'}}).join(' '));else hidden++};
const none=()=>{};
const console={log,info:log,warn:log,error:log,debug:log,table:log,dir:log,trace:none,assert:(ok,...a)=>{if(!ok)log('Assertion failed',...a)},time:none,timeEnd:none,timeLog:none,group:log,groupEnd:none,groupCollapsed:log,count:none,clear:none};
try{Object.defineProperty(self,'console',{value:console})}catch{}
${runner(p)};
post({ready:true});
let target;
try{target=take(TreeNode,ListNode,console)()}catch(e){post({failed:true,...explain(e),logs});return}
if(typeof target!=='function'){post({missing:true});return}
listen('message',({data})=>answer(data.i,()=>once(target,parseText(data.text)),explain));
post({loaded:true});
})((TreeNode,ListNode,console)=>()=>{"use strict";
`
  return {
    // The line number in an error counts from the top of the worker's source.
    first: before.split('\n').length,
    body: `${before}${code}\n;return typeof ${name}==='undefined'?undefined:${name}})`,
  }
}
function pyBody(p, code) {
  const name = p.cls || snake(p.fn)
  return {
    first: 0,
    body: `${PY_ENGINE}
;(()=>{${harness}
const explain=e=>{const d=WaypointPython.describe(e);return typeof d==='string'?{error:d}:{error:d.message||String(d),line:d.line}};
post({ready:true});
let session;
try{session=WaypointPython.start(${JSON.stringify(code)},{print});if(session.has&&!session.has(${JSON.stringify(name)})){post({missing:true});return}}
catch(e){post({failed:true,...explain(e),logs});return}
listen('message',({data})=>answer(data.i,()=>{
 const args=parseText(data.text);
 ${
   p.cls
     ? `let o;return args.map(([m,...a],i)=>{call=i;if(!i){o=session.make(${JSON.stringify(name)},a);return null}return session.method(o,m,a)??null})`
     : `return session.call(${JSON.stringify(name)},args,${JSON.stringify(kindsOf(p))},${JSON.stringify(p.out)})`
 }
},explain));
post({loaded:true})
})()`,
  }
}
// The referee is a second worker with the sample solution. It makes the large case, works out
// expected values and runs the rule for tasks with several right answers.
const refereeBody = (p) => `${nodes}let call=0;${runner(p)};
const sample=(()=>{${p.js}
;return ${p.cls || p.fn}})();
const valid=${p.valid ? '(' + p.valid + ')' : 'null'},big=${p.big ? '(' + p.big + ')' : 'null'};
self.onmessage=({data})=>{
 const {id,job,text,got,want}=data;
 try{
  if(job==='valid')return self.postMessage({id,ok:valid(got,JSON.parse(text),want)===true});
  const args=job==='big'?JSON.stringify(big()):text;
  const mine=JSON.parse(args),from=performance.now();
  const answer=JSON.stringify(once(sample,mine)??null);
  self.postMessage({id,text:args,want:answer,ms:performance.now()-from})
 }catch(e){self.postMessage({id,error:String(e&&e.message||e)})}
}`

function spawn(body) {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/javascript' }))
  try {
    const worker = new Worker(url)
    return {
      worker,
      stop() {
        worker.terminate()
        URL.revokeObjectURL(url)
      },
    }
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e
  }
}
// One referee stays around for the open problem, so a second run starts at once.
let referee = null
function refereeFor(p) {
  if (referee?.id === p.id) return referee
  referee?.stop()
  const { worker, stop } = spawn(refereeBody(p))
  const waiting = new Map()
  let count = 0
  const me = {
    id: p.id,
    ask(message, wait = 5000) {
      return new Promise((resolve) => {
        const id = ++count
        const timer = setTimeout(() => me.stop(), wait)
        waiting.set(id, (reply) => {
          clearTimeout(timer)
          waiting.delete(id)
          resolve(reply)
        })
        worker.postMessage({ ...message, id })
      })
    },
    stop() {
      stop()
      if (referee === me) referee = null
      for (const done of [...waiting.values()]) done({ error: 'Stopped' })
    },
  }
  worker.onmessage = ({ data }) => waiting.get(data.id)?.(data)
  worker.onerror = (e) => {
    e.preventDefault?.()
    me.stop()
  }
  referee = me
  return me
}
function bigCase(p) {
  const r = refereeFor(p)
  r.big ||= r.ask({ job: 'big' }, 12000)
  return r.big
}
// Make the large case ahead of time, so the first submit has nothing to wait for.
export function prepare(p) {
  if (p.big) bigCase(p)
}
export function release() {
  referee?.stop()
}

const text = (v) => JSON.stringify(v)
// Two values that count as the same answer. Tasks with a `valid` rule ask the referee.
export function same(p, got, want) {
  try {
    if (p.compare === 'close') {
      const near = (a, b) =>
        Array.isArray(b)
          ? Array.isArray(a) && a.length === b.length && b.every((x, i) => near(a[i], x))
          : typeof b === 'number'
            ? typeof a === 'number' && (a === b || Math.abs(a - b) < 1e-5)
            : a === b
      return near(got, want)
    }
    if (p.compare === 'order' || p.compare === 'deep') {
      if (!Array.isArray(got)) return false
      const flat = (v) =>
        text(v.map((x) => text(p.compare === 'deep' && Array.isArray(x) ? x.map(text).sort() : x)).sort())
      return got.length === want.length && flat(got) === flat(want)
    }
    return text(got ?? null) === text(want) && !oddNumber(got)
  } catch {
    return false
  }
}
// JSON writes NaN and Infinity as null. They never count as null here.
const oddNumber = (v) =>
  typeof v === 'number' ? !Number.isFinite(v) : Array.isArray(v) && v.some((x) => oddNumber(x))

// Find mistakes before running anything. Returns the code to run, or { error, line }.
export function compile(lang, code) {
  if (lang === 'py') return { code }
  const at = (e) => {
    const [, line] = /\((\d+):\d+\)/.exec(e.message) || []
    const rows = code.trimEnd().split('\n').length
    const n = Math.min(Number(line) || e.loc?.line || 1, Math.max(rows, 1))
    const message = e.message.replace(/^Error transforming [^:]*: /, '').replace(/\s*\(\d+:\d+\)\s*$/, '')
    if (/sourceType: module|'import' and 'export'/.test(message))
      return { error: 'Leave out import and export. The tests find your function by its name.', line: n }
    if (/Unterminated string/.test(message))
      return { error: 'A string is missing its closing quote.', line: n }
    if (/Unexpected token|Expected|Unterminated/i.test(message)) {
      const tail = (e.pos ?? 0) >= code.trimEnd().length || Number(line) > rows
      const found = code[e.pos]
      return {
        error: tail
          ? 'The code ends too early. A closing bracket is probably missing.'
          : lang === 'js' && found?.trim()
            ? `Syntax error: “${found}” doesn’t fit here. Look just before it, too.`
            : 'Syntax error: something is missing or misplaced here.',
        line: n,
      }
    }
    return { error: 'Syntax error: ' + message + '.', line: n }
  }
  try {
    if (lang === 'ts')
      code = transform(code, { transforms: ['typescript'], disableESTransforms: true }).code
    const options = { ecmaVersion: 'latest', sourceType: 'script' }
    parse(code, options)
    // Strict mode on the same line, so the numbers stay right.
    let outside
    simple(parse('"use strict";' + code, options), {
      ImportExpression: (n) => (outside = n),
    })
    if (outside)
      return {
        error: 'Solutions can’t import anything. Everything you need is already here.',
        line: code.slice(0, outside.start - 13).split('\n').length,
      }
    return { code }
  } catch (e) {
    return at(e)
  }
}
const friendly = (error) =>
  /Maximum call stack|too much recursion/i.test(error)
    ? 'The code calls itself too many times. Check the case that should stop it.'
    : /DataCloneError/.test(error)
      ? 'Your code returned something that isn’t plain data.'
      : error
function lineOf(stack, first, rows) {
  for (const [, n] of (stack || '').matchAll(/:(\d+):\d+\)?\s*$/gm)) {
    const line = Number(n) - first + 1
    if (line >= 1 && line <= rows) return line
  }
}

// cases: 'examples', 'all', or a list of argument lists. Calls finish once with
// { error?, line?, results, passed, total, slow } and returns a function that stops the run.
export function judge(p, lang, code, { cases = 'all' } = {}, finish) {
  const own = Array.isArray(cases)
  const list = own
    ? cases.map((args) => ({ text: text(args), own: true }))
    : p.cases
        .slice(0, cases === 'examples' ? p.show : p.cases.length)
        .map(([args, want, why], i) => ({ text: text(args), want, why, shown: i < p.show }))
  const total = list.length + (cases === 'all' && p.big ? 1 : 0)
  const results = []
  let over = false,
    job = null,
    timer,
    heard = null
  const stop = () => {
    over = true
    clearTimeout(timer)
    job?.stop()
    job = null
  }
  const end = (extra) => {
    if (over) return
    stop()
    const passed = results.filter((r) => r.ok).length
    const last = results.at(-1)
    const slow = !!last?.late && !!last.big
    // Never answer before judge() has returned its stop function.
    queueMicrotask(() => finish({ results, passed, total, slow, ...extra }))
  }
  const ready = compile(lang, code)
  if (ready.error) {
    end(ready)
    return stop
  }
  const rows = ready.code.split('\n').length
  const { body, first } = (lang === 'py' ? pyBody : jsBody)(p, ready.code)
  const clean = (m) => ({
    error: friendly(m.error),
    line:
      m.line ??
      (first ? lineOf(m.stack, first, rows) : Number(/\bline (\d+)/i.exec(m.error)?.[1]) || undefined),
  })
  const name = p.cls || (lang === 'py' ? snake(p.fn) : p.fn)
  const limit = limits[lang]
  const seconds = limit / 1000
  // Wait for the next message. The clock runs only while the learner's code does.
  const next = (wait) =>
    new Promise((resolve) => {
      const done = (m) => {
        clearTimeout(timer)
        heard = null
        resolve(m)
      }
      heard = done
      timer = setTimeout(() => done({ late: true }), wait)
    })

  async function go() {
    let hello
    try {
      job = spawn(body)
      hello = next(15000)
      job.worker.onmessage = ({ data }) => heard?.(data)
      job.worker.onerror = (e) => {
        e.preventDefault?.()
        heard?.({
          failed: true,
          error: String(e.message || 'The test run could not start.').replace(/^Uncaught /, ''),
        })
      }
    } catch (e) {
      return end({ error: 'The test run could not start: ' + e.message })
    }
    let m = await hello
    if (over) return
    if (m.ready) m = await next(limit)
    if (over) return
    if (m.late)
      return end({
        error: `Your code didn’t finish loading in ${seconds} seconds. Look for a loop outside the ${p.cls ? 'class' : 'function'} that never ends.`,
      })
    if (m.missing)
      return end({
        error: `The tests look for ${p.cls ? 'a class' : 'a function'} named \`${name}\`. Keep that name and ${lang === 'py' ? 'don’t indent it' : 'define it at the top level'}.`,
      })
    if (m.failed) return end({ ...clean(m), logs: m.logs })
    let left = limit
    const play = async (c, i) => {
      const from = performance.now()
      const reply = next(Math.max(left, 50))
      job.worker.postMessage({ i, text: c.text })
      const r = await reply
      if (over) return false
      left -= performance.now() - from
      const args = JSON.parse(c.text)
      const base = {
        args,
        ms: r.ms,
        logs: r.logs || [],
        shown: !!c.shown,
        big: !!c.big,
        why: c.why,
        own: !!c.own,
      }
      if (c.sample !== undefined) base.sample = c.sample
      if (r.late || r.failed) {
        const asked = c.own && r.late ? await expected(c) : c
        if (over) return false
        results.push({
          ...base,
          ok: false,
          want: asked.want,
          ms: limit,
          late: !!r.late,
          error: r.failed
            ? friendly(r.error)
            : c.big
              ? `Stopped after ${seconds} seconds on a large input.`
              : `Stopped after ${seconds} seconds. Is there a loop that never ends?`,
        })
        return false
      }
      const known = c.own ? await expected(c) : c
      if (over) return false
      if (known.unknown) base.unknown = true
      if (r.error) {
        results.push({
          ...base,
          ok: false,
          want: known.want,
          call: p.cls ? r.call : undefined,
          ...clean(r),
        })
        return true
      }
      let ok = known.unknown ? null : false
      if (!known.unknown) {
        if (p.valid) {
          const v = await refereeFor(p).ask({ job: 'valid', text: c.text, got: r.got, want: known.want })
          if (over) return false
          ok = v.ok === true
        } else ok = same(p, r.got, known.want)
      }
      results.push({ ...base, ok, got: r.got, want: known.want })
      return true
    }
    for (const [i, c] of list.entries()) if (!(await play(c, i))) return end()
    if (cases === 'all' && p.big && results.every((r) => r.ok)) {
      const b = await bigCase(p)
      if (over) return
      if (b.error) return end({ total: list.length })
      left = limit
      await play({ text: b.text, want: JSON.parse(b.want), sample: b.ms, big: true }, list.length)
    }
    end()
  }
  async function expected(c) {
    const r = await refereeFor(p).ask({ job: 'want', text: c.text }, 3000)
    return r.error ? { unknown: true } : { want: JSON.parse(r.want) }
  }
  go()
  return stop
}

// Values the way the chosen language writes them. Long ones are cut.
const count = (n) => n.toLocaleString('en-US')
export function show(value, lang = 'js', max = 40) {
  const py = lang === 'py'
  const write = (v, deep) => {
    if (v === undefined) return py ? 'None' : 'undefined'
    if (v === null) return py ? 'None' : 'null'
    if (typeof v === 'boolean') return py ? (v ? 'True' : 'False') : String(v)
    if (typeof v === 'number') {
      if (py && !Number.isFinite(v)) return Number.isNaN(v) ? 'nan' : v > 0 ? 'inf' : '-inf'
      return String(v)
    }
    if (typeof v === 'string')
      return v.length > 400 ? text(v.slice(0, 120)) + ` … ${count(v.length)} characters` : text(v)
    if (typeof v === 'bigint') return v + 'n'
    if (v instanceof Set) return 'Set ' + write([...v], deep)
    if (v instanceof Map) return 'Map ' + write([...v], deep)
    if (Array.isArray(v)) {
      const some = v.slice(0, v.length > max ? 12 : max).map((x) => write(x, deep + 1))
      if (v.length > max) some.push(`… ${count(v.length)} in total`)
      const line = '[' + some.join(', ') + ']'
      // A grid reads better with one row on each line.
      return !deep && line.length > 40 && v.length > 1 && v.every(Array.isArray)
        ? '[\n' + some.map((s) => '  ' + s).join(',\n') + '\n]'
        : line
    }
    return (
      '{ ' +
      Object.entries(v)
        .slice(0, max)
        .map(([k, x]) => k + ': ' + write(x, deep + 1))
        .join(', ') +
      ' }'
    )
  }
  return write(value, 0)
}
// A class test as the lines of code it stands for.
export function showCall(p, [method, ...args], lang = 'js') {
  const list = args.map((a) => show(a, lang)).join(', ')
  if (method === 'constructor') return (lang === 'py' ? '' : 'new ') + p.cls + '(' + list + ')'
  return (lang === 'py' ? snake(method) : method) + '(' + list + ')'
}

// Read a value someone typed. JavaScript and Python spelling both work.
export function readValue(source) {
  let at = 0
  const fail = (message) => {
    throw Error(message)
  }
  const space = () => {
    while (/\s/.test(source[at] || '')) at++
  }
  const value = (deep) => {
    space()
    const c = source[at]
    if (c === undefined) fail('This value is empty or ends too early.')
    if (deep > 20) fail('That is nested too deeply.')
    if (c === '[' || c === '(') {
      const close = c === '[' ? ']' : ')'
      at++
      const out = []
      for (;;) {
        space()
        if (source[at] === close) return (at++, out)
        if (source[at] === undefined) fail(`A “${close}” is missing.`)
        out.push(value(deep + 1))
        space()
        if (source[at] === ',') at++
        else if (source[at] !== close)
          fail(source[at] ? 'Put a comma between values.' : `A “${close}” is missing.`)
      }
    }
    if (c === '"' || c === "'" || c === '“' || c === '‘' || c === '”' || c === '’') {
      // Phones like to type curly quotes.
      const ends = c === '"' || c === "'" ? c : '“”"'.includes(c) ? '”“"' : "’‘'"
      let out = ''
      for (at++; ; at++) {
        const x = source[at]
        if (x === undefined) fail('A closing quote is missing.')
        if (ends.includes(x)) return (at++, out)
        if (x === '\\') {
          const y = source[++at]
          out += { n: '\n', t: '\t' }[y] ?? y ?? ''
        } else out += x
      }
    }
    const word = /^[-+]?(?:\d[\d_]*\.?\d*|\.\d+)(?:e[-+]?\d+)?|^[a-z_]\w*/i.exec(source.slice(at))?.[0]
    if (!word) fail(`“${c}” doesn’t fit here.`)
    at += word.length
    if (/^[-+.\d]/.test(word)) return Number(word.replaceAll('_', ''))
    const known = { true: true, false: false, null: null, none: null, undefined: null }[word.toLowerCase()]
    return known === undefined ? fail(`Put quotes around text, such as "${word}".`) : known
  }
  const out = value(0)
  space()
  if (at < source.length) fail('There is something extra after the value.')
  return out
}
const typeWords = {
  number: 'a number',
  string: 'text in quotes',
  boolean: 'true or false',
  tree: 'a list in level order, such as [1, 2, null, 3]',
  list: 'a list, such as [1, 2, 3]',
}
export const typeName = (type) =>
  type.endsWith('[][]')
    ? 'a list of lists'
    : type.endsWith('[]')
      ? { number: 'a list of numbers', string: 'a list of texts', boolean: 'a list of true or false' }[
          type.slice(0, -2)
        ] || 'a list of lists'
      : typeWords[type] || type
const fits = (v, type) =>
  type.endsWith('[]')
    ? Array.isArray(v) && v.every((x) => fits(x, type.slice(0, -2)))
    : type === 'tree'
      ? Array.isArray(v) &&
        (!v.length || v[0] !== null) &&
        v.every((x) => x === null || typeof x !== 'object')
      : type === 'list'
        ? Array.isArray(v) && v.every((x) => x !== null && typeof x !== 'object')
        : typeof v === type
export function readArg(source, type) {
  const v = readValue(source)
  if (!fits(v, type)) throw Error('This needs ' + typeName(type) + '.')
  return v
}
// One call on each line: LRUCache(2), put(1, 5), get(1).
export function readCalls(p, source) {
  const lines = source.split('\n').filter((l) => l.trim())
  if (!lines.length) throw Error(`Start with ${p.cls}(…).`)
  return lines.map((line, i) => {
    const say = (message) => {
      throw Error(`Line ${i + 1}: ${message}`)
    }
    const m = /^\s*(?:new\s+)?([A-Za-z_]\w*)\s*(\(.*\))\s*;?\s*$/.exec(line)
    if (!m) say('write a call, such as ' + showCall(p, p.cases[0][0][1] || p.cases[0][0][0]) + '.')
    if (!i !== (m[1] === p.cls))
      say(i ? `${p.cls} can only be on the first line.` : `start with ${p.cls}(…).`)
    const method = i ? p.methods.slice(1).find(([n]) => n === m[1] || snake(n) === m[1]) : p.methods[0]
    if (!method) say(`there is no method named ${m[1]}.`)
    let args
    try {
      args = readValue(m[2])
    } catch (e) {
      say(e.message)
    }
    if (args.length !== method[1].length)
      say(`${m[1]} takes ${method[1].length} ${method[1].length === 1 ? 'value' : 'values'}.`)
    method[1].forEach(([name, type], n) => {
      if (!fits(args[n], type)) say(`${name} needs to be ${typeName(type)}.`)
    })
    return [method[0], ...args]
  })
}

// What to practice next. A solved problem comes back after 3, 10 and 30 days,
// and sooner when hints or the sample solution helped.
const oneDay = 86400000
const gaps = [3, 10, 30]
export function schedule(before, { hints = 0, lang = 'js' }, now = Date.now()) {
  // Solving it again early changes nothing. The wait is what makes it stick.
  if (before && !isBack(before, now)) return { ...before, lang }
  const last = before?.again ? Math.round((before.again - morning(before.at)) / oneDay) : 0
  const wait = hints >= 3 ? 1 : hints ? 2 : before ? gaps.find((g) => g > last) || 0 : gaps[0]
  return { at: now, lang, hints: Math.min(hints, 9), again: wait ? morning(now) + wait * oneDay : 0 }
}
const morning = (time) => new Date(time).setHours(4, 0, 0, 0)
export const isBack = (s, now = Date.now()) => !!s?.again && s.again <= now
// Standard problems of every pattern first, hard ones after that.
export function order(problems, patterns) {
  const place = new Map(patterns.map((p, i) => [p.id, i]))
  const rank = (p) => (p.level > 2 ? 1000 : 0) + place.get(p.pattern) * 10 + p.level
  return problems
    .map((p, i) => [p, i])
    .sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j)
    .map(([p]) => p)
}
// Returns { problem, reason } where reason is 'back', 'open', 'new' or 'done'.
// skip holds ids to leave out. after means: right after another problem, so go on in order.
export function pickNext(problems, patterns, state, { skip = [], after = false, now = Date.now() } = {}) {
  const line = order(problems, patterns).filter((p) => !skip.includes(p.id))
  const back = line
    .filter((p) => isBack(state.solved[p.id], now))
    .sort((a, b) => state.solved[a.id].again - state.solved[b.id].again)
  if (back.length) return { problem: back[0], reason: 'back' }
  const left = line.filter((p) => !state.solved[p.id])
  const touched = (p) =>
    Math.max(0, ...['js', 'ts', 'py'].map((l) => state.drafts[p.id + ':' + l]?.at || 0))
  const open = left.filter(touched).sort((a, b) => touched(b) - touched(a))
  if (open.length && !after) return { problem: open[0], reason: 'open' }
  const fresh = left.find((p) => !touched(p)) || left[0]
  if (fresh) return { problem: fresh, reason: 'new' }
  if (!line.length) return { problem: problems[0], reason: 'done' }
  const oldest = [...line].sort((a, b) => state.solved[a.id].at - state.solved[b.id].at)[0]
  return { problem: oldest, reason: 'done' }
}
// The same shuffle all day, so the list doesn't jump around.
export function mixed(problems, seed) {
  const rank = (id) => {
    let h = 2166136261
    for (const c of seed + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    h ^= h >>> 15
    return Math.imul(h, 2246822519) >>> 0
  }
  return [...problems].sort((a, b) => rank(a.id) - rank(b.id))
}
