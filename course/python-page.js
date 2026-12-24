import { pythonEngine } from './engines.js'

// The security policy of the page forbids eval, also in workers. So one worker turns Python into
// JavaScript text, and that text becomes part of the script of the worker that runs it.
let desk = null
function open() {
  const url = URL.createObjectURL(
    new Blob(
      [
        `"use strict";${pythonEngine}
self.onmessage=({data})=>self.postMessage({id:data.id,made:WaypointPython.make(data.code,data.exprs)})`,
      ],
      { type: 'text/javascript' },
    ),
  )
  const worker = new Worker(url)
  const waiting = new Map()
  const me = { worker, waiting }
  me.close = (error) => {
    worker.terminate()
    URL.revokeObjectURL(url)
    if (desk === me) desk = null
    for (const done of [...waiting.values()]) done({ error })
  }
  worker.onmessage = ({ data }) => waiting.get(data.id)?.({ made: data.made })
  worker.onerror = (e) => {
    e.preventDefault?.()
    me.close('Python could not start: ' + (e.message || 'the worker did not load'))
  }
  return (desk = me)
}
let count = 0
// Resolves to { made } or { error }. `exprs` are the expressions that session.eval may get later.
export function makePython(code, exprs = []) {
  return new Promise((resolve) => {
    let me
    try {
      me = desk || open()
    } catch (e) {
      return resolve({ error: 'Python could not start: ' + e.message })
    }
    const id = ++count
    const timer = setTimeout(
      () => me.close('Reading your code took too long. Is a part of it very long?'),
      15000,
    )
    me.waiting.set(id, (reply) => {
      clearTimeout(timer)
      me.waiting.delete(id)
      resolve(reply)
    })
    me.worker.postMessage({ id, code, exprs })
  })
}
// Stops the worker, for a page that is done with Python.
export const closePython = () => desk?.close('Stopped')

// The start of a worker script: the learner's program first, so its line numbers are known, then the engine.
export const pythonScript = (made, body) => `"use strict";const WaypointMade=${made};
${pythonEngine}
${body}`
