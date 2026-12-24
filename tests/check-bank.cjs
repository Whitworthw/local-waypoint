'use strict'
// A second opinion on every coding problem: a slow but simple solution, written from the prompt alone,
// has to agree with the sample solutions on random input. `--rounds 500` tries harder, `--id x` checks one.
const assert = require('node:assert/strict')
const bank = require('../course/bank/index.js')
const py = require('../course/python.js')
const { same, nodes } = require('../scripts/bank.cjs')

// Small, repeatable random input. Small numbers make ties and repeats likely.
let state = 1
const int = (a, b) => a + ((state = (state * 48271) % 2147483647) % (b - a + 1))
const some = (n, make) => Array.from({ length: n }, (_, i) => make(i))
const nums = (most, a, b, least = 0) => some(int(least, most), () => int(a, b))
const pick = (list) => list[int(0, list.length - 1)]
const word = (most, letters, least = 1) => some(int(least, most), () => pick([...letters])).join('')
const mix = (list) => {
  const out = []
  for (const x of list) out.splice(int(0, out.length), 0, x)
  return out
}
const unique = (list) => [...new Set(list)]
const rising = (list) => list.sort((a, b) => a - b)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const most = (list, none = 0) => (list.length ? Math.max(...list) : none)
const least = (list, none) => (list.length ? Math.min(...list) : none)
const chars = (rows, cols, letters) => some(rows, () => some(cols, () => pick([...letters])).join(''))
const range = (a, b) => some(Math.max(0, b - a), (i) => a + i)
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
// Every stretch [from, to) with at least one item
const stretches = (list) =>
  range(0, list.length).flatMap((a) => range(a + 1, list.length + 1).map((b) => [a, b, list.slice(a, b)]))
const subsets = (list) => range(0, 2 ** list.length).map((bits) => list.filter((_, i) => (bits >> i) & 1))
const orders = (list) =>
  list.length ? list.flatMap((x, i) => orders(list.filter((_, j) => j !== i)).map((r) => [x, ...r])) : [[]]
const distinct = (lists) => [...new Map(lists.map((x) => [JSON.stringify([...x].sort()), x])).values()]
const bags = (names) => JSON.stringify([...names].sort())
// Shortest distances between all pairs, from a table of direct steps
function closest(n, links, cost = () => 1) {
  const far = some(n, (a) => some(n, (b) => (a === b ? 0 : Infinity)))
  for (const l of links) {
    far[l[0]][l[1]] = Math.min(far[l[0]][l[1]], cost(l, l[1]))
    far[l[1]][l[0]] = Math.min(far[l[1]][l[0]], cost(l, l[0]))
  }
  for (const m of range(0, n))
    for (const a of range(0, n))
      for (const b of range(0, n)) far[a][b] = Math.min(far[a][b], far[a][m] + far[m][b])
  return far
}
const tiles = (rows) => rows.flatMap((row, r) => [...row].map((tile, c) => ({ tile, r, c })))
const beside = (list) =>
  list.flatMap((a, i) =>
    list.flatMap((b, j) => (i < j && Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1 ? [[i, j]] : [])),
  )
// Trees: random ones as a list, and a list of { path, val } with paths such as 'LR'
function tree(size, value) {
  if (!size) return []
  const out = [value(0)]
  for (let open = 1, made = 1; open && made < size; open--) {
    for (let side = 0; side < 2; side++) {
      const here = made < size && (int(0, 2) > 0 || (side && open === 1 && out.at(-1) === null))
      out.push(here ? value(made++) : null)
      if (here) open++
    }
  }
  while (out.at(-1) === null) out.pop()
  return out
}
function paths(list) {
  const all = []
  const open = ['']
  list.forEach((val) => {
    const path = open.shift()
    if (val === null) return
    all.push({ path, val })
    open.push(path + 'L', path + 'R')
  })
  return all
}
const inOrder = (all) =>
  [...all].sort((a, b) => compare(a.path.replace(/R/g, 'Z') + 'M', b.path.replace(/R/g, 'Z') + 'M'))
const parentsFirst = (all) => [...all].sort((a, b) => compare(a.path, b.path))
// Put sorted values into a random shape, so that it’s a search tree
function searchTree(values) {
  const shape = tree(values.length, (i) => i)
  const place = new Map(inOrder(paths(shape)).map((x, i) => [x.val, rising(values)[i]]))
  return shape.map((x) => (x === null ? null : place.get(x)))
}
const shared = (a, b) => {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(0, i)
}
const spans = (most, top, minimum = 0) =>
  some(int(minimum, most), () => {
    const start = int(0, top - 1)
    return [start, int(start + 1, Math.min(top, start + 6))]
  })
// The pieces between two neighboring starts or ends that lie inside a block
const covered = (list) => {
  const marks = rising(unique(list.flat()))
  return marks.map((m, i) => [m, marks[i + 1]]).filter(([m]) => list.some(([a, b]) => a <= m && m < b))
}
const clash = (a, b) => a[0] < b[1] && b[0] < a[1]
const median = (list) => {
  const s = rising([...list])
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2
}
const names = ['Ada', 'Ben', 'Cleo', 'Dev', 'Eli', 'Fay', 'Gus']
// Calls for a class. The model answers each call from the full history.
const calls = (start, make, count = 14) => [[['constructor', ...start], ...some(int(1, count), make)]]
const model = (answer) => (ops) =>
  ops.map((op, i) => (i ? (answer(op, ops.slice(1, i), ops[0]) ?? null) : null))

