// The parts of Python’s standard library that interview code uses.
import * as C from './python-core.js'
import { B, big, enumerate, filter, functions, int, isFloat, lastKw, map, max2, options, reversed, sortList, sum, truncate, zip } from './python-lib.js'
import { methods } from './python-text.js'

const {
  T,
  DONE,
  Dict,
  Exc,
  Float,
  Iter,
  KW,
  Module,
  Obj,
  Tuple,
  add,
  attr,
  bind,
  callKw,
  callable,
  contains,
  defineType,
  delitem,
  dictOf,
  err,
  find,
  flt,
  getitem,
  idx,
  it,
  iter,
  key,
  len,
  less,
  nameOf,
  nested,
  next,
  operate,
  part,
  repr,
  same,
  sameItems,
  setitem,
  str,
  toFloat,
  truthy,
  typeError,
  typeOf,
  unsupported,
  updateDict,
} = C
const valueError = (m) => err('ValueError', m)
const starts = (v) => it(v)[Symbol.iterator]()
const norm = (x) => (x <= 9007199254740991n && x >= -9007199254740991n ? Number(x) : x)
const ok = (value) => ({ done: false, value })
const modules = {}
export const allFunctions = []
const module = (name, table, values = {}, more = '') => {
  const all = functions({ ...values }, table, name)
  allFunctions.push(...Object.values(all).filter((f) => f?.bi))
  const m = new Module(name, all)
  Object.defineProperty(m, 'known$', { value: more.split(' ') })
  modules[name] = m
  return m
}
const hide = (o, k, value) => Object.defineProperty(o, k, { value, writable: true, configurable: true, enumerable: false })
const wrapper = (f, from) => {
  f.wrap$ = true
  f.wrapped = from
  f.meta = from?.meta
  f.cname = from?.cname
  return f
}
// ---------- collections ----------
// A ring of values, so that both ends are fast.
export class Deque {
  constructor() {
    this.a = new Array(16)
    this.i = 0
    this.n = 0
    this.max = null
    this.turn = 0
  }
  size$() {
    return this.n
  }
  grow() {
    const size = this.a.length
    const a = new Array(size * 2)
    for (let i = 0; i < this.n; i++) a[i] = this.a[(this.i + i) & (size - 1)]
    this.a = a
    this.i = 0
  }
  push(v) {
    this.turn++
    if (this.max !== null && this.n >= this.max) {
      if (!this.max) return
      this.shift()
    }
    if (this.n === this.a.length) this.grow()
    this.a[(this.i + this.n) & (this.a.length - 1)] = v
    this.n++
  }
  unshift(v) {
    this.turn++
    if (this.max !== null && this.n >= this.max) {
      if (!this.max) return
      this.pop()
    }
    if (this.n === this.a.length) this.grow()
    this.i = (this.i - 1) & (this.a.length - 1)
    this.a[this.i] = v
    this.n++
  }
  shift() {
    if (!this.n) throw err('IndexError', 'pop from an empty deque')
    this.turn++
    const v = this.a[this.i]
    this.a[this.i] = undefined
    this.i = (this.i + 1) & (this.a.length - 1)
    this.n--
    return v
  }
  pop() {
    if (!this.n) throw err('IndexError', 'pop from an empty deque')
    this.turn++
    this.n--
    const at = (this.i + this.n) & (this.a.length - 1)
    const v = this.a[at]
    this.a[at] = undefined
    return v
  }
  list() {
    const out = new Array(this.n)
    for (let i = 0; i < this.n; i++) out[i] = this.a[(this.i + i) & (this.a.length - 1)]
    return out
  }
  fill(items) {
    this.a = new Array(16)
    this.i = this.n = 0
    for (const v of items) this.push(v)
  }
  where(i, message = 'deque index out of range') {
    i = idx(i, (t) => `sequence index must be integer, not '${t}'`)
    if (i < 0) i += this.n
    if (i < 0 || i >= this.n) throw err('IndexError', message)
    return (this.i + i) & (this.a.length - 1)
  }
  item$(i) {
    return this.a[this.where(i)]
  }
  setItem$(i, v) {
    this.a[this.where(i)] = v
  }
  delItem$(i) {
    this.where(i)
    const all = this.list()
    all.splice(i < 0 ? i + this.n : i, 1)
    this.fill(all)
  }
  has$(v) {
    return find(this.list(), v) >= 0
  }
  [Symbol.iterator]() {
    const turn = this.turn
    let i = 0
    let over = false
    return {
      next: () => {
        if (over) return DONE
        if (this.turn !== turn) {
          over = true
          throw err('RuntimeError', 'deque mutated during iteration')
        }
        if (i >= this.n) {
          over = true
          return DONE
        }
        return ok(this.a[(this.i + i++) & (this.a.length - 1)])
      },
    }
  }
  back$() {
    return iter(this.list().reverse())
  }
  eq$(b) {
    return b instanceof Deque && sameItems(this.list(), b.list())
  }
  cmp$(op, b) {
    if (!(b instanceof Deque)) return undefined
    const [x, y] = [this.list(), b.list()]
    return op === '<' ? C.lt(x, y) : op === '>' ? C.gt(x, y) : op === '<=' ? C.le(x, y) : C.ge(x, y)
  }
  fresh$(items) {
    const d = new Deque()
    d.max = this.max
    for (const v of items) d.push(v)
    return d
  }
  op$(op, b) {
    if (op === '+') {
      if (!(b instanceof Deque)) throw typeError(`can only concatenate deque (not "${nameOf(b)}") to deque`)
      return this.fresh$([...this.list(), ...b.list()])
    }
    if (op === '*') return this.fresh$(operate('*', this.list(), b))
  }
  iop$(op, b) {
    if (op !== '+') return undefined
    for (const v of [...it(b)]) this.push(v)
    return this
  }
  repr$() {
    return nested(
      this,
      () => `${this.cls.cname}(${repr(this.list())}${this.max === null ? '' : ', maxlen=' + this.max})`,
      '[...]',
    )
  }
  get $maxlen() {
    return this.max
  }
}
hide(Deque.prototype, 'unhashable$', true)
const initDeque = function (items, max = null) {
  if (max !== null) {
    max = idx(max)
    if (max < 0) throw valueError('maxlen must be non-negative')
  }
  this.max = max
  if (items !== undefined) for (const v of it(items)) this.push(v)
  return null
}
const init = (js, f, names) => hide(js.prototype, '$__init__', Object.assign(f, { self: true, bi: true, cname: '__init__' }, names === 'kw' ? { kw: true } : { names }))
init(Deque, initDeque, ['iterable', 'maxlen'])
const make = (js, names) =>
  Object.assign(
    (...a) => {
      const d = new js()
      d.$__init__(...a)
      return d
    },
    names === 'kw' ? { kw: true } : { names },
  )
const deque = defineType('deque', make(Deque, ['iterable', 'maxlen']), Deque)
methods(Deque.prototype, 'deque', {
  'append 1'(v) {
    this.push(v)
    return null
  },
  'appendleft 1'(v) {
    this.unshift(v)
    return null
  },
  'pop 0'() {
    if (arguments.length) throw typeError(`deque.pop() takes no arguments (${arguments.length} given)`)
    return this.pop()
  },
  'popleft 0'() {
    return this.shift()
  },
  'extend 1'(items) {
    for (const v of items === this ? this.list() : it(items)) this.push(v)
    return null
  },
  'extendleft 1'(items) {
    for (const v of items === this ? this.list() : it(items)) this.unshift(v)
    return null
  },
  'clear 0'() {
    this.turn++
    this.fill([])
    return null
  },
  'copy 0'() {
    return this.fresh$(this.list())
  },
  'count 1'(v) {
    return this.list().$count(v)
  },
  'index 1 3'(v, from = 0, to = this.n) {
    const i = find(this.list(), v, from < 0 ? from + this.n : from, to < 0 ? to + this.n : to)
    if (i < 0) throw valueError(`deque.index(x): x not in deque`)
    return i
  },
  'insert 2'(i, v) {
    if (this.max !== null && this.n >= this.max) throw err('IndexError', 'deque already at its maximum size')
    const all = this.list()
    all.$insert(i, v)
    this.fill(all)
    return null
  },
  'remove 1'(v) {
    const all = this.list()
    const i = find(all, v)
    if (i < 0) throw valueError('deque.remove(x): x not in deque')
    all.splice(i, 1)
    this.fill(all)
    return null
  },
  'reverse 0'() {
    this.fill(this.list().reverse())
    return null
  },
  'rotate 0 1'(k = 1) {
    if (!this.n) return null
    k = ((idx(k) % this.n) + this.n) % this.n
    if (k <= this.n / 2) for (; k > 0; k--) this.unshift(this.pop())
    else for (k = this.n - k; k > 0; k--) this.push(this.shift())
    return null
  },
})
class DefaultDict extends Dict {
  constructor() {
    super()
    this.$default_factory = null
  }
  miss(k) {
    if (this.$__missing__) return this.$__missing__(k)
    if (this.$default_factory === null) throw err('KeyError', k)
    const v = callable(this.$default_factory)()
    this.put(k, v)
    return v
  }
  fresh$() {
    const d = new DefaultDict()
    d.$default_factory = this.$default_factory
    return d
  }
  setattr$(k, v) {
    this['$' + k] = v
  }
  repr$() {
    return `${this.cls.cname}(${repr(this.$default_factory)}, ${C.dictRepr(this)})`
  }
}
init(
  DefaultDict,
  function (...a) {
    const kw = lastKw(a)
    const f = a.shift() ?? null
    if (f !== null && typeof f !== 'function' && !f?.$__call__) throw typeError('first argument must be callable or None')
    this.$default_factory = f
    updateDict(this, a[0], kw)
    return null
  },
  'kw',
)
const defaultdict = defineType('defaultdict', make(DefaultDict, 'kw'), DefaultDict, T.dict)
class OrderedDict extends Dict {
  fresh$() {
    return new OrderedDict()
  }
  eq$(b) {
    if (!super.eq$(b)) return false
    return !(b instanceof OrderedDict) || sameItems([...this.m.keys()], [...b.m.keys()])
  }
  repr$() {
    return this.m.size ? `${this.cls.cname}(${C.dictRepr(this)})` : this.cls.cname + '()'
  }
}
methods(OrderedDict.prototype, 'OrderedDict', {
  'move_to_end 1 2 key last'(k, last = true) {
    const h = key(k)
    const v = this.m.get(h)
    if (v === undefined) throw err('KeyError', k)
    if (truthy(last)) {
      this.m.delete(h)
      this.m.set(h, v)
    } else {
      const rest = [...this.m].filter(([x]) => x !== h)
      this.m = new Map([[h, v], ...rest])
    }
    return null
  },
  'popitem 0 1 last'(last = true) {
    if (!this.m.size) throw err('KeyError', 'dictionary is empty')
    if (!truthy(last)) return this.take$(this.m.entries().next().value)
    let e
    for (e of this.m);
    return this.take$(e)
  },
})
defineType('OrderedDict', make(OrderedDict, 'kw'), OrderedDict, T.dict)
class Counter extends Dict {
  miss(k) {
    if (this.$__missing__) return this.$__missing__(k)
    return 0
  }
  fresh$() {
    return new Counter()
  }
  del(k) {
    super.del(k)
    return true
  }
  top() {
    return sortList(
      [...this.entries()].map((e) => new Tuple(e)),
      (t) => t.a[1],
      true,
    )
  }
  op$(op, b) {
    if (!(b instanceof Counter)) return super.op$(op, b)
    const out = new Counter()
    const keep = (k, v) => less(0, v) && out.put(k, v)
    const get = (d, k) => d.get(k) ?? 0
    if (op === '+' || op === '-') {
      for (const [k, v] of this.entries()) keep(k, op === '+' ? add(v, get(b, k)) : C.sub(v, get(b, k)))
      for (const [k, v] of b.entries()) if (this.get(k) === undefined) keep(k, op === '+' ? v : C.neg(v))
      return out
    }
    if (op === '&') {
      for (const [k, v] of this.entries()) keep(k, less(v, get(b, k)) ? v : get(b, k))
      return out
    }
    if (op === '|') {
      for (const [k, v] of this.entries()) keep(k, less(v, get(b, k)) ? get(b, k) : v)
      for (const [k, v] of b.entries()) if (this.get(k) === undefined) keep(k, v)
      return out
    }
  }
  iop$(op, b) {
    const r = this.op$(op, b)
    if (r === undefined) return undefined
    this.m = r.m
    this.o = r.o
    return this
  }
  eq$(b) {
    if (!(b instanceof Counter)) return super.eq$(b)
    for (const k of new Set([...this.m.keys(), ...b.m.keys()])) if (!same(this.m.get(k) ?? 0, b.m.get(k) ?? 0)) return false
    return true
  }
  cmp$(op, b) {
    if (!(b instanceof Counter)) return undefined
    const keys = new Set([...this.m.keys(), ...b.m.keys()])
    const all = (f) => [...keys].every((k) => f(this.m.get(k) ?? 0, b.m.get(k) ?? 0))
    if (op === '<=') return all((x, y) => truthy(C.le(x, y)))
    if (op === '>=') return all((x, y) => truthy(C.ge(x, y)))
    return all((x, y) => truthy(op === '<' ? C.le(x, y) : C.ge(x, y))) && !this.eq$(b)
  }
  repr$() {
    if (!this.m.size) return this.cls.cname + '()'
    let list
    try {
      list = this.top()
    } catch {
      list = [...this.entries()].map((e) => new Tuple(e))
    }
    return `${this.cls.cname}({${list.map((t) => repr(t.a[0]) + ': ' + repr(t.a[1])).join(', ')}})`
  }
}
function tally(c, src, kw, sign = 1) {
  const change = (k, n) => c.put(k, sign > 0 ? add(c.get(k) ?? 0, n) : C.sub(c.get(k) ?? 0, n))
  if (src === null) src = undefined
  if (src instanceof Dict) for (const [k, v] of [...src.entries()]) change(k, v)
  else if (src !== undefined) {
    const { m } = c
    if (sign > 0)
      for (const k of it(src)) {
        const h = key(k)
        const n = m.get(h)
        if (n === undefined) c.put(k, 1)
        else m.set(h, typeof n === 'number' ? n + 1 : add(n, 1))
      }
    else for (const k of it(src)) change(k, 1)
  }
  if (kw) for (const [k, v] of kw) change(k, v)
  return null
}
init(
  Counter,
  function (...a) {
    const kw = lastKw(a)
    return tally(this, a[0], kw)
  },
  'kw',
)
methods(Counter.prototype, 'Counter', {
  'most_common 0 1 n'(n = null) {
    const list = this.top()
    return n === null ? list : list.slice(0, Math.max(0, idx(n)))
  },
  'elements 0'() {
    const out = []
    for (const [k, n] of this.entries()) for (let i = 0; i < n; i++) out.push(k)
    return iter(out)
  },
  'total 0'() {
    return sum(this.$values())
  },
  'update 0 1 kw'(...a) {
    const kw = lastKw(a)
    return tally(this, a[0], kw)
  },
  'subtract 0 1 kw'(...a) {
    const kw = lastKw(a)
    return tally(this, a[0], kw, -1)
  },
})
hide(Counter.prototype, '$__pos__', function () {
  return this.op$('+', new Counter())
})
hide(Counter.prototype, '$__neg__', function () {
  return new Counter().op$('-', this)
})
defineType('Counter', make(Counter, 'kw'), Counter, T.dict)

