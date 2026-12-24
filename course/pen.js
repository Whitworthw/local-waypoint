import { reactRuntime } from './engines.js'
import { transform } from 'sucrase'
import { parseExpressionAt } from 'acorn'
import { explain, guarded } from './runner.js'

// The playground runs a pen in a frame with an opaque origin. It has no access to this
// page, its storage or the network, and it can only send text messages back.
const inline = (code) => code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')
const script = (code) => '<script>' + inline(code) + '</script>'
const policy =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'"

// Time a run of loops instead of counting them, so a long animation is fine and an endless loop is not.
const loop = 'window.__loop&&__loop()'
const header = (nonce) => `(()=>{
const send=(type,text)=>parent.postMessage({pen:${JSON.stringify(nonce)},type,text},"*")
let n=0,start=0
window.__loop=()=>{if(++n&255)return;const now=performance.now();if(!start){start=now;queueMicrotask(()=>start=0)}else if(now-start>1500){start=0;throw Error("Loop stopped after 1.5 seconds. Check its exit condition.")}}
const show=(v,depth=0)=>{
 if(typeof v==="string")return depth?JSON.stringify(v):v
 if(typeof v==="function")return "ƒ "+(v.name||"anonymous")
 if(v instanceof Error)return v.name+": "+v.message
 if(v instanceof Element)return "<"+v.tagName.toLowerCase()+(v.id?"#"+v.id:"")+">"
 if(v===null||typeof v!=="object")return typeof v==="bigint"?v+"n":String(v)
 if(depth>3)return "…"
 if(v instanceof Date)return v.toISOString()
 if(v instanceof Map)return "Map("+v.size+") {"+[...v].slice(0,50).map(([a,b])=>show(a,depth+1)+" => "+show(b,depth+1)).join(", ")+"}"
 if(v instanceof Set)return "Set("+v.size+") {"+[...v].slice(0,50).map(a=>show(a,depth+1)).join(", ")+"}"
 if(v instanceof Promise)return "Promise"
 if(Array.isArray(v))return "["+v.slice(0,100).map(a=>show(a,depth+1)).join(", ")+(v.length>100?", …":"")+"]"
 return "{"+(Object.keys(v).length?" ":"")+Object.entries(v).slice(0,60).map(([k,a])=>k+": "+show(a,depth+1)).join(", ")+(Object.keys(v).length?" ":"")+"}"
}
let sent=0
const log=type=>(...args)=>{if(sent++<300)try{send(type,args.map(a=>show(a)).join(" ").slice(0,4000))}catch(e){send(type,"[could not show this value]")}else if(sent===301)send("warn","More than 300 messages. The rest are hidden.")}
for(const type of ["log","info","debug","warn","error"])console[type]=log(type==="warn"||type==="error"?type:"log")
console.table=log("log");console.clear=()=>send("clear","")
window.__fail=e=>send("error",String(e?.message||e))
addEventListener("error",e=>{__fail(e.error||e.message);e.preventDefault()})
addEventListener("unhandledrejection",e=>{__fail(e.reason);e.preventDefault()})
window.__answer=async f=>{try{send("answer",show(await f(),1))}catch(e){__fail(e)}}
addEventListener("message",e=>{if(e.source!==parent||e.data?.pen!==${JSON.stringify(nonce)})return;const s=document.createElement("script");s.textContent=e.data.code;document.body.append(s);s.remove()})
addEventListener("click",e=>{const a=e.target.closest?.("a[href]");if(a&&!a.getAttribute("href").startsWith("#")){e.preventDefault();log("warn")("Links to other pages are off in the playground.")}})
addEventListener("submit",e=>setTimeout(()=>{if(!e.defaultPrevented)log("warn")("The form was sent. Call event.preventDefault() to handle it yourself.")}))
addEventListener("load",()=>setTimeout(()=>send("ready",""),30))
})()`
const base = `*{box-sizing:border-box}body{margin:16px;font:16px/1.5 system-ui,sans-serif}`