// id: [random arguments, slow solution]
const second = {
  'first-repeat': [() => [nums(8, 1, 6)], (list) => list.find((x, i) => list.indexOf(x) < i) ?? -1],
  'two-charges': [
    () => [nums(8, -6, 6), int(-8, 8)],
    (list, total) => {
      for (let b = 0; b < list.length; b++)
        for (let a = 0; a < b; a++) if (list[a] + list[b] === total) return [a, b]
      return []
    },
  ],
  'same-boxes': [
    () => [some(int(0, 7), () => some(int(0, 3), () => pick(['a', 'b', 'ab'])))],
    (boxes) => {
      const alike = (a, b) => a.length === b.length && orders(a).some((o) => o.every((x, i) => x === b[i]))
      return boxes
        .map((box, i) => range(0, boxes.length).filter((j) => alike(box, boxes[j])))
        .filter((group, i) => group[0] === i)
    },
  ],
  'invoice-run': [
    () => [nums(10, 1, 14)],
    (list) => {
      const runs = list
        .flatMap((a) => list.map((b) => [a, b]))
        .filter(([a, b]) => a <= b && range(a, b + 1).every((x) => list.includes(x)))
      return runs.sort((x, y) => y[1] - y[0] - (x[1] - x[0]) || x[0] - y[0])[0] ?? []
    },
  ],
  'exact-stretches': [
    () => [nums(9, -3, 3), int(-4, 4)],
    (list, target) => {
      let count = 0
      for (let a = 0; a < list.length; a++)
        for (let b = a, t = 0; b < list.length; b++) if ((t += list[b]) === target) count++
      return count
    },
  ],
  'even-channels': [
    () => [word(12, 'cep', 0)],
    (text) => {
      const n = (s, x) => s.split(x).length
      return most(
        stretches(text)
          .filter(([, , s]) => n(s, 'c') === n(s, 'e') && n(s, 'e') === n(s, 'p'))
          .map(([a, b]) => b - a),
      )
    },
  ],
  'close-gaps': [() => [nums(9, 0, 3)], (list) => [...list.filter((x) => x), ...list.filter((x) => !x)]],
  'mirror-voucher': [
    () => {
      const half = word(5, 'ab', 0)
      const all = half + pick(['', 'a', 'b']) + [...half].reverse().join('')
      const at = int(0, all.length)
      return [all.slice(0, at) + pick(['a', 'b', 'c', 'ab']) + all.slice(at)]
    },
    (code) => {
      const fine = (s) => s === [...s].reverse().join('')
      return fine(code) || range(0, code.length).some((i) => fine(code.slice(0, i) + code.slice(i + 1)))
    },
  ],
  'widest-banner': [
    () => [nums(9, 0, 9)],
    (list) => {
      let best = 0
      for (let a = 0; a < list.length; a++)
        for (let b = a + 1; b < list.length; b++)
          best = Math.max(best, (b - a) * Math.min(list[a], list[b]))
      return best
    },
  ],
  'three-entries': [
    () => [nums(9, -4, 4), int(-6, 6)],
    (list, gap) => {
      const found = []
      for (let a = 0; a < list.length; a++)
        for (let b = 0; b < a; b++)
          for (let c = 0; c < b; c++)
            if (list[a] + list[b] + list[c] === gap) found.push([list[a], list[b], list[c]])
      return distinct(found)
    },
  ],
  'resin-model': [
    () => [nums(9, 0, 6)],
    (list) =>
      sum(list.map((h, i) => Math.max(0, Math.min(most(list.slice(0, i)), most(list.slice(i + 1))) - h))),
  ],
  'busiest-stretch': [
    () => [nums(9, -4, 4), int(1, 6)],
    (list, days) => {
      let best = [-Infinity, -1]
      for (let a = 0; a + days <= list.length; a++) {
        let total = 0
        for (let i = a; i < a + days; i++) total += list[i]
        if (total > best[0]) best = [total, a]
      }
      return best[1]
    },
  ],
  'fresh-playlist': [
    () => [nums(10, 1, 6)],
    (list) => {
      let best = 0
      for (let a = 0; a < list.length; a++) {
        const seen = new Set()
        for (let b = a; b < list.length && !seen.has(list[b]); b++) seen.add(list[b])
        best = Math.max(best, seen.size)
      }
      return best
    },
  ],
  'goal-days': [
    () => [nums(9, 0, 5), int(1, 16)],
    (list, goal) => {
      let best = Infinity
      for (let a = 0; a < list.length; a++)
        for (let b = a, t = 0; b < list.length; b++)
          if ((t += list[b]) >= goal) best = Math.min(best, b - a + 1)
      return best === Infinity ? 0 : best
    },
  ],
  'rolling-peaks': [
    () => [nums(9, -4, 4), int(1, 5)],
    (list, size) =>
      range(0, list.length - size + 1).map((a) => list.slice(a, a + size).reduce((x, y) => Math.max(x, y))),
  ],
  'shortest-walk': [
    () => [
      some(int(0, 9), () => pick(['tea', 'jam', 'rice'])),
      some(int(1, 4), () => pick(['tea', 'jam', 'rice'])),
    ],
    (shelves, needed) => {
      let best = []
      for (let a = 0; a < shelves.length; a++) {
        const open = [...needed]
        for (let b = a; b < shelves.length; b++) {
          const at = open.indexOf(shelves[b])
          if (at >= 0) open.splice(at, 1)
          if (open.length) continue
          if (!best.length || b - a < best[1] - best[0]) best = [a, b]
          break
        }
      }
      return best
    },
  ],
  'formula-brackets': [
    () => [word(9, pick(['()', '()[]', '(((]){}a']), 0)],
    (text) => {
      // Blank out finished pairs until nothing changes.
      let last
      do {
        last = text
        text = text.replace(/\([^()[\]{}]*\)|\[[^()[\]{}]*\]|\{[^()[\]{}]*\}/g, (pair) =>
          '_'.repeat(pair.length),
        )
      } while (text !== last)
      const close = text.search(/[)\]}]/)
      return close >= 0 ? close : Math.max(...[...'([{'].map((x) => text.lastIndexOf(x)))
    },
  ],
  'current-folder': [
    () => [some(int(0, 9), () => pick(['up', 'up', 'home', 'a', 'b', 'c3']))],
    (clicks) => {
      let path = ''
      for (const c of clicks)
        path =
          c === 'home'
            ? ''
            : c === 'up'
              ? path.slice(0, Math.max(0, path.lastIndexOf('/')))
              : path + '/' + c
      return path || '/'
    },
  ],
  'days-until-more': [
    () => [nums(9, 0, 5)],
    (list) =>
      list.map((x, i) => {
        for (let j = i + 1; j < list.length; j++) if (list[j] > x) return j - i
        return 0
      }),
  ],
  'quote-total': [
    () => [
      word(2, ' ', 0) +
        some(
          int(1, 6),
          (i) => (i ? pick([' + ', '-', ' - ', '*', ' * ', '/', ' / ']) : '') + int(i ? 1 : 0, 30),
        ).join('') +
        word(1, ' ', 0),
    ],
    (text) => {
      let t = text.replace(/ /g, '')
      const once = (sign, work) => {
        while (sign.test(t)) t = t.replace(sign, (_, a, s, b) => work(BigInt(a), s, BigInt(b)))
      }
      once(/(\d+)([*/])(\d+)/, (a, s, b) => (s === '*' ? a * b : a / b))
      once(/^(-?\d+)([+-])(\d+)/, (a, s, b) => (s === '+' ? a + b : a - b))
      return Number(t)
    },
  ],
  'largest-sign': [
    () => [nums(9, 0, 6)],
    (list) => {
      let best = 0
      for (let a = 0; a < list.length; a++)
        for (let b = a, low = Infinity; b < list.length; b++)
          best = Math.max(best, (low = Math.min(low, list[b])) * (b - a + 1))
      return best
    },
  ],
  'price-tier': [
    () => [rising(unique(nums(6, 1, 12, 1))), nums(6, 1, 14)],
    (starts, list) => list.map((q) => starts.filter((s) => s <= q).length - 1),
  ],
  'log-spans': [
    () => [rising(nums(9, 0, 8)), some(int(0, 5), () => rising([int(0, 9), int(0, 9)]))],
    (times, list) => list.map(([a, b]) => times.filter((t) => a <= t && t <= b).length),
  ],
  'ring-log': [
    () => {
      const list = rising(unique(nums(8, 1, 14)))
      const cut = int(0, list.length)
      return [[...list.slice(cut), ...list.slice(0, cut)], nums(6, 1, 15)]
    },
    (ring, wanted) => wanted.map((x) => ring.indexOf(x)),
  ],
  'daily-limit': [
    () => [nums(7, 1, 9, 1), int(1, 6)],
    (list, days) =>
      Math.min(
        ...subsets(range(1, list.length))
          .filter((cuts) => cuts.length < days)
          .map((cuts) => most([0, ...cuts].map((a, i) => sum(list.slice(a, cuts[i]))))),
      ),
  ],
  'budget-table': [
    () => {
      const cols = int(1, 5)
      const table = []
      for (const r of range(0, int(1, 5)))
        table.push(
          some(cols, () => 0).reduce(
            (row, _, c) => [...row, Math.max(row[c - 1] ?? 1, table[r - 1]?.[c] ?? 1) + int(0, 2)],
            [],
          ),
        )
      return [table, nums(5, 1, 12)]
    },
    (table, budgets) =>
      budgets.map((most) => {
        let count = 0
        for (const row of table) for (const price of row) if (price <= most) count++
        return count
      }),
  ],
  'middle-response': [
    () => {
      const a = rising(nums(6, 1, 9))
      const b = rising(nums(6, 1, 9, 1))
      return [a, b, some(int(0, 5), () => [int(0, a.length), int(1, b.length)])]
    },
    (a, b, picks) => picks.map(([x, y]) => median([...a.slice(0, x), ...b.slice(0, y)])),
  ],
  'newest-reply-first': [() => [nums(8, 1, 5)], (list) => [...list].reverse()],
  'one-visitor-log': [() => [rising(nums(6, 0, 9)), rising(nums(6, 0, 9))], (a, b) => rising([...a, ...b])],
  'cancel-from-the-back': [
    () => [nums(6, 1, 4), int(1, 8)],
    (list, place) => list.filter((_, i) => i !== list.length - place),
  ],
  'buddy-order': [
    () => [nums(9, 1, 9)],
    (list) => list.map((_, i) => (i % 2 ? list.at(-(i + 1) / 2) : list[i / 2])),
  ],
  'warehouse-walk': [
    () => [nums(12, 1, 9), int(1, 5)],
    (list, size) =>
      range(0, Math.ceil(list.length / size)).flatMap((a) =>
        a % 2 ? list.slice(a * size, (a + 1) * size).reverse() : list.slice(a * size, (a + 1) * size),
      ),
  ],
  'approval-levels': [
    () => [tree(int(0, 9), () => int(1, 9))],
    (list) => most(paths(list).map((x) => x.path.length + 1)),
  ],
  'settings-drift': [
    () => [tree(int(0, 7), () => int(1, 2)), tree(int(0, 7), () => int(1, 2))],
    (a, b) => {
      const [x, y] = [a, b].map((t) => new Map(paths(t).map((n) => [n.path, n.val])))
      return unique([...x.keys(), ...y.keys()]).filter((k) => x.get(k) !== y.get(k)).length
    },
  ],
  'lopsided-belts': [
    () => [tree(int(0, 12), () => int(1, 9))],
    (list) => {
      const all = paths(list).map((x) => x.path)
      const height = (top) =>
        most(all.filter((p) => p.startsWith(top)).map((p) => p.length - top.length + 1))
      return all.filter((p) => Math.abs(height(p + 'L') - height(p + 'R')) > 1).length
    },
  ],
  'best-budget-level': [
    () => [tree(int(0, 9), () => int(-4, 4))],
    (list) => {
      const levels = Object.values(Object.groupBy(paths(list), (x) => x.path.length)).map((l) =>
        sum(l.map((x) => x.val)),
      )
      return levels.length ? levels.indexOf(Math.max(...levels)) + 1 : 0
    },
  ],
  'price-tree-check': [
    () => {
      const list = searchTree(unique(nums(8, -9, 9)))
      const at = int(0, list.length)
      return [int(0, 2) && list[at] != null ? list.with(at, int(-9, 9)) : list]
    },
    (list) => {
      const all = paths(list)
      return all.every((a) =>
        all.every(
          (b) =>
            (!b.path.startsWith(a.path + 'L') || b.val < a.val) &&
            (!b.path.startsWith(a.path + 'R') || b.val > a.val),
        ),
      )
    },
  ],
  'kth-best-score': [
    () => [searchTree(unique(nums(8, 0, 20))), int(1, 9)],
    (list, k) => rising(list.filter((x) => x !== null)).at(-k) ?? -1,
  ],
  'closest-shared-lead': [
    () => [
      tree(int(0, 9), (i) => i * 7 + 1),
      pick([1, 8, 15, 22, 29, 36, 5]),
      pick([1, 8, 15, 22, 29, 36, 43, 50]),
    ],
    (list, first, second) => {
      const all = paths(list)
      const [a, b] = [first, second].map((v) => all.find((x) => x.val === v))
      return a && b ? all.find((x) => x.path === shared(a.path, b.path)).val : -1
    },
  ],
  'restore-the-help-bot': [
    () => {
      const all = paths(tree(int(0, 9), (i) => ((i * 7) % 23) - 4))
      return [parentsFirst(all).map((x) => x.val), inOrder(all).map((x) => x.val)]
    },
    (first, middle) => {
      // The path to a number: go down from the first number and compare places.
      const at = new Map()
      for (const v of first) {
        let path = ''
        while (at.has(path)) path += middle.indexOf(v) < middle.indexOf(at.get(path)) ? 'L' : 'R'
        at.set(path, v)
      }
      const out = []
      const open = first.length ? [''] : []
      for (const path of open) {
        out.push(at.get(path) ?? null)
        if (at.has(path)) open.push(path + 'L', path + 'R')
      }
      while (out.length && out.at(-1) === null) out.pop()
      return out
    },
  ],
  'best-cable-line': [
    () => [tree(int(1, 9), () => int(-6, 6))],
    (list) => {
      const all = paths(list)
      return Math.max(
        ...all.flatMap((a) =>
          all.map((b) => {
            const top = shared(a.path, b.path)
            return sum(
              all
                .filter(
                  (x) => x.path.startsWith(top) && (a.path.startsWith(x.path) || b.path.startsWith(x.path)),
                )
                .map((x) => x.val),
            )
          }),
        ),
      )
    },
  ],
  'largest-spill': [
    () => [chars(int(0, 5), int(1, 5), '##.')],
    (floor) => {
      const wet = tiles(floor).filter((t) => t.tile === '#')
      return most(closest(wet.length, beside(wet)).map((row) => row.filter((d) => d < Infinity).length))
    },
  ],
  'robot-to-the-dock': [
    () => {
      const rows = int(1, 5)
      const cols = int(rows === 1 ? 2 : 1, 5)
      const all = mix(['R', 'D', ...some(rows * cols - 2, () => pick(['.', '.', '#']))])
      return [range(0, rows).map((r) => all.slice(r * cols, (r + 1) * cols).join(''))]
    },
    (floor) => {
      const free = tiles(floor).filter((t) => t.tile !== '#')
      const far = closest(free.length, beside(free))[free.findIndex((t) => t.tile === 'R')][
        free.findIndex((t) => t.tile === 'D')
      ]
      return far < Infinity ? far : -1
    },
  ],
  'nearest-help-desk': [
    () => {
      const n = int(1, 7)
      return [n, links(n, 8), mix(range(0, n)).slice(0, int(0, Math.min(n, 3)))]
    },
    (n, shuttles, desks) =>
      closest(n, shuttles).map((row) =>
        least(
          desks.map((d) => row[d]).filter((d) => d < Infinity),
          -1,
        ),
      ),
  ],
  'launch-order': [
    () => {
      const n = int(1, 6)
      const place = mix(range(0, n))
      const pairs = some(int(0, 8), () => [int(0, n - 1), int(0, n - 1)])
      return [n, int(0, 3) ? pairs.filter(([a, b]) => place[b] < place[a]) : pairs]
    },
    (n, needs) =>
      orders(range(0, n)).find((o) => needs.every(([a, b]) => o.indexOf(b) < o.indexOf(a))) ?? [],
  ],
  'two-calm-shifts': [
    () => {
      const n = int(0, 7)
      return [n, n > 1 ? links(n, 9) : []]
    },
    (n, pairs) => range(0, 2 ** n).some((plan) => pairs.every(([a, b]) => ((plan >> a) ^ (plan >> b)) & 1)),
  ],
  'last-missing-cable': [
    () => {
      const n = int(1, 6)
      return [n, links(n, 12)]
    },
    (n, cables) =>
      range(0, cables.length + 1).find((k) =>
        closest(n, cables.slice(0, k))[0].every((d) => d < Infinity),
      ) ?? -1,
  ],
  'fastest-delivery': [
    () => {
      const n = int(1, 6)
      return [
        some(n, () => int(0, 9)),
        links(n, 10).map((l) => [...l, int(1, 12)]),
        int(0, n - 1),
        int(0, n - 1),
      ]
    },
    (waits, roads, start, goal) => {
      // Pay each wait on arrival, and give the last one back.
      if (start === goal) return 0
      const far = some(waits.length, (a) => some(waits.length, () => Infinity))
      for (const [a, b, m] of roads) {
        far[a][b] = Math.min(far[a][b], m + waits[b])
        far[b][a] = Math.min(far[b][a], m + waits[a])
      }
      for (const m of range(0, waits.length))
        for (const a of range(0, waits.length))
          for (const b of range(0, waits.length)) far[a][b] = Math.min(far[a][b], far[a][m] + far[m][b])
      return far[start][goal] < Infinity ? far[start][goal] - waits[goal] : -1
    },
  ],
  'largest-invoices': [
    () => [nums(8, -12, 12), int(1, 9)],
    (list, k) => {
      const rest = [...list]
      const out = []
      while (rest.length && out.length < k)
        out.push(...rest.splice(rest.indexOf(rest.reduce((a, b) => Math.max(a, b))), 1))
      return out
    },
  ],
  'nearest-repair-crews': [
    () => [some(int(0, 8), () => [int(-4, 4), int(-4, 4)]), [int(-4, 4), int(-4, 4)], int(1, 9)],
    (crews, [x, y], k) => {
      const far = crews.map((c) => Math.hypot(c[0] - x, c[1] - y))
      return crews
        .map((_, i) => i)
        .sort((a, b) => (Math.abs(far[a] - far[b]) > 1e-9 ? far[a] - far[b] : a - b))
        .slice(0, k)
    },
  ],
  'shortest-ticket-next': [
    () => [some(int(0, 8), () => [int(0, 12), int(1, 6)])],
    (tickets) => {
      const open = new Set(tickets.keys())
      const order = []
      for (let clock = 0; open.size;) {
        let best = -1
        for (const i of open)
          if (tickets[i][0] <= clock && (best < 0 || tickets[i][1] < tickets[best][1])) best = i
        if (best < 0) {
          clock++
          continue
        }
        open.delete(best)
        order.push(best)
        clock += tickets[best][1]
      }
      return order
    },
  ],
  'typical-response-time': [
    () => [nums(9, 0, 9)],
    (list) => list.map((_, i) => median(list.slice(0, i + 1))),
  ],
  'one-activity-feed': [
    () => [some(int(0, 5), () => rising(nums(4, 0, 9)))],
    (feeds) => {
      const fronts = feeds.map(() => 0)
      const out = []
      for (;;) {
        let best = -1
        feeds.forEach((f, i) => {
          if (fronts[i] < f.length && (best < 0 || f[fronts[i]] < feeds[best][fronts[best]])) best = i
        })
        if (best < 0) return out
        out.push(feeds[best][fronts[best]++])
      }
    },
  ],
  'outage-minutes': [() => [spans(6, 20)], (list) => sum(covered(list).map(([a, b]) => b - a))],
  'add-a-booking': [
    () => {
      const cuts = rising(unique(nums(10, 0, 24)))
      const start = int(0, 23)
      return [
        range(0, cuts.length >> 1).map((i) => [cuts[2 * i], cuts[2 * i + 1]]),
        [start, int(start + 1, 24)],
      ]
    },
    (booked, added) => {
      const pieces = covered([...booked, added])
      const ends = pieces.map((x) => x[1]).filter((m) => !pieces.some((x) => x[0] === m))
      return pieces.filter(([m]) => !pieces.some((x) => x[1] === m)).map(([m], i) => [m, ends[i]])
    },
  ],
  'loading-docks': [
    () => [spans(8, 14)],
    (trucks) => {
      let best = 0
      for (const [m] of trucks) {
        let here = 0
        for (const [a, b] of trucks) if (a <= m && m < b) here++
        best = Math.max(best, here)
      }
      return best
    },
  ],
  'demo-day-clashes': [
    () => [spans(8, 14)],
    (demos) =>
      demos.length -
      most(
        subsets(demos)
          .filter((s) => s.every((a, i) => s.every((b, j) => i === j || !clash(a, b))))
          .map((s) => s.length),
      ),
  ],
  'mast-relay': [
    () => [nums(9, 0, 4, 1)],
    (reach) => {
      const hops = [0]
      for (let i = 1; i < reach.length; i++) {
        hops[i] = Infinity
        for (let j = 0; j < i; j++) if (j + reach[j] >= i) hops[i] = Math.min(hops[i], hops[j] + 1)
      }
      return hops.at(-1) < Infinity ? hops.at(-1) : -1
    },
  ],
  'shuttle-loop': [
    () => {
      const n = int(1, 6)
      const use = some(n, () => int(0, 5))
      return [int(0, 1) ? mix(use) : some(n, () => int(0, 6)), use]
    },
    (charge, use) => {
      const n = use.length
      for (let start = 0; start < n; start++) {
        let battery = 0
        let i = 0
        while (i < n && battery >= 0) battery += charge[(start + i) % n] - use[(start + i++) % n]
        if (battery >= 0) return start
      }
      return -1
    },
  ],
  'night-delivery': [
    () => {
      const distance = int(2, 30)
      return [distance, int(1, 12), rising(nums(7, 1, distance - 1)).map((at) => [at, int(1, 10)])]
    },
    (distance, charged, chargers) => {
      const works = (used) =>
        used.every(([at], i) => charged + sum(used.slice(0, i).map((c) => c[1])) >= at) &&
        charged + sum(used.map((c) => c[1])) >= distance
      return least(
        subsets(chargers)
          .filter(works)
          .map((s) => s.length),
        -1,
      )
    },
  ],
  'speaking-order': [
    () => {
      const list = names.slice(0, int(1, 5))
      return [list, pick(['', ...list])]
    },
    (list, late) => orders(list).filter((o) => o[0] !== late),
  ],
  'exact-packs': [
    () => [mix(unique(nums(5, 1, 9, 1))), int(1, 14)],
    (sizes, total) => {
      let open = sizes.map((s) => [s])
      const found = []
      while (open.length) {
        found.push(...open.filter((o) => sum(o) === total))
        open = distinct(open.filter((o) => sum(o) < total).flatMap((o) => sizes.map((s) => [...o, s])))
      }
      return distinct(found)
    },
  ],
  'welcome-bags': [
    () => [some(int(0, 7), () => pick(['mug', 'pen', 'cap']))],
    (items) => distinct(subsets(items)),
  ],
  'read-the-code-aloud': [
    () => [word(8, pick(['0123', '019', '25']), 1), int(1, 5), pick([9, 10, 25, 50, 99, 255, 999])],
    (digits, parts, highest) =>
      subsets(range(1, digits.length))
        .filter((cuts) => cuts.length === parts - 1)
        .map((cuts) => [0, ...cuts].map((a, i) => digits.slice(a, cuts[i])))
        .filter((code) => code.every((x) => String(Number(x)) === x && Number(x) <= highest))
        .map((code) => code.join('-')),
  ],
  'word-on-the-wall': [
    () => [chars(int(1, 4), int(1, 4), pick(['AB', 'ABC'])), word(7, 'ABC')],
    (rows, text) => {
      const all = tiles(rows)
      let open = all.filter((t) => t.tile === text[0]).map((t) => [t])
      for (const letter of [...text].slice(1))
        open = open.flatMap((way) =>
          all
            .filter((t) => t.tile === letter && !way.includes(t) && beside([t, way.at(-1)]).length)
            .map((t) => [...way, t]),
        )
      return open.length > 0
    },
  ],
  'sensor-plan': [
    () => {
      const n = int(1, 6)
      return [chars(n, n, '......#')]
    },
    (floor) =>
      orders(range(0, floor.length)).filter((o) =>
        o.every(
          (c, r) =>
            floor[r][c] === '.' && o.every((d, s) => r === s || Math.abs(c - d) !== Math.abs(r - s)),
        ),
      ).length,
  ],
  'promo-calendar': [
    () => [nums(9, 0, 9), int(0, 4)],
    (gains, rest) =>
      most(
        subsets(range(0, gains.length))
          .filter((s) => s.every((d, i) => !i || d - s[i - 1] > rest))
          .map((s) => sum(s.map((d) => gains[d]))),
      ),
  ],
  'credit-packs': [
    () => [unique(nums(4, 1, 9, 1)), int(0, 30)],
    (packs, credits) => {
      let reached = new Set([0])
      for (let n = 0; n <= credits; n++) {
        if (reached.has(credits)) return n
        reached = new Set([...reached].flatMap((x) => packs.map((p) => x + p)).filter((x) => x <= credits))
      }
      return -1
    },
  ],
  'cheapest-aisle-route': [
    () => {
      const cols = int(1, 4)
      return [some(int(1, 4), () => some(cols, () => (int(0, 6) ? int(0, 9) : -1)))]
    },
    (energy) => {
      const from = (r, c) => {
        if (!(energy[r]?.[c] >= 0)) return Infinity
        if (r === energy.length - 1 && c === energy[0].length - 1) return energy[r][c]
        return energy[r][c] + Math.min(from(r + 1, c), from(r, c + 1))
      }
      return from(0, 0) < Infinity ? from(0, 0) : -1
    },
  ],
  'battery-trader': [
    () => [nums(9, 0, 9)],
    (prices) => {
      const go = (i, full) =>
        i >= prices.length
          ? 0
          : Math.max(go(i + 1, full), full ? prices[i] + go(i + 2, false) : go(i + 1, true) - prices[i])
      return go(0, false)
    },
  ],
  'split-the-hashtag': [
    () => [word(9, 'ab'), unique(some(int(0, 5), () => word(4, 'ab')))],
    (tag, words) => {
      const go = (rest) =>
        rest
          ? Math.min(
              Infinity,
              ...words.filter((w) => rest.startsWith(w)).map((w) => 1 + go(rest.slice(w.length))),
            )
          : 0
      return go(tag) < Infinity ? go(tag) : -1
    },
  ],
  'climbing-scores': [
    () => [nums(10, -5, 5)],
    (list) => {
      const ends = []
      for (let i = 0; i < list.length; i++) {
        ends[i] = 1
        for (let j = 0; j < i; j++) if (list[j] < list[i] && ends[j] >= ends[i]) ends[i] = ends[j] + 1
      }
      return ends.reduce((a, b) => Math.max(a, b), 0)
    },
  ],
  'fair-task-split': [
    () => [nums(9, 1, 20)],
    (hours) => Math.min(...subsets(hours).map((s) => Math.abs(sum(hours) - 2 * sum(s)))),
  ],
  'cheapest-correction': [
    () => [word(5, 'abc', 0), word(5, 'abc', 0), int(1, 9), int(1, 9), int(1, 9)],
    (a, b, add, remove, replace) => {
      const go = (x, y) => {
        if (!x || !y) return x.length * remove + y.length * add
        return Math.min(
          go(x.slice(1), y.slice(1)) + (x[0] === y[0] ? 0 : replace),
          go(x.slice(1), y) + remove,
          go(x, y.slice(1)) + add,
        )
      }
      return go(a, b)
    },
  ],
  'missing-laptop': [
    () => {
      const list = unique(nums(6, 1, pick([9, 1000000000]), 1))
      return [mix([...list, ...list.slice(1)])]
    },
    (list) => list.find((x) => list.indexOf(x) === list.lastIndexOf(x)),
  ],
  'add-long-numbers': [
    () => some(2, () => String(BigInt(word(int(1, 30), pick(['0189', '9']))))),
    (a, b) => String(BigInt(a) + BigInt(b)),
  ],
  'turn-the-photo': [
    () => {
      const n = int(1, 5)
      return [some(n, () => some(n, () => int(0, 99))), int(0, 1) ? int(0, 9) : int(999999990, 1000000000)]
    },
    (photo, turns) => {
      for (let t = 0; t < turns % 4; t++)
        photo = photo.map((_, r) => photo.map((_, c) => photo[photo.length - 1 - c][r]))
      return photo
    },
  ],
  'shelf-walk': [
    () => {
      const cols = int(1, 5)
      return [some(int(1, 5), () => some(cols, () => int(1, 30)))]
    },
    (boxes) => {
      // Take the top row off and turn the rest, again and again.
      const out = []
      while (boxes.length) {
        const [top, ...rest] = boxes
        out.push(...top)
        boxes = (rest[0] ?? []).map((_, c) => rest.map((row) => row[row.length - 1 - c]))
      }
      return out
    },
  ],
  'ticket-code': [
    () =>
      int(0, 1)
        ? [int(1, 20), int(0, 30), int(1, 50)]
        : [int(1, 1000000000), int(0, 3000), int(1, 10000000)],
    (base, steps, size) => {
      // The remainders repeat sooner or later. Walk until they do, then skip whole circles.
      const seen = [1 % size]
      const at = new Map([[1 % size, 0]])
      for (;;) {
        if (seen.length > steps) return seen[steps]
        const next = (seen.at(-1) * (base % size)) % size
        if (at.has(next))
          return seen[at.get(next) + ((steps - at.get(next)) % (seen.length - at.get(next)))]
        at.set(next, seen.length)
        seen.push(next)
      }
    },
  ],
  'amount-in-words': [
    () => [int(0, 10 ** int(1, 9)) * pick([1, 1, 10]) + int(0, 99)],
    (cents) => {
      const low =
        'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
          ' ',
        )
      const high = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
      const upTo99 = [...low, ...high.flatMap((t) => [t, ...low.slice(1, 10).map((x) => t + '-' + x)])]
      const three = (text) => [
        Number(text[0]) ? low[text[0]] + ' hundred' : '',
        Number(text.slice(1)) ? upTo99[Number(text.slice(1))] : '',
      ]
      const digits = String(cents).padStart(11, '0')
      const [m, k, u] = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)]
      const say = [three(m), Number(m) ? 'million' : '', three(k), Number(k) ? 'thousand' : '', three(u)]
        .flat()
        .filter(Boolean)
        .join(' ')
      const rest = upTo99[cents % 100] + (cents % 100 === 1 ? ' cent' : ' cents')
      const dollars = say + (say === 'one' ? ' dollar' : ' dollars')
      return !cents ? 'zero dollars' : !say ? rest : cents % 100 ? dollars + ' and ' + rest : dollars
    },
  ],
  'live-viewers': [
    () => {
      let now = 0
      return calls([int(1, 9)], () => [pick(['add', 'count']), (now += int(0, 4))])
    },
    model(([name, now], before, [, span]) =>
      name === 'count' ? before.filter(([m, t]) => m === 'add' && now - t < span).length : null,
    ),
  ],
  'profile-cache': [
    () => calls([int(1, 3)], () => (int(0, 1) ? ['get', int(1, 5)] : ['put', int(1, 5), pick(names)])),
    (ops) => {
      let list = [] // the latest use comes last
      return ops.map(([name, id, value], i) => {
        if (!i) return null
        const old = list.find((x) => x[0] === id)
        if (name === 'get' && !old) return ''
        list = [...list.filter((x) => x !== old), [id, value ?? old[1]]]
        if (name === 'get') return old[1]
        return list.length > ops[0][1] ? list.shift()[0] : -1
      })
    },
  ],
  'settings-history': [
    () => {
      let now = 0
      return calls([], () =>
        int(0, 1)
          ? ['get', pick(['a', 'b']), int(0, 20)]
          : ['set', pick(['a', 'b']), pick(names), (now += int(0, 3))],
      )
    },
    model(([call, name, time], before) =>
      call === 'get'
        ? (before.findLast((x) => x[0] === 'set' && x[1] === name && x[3] <= time)?.[2] ?? '')
        : null,
    ),
  ],
  'standby-list': [
    () =>
      calls([], () =>
        pick([
          ['add', pick(names)],
          ['add', pick(names)],
          ['remove', pick(names)],
          ['pick', int(0, 30)],
        ]),
      ),
    (ops) => {
      let list = []
      return ops.map(([call, x], i) => {
        if (!i) return null
        if (call === 'pick') return list[x % list.length] ?? ''
        const there = list.includes(x)
        if (call === 'add' && !there) list = [...list, x]
        if (call === 'remove' && there) list = list.map((n) => (n === x ? list.at(-1) : n)).slice(0, -1)
        return call === 'add' ? !there : there
      })
    },
  ],
  'knitting-row': [
    () => {
      const row = (deep) =>
        some(int(0, 3), () =>
          deep && int(0, 1) ? int(1, 3) + '(' + row(deep - 1) + ')' : pick(['k', 'p']),
        ).join('')
      return [int(0, 9) ? row(3) : int(9, 120) + '(' + row(1) + ')']
    },
    (row) => {
      // Write out the innermost parts until none is left.
      while (row.includes('('))
        row = row.replace(/(\d+)\(([a-z]*)\)/g, (_, n, part) => Array(Number(n)).fill(part).join(''))
      return row
    },
  ],
  'call-goes-round': [
    () => {
      const n = int(1, 8)
      return [some(n, () => int(int(0, 3) ? 0 : -1, n - 1)), int(0, n - 1)]
    },
    (next, start) => {
      const way = []
      for (let desk = start; desk >= 0; desk = next[desk]) {
        if (way.includes(desk)) return way.length - way.indexOf(desk)
        way.push(desk)
      }
      return 0
    },
  ],
  'noisiest-alerts': [
    () => [some(int(0, 10), () => pick(['a', 'ab', 'b', 'ba', 'c'])), int(1, 6)],
    (alerts, k) => {
      const count = (name) => alerts.filter((x) => x === name).length
      const rest = new Set(alerts)
      const out = []
      while (rest.size && out.length < k) {
        const top = Math.max(...[...rest].map(count))
        out.push([...rest].filter((x) => count(x) === top).reduce((a, b) => (a < b ? a : b)))
        rest.delete(out.at(-1))
      }
      return out
    },
  ],
  'steepest-section': [
    () => [nums(9, -9, 9, 1)],
    (list) => {
      let best = -Infinity
      for (let a = 0; a < list.length; a++)
        for (let b = a, t = 0; b < list.length; b++) best = Math.max(best, (t += list[b]))
      return best
    },
  ],
  'drafts-inside-drafts': [
    () =>
      calls(
        [],
        () => {
          const item = pick(['tea', 'pie'])
          return pick([
            ['set', item, int(0, 9)],
            ['set', item, int(0, 9)],
            ['remove', item],
            ['get', item],
            ['get', item],
            ['open'],
            ['open'],
            ['keep'],
            ['discard'],
          ])
        },
        24,
      ),
    (ops) => {
      // Copy the whole list for each draft.
      const saved = []
      let list = {}
      return ops.map(([call, item, price], i) => {
        if (!i) return null
        if (call === 'get') return list[item] ?? -1
        if (call === 'open') return void saved.push({ ...list }) ?? null
        if (call === 'set') return void (list[item] = price) ?? null
        if (call === 'remove') return item in list && delete list[item]
        if (!saved.length) return false
        const before = saved.pop()
        if (call === 'discard') list = before
        return true
      })
    },
  ],
  'help-center-search': [
    () => calls([], () => (int(0, 2) ? ['record', word(3, 'ab')] : ['suggest', word(3, 'ab', 0)]), 24),
    model(([call, start], before) => {
      if (call !== 'suggest') return null
      const terms = before.filter((x) => x[0] === 'record' && x[1].startsWith(start)).map((x) => x[1])
      const count = (t) => terms.filter((x) => x === t).length
      return unique(terms)
        .sort((a, b) => count(b) - count(a) || compare(a, b))
        .slice(0, 3)
    }),
  ],
}
function links(n, count) {
  if (n < 2) return []
  return some(int(0, count), () => {
    const a = int(0, n - 1)
    return [a, (a + int(1, n - 1)) % n]
  })
}

