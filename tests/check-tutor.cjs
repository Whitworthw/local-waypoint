'use strict'
// Run with node tests/check-tutor.cjs. Use a synthetic browser and gateway response.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const files = [
  'lessons',
  'guided-lessons',
  'interview-bank',
  'method-notes',
  'method-guide',
  'tutor-concepts',
  'tutor-exercises',
  'tutor-context',
  'tutor',
]
let calls = 0,
  request,
  reply = 'Look at the braces.',
  status = 200
async function fetch(url, options) {
  assert.equal(url, '/api/tutor')
  assert.equal(options.method, 'POST')
  assert.equal(options.headers['X-JS-Practice'], 'tutor')
  calls++
  request = JSON.parse(options.body)
  return {
    ok: status === 200,
    status,
    json: async () => (status === 200 ? { answer: reply, model: 'gpt-6-luna' } : { error: 'unavailable' }),
  }
}
const { guidedLessons, lessons, guidedTopics, practiceTopics, interviewBank, builtInTutor, respond } =
  vm.runInNewContext(
    files.map((f) => fs.readFileSync(path.join(__dirname + '/../lab', f + '.js'), 'utf8')).join('\n') +
      '\n;({guidedLessons,lessons,guidedTopics,practiceTopics,interviewBank,builtInTutor,respond:PracticeTutor.prototype.respond})',
    { fetch, AbortSignal },
  )
const tutor = { useAI: true, thread: [], pending: new AbortController() }
const ask = (q, ctx) => respond.call(tutor, q, ctx)
async function askAI(question, ctx) {
  const before = calls
  const result = await ask(question, ctx)
  assert.equal(calls - before, 1, question)
  assert.equal(request.question, question)
  assert.equal(result.source, 'GPT-6 Luna', question)
  assert.equal(result.text, reply, question)
  return result
}
;(async () => {
  for (const guided of [true, false])
    for (const [index, d] of (guided ? guidedLessons : lessons).entries()) {
      const c = {
        guided,
        index,
        d,
        keys: (guided ? guidedTopics : practiceTopics)[index],
        choice: null,
        draft: '',
        phase: 'code',
      }
      assert.ok(builtInTutor('What is this asking?', c).text)
      assert.match(builtInTutor('What edge case should I test?', c).text, /Case /)
      for (const [i, [action, result]] of d.steps.entries()) {
        const exampleStep = { number: i + 1, action, result, previous: d.steps[i - 1]?.[1] }
        const reply = builtInTutor('Explain this step', { ...c, exampleStep })
        assert(reply.text.includes(action) && reply.text.includes(result), d.title + ' step ' + (i + 1))
      }
      await askAI('Give me a hint', c)
      await askAI('Show the syntax', c)
      if (guided) await askAI('What is this asking?', { ...c, phase: 'predict' })
    }
  const c = {
    guided: true,
    index: 0,
    d: guidedLessons[0],
    keys: guidedTopics[0],
    phase: 'predict',
    choice: null,
  }
  tutor.thread = [{ source: 'Built-in help', question: 'private', answer: 'private' }]
  await askAI('Is ? and ?? new? What about ?.', c)
  assert.match(request.context, /ES2020/)
  await askAI('Why are the braces here?', c)
  assert.equal(request.history.length, 0)
  assert.equal(JSON.parse(request.context).snippet, c.d.snippet)
  assert.ok(!request.context.includes(c.d.solution))
  assert.ok(!Object.hasOwn(JSON.parse(request.context), 'correct'))
  const context = {
    phase: 'code',
    d: lessons[0],
    index: 0,
    guided: false,
    keys: ['map'],
    draft: 'return [];',
    run: {
      code: 'return null;',
      status: 'failed',
      results: [{ passed: false, returned: 'null' }],
    },
  }
  tutor.thread = Array.from({ length: 5 }, (_, i) => ({
    source: 'GPT-6 Luna',
    question: 'Question ' + i,
    answer: 'Test',
  }))
  for (const source of ['Built-in help', 'Built-in hint', 'Lesson reference']) {
    tutor.thread.push({ source, question: 'private question', answer: 'private answer' })
  }
  await askAI('Explain it more simply', {
    ...context,
    previousSource: 'Lesson reference',
    previousReference: 'private answer',
  })
  assert.deepEqual(
    request.history.map((t) => t.question),
    ['Question 2', 'Question 3', 'Question 4'],
  )
  assert(!JSON.stringify(request).includes('private'))
  await askAI('Where did I go wrong?', context)
  const lesson = JSON.parse(request.context)
  assert.equal(lesson.changedSinceRun, true)
  assert.equal(lesson.test.number, 1)
  assert.equal(lesson.draft, context.draft)
  // Code in a real answer must not cause a substitution with canned text.
  reply = 'Look at the return in `function solve(results) { return results.map(x=>x.label) }`.'
  await askAI('Why did my test fail?', context)
  const problem = interviewBank[0].parts[0]
  await askAI('Why did test 1 fail?', { ...context, phase: 'mock', d: problem, keys: problem.keys })
  assert.equal(JSON.parse(request.context).test.number, 1)
  // The UI needs to distinguish a failed AI request from a completed turn.
  for (status of [401, 402, 403, 429, 502, 503]) {
    const before = calls
    await assert.rejects(ask('Give me a hint', context), { status })
    assert.equal(calls - before, 1)
  }
  const n = calls
  tutor.useAI = false
  const reference = await ask('is ? and ?? new?', context)
  assert.match(reference.text, /only the selected branch/)
  assert.match(reference.text, /ES2020/)
  assert.equal((await ask('What is this asking?', c)).source, 'Built-in hint')
  assert.equal(calls, n)
  console.log(
    'AI routing, hints, mock feedback, conversation privacy, gateway failures and local help passed.',
  )
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