const fieldNames = (names) => (typeof names === 'string' ? names.replaceAll(',', ' ').split(/\s+/).filter(Boolean) : Array.from(it(names), str))
function namedtuple(name, fields, ...more) {
  const kw = lastKw(more)
  const o = options('namedtuple', kw, { rename: false, defaults: null, module: null })
  fields = fieldNames(fields)
  const seen = new Set()
  for (const f of fields) {
    if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(f)) throw valueError(`Type names and field names must be valid identifiers: ${repr(f)}`)
    if (f[0] === '_') throw valueError(`Field names cannot start with an underscore: ${repr(f)}`)
    if (seen.has(f)) throw valueError(`Encountered duplicate field name: ${repr(f)}`)
    seen.add(f)
  }
  return named(name, fields, o.defaults === null ? [] : [...it(o.defaults)])
}
function named(name, fields, defaults) {
  const K = function () {}
  const meta = { name: '__new__', qual: name + '.__new__', names: ['_cls', ...fields], defaults: defaults.length, only: [], self: true }
  const X = (...a) => C.construct(X, a)
  C.cls(X, K, name, name, [T.tuple])
  X.nt$ = fields
  hide(X.proto, '$__new__', Object.assign((cls, ...a) => {
    const t = Reflect.construct(Tuple, [[]], cls.K)
    t.a = bind(meta, defaults, a)
    return t
  }, { kw: true, cname: '__new__', bi: true }))
  hide(X.proto, '$__init__', Object.assign(() => null, { kw: true, self: true, bi: true, silent: true }))
  fields.forEach((f, i) =>
    Object.defineProperty(X.proto, '$' + f, {
      configurable: true,
      get() {
        return this.a[i]
      },
    }),
  )
  hide(X.proto, 'nt$', true)
  hide(X.proto, 'ok$', false)
  const text = function () {
    return this.cls.cname + '(' + fields.map((f, i) => f + '=' + repr(this.a[i])).join(', ') + ')'
  }
  hide(X.proto, 'repr$', text)
  X.names = []
  const add = (k, f) => hide(X.proto, '$' + k, Object.assign(f, { self: true, bi: true, cname: k }))
  add('_asdict', function () {
    return dictOf(fields.map((f, i) => [f, this.a[i]]))
  })
  add(
    '_replace',
    Object.assign(
      function (...a) {
        const kw = lastKw(a) || new Map()
        const bad = [...kw.keys()].filter((k) => !fields.includes(k))
        if (bad.length) throw typeError('Got unexpected field names: ' + repr(bad))
        const t = Reflect.construct(Tuple, [fields.map((f, i) => kw.get(f) ?? this.a[i])], this.cls.K)
        return t
      },
      { kw: true },
    ),
  )
  hide(X.proto, '$_fields', new Tuple(fields))
  hide(X.proto, '$_field_defaults', dictOf(fields.slice(fields.length - defaults.length).map((f, i) => [f, defaults[i]])))
  hide(X.proto, '$_make', C.classMethod((c, items) => c(...it(items))))
  return X
}
hide(Tuple.prototype, 'nt$', false)
const typed = (check) => {
  const t = () => {
    throw typeError('this type can only be used in a type hint')
  }
  t.check$ = check
  t.typing$ = true
  return t
}
const has = (k) => (v) => v !== null && v !== undefined && Boolean(attrs(v, k))
const attrs = (v, k) => attr(v, k, null)
const abc = {
  Iterable: typed((v) => typeof v === 'string' || Array.isArray(v) || Boolean(v?.[Symbol.iterator] && (!(v instanceof Obj) || v.$__iter__))),
  Iterator: typed((v) => v instanceof Iter || v instanceof C.Gen || Boolean(v?.$__next__)),
  Generator: typed((v) => v instanceof C.Gen),
  Callable: typed((v) => typeof v === 'function' || Boolean(v?.$__call__)),
  Hashable: typed((v) => {
    try {
      B.hash(v)
      return true
    } catch {
      return false
    }
  }),
  Sized: typed(has('__len__')),
  Container: typed(has('__contains__')),
  Collection: typed(has('__len__')),
  Sequence: typed((v) => typeof v === 'string' || Array.isArray(v) || v instanceof Tuple || v instanceof C.Range || v instanceof Deque),
  MutableSequence: typed((v) => Array.isArray(v) || v instanceof Deque),
  Mapping: typed((v) => v instanceof Dict),
  MutableMapping: typed((v) => v instanceof Dict),
  Set: typed((v) => v instanceof C.PySet),
  MutableSet: typed((v) => v instanceof C.PySet && !(v instanceof C.FrozenSet)),
}
module('collections.abc', {}, abc, 'Awaitable Coroutine AsyncIterable AsyncIterator Buffer ByteString KeysView ItemsView ValuesView MappingView Reversible')
module(
  'collections',
  { 'namedtuple 2 2 kw': namedtuple },
  { deque, defaultdict, OrderedDict: T.OrderedDict, Counter: T.Counter, abc: modules['collections.abc'] },
  'ChainMap UserDict UserList UserString',
)
for (const n of ['deque', 'defaultdict', 'OrderedDict', 'Counter']) T[n].from$ = 'collections'

// ---------- heapq (the same steps as CPython, so the lists look the same too) ----------
const needList = (h, name) => {
  if (!Array.isArray(h)) throw typeError(name === 'heapify' ? `heapify() argument must be list, not ${nameOf(h)}` : `${name}() argument 1 must be list, not ${nameOf(h)}`)
}
const greater = (a, b) => less(b, a)
function siftDown(h, start, i, before) {
  const v = h[i]
  while (i > start) {
    const up = (i - 1) >> 1
    const p = h[up]
    if (!(typeof v === 'number' && typeof p === 'number' && before === less ? v < p : before(v, p))) break
    h[i] = p
    i = up
  }
  h[i] = v
}
function siftUp(h, i, before) {
  const end = h.length
  const start = i
  const v = h[i]
  let child = 2 * i + 1
  while (child < end) {
    const right = child + 1
    if (right < end) {
      const a = h[child]
      const b = h[right]
      if (!(typeof a === 'number' && typeof b === 'number' && before === less ? a < b : before(a, b))) child = right
    }
    h[i] = h[child]
    i = child
    child = 2 * i + 1
  }
  h[i] = v
  siftDown(h, start, i, before)
}
const heap = (before, tail) => ({
  [`heappush${tail} 2`](h, v) {
    needList(h, 'heappush' + tail)
    h.push(v)
    siftDown(h, 0, h.length - 1, before)
    return null
  },
  [`heappop${tail} 1`](h) {
    needList(h, 'heappop' + tail)
    if (!h.length) throw err('IndexError', 'index out of range')
    const last = h.pop()
    if (!h.length) return last
    const top = h[0]
    h[0] = last
    siftUp(h, 0, before)
    return top
  },
  [`heapify${tail} 1`](h) {
    needList(h, 'heapify')
    for (let i = (h.length >> 1) - 1; i >= 0; i--) siftUp(h, i, before)
    return null
  },
  [`heapreplace${tail} 2`](h, v) {
    needList(h, 'heapreplace' + tail)
    if (!h.length) throw err('IndexError', 'index out of range')
    const top = h[0]
    h[0] = v
    siftUp(h, 0, before)
    return top
  },
  [`heappushpop${tail} 2`](h, v) {
    needList(h, 'heappushpop' + tail)
    if (!h.length || !before(h[0], v)) return v
    const top = h[0]
    h[0] = v
    siftUp(h, 0, before)
    return top
  },
})
const extremes = (reverse) => (n, items, by = null) => {
  const list = sortList([...it(items)], by, reverse)
  return list.slice(0, Math.max(0, idx(n)))
}
module('heapq', {
  ...heap(less, ''),
  ...heap(greater, '_max'),
  'nlargest 2 3 n iterable key': extremes(true),
  'nsmallest 2 3 n iterable key': extremes(false),
  'merge 0 * kw'(...a) {
    const kw = lastKw(a)
    const o = options('merge', kw, { key: null, reverse: false })
    // A stable sort of sorted lists gives the same order as merging them.
    return iter(sortList(a.flatMap((x) => [...it(x)]), o.key, truthy(o.reverse)))
  },
})

