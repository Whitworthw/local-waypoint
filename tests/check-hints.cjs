'use strict'
// Run with node tests/check-hints.cjs. Use the checked-in lessons and a fake gateway.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { readFileSync } = require('node:fs')
const files = [
  'guided-lessons',
  'lessons',
  'interview-bank',
  'method-notes',
  'method-guide',
  'morning-bank',
  'morning-arrays',
  'morning-plan',
  'morning',
  'tutor-concepts',
  'tutor-exercises',
  'tutor-context',
  'tutor',
]
const source = files.map((f) => readFileSync(__dirname + '/../lab' + '/' + f + '.js', 'utf8')).join('\n')
let calls = 0
const aiHint = 'Think about what changes on each step.'
async function fetch(url, options) {
  calls++
  assert.equal(url, '/api/tutor')
  assert.equal(JSON.parse(options.body).question, 'Give me a hint')
  return { ok: true, json: async () => ({ answer: aiHint, model: 'gpt-6-luna' }) }
}

// Capture the visible text and disclosure structure without a browser.
function make(tag, text = '') {
  const children = []
  return {
    tag,
    dataset: {},
    children,
    setAttribute() {},
    append(...nodes) {
      children.push(...nodes)
    },
    get textContent() {
      return text + children.map((n) => n.textContent ?? n).join('')
    },
  }
}
const app = vm.runInNewContext(
  source +
    '\n;({guidedLessons,lessons,interviewBank,topics,cramBank,cramQuestion,' +
    'hintKeysFor,hintSyntax,hintDocs,tutorHintTranscript,respond:PracticeTutor.prototype.respond})',
  { make, fetch, AbortSignal },
)
const { hintSyntax, hintDocs, tutorHintTranscript } = app
assert.match(hintSyntax['String.includes'].call, /text\.includes\(/)
assert.match(hintSyntax.startsWith.call, /text\.startsWith\(/)
assert(app.hintKeysFor(app.guidedLessons[0], true).includes('arrow'))
assert(app.hintKeysFor(app.guidedLessons[0]).includes('toLowerCase'))
for (const [key, hint] of Object.entries(hintSyntax)) {
  assert(hint.call.trim() && hint.read.trim(), key)
  const box = hintDocs(key)
  assert(box.textContent.includes(hint.call) && box.textContent.includes(hint.read), key)
  if (app.topics[key] || hint.returns) {
    const docs = box.children.find((el) => el.tag === 'details')
    assert(docs?.textContent.includes('@returns'), key + ' JSDoc')
    if ((app.topics[key] || hint).params.length) assert(docs.textContent.includes('@param'), key)
  }
}
const old = Object.freeze({ question: 'Give me a hint', answer: 'An earlier answer.' })
assert.equal(tutorHintTranscript(old), old.answer)
assert.equal(tutorHintTranscript({ ...old, hintKeys: ['__proto__', '<markup>'] }), old.answer)

async function check(ctx, expected) {
  assert(expected.length && expected.length === new Set(expected).size, ctx.d?.title || ctx.cram.key)
  for (const useAI of [false, true]) {
    const question = useAI ? 'Give me a hint' : 'Could I get a clue?'
    const before = calls
    const reply = await app.respond.call(
      { useAI, thread: [], pending: new AbortController() },
      question,
      ctx,
    )
    assert.equal(calls - before, useAI ? 1 : 0)
    assert.equal(reply.source, useAI ? 'GPT-6 Luna' : 'Built-in hint')
    if (useAI) assert.equal(reply.text, aiHint)
    assert.deepEqual([...reply.hintKeys], [...expected])
    const saved = JSON.parse(JSON.stringify({ answer: reply.text, hintKeys: reply.hintKeys }))
    const text = tutorHintTranscript(saved)
    assert(text.startsWith(reply.text))
    for (const key of expected) {
      assert(Object.hasOwn(hintSyntax, key), key)
      assert(text.includes(hintSyntax[key].call) && text.includes(hintSyntax[key].read), key)
    }
    if (ctx.d?.solution) assert(!text.includes(ctx.d.solution))
    if (ctx.phase === 'predict') assert(!text.includes(ctx.d.explain))
    if (ctx.cram) assert(!text.includes(ctx.cram.why))
    if (ctx.phase === 'mock' && !useAI) assert.equal(reply.text, ctx.d.hint)
  }
}
;(async () => {
  for (const guided of [true, false]) {
    for (const [index, d] of (guided ? app.guidedLessons : app.lessons).entries()) {
      const ctx = { guided, index, d, choice: null, draft: '', keys: [] }
      await check({ ...ctx, phase: 'code' }, app.hintKeysFor(d))
      if (guided) await check({ ...ctx, phase: 'predict' }, app.hintKeysFor(d, true))
    }
  }
  let cards = 0,
    parts = 0
  for (const [key, pair] of Object.entries(app.cramBank))
    for (const i of pair.keys()) {
      const cram = app.cramQuestion({ plan: [{ key }], positions: [0, 2] }, i)
      await check({ phase: 'cram', cram, answer: null, keys: [] }, [key])
      cards++
    }
  for (const set of app.interviewBank)
    for (const d of set.parts) {
      await check({ phase: 'mock', d, keys: d.keys, draft: '' }, d.keys)
      parts++
    }
  console.log(
    'Passed hint checks for ' +
      Object.keys(hintSyntax).length +
      ' templates, ' +
      (app.guidedLessons.length + app.lessons.length) +
      ' exercises, ' +
      app.guidedLessons.length +
      ' predictions, ' +
      cards +
      ' quick questions and ' +
      parts +
      ' interview parts.',
  )
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
