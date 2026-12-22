'use strict'
// Maintain the lessons. Shows what each role covers, what to recheck and common mistakes.
//   npm run content                         Report and check
//   npm run content -- new choice my-lesson Print a starting point for a new lesson
const { lessons, units, paths, lessonById } = require('../course/catalog.js')
const watchlist = require('./watchlist.cjs')
const { readOn } = require('../course/careers-data.js')
const staleAfter = 180
const templates = {
  choice: `decision(
  'ID',
  'Title in plain words',
  8, // minutes
  'Why this matters, in one or two sentences.',
  ['First step.', 'Second step.'],
  'A worked example.',
  'A realistic situation. What do you do first?',
  [
    ['The best answer.', 'Why it works here.'],
    ['A tempting answer.', 'What goes wrong.'],
    ['Another tempting answer.', 'What goes wrong.'],
  ],
  0, // index of the best answer
  'A hint that does not give it away.',
  'The one thing to remember.',
  'A follow-up question to answer out loud.',
  'A sample spoken answer.',
)`,
  code: `{
  id: 'ID',
  title: 'Title in plain words',
  minutes: 10,
  mode: 'js', // or 'react' or 'html'
  why: 'Why this matters, in one or two sentences.',
  steps: ['First step.', 'Second step.'],
  example: 'const doubled = [1, 2].map((n) => n * 2) // [2, 4]',
  task: 'What to write, including the function name and edge cases.',
  starter: 'function solve(input) {\\n  return input\\n}',
  solution: 'function solve(input) {\\n  return input.trim()\\n}',
  tests: [
    ['Usual input', "solve(' a ') === 'a'"],
    ['Edge case', "solve('') === ''"],
  ],
  hint: 'A hint that does not give it away.',
  takeaway: 'The one thing to remember.',
  docs: 'https://developer.mozilla.org/',
}`,
  round: `round(
  'ID',
  'Mock round: topic',
  'Why this round matters.',
  ['Answer out loud.', 'Mark only what you said.'],
  'A worked example or an outline.',
  'The scenario the interviewer gives.',
  [
    {
      ask: 'The first question?',
      minutes: 5,
      points: ['A point a strong answer makes', 'Another point'],
      model: 'A sample answer that covers every point.',
    },
  ],
  'A hint.',
  'The one thing to remember.',
)`,
}

function problems() {
  const found = []
  const flag = (l, text) => found.push(l.id + ': ' + text)
  for (const l of lessons) {
    if (l.minutes > 40) flag(l, 'takes ' + l.minutes + ' minutes. Consider splitting it.')
    if (l.why.length > 260) flag(l, 'the reason is long (' + l.why.length + ' characters).')
    if (l.mode === 'choice') {
      const others = l.choices.filter((_, i) => i !== l.correct).map((c) => c.length)
      if (l.choices[l.correct].length > 1.4 * Math.max(...others))
        flag(l, 'the right answer stands out by its length.')
    }
    if (l.tests && l.tests.length < 3) flag(l, 'has fewer than three checks.')
  }
  for (const id of Object.keys(watchlist))
    if (!lessonById[id]) found.push('watchlist: no lesson is called ' + id + '.')
  return found
}
const stale = (now = Date.now()) =>
  Object.entries(watchlist).filter(([, [checked]]) => now - Date.parse(checked) > staleAfter * 86400000)

function report() {
  const kinds = (ls) =>
    Object.entries(Object.groupBy(ls, (l) => (['js', 'react', 'html'].includes(l.mode) ? 'code' : l.mode)))
      .map(([mode, group]) => group.length + ' ' + mode)
      .join(', ')
  const minutes = (ls) => ls.reduce((sum, l) => sum + l.minutes, 0)
  console.log(units.length + ' modules, ' + lessons.length + ' lessons, ' + minutes(lessons) + ' minutes\n')
  console.table(
    Object.fromEntries(
      units.map((u) => [
        u.id,
        {
          lessons: u.lessons.length,
          minutes: minutes(u.lessons),
          kinds: kinds(u.lessons),
          since: u.since || '3.0.0',
          roles: paths
            .slice(1)
            .filter((p) => p.modules.includes(u))
            .map((p) => p.id)
            .join(' '),
        },
      ]),
    ),
  )
  console.table(
    Object.fromEntries(
      paths.map((p) => [
        p.label,
        {
          modules: p.modules.length,
          lessons: p.lessons.length,
          minutes: minutes(p.lessons),
          kinds: kinds(p.lessons),
        },
      ]),
    ),
  )
  const old = stale()
  console.log(
    old.length
      ? 'Recheck these sources, then update the date in scripts/watchlist.cjs:'
      : 'Every time-sensitive lesson was checked in the last ' + staleAfter + ' days.',
  )
  for (const [id, [checked, what]] of old)
    console.log('  ' + id + ' (' + checked + ') ' + what + ' ' + (lessonById[id]?.docs || ''))
  if (Date.now() - Date.parse(readOn) > staleAfter * 86400000)
    console.log('  Careers (' + readOn + ') Read the pages in course/careers-data.js again.')
  const found = problems()
  for (const text of found) console.log('  ' + text)
  console.log(found.length ? found.length + ' to look at' : 'No common mistakes found')
}

function main([command, kind, id]) {
  if (!command) return report()
  const template = templates[{ js: 'code', react: 'code', html: 'code' }[kind] || kind]
  if (command !== 'new' || !template || !/^[a-z0-9-]+$/.test(id || '')) {
    console.error('Use: npm run content, or npm run content -- new <choice|code|round> <lesson-id>')
    process.exitCode = 1
  } else if (lessonById[id]) {
    console.error('A lesson called ' + id + ' already exists. Pick a new id.')
    process.exitCode = 1
  } else console.log(template.replace('ID', id))
}
if (require.main === module) main(process.argv.slice(2))
module.exports = { problems, stale, templates }