// ---------- bisect ----------
const bisect = (right) => (a, x, lo = 0, hi = null, by = null) => {
  lo = idx(lo)
  if (lo < 0) throw valueError('lo must be non-negative')
  hi = hi === null ? len(a) : idx(hi)
  const f = by === null ? null : callable(by)
  const direct = Array.isArray(a)
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    let v = direct && mid < a.length ? a[mid] : getitem(a, mid)
    if (f) v = f(v)
    if (right ? less(x, v) : !less(v, x)) hi = mid
    else lo = mid + 1
  }
  return lo
}
const insort = (right) => (a, x, lo, hi, by = null) => {
  const i = bisect(right)(a, by === null ? x : callable(by)(x), lo, hi, by)
  C.callMethodKw(a, 'insert', [i, x], new Map())
  return null
}
module('bisect', {
  'bisect_left 2 5 a x lo hi key': bisect(false),
  'bisect_right 2 5 a x lo hi key': bisect(true),
  'bisect 2 5 a x lo hi key': bisect(true),
  'insort_left 2 5 a x lo hi key': insort(false),
  'insort_right 2 5 a x lo hi key': insort(true),
  'insort 2 5 a x lo hi key': insort(true),
})

// ---------- math ----------
const real = (v) => {
  if (typeof v === 'number') return v
  if (v?.$__float__) return Number(v.$__float__())
  if (typeof v === 'bigint' || typeof v === 'boolean' || v instanceof Float) return toFloat(v)
  throw typeError(`must be real number, not ${nameOf(v)}`)
}
const whole = (v) => {
  if (typeof v === 'number' && Number.isInteger(v)) return v
  if (typeof v === 'boolean') return +v
  if (typeof v === 'bigint') return v
  return idx(v)
}
const fmt = (x) => repr(flt(x))
const float1 = (f, wrong) => (v) => {
  const x = real(v)
  const r = f(x)
  if (r !== r && x === x) throw valueError(wrong ? wrong(x) : 'math domain error')
  if (!Number.isFinite(r) && Number.isFinite(x)) throw err('OverflowError', 'math range error')
  return flt(r)
}
function gcd(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    a = Math.abs(a)
    b = Math.abs(b)
    while (b) [a, b] = [b, a % b]
    return a
  }
  a = big(a)
  b = big(b)
  if (a < 0n) a = -a
  if (b < 0n) b = -b
  while (b) [a, b] = [b, a % b]
  return norm(a)
}
function isqrt(v) {
  v = whole(v)
  if (v < 0) throw valueError('isqrt() argument must be nonnegative')
  if (typeof v === 'number') {
    let r = Math.floor(Math.sqrt(v))
    while (r * r > v) r--
    while ((r + 1) * (r + 1) <= v) r++
    return r
  }
  let x = 1n << BigInt((v.toString(2).length + 1) >> 1)
  for (;;) {
    const y = (x + v / x) >> 1n
    if (y >= x) return norm(x)
    x = y
  }
}
function logBig(v, base) {
  // Logarithms of ints of any size.
  if (typeof v === 'bigint' && v > 0n) {
    const n = v.toString(2).length
    if (n > 1000) {
      const cut = BigInt(n - 60)
      const x = Number(v >> cut)
      return base === 2 ? Math.log2(x) + (n - 60) : base === 10 ? Math.log10(x) + (n - 60) * Math.log10(2) : Math.log(x) + (n - 60) * Math.LN2
    }
  }
  const x = real(v)
  if (!(x > 0) && x === x) throw valueError('expected a positive input' + (typeof v === 'bigint' || Number.isInteger(v) || typeof v === 'boolean' ? '' : `, got ${fmt(x)}`))
  return base === 2 ? Math.log2(x) : base === 10 ? Math.log10(x) : Math.log(x)
}
const falling = (n, k) => {
  let r = 1n
  for (let i = 0n; i < k; i++) r *= n - i
  return r
}
const countable = (v, name) => {
  v = whole(v)
  if (v < 0) throw valueError(`${name} must be a non-negative integer`)
  return BigInt(v)
}
const products = (name) => (n, k = null) => {
  n = countable(n, 'n')
  if (k === null) return norm(falling(n, n))
  k = countable(k, 'k')
  if (k > n) return 0
  if (name === 'perm') return norm(falling(n, k))
  if (k > n - k) k = n - k
  return norm(falling(n, k) / falling(k, k))
}
const hypot = (...a) => {
  const x = a.map(real)
  const top = Math.max(0, ...x.map(Math.abs))
  if (!top || !Number.isFinite(top)) return flt(top)
  if (x.length === 2) return flt(Math.hypot(x[0], x[1]))
  return flt(Math.hypot(...x))
}
// Exact sum of floats, rounded once.
function fsum(items) {
  const parts = []
  let special = 0
  for (const v of it(items)) {
    let x = real(v)
    if (!Number.isFinite(x)) {
      special += x
      continue
    }
    let n = 0
    for (let y of parts) {
      if (Math.abs(x) < Math.abs(y)) [x, y] = [y, x]
      const high = x + y
      const low = y - (high - x)
      if (low) parts[n++] = low
      x = high
    }
    parts.length = n
    parts.push(x)
  }
  if (special) return special
  let n = parts.length
  if (!n) return new Float(0)
  let high = parts[--n]
  let low = 0
  while (n > 0) {
    const x = high
    const y = parts[--n]
    high = x + y
    low = y - (high - x)
    if (low) break
  }
  if (n > 0 && ((low < 0 && parts[n - 1] < 0) || (low > 0 && parts[n - 1] > 0))) {
    const y = low * 2
    const x = high + y
    if (y === x - high) high = x
  }
  return flt(high)
}
const roundTo = (f, name, dunder) => (v) => {
  if (v?.[dunder]) return v[dunder]()
  if (typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean' || v instanceof Float) return truncate(v, f)
  if (name === 'trunc') throw typeError(`type ${nameOf(v)} doesn't define __trunc__ method`)
  throw typeError(`must be real number, not ${nameOf(v)}`)
}
module(
  'math',
  {
    'floor 1': roundTo(Math.floor, 'floor', '$__floor__'),
    'ceil 1': roundTo(Math.ceil, 'ceil', '$__ceil__'),
    'trunc 1': roundTo(Math.trunc, 'trunc', '$__trunc__'),
    'sqrt 1': (v) => {
      const x = real(v)
      if (x < 0) throw valueError(`expected a nonnegative input, got ${fmt(x)}`)
      return flt(Math.sqrt(x))
    },
    'cbrt 1': float1(Math.cbrt),
    'exp 1': float1(Math.exp),
    'exp2 1': float1((x) => 2 ** x),
    'expm1 1': float1(Math.expm1),
    'log 1 2'(v, base) {
      if (base === undefined) return flt(logBig(v))
      const b = logBig(base)
      if (!b) throw err('ZeroDivisionError', 'division by zero')
      return flt(logBig(v) / b)
    },
    'log2 1': (v) => flt(logBig(v, 2)),
    'log10 1': (v) => flt(logBig(v, 10)),
    'log1p 1': float1(Math.log1p),
    'pow 2'(a, b) {
      const [x, y] = [real(a), real(b)]
      if (x === 1 || y === 0) return new Float(1)
      const r = x ** y
      if (r !== r && x === x && y === y) throw valueError('math domain error')
      if (!Number.isFinite(r) && Number.isFinite(x) && Number.isFinite(y)) throw x ? err('OverflowError', 'math range error') : valueError('math domain error')
      return flt(r)
    },
    'sin 1': float1(Math.sin),
    'cos 1': float1(Math.cos),
    'tan 1': float1(Math.tan),
    'asin 1': float1(Math.asin, (x) => `expected a number in range from -1 up to 1, got ${fmt(x)}`),
    'acos 1': float1(Math.acos, (x) => `expected a number in range from -1 up to 1, got ${fmt(x)}`),
    'atan 1': float1(Math.atan),
    'atan2 2': (a, b) => flt(Math.atan2(real(a), real(b))),
    'sinh 1': float1(Math.sinh),
    'cosh 1': float1(Math.cosh),
    'tanh 1': float1(Math.tanh),
    'hypot 0 *': hypot,
    'dist 2'(a, b) {
      const [x, y] = [[...it(a)], [...it(b)]]
      if (x.length !== y.length) throw valueError('both points must have the same number of dimensions')
      return hypot(...x.map((v, i) => C.sub(v, y[i])))
    },
    'fabs 1': (v) => flt(Math.abs(real(v))),
    'fmod 2'(a, b) {
      const [x, y] = [real(a), real(b)]
      if (!y || !Number.isFinite(x)) throw valueError('math domain error')
      return flt(x % y)
    },
    'modf 1'(v) {
      const x = real(v)
      return new Tuple([flt(Number.isFinite(x) ? x % 1 : 0), flt(Math.trunc(x))])
    },
    'copysign 2'(a, b) {
      const [x, y] = [Math.abs(real(a)), real(b)]
      return flt(y < 0 || Object.is(y, -0) ? -x : x)
    },
    'degrees 1': (v) => flt(real(v) * (180 / Math.PI)),
    'radians 1': (v) => flt(real(v) * (Math.PI / 180)),
    'isnan 1': (v) => real(v) !== real(v),
    'isinf 1': (v) => Math.abs(real(v)) === Infinity,
    'isfinite 1': (v) => Number.isFinite(real(v)),
    'isclose 2 2 kw'(a, b, kw) {
      const o = options('isclose', kw instanceof KW ? kw.m : null, { rel_tol: 1e-9, abs_tol: 0 })
      const [x, y] = [real(a), real(b)]
      if (x === y) return true
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false
      return Math.abs(x - y) <= Math.max(real(o.rel_tol) * Math.max(Math.abs(x), Math.abs(y)), real(o.abs_tol))
    },
    'gcd 0 *': (...a) => a.map(whole).reduce(gcd, 0),
    'lcm 0 *': (...a) =>
      a.map(whole).reduce((x, y) => {
        if (!x || !y) return 0
        return B.abs(C.mul(C.floordiv(x, gcd(x, y)), y))
      }, 1),
    'factorial 1'(v) {
      const n = whole(v)
      if (n < 0) throw valueError('factorial() not defined for negative values')
      let r = 1n
      for (let i = 2n; i <= n; i++) r *= i
      return norm(r)
    },
    'comb 2': products('comb'),
    'perm 1 2': products('perm'),
    'isqrt 1': isqrt,
    'prod 1 1 kw'(items, kw) {
      let r = options('prod', kw instanceof KW ? kw.m : null, { start: 1 }).start
      for (const v of it(items)) r = C.mul(r, v)
      return r
    },
    'fsum 1': fsum,
    'sumprod 2': (a, b) => sum(map(C.mul, a, b)),
  },
  { pi: Math.PI, e: Math.E, tau: 2 * Math.PI, inf: Infinity, nan: NaN },
  'acosh asinh atanh erf erfc fma fmax fmin frexp gamma lgamma ldexp nextafter remainder ulp isnormal issubnormal signbit integer',
)

// ---------- itertools ----------
const many = (f) => new Iter(f)
function lazy(make) {
  const i = make()
  return new Iter(() => {
    const r = i.next()
    return r.done ? DONE : r
  })
}
const count = (v, message) => {
  v = idx(v)
  if (v < 0) throw valueError(message)
  return v
}
function* product(pools) {
  const n = pools.length
  if (pools.some((p) => !p.length)) return
  const at = new Array(n).fill(0)
  for (;;) {
    yield new Tuple(at.map((i, k) => pools[k][i]))
    let k = n - 1
    while (k >= 0 && ++at[k] === pools[k].length) at[k--] = 0
    if (k < 0) return
  }
}
function* combinations(a, r, again) {
  const n = a.length
  if (again ? !n && r : r > n) return
  const at = Array.from({ length: r }, (_, i) => (again ? 0 : i))
  for (;;) {
    yield new Tuple(at.map((i) => a[i]))
    let k = r - 1
    while (k >= 0 && at[k] === (again ? n - 1 : k + n - r)) k--
    if (k < 0) return
    at[k]++
    for (let j = k + 1; j < r; j++) at[j] = again ? at[k] : at[j - 1] + 1
  }
}
function* permutations(a, r) {
  const n = a.length
  if (r > n) return
  const at = a.map((_, i) => i)
  const left = Array.from({ length: r }, (_, i) => n - i)
  yield new Tuple(at.slice(0, r).map((i) => a[i]))
  for (;;) {
    let i = r - 1
    for (; i >= 0; i--) {
      if (--left[i] === 0) {
        at.push(at.splice(i, 1)[0])
        left[i] = n - i
      } else {
        const j = n - left[i]
        ;[at[i], at[j]] = [at[j], at[i]]
        yield new Tuple(at.slice(0, r).map((k) => a[k]))
        break
      }
    }
    if (i < 0) return
  }
}
const chain = (...a) =>
  lazy(function* () {
    for (const x of a) yield* C.yieldFrom(x)
  })
chain.$from_iterable = Object.assign(
  (a) =>
    lazy(function* () {
      for (const x of it(a)) yield* C.yieldFrom(x)
    }),
  { bi: true, cname: 'from_iterable' },
)
module('itertools', {
  'chain 0 *': chain,
  'count 0 2 start step'(n = 0, step = 1) {
    return many(() => {
      const value = n
      n = add(n, step)
      return ok(value)
    })
  },
  'cycle 1'(a) {
    const i = starts(a)
    const seen = []
    let at = -1
    return many(() => {
      if (at < 0) {
        const r = i.next()
        if (!r.done) {
          seen.push(r.value)
          return r
        }
      }
      return seen.length ? ok(seen[(at = (at + 1) % seen.length)]) : DONE
    })
  },
  'repeat 1 2 object times'(v, n) {
    let left = n === undefined ? Infinity : idx(n)
    return many(() => (left-- > 0 ? ok(v) : DONE))
  },
  'accumulate 1 3 kw'(a, ...more) {
    const kw = lastKw(more)
    const o = options('accumulate', kw, { func: more[0] ?? null, initial: null })
    const f = o.func === null ? add : callable(o.func)
    return lazy(function* () {
      let total = o.initial === null ? undefined : o.initial
      if (total !== undefined) yield total
      for (const v of it(a)) yield (total = total === undefined ? v : f(total, v))
    })
  },
  'product 0 * kw'(...a) {
    const kw = lastKw(a)
    const n = count(options('product', kw, { repeat: 1 }).repeat, 'repeat argument cannot be negative')
    const pools = a.map((x) => [...it(x)])
    const all = []
    for (let i = 0; i < n; i++) all.push(...pools)
    return lazy(() => product(all))
  },
  'permutations 1 2 iterable r'(a, r = null) {
    a = [...it(a)]
    r = r === null ? a.length : count(r, 'r must be non-negative')
    return lazy(() => permutations(a, r))
  },
  'combinations 2 2 iterable r'(a, r) {
    a = [...it(a)]
    r = count(r, 'r must be non-negative')
    return lazy(() => combinations(a, r, false))
  },
  'combinations_with_replacement 2 2 iterable r'(a, r) {
    a = [...it(a)]
    r = count(r, 'r must be non-negative')
    return lazy(() => combinations(a, r, true))
  },
  'islice 2 4'(a, from, to, step = null) {
    if (to === undefined) {
      to = from
      from = null
    }
    const check = (v, message) => {
      if (v === null) return v
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) throw valueError(message)
      return v
    }
    to = check(to, 'Stop argument for islice() must be None or an integer: 0 <= x <= sys.maxsize.')
    from = check(from, 'Indices for islice() must be None or an integer: 0 <= x <= sys.maxsize.') ?? 0
    step = check(step, 'Step for islice() must be a positive integer or None.') ?? 1
    if (!step) throw valueError('Step for islice() must be a positive integer or None.')
    const i = starts(a)
    let at = 0
    let want = from
    return many(() => {
      if (to !== null && want >= to) {
        for (; at < to && !i.next().done; at++);
        return DONE
      }
      for (;;) {
        const r = i.next()
        if (r.done) return DONE
        if (at++ === want) {
          want += step
          return r
        }
      }
    })
  },
  'takewhile 2'(f, a) {
    const i = starts(a)
    let over = false
    return many(() => {
      const r = over ? DONE : i.next()
      if (r.done || !truthy(callable(f)(r.value))) {
        over = true
        return DONE
      }
      return r
    })
  },
  'dropwhile 2'(f, a) {
    const i = starts(a)
    let begun = false
    return many(() => {
      for (;;) {
        const r = i.next()
        if (r.done) return DONE
        if (begun || !truthy(callable(f)(r.value))) {
          begun = true
          return r
        }
      }
    })
  },
  'filterfalse 2'(f, a) {
    const g = f === null ? truthy : callable(f)
    return filter((v) => !truthy(g(v)), a)
  },
  'starmap 2'(f, a) {
    return map((v) => callable(f)(...it(v)), a)
  },
  'compress 2'(a, b) {
    const i = zip(a, b)
    return many(() => {
      for (;;) {
        const r = i.next()
        if (r.done) return DONE
        if (truthy(r.value.a[1])) return ok(r.value.a[0])
      }
    })
  },
  'pairwise 1'(a) {
    const i = starts(a)
    let prior
    return many(() => {
      if (prior === undefined) {
        const r = i.next()
        if (r.done) return DONE
        prior = r.value
      }
      const r = i.next()
      if (r.done) return DONE
      const value = new Tuple([prior, r.value])
      prior = r.value
      return ok(value)
    })
  },
  'batched 2 2 kw'(a, n) {
    if (n < 1) throw valueError('n must be at least one')
    const i = starts(a)
    return many(() => {
      const out = []
      while (out.length < n) {
        const r = i.next()
        if (r.done) break
        out.push(r.value)
      }
      return out.length ? ok(new Tuple(out)) : DONE
    })
  },
  'zip_longest 0 * kw'(...a) {
    const kw = lastKw(a)
    const { fillvalue } = options('zip_longest', kw, { fillvalue: null })
    const all = a.map(starts)
    return many(() => {
      let live = 0
      const out = all.map((i) => {
        const r = i.next()
        if (r.done) return fillvalue
        live++
        return r.value
      })
      return live ? ok(new Tuple(out)) : DONE
    })
  },
  'tee 1 2'(a, n = 2) {
    const i = starts(a)
    const seen = []
    return new Tuple(
      Array.from({ length: n }, () => {
        let at = 0
        return many(() => {
          if (at === seen.length) {
            const r = i.next()
            if (r.done) return DONE
            seen.push(r.value)
          }
          return ok(seen[at++])
        })
      }),
    )
  },
  'groupby 1 2 iterable key'(a, by = null) {
    const i = starts(a)
    const f = by === null ? (x) => x : callable(by)
    let now
    let k
    let run = 0
    const step = () => {
      const r = i.next()
      now = r.done ? null : { v: r.value, k: f(r.value) }
    }
    let begun = false
    return many(() => {
      if (!begun) {
        begun = true
        step()
      } else while (now && same(now.k, k)) step()
      if (!now) return DONE
      k = now.k
      const mine = k
      const id = ++run
      return ok(
        new Tuple([
          k,
          many(() => {
            if (id !== run || !now || !same(now.k, mine)) return DONE
            const value = now.v
            step()
            return ok(value)
          }),
        ]),
      )
    })
  },
})