function compile(pen) {
  const js =
    pen.kind === 'web'
      ? pen.js
      : transform(pen.js, {
          transforms: pen.kind === 'react' ? ['jsx', 'typescript'] : ['typescript'],
          production: true,
          disableESTransforms: true,
        }).code
  if (/^\s*import\s|^\s*export\s/m.test(js))
    throw Error('Remove import and export lines. React and its hooks are already available here.')
  return guarded(js, false, loop)
}
// A top-level await needs an async function around the code. Without one, functions stay global,
// so handlers written in the HTML can call them.
function body(pen) {
  let js
  try {
    js = compile(pen)
  } catch (error) {
    if (pen.kind === 'react' || !/\bawait\b/.test(pen.js)) throw error
    const inner = compile({ ...pen, js: '(async()=>{\n' + pen.js + '\n})().catch(__fail)' })
    return inner
  }
  if (pen.kind !== 'react') return js
  return `(()=>{const {useState,useEffect,useLayoutEffect,useRef,useMemo,useId,useCallback,useReducer,useContext,createContext,memo,Fragment}=React;
${js}
if(typeof App==="undefined")throw Error("Name your main component App.");
createRoot(document.getElementById("root"),{onUncaughtError:__fail}).render(React.createElement(App))})()`
}
export function page(pen, nonce) {
  const markup = pen.html
    // Inline scripts in the HTML panel get the same protection against endless loops.
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attributes, text) => {
      if (/\bsrc\s*=/i.test(attributes)) return ''
      if (/\btype\s*=\s*["']?(?!module|text\/javascript)/i.test(attributes)) return tag
      return (
        '<script' + attributes + '>' + inline(guarded(text, /module/i.test(attributes), loop)) + '</script>'
      )
    })
  const root = pen.kind === 'react' && !/id=["']?root\b/.test(markup) ? '<div id="root"></div>' : ''
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>${base}</style><style>${pen.css.replace(/<\/(style)/gi, '<\\/$1')}</style>${script(header(nonce))}${pen.kind === 'react' ? script(reactRuntime) : ''}</head><body>${markup}${root}${script(body(pen))}</body></html>`
}
// Start a pen. Returns { ask, stop }.
export function runPen(frame, pen, on) {
  const nonce = crypto.getRandomValues(new Uint32Array(3)).join('-')
  const listen = (e) => {
    if (e.source !== frame.contentWindow || e.data?.pen !== nonce) return
    const type = String(e.data.type)
    on({ type, text: type === 'error' ? explain(String(e.data.text)) : String(e.data.text) })
  }
  window.addEventListener('message', listen)
  try {
    frame.srcdoc = page(pen, nonce)
  } catch (e) {
    window.removeEventListener('message', listen)
    on({ type: 'error', text: e.message })
  }
  return {
    ask(code) {
      try {
        const end = parseExpressionAt(code, 0, {
          ecmaVersion: 'latest',
          allowAwaitOutsideFunction: true,
        }).end
        if (code.slice(end).replace(/[;\s]/g, '')) throw Error('one')
        frame.contentWindow?.postMessage(
          { pen: nonce, code: '__answer(async()=>(' + code.slice(0, end) + '\n))' },
          '*',
        )
      } catch {
        frame.contentWindow?.postMessage(
          { pen: nonce, code: 'try{\n' + code + '\n}catch(e){__fail(e)}' },
          '*',
        )
      }
    },
    stop: () => window.removeEventListener('message', listen),
  }
}
// A single file that opens in any browser, without this app.
export function exported(pen) {
  const js = pen.kind === 'web' ? pen.js : body(pen).replaceAll(loop, '0')
  const title = pen.name.replace(/[<>&]/g, '')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
${base}
${pen.css}
</style>
</head>
<body>
${pen.html}${pen.kind === 'react' && !/id=["']?root\b/.test(pen.html) ? '\n<div id="root"></div>' : ''}
${pen.kind === 'react' ? script(reactRuntime) + '\n' : ''}<script>
${pen.kind === 'web' ? '' : 'window.__fail = console.error\n'}${inline(js)}
</script>
</body>
</html>
`
}
