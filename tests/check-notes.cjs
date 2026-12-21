'use strict'
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const source = (name) => fs.readFileSync(path.join(__dirname + '/../lab', name), 'utf8')
const { topics, topicGroups, guidedTopics, practiceTopics, traceArray } = vm.runInNewContext(
  source('method-notes.js') +
    '\n' +
    source('method-guide.js') +
    '\n;({topics,topicGroups,guidedTopics,practiceTopics,traceArray})',
)
async function check() {
  const names = Object.keys(topics)
  assert.deepEqual([...topicGroups.flatMap((g) => g[1])].sort(), names.sort())
  for (const k of [...guidedTopics.flat(), ...practiceTopics.flat()]) assert(Object.hasOwn(topics, k), k)
  for (const key of names) {
    const { example, result, syntax, params, returns, summary } = topics[key]
    assert(summary && syntax && Array.isArray(params) && returns, key)
    const lines = example.split('\n'),
      last = lines.pop()
    const value = await vm.runInNewContext('(async()=>{' + lines.join('\n') + '\nreturn ' + last + '})()')
    assert.equal(JSON.stringify(value), JSON.stringify(result), key)
  }
  for (const xs of [[], [2, 5, 8], [-2, 1, 6, 8], [0], [5, 5, 5]]) {
    const expected = {
      map: xs.map((n) => n * 2),
      filter: xs.filter((n) => n >= 5),
      reduce: xs.reduce((a, n) => a + n, 0),
    }
    for (const [key, want] of Object.entries(expected)) {
      const { steps, result } = traceArray(key, xs)
      assert.equal(steps.length, xs.length)
      assert.equal(JSON.stringify(result), JSON.stringify(want), key)
    }
  }
  console.log(names.length + ' reference examples, topic coverage and comparison outputs passed.')
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
