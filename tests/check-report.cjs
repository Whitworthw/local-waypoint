'use strict'
// Run with node tests/check-report.cjs. No network, storage or credentials required.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const source = ['lessons', 'guided-lessons', 'method-notes', 'refresher', 'practice-report']
  .map((file) => fs.readFileSync(path.join(__dirname + '/../lab', file + '.js'), 'utf8'))
  .join('\n')
const old = { question: 'What do braces do?', answer: 'Use return inside braces.', phase: 'predict' }
const now = {
  question: 'Why is this failing?',
  answer: '<sample>\nKeep the spaces inside the string.',
  source: 'GPT-6 Luna',
  phase: 'code',
  afterAttempt: 2,
  testStatus: 'failed',
  askedAt: '2025-01-01T11:00:00Z',
}
const chats = {
  'guided-0': [old, now],
  'arrays-2': [{ question: 'Where does 0 go?', answer: 'After the callback.' }],
  'reference-map': [{ question: 'Does map mutate?', answer: 'It returns a new array.' }],
  'trace-0': [{ question: 'Which item?', answer: 'The current one.' }],
  review: [
    { question: 'Can you explain the card?', answer: 'Read it left to right.', reviewTopic: 'Reduce' },
  ],
}
const { journal, render } = vm.runInNewContext(
  source +
    `
  const coach={state:newSession(),elapsed:0,timesAt:()=>({})};
  const journal=Object.create(PracticeJournal.prototype);
  journal.includeTutorChats=true;
  journal.data={guided:journal.empty(),arrays:journal.empty()};
  ;({journal,render:reportSections})
`,
  { tutor: { chats }, traceLabels: ['map'], seen: new Set(), drafts: {} },
)
const report = journal.build()
assert.equal(report.summary.savedExchanges, 6)
assert.equal(report.guided[0].tutorConversation[1].askedAt, now.askedAt)
assert.equal(report.arrayPractice[0].round, 3)
const text = render(report).join('\n')
assert.match(text, /After attempt 2 \(failed\)/)
assert(text.indexOf(old.question) < text.indexOf(now.question))
const redacted = journal.build(false)
const hidden = JSON.stringify(redacted) + render(redacted).join('\n')
for (const { question, answer } of Object.values(chats).flat()) {
  assert(text.includes(question) && text.includes(answer))
  assert(!hidden.includes(question) && !hidden.includes(answer.split('\n')[0]))
}
assert(!JSON.stringify(journal.data).includes(old.question))
chats['guided-0'] = []
assert(!render(journal.build()).join('\n').includes(old.question))
console.log(
  'Legacy, current, array, reference, walkthrough and review conversations, removal and privacy passed.',
)
