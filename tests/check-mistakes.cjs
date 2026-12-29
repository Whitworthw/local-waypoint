'use strict'
// Plausible wrong answers must fail at least one case. Each one below used to pass.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const { lessons: course, lessonById } = require('../course/catalog.js')
const python = require('../course/python.js')
const read = (name) => fs.readFileSync(path.join(__dirname, '../lab', name + '.js'), 'utf8')

const context = vm.createContext({ structuredClone })
for (const file of ['method-notes', 'reps-core', 'reps-async', 'reps-find', 'reps-order', 'reps-values'])
  vm.runInContext(read(file), context)
for (const file of ['reps-slice', 'ui-closures', 'closure-course', 'lessons', 'guided-lessons'])
  vm.runInContext(read(file), context)
vm.runInContext(read('interview-bank') + '\nclass CodingExercise {}\n' + read('drills'), context)
const { drillBank, lessons, interviewBank } = vm.runInContext(
  '({ drillBank, lessons, interviewBank })',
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

// Each test gets its own run here. The solution must pass every one and the mistake must fail one.
const tools = { setTimeout, clearTimeout, performance, structuredClone, console: { log() {} } }
// Python lessons run through the same engine as in the app.
const checks = async (id, solution) => {
  if (lessonById[id].py)
    return lessonById[id].tests.every(([, test]) => {
      try {
        const run = python.start(solution, { print() {} })
        return run.truthy(run.eval(test))
      } catch {
        return false
      }
    })
  for (const [, test] of lessonById[id].tests) {
    try {
      const code = '"use strict";(async () => {' + solution + '\nreturn (' + test + ')})()'
      const run = vm.runInNewContext(code, { ...tools }, { timeout: 2000 })
      if (!(await run)) return false
    } catch {
      return false
    }
  }
  return true
}
const pending = []
function lesson(id, find, replace) {
  const { solution } = lessonById[id]
  assert.ok(solution.includes(find), id + ' solution changed')
  pending.push(
    (async () => {
      assert.ok(await checks(id, solution), id + ' solution')
      assert.ok(!(await checks(id, solution.replace(find, replace))), id + ' accepts: ' + replace)
      count++
    })(),
  )
}
lesson('data-reduce', 'sum + (card.minutes ?? 0)', '(sum + card.minutes) || 0')
lesson('find-track', '>= 7', '> 7')
lesson('find-track', ' && !item.reminded', '')
lesson('find-track', 'a.sent - b.sent', 'b.sent - a.sent')
lesson('find-track', '!item.answered && ', '')
lesson('find-track', '  return list\n', '  return list.sort((a, b) => a.sent - b.sent)\n')
lesson('data-find', 'cards.every(c => c.approved)', '!cards.some(c => c.blocked)')
lesson('data-find', 'cards.find(c => c.id === id)', 'cards.findLast(c => c.id === id)')
lesson('growth-events', 'ids.add(e.id)', 'if ([...ids].at(-1)?.id !== e.id) ids.add({ id: e.id })')
lesson('quality-route', 'status!==200', 'status===503 || status===404')
lesson('quality-route', 'status!==200', 'status>=400')
lesson('code-cache', 'if (!this.items.has(key)) return undefined', '')
lesson('code-window', 'Math.max(start, last.get(page) + 1)', 'last.get(page) + 1')
lesson('util-memoize', '!answers.has(input)', '!answers.get(input)')
lesson('util-retry', '|| !canRetry(error)', '')
lesson('design-chat', 'a.seq - b.seq', 'String(a.seq).localeCompare(String(b.seq))')
lesson('design-chat', 'known?.seq !== undefined && message.seq === undefined', 'false')
lesson('product-rank', 'b.exact - a.exact', 'Math.round(b.exact) - Math.round(a.exact)')
lesson('product-rank', 'Math.round(exact)', 'Math.floor(exact)')
lesson('product-size', 'Math.ceil(2 * each / visitors)', 'Math.ceil(each / visitors)')
lesson('product-interval', 'low > 0 || high < 0', 'low > 0')
lesson('product-cohort', 'if (!group.length) return []', '')
lesson('llm-parse', "typeof data.urgent !== 'boolean'", 'data.urgent === undefined')
lesson('llm-search', 'dot / size', 'dot')
lesson('llm-hybrid', '60 + i + 1', '1')
lesson('llm-cite', 'cited.length > 0 && ', '')
lesson('llm-tools', '!Object.hasOwn(tools, call.tool)', '!(call.tool in tools)')
lesson('llm-tools', 'a.tool === call.tool && ', '')
lesson('llm-loop', '!Object.hasOwn(tools, reply.tool)', 'false')
lesson('llm-loop', "content = 'Error: ' + error.message", 'break')
lesson('case-csv', "digits === '' || ", '')
lesson('case-csv', "replaceAll(',', '')", "replace(',', '')")
lesson('case-sync', 'old.name !== p.name || ', '')
lesson('motion-map', 'Math.min(1, Math.max(0, share))', 'share')
lesson('py-values', ' % (24 * 60)', '')
lesson(
  'py-values',
  '(start - before) % (24 * 60)',
  '(start - before + 1440) if start < before else start - before',
)
lesson('py-values', '% 60:02', '% 60')
lesson('py-lists', 'log[::-1][:n]', 'log[-n:][::-1]')
lesson('py-lists', 'return log[::-1][:n]', 'log.reverse()\n    return log[:n]')
lesson('py-dicts', "ticket.get('team') or 'unassigned'", "ticket.get('team', 'unassigned')")
lesson('py-dicts', "ticket.get('team') or 'unassigned'", "ticket['team'] or 'unassigned'")
lesson('py-sets', 'seen = {(x, y)}', 'seen = set()')
lesson('py-sets', 'seen.add((x, y))', "seen.add(f'{x}{y}')")
lesson('py-loops', 'start=1', 'start=0')
lesson('py-loops', '    rows.extend(range(shorter + 1, longer + 1))\n', '')
lesson('py-build', 'if cents is not None', 'if cents')
lesson('py-build', '> 500', '>= 500')
lesson('py-sort', 'key=lambda p: (-p[1], p[0])', 'key=lambda p: (p[1], p[0]), reverse=True')
lesson('py-sort', 'key=lambda p: (-p[1], p[0])', 'key=lambda p: -p[1]')
lesson('py-defaults', 'if guests is None:', 'if not guests:')
lesson(
  'py-counter',
  'dict(Counter(needed) - Counter(stock))',
  '{p: n for p, n in Counter(needed).items() if p not in stock}',
)
lesson(
  'py-counter',
  'dict(Counter(needed) - Counter(stock))',
  '{p: n - stock.count(p) for p, n in Counter(needed).items()}',
)
lesson('py-heap', 'heapq.heappop(free)', 'free.pop(0)')
lesson('py-heap', 'return max(free)', 'return sum(calls) // people')
lesson(
  'py-class',
  'max(longest(question.yes), longest(question.no))',
  'longest(question.yes) + longest(question.no)',
)
lesson('py-class', 'max(longest(question.yes), longest(question.no))', 'longest(question.yes)')
lesson('py-debug', 'float(hours)', 'int(hours)')
lesson('py-debug', 'if not line.strip():', "if line == '':")
lesson('py-cost', '            seen.add(person)\n', '')
lesson('py-interview', 'times[0] <= now', 'times[0] < now')
lesson('py-interview', 'len(times) > limit', 'len(times) >= limit')
lesson('py-interview', 'recent[user]', "recent['all']")
for (const l of course.filter((l) => l.py))
  pending.push(
    (async () => {
      assert.ok(await checks(l.id, l.solution), l.id + ' solution')
      // The starter of py-cost is right but slow. The app stops it after two seconds.
      if (l.id !== 'py-cost') assert.ok(!(await checks(l.id, l.starter)), l.id + ' accepts its starter')
    })(),
  )
Promise.all(pending).then(
  () => console.log(count, 'plausible wrong answers were rejected and their reference answers passed.'),
  (e) => {
    console.error(e.message)
    process.exitCode = 1
  },
)
