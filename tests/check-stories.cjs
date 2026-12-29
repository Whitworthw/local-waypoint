'use strict'
// The rules behind the story bank: notes, coverage, drawing questions, pauses and export.
const assert = require('node:assert/strict')
const data = require('../course/stories-data.js')
const engine = require('../course/stories-engine.js')
const { clean, mergeExtra } = require('../course/extras.js')
const { lessonById } = require('../course/catalog.js')
const { cultures, roleById } = require('../course/careers-data.js')

const {
  questions,
  followUps,
  themes,
  themeById,
  families,
  familyOfRole,
  sources,
  examples,
  fields,
  marks,
} = data
const unique = (list) => assert.equal(new Set(list).size, list.length, 'Names must be unique')
const story = (patch) => ({ ...engine.blank('s1'), ...patch })
const ids = (patch) => engine.notes(story(patch)).map((n) => n.id)

// Content
for (const list of [questions, followUps, themes, sources, examples, fields]) unique(list.map((x) => x.id))
unique([...questions, ...followUps].map((q) => q.ask))
assert.ok(questions.length + followUps.length >= 60)
const isId = (id) => /^[a-z0-9-]{1,60}$/.test(id)
const familyIds = families.map(([id]) => id)
for (const q of questions) {
  assert.ok(isId(q.id) && q.themes.length && q.shows, q.id)
  assert.ok(
    q.themes.every((t) => themeById[t]),
    q.id,
  )
  assert.ok(
    q.roles.every((r) => familyIds.includes(r)),
    q.id,
  )
}
for (const f of followUps)
  assert.ok(
    f.themes.every((t) => themeById[t]),
    f.id,
  )
for (const id of familyIds) assert.ok(questions.filter((q) => q.roles.includes(id)).length >= 3, id)
for (const [role, family] of Object.entries(familyOfRole))
  assert.ok(roleById[role] && familyIds.includes(family), role)
for (const t of themes) {
  assert.ok(lessonById[t.lesson], t.id + ' links to a lesson')
  assert.ok(questions.filter((q) => q.themes.includes(t.id)).length >= 4, t.id)
  assert.ok(
    questions.some((q) => !q.roles.length && q.themes[0] === t.id),
    t.id + ' has a general question',
  )
  assert.ok(
    sources.some((s) => s.prompts.some(([, tags]) => tags.includes(t.id))),
    t.id + ' has a prompt',
  )
}
for (const s of sources)
  for (const [, tags] of s.prompts)
    assert.ok(
      tags.every((t) => themeById[t]),
      s.id,
    )
assert.deepEqual(Object.keys(data.companyThemes).sort(), cultures.map(([name]) => name).sort())
assert.doesNotMatch(
  JSON.stringify(data),
  /[—!]|\s'|\w'\w/,
  'Curly quotes, no long dashes, no exclamation marks',
)
for (const e of examples) {
  assert.deepEqual(engine.notes(e), [], e.id + ' follows our own advice')
  assert.ok(engine.isReady(e) && engine.storySeconds(e) < 135)
}

// Notes point at real problems and stay quiet otherwise.
const fine = {
  situation: 'Two people left our team in March, and the monthly report was due in a week.',
  task: 'I had to get it out on time.',
  action:
    'I listed the six parts and asked who used each one. Two had no readers, so I dropped them instead of rushing everything. I wrote the rest with Imani.',
  result: 'It went out on Friday. Nobody asked for the missing parts, and I checked again a month later.',
  lesson: 'I ask who reads a report before I write it.',
}
assert.deepEqual(ids(fine), [])
assert.deepEqual(ids({}), [], 'Nothing to say about an empty story')
assert.ok(ids({ ...fine, situation: 'word '.repeat(60) }).includes('situation'))
assert.ok(ids({ ...fine, situation: 'word '.repeat(50), task: 'word '.repeat(30) }).includes('setup'))
const team = 'We looked at the list and we called everyone because the date had moved again.'
assert.ok(ids({ ...fine, action: team }).includes('we'))
assert.ok(!ids({ ...fine, action: team + ' I wrote the list.' }).includes('we'))
assert.ok(
  !ids({ ...fine, action: team + ' i’d written the list.' }).includes('we'),
  'Lower case i and curly quotes',
)
assert.ok(
  !ids({ ...fine, action: 'In the US office, I called the people on the list and told them.' }).includes(
    'we',
  ),
)
assert.ok(
  ids({
    ...fine,
    action:
      'I opened the file and I typed the numbers and then I sent the file to the office on the second floor.',
  }).includes('choice'),
)
assert.ok(ids({ ...fine, action: 'I called them because it was late.' }).includes('thin'))
assert.ok(ids({ ...fine, result: 'It went really well and people were happy.' }).includes('number'))
assert.ok(ids({ ...fine, result: 'Mistakes dropped from 12 to 3 a week.' }).includes('proof'))
assert.ok(
  !ids({ ...fine, result: 'Mistakes dropped from 12 to 3 a week. I counted them.' }).includes('proof'),
)
assert.ok(ids({ ...fine, lesson: 'Communication is key.' }).includes('lesson'))
assert.ok(!ids({ ...fine, lesson: 'I ask first.' }).includes('lesson'))
assert.ok(ids({ ...fine, action: 'word '.repeat(300) + 'I decided.' }).includes('length'))
assert.deepEqual(engine.jargon('We used the KPI and the SLA (service level agreement) to leverage HR.'), [
  'leverage',
  'KPI',
])
assert.deepEqual(engine.jargon('I CALLED THEM ALL AND THEY CAME BACK'), [], 'Capitals aren’t abbreviations')
assert.deepEqual(engine.blame('It was their fault. She never listened.'), ['their fault', 'never listened'])
assert.deepEqual(engine.blame('It was my fault, and my mistake.'), [])