// ---------- functools ----------
const argsKey = (a, kw) => {
  if (a.length === 1 && !kw) {
    const [v] = a
    return typeof v === 'number' || typeof v === 'string' ? key(v) : key(v, undefined)
  }
  const k = key(new Tuple(a))
  if (!kw) return k
  return '\0k' + part(k) + [...kw].map(([n, v]) => n + '=' + part(key(v))).join('')
}
const hashed = (a, kw) => {
  try {
    return argsKey(a, kw)
  } catch (e) {
    if (e instanceof Exc && /unhashable/.test(str(e))) throw typeError(str(e).replace(/^.*\((unhashable type: '.*')\)$/, '$1'))
    throw e
  }
}
function memo(f, max) {
  let seen = new Map()
  let hits = 0
  let misses = 0
  const keep = (k, v) => {
    misses++
    if (max === 0) return v
    if (max !== null && seen.size >= max && !seen.has(k)) seen.delete(seen.keys().next().value)
    seen.set(k, v)
    return v
  }
  const touch = (k, v) => {
    hits++
    if (max !== null) {
      seen.delete(k)
      seen.set(k, v)
    }
    return v
  }
  // Functions of one, two or three arguments get their own version, which keeps the stack small.
  const direct = typeof f === 'function' ? f : callable(f)
  let g
  if (direct.length === 1)
    g = function (x) {
      if (arguments.length !== 1 || x instanceof KW) return any(...arguments)
      const k = typeof x === 'number' ? x : hashed([x])
      const v = seen.get(k)
      return v !== undefined ? touch(k, v) : keep(k, direct(x))
    }
  else if (direct.length === 2)
    g = function (x, y) {
      if (arguments.length !== 2 || y instanceof KW) return any(...arguments)
      const k = hashed([x, y])
      const v = seen.get(k)
      return v !== undefined ? touch(k, v) : keep(k, direct(x, y))
    }
  else if (direct.length === 3)
    g = function (x, y, z) {
      if (arguments.length !== 3 || z instanceof KW) return any(...arguments)
      const k = hashed([x, y, z])
      const v = seen.get(k)
      return v !== undefined ? touch(k, v) : keep(k, direct(x, y, z))
    }
  else g = (...a) => any(...a)
  const any = (...a) => {
    const kw = lastKw(a)
    const k = hashed(a, kw)
    const v = seen.get(k)
    return v !== undefined ? touch(k, v) : keep(k, kw ? callKw(f, a, kw) : direct(...a))
  }
  wrapper(g, f)
  const extra = (name, h) => (g['$' + name] = Object.assign(h, { bi: true, cname: name }))
  extra('cache_clear', () => {
    seen = new Map()
    hits = misses = 0
    return null
  })
  extra('cache_info', () => CacheInfo(hits, misses, max, seen.size))
  extra('cache_parameters', () => dictOf([['maxsize', max], ['typed', false]]))
  g.$__wrapped__ = f
  return g
}
const CacheInfo = named('CacheInfo', ['hits', 'misses', 'maxsize', 'currsize'], [])
class CmpKey {
  constructor(f, v) {
    this.f = f
    this.v = v
  }
  cmp$(op, b) {
    const r = this.f(this.v, b.v)
    return op === '<' ? less(r, 0) : op === '>' ? less(0, r) : op === '<=' ? !less(0, r) : !less(r, 0)
  }
  eq$(b) {
    return same(this.f(this.v, b.v), 0)
  }
}
defineType('KeyWrapper', () => null, CmpKey)
T.KeyWrapper.cname = 'functools.KeyWrapper'
class Partial extends Obj {
  constructor(f, a, kw) {
    super()
    this.$func = f
    this.$args = new Tuple(a)
    this.$keywords = dictOf(kw)
  }
}
defineType('partial', () => null, Partial)
hide(Partial.prototype, '$__call__', Object.assign(function (...a) {
  const kw = lastKw(a)
  const all = new Map(this.$keywords.entries())
  if (kw) for (const [k, v] of kw) all.set(k, v)
  return callKw(this.$func, [...this.$args.a, ...a], all)
}, { self: true, kw: true, bi: true, cname: '__call__' }))
hide(Partial.prototype, '$__init__', undefined)
hide(Partial.prototype, 'repr$', function () {
  const all = [repr(this.$func), ...this.$args.a.map(repr), ...Array.from(this.$keywords.entries(), ([k, v]) => k + '=' + repr(v))]
  return `functools.partial(${all.join(', ')})`
})
const copyMeta = (g, f) => {
  if (typeof g !== 'function') return g
  const from = f.meta || { name: f.cname, qual: f.cname }
  if (g.meta) g.shown = g.meta = { ...g.meta, name: from.name, doc: from.doc }
  for (const k of Object.keys(f)) if (k[0] === '$' && k !== '$__wrapped__') g[k] = f[k]
  g.$__wrapped__ = f
  g.$__name__ = from.name
  g.$__qualname__ = from.qual
  g.$__doc__ = from.doc ?? null
  return g
}
const ordering = { __lt__: '<', __gt__: '>', __le__: '<=', __ge__: '>=' }
module(
  'functools',
  {
    'cache 1': (f) => memo(f, null),
    'lru_cache 0 2 maxsize typed'(max = 128, typed = false) {
      if (typeof max === 'function') return memo(max, 128)
      if (truthy(typed)) throw unsupported('lru_cache(typed=True) isn’t supported here')
      if (max !== null) max = Math.max(0, idx(max))
      return (f) => memo(f, max)
    },
    'reduce 2 3'(f, a, first) {
      const g = callable(f)
      let r = first
      for (const v of it(a)) r = r === undefined ? v : g(r, v)
      if (r === undefined) throw typeError('reduce() of empty iterable with no initial value')
      return r
    },
    'cmp_to_key 1'(f) {
      const g = callable(f)
      return (v) => new CmpKey(g, v)
    },
    'partial 1 * kw'(f, ...a) {
      const kw = lastKw(a)
      callable(f)
      return new Partial(f, a, kw || [])
    },
    'wraps 1'(f) {
      return (g) => copyMeta(g, f)
    },
    'update_wrapper 2': copyMeta,
    'total_ordering 1'(X) {
      const has = Object.keys(ordering).filter((k) => X.proto['$' + k])
      if (!has.length) throw valueError('must define at least one ordering operation: < > <= >=')
      const root = has.includes('__lt__') ? '__lt__' : has.includes('__le__') ? '__le__' : has.includes('__gt__') ? '__gt__' : '__ge__'
      const ask = (a, b) => a['$' + root](b)
      const no = C.NotImplemented
      const strict = root === '__lt__' || root === '__gt__'
      for (const k in ordering) {
        if (has.includes(k)) continue
        const sameWay = (k[2] === 'l') === (root[2] === 'l')
        const isStrict = k[3] === 't'
        const f = function (b) {
          const r = ask(this, b)
          if (r === no) return no
          const yes = truthy(r)
          const equal = () => truthy(C.eq(this, b))
          if (sameWay) return isStrict === strict ? yes : strict ? yes || equal() : yes && !equal()
          // The other direction is the opposite answer.
          return isStrict ? (strict ? !yes && !equal() : !yes) : strict ? !yes : !yes || equal()
        }
        C.put(X, k, Object.assign(f, { self: true, cname: k }))
      }
      return X
    },
    'cached_property 1'(f) {
      const p = C.property(f)
      p.prop.cached = true
      p.prop.get = (o) => {
        const v = callable(f)(o)
        o['$' + p.prop.name] = v
        return v
      }
      return p
    },
  },
  {},
  'partialmethod singledispatch singledispatchmethod recursive_repr Placeholder',
)

