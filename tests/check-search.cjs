'use strict'
const assert = require('node:assert/strict')
const { lessons, byUnit } = require('../course/catalog.js')
const { search } = require('../course/search.js')
const { explain } = require('../course/runner.js')
const titles = (query) => search(lessons, query, (l) => byUnit[l.unit].title).map((l) => l.title)

// Words can appear anywhere in a lesson and in any order.
assert.ok(titles('react focus').length > 0, 'two words from different fields')
assert.deepEqual(titles('focus react'), titles('react focus'))
assert.deepEqual(titles('  REACT   focus '), titles('react focus'))
assert.deepEqual(titles('zzzz'), [])
for (const l of lessons) {
  const found = titles(l.title)
  assert.equal(found[0], l.title, 'a full title opens its own lesson: ' + l.title)
}
// A title match comes before a lesson that only mentions the word.
const grid = titles('grid')
const first = grid.findIndex((t) => !/grid/i.test(t))
assert.ok(first > 0 && grid.slice(first).every((t) => !/grid/i.test(t)))

// The offline build reports React errors as numbers with a web address.
const minified = (n) =>
  'Minified React error #' + n + '; visit https://react.dev/errors/' + n + ' for the full message.'
for (const n of [31, 130, 185, 300, 301, 310, 321]) {
  assert.ok(!/https?:|Minified/.test(explain(minified(n))), 'React error ' + n)
}
assert.equal(explain(minified(999)), minified(999))
assert.equal(explain('total is not defined'), 'total is not defined')
console.log('Search order, multiple words, empty results and offline React messages passed.')