// Ordinary sentences get no note.
for (const words of [
  'I had no idea how it worked.',
  'I refused to sign it, and it was a crazy week.',
  'The old report was useless, and lazy loading of images was off.',
  'We store toxic chemicals.',
])
  assert.deepEqual(engine.blame(words), [], words)
assert.deepEqual(engine.blame('My boss was useless.'), ['useless'])
assert.deepEqual(engine.jargon('Utilization rose, and I did NOT touch the CSS or the API bandwidth.'), [])
for (const result of [
  'The customer renewed for another year.',
  'We opened with 14 people in the room.',
  'It didn’t work, and we lost the client.',
])
  assert.deepEqual(ids({ ...fine, result }), [], result)
const twice = { ...fine, task: 'I had to report the KPI.', result: 'The KPI was on time. I checked it.' }
assert.equal(ids(twice).filter((id) => id === 'jargon').length, 1, 'A word is mentioned once')
assert.match(engine.pauseNote({ failed: true }), /browser/)

// Ignoring a note lasts, and it survives the cleaning of saved work.
let s = story({ ...fine, result: 'It went really well and people were happy.', tags: ['deadline'] })
s = { ...s, tags: engine.setQuiet(s, 'number', true) }
assert.deepEqual(engine.activeNotes(s), [])
const kept = clean('stories', { items: [s] }).items[0]
assert.deepEqual(engine.quietOf(kept), ['number'])
assert.deepEqual(engine.themesOf(kept), ['deadline'])
assert.equal(engine.activeNotes({ ...kept, tags: engine.setQuiet(kept, 'number', false) }).length, 1)
// Themes have a limit and always leave room for ignored notes.
for (const t of themes) s = { ...s, tags: engine.toggleTheme(s, t.id) }
assert.equal(engine.themesOf(s).length, engine.maxThemes)
assert.ok(engine.quietOf(s).includes('number'))
assert.deepEqual(engine.toggleTheme(s, 'nope'), s.tags)

// Coverage counts finished stories only, and never the examples.
const a = story({ ...fine, id: 'a', title: 'Report', tags: ['deadline', 'data'] })
const b = story({ id: 'b', title: 'Half', tags: ['conflict'], situation: 'Something.' })
const c = story({ ...fine, id: 'c', title: 'Desk', tags: ['data'] })
const gone = engine.erased(c)
const covered = (items) =>
  engine
    .coverage(items)
    .filter((x) => x.covered)
    .map((x) => x.theme.id)
assert.deepEqual(covered([a, b, gone]), ['deadline', 'data'])
assert.deepEqual(covered([]), [])
assert.equal(engine.gaps([a, b]).length, 10)
const dataQuestion = questions.find((q) => q.themes[0] === 'data' && q.themes.length === 1)
const told = [{ at: 1, question: dataQuestion.id, story: 'a', seconds: 90, marks: [] }]
assert.deepEqual(
  engine.matches(dataQuestion, [a, b, c], told).map((x) => x.id),
  ['c', 'a'],
  'Spread the stories',
)
assert.deepEqual(engine.matches(dataQuestion, [b, gone]), [])

// Drawing: new ones first, never the same twice in a row, always inside the filter.
const runs = []
let last = ''
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const filter = { family: 'hr', theme: 'ethics' }
const size = engine.pool(filter).length
for (let i = 0; i < size * 3; i++) {
  const q = engine.draw(filter, runs, last, random)
  assert.notEqual(q.id, last)
  assert.ok(q.themes.includes('ethics') && (!q.roles.length || q.roles.includes('hr')))
  if (i < size) assert.ok(!runs.some((r) => r.question === q.id), 'New questions come first')
  runs.push({
    at: i + 1,
    question: q.id,
    story: '',
    seconds: 60,
    marks: i % 2 ? marks.map(([id]) => id) : [],
  })
  last = q.id
}
for (const [family] of [['', ''], ...families])
  for (const theme of ['', ...themes.map((t) => t.id)])
    assert.ok(engine.draw({ family, theme }, [], '', random), family + ' ' + theme)