// Round i always gives the same input.
function inputs(id, i) {
  state = i * 7919 + 1
  int(0, 1)
  int(0, 1)
  return second[id][0]()
}
const copy = (x) => JSON.parse(JSON.stringify(x))
// The two sample solutions as functions of the arguments
function samples(p) {
  const kinds = JSON.stringify(p.params?.map((x) => x[1]) ?? [])
  const body = p.cls
    ? `return (ops)=>{let o;return ops.map(([m,...a],i)=>{if(!i){o=new ${p.cls}(...a);return null}return o[m](...a)??null})}`
    : `const kinds=${kinds};return (...a)=>from(${p.fn}(...a.map((v,i)=>into(v,kinds[i]))),${JSON.stringify(p.out)})`
  const js = new Function(nodes + p.js + '\n' + body)()
  const run = py.start(p.py, { print() {} })
  const python = (...args) => {
    if (!p.cls)
      return run.call(
        bank.snake(p.fn),
        args,
        p.params.map((x) => x[1]),
        p.out,
      )
    let o
    return args[0].map(([m, ...a], i) => {
      if (i) return run.method(o, bank.snake(m), a)
      o = run.make(p.cls, a)
      return null
    })
  }
  return { js, python }
}
function check(p, rounds) {
  const slow = second[p.id][1]
  const { js, python } = samples(p)
  // A test case of a class is the list of calls itself.
  const cases = p.cases.map(([args, want]) => [p.cls ? [args] : args, want])
  const agree = (args, got, want, who) =>
    assert.ok(
      same(p, copy(got), copy(want), p.cls ? args[0] : args),
      `${p.id} ${JSON.stringify(args)}: ${who} gives ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`,
    )
  for (const [args, want] of cases)
    if (JSON.stringify(args).length < 200) agree(args, slow(...copy(args)), want, 'the slow solution')
  for (let i = 0; i < rounds; i++) {
    const args = inputs(p.id, i)
    const want = slow(...copy(args))
    agree(args, js(...copy(args)), want, 'JavaScript')
    if (i % 4 === 0) agree(args, python(...copy(args)), want, 'Python')
  }
}

if (require.main === module) {
  const option = (name) => process.argv[process.argv.indexOf(name) + 1]
  const only = process.argv.includes('--id') && option('--id')
  const rounds = process.argv.includes('--rounds') ? Number(option('--rounds')) : 200
  const list = bank.problems.filter((p) => !only || p.id === only)
  const failed = []
  for (const p of list) {
    try {
      assert.ok(second[p.id], p.id + ' has no second solution')
      check(p, rounds)
    } catch (e) {
      failed.push(e.message.split('\n')[0])
    }
  }
  for (const m of failed) console.error(m)
  assert.equal(failed.length, 0, failed.length + ' problems disagree')
  console.log(`${list.length} problems agree with a second solution on ${rounds} random inputs each`)
}
module.exports = { second, samples, inputs }