// ---------- operator ----------
const op = (sign) => (a, b) => operate(sign, a, b)
const inplace = (sign) => (a, b) => C.aug(sign, a, b)
const getter = (get) => (...names) => {
  if (!names.length) throw typeError('expected 1 argument, got 0')
  return names.length === 1 ? (o) => get(o, names[0]) : (o) => new Tuple(names.map((n) => get(o, n)))
}
const signs = { add: '+', sub: '-', mul: '*', truediv: '/', floordiv: '//', mod: '%', pow: '**', and_: '&', or_: '|', xor: '^', lshift: '<<', rshift: '>>' }
module(
  'operator',
  {
    ...Object.fromEntries(Object.entries(signs).map(([k, s]) => [k + ' 2', op(s)])),
    ...Object.fromEntries(Object.entries(signs).map(([k, s]) => ['i' + k.replace('_', '') + ' 2', inplace(s)])),
    'eq 2': (a, b) => C.eq(a, b),
    'ne 2': (a, b) => C.ne(a, b),
    'lt 2': (a, b) => C.lt(a, b),
    'le 2': (a, b) => C.le(a, b),
    'gt 2': (a, b) => C.gt(a, b),
    'ge 2': (a, b) => C.ge(a, b),
    'neg 1': (a) => C.neg(a),
    'pos 1': (a) => C.unary('+', a),
    'inv 1': (a) => C.unary('~', a),
    'invert 1': (a) => C.unary('~', a),
    'abs 1': (a) => B.abs(a),
    'not_ 1': (a) => !truthy(a),
    'truth 1': (a) => truthy(a),
    'is_ 2': (a, b) => C.is(a, b),
    'is_not 2': (a, b) => !C.is(a, b),
    'contains 2': (a, b) => contains(a, b),
    'getitem 2': (a, b) => getitem(a, b),
    'setitem 3': (a, b, c) => (setitem(a, b, c), null),
    'delitem 2': (a, b) => (delitem(a, b), null),
    'concat 2': op('+'),
    'countOf 2': (a, b) => [...it(a)].filter((x) => same(x, b)).length,
    'indexOf 2': (a, b) => [...it(a)].$index(b),
    'index 1': (a) => whole(a),
    'itemgetter 0 *': getter(getitem),
    'attrgetter 0 *': getter((o, name) => name.split('.').reduce((x, n) => attr(x, n), o)),
    'methodcaller 1 * kw'(name, ...a) {
      const kw = lastKw(a) || new Map()
      return (o) => C.callMethodKw(o, name, a, kw)
    },
  },
  {},
  'matmul imatmul iconcat length_hint is_none is_not_none call',
)

// ---------- string, sys, typing and small ones ----------
const lower = 'abcdefghijklmnopqrstuvwxyz'
module(
  'string',
  { 'capwords 1 2': (s, sep = null) => s.$split(sep).map((w) => w.$capitalize()).join(sep ?? ' ') },
  {
    ascii_lowercase: lower,
    ascii_uppercase: lower.toUpperCase(),
    ascii_letters: lower + lower.toUpperCase(),
    digits: '0123456789',
    hexdigits: '0123456789abcdefABCDEF',
    octdigits: '01234567',
    punctuation: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
    whitespace: ' \t\n\r\v\f',
    printable: '0123456789' + lower + lower.toUpperCase() + '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~ \t\n\r\v\f',
  },
  'Formatter Template',
)
let recursion = 1000
const stream = new Module('stdout', {
  write: Object.assign((s) => (B.print(s, new KW(new Map([['end', '']]))), len(s)), { bi: true }),
  flush: Object.assign(() => null, { bi: true }),
})
hide(stream, 'std$', true)
module(
  'sys',
  {
    'setrecursionlimit 1'(n) {
      recursion = idx(n)
      if (recursion < 1) throw valueError('recursion limit must be greater or equal than 1')
      return null
    },
    'getrecursionlimit 0': () => recursion,
    'getsizeof 1 2': () => {
      throw unsupported('sys.getsizeof isn’t supported here')
    },
    'exit 0 1': B.exit,
    'intern 1': (s) => s,
    'set_int_max_str_digits 1': () => null,
  },
  { maxsize: 9223372036854775807n, stdout: stream, stderr: stream, version_info: new Tuple([3, 15, 0]), version: '3.15 (Local Waypoint)', argv: [''], platform: 'browser', modules: new Dict() },
  'stdin path exc_info byteorder float_info getrefcount int_info',
)
class Hint {
  constructor(name) {
    this.name = name
    this.typing$ = true
  }
  repr$() {
    return 'typing.' + this.name
  }
  item$() {
    return this
  }
  op$() {
    return this
  }
  rop$() {
    return this
  }
}
hide(Hint.prototype, 'typing$', true)
const hints = {}
for (const n of 'Any Union Optional Literal ClassVar Final Annotated Self Never NoReturn Type TypeAlias Concatenate Required NotRequired LiteralString Text AnyStr'.split(' ')) hints[n] = new Hint(n)
for (const n of ['Protocol', 'Generic']) {
  hints[n] = new Hint(n)
  hide(hints[n], 'skip$', true)
}
for (const [n, t] of Object.entries({ List: 'list', Dict: 'dict', Set: 'set', FrozenSet: 'frozenset', Tuple: 'tuple', DefaultDict: 'defaultdict', OrderedDict: 'OrderedDict', Counter: 'Counter', Deque: 'deque' }))
  hints[n] = T[t]
for (const n of ['Iterable', 'Iterator', 'Generator', 'Callable', 'Hashable', 'Sized', 'Container', 'Collection', 'Sequence', 'MutableSequence', 'Mapping', 'MutableMapping', 'MutableSet']) hints[n] = abc[n]
hints.AbstractSet = abc.Set
const typeVar = (name) => new Hint(name)
module(
  'typing',
  {
    'TypeVar 1 * kw': typeVar,
    'ParamSpec 1 * kw': typeVar,
    'NewType 2': () => (v) => v,
    'cast 2': (t, v) => v,
    'overload 1': (f) => f,
    'final 1': (f) => f,
    'override 1': (f) => f,
    'runtime_checkable 1': (f) => f,
    'no_type_check 1': (f) => f,
    'get_type_hints 1': () => new Dict(),
  },
  hints,
  'TypedDict SupportsInt SupportsFloat SupportsIndex SupportsAbs ForwardRef get_args get_origin TYPE_CHECKING assert_never Awaitable Coroutine IO Pattern Match',
)
modules.typing.$TYPE_CHECKING = false
modules.typing.$NamedTuple = Object.assign((name, fields) => named(name, Array.from(it(fields), (f) => f.a[0]), []), { bi: true, cname: 'NamedTuple' })
const NamedBase = C.cls(function () {}, function () {}, 'NamedTuple', 'NamedTuple', [])
NamedBase.factory$ = 'named'
modules.typing.$NamedTuple.asBase$ = NamedBase
module('__future__', {}, { annotations: null, division: null, print_function: null })
const later = (f) => (...a) => f(...a)
module('time', {
  'time 0': () => flt(Date.now() / 1000),
  'perf_counter 0': () => flt((globalThis.performance?.now() ?? Date.now()) / 1000),
  'monotonic 0': () => flt((globalThis.performance?.now() ?? Date.now()) / 1000),
  'process_time 0': () => flt((globalThis.performance?.now() ?? Date.now()) / 1000),
  'time_ns 0': () => norm(BigInt(Date.now()) * 1000000n),
  'perf_counter_ns 0': () => Math.round((globalThis.performance?.now() ?? Date.now()) * 1e6),
}, {}, 'sleep strftime localtime gmtime ctime mktime')
void later