for (const q of questions) {
  const first = engine.followUp(q, '', random)
  assert.notEqual(engine.followUp(q, first.id, random).id, first.id)
}
assert.ok(engine.questionFor(a, [], random).themes.some((t) => a.tags.includes(t)))
assert.ok(engine.questionFor(story({}), [], random))

// The next step and the suggestion always lead somewhere.
assert.equal(engine.nextStep([], []).href, '#stories/find')
assert.equal(engine.nextStep([gone], []).href, '#stories/find')
assert.equal(engine.nextStep([a, b], []).href, '#stories/write/b/task')
assert.equal(engine.nextStep([a], []).href, '#stories/practice')
assert.equal(engine.nextStep([a], [{ ...told[0], at: Date.now() + 5 }]).href, '#stories/find/conflict')
assert.equal(engine.suggestion([a], []), null)
assert.equal(engine.suggestion([a], told).id, dataQuestion.id)
const good = { at: 5, question: 'two-sides', story: 'a', seconds: 100, marks: marks.map(([id]) => id) }
assert.equal(engine.suggestion([a], [good]).id, 'too-much')
assert.ok(engine.suggestion([], [good]).text)
assert.equal(
  engine.results([...told, { ...told[0], at: 9, seconds: 40 }, { ...good, question: 'old-one' }]).length,
  1,
)
assert.equal(engine.results([...told, { ...told[0], at: 9, seconds: 40 }])[0].times, 2)

// Pauses, from sound we make ourselves: noise, silence and speech-like bursts.
const rate = 8000
const sound = (parts, floor = 0.001) => {
  const out = []
  for (const [seconds, loud] of parts)
    for (let i = 0; i < seconds * rate; i++) {
      const syllable = Math.floor(i / (rate * 0.2)) % 4 === 3 ? 0 : 1
      out.push(loud * syllable * Math.sin(i / 6) + (random() - 0.5) * 2 * floor)
    }
  return Float32Array.from(out)
}
const speech = [
  [4, 0],
  [6, 0.2],
  [4, 0],
  [5, 0.2],
  [1.5, 0],
  [5, 0.2],
  [6, 0],
]
for (const floor of [0, 0.001, 0.01]) {
  const { pauses, silent } = engine.findPauses(sound(speech, floor), rate)
  assert.equal(silent, false)
  assert.equal(pauses.length, 1, 'Only the long pause inside the answer counts')
  assert.ok(Math.abs(pauses[0] - 4) < 0.4, String(pauses[0]))
}
assert.equal(engine.findPauses(sound([[10, 0]]), rate).silent, true)
assert.equal(engine.findPauses(sound([[10, 0]], 0.2), rate), null, 'Steady noise can’t be measured')
assert.equal(engine.findPauses(new Float32Array(10), rate), null)
for (const found of [
  null,
  { silent: true, pauses: [] },
  { pauses: [] },
  { pauses: [4] },
  { pauses: [4, 5.5] },
])
  assert.ok(engine.pauseNote(found).length > 10)

// Text for the overview and the export
assert.equal(
  engine.firstSentence('Dr. Osei called at 9 a.m. on Monday. Then it rained.'),
  'Dr. Osei called at 9 a.m. on Monday.',
)
assert.equal(engine.firstSentence('It took 2.5 days. Done.'), 'It took 2.5 days.')
assert.equal(engine.firstSentence('no ending here'), 'no ending here')
assert.ok(engine.firstSentence('word '.repeat(80)).length <= 181)
assert.equal(engine.firstSentence(''), '')
const text = engine.exportText([a, b, gone, story({})])
for (const part of [
  'Report',
  fine.action,
  'Half',
  'A tight deadline: Report',
  'Conflict with someone: no story yet',
])
  assert.ok(text.includes(part), part)
assert.ok(!text.includes('Untitled') && !text.includes(examples[0].title))

// Saving: a deleted story keeps its id, loses its words, and an old copy can’t bring it back.
const later = engine.erased(a, Date.now() + 1000)
assert.deepEqual([later.id, later.gone, later.title, later.action, later.tags], ['a', true, '', '', []])
const merged = mergeExtra('stories', { items: [later], runs: [] }, { items: [a], runs: told })
assert.equal(merged.items[0].gone, true)
assert.ok(!JSON.stringify(merged).includes('Imani'))
const order = engine.place([gone, a, b], [story({ id: 'n', title: 'New' }), { ...b, title: 'Changed' }])
assert.deepEqual(
  order.map((x) => x.id),
  ['n', 'a', 'b', 'c'],
)
assert.equal(order[2].title, 'Changed')
for (let i = 0; i < 50; i++) assert.ok(isId(engine.newId()))
console.log(
  'PASS story bank rules: ' + questions.length + ' questions, ' + followUps.length + ' follow-ups',
)
