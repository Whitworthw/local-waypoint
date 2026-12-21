'use strict'
// Plausible wrong answers must fail at least one case. Each one below used to pass.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { lessonById } = require('../course/catalog.js')
const read = (name) => fs.readFileSync(path.join(__dirname, '../lab', name + '.js'), 'utf8')

const context = vm.createContext({ structuredClone })
for (const file of ['method-notes', 'reps-core', 'reps-async', 'reps-find', 'reps-order', 'reps-values'])
  vm.runInContext(read(file), context)
for (const file of ['reps-slice', 'ui-closures', 'closure-course', 'lessons', 'guided-lessons'])
  vm.runInContext(read(file), context)
vm.runInContext(read('interview-bank') + '\nclass CodingExercise {}\n' + read('drills'), context)
const { drillBank, lessons, guidedLessons, interviewBank } = vm.runInContext(
  '({ drillBank, lessons, guidedLessons, interviewBank })',
  context,
)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const attempt = (solve, args) => {
  try {
    return solve(...structuredClone(args))
  } catch (e) {
    return String(e)
  }
}
let count = 0
function rejects(name, cases, right, wrong) {
  for (const [args, want] of cases) assert.ok(same(attempt(right, args), want), name + ' reference answer')
  assert.ok(
    cases.some(([args, want]) => !same(attempt(wrong, args), want)),
    name + ' accepts a wrong answer',
  )
  count++
}
function drill(topic, start, wrong) {
  const card = drillBank[topic].find(([prompt]) => prompt.startsWith(start))
  assert.ok(card, topic + ': ' + start)
  const cases = structuredClone(card[2]).map((args) => [args, card[1](...structuredClone(args))])
  rejects(topic + ': ' + start, cases, card[1], wrong)
}
function task(bank, title, wrong) {
  const d = bank.find((d) => d.title === title)
  assert.ok(d, title)
  rejects(title, structuredClone(d.cases), Function(...d.params, d.solution), Function(...d.params, wrong))
}

drill('splice', 'Move tab drag', (tabs, drag, target) => {
  const copy = tabs.filter((t) => t !== drag)
  copy.splice(copy.indexOf(target), 0, drag)
  return tabs.includes(drag) && drag !== target ? copy : [...tabs]
})
drill('splice', 'Pin the first matching', (tabs, id) => {
  const copy = [...tabs]
  const i = copy.indexOf(id)
  if (i > 0) copy.unshift(copy.pop())
  return copy
})
drill('toSpliced', 'Replace the shortcut at a valid', (keys, i, label) => [...keys.slice(0, i), label])
drill('with', 'Change the color at index', (colors, i, color) =>
  i < 0 ? [...colors] : Object.assign([...colors], { [i]: color }),
)
drill(
  'toLowerCase',
  'Find the first username',
  (names, typed) => names.find((n) => n.toLowerCase() === typed) ?? 'Missing',
)
drill('toLowerCase', 'Keep links whose labels', (labels, prefix) =>
  labels.filter((l) => l.toLowerCase().startsWith(prefix)),
)
drill('swap', 'Swap the first two tabs', (tabs) =>
  tabs.length > 2 ? [tabs[1], tabs[0], ...tabs.slice(2)] : [...tabs],
)
drill(
  'find',
  'Show the first ticket price',
  (prices, budget) => prices.find((p) => p < budget || (p === budget && budget !== 9)) ?? null,
)
drill('some', 'Does a meeting clash', (slots, start, end) =>
  slots.some((s) => s.start <= end && start < s.end),
)

const move = (check) =>
  'const copy = [...items]; if (' +
  check +
  ') return copy; const [x] = copy.splice(from, 1); copy.splice(to, 0, x); return copy'
const moveTask = lessons.find((d) => d.params.includes('from') && d.params.includes('to'))
const items = (body) => body.replaceAll('items', moveTask.params[0])
for (const check of [
  '!Number.isInteger(from) || from < 0 || to >= copy.length',
  'from < 0 || from % 1 || to < 0 || to >= copy.length',
  '!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || to >= copy.length',
])
  task(lessons, moveTask.title, items(move(check)))
const swap = (check) =>
  'const copy = [...cards]; if (' +
  check +
  ') return copy; [copy[a], copy[b]] = [copy[b], copy[a]]; return copy'
for (const check of [
  'a < 0 || b % 1 || b >= copy.length',
  'a < 0 || a % 1 || b % 1 || a >= copy.length || b >= copy.length',
  'a < 0 || b < 0 || b % 1 || a >= copy.length || b >= copy.length',
])
  task(lessons, 'Swap two cards', swap(check))

const parts = interviewBank.flatMap((mock) => mock.parts)
const part = (title, find, replace) => {
  const d = parts.find((d) => d.title === title)
  assert.ok(d?.solution.includes(find), title + ' solution changed')
  task(parts, title, d.solution.replace(find, replace))
}
part(
  'Show the strongest matches first',
  'starts.concat(contains)',
  'starts.concat(contains.sort((a, b) => a.toLowerCase().indexOf(term) - b.toLowerCase().indexOf(term)))',
)
part('Move the highlight with arrow keys', 'current === -1 && step === -1 ? size : current', 'current')

const checks = (id, solution) => {
  const { tests } = lessonById[id]
  return tests.every(([, test]) => {
    try {
      return vm.runInNewContext(solution + '\n;(' + test + ')', {}, { timeout: 2000 }) === true
    } catch {
      return false
    }
  })
}
function lesson(id, find, replace) {
  const { solution } = lessonById[id]
  assert.ok(checks(id, solution), id + ' solution')
  assert.ok(solution.includes(find), id + ' solution changed')
  assert.ok(!checks(id, solution.replace(find, replace)), id + ' accepts a wrong answer')
  count++
}
lesson('data-reduce', 'sum + (card.minutes ?? 0)', '(sum + card.minutes) || 0')
lesson('data-find', 'cards.every(c => c.approved)', '!cards.some(c => c.blocked)')
lesson('data-find', 'cards.find(c => c.id === id)', 'cards.findLast(c => c.id === id)')
lesson('growth-events', 'ids.add(e.id)', 'if ([...ids].at(-1)?.id !== e.id) ids.add({ id: e.id })')
lesson('quality-route', 'status!==200', 'status===503 || status===404')
lesson('quality-route', 'status!==200', 'status>=400')
console.log(count, 'plausible wrong answers were rejected and their reference answers passed.')