// ---------- abc ----------
const abstract = (f) => {
  f.abstract = true
  return f
}
const ABC = C.cls(function () {}, function () {}, 'ABC', 'ABC', [])
ABC.abc$ = true
ABC.ns = {}
ABC.names = []
module('abc', { 'abstractmethod 1': abstract, 'abstractproperty 1': (f) => abstract(C.property(f)) }, { ABC, ABCMeta: T.ABCMeta }, 'abstractclassmethod abstractstaticmethod get_cache_token update_abstractmethods')

// ---------- copy ----------
function copy(v) {
  if (v?.$__copy__) return v.$__copy__()
  if (Array.isArray(v)) {
    const a = v.slice()
    return v.cls.user ? Object.assign(Object.setPrototypeOf(a, Object.getPrototypeOf(v)), v) : a
  }
  if (v instanceof Dict) return keepClass(v, v.copy$())
  if (v instanceof C.PySet) return v instanceof C.FrozenSet ? v : keepClass(v, C.setOf(v))
  if (v instanceof Deque) return keepClass(v, v.fresh$(v.list()))
  if (v instanceof Obj && !(v instanceof Partial)) return clone(v, (x) => x)
  return v
}
const keepClass = (v, c) => {
  if (!v.cls.user) return c
  const o = Object.create(Object.getPrototypeOf(v))
  return Object.assign(o, v, c)
}
function clone(v, f) {
  const o = Object.create(Object.getPrototypeOf(v))
  for (const k of Object.keys(v)) o[k] = k[0] === '$' ? f(v[k]) : v[k]
  return o
}
function deepcopy(v, seen = new Map()) {
  if (seen instanceof Dict) seen = seen.js$ ?? new Map()
  if (v === null || typeof v !== 'object' || v instanceof Float || v instanceof Module) return v
  if (seen.has(v)) return seen.get(v)
  const done = (c) => {
    seen.set(v, c)
    return c
  }
  if (v.$__deepcopy__) {
    const d = new Dict()
    d.js$ = seen
    return done(v.$__deepcopy__(d))
  }
  if (Array.isArray(v)) {
    const out = done(v.cls.user ? Object.assign(Object.setPrototypeOf([], Object.getPrototypeOf(v))) : [])
    for (const x of v) out.push(deepcopy(x, seen))
    if (v.cls.user) for (const k of Object.keys(v)) if (k[0] === '$') out[k] = deepcopy(v[k], seen)
    return out
  }
  if (v instanceof Tuple) {
    const a = v.a.map((x) => deepcopy(x, seen))
    if (seen.has(v)) return seen.get(v)
    if (a.every((x, i) => x === v.a[i])) return v
    return done(v.cls.user ? Reflect.construct(Tuple, [a], v.cls.K) : new Tuple(a))
  }
  if (v instanceof Dict) {
    const d = done(v.cls.user ? Object.assign(Object.create(Object.getPrototypeOf(v)), v, { m: new Map(), o: null }) : v.fresh$())
    for (const [k, x] of v.entries()) d.put(deepcopy(k, seen), deepcopy(x, seen))
    if (v.cls.user) for (const k of Object.keys(v)) if (k[0] === '$') d[k] = deepcopy(v[k], seen)
    return d
  }
  if (v instanceof C.PySet) return done(keepClass(v, C.setOf(Array.from(v, (x) => deepcopy(x, seen)), v instanceof C.FrozenSet ? C.FrozenSet : C.PySet)))
  if (v instanceof Deque) {
    const d = done(keepClass(v, v.fresh$([])))
    for (const x of v.list()) d.push(deepcopy(x, seen))
    return d
  }
  if (v instanceof Obj) {
    if (v.cls.enum$) return v
    const o = done(Object.create(Object.getPrototypeOf(v)))
    for (const k of Object.keys(v)) o[k] = k[0] === '$' ? deepcopy(v[k], seen) : v[k]
    return o
  }
  if (v instanceof Iter || v instanceof C.Gen) throw typeError(`cannot pickle '${nameOf(v)}' object`)
  return v
}
module('copy', { 'copy 1': copy, 'deepcopy 1 2': deepcopy, 'replace 1 1 kw': (o, kw) => o.$__replace__(kw) }, {})

// ---------- random (the Mersenne Twister, so a seed gives the same numbers as in CPython) ----------
class Twister {
  constructor(seed) {
    this.mt = new Uint32Array(624)
    this.seed(seed)
  }
  start(s) {
    const { mt } = this
    mt[0] = s
    for (let i = 1; i < 624; i++) mt[i] = Math.imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i
    this.i = 624
  }
  seed(n) {
    const keys = []
    for (let x = n < 0n ? -n : n; x || !keys.length; x >>= 32n) keys.push(Number(x & 0xffffffffn))
    this.start(19650218)
    const { mt } = this
    let i = 1
    let j = 0
    for (let k = Math.max(624, keys.length); k; k--) {
      mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + keys[j] + j
      if (++i >= 624) {
        mt[0] = mt[623]
        i = 1
      }
      if (++j >= keys.length) j = 0
    }
    for (let k = 623; k; k--) {
      mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i
      if (++i >= 624) {
        mt[0] = mt[623]
        i = 1
      }
    }
    mt[0] = 0x80000000
    this.next = null
  }
  word() {
    const { mt } = this
    if (this.i >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff)
        mt[k] = mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)
      }
      this.i = 0
    }
    let y = mt[this.i++]
    y ^= y >>> 11
    y ^= (y << 7) & 0x9d2c5680
    y ^= (y << 15) & 0xefc60000
    return (y ^ (y >>> 18)) >>> 0
  }
  random() {
    const a = this.word() >>> 5
    const b = this.word() >>> 6
    return (a * 67108864 + b) / 9007199254740992
  }
  bits(k) {
    if (k <= 32) return k ? this.word() >>> (32 - k) : 0
    let out = 0n
    for (let at = 0n; k > 0; k -= 32, at += 32n) {
      let w = this.word()
      if (k < 32) w >>>= 32 - k
      out |= BigInt(w) << at
    }
    return norm(out)
  }
  below(n) {
    const k = n.toString(2).length
    let r = this.bits(k)
    while (r >= n) r = this.bits(k)
    return r
  }
}
const randomSeed = () => {
  const a = new Uint32Array(2)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(a)
  else a[0] = Date.now()
  return (BigInt(a[0]) << 32n) | BigInt(a[1])
}
class Random {
  constructor() {
    this.t = new Twister(randomSeed())
  }
}
const randomTable = (get) => {
  const range = (a, b, step = 1) => {
    if (b === undefined) {
      b = a
      a = 0
    }
    ;[a, b, step] = [whole(a), whole(b), whole(step)]
    const n = step > 0 ? C.floordiv(C.sub(C.add(b, step), C.add(a, 1)), step) : C.floordiv(C.add(C.sub(C.add(b, step), a), 1), step)
    if (!step) throw valueError('zero step for randrange()')
    if (n <= 0) throw valueError(`empty range in randrange(${a}, ${b}${step === 1 ? '' : ', ' + step})`)
    return C.add(a, C.mul(step, get().below(n)))
  }
  const pick = (a) => {
    const n = len(a)
    if (!n) throw err('IndexError', 'Cannot choose from an empty sequence')
    return getitem(a, get().below(n))
  }
  return {
    'seed 0 1'(v = null) {
      if (isFloat(v) || typeof v === 'string') throw unsupported('random.seed needs a whole number here')
      get().seed(v === null ? randomSeed() : big(whole(v)))
      return null
    },
    'random 0': () => flt(get().random()),
    'randint 2'(a, b) {
      ;[a, b] = [whole(a), whole(b)]
      if (b < a) throw valueError(`empty range in randint(${a}, ${b})`)
      return range(a, C.add(b, 1))
    },
    'randrange 1 3': range,
    'getrandbits 1': (k) => get().bits(idx(k)),
    'choice 1': pick,
    'uniform 2': (a, b) => add(a, C.mul(C.sub(b, a), flt(get().random()))),
    'shuffle 1'(a) {
      for (let i = len(a) - 1; i > 0; i--) {
        const j = get().below(i + 1)
        const x = getitem(a, i)
        setitem(a, i, getitem(a, j))
        setitem(a, j, x)
      }
      return null
    },
    'sample 2 2 population k'(a, k) {
      if (a instanceof C.PySet || a instanceof Dict) throw typeError('Population must be a sequence.  For dicts or sets, use sorted(d).')
      const n = len(a)
      k = idx(k)
      if (k < 0 || k > n) throw valueError('Sample larger than population or is negative')
      let size = 21
      if (k > 5) size += 4 ** Math.ceil(Math.log(k * 3) / Math.log(4))
      const out = []
      if (n <= size) {
        const pool = [...it(a)]
        for (let i = 0; i < k; i++) {
          const j = get().below(n - i)
          out.push(pool[j])
          pool[j] = pool[n - i - 1]
        }
      } else {
        const seen = new Set()
        for (let i = 0; i < k; i++) {
          let j = get().below(n)
          while (seen.has(j)) j = get().below(n)
          seen.add(j)
          out.push(getitem(a, j))
        }
      }
      return out
    },
    'choices 1 2 kw'(a, ...more) {
      const kw = lastKw(more)
      const o = options('choices', kw, { weights: more[0] ?? null, cum_weights: null, k: 1 })
      const n = len(a)
      const k = idx(o.k)
      if (o.weights === null && o.cum_weights === null) {
        if (!n && k) throw err('IndexError', 'Cannot choose from an empty sequence')
        return Array.from({ length: k }, () => getitem(a, Math.floor(get().random() * n)))
      }
      const sums = o.cum_weights === null ? [...modules.itertools.$accumulate(o.weights)] : [...it(o.cum_weights)]
      if (sums.length !== n) throw valueError('The number of weights does not match the population')
      const total = toFloat(sums[n - 1])
      if (total <= 0) throw valueError('Total of weights must be greater than zero')
      return Array.from({ length: k }, () => getitem(a, bisect(true)(sums, get().random() * total, 0, n - 1)))
    },
    'gauss 0 2 mu sigma'(mu = new Float(0), sigma = new Float(1)) {
      const t = get()
      let z = t.next
      t.next = null
      if (z === null || z === undefined) {
        const x = t.random() * 2 * Math.PI
        const g = Math.sqrt(-2 * Math.log(1 - t.random()))
        z = Math.cos(x) * g
        t.next = Math.sin(x) * g
      }
      return add(mu, C.mul(flt(z), sigma))
    },
  }
}
let shared
const twister = () => (shared ??= new Twister(randomSeed()))
module('random', randomTable(twister), {}, 'SystemRandom betavariate binomialvariate expovariate gammavariate getstate setstate lognormvariate normalvariate paretovariate randbytes triangular vonmisesvariate weibullvariate')
defineType('Random', (seed = null) => {
  const r = new Random()
  if (seed !== null) r.t.seed(big(whole(seed)))
  return r
}, Random)
modules.random.$Random = T.Random
{
  const names = randomTable(() => null)
  for (const spec in names)
    methods(Random.prototype, 'Random', {
      [spec](...a) {
        return randomTable(() => this.t)[spec](...a)
      },
    })
}

