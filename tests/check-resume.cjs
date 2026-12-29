'use strict'
// The résumé check without a page. The résumés and ads are made up for these tests.
const assert = require('node:assert/strict')
const { checkResume, counts, maxText, readLines, replaceLine } = require('../course/resume-engine.js')
const { clean, mergeExtra } = require('../course/extras.js')
const { lessonById } = require('../course/catalog.js')

const ad = `Senior Front-End Engineer
Osprey Rail, remote

What you'll do
- Build ticket screens with our design system

Requirements
- 5+ years of experience with React and TypeScript
- Experience with Go or Java
- You care about accessibility
- Automated testing with Playwright or Jest
- PostgreSQL
- You need a work permit for the US

Nice to have
- GraphQL`
const resume = `Sam Rivera
Portland, OR · sam@example.com · github.com/sam-example

SUMMARY
Passionate front-end engineer and team player with 6 years of experience.

EXPERIENCE
Front-End Engineer, Harbor Tickets — Mar 2021 – Present
• Responsible for the checkout pages in React and Redux
• Cut checkout load time from 4.1 s to 1.6 s by splitting the
bundle and loading images late
• Built an accessible date picker that 12 teams use
• I wrote end-to-end tests in Cypress and and ran them on every pull request
• Built a component library for the whole company
• Built internal dashboards for the support team, which helped them to answer questions from customers a lot faster than they could before because all of the data about an order was finally on one single page instead of six

Junior Developer, Pine & Co, 2018 - 2021
- Worked on client sites in HTML, CSS and jQuery
- Moved 40 sites to a shared template

SKILLS
JavaScript, TypeScript, React, MySQL, Git, Figma

EDUCATION
B.A. English, Portland State University, 2017
References available upon request`

const r = checkResume(resume, ad)
const want = (id) => r.match.wants.find((w) => w.id === id)
assert.equal(r.kind, 'ok')

// What the ad asks for, and where it stands.
assert.equal(r.match.role, 'frontend')
assert.equal(want('react').state, 'shown')
assert.match(want('react').line, /^Responsible for the checkout/)
assert.equal(want('typescript').state, 'listed', 'a skill in the list alone is not shown at work')
assert.equal(want('accessibility').state, 'near')
assert.deepEqual(want('accessibility').mine, ['accessible'])
assert.equal(want('graphql').state, 'missing')
assert.equal(want('graphql').level, 'nice')
assert.ok(want('graphql').advice, 'a skill without a lesson has advice')
assert.deepEqual(want('go').either, ['Java'], '“Go or Java” asks for one of them')
assert.deepEqual(want('java').either, ['Go'])
assert.deepEqual(want('react').either, [], '“React and TypeScript” asks for both')
assert.equal(want('clearance'), undefined, 'a work permit is a condition, not a skill to show')
assert.equal(r.match.wants.filter((w) => w.ad.join() === 'PostgreSQL').length, 1, 'one word appears once')
assert.equal(r.match.wants[0].level, 'must')
assert.equal(r.match.wants.at(-1).level, 'nice')
for (const w of r.match.wants) assert.ok(!w.lesson || lessonById[w.lesson], w.id)

// Lines.
const about = (start) => r.notes.find((n) => n.line.text.startsWith(start))?.notes.map((n) => n.id)
assert.deepEqual(about('Responsible'), ['start'])
assert.deepEqual(about('Worked on'), ['start'])
assert.deepEqual(about('I wrote'), ['self', 'twice'])
assert.deepEqual(about('Built internal'), ['long'])
assert.deepEqual(about('Passionate'), ['claim'])
assert.equal(about('Cut checkout'), undefined)
assert.equal(about('Moved 40'), undefined)
assert.deepEqual(r.repeats, [{ word: 'built', times: 3 }])
assert.deepEqual(
  r.bare.map((l) => l.text),
  ['Built a component library for the whole company'],
)

// A line that a PDF broke in two is one line, and a new text goes in its place.
const cut = r.lines.find((l) => l.text.startsWith('Cut checkout'))
assert.match(cut.text, /splitting the bundle and loading images late$/)
const next = replaceLine(resume, cut, '  Halved the\nload time ')
assert.ok(next.includes('• Halved the load time\n• Built an accessible'))
assert.equal(next.length, resume.length - (cut.to - cut.from) + 'Halved the load time'.length)

