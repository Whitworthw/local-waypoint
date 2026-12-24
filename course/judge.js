import { transform } from 'sucrase'
import { parse } from 'acorn'
import { simple } from 'acorn-walk'
import { snake } from './bank/index.js'
import { closePython, makePython, pythonScript } from './python-page.js'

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
const fromTree=t=>{const out=[];const q=[t];for(const n of q){if(out.length>4e5)throw wrong('tree','loop');if(n){out.push(n.val);q.push(n.left,n.right)}else out.push(null)}while(out.length&&out.at(-1)===null)out.pop();return out}
const toList=a=>{let h=null;for(let i=a.length-1;i>=0;i--)h=new ListNode(a[i],h);return h}
const fromList=n=>{const out=[],seen=new Set();for(;n;n=n.next){if(seen.has(n))throw wrong('list','loop');seen.add(n);out.push(n.val)}return out}
const nested=t=>typeof t==='string'&&t.endsWith('[]')&&/tree|list/.test(t)
const into=(v,t)=>t==='tree'?toTree(v):t==='list'?toList(v):nested(t)?v.map(x=>into(x,t.slice(0,-2))):v
// What a method or function gave back, as plain data. null and undefined stay what they are.
const wrong=(what,fix='')=>{const e=Error(what);e.odd=fix;return e}
const plain=(v,t,deep=0)=>{
 const node=t==='tree'||t==='list';
 if(v===null||(typeof v!=='object'&&typeof v!=='function'&&typeof v!=='symbol')){if(node&&v!=null)throw wrong(typeof v==='string'?JSON.stringify(v):String(v));return v}
 if(ArrayBuffer.isView(v)&&!(v instanceof DataView))return Array.from(v);
 if(Array.isArray(v)&&!node){
  if(deep>40)throw wrong('an array that contains itself');
  const out=[],inner=t.endsWith('[]')?t.slice(0,-2):t;for(let i=0;i<v.length;i++)out[i]=plain(v[i],inner,deep+1);return out
 }
 if(node&&!Array.isArray(v)&&'val' in v)return plain(t==='tree'?fromTree(v):fromList(v),'number[]');
 const list=t.endsWith('[]')?'[...result]':'';
 let what=typeof v==='function'?'a function':typeof v==='symbol'?'a symbol':Array.isArray(v)?'an array':'an object',fix='';
 if(typeof v==='object'){
  if(typeof v.then==='function'){what='a promise';fix='promise'}
  else if(v instanceof Set){what='a Set';fix=list}
  else if(v instanceof Map){what='a Map'}
  else if(typeof v.next==='function'&&typeof v[Symbol.iterator]==='function'){what='a generator';fix=list}
  else if(v instanceof TreeNode){what='a TreeNode'}
  else if(v instanceof ListNode){what='a ListNode'}
 }
 throw wrong(deep?'an array with '+what+' in it':what,deep?'':fix)
}
`
const kindsOf = (p) => p.params?.map(([, type]) => type) || []
// Runs one case. `target` is the function or class.
const runner = (p) =>
  p.cls
    ? `const outs=${JSON.stringify(outsOf(p))};const once=(target,args)=>{let o;const out=[];for(let i=0;i<args.length;i++){const [m,...a]=args[i];call=i;if(!i){o=new target(...a);out[i]=null}else{if(typeof o[m]!=='function')throw Object.assign(Error(),{none:m});const r=o[m](...a);out[i]=outs[m]==='void'?null:plain(r,outs[m])??null}}return out}`
    : `const kinds=${JSON.stringify(kindsOf(p))};const once=(target,args)=>{for(let i=0;i<args.length;i++)args[i]=into(args[i],kinds[i]);return plain(target(...args),${JSON.stringify(p.out)})}`
const outsOf = (p) => Object.fromEntries(p.methods.map(([name, , out]) => [name, out || 'void']))
const outOf = (p, call) => (p.cls ? outsOf(p)[call] : p.out)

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
// Printed lines go out at once, so they still show when the code never ends.
let lines=0,call=0;
const print=t=>{if(++lines<=100)post({log:String(t).slice(0,2000)})};
const answer=(i,run,explain)=>{
 call=0;let reply;const from=clock();
 try{const got=run();reply={i,ms:clock()-from,got}}catch(e){reply={i,ms:clock()-from,call,...explain(e)}}
 reply.lines=lines;lines=0;
 try{post(reply)}catch{post({i,ms:reply.ms,lines:reply.lines,call,odd:'',error:'something that can’t be shown'})}
};`
const explainJS = `const explain=e=>{try{if(e instanceof Error&&(e.odd!==undefined||e.none))return {odd:e.odd,none:e.none,error:e.message};return {error:e instanceof Error?e.name+': '+e.message:'Your code threw '+words(e),stack:String(e&&e.stack||'')}}catch{return {error:'Your code threw something that can’t be shown.'}}};`