// ---------- re (the patterns that JavaScript reads the same way) ----------
function pattern(p, flags) {
  if (p instanceof Pattern) return p
  if (typeof p !== 'string') throw typeError('first argument must be string or compiled pattern')
  let f = 'du'
  let s = p
  const inline = /^\(\?([aimsux]+)\)/.exec(s)
  if (inline) {
    s = s.slice(inline[0].length)
    for (const c of inline[1]) flags |= { i: 2, m: 8, s: 16, x: 64 }[c] || 0
  }
  if (flags & 2) f += 'i'
  if (flags & 8) f += 'm'
  if (flags & 16) f += 's'
  if (flags & 64) throw unsupported('re.VERBOSE isn’t supported here')
  if (/\(\?\(|\(\?>|[*+?}]\+/.test(s.replace(/\\./g, '').replace(/\[[^\]]*\]/g, ''))) throw unsupported('this regular expression isn’t supported here')
  let out = ''
  let inside = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\') {
      const d = s[++i]
      if (d === undefined) throw err(PatternError, `bad escape (end of pattern) at position ${i - 1}`)
      if (d === 'A') out += '(?<![\\s\\S])'
      else if (d === 'Z' || d === 'z') out += '(?![\\s\\S])'
      else if (d === 'd') out += '\\p{Nd}'
      else if (d === 'D') out += '\\P{Nd}'
      else if (d === 'w') out += inside ? '\\p{L}\\p{N}_' : '[\\p{L}\\p{N}_]'
      else if (d === 'W') {
        if (inside) throw unsupported('\\W inside [ ] isn’t supported here')
        out += '[^\\p{L}\\p{N}_]'
      } else if (/[bBsSnrtfv0-9]/.test(d) || d === 'x' || d === 'u') out += '\\' + d
      else if (/[a-zA-Z]/.test(d)) throw err(PatternError, `bad escape \\${d} at position ${i - 1}`)
      else if (/[\^$\\.*+?()[\]{}|/]/.test(d) || (d === '-' && inside)) out += '\\' + d
      else out += d
    } else if (c === '[' && !inside) {
      inside = true
      out += c
      if (s[i + 1] === '^') out += s[++i]
      if (s[i + 1] === ']') {
        out += '\\]'
        i++
      }
    } else if (c === '[') out += '\\['
    else if (c === ']' && inside) {
      inside = false
      out += c
    } else if (inside && /[(){}/|]/.test(c)) out += '\\' + c
    else if (c === '(' && s.startsWith('(?P<', i)) {
      out += '(?<'
      i += 3
    } else if (c === '(' && s.startsWith('(?P=', i)) {
      const end = s.indexOf(')', i)
      out += `\\k<${s.slice(i + 4, end)}>`
      i = end
    } else if (c === '$' && !inside && !(flags & 8)) out += '(?=\\n?(?![\\s\\S]))'
    else if (c === '{' && !/^\{(\d+(,\d*)?|,\d+)\}/.test(s.slice(i))) out += '\\{'
    else if (c === '{' && s[i + 1] === ',') out += '{0'
    else if (c === '}' && !/\{\d*,?\d*$/.test(s.slice(0, i))) out += '\\}'
    else if (c === ']') out += '\\]'
    else out += c
  }
  let re
  try {
    re = new RegExp(out, f + 'g')
  } catch (e) {
    throw err(PatternError, String(e.message).replace(/^Invalid regular expression: .*: /, ''))
  }
  const x = new Pattern()
  x.re = re
  x.$pattern = p
  x.$flags = flags | 32
  x.$groups = new RegExp(out + '|', f).exec('').length - 1
  return x
}
class Pattern {
  repr$() {
    return `re.compile(${repr(this.$pattern)})`
  }
}
class Match {
  repr$() {
    return `<re.Match object; span=(${this.r.index}, ${this.r.index + this.r[0].length}), match=${repr(this.r[0])}>`
  }
  at(g) {
    if (typeof g === 'string') {
      if (!this.r.groups || !(g in this.r.groups)) throw err('IndexError', 'no such group')
      return this.r.groups[g] ?? null
    }
    if (g < 0 || g >= this.r.length) throw err('IndexError', 'no such group')
    return this.r[g] ?? null
  }
  span(g) {
    const s = typeof g === 'string' ? this.r.indices.groups[g] : this.r.indices[g]
    if (g > this.r.length - 1) throw err('IndexError', 'no such group')
    return s ? [...s] : [-1, -1]
  }
  item$(g) {
    return this.at(g)
  }
}
defineType('Pattern', () => null, Pattern)
defineType('Match', () => null, Match)
T.Pattern.from$ = T.Match.from$ = 're'
const matched = (r) => {
  if (!r) return null
  const m = new Match()
  m.r = r
  m.$string = r.input
  return m
}
methods(Match.prototype, 'Match', {
  'group 0 *'(...g) {
    if (!g.length) return this.r[0]
    return g.length === 1 ? this.at(g[0]) : new Tuple(g.map((x) => this.at(x)))
  },
  'groups 0 1': function (or = null) {
    return new Tuple([...this.r].slice(1).map((x) => x ?? or))
  },
  'groupdict 0'() {
    return dictOf(Object.entries(this.r.groups || {}).map(([k, v]) => [k, v ?? null]))
  },
  'start 0 1'(g = 0) {
    return this.span(g)[0]
  },
  'end 0 1'(g = 0) {
    return this.span(g)[1]
  },
  'span 0 1'(g = 0) {
    return new Tuple(this.span(g))
  },
})
const subject = (s) => {
  if (typeof s !== 'string') throw typeError(`expected string or bytes-like object, got '${nameOf(s)}'`)
  return s
}
const group = (r) => (r.length === 1 ? r[0] : r.length === 2 ? r[1] ?? '' : new Tuple([...r].slice(1).map((x) => x ?? '')))
function first(p, s, how) {
  subject(s)
  const source = how === 'full' ? `(?:${p.re.source})(?![\\s\\S])` : p.re.source
  const re = new RegExp(source, p.re.flags.replace('g', how ? 'y' : 'g'))
  return matched(re.exec(s))
}
function substitute(p, by, s, n = 0) {
  subject(s)
  let count = 0
  let last = 0
  let out = ''
  for (const r of s.matchAll(p.re)) {
    if (n && count >= n) break
    count++
    out += s.slice(last, r.index)
    if (typeof by === 'string')
      out += by.replace(/\\(?:g<([^>]+)>|(\d{1,2})|([\s\S]))/g, (all, name, number, c) => {
        if (c !== undefined) {
          const e = { n: '\n', t: '\t', r: '\r', '\\': '\\' }[c]
          if (e === undefined) {
            if (/[a-zA-Z]/.test(c)) throw err(PatternError, `bad escape \\${c} at position 0`)
            return all
          }
          return e
        }
        const g = number ?? name
        const v = /^\d+$/.test(g) ? r[+g] : r.groups?.[g]
        if (/^\d+$/.test(g) && +g >= r.length) throw err(PatternError, `invalid group reference ${g} at position 1`)
        return v ?? ''
      })
    else out += callable(by)(matched(r))
    last = r.index + r[0].length
  }
  return [out + s.slice(last), count]
}
const reTable = {
  'search 2 3 string': (p, s) => first(p, s, ''),
  'match 2 3 string': (p, s) => first(p, s, 'start'),
  'fullmatch 2 3 string': (p, s) => first(p, s, 'full'),
  'findall 2 3 string': (p, s) => Array.from(subject(s).matchAll(p.re), group),
  'finditer 2 3 string': (p, s) => iter(Array.from(subject(s).matchAll(p.re), matched)),
  'split 2 4 string maxsplit'(p, s, n = 0) {
    subject(s)
    const out = []
    let last = 0
    for (const r of s.matchAll(p.re)) {
      if (n && out.length >= n * (1 + r.length - 1)) break
      out.push(s.slice(last, r.index), ...[...r].slice(1).map((x) => x ?? null))
      last = r.index + r[0].length
    }
    return [...out, s.slice(last)]
  },
  'sub 3 5 repl string count': (p, by, s, n) => substitute(p, by, s, n)[0],
  'subn 3 5 repl string count': (p, by, s, n) => new Tuple(substitute(p, by, s, n)),
}
const PatternError = C.done(C.cls(function () {}, function () {}, 'PatternError', 'PatternError', [T.Exception]))
PatternError.from$ = 're'
const reFunctions = {}
for (const spec in reTable) {
  const f = reTable[spec]
  const [name, min, max, ...names] = spec.split(' ')
  reFunctions[`${name} ${min} ${max} pattern ${names.join(' ')} flags`] = (p, ...a) => {
    const flags = a.length > names.length ? a.pop() : 0
    return f(pattern(p, flags ?? 0), ...a)
  }
  methods(Pattern.prototype, 'Pattern', {
    [`${name} ${min - 1} ${max - 2} ${names.join(' ')}`](...a) {
      return f(this, ...a)
    },
  })
}
module(
  're',
  { ...reFunctions, 'compile 1 2 pattern flags': (p, flags = 0) => pattern(p, flags), 'escape 1': (s) => s.replace(/[\s()[\]{}?*+\-|^$\\.&~#]/g, '\\$&'), 'purge 0': () => null },
  { I: 2, IGNORECASE: 2, M: 8, MULTILINE: 8, S: 16, DOTALL: 16, A: 256, ASCII: 256, X: 64, VERBOSE: 64, error: PatternError, PatternError, Pattern: T.Pattern, Match: T.Match },
  'template Scanner',
)

// ---------- dataclasses ----------
const MISSING = new (class MISSING_TYPE {})()
class Field {
  constructor(o) {
    Object.assign(this, o)
  }
}
const HashError = 'cannot use'
void HashError
T.FrozenInstanceError = C.done(C.cls(function () {}, function () {}, 'FrozenInstanceError', 'FrozenInstanceError', [T.AttributeError]))
function dataclass(X, o) {
  const fields = new Map()
  for (const b of [...X.mro].reverse()) for (const f of b.fields$?.values() || []) if (b !== X) fields.set(f.name, f)
  const mine = new Map()
  for (const { name, kind } of X.notes) {
    if (kind === 'ClassVar') continue
    const v = X.ns[name]
    let f
    if (v instanceof Field) {
      f = new Field({ ...v, name })
      if (f.default === MISSING) {
        delete X.proto['$' + name]
      } else C.put(X, name, f.default)
    } else f = new Field({ name, default: v === undefined ? MISSING : v, factory: MISSING, init: true, repr: true, compare: true, hash: null, kw: o.kw_only })
    if (f.default !== MISSING && (Array.isArray(f.default) || f.default?.unhashable$))
      throw valueError(`mutable default <class '${nameOf(f.default)}'> for field ${name} is not allowed: use default_factory`)
    mine.set(name, f)
    fields.set(name, f)
  }
  X.fields$ = fields
  const all = [...fields.values()]
  const inits = all.filter((f) => f.init)
  const names = inits.filter((f) => !f.kw)
  const only = inits.filter((f) => f.kw)
  let seen
  for (const f of names) {
    const has = f.default !== MISSING || f.factory !== MISSING
    if (has) seen = f.name
    else if (seen) throw typeError(`non-default argument '${f.name}' follows default argument '${seen}'`)
  }
  const has = (k) => k in X.ns
  const post = Boolean(X.proto.$__post_init__)
  if (o.init && !has('__init__')) {
    const values = names.filter((f) => f.default !== MISSING || f.factory !== MISSING).map((f) => (f.factory !== MISSING ? MISSING : f.default))
    values.only = Object.fromEntries(only.filter((f) => f.default !== MISSING || f.factory !== MISSING).map((f) => [f.name, f.factory !== MISSING ? MISSING : f.default]))
    const meta = {
      name: '__init__',
      qual: X.qual + '.__init__',
      names: ['self', ...names.map((f) => f.name)],
      defaults: values.length,
      only: only.map((f) => f.name),
      self: true,
    }
    const order = [...names, ...only]
    const rest = all.filter((f) => !f.init)
    const init = function (...a) {
      if (a.length !== order.length || only.length || a[a.length - 1] instanceof KW) a = bind(meta, values, a)
      for (let i = 0; i < order.length; i++) {
        const v = a[i]
        this['$' + order[i].name] = v === MISSING || v === undefined ? (order[i].factory !== MISSING ? callable(order[i].factory)() : order[i].default) : v
      }
      for (const f of rest) if (f.factory !== MISSING) this['$' + f.name] = callable(f.factory)()
      if (post) this.$__post_init__()
      return null
    }
    // bind already ran for keyword calls
    C.put(X, '__init__', Object.assign(init, { self: true, meta: { ...meta, only: [], extra: null, rest: null, dc: true }, kw: true, cname: '__init__', wrap$: true }))
  }
  const list = (o, k) => new Tuple(all.filter((f) => f[k]).map((f) => o['$' + f.name] ?? attr(o, f.name)))
  const add = (k, f) => C.put(X, k, Object.assign(f, { self: true, cname: k }))
  if (o.repr && !has('__repr__'))
    add('__repr__', function () {
      return nested(this, () => `${this.cls.qual}(${all.filter((f) => f.repr).map((f) => f.name + '=' + repr(attr(this, f.name))).join(', ')})`, '...')
    })
  if (o.eq && !has('__eq__')) {
    add('__eq__', function (b) {
      if (this === b) return true
      if (b === null || typeof b !== 'object' || b.cls !== this.cls) return C.NotImplemented
      return C.same(list(this, 'compare'), list(b, 'compare'))
    })
  }
  if (o.order)
    for (const [k, f] of [['__lt__', C.lt], ['__le__', C.le], ['__gt__', C.gt], ['__ge__', C.ge]]) {
      if (has(k)) throw typeError(`Cannot overwrite attribute ${k} in class ${X.cname}. Consider using functools.total_ordering`)
      add(k, function (b) {
        return b?.cls === this.cls ? f(list(this, 'compare'), list(b, 'compare')) : C.NotImplemented
      })
    }
  if (o.eq && !has('__hash__')) {
    if (o.frozen || o.unsafe_hash)
      add('__hash__', function () {
        return B.hash(new Tuple(all.filter((f) => (f.hash === null ? f.compare : truthy(f.hash))).map((f) => attr(this, f.name))))
      })
    else hide(X.proto, '$__hash__', null)
  }
  hide(X.proto, '$__match_args__', new Tuple(names.map((f) => f.name)))
  if (o.frozen) {
    hide(X.proto, 'frozen$', true)
    hide(X.proto, 'ok$', false)
  }
  return X
}
const dcOptions = { init: true, repr: true, eq: true, order: false, unsafe_hash: false, frozen: false, match_args: true, kw_only: false, slots: false, weakref_slot: false }
const fieldsOf = (v) => {
  const X = typeof v === 'function' ? v : v?.cls
  if (!X?.fields$) throw typeError('must be called with a dataclass type or instance')
  return X.fields$
}
const asValue = (v, dict) => {
  if (v?.cls?.fields$ && typeof v === 'object') return dict([...v.cls.fields$.keys()].map((k) => [k, asValue(attr(v, k), dict)]))
  if (Array.isArray(v)) return v.map((x) => asValue(x, dict))
  if (v instanceof Tuple) return new Tuple(v.a.map((x) => asValue(x, dict)))
  if (v instanceof Dict) return dictOf([...v.entries()].map(([k, x]) => [asValue(k, dict), asValue(x, dict)]))
  return deepcopy(v)
}
module(
  'dataclasses',
  {
    'dataclass 0 1 kw'(...a) {
      const kw = lastKw(a)
      const o = options('dataclass', kw, dcOptions)
      for (const k in o) o[k] = truthy(o[k])
      return a[0] ? dataclass(a[0], o) : (X) => dataclass(X, o)
    },
    'field 0 0 kw'(kw) {
      const o = options('field', kw instanceof KW ? kw.m : null, { default: MISSING, default_factory: MISSING, init: true, repr: true, compare: true, hash: null, kw_only: false, metadata: null })
      if (o.default !== MISSING && o.default_factory !== MISSING) throw valueError('cannot specify both default and default_factory')
      return new Field({ default: o.default, factory: o.default_factory, init: truthy(o.init), repr: truthy(o.repr), compare: truthy(o.compare), hash: o.hash, kw: truthy(o.kw_only) })
    },
    'asdict 1'(v) {
      fieldsOf(v)
      return asValue(v, dictOf)
    },
    'astuple 1'(v) {
      fieldsOf(v)
      return asValue(v, (p) => new Tuple(p.map((x) => x[1])))
    },
    'is_dataclass 1': (v) => Boolean((typeof v === 'function' ? v : v?.cls)?.fields$),
    'fields 1': (v) => new Tuple([...fieldsOf(v).values()].map((f) => new Module('field', { name: f.name, default: f.default }))),
    'replace 1 1 kw'(v, kw) {
      const all = new Map([...fieldsOf(v).values()].filter((f) => f.init).map((f) => [f.name, attr(v, f.name)]))
      for (const [k, x] of kw instanceof KW ? kw.m : []) all.set(k, x)
      return callKw(v.cls, [], all)
    },
  },
  { MISSING, FrozenInstanceError: T.FrozenInstanceError },
  'InitVar KW_ONLY make_dataclass Field',
)

// ---------- enum ----------
const Auto = class {}
const enumBase = (name, more) => {
  const X = C.cls(function () {}, function () {}, name, name, [])
  X.enum$ = more
  X.ns = {}
  X.names = []
  return X
}
const Enum = enumBase('Enum', { int: false })
const IntEnum = enumBase('IntEnum', { int: true })
const StrEnum = enumBase('StrEnum', { text: true })
const unmixed = (m) => () => {
  throw unsupported(m)
}
C.onEnum((X) => {
  const members = (X.members$ = new Map())
  const values = new Map()
  let last = 0
  const G = (...a) => {
    if (a.length !== 1) throw typeError(`${X.cname}() needs exactly one value here`)
    const [v] = a
    if (v?.cls === G) return v
    for (const [x, e] of values) if (same(x, v)) return e
    if (X.proto.$_missing_) {
      const r = attr(G, '_missing_')(v)
      if (r !== null) return r
    }
    throw valueError(`${repr(v)} is not a valid ${X.qual}`)
  }
  for (const k of Object.keys(X)) G[k] = X[k]
  hide(G.proto, 'cls', G)
  G.mro = [G, ...X.mro.slice(1)]
  X.real = G
  for (const k of X.names) {
    let v = X.ns[k]
    if (typeof v === 'function' || /^_/.test(k)) {
      C.put(G, k, v)
      continue
    }
    if (v instanceof Auto) v = X.enum$.text ? k.toLowerCase() : last + 1
    if (typeof v === 'number') last = Math.max(last, v)
    let e
    for (const [x, m] of values) if (same(x, v)) e = m
    if (!e) {
      e = Object.create(G.proto)
      e.$value = e.$_value_ = v
      e.$name = e.$_name_ = k
      if (G.proto.$__init__ && X.ns.__init__) e.$__init__(...(v instanceof Tuple ? v.a : [v]))
      values.set(v, e)
    }
    members.set(k, e)
    hide(G.proto, '$' + k, e)
  }
  const add = (k, f) => {
    if (!(k in X.ns)) hide(G.proto, k.startsWith('$') ? k : k, f)
  }
  const { enum$: kind } = X
  if (!X.names.includes('__str__'))
    add('str$', function () {
      return kind.int ? String(this.$value) : kind.text ? this.$value : `${X.cname}.${this.$name}`
    })
  add('repr$', function () {
    return `<${X.cname}.${this.$name}: ${repr(this.$value)}>`
  })
  if (kind.int || kind.text) {
    const plain = (v) => (v?.cls?.enum$ ? v.$value : v)
    const as = (k, f) => hide(G.proto, '$' + k, Object.assign(function (b) { return f(this.$value, plain(b)) }, { self: true, bi: true, cname: k }))
    as('__eq__', (a, b) => C.eq(a, b))
    as('__lt__', C.lt)
    as('__le__', C.le)
    as('__gt__', C.gt)
    as('__ge__', C.ge)
    as('__add__', C.add)
    as('__radd__', (a, b) => C.add(b, a))
    if (kind.int) {
      for (const [k, s] of Object.entries(signs)) {
        as(`__${k.replace('_', '')}__`, op(s))
        as(`__r${k.replace('_', '')}__`, (a, b) => operate(s, b, a))
      }
      as('__index__', (a) => a)
      as('__int__', (a) => a)
      as('__float__', (a) => flt(toFloat(a)))
      as('__bool__', (a) => a !== 0)
    } else for (const k of ['__len__', '__iter__', '__contains__', '__getitem__']) as(k, unmixed(`${k} of a StrEnum isn’t supported here. Use .value.`))
    hide(G.proto, '$__hash__', undefined)
    hide(G.proto, 'key$', function () {
      return key(this.$value)
    })
  }
  if (X.ns.__eq__ && !X.ns.__hash__) hide(G.proto, '$__hash__', null)
  return G
})
module('enum', { 'auto 0': () => new Auto(), 'unique 1': (X) => X }, { Enum, IntEnum, StrEnum }, 'Flag IntFlag EnumMeta EnumType member nonmember verify CONTINUOUS')

// typing.NamedTuple as a base class
export function finishNamed(X) {
  const fields = X.notes.map((n) => n.name)
  const defaults = fields.filter((f) => f in X.ns).map((f) => X.ns[f])
  const N = named(X.cname, fields, defaults)
  for (const k of Object.keys(X.ns)) if (!fields.includes(k)) C.put(N, k, X.ns[k])
  N.user = true
  N.names = Object.keys(X.ns)
  N.ns = X.ns
  return N
}

const known =
  'argparse array ast asyncio base64 calendar cmath cProfile concurrent csv ctypes datetime decimal difflib email fractions gc getpass glob graphlib gzip hashlib hmac html http inspect io ipaddress json logging multiprocessing numbers os pathlib pickle platform pprint queue secrets select shelve signal socket sqlite3 statistics struct subprocess tempfile textwrap threading timeit traceback types unicodedata unittest urllib uuid warnings weakref xml zlib zoneinfo'.split(
    ' ',
  )
export function load(name) {
  const m = modules[name]
  if (m) return m
  if (known.includes(name.split('.')[0]) || modules[name.split('.')[0]])
    throw err('ImportError', `the module '${name}' isn’t available here. These are: ${Object.keys(modules).filter((n) => n[0] !== '_').sort().join(', ')}`)
  const e = err('ModuleNotFoundError', `No module named '${name}'`)
  e.$name = name
  throw e
}
export function pull(name, what) {
  const m = load(name)
  const v = m['$' + what]
  if (v !== undefined) return v
  if (m.known$.includes(what)) throw err('ImportError', `${name}.${what} isn’t supported here`)
  throw err('ImportError', `cannot import name '${what}' from '${name}'`)
}
export const exportsOf = (name) => Object.keys(modules[name] || {}).filter((k) => /^\$[^_]/.test(k)).map((k) => k.slice(1))
void enumerate
void int
void max2
void reversed
void next