// The whole document.
const whole = (text, id) => checkResume(text, ad).whole.some((w) => w.id === id)
assert.deepEqual(
  r.whole.map((w) => w.id),
  ['references'],
)
assert.ok(whole(resume.replace('sam@example.com', ''), 'email'))
assert.ok(whole(resume.replace('github.com/sam-example', ''), 'links'))
assert.ok(whole(resume.replace('EXPERIENCE\n', ''), 'experience'))
assert.ok(whole(resume.replace('SKILLS\n', ''), 'skills'))
assert.ok(whole(resume.replace(' — Mar 2021 – Present', '').replace(', 2018 - 2021', ''), 'dates'))
assert.ok(whole(resume.replace('Harbor Tickets', '[Company]'), 'blank'))
assert.ok(whole(resume + '\nDate of birth: 1 May 1994', 'personal'))
assert.ok(whole(resume.replace('component library', 'comp\ufffdnent library'), 'garbled'))
assert.ok(whole(resume.replace('SKILLS', 'S K I L L S'), 'spaced'))
assert.ok(!whole(resume.replace('SKILLS', 'S K I L L S'), 'skills'), 'a spaced heading is still found')
assert.ok(whole(resume + '\n' + 'word '.repeat(1100), 'length'))

// Numbers that say something, and those that don’t.
for (const t of [
  'Cut costs by 12%',
  'Trained five people',
  'Halved the queue',
  'Served 3,000 guests a week',
  'Doubled sign-ups',
])
  assert.ok(counts(t), t)
for (const t of [
  'Moved the app to Python 3.12',
  'Led the 2024 redesign',
  'Passed the SOC 2 audit',
  'Wrote the ES2022 guide',
])
  assert.ok(!counts(t), t)
// Words that only look like a problem.
const fine = (line) =>
  checkResume(resume.replace('Built a component library for the whole company', line), '').notes.every(
    (n) => n.line.text !== line,
  )
for (const line of [
  'Promoted to Engineer I after eight months on the team',
  'Tuned disk I/O for the nightly import of 40 stores',
  'Tracked Phase I of the clinical study with 200 people',
  'Handed over the on-call plan to a new team of six',
])
  assert.ok(fine(line), line)

// Other fields, and layouts without bullets.
const nurse = checkResume(
  `Ana Osei
ana@example.com

Work History
Shift Coordinator, Lakeside Clinic (01/2020 - 03/2024)
Scheduled 45 nurses across three wards and cut open shifts by a third within the first year of work
Trained new coordinators in the payroll system, so that each of them could run a week alone

Skills
Scheduling, onboarding, payroll, Excel

Education
Associate degree, 2018, with courses in business and people management at the college of the city`,
  `HR Operations Specialist
Requirements
- Experience with onboarding new hires
- Payroll
- Excel
You'll work with managers on employee questions and keep our records in order. Full-time role with benefits.`,
)
assert.equal(nurse.kind, 'ok')
assert.equal(nurse.items, 2, 'long lines without a bullet count as work')
assert.equal(nurse.match.wants.find((w) => w.id === 'payroll').state, 'shown')
assert.ok(!nurse.whole.some((w) => w.id === 'links'), 'only some roles need a link to work')

// Texts that aren’t a résumé in English.
const kind = (text) => checkResume(text).kind
assert.equal(kind(''), 'empty')
assert.equal(kind('  \n '), 'empty')
assert.equal(kind('Sam Rivera, engineer'), 'short')
assert.equal(
  kind(
    ad +
      '\nWe’re looking for someone who likes trains. You’ll work with a team of six on the screens that people use every day. Our benefits are good and the office is close to the station for all of us.',
  ),
  'ad',
)
assert.equal(
  kind(
    'Berufserfahrung\nSoftwareentwickler bei Hafenkarten seit März 2021. ' +
      'Verantwortlich für die Bestellseiten und die Ladezeit der Anwendung. '.repeat(8),
  ),
  'language',
)
assert.equal(checkResume(resume, 'Fry the onions, then add the rice.').match.kind, 'other')
assert.deepEqual(checkResume(resume, '').match.wants, [])

// Anything can be pasted. Nothing may throw or take long.
const from = performance.now()
for (const text of [
  '•\n•\n•',
  '\u0000\ud800 broken',
  'a'.repeat(50000),
  '• '.repeat(20000),
  'x x '.repeat(9000),
  (resume + '\n').repeat(40),
  '- '.repeat(3000) + '\n'.repeat(5000),
])
  assert.ok(checkResume(text, ad).text.length <= maxText)
const took = performance.now() - from
assert.ok(took < 4000, 'odd texts took ' + Math.round(took) + ' ms')
for (const l of readLines(resume)) assert.ok(resume.slice(l.from, l.to).length > 0)

// Saved with the other extras, and a deleted résumé stays deleted.
assert.deepEqual(clean('resume', { text: 5, ad: null, at: 'x' }), { text: '', ad: '', at: 0 })
assert.equal(mergeExtra('resume', { text: 'old', at: 5 }, { text: '', at: 9 }).text, '')
console.log('Résumé check: requirements, lines, layouts, odd texts and saving.')