function jsBody(p, code) {
  const name = p.cls || p.fn
  const before = `(take=>{${harness}${nodes}${explainJS}
const show=(v,deep=0,room={n:400})=>{
 if(typeof v==='string')return deep?words(v):v;
 if(typeof v==='bigint')return v+'n';
 if(typeof v==='function')return '['+(v.name||'function')+']';
 if(v===null||typeof v!=='object')return String(v);
 if(v instanceof Error)return v.name+': '+v.message;
 if(deep>4)return Array.isArray(v)?'[…]':'{…}';
 const some=(list,f)=>{const out=[];for(const x of list){if(out.length>=60||room.n--<=0){out.push('…');break}out.push(f(x))}return out.join(', ')};
 if(Array.isArray(v))return '['+some(v,x=>show(x,deep+1,room))+']';
 if(v instanceof Map)return 'Map('+v.size+') {'+some(v,([k,x])=>show(k,deep+1,room)+' => '+show(x,deep+1,room))+'}';
 if(v instanceof Set)return 'Set('+v.size+') {'+some(v,x=>show(x,deep+1,room))+'}';
 const kind=v.constructor&&v.constructor!==Object&&v.constructor.name?v.constructor.name+' ':'';
 return kind+'{ '+some(Object.keys(v),k=>k+': '+show(v[k],deep+1,room))+' }'
};
const log=(...a)=>{if(lines<100)print(a.map(x=>{try{return show(x)}catch{return '?'}}).join(' '));else lines++};
const none=()=>{};
const console={log,info:log,warn:log,error:log,debug:log,table:log,dir:log,trace:none,assert:(ok,...a)=>{if(!ok)log('Assertion failed',...a)},time:none,timeEnd:none,timeLog:none,group:log,groupEnd:none,groupCollapsed:log,count:none,clear:none};
try{Object.defineProperty(self,'console',{value:console})}catch{}
${runner(p)};
post({ready:true});
let target;
try{target=take(TreeNode,ListNode,console)()}catch(e){post({failed:true,...explain(e)});return}
if(typeof target!=='function'){post({missing:true,there:target!==undefined});return}
${
  p.cls
    ? 'try{Reflect.construct(Object,[],target)}catch{post({missing:true,there:true});return}'
    : 'if(/^class\\b/.test(Function.prototype.toString.call(target))){post({missing:true,there:true});return}'
}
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
// What the body below asks Python itself. It has to be known before the program is compiled.
const pyExprs = {
  kind: 'lambda v: type(v).__name__',
  walks: 'lambda v: hasattr(v, "__next__")',
  find: 'lambda o, name, see: see(getattr(o, name, None))',
  desk: 'type("Desk", (), {})()',
  pair: '(1,)',
  float: '1.0',
}
function pyBody(p, made) {
  const name = p.cls || snake(p.fn)
  return {
    first: 0,
    body: pythonScript(
      made,
      `;(()=>{${harness}
const explain=e=>{if(e&&(e.odd!==undefined||e.none))return {odd:e.odd,none:e.none,error:e.what};return {error:WaypointPython.describe(e)}};
post({ready:true});
let session;
try{session=WaypointPython.start('',{print,made:WaypointMade});if(!session.has(${JSON.stringify(name)})){post({missing:true});return}}
catch(e){post({failed:true,...explain(e)});return}
const py=session.eval,ask=(f,...a)=>session.method(f,'__call__',a);
const use=${JSON.stringify(pyExprs)},kind=py(use.kind),walks=py(use.walks),find=py(use.find);
const target=session.get(${JSON.stringify(name)});
if(typeof target!=='function'||${p.cls ? '!' : '!!'}target.mro){post({missing:true,there:true});return}
// Calls go through this object, so Python errors are caught and no line of ours is in their way.
const desk=py(use.desk);let got;
desk.$go=(f,...a)=>{got=f(...a);return null};
const Tuple=py(use.pair).constructor,Float=py(use.float).constructor;
const odd=(what,fix='')=>({odd:fix,what});
const check=(v,t,deep=0)=>{
 const nodes=t==='tree'||t==='list';
 if(v===null||v===undefined||typeof v==='number'||typeof v==='string'||typeof v==='boolean'||typeof v==='bigint'||v instanceof Float){if(nodes&&v!=null)throw odd(session.repr(v));return}
 const items=Array.isArray(v)?v:v instanceof Tuple?v.a:null;
 if(items&&!nodes){if(deep>40)throw odd('a list that contains itself');const inner=t.endsWith('[]')?t.slice(0,-2):t;for(let i=0;i<items.length;i++)check(items[i],inner,deep+1);return}
 if(nodes&&typeof v==='object'&&v.$val!==undefined){
  if(t==='list'){const seen=new Set();for(let n=v;n&&typeof n==='object';n=n.$next){if(seen.has(n))throw odd('list','loop');seen.add(n)}}
  else{const all=[v];for(let i=0;i<all.length;i++){if(i>4e5)throw odd('tree','loop');for(const n of [all[i].$left,all[i].$right])if(n&&typeof n==='object')all.push(n)}}
  return
 }
 const name=ask(kind,v),list=t.endsWith('[]')?'list(result)':'';
 const what=typeof v==='function'?'a function':ask(walks,v)?'a generator':/^[AEIOU]/i.test(name)?'an '+name:'a '+name;
 throw odd(deep?'a list with '+what+' in it':what,!deep&&(what==='a generator'||/^(set|frozenset|range|deque|dict_keys|dict_values)$/.test(name))?list:'')
};
// The raw result of a call. session.call would quietly turn sets and generators into lists.
const result=(f,args,kinds,out)=>{
 session.method(desk,'go',[f,...args.map((a,i)=>WaypointPython.fromJs(a,kinds?.[i],session.get))]);const v=got;
 if(out==='void')return null;
 check(v,out);
 return v===null||v===undefined?null:WaypointPython.toJs(v,out)
};
${p.cls ? `const outs=${JSON.stringify(outsOf(p))},names=${JSON.stringify(Object.fromEntries(p.methods.map(([m]) => [m, snake(m)])))};` : ''}
listen('message',({data})=>answer(data.i,()=>{
 const args=parseText(data.text);
 ${
   p.cls
     ? `let o;const out=[];args.forEach(([m,...a],i)=>{call=i;if(!i){session.method(desk,'go',[target,...a.map(x=>WaypointPython.fromJs(x))]);o=got;out.push(null);return}
 let f;ask(find,o,names[m],x=>{f=x;return null});
 if(f===null)throw {none:names[m],odd:''};out.push(result(f,a,null,outs[m]))});return out`
     : `return result(target,args,${JSON.stringify(kindsOf(p))},${JSON.stringify(p.out)})`
 }
},explain));
post({loaded:true})
})()`,
    ),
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
      for (const done of [...waiting.values()]) done({ error: 'Stopped', stopped: true })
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
  closePython()
}

const text = (v) => JSON.stringify(v)
// Two values that count as the same answer. Tasks with a `valid` rule ask the referee.
export function same(p, got, want) {
  // No node at all is an empty tree or list.
  if (p.out === 'tree' || p.out === 'list') got ??= []
  try {
    if (oddNumber(got)) return false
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
    return text(got ?? null) === text(want)
  } catch {
    return false
  }
}
// JSON writes NaN and Infinity as null. They never count as null here.
const oddNumber = (v) =>
  typeof v === 'number' ? !Number.isFinite(v) : Array.isArray(v) && v.some((x) => oddNumber(x))

// Find mistakes before running anything. Returns the code to run, or { error, line }.
const script = { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: false }
const pythonHere = /^(?:def \w+\s*\(.*:|class \w+(?:\(.*\))?:|from \w+ import )/m
const syntax = [
  [
    /sourceType: module|'import' and 'export'/,
    'Leave out import and export. The tests find your function by its name.',
  ],
  [/Unterminated string/, 'A string is missing its closing quote.'],
  [/Unterminated template/, 'A text in backticks is missing its closing backtick.'],
  [/Unterminated comment/, 'A comment that starts with /* is missing its closing */.'],
  [/Unterminated regular/, 'A regular expression is missing its closing slash.'],
  [/Unsyntactic (break|continue)/, (m) => `“${m[1]}” only works inside a loop.`],
  [
    /'return' outside/,
    'This return is outside of any function. Check for a closing brace too many above it.',
  ],
  [/Unexpected character '([“”‘’])'/, (m) => `“${m[1]}” is a curly quote. Use a straight one.`],
  [/Identifier '(.+)' has already/, (m) => `“${m[1]}” is already declared. Pick another name.`],
]
export function compile(lang, code) {
  if (lang === 'py')
    return /^(?:function \w+\s*\(.*\{|(?:const|let) \w+\s*=)/m.test(code) && !pythonHere.test(code)
      ? { error: 'This looks like JavaScript. Pick that language above the editor.' }
      : { code }
  const typed = (source) =>
    transform(source, { transforms: ['typescript'], disableESTransforms: true }).code
  const at = (e) => {
    if (pythonHere.test(code))
      return { error: 'This looks like Python. Pick that language above the editor.' }
    const [, line] = /\((\d+):\d+\)/.exec(e.message) || []
    const rows = code.trimEnd().split('\n').length
    const n = Math.min(Number(line) || e.loc?.line || 1, Math.max(rows, 1))
    const message = e.message.replace(/^Error transforming [^:]*: /, '').replace(/\s*\(\d+:\d+\)\s*$/, '')
    if (lang === 'js')
      try {
        parse('"use strict";' + typed(code), script)
        return {
          error: 'This line uses TypeScript. Remove the types or pick TypeScript above the editor.',
          line: n,
        }
      } catch {
        // Not TypeScript either.
      }
    for (const [pattern, words] of syntax) {
      const m = pattern.exec(message)
      if (!m) continue
      // The TypeScript step names the end of the code. The place where it starts helps more.
      const open =
        lang === 'ts' && { comment: '/*', template: '`' }[/Unterminated (\w+)/.exec(message)?.[1]]
      return {
        error: typeof words === 'string' ? words : words(m),
        line: open ? code.slice(0, code.lastIndexOf(open)).split('\n').length : n,
      }
    }
    if (/Unexpected token|Expected/i.test(message)) {
      const tail = (e.pos ?? 0) >= code.trimEnd().length || Number(line) > rows
      const found = code[e.pos]
      return {
        error: tail
          ? 'The code ends too early. A closing bracket is probably missing.'
          : found?.trim()
            ? `Syntax error: “${found}” doesn’t fit here. Look just before it, too.`
            : 'Syntax error: something is missing or misplaced here.',
        line: n,
      }
    }
    return { error: 'Syntax error: ' + message + '.', line: n }
  }
  try {
    if (lang === 'ts') code = typed(code)
    parse(code, script)
    // Strict mode on the same line, so the numbers stay right.
    let outside
    simple(parse('"use strict";' + code, script), {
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
// The tests found nothing to call. Say what is there instead.
function lost(p, lang, code, there) {
  const py = lang === 'py'
  const name = p.cls || (py ? snake(p.fn) : p.fn)
  const kind = p.cls ? 'class' : 'function'
  const begin = `The tests look for a ${kind} named \`${name}\`. `
  if (there) return begin + `Your code uses that name for something else.`
  const found = [] // [name, 'function' or 'class']
  let inside = false,
    empty = false
  if (py) {
    for (const [, k, n] of code.matchAll(/^(def|class) (\w+)/gm))
      found.push([n, k === 'def' ? 'function' : k])
    if (new RegExp('^\\s+(def|class) ' + name + '\\b', 'm').test(code)) inside = true
  } else
    try {
      const tree = parse(code, script)
      for (const n of tree.body)
        if (n.type === 'FunctionDeclaration') found.push([n.id.name, 'function'])
        else if (n.type === 'ClassDeclaration') found.push([n.id.name, 'class'])
        else if (n.type === 'VariableDeclaration')
          for (const { id, init } of n.declarations)
            if (id.name === name) empty = true
            else if (id.name && /Function|Class/.test(init?.type))
              found.push([id.name, /Class/.test(init.type) ? 'class' : 'function'])
      const look = (n) => (n.id || n.key)?.name === name && (inside = true)
      simple(tree, { Function: look, Class: look, MethodDefinition: look, VariableDeclarator: look })
    } catch {
      // compile() has already reported it.
    }
  if (empty) return begin + 'Yours has no value yet.'
  if (inside) return begin + 'Yours is inside something else. Move it to the top level, without any indent.'
  const near = found.filter(([, k]) => k === kind).at(-1)
  return near
    ? begin + `Your code has \`${near[0]}\`. Rename it to \`${name}\`.`
    : begin + `Keep that name and ${py ? 'don’t indent it' : 'define it at the top level'}.`
}
// What the tests wait for, in words.
const wanted = (type, py) =>
  type?.endsWith('[]')
    ? py
      ? 'a list'
      : 'an array'
    : {
        number: 'a number',
        string: 'a string',
        boolean: py ? 'True or False' : 'true or false',
        tree: `the root node of a tree, or ${py ? 'None' : 'null'}`,
        list: `the first node of a linked list, or ${py ? 'None' : 'null'}`,
      }[type]
// Interviewers ask about this limit, so Python’s own name for it stays in the message.
const tooDeep = (error, big) =>
  /not here/.test(error)
    ? 'RecursionError: with this limit Python itself could go deeper, but the browser can’t. Try a loop, or keep your own stack.'
    : big
      ? 'RecursionError: this large input needs more than Python’s limit of 1000 calls inside each other. Try a loop or your own stack, or raise the limit with sys.setrecursionlimit().'
      : 'RecursionError: the code calls itself more than 1000 levels deep. Check the case that should stop it.'
const friendly = (error, big) =>
  /^RecursionError/.test(error)
    ? tooDeep(error, big)
    : /Maximum call stack|too much recursion/i.test(error)
      ? big
        ? 'The code calls itself too deeply for this large input. Try a loop, or keep your own stack.'
        : 'The code calls itself too many times. Check the case that should stop it.'
      : /^RangeError: Invalid (array|string) length|^MemoryError/.test(error)
        ? 'The code ran out of space. Is something growing in a loop that never ends?'
        : /Content Security Policy/.test(error)
          ? 'Python can’t start on this page. That isn’t your code’s fault.'
          : /^SystemExit/.test(error)
            ? 'The code called exit(). Return the answer instead.'
            : error.replace(/ \(line \d+\)$/, '')
function lineOf(stack, first, rows) {
  for (const [, n] of (stack || '').matchAll(/:(\d+):\d+\)?\s*$/gm)) {
    const line = Number(n) - first + 1
    if (line >= 1 && line <= rows) return line
  }
}

// cases: 'examples', 'all', or a list of argument lists. Calls finish once with
// { error?, line?, results, passed, total, slow } and returns a function that stops the run.
export function judge(p, lang, code, { cases = 'all', only } = {}, finish) {
  const own = Array.isArray(cases)
  let list = own
    ? cases.map((args) => ({ text: text(args), own: true }))
    : p.cases
        .slice(0, cases === 'examples' ? p.show : p.cases.length)
        .map(([args, want, why], i) => ({ text: text(args), want, why, shown: i < p.show }))
  if (only !== undefined) list = [list[only]]
  const total = list.length + (cases === 'all' && p.big ? 1 : 0)
  const results = []
  let over = false,
    quiet = false,
    job = null,
    again = null,
    timer,
    heard = null,
    said = [] // what the code printed since the last answer
  const close = () => {
    over = true
    again?.()
    clearTimeout(timer)
    job?.stop()
    job = null
  }
  const stop = () => {
    quiet = true
    close()
  }
  const end = (extra) => {
    if (over) return
    close()
    const passed = results.filter((r) => r.ok).length
    const last = results.at(-1)
    const slow = !!last?.late && !!last.big
    // Never answer before judge() has returned its stop function.
    queueMicrotask(() => quiet || finish({ results, passed, total, slow, ...extra }))
  }
  const ready = compile(lang, code)
  if (ready.error) {
    end(ready)
    return stop
  }
  const rows = ready.code.split('\n').length
  const py = lang === 'py'
  let first = 0
  const spell = (name) => (py ? snake(name) : name)
  const clean = (m, call, big) => {
    const method = p.cls && call?.[0] !== 'constructor' && call?.[0]
    if (m.none) {
      const other = py && ready.code.includes('def ' + method + '(')
      return {
        error: `Your class has no method named \`${m.none}\`.${other ? ` Python names use underscores, so rename \`${method}\`.` : ''}`,
      }
    }
    if (m.odd === 'loop') return { error: `Your ${m.error} loops back on itself, so it never ends.` }
    if (m.odd !== undefined) {
      const type = method ? outOf(p, method) : p.out
      const fix =
        m.odd === 'promise'
          ? 'Leave out async and return the value itself.'
          : `The tests expect ${wanted(type, py)}.` + (m.odd && ` \`${m.odd}\` makes one.`)
      return {
        error: `Your ${method ? `method \`${spell(method)}\`` : 'function'} returned ${m.error}. ${fix}`,
      }
    }
    let line = first ? lineOf(m.stack, first, rows) : Number(/\(line (\d+)\)$/.exec(m.error)?.[1])
    if (!(line >= 1 && line <= rows)) line = undefined
    let error = friendly(m.error, big)
    // Python counts the arguments of a call that the tests made.
    const own = /^TypeError: (?:\w+\.)*(\w+)\(\) .*argument/.exec(error)?.[1]
    if (py && call && !line && /^(List|Tree)Node$|^__init__$/.test(own) && !p.cls)
      error += '. TreeNode and ListNode are already there, so leave out your own class.'
    else if (py && call && !line && own) {
      const params = p.cls ? p.methods.find(([n]) => n === call[0])[1] : p.params
      error += `. The tests call \`${method ? spell(method) : name}(${params.map(([n]) => snake(n)).join(', ')})\`.`
      const [, takes, given] = /takes (\d+) .* but (\d+)/.exec(error) || []
      if (p.cls && takes && given - takes === 1) error += ' Is `self` missing?'
    }
    return { error, line }
  }
  const name = p.cls || spell(p.fn)
  const limit = limits[lang]
  // Wait for the next message. The clock runs only while the learner's code does.
  const next = (wait) =>
    new Promise((resolve) => {
      const done = (m) => {
        clearTimeout(timer)
        heard = null
        resolve(m)
      }
      heard = done
      // An answer that is already waiting on a busy page still counts.
      timer = setTimeout(() => (timer = setTimeout(() => done({ late: true }), 30)), wait)
    })

  async function go() {
    let hello, made
    if (py) {
      made = await makePython(ready.code, Object.values(pyExprs))
      if (over) return
      if (made.error) return end({ error: made.error })
    }
    try {
      const script = py ? pyBody(p, made.made) : jsBody(p, ready.code)
      first = script.first
      job = spawn(script.body)
      hello = next(15000)
      job.worker.onmessage = ({ data }) => (data.log === undefined ? heard?.(data) : said.push(data.log))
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
        error: `Your code didn’t finish loading in ${secondsOf(limit)} seconds. Look for a loop outside the ${p.cls ? 'class' : 'function'} that never ends.`,
        logs: said,
      })
    if (m.missing) return end({ error: lost(p, lang, ready.code, m.there), logs: said })
    if (m.failed) return end({ ...clean(m), logs: said })
    let left = limit
    const printed = (lines = said.length) => {
      const logs = lines > said.length ? [...said, `… and ${count(lines - said.length)} more lines`] : said
      said = []
      return logs
    }
    const play = async (c, i) => {
      const from = performance.now(),
        given = c.big ? left : limit
      const reply = next(Math.max(left, 50))
      job.worker.postMessage({ i, text: c.text })
      const r = await reply
      if (over) return false
      left -= r.ms ?? performance.now() - from
      const args = (c.args = JSON.parse(c.text))
      const base = {
        args,
        ms: r.ms,
        logs: printed(r.lines),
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
          ms: r.late ? given : r.ms,
          late: !!r.late,
          error: r.failed
            ? friendly(r.error)
            : c.big
              ? `Stopped after ${secondsOf(given)} seconds on a large input.`
              : // Safari reuses the frame of `return f()`, so a function that calls itself forever runs on there.
                `Stopped after ${secondsOf(limit)} seconds. Is there a loop that never ends${py ? '' : ', or a function that keeps calling itself'}?`,
        })
        return false
      }
      const known = c.own ? await expected(c) : c
      if (over) return false
      if (known.unknown) base.unknown = true
      if (r.error || r.none) {
        results.push({
          ...base,
          ok: false,
          want: known.want,
          call: p.cls ? r.call : undefined,
          ...clean(r, p.cls ? c.args[r.call] : [], c.big),
        })
        return true
      }
      let ok = known.unknown ? null : false
      if (!known.unknown) {
        if (p.valid) {
          const v = await refereeFor(p).ask({ job: 'valid', text: c.text, got: r.got, want: known.want })
          if (over) return false
          if (v.stopped) return void end({ error: 'Checking your answer took too long. Run it again.' })
          ok = v.ok === true
        } else ok = same(p, r.got, known.want)
      }
      results.push({ ...base, ok, got: r.got, want: known.want })
      return true
    }
    for (const [i, c] of list.entries()) if (!(await play(c, i))) break
    if (over) return
    // Something that outlives a call, such as a list outside the function, breaks later tests only.
    const miss = results.findIndex((r) => !r.ok)
    if (!own && miss > 0 && !results[miss].late) {
      const alone = await new Promise((done) => (again = judge(p, lang, code, { cases, only: miss }, done)))
      if (over) return
      if (alone.results[0]?.ok)
        results[miss].why =
          'This input passes when it runs alone. Your code keeps something from the tests before it' +
          (py
            ? ', maybe in a variable outside the function or in a default value.'
            : ', maybe in a variable outside the function.')
    }
    if (cases === 'all' && p.big && results.every((r) => r.ok)) {
      const b = await bigCase(p)
      if (over) return
      if (b.error) return end({ total: list.length })
      // A slow device gets more time: the sample solution shows how fast it is.
      left = Math.max(limit, b.ms * (py ? 24 : 8))
      await play({ text: b.text, want: JSON.parse(b.want), sample: b.ms, big: true }, list.length)
    }
    end()
  }
  async function expected(c) {
    const r = await refereeFor(p).ask({ job: 'want', text: c.text }, 3000)
    return r.error ? { unknown: true } : { want: JSON.parse(r.want) }
  }
  go().catch((e) => end({ error: 'The test run stopped: ' + (e?.message || e) }))
  return stop
}

// Values the way the chosen language writes them. Long ones are cut.
const count = (n) => n.toLocaleString('en-US')
const secondsOf = (ms) => Math.round(ms / 100) / 10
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
    if (typeof v === 'bigint') return py ? String(v) : v + 'n'
    if (deep > 40) return '…'
    if (v instanceof Set) return 'Set ' + write([...v], deep)
    if (v instanceof Map) return 'Map ' + write([...v], deep)
    if (Array.isArray(v)) {
      const some = Array.from(v.slice(0, v.length > max ? 12 : max), (x) => write(x, deep + 1))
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
