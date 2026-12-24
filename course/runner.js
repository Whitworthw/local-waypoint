import { transform } from 'sucrase'
import { parse } from 'acorn'
import { simple } from 'acorn-walk'
import { reactRuntime } from './engines.js'
import { makePython, pythonScript } from './python-page.js'

// Use a fresh originless frame for visual exercises and a terminable worker for JS.
// Catch runaway synchronous loops before they can freeze a preview tab.
export function guarded(
  source,
  module = false,
  test = 'if(++window.__iterations>200000)throw Error("Loop stopped. Check your exit condition.")',
) {
  const edits = []
  const check = ({ body }) => {
    edits.push([body.start, '{' + test + ';'], [body.end, '}'])
  }
  simple(
    parse(source, { ecmaVersion: 'latest', sourceType: module ? 'module' : 'script' }),
    Object.fromEntries(
      ['ForStatement', 'WhileStatement', 'DoWhileStatement', 'ForOfStatement', 'ForInStatement'].map(
        (k) => [k, check],
      ),
    ),
  )
  for (const [at, txt] of edits.sort((a, b) => b[0] - a[0]))
    source = source.slice(0, at) + txt + source.slice(at)
  return source
}
// The offline build uses production React, which reports a number and a web address.
const reactErrors = {
  31: 'React can’t show a plain object. Render one of its text or number fields instead.',
  130: 'React got an empty component. Check that its name is defined and spelled the same way.',
  185: 'Too many updates in a row. Check for an effect that sets state on every render.',
  300: 'This render used fewer Hooks than the last one. Call every Hook before an early return.',
  301: 'Too many re-renders. Set state in an event handler or an effect, not while rendering.',
  310: 'This render used more Hooks than the last one. Call Hooks at the top level, never in a condition.',
  321: 'Call Hooks inside a component, not outside it.',
}
export const explain = (message) =>
  reactErrors[/Minified React error #(\d+);/.exec(message)?.[1]] || message
function checks(tests) {
  return (
    'const __results=[];\n' +
    tests
      .map(
        ([, expr]) =>
          'try{__results.push({ok:Boolean(await (' +
          expr +
          '))})}catch(e){__results.push({ok:false,error:String(e.message)})}\n',
      )
      .join('')
  )
}
const format = `const __format=v=>{try{return typeof v==="string"?JSON.stringify(v):JSON.stringify(v,null,2)??String(v)}catch{return String(v)}};
const __logs=[];console.log=(...args)=>{if(__logs.length<20)__logs.push(args.map(__format).join(" ").slice(0,2500))};`
function workerRun(l, code, tests, finish) {
  if (l.ts) code = transform(code, { transforms: ['typescript'], production: true }).code
  // SQL lessons run a small engine in the same worker. Tests read `result` and `query`.
  if (l.sql)
    code =
      SQL_ENGINE +
      '\nconst query=' +
      JSON.stringify(code) +
      ';const result=WaypointSQL.run(query,' +
      JSON.stringify(l.sql) +
      ');'
  // The tests of Python lessons are Python expressions.
  if (l.py) {
    let stop = null,
      over = false
    makePython(code, pythonExprs(tests)).then(({ made, error }) => {
      if (over) return
      try {
        if (error) finish({ error })
        else stop = start(pythonBody(made, tests), finish)
      } catch (e) {
        finish({ error: e.message })
      }
    })
    return () => {
      over = true
      stop?.()
    }
  }
  const body = `"use strict";
 ${format}
 ;(async()=>{
 ${code}
 const __output=typeof result==='undefined'?'':__format(await result);
 ${checks(tests)}
 self.postMessage({output:[...__logs,__output].filter(Boolean).join("\\n").slice(0,4000),checks:__results${l.sql ? ',rows:result' : ''}})
 })().catch(e=>self.postMessage({error:e.message||String(e)}))`
  return start(body, finish)
}
export const pythonExprs = (tests) => [...tests.map(([, e]) => e), 'result']
export const pythonBody = (made, tests) =>
  pythonScript(
    made,
    `const logs=[];try{
const py=WaypointPython.start('',{made:WaypointMade,print:t=>{if(logs.length<200)logs.push(t)}});
const checks=${JSON.stringify(tests.map(([, e]) => e))}.map(e=>{try{return {ok:py.truthy(py.eval(e))}}catch(x){return {ok:false,error:WaypointPython.describe(x)}}});
if(py.has('result'))logs.push(py.repr(py.eval('result')));
self.postMessage({output:logs.join('\\n').slice(0,4000),checks})
}catch(x){self.postMessage({error:WaypointPython.describe(x)})}`,
  )
function start(body, finish) {
  const url = URL.createObjectURL(new Blob([body], { type: 'text/javascript' }))
  let worker
  try {
    worker = new Worker(url)
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e
  }
  worker.onmessage = (e) => finish(e.data)
  worker.onerror = (e) => {
    e.preventDefault()
    finish({ error: String(e.message || 'Worker could not load').replace(/^Uncaught /, '') })
  }
  return () => {
    worker.terminate()
    URL.revokeObjectURL(url)
  }
}
const helpers = `
const q=s=>document.querySelector(s), qa=s=>Array.from(document.querySelectorAll(s))
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const click=async el=>{el.click();await wait(24)}
const type=async (el,val)=>{
 const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set
 setter.call(el,val)
 el.dispatchEvent(new Event("input",{bubbles:true}))
 el.dispatchEvent(new Event("change",{bubbles:true}))
 await wait(24)
}`
function frameRun(frame, mode, code, tests, finish) {
  const react = mode === 'react'
  const contents = react
    ? '<div id="root"></div>'
    : code.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attributes, text) => {
        const type = /\btype\s*=\s*["']?([^"'\s>]*)/i.exec(attributes)?.[1]?.toLowerCase()
        if (type && type !== 'module' && type !== 'text/javascript') return tag
        return '<script' + attributes + '>' + guarded(text, type === 'module') + '</script>'
      })
  const app = react
    ? `
 const {useState,useEffect,useRef,useMemo,useId,useCallback,useReducer}=React
 ${guarded(transform(code, { transforms: ['jsx', 'typescript'], production: true }).code)}
 const __root=createRoot(document.getElementById('root'),{onUncaughtError:__error})
 flushSync(()=>__root.render(React.createElement(App)))
 await wait(40)
 `
    : ''
  const script = (text) => '<script>' + text.replace(/<\/script/gi, '<\\/script') + '</script>'
  const nonce = Math.random().toString(36).slice(2)
  const msg = (e) => {
    if (e.source === frame.contentWindow && e.data?.run === nonce)
      finish(e.data.error ? { ...e.data, error: explain(String(e.data.error)) } : e.data)
  }
  const header = `window.__iterations=0;
 function __report(data){parent.postMessage({...data,run:"${nonce}"},"*")}
 function __error(e){__report({error:String(e.message||e)})}
 addEventListener("error",__error)
 addEventListener("unhandledrejection",e=>__error(e.reason))
 ${format}`
  const test = `;(async()=>{
 ${helpers}
 ${app}
 await wait(14)
 ${checks(tests)}
 __report({output:__logs.join("\\n"),checks:__results})
 })().catch(__error)`
  const html = `<!doctype html><html><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
 <style>*{box-sizing:border-box}body{margin:16px;background:#f7f8fb;color:#222536;font:15px/1.45 system-ui} input,select,button,textarea{font:inherit;margin:3px;padding:5px 10px;border:1px solid #9d9fb5;border-radius:5px}button{cursor:pointer;background:#ebe9f9;color:#222536}button:disabled{opacity:.6}h1,h2,h3{margin:0 0 8px;font-size:1.25rem}</style>
 ${script(header)}${react ? script(reactRuntime) : ''}</head><body>${contents}${script(test)}</body></html>`
  window.addEventListener('message', msg)
  frame.srcdoc = html
  return () => window.removeEventListener('message', msg)
}
export function run(frame, l, source, check, callback) {
  let timer,
    clean,
    closed = false
  const tests = check ? l.tests : []
  function stop() {
    closed = true
    clearTimeout(timer)
    clean?.()
  }
  function finish(data) {
    if (closed) return
    if (!data || (!data.error && (!Array.isArray(data.checks) || data.checks.length !== tests.length)))
      return
    stop()
    callback(data)
  }
  timer = setTimeout(
    () =>
      finish({
        error: l.py
          ? 'Stopped after two seconds. Check for a loop that never ends, or a step that gets slow with long lists.'
          : 'Time limit reached. Check for a loop or an unfinished promise.',
      }),
    l.mode === 'js' ? 2000 : 4500,
  )
  try {
    clean =
      l.mode === 'js' ? workerRun(l, source, tests, finish) : frameRun(frame, l.mode, source, tests, finish)
  } catch (e) {
    finish({ error: e.message })
  }
  return stop
}
