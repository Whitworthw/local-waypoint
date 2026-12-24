// The parts of Python’s standard library that interview code uses.
import * as C from './python-core.js'
import * as M from './python-math.js'
import {
  B,
  big,
  enumerate,
  filter,
  functions,
  int,
  isFloat,
  lastKw,
  map,
  max2,
  options,
  reversed,
  sortList,
  sum,
  truncate,
  zip,
} from './python-lib.js'
import { methods } from './python-text.js'
import { translate } from './python-re.js'
import { install } from './python-data.js'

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
  listOf,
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
  state,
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
const hide = (o, k, value) =>
  Object.defineProperty(o, k, { value, writable: true, configurable: true, enumerable: false })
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
    if (size > 16000000) C.full()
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
    i = idx(i, (t) => `sequence index must be integer, not '${t}'`, true)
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
    return new Iter(iter(this.list().reverse()).next, 'collections._deque_reverse_iterator')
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
    for (const v of listOf(b)) this.push(v)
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
    max = idx(max, () => 'an integer is required')
    if (max < 0) throw valueError('maxlen must be non-negative')
  }
  this.max = max
  if (items !== undefined) for (const v of it(items)) this.push(v)
  return null
}
const init = (js, f, names) =>
  hide(
    js.prototype,
    '$__init__',
    Object.assign(
      f,
      { self: true, bi: true, cname: '__init__' },
      names === 'kw' ? { kw: true } : { names },
    ),
  )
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
deque.long$ = 'collections.deque'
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
    if (this.max !== null && this.n >= this.max)
      throw err('IndexError', 'deque already at its maximum size')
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
    if (f !== null && typeof f !== 'function' && !f?.$__call__)
      throw typeError('first argument must be callable or None')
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
defaultdict.long$ = 'collections.defaultdict'
T.OrderedDict.long$ = 'collections.OrderedDict'
hide(
  Dict.prototype,
  '$fromkeys',
  C.classMethod((c, keys, v = null) => {
    if (keys === undefined) throw typeError('fromkeys expected at least 1 argument, got 0')
    const d = callable(c)()
    for (const k of it(keys)) setitem(d, k, v)
    return d
  }),
)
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
    for (const k of new Set([...this.m.keys(), ...b.m.keys()]))
      if (!same(this.m.get(k) ?? 0, b.m.get(k) ?? 0)) return false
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
    const { depth } = state
    try {
      list = this.top()
    } catch {
      state.depth = depth
      list = [...this.entries()].map((e) => new Tuple(e))
    }
    return `${this.cls.cname}({${list.map((t) => repr(t.a[0]) + ': ' + repr(t.a[1])).join(', ')}})`
  }
}
const counted = (name, a) => {
  if (a.length > 1)
    throw typeError(
      `Counter.${name}() takes from 1 to 2 positional arguments but ${a.length + 1} were given`,
    )
}
function tally(c, src, kw, sign = 1) {
  const change = (k, n) => c.put(k, sign > 0 ? add(n, c.get(k) ?? 0) : C.sub(c.get(k) ?? 0, n))
  if (src === null) src = undefined
  if (src instanceof Dict) for (const [k, v] of [...src.entries()]) change(k, v)
  else if (src !== undefined) {
    const { m } = c
    if (sign > 0)
      for (const k of it(src)) {
        let h
        try {
          h = key(k)
        } catch (e) {
          throw e.unhashable ? typeError(`unhashable type: '${e.unhashable}'`) : e
        }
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
    counted('__init__', a)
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
T.Counter.$fromkeys = () => {
  throw err('NotImplementedError', 'Counter.fromkeys() is undefined.  Use Counter(iterable) instead.')
}

const fieldNames = (names) =>
  typeof names === 'string'
    ? names.replaceAll(',', ' ').split(/\s+/).filter(Boolean)
    : Array.from(listOf(names), str)
const reserved = new Set(
  'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(
    ' ',
  ),
)
function namedtuple(name, fields, ...more) {
  const kw = lastKw(more)
  const o = options('namedtuple', kw, { rename: false, defaults: null, module: null })
  fields = fieldNames(fields)
  const seen = new Set()
  const bad = (f) => !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(f) || reserved.has(f)
  if (truthy(o.rename))
    fields = fields.map((f, i) => {
      const odd = bad(f) || f[0] === '_' || seen.has(f)
      seen.add(f)
      return odd ? '_' + i : f
    })
  seen.clear()
  for (const f of truthy(o.rename) ? [] : fields) {
    if (reserved.has(f)) throw valueError(`Type names and field names cannot be a keyword: ${repr(f)}`)
    if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(f))
      throw valueError(`Type names and field names must be valid identifiers: ${repr(f)}`)
    if (f[0] === '_') throw valueError(`Field names cannot start with an underscore: ${repr(f)}`)
    if (seen.has(f)) throw valueError(`Encountered duplicate field name: ${repr(f)}`)
    seen.add(f)
  }
  const defaults = o.defaults === null ? [] : listOf(o.defaults)
  if (defaults.length > fields.length) throw typeError('Got more default values than field names')
  return named(name, fields, defaults)
}
function named(name, fields, defaults) {
  const K = function () {}
  const meta = {
    name: '__new__',
    qual: name + '.__new__',
    names: ['_cls', ...fields],
    defaults: defaults.length,
    only: [],
    self: true,
  }
  const X = (...a) => C.construct(X, a)
  C.cls(X, K, name, name, [T.tuple])
  X.nt$ = fields
  hide(
    X.proto,
    '$__new__',
    Object.assign(
      (cls, ...a) => {
        const t = Reflect.construct(Tuple, [[]], cls.K)
        t.a = bind(meta, defaults, a)
        return t
      },
      { kw: true, cname: '__new__', bi: true },
    ),
  )
  hide(
    X.proto,
    '$__init__',
    Object.assign(() => null, { kw: true, self: true, bi: true, silent: true }),
  )
  fields.forEach((f, i) =>
    Object.defineProperty(X.proto, '$' + f, {
      configurable: true,
      get() {
        return this.a ? this.a[i] : `_tuplegetter(${i}, 'Alias for field number ${i}')`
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
  hide(
    X.proto,
    '$_field_defaults',
    dictOf(fields.slice(fields.length - defaults.length).map((f, i) => [f, defaults[i]])),
  )
  hide(
    X.proto,
    '$_make',
    C.classMethod((c, items) => {
      const all = listOf(items)
      if (all.length !== fields.length)
        throw typeError(`Expected ${fields.length} arguments, got ${all.length}`)
      return c(...all)
    }),
  )
  hide(X.proto, '$__match_args__', new Tuple(fields))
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
// Used as a base class these are plain classes, and the methods of the class count.
const abstractBase = (name, needs, mixins = {}) => {
  const X = C.cls(
    function () {},
    function () {},
    name,
    name,
    [],
  )
  X.ns = {}
  X.names = []
  for (const k of needs) {
    const f = Object.assign(
      function () {
        return null
      },
      { abstract: true, self: true, cname: k },
    )
    X.ns[k] = f
    X.names.push(k)
    hide(X.proto, '$' + k, f)
  }
  for (const k in mixins)
    hide(X.proto, '$' + k, Object.assign(mixins[k], { self: true, bi: true, cname: k }))
  X.abc$ = true
  return X
}
const has = (k) => (v) => v !== null && v !== undefined && Boolean(attrs(v, k))
const attrs = (v, k) => attr(v, k, null)
const abc = {
  Iterable: typed(
    (v) =>
      typeof v === 'string' ||
      Array.isArray(v) ||
      Boolean(v?.[Symbol.iterator] && (!(v instanceof Obj) || v.$__iter__)),
  ),
  Iterator: typed((v) => v instanceof Iter || v instanceof C.Gen || Boolean(v?.$__next__)),
  Generator: typed((v) => v instanceof C.Gen),
  Callable: typed((v) => typeof v === 'function' || Boolean(v?.$__call__)),
  Hashable: typed((v) => {
    const { depth } = state
    try {
      B.hash(v)
      return true
    } catch {
      state.depth = depth
      return false
    }
  }),
  Sized: typed(has('__len__')),
  Container: typed(has('__contains__')),
  Collection: typed(has('__len__')),
  Sequence: typed(
    (v) =>
      typeof v === 'string' ||
      Array.isArray(v) ||
      v instanceof Tuple ||
      v instanceof C.Range ||
      v instanceof Deque,
  ),
  MutableSequence: typed((v) => Array.isArray(v) || v instanceof Deque),
  Mapping: typed((v) => v instanceof Dict),
  MutableMapping: typed((v) => v instanceof Dict),
  Set: typed((v) => v instanceof C.PySet),
  MutableSet: typed((v) => v instanceof C.PySet && !(v instanceof C.FrozenSet)),
}
for (const n in abc) {
  const t = abc[n]
  t.cname = n
  t.repr$ = () => `<class 'collections.abc.${n}'>`
  t.item$ = (i) => new C.Alias(t, i, 'collections.abc.' + n)
}
{
  const own = (f) =>
    function (...a) {
      return f(this, ...a)
    }
  const base = (n, needs, mixins) =>
    Object.defineProperty(abc[n], 'asBase$', { value: abstractBase(n, needs, mixins) })
  const self = { __iter__: own((o) => o) }
  const contains = own((o, v) => {
    for (const x of it(o)) if (same(x, v)) return true
    return false
  })
  base('Iterable', ['__iter__'])
  base('Iterator', ['__next__'], self)
  base('Callable', ['__call__'])
  base('Hashable', ['__hash__'])
  base('Sized', ['__len__'])
  base('Container', ['__contains__'])
  base('Collection', ['__contains__', '__iter__', '__len__'])
  base('Sequence', ['__getitem__', '__len__'], {
    __contains__: contains,
    index: own((o, v) => listOf(o).$index(v)),
    count: own((o, v) => listOf(o).$count(v)),
  })
  const mapping = {
    __contains__: own((o, k) => {
      const { depth } = state
      try {
        getitem(o, k)
        return true
      } catch (e) {
        if (!(e instanceof Exc) || !C.matches(e, T.KeyError)) throw e
        state.depth = depth
        return false
      }
    }),
    get: own((o, k, or = null) => (truthy(contains.call(o, k)) ? getitem(o, k) : or)),
    keys: own((o) => dictOf(listOf(o).map((k) => [k, null])).$keys()),
    items: own((o) => dictOf(listOf(o).map((k) => [k, getitem(o, k)])).$items()),
    values: own((o) => dictOf(listOf(o).map((k) => [k, getitem(o, k)])).$values()),
    __eq__: own((o, b) =>
      attr(b, 'items', null)
        ? C.eq(
            dictOf(listOf(o).map((k) => [k, getitem(o, k)])),
            b instanceof Dict ? b : dictOf(listOf(b).map((k) => [k, getitem(b, k)])),
          )
        : C.NotImplemented,
    ),
  }
  base('Mapping', ['__getitem__', '__iter__', '__len__'], mapping)
  base('MutableMapping', ['__getitem__', '__setitem__', '__delitem__', '__iter__', '__len__'], {
    ...mapping,
    pop: own((o, k, or) => {
      if (!contains.call(o, k)) {
        if (or !== undefined) return or
        throw err('KeyError', k)
      }
      const v = getitem(o, k)
      delitem(o, k)
      return v
    }),
    setdefault: own((o, k, or = null) => {
      if (contains.call(o, k)) return getitem(o, k)
      setitem(o, k, or)
      return or
    }),
    update: own((o, ...a) => {
      const kw = lastKw(a)
      const d = new Dict()
      updateDict(d, a[0], kw)
      for (const [k, v] of d.entries()) setitem(o, k, v)
      return null
    }),
  })
}
module(
  'collections.abc',
  {},
  abc,
  'Awaitable Coroutine AsyncIterable AsyncIterator Buffer ByteString KeysView ItemsView ValuesView MappingView Reversible',
)
module(
  'collections',
  { 'namedtuple 2 2 kw': namedtuple },
  { deque, defaultdict, OrderedDict: T.OrderedDict, Counter: T.Counter, abc: modules['collections.abc'] },
  'ChainMap UserDict UserList UserString',
)
for (const n of ['deque', 'defaultdict', 'OrderedDict', 'Counter']) T[n].from$ = 'collections'

// ---------- heapq (the same steps as CPython, so the lists look the same too) ----------
const needList = (h, name) => {
  if (!Array.isArray(h))
    throw typeError(
      /^heap(ify|pop(_max)?$)/.test(name)
        ? `${name}() argument must be list, not ${nameOf(h)}`
        : `${name}() argument 1 must be list, not ${nameOf(h)}`,
    )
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
      if (!(typeof a === 'number' && typeof b === 'number' && before === less ? a < b : before(a, b)))
        child = right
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
    needList(h, 'heapify' + tail)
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
// Sorted inputs may be endless, so take one value at a time.
function* merge(all, by, reverse) {
  const heads = []
  const before = (x, y) =>
    reverse
      ? less(y.k, x.k) || (!less(x.k, y.k) && x.at < y.at)
      : less(x.k, y.k) || (!less(y.k, x.k) && x.at < y.at)
  const f = by === null ? (v) => v : callable(by)
  let at = 0
  for (const x of all) {
    const i = starts(x)
    const r = i.next()
    if (!r.done) heads.push({ i, v: r.value, k: f(r.value), at: at++ })
  }
  for (let i = (heads.length >> 1) - 1; i >= 0; i--) siftUp(heads, i, before)
  while (heads.length) {
    const top = heads[0]
    yield top.v
    const r = top.i.next()
    if (r.done) {
      const last = heads.pop()
      if (!heads.length) return
      heads[0] = last
    } else {
      top.v = r.value
      top.k = f(r.value)
    }
    siftUp(heads, 0, before)
  }
}
// The same steps as CPython: a heap of the best n so far, with ties in the order of the list.
const extremes =
  (large) =>
  (n, items, by = null) => {
    n = idx(n)
    const f = by === null ? null : callable(by)
    if (Array.isArray(items) && n >= items.length) return sortList([...items], by, large).slice(0, n)
    const first = large ? (n === 1 ? (a, b) => truthy(C.gt(a, b)) : (a, b) => less(b, a)) : less
    const better = (a, b) => (same(a.k, b.k) ? a.at < b.at : first(a.k, b.k))
    const worse = (a, b) => better(b, a)
    const h = []
    if (n <= 0) return h
    let at = 0
    for (const v of it(items)) {
      const k = f ? f(v) : v
      if (h.length < n) {
        h.push({ k, v, at: at++ })
        if (h.length === n) for (let i = (n >> 1) - 1; i >= 0; i--) siftUp(h, i, worse)
      } else if (first(k, h[0].k)) {
        h[0] = { k, v, at: at++ }
        siftUp(h, 0, worse)
      }
    }
    return h.sort((a, b) => (better(a, b) ? -1 : 1)).map((x) => x.v)
  }
module('heapq', {
  ...heap(less, ''),
  ...heap(greater, '_max'),
  'nlargest 2 3 n iterable key': extremes(true),
  'nsmallest 2 3 n iterable key': extremes(false),
  'merge 0 * kw'(...a) {
    const kw = lastKw(a)
    const o = options('merge', kw, { key: null, reverse: false })
    return new C.Gen(merge(a, o.key, truthy(o.reverse)), 'merge')
  },
})

// ---------- bisect ----------
const bisect =
  (right) =>
  (a, x, lo = 0, hi = null, by = null) => {
    lo = idx(lo)
    if (lo < 0) throw valueError('lo cannot be negative')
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
const insort =
  (right) =>
  (a, x, lo, hi, by = null) => {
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
      return base === 2
        ? M.log2(x) + (n - 60)
        : base === 10
          ? Math.log10(x) + (n - 60) * Math.log10(2)
          : M.log(x) + (n - 60) * M.log(2)
    }
  }
  const x = real(v)
  if (!(x > 0) && x === x)
    throw valueError(
      'expected a positive input' +
        (typeof v === 'bigint' || Number.isInteger(v) || typeof v === 'boolean' ? '' : `, got ${fmt(x)}`),
    )
  return base === 2 ? M.log2(x) : base === 10 ? Math.log10(x) : M.log(x)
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
const products =
  (name) =>
  (n, k = null) => {
    if (k !== null && typeof k !== 'bigint') k = idx(k)
    n = countable(n, 'n')
    if (k === null) return norm(falling(n, n))
    k = countable(k, 'k')
    if (k > n) return 0
    if (name === 'perm') return norm(falling(n, k))
    if (k > n - k) k = n - k
    return norm(falling(n, k) / falling(k, k))
  }
// a * a = high + low, exactly.
const square = (a) => {
  const high = a * a
  const c = 134217729 * a
  const x = c - (c - a)
  const y = a - x
  return [high, x * x - high + 2 * x * y + y * y]
}
// The same steps as CPython, so the last digit is the same.
const hypot = (...a) => {
  const x = a.map((v) => Math.abs(real(v)))
  const top = Math.max(0, ...x)
  if (x.includes(Infinity)) return Infinity
  if (top !== top) return NaN
  if (!top || x.length < 2) return flt(top)
  const e = exponentOf(top)
  if (e < -1021) return flt(Math.hypot(...x))
  let sum = 1
  let one = 0
  let two = 0
  const include = ([high, low], sign) => {
    const s = sum + sign * high
    two += sum - s + sign * high
    one += sign * low
    sum = s
  }
  for (const v of x) include(square(scaled(v, -e)), 1)
  let h = Math.sqrt(sum - 1 + (one + two))
  include(square(h), -1)
  h += (sum - 1 + (one + two)) / (2 * h)
  return flt(scaled(h, e))
}
// The power of two in frexp: x = m * 2 ** e with 0.5 <= m < 1.
const bitView = new DataView(new ArrayBuffer(8))
function exponentOf(x) {
  bitView.setFloat64(0, x)
  const e = (bitView.getUint16(0) >> 4) & 2047
  return e ? e - 1022 : exponentOf(x * 18014398509481984) - 54
}
const scaled = (x, e) => {
  while (e > 1000) {
    x *= 2 ** 1000
    e -= 1000
  }
  while (e < -1000) {
    x *= 2 ** -1000
    e += 1000
  }
  return x * 2 ** e
}
const beside = (x, up) => {
  if (!x) return up ? 5e-324 : -5e-324
  bitView.setFloat64(0, x)
  bitView.setBigInt64(0, bitView.getBigInt64(0) + (x > 0 === up ? 1n : -1n))
  return bitView.getFloat64(0)
}
const finite = (x) => (Number.isFinite(x) ? 'math domain error' : `expected a finite input, got ${fmt(x)}`)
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
  if (typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean' || v instanceof Float)
    return truncate(v, f)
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
    'exp 1': float1(M.exp),
    'exp2 1': float1((x) => M.pow(2, x)),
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
      const r = M.pow(x, y)
      if (r !== r && x === x && y === y) throw valueError('math domain error')
      if (!Number.isFinite(r) && Number.isFinite(x) && Number.isFinite(y))
        throw x ? err('OverflowError', 'math range error') : valueError('math domain error')
      return flt(r)
    },
    'sin 1': float1(M.sin, finite),
    'cos 1': float1(M.cos, finite),
    'tan 1': float1(M.tan, finite),
    'asinh 1': float1(Math.asinh),
    'acosh 1': float1(Math.acosh, (x) => `expected argument value not less than 1, got ${fmt(x)}`),
    'atanh 1': float1(
      (x) => (Math.abs(x) === 1 ? NaN : Math.atanh(x)),
      (x) => `expected a number between -1 and 1, got ${fmt(x)}`,
    ),
    'frexp 1'(v) {
      const x = real(v)
      if (!x || !Number.isFinite(x)) return new Tuple([flt(x), 0])
      const e = exponentOf(x)
      return new Tuple([flt(scaled(x, -e)), e])
    },
    'ldexp 2'(v, e) {
      const x = real(v)
      const r = scaled(x, idx(e))
      if (!Number.isFinite(r) && Number.isFinite(x)) throw err('OverflowError', 'math range error')
      return flt(r)
    },
    'nextafter 2'(a, b) {
      const [x, y] = [real(a), real(b)]
      return flt(x === y ? y : x !== x || y !== y ? NaN : beside(x, y > x))
    },
    'ulp 1'(v) {
      const x = Math.abs(real(v))
      if (!Number.isFinite(x)) return x
      const y = beside(x, true)
      return flt(Number.isFinite(y) ? y - x : x - beside(x, false))
    },
    'remainder 2'(a, b) {
      const [x, y] = [real(a), Math.abs(real(b))]
      if (x !== x || y !== y) return NaN
      if (!y || !Number.isFinite(x)) throw valueError('math domain error')
      if (y === Infinity) return flt(x)
      const z = Math.abs(x)
      const m = z % y
      const c = y - m
      const r = m < c ? m : m > c ? -c : m - 2 * ((0.5 * (z - m)) % y)
      return flt(x < 0 ? -r : r)
    },
    'asin 1': float1(M.asin, (x) => `expected a number in range from -1 up to 1, got ${fmt(x)}`),
    'acos 1': float1(M.acos, (x) => `expected a number in range from -1 up to 1, got ${fmt(x)}`),
    'atan 1': float1(M.atan),
    'atan2 2': (a, b) => flt(M.atan2(real(a), real(b))),
    'sinh 1': float1(Math.sinh),
    'cosh 1': float1(Math.cosh),
    'tanh 1': float1(Math.tanh),
    'hypot 0 *': hypot,
    'dist 2'(a, b) {
      const [x, y] = [listOf(a), listOf(b)]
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
      return new Tuple([flt(Number.isFinite(x) ? x % 1 : x < 0 ? -0 : x === x ? 0 : x), flt(Math.trunc(x))])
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
      return (
        Math.abs(x - y) <= Math.max(real(o.rel_tol) * Math.max(Math.abs(x), Math.abs(y)), real(o.abs_tol))
      )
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
  'erf erfc fma fmax fmin gamma lgamma isnormal issubnormal signbit integer',
)

// ---------- itertools ----------
const many = (f, name) => new Iter(f, name)
function lazy(make) {
  const i = make()
  return new Iter(() => {
    const r = i.next()
    return r.done ? DONE : r
  })
}
// Iterators know which function made them.
modules.math.$isclose.count = (n) =>
  n < 2
    ? `isclose() missing required argument '${'ab'[n]}' (pos ${n + 1})`
    : `isclose() takes exactly 2 positional arguments (${n} given)`
const itertools = (table) => {
  const out = {}
  for (const spec in table) {
    const name = 'itertools.' + spec.split(' ')[0]
    const f = table[spec]
    out[spec] = Object.assign((...a) => {
      const r = f(...a)
      if (r instanceof Iter) r.name$ = name
      return r
    }, f)
  }
  return out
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
  (a) => {
    const all = iter(a)
    const i = lazy(function* () {
      for (const x of it(all)) yield* C.yieldFrom(x)
    })
    i.name$ = 'itertools.chain'
    return i
  },
  { bi: true, cname: 'from_iterable' },
)
module(
  'itertools',
  itertools({
    'chain 0 *': chain,
    'count 0 2 start step'(n = 0, step = 1) {
      for (const v of [n, step])
        if (typeof v !== 'number' && typeof v !== 'bigint' && !(v instanceof Float) && !v?.$__add__)
          throw typeError('a number is required')
      const i = many(() => {
        const value = n
        n = add(n, step)
        return ok(value)
      })
      i.repr$ = () => `count(${repr(n)}${step === 1 ? '' : ', ' + repr(step)})`
      return i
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
      const i = many(() => (left-- > 0 ? ok(v) : DONE))
      i.repr$ = () => `repeat(${repr(v)}${left === Infinity ? '' : ', ' + Math.max(0, left)})`
      return i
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
      const pools = a.map((x) => listOf(x))
      const all = []
      for (let i = 0; i < n; i++) all.push(...pools)
      return lazy(() => product(all))
    },
    'permutations 1 2 iterable r'(a, r = null) {
      a = listOf(a)
      if (r !== null && typeof r !== 'number') throw typeError('Expected int as r')
      r = r === null ? a.length : count(r, 'r must be non-negative')
      return lazy(() => permutations(a, r))
    },
    'combinations 2 2 iterable r'(a, r) {
      a = listOf(a)
      r = count(r, 'r cannot be negative')
      return lazy(() => combinations(a, r, false))
    },
    'combinations_with_replacement 2 2 iterable r'(a, r) {
      a = listOf(a)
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
    'batched 2 2 kw'(a, n, kw) {
      if (idx(n) < 1) throw valueError('n must be at least one')
      const strict = truthy(options('batched', kw instanceof KW ? kw.m : null, { strict: false }).strict)
      const i = starts(a)
      return many(() => {
        const out = []
        while (out.length < n) {
          const r = i.next()
          if (r.done) break
          out.push(r.value)
        }
        if (strict && out.length && out.length < n) throw valueError('batched(): incomplete batch')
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
          }, 'itertools._tee')
        }),
      )
    },
    'groupby 1 2 iterable key'(a, by = null) {
      const i = starts(a)
      const f = by === null ? (x) => x : (x) => callable(by)(x)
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
            }, 'itertools._grouper'),
          ]),
        )
      })
    },
  }),
)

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
    if (e instanceof Exc && /unhashable/.test(str(e)))
      throw typeError(str(e).replace(/^.*\((unhashable type: '.*')\)$/, '$1'))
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
  extra('cache_parameters', () =>
    dictOf([
      ['maxsize', max],
      ['typed', false],
    ]),
  )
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
T.KeyWrapper.long$ = 'functools.KeyWrapper'
T.KeyWrapper.from$ = 'functools'
class Partial extends Obj {
  constructor(f, a, kw) {
    super()
    this.$func = f
    this.$args = new Tuple(a)
    this.$keywords = dictOf(kw)
  }
}
defineType('partial', () => null, Partial)
T.partial.long$ = 'functools.partial'
hide(
  Partial.prototype,
  '$__call__',
  Object.assign(
    function (...a) {
      const kw = lastKw(a)
      const all = new Map(this.$keywords.entries())
      if (kw) for (const [k, v] of kw) all.set(k, v)
      return callKw(this.$func, [...this.$args.a, ...a], all)
    },
    { self: true, kw: true, bi: true, cname: '__call__' },
  ),
)
hide(Partial.prototype, '$__init__', undefined)
hide(Partial.prototype, 'repr$', function () {
  const all = [
    repr(this.$func),
    ...this.$args.a.map(repr),
    ...Array.from(this.$keywords.entries(), ([k, v]) => k + '=' + repr(v)),
  ]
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
const wrapped = (f) => {
  if (typeof f !== 'function' && !f?.$__call__) throw typeError('the first argument must be callable')
  return f
}
const ordering = { __lt__: '<', __gt__: '>', __le__: '<=', __ge__: '>=' }
module(
  'functools',
  {
    'cache 1': (f) => memo(wrapped(f), null),
    'lru_cache 0 2 maxsize typed'(max = 128, typed = false) {
      if (typeof max === 'function' || max?.$__call__) return memo(max, 128)
      if (max !== null && typeof max !== 'number')
        throw typeError('Expected first argument to be an integer, a callable, or None')
      if (truthy(typed)) throw unsupported('lru_cache(typed=True) isn’t supported here')
      if (max !== null) max = Math.max(0, idx(max))
      return (f) => memo(wrapped(f), max)
    },
    'reduce 2 3'(f, a, first) {
      let items
      try {
        items = it(a)
      } catch (e) {
        if (e instanceof Exc && /not iterable/.test(str(e)))
          throw typeError('reduce() arg 2 must support iteration')
        throw e
      }
      const g = (x, y) => callable(f)(x, y)
      let r = first
      for (const v of items) r = r === undefined ? v : g(r, v)
      if (r === undefined) throw typeError('reduce() of empty iterable with no initial value')
      return r
    },
    'cmp_to_key 1'(f) {
      const g = callable(f)
      return (v) => new CmpKey(g, v)
    },
    'partial 0 * kw'(f, ...a) {
      if (f === undefined || f instanceof KW) throw typeError("type 'partial' takes at least one argument")
      const kw = lastKw(a)
      wrapped(f)
      return new Partial(f, a, kw || [])
    },
    'wraps 1'(f) {
      return (g) => copyMeta(g, f)
    },
    'update_wrapper 2': copyMeta,
    'total_ordering 1'(X) {
      const has = Object.keys(ordering).filter((k) => X.proto['$' + k])
      if (!has.length) throw valueError('must define at least one ordering operation: < > <= >=')
      const root = has.includes('__lt__')
        ? '__lt__'
        : has.includes('__le__')
          ? '__le__'
          : has.includes('__gt__')
            ? '__gt__'
            : '__ge__'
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

modules.functools.$reduce.count = (n) =>
  n < 2
    ? `reduce() takes at least 2 positional arguments (${n} given)`
    : `reduce() takes at most 3 arguments (${n} given)`
// ---------- contextlib ----------
class Managed extends Obj {}
const managed = plainClass('_GeneratorContextManager', Managed)
const RuntimeErrorOf = (m) => err('RuntimeError', m)
methods(Managed.prototype, '_GeneratorContextManager', {
  '__enter__ 0'() {
    const r = this.gen.next()
    if (r.done) throw RuntimeErrorOf("generator didn't yield")
    return r.value ?? null
  },
  '__exit__ 3'(type, value) {
    const { gen } = this
    if (type === null) {
      if (gen.next().done) return false
      gen.$close()
      throw RuntimeErrorOf("generator didn't stop")
    }
    let r
    const { depth } = state
    try {
      r = gen.run('throw', value)
    } catch (e) {
      // The error came back as it was, or wrapped because it was a StopIteration.
      if (e !== value && !(e instanceof Exc && e.$__cause__ === value && C.matches(value, T.StopIteration)))
        throw e
      state.depth = depth
      return false
    }
    if (r.done) return true
    gen.$close()
    throw RuntimeErrorOf("generator didn't stop after throw()")
  },
  // As a decorator, every call gets a fresh generator.
  '__call__ 1'(f) {
    return wrapper((...a) => {
      const c = this.again()
      c.$__enter__()
      return within(c, () => f(...a))
    }, wrapped(f))
  },
})
function plainClass(name, js, make) {
  const f = defineType(name, make ?? (() => null), js)
  f.from$ = 'contextlib'
  return f
}
void managed
// Runs f as the body of `with c`.
function within(c, f) {
  const { depth } = state
  let v
  try {
    v = f()
  } catch (x) {
    const e = C.caught(x)
    state.depth = depth
    if (truthy(c.$__exit__(e.cls, e, null))) return null
    throw e
  }
  c.$__exit__(null, null, null)
  return v
}
class Quiet extends Obj {}
class Plainly extends Obj {}
class Closing extends Obj {}
const simple = (name, js, enter, exit) =>
  methods(js.prototype, name, { '__enter__ 0': enter, '__exit__ 3': exit })
simple(
  'suppress',
  Quiet,
  () => null,
  function (type) {
    return type !== null && this.types.some((t) => C.matches({ cls: type }, t))
  },
)
simple(
  'nullcontext',
  Plainly,
  function () {
    return this.$enter_result
  },
  () => null,
)
simple(
  'closing',
  Closing,
  function () {
    return this.$thing
  },
  function () {
    callable(attr(this.$thing, 'close'))()
    return null
  },
)
module(
  'contextlib',
  {
    'contextmanager 1'(f) {
      const g = wrapper((...a) => {
        const make = () => {
          const c = new Managed()
          const kw = a[a.length - 1] instanceof KW ? a[a.length - 1].m : null
          c.gen = kw ? callKw(f, a.slice(0, -1), kw) : callable(f)(...a)
          c.again = make
          return c
        }
        return make()
      }, wrapped(f))
      g.kw = true
      return g
    },
  },
  {
    suppress: plainClass('suppress', Quiet, (...types) => Object.assign(new Quiet(), { types })),
    nullcontext: plainClass(
      'nullcontext',
      Plainly,
      Object.assign((v = null) => Object.assign(new Plainly(), { $enter_result: v }), {
        names: ['enter_result'],
      }),
    ),
    closing: plainClass('closing', Closing, (v) => Object.assign(new Closing(), { $thing: v })),
  },
  'AbstractContextManager AbstractAsyncContextManager AsyncContextDecorator AsyncExitStack ContextDecorator ExitStack aclosing asynccontextmanager chdir redirect_stderr redirect_stdout',
)

// ---------- operator ----------
const op = (sign) => (a, b) => operate(sign, a, b)
const inplace = (sign) => (a, b) => C.aug(sign, a, b)
const getter =
  (get, name) =>
  (...names) => {
    if (!names.length) throw typeError(name + ' expected 1 argument, got 0')
    if (name === 'attrgetter' && names.some((n) => typeof n !== 'string'))
      throw typeError('attribute name must be a string')
    const f = names.length === 1 ? (o) => get(o, names[0]) : (o) => new Tuple(names.map((n) => get(o, n)))
    f.repr$ = () => `operator.${name}(${names.map(repr).join(', ')})`
    return f
  }
const signs = {
  add: '+',
  sub: '-',
  mul: '*',
  truediv: '/',
  floordiv: '//',
  mod: '%',
  pow: '**',
  and_: '&',
  or_: '|',
  xor: '^',
  lshift: '<<',
  rshift: '>>',
}
module(
  'operator',
  {
    ...Object.fromEntries(Object.entries(signs).map(([k, s]) => [k + ' 2', op(s)])),
    ...Object.fromEntries(
      Object.entries(signs).map(([k, s]) => ['i' + k.replace('_', '') + ' 2', inplace(s)]),
    ),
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
    'countOf 2': (a, b) => listOf(a).filter((x) => same(x, b)).length,
    'indexOf 2': (a, b) => listOf(a).$index(b),
    'index 1': (a) => whole(a),
    'itemgetter 0 *': getter(getitem, 'itemgetter'),
    'attrgetter 0 *': getter((o, name) => name.split('.').reduce((x, n) => attr(x, n), o), 'attrgetter'),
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
  {
    'capwords 1 2': (s, sep = null) =>
      s
        .$split(sep)
        .map((w) => w.$capitalize())
        .join(sep ?? ' '),
  },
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
const stream = new Module('stdout', {
  write: Object.assign((s) => (B.print(s, new KW(new Map([['end', '']]))), len(s)), { bi: true }),
  flush: Object.assign(() => null, { bi: true }),
})
hide(stream, 'std$', true)
module(
  'sys',
  {
    'setrecursionlimit 1'(n) {
      n = idx(n)
      if (n < 1) throw valueError('recursion limit must be greater or equal than 1')
      if (state.depth >= n)
        throw err(
          'RecursionError',
          `cannot set the recursion limit to ${n} at the recursion depth ${state.depth}: the limit is too low`,
        )
      state.limit = n
      return null
    },
    'getrecursionlimit 0': () => state.limit,
    'getsizeof 1 2': () => {
      throw unsupported('sys.getsizeof isn’t supported here')
    },
    'exit 0 1': B.exit,
    'intern 1': (s) => s,
    'set_int_max_str_digits 1': () => null,
  },
  {
    maxsize: 9223372036854775807n,
    stdout: stream,
    stderr: stream,
    version_info: new Tuple([3, 15, 0]),
    version: '3.15 (Local Waypoint)',
    argv: [''],
    platform: 'browser',
    modules: new Dict(),
  },
  'stdin path exc_info byteorder float_info getrefcount int_info',
)
const listed = (v) => (v instanceof Tuple ? v.a : [v])
class Hint {
  constructor(name, origin) {
    this.name = name
    if (origin) this.origin = origin
  }
  get asBase$() {
    return this.origin
  }
  get check$() {
    if (this.origin) return (v) => typeOf(v).mro.includes(this.origin)
    if (this.name === 'Any') throw typeError('typing.Any cannot be used with isinstance()')
    throw typeError('isinstance() arg 2 must be a type, a tuple of types, or a union')
  }
  repr$() {
    return this.variable ? '~' + this.name : 'typing.' + this.name
  }
  item$(i) {
    if (this.name === 'Generic' || this.name === 'Protocol') return this
    if (this.name === 'Union') return C.union(listed(i))
    if (this.name === 'Optional') return C.union([i, null])
    if (this.name === 'Any') throw typeError('typing.Any is not subscriptable')
    if (this.origin) return new C.Alias(this.origin, i, 'typing.' + this.name)
    const all = new C.Alias(this, i, 'typing.' + this.name)
    if (this.name === 'Literal') all.repr$ = () => `typing.Literal[${listed(i).map(repr).join(', ')}]`
    return all
  }
  $__call__() {
    if (this.origin)
      throw typeError(`Type ${this.name} cannot be instantiated; use ${this.origin.cname}() instead`)
    throw typeError(`Cannot instantiate typing.${this.name}`)
  }
}
hide(Hint.prototype, 'typing$', true)
const hints = {}
for (const n of 'Any Union Optional Literal ClassVar Final Annotated Self Never NoReturn Type TypeAlias Concatenate Required NotRequired LiteralString Text AnyStr'.split(
  ' ',
))
  hints[n] = new Hint(n)
for (const n of ['Protocol', 'Generic']) {
  hints[n] = new Hint(n)
  hide(hints[n], 'skip$', true)
  if (n === 'Protocol') hide(hints[n], 'protocol$', true)
}
for (const [n, t] of Object.entries({
  List: 'list',
  Dict: 'dict',
  Set: 'set',
  FrozenSet: 'frozenset',
  Tuple: 'tuple',
  DefaultDict: 'defaultdict',
  OrderedDict: 'OrderedDict',
  Counter: 'Counter',
  Deque: 'deque',
}))
  hints[n] = new Hint(n, T[t])
hints.Text = T.str
const inTyping = (n) => {
  const t = Object.assign((...a) => abc[n](...a), abc[n])
  t.repr$ = () => 'typing.' + n
  t.item$ = (i) => {
    const all = new C.Alias(t, i, 'typing.' + n)
    if (n === 'Callable' && i instanceof Tuple && Array.isArray(i.a[0]))
      all.repr$ = () => `typing.Callable[${i.a.map(C.typeText).join(', ')}]`
    return all
  }
  if (abc[n].asBase$) Object.defineProperty(t, 'asBase$', { value: abc[n].asBase$ })
  return t
}
for (const n of [
  'Iterable',
  'Iterator',
  'Generator',
  'Callable',
  'Hashable',
  'Sized',
  'Container',
  'Collection',
  'Sequence',
  'MutableSequence',
  'Mapping',
  'MutableMapping',
  'MutableSet',
])
  hints[n] = inTyping(n)
hints.AbstractSet = inTyping('Set')
const typeVar = (name) => Object.assign(new Hint(name), { variable: true })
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
    'get_type_hints 1': () => {
      throw unsupported('typing.get_type_hints isn’t supported here')
    },
    'get_args 1': (t) => (t instanceof C.Union ? new Tuple(t.a) : (t?.$__args__ ?? new Tuple([]))),
    'get_origin 1': (t) => (t instanceof C.Union ? T.Union : (t?.$__origin__ ?? null)),
  },
  hints,
  'SupportsInt SupportsFloat SupportsIndex SupportsAbs ForwardRef TYPE_CHECKING assert_never Awaitable Coroutine IO Pattern Match',
)
modules.typing.$TYPE_CHECKING = false
modules.typing.$NamedTuple = Object.assign(
  (name, fields) =>
    named(
      name,
      Array.from(listOf(fields), (f) => f.a[0]),
      [],
    ),
  { bi: true, cname: 'NamedTuple' },
)
const NamedBase = C.cls(
  function () {},
  function () {},
  'NamedTuple',
  'NamedTuple',
  [],
)
NamedBase.factory$ = 'named'
modules.typing.$NamedTuple.asBase$ = NamedBase
// class Movie(TypedDict): calling it makes a plain dict.
const TypedBase = C.cls(
  function () {},
  function () {},
  'TypedDict',
  'TypedDict',
  [],
)
TypedBase.factory$ = 'named'
modules.typing.$TypedDict = Object.assign((name) => typedDict(name), {
  bi: true,
  cname: 'TypedDict',
  asBase$: TypedBase,
})
const typedDict = (name) => {
  const f = Object.assign((...a) => T.dict(...a), { kw: true, bi: true, cname: name, asBase$: TypedBase })
  f.repr$ = () => `<class '__main__.${name}'>`
  return f
}
module('__future__', {}, { annotations: null, division: null, print_function: null })
const later =
  (f) =>
  (...a) =>
    f(...a)
module(
  'time',
  {
    'time 0': () => flt(Date.now() / 1000),
    'perf_counter 0': () => flt((globalThis.performance?.now() ?? Date.now()) / 1000),
    'monotonic 0': () => flt((globalThis.performance?.now() ?? Date.now()) / 1000),
    'process_time 0': () => flt((globalThis.performance?.now() ?? Date.now()) / 1000),
    'time_ns 0': () => norm(BigInt(Date.now()) * 1000000n),
    'perf_counter_ns 0': () => Math.round((globalThis.performance?.now() ?? Date.now()) * 1e6),
  },
  {},
  'sleep strftime localtime gmtime ctime mktime',
)
void later

// ---------- abc ----------
const abstract = (f) => {
  f.abstract = true
  return f
}
const ABC = C.cls(
  function () {},
  function () {},
  'ABC',
  'ABC',
  [],
)
ABC.abc$ = true
ABC.ns = {}
ABC.names = []
module(
  'abc',
  { 'abstractmethod 1': abstract, 'abstractproperty 1': (f) => abstract(C.property(f)) },
  { ABC, ABCMeta: T.ABCMeta },
  'abstractclassmethod abstractstaticmethod get_cache_token update_abstractmethods',
)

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
    const d = done(
      v.cls.user
        ? Object.assign(Object.create(Object.getPrototypeOf(v)), v, { m: new Map(), o: null })
        : v.fresh$(),
    )
    for (const [k, x] of v.entries()) d.put(deepcopy(k, seen), deepcopy(x, seen))
    if (v.cls.user) for (const k of Object.keys(v)) if (k[0] === '$') d[k] = deepcopy(v[k], seen)
    return d
  }
  if (v instanceof C.PySet)
    return done(
      keepClass(
        v,
        C.setOf(
          Array.from(v, (x) => deepcopy(x, seen)),
          v instanceof C.FrozenSet ? C.FrozenSet : C.PySet,
        ),
      ),
    )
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
module(
  'copy',
  { 'copy 1 1 x': copy, 'deepcopy 1 2 x memo': deepcopy, 'replace 1 1 kw': (o, kw) => o.$__replace__(kw) },
  {},
)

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
      if (whole(b) <= 0) throw valueError('empty range for randrange()')
    }
    ;[a, b, step] = [whole(a), whole(b), whole(step)]
    if (!step) throw valueError('zero step for randrange()')
    const n =
      step > 0
        ? C.floordiv(C.sub(C.add(b, step), C.add(a, 1)), step)
        : C.floordiv(C.add(C.sub(C.add(b, step), a), 1), step)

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
      get().seed(seedFrom(v))
      return null
    },
    'random 0': () => flt(get().random()),
    'randint 2 2 a b'(a, b) {
      ;[a, b] = [whole(a), whole(b)]
      if (b < a) throw valueError(`empty range in randint(${a}, ${b})`)
      return range(a, C.add(b, 1))
    },
    'randrange 1 3 start stop step': range,
    'getrandbits 1': (k) => get().bits(idx(k)),
    'choice 1 1 seq': pick,
    'uniform 2 2 a b': (a, b) => add(a, C.mul(C.sub(b, a), flt(get().random()))),
    'shuffle 1 1 x'(a) {
      for (let i = len(a) - 1; i > 0; i--) {
        const j = get().below(i + 1)
        const x = getitem(a, i)
        setitem(a, i, getitem(a, j))
        setitem(a, j, x)
      }
      return null
    },
    'sample 1 2 kw'(a, k, kw) {
      if (k instanceof KW) [kw, k] = [k, undefined]
      const o = options('sample', kw instanceof KW ? kw.m : null, { counts: null, k: k ?? null })
      if (o.counts !== null) a = listOf(a).flatMap((v, i) => new Array(getitem(o.counts, i)).fill(v))
      k = o.k
      if (k === null) throw typeError("Random.sample() missing 1 required positional argument: 'k'")
      if (a instanceof C.PySet || a instanceof Dict)
        throw typeError('Population must be a sequence.  For dicts or sets, use sorted(d).')
      const n = len(a)
      k = idx(k)
      if (k < 0 || k > n) throw valueError('Sample larger than population or is negative')
      let size = 21
      if (k > 5) size += 4 ** Math.ceil(Math.log(k * 3) / Math.log(4))
      const out = []
      if (n <= size) {
        const pool = listOf(a)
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
        return Array.from({ length: k }, () => getitem(a, Math.floor(get().random() * n)))
      }
      const sums =
        o.cum_weights === null ? [...modules.itertools.$accumulate(o.weights)] : listOf(o.cum_weights)
      if (sums.length !== n) throw valueError('The number of weights does not match the population')
      const total = toFloat(sums[n - 1])
      if (total <= 0) throw valueError('Total of weights must be greater than zero')
      return Array.from({ length: k }, () =>
        getitem(a, bisect(true)(sums, get().random() * total, 0, n - 1)),
      )
    },
    'gauss 0 2 mu sigma'(mu = new Float(0), sigma = new Float(1)) {
      const t = get()
      let z = t.next
      t.next = null
      if (z === null || z === undefined) {
        const x = t.random() * 2 * Math.PI
        const g = Math.sqrt(-2 * M.log(1 - t.random()))
        z = M.cos(x) * g
        t.next = M.sin(x) * g
      }
      return add(mu, C.mul(flt(z), sigma))
    },
    'normalvariate 0 2 mu sigma'(mu = new Float(0), sigma = new Float(1)) {
      const t = get()
      for (;;) {
        const u = t.random()
        const v = 1 - t.random()
        const z = (1.7155277699214135 * (u - 0.5)) / v
        if ((z * z) / 4 <= -M.log(v)) return add(mu, C.mul(flt(z), sigma))
      }
    },
    'expovariate 0 1 lambd': (rate = new Float(1)) => C.div(flt(-M.log(1 - get().random())), rate),
    'triangular 0 3 low high mode'(low = new Float(0), high = new Float(1), mode = null) {
      let u = get().random()
      const [a, b] = [toFloat(low), toFloat(high)]
      if (a === b) return low
      let c = mode === null ? 0.5 : (toFloat(mode) - a) / (b - a)
      let [x, y] = [a, b]
      if (u > c) {
        u = 1 - u
        c = 1 - c
        ;[x, y] = [y, x]
      }
      return flt(x + (y - x) * Math.sqrt(u * c))
    },
  }
}
const seedFrom = (v) => {
  if (v === null) return randomSeed()
  if (typeof v === 'string') throw unsupported('random.seed with text isn’t supported here. Use a number.')
  if (isFloat(v)) return BigInt.asUintN(64, big(B.hash(v)))
  return big(whole(v))
}
let shared
const twister = () => (shared ??= new Twister(randomSeed()))
module(
  'random',
  randomTable(twister),
  {},
  'SystemRandom betavariate binomialvariate gammavariate getstate setstate lognormvariate paretovariate randbytes vonmisesvariate weibullvariate',
)
defineType(
  'Random',
  (seed = null) => {
    const r = new Random()
    if (seed !== null) r.t.seed(seedFrom(seed))
    return r
  },
  Random,
)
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

// ---------- re ----------
const PatternError = C.done(
  C.cls(
    function () {},
    function () {},
    'PatternError',
    'PatternError',
    [T.Exception],
  ),
)
PatternError.from$ = 're'
PatternError.user = false
const patternError = (p) => (message, at) => {
  let where = ''
  if (at !== undefined) {
    where = ` at position ${at}`
    const before = Array.from(p).slice(0, at).join('')
    if (p.includes('\n'))
      where += ` (line ${before.split('\n').length}, column ${at - Array.from(before.slice(0, before.lastIndexOf('\n') + 1)).length + 1})`
  }
  const e = err(PatternError, message + where)
  e.$msg = message
  e.$pattern = p
  e.$pos = at ?? null
  throw e
}
const compiled = new Map()
const flagNumber = (f) => (typeof f === 'number' ? f : idx(f))
function pattern(p, flags = 0) {
  flags = flagNumber(flags)
  if (p instanceof Pattern) {
    if (flags) throw valueError('cannot process flags argument with a compiled pattern')
    return p
  }
  if (typeof p !== 'string') throw typeError('first argument must be string or compiled pattern')
  const id = flags + ':' + p
  let x = compiled.get(id)
  if (x) return x
  x = new Pattern(p, flags)
  if (compiled.size > 500) compiled.clear()
  compiled.set(id, x)
  return x
}
const plainText = /^[\0-\x7f]*$/
class Pattern {
  constructor(p, flags) {
    this.$pattern = p
    this.made = {}
    let t = null
    try {
      t = this.read(flags, {})
    } catch (e) {
      if (!e.again) throw e
      t = this.read((flags = e.again), {})
    }
    this.given = flags
    this.names = t.names
    this.all = t.groups
    this.$flags = t.flags | (t.flags & 256 ? 0 : 32)
    this.$groups = t.groups.length - 1
    this.regex(false, 'g')
  }
  read(flags, o) {
    return translate(this.$pattern, flags, {
      ...o,
      quote: repr,
      fail: patternError(this.$pattern),
      refuse: (m) => {
        throw unsupported(m)
      },
    })
  }
  // kind: g to search, y at one place, f for the whole text, n for anything but an empty match at one place.
  regex(wide, kind) {
    const id = kind + wide
    if (this.made[id]) return this.made[id]
    const { src, flags } = this.read(this.given, { wide, shift: kind === 'n' ? 1 : 0 })
    const full =
      kind === 'n' ? `(?=([\\s\\S]*))(?:${src})(?!\\1)` : kind === 'f' ? `(?:${src})(?![\\s\\S])` : src
    try {
      return (this.made[id] = new RegExp(full, (kind === 'g' ? 'g' : 'y') + (flags & 2 ? 'iu' : 'u')))
    } catch {
      throw unsupported('this regular expression isn’t supported here')
    }
  }
  run(s, kind, at, wide) {
    const re = this.regex(wide, kind)
    re.lastIndex = at
    const r = re.exec(s)
    if (r && kind === 'n') r.splice(1, 1)
    if (r) r.kind = kind
    return r
  }
  look(s, from, to) {
    subject(s)
    const place = (v) => {
      const n = Math.max(0, idx(v))
      return state.astral ? Array.from(s).slice(0, n).join('').length : Math.min(n, s.length)
    }
    return [to === undefined ? s : s.slice(0, place(to)), from === undefined ? 0 : place(from)]
  }
  one(s, kind, from, to) {
    const [text, at] = this.look(s, from, to)
    if (at > text.length) return null
    const r = this.run(text, kind, at, !plainText.test(text))
    return r && new Match(this, r, s, text, at)
  }
  *each(s, from, to) {
    let [text, at] = this.look(s, from, to)
    const begin = at
    const wide = !plainText.test(text)
    let again = false
    while (at <= text.length) {
      let r = null
      if (again) {
        r = this.run(text, 'n', at, wide)
        if (!r) at += text.codePointAt(at) > 0xffff ? 2 : 1
        if (at > text.length) return
      }
      r ??= this.run(text, 'g', at, wide)
      if (!r) return
      again = r[0] === ''
      at = r.index + r[0].length
      r.whole = text
      r.begin = begin
      yield r
    }
  }
  repr$() {
    const names = [
      [2, 'IGNORECASE'],
      [4, 'LOCALE'],
      [8, 'MULTILINE'],
      [16, 'DOTALL'],
      [64, 'VERBOSE'],
      [128, 'DEBUG'],
      [256, 'ASCII'],
    ]
    const on = names.filter(([n]) => this.$flags & n).map(([, n]) => 're.' + n)
    return `re.compile(${repr(this.$pattern)}${on.length ? ', ' + on.join('|') : ''})`
  }
  get $groupindex() {
    return dictOf(Object.entries(this.names))
  }
}

const count16 = (s) => (state.astral ? Array.from(s).length : s.length)
class Match {
  constructor(p, r, s, text, begin) {
    this.r = r
    this.text = text
    this.$re = p
    this.$string = s
    this.begin = begin
  }
  get $pos() {
    return count16(this.text.slice(0, this.begin))
  }
  get $endpos() {
    return count16(this.text)
  }
  get $lastindex() {
    let best = null
    for (let i = 1; i < this.r.length; i++)
      if (this.r[i] !== undefined && (best === null || this.$re.all[i].end > this.$re.all[best].end))
        best = i
    return best
  }
  get $lastgroup() {
    const i = this.$lastindex
    return i === null ? null : (this.$re.all[i].name ?? null)
  }
  repr$() {
    const [a, b] = this.span(0)
    return `<re.Match object; span=(${a}, ${b}), match=${repr(this.r[0])}>`
  }
  number(g) {
    if (typeof g === 'string') g = this.$re.names[g] ?? -1
    else
      g =
        typeof g === 'number' && Number.isInteger(g)
          ? g
          : g?.$__index__ || typeof g === 'boolean'
            ? idx(g)
            : -1
    if (g < 0 || g >= this.r.length) throw err('IndexError', 'no such group')
    return g
  }
  at(g, or = null) {
    return this.r[this.number(g)] ?? or
  }
  span(g) {
    g = this.number(g)
    if (this.r[g] === undefined) return [-1, -1]
    if (!g)
      return [this.r.index, this.r.index + this.r[0].length].map((n) =>
        state.astral ? count16(this.text.slice(0, n)) : n,
      )
    if (!this.places) {
      const re = this.$re.regex(!plainText.test(this.text), this.r.kind)
      const exact = new RegExp(re.source, re.flags.replace('g', 'y') + 'd')
      exact.lastIndex = this.r.index
      this.places = exact.exec(this.text).indices
      if (this.r.kind === 'n') this.places.splice(1, 1)
    }
    return this.places[g].map((n) => (state.astral ? count16(this.text.slice(0, n)) : n))
  }
  item$(g) {
    return this.at(g)
  }
}
defineType('Pattern', () => null, Pattern)
defineType('Match', () => null, Match)
T.Pattern.from$ = T.Match.from$ = 're'
T.Pattern.long$ = 're.Pattern'
T.Match.long$ = 're.Match'
methods(Match.prototype, 'Match', {
  'group 0 *'(...g) {
    if (!g.length) return this.r[0]
    return g.length === 1 ? this.at(g[0]) : new Tuple(g.map((x) => this.at(x)))
  },
  'groups 0 1 default': function (or = null) {
    return new Tuple([...this.r].slice(1).map((x) => x ?? or))
  },
  'groupdict 0 1 default'(or = null) {
    return dictOf(Object.entries(this.$re.names).map(([k, i]) => [k, this.r[i] ?? or]))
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
  'expand 1'(by) {
    return template(this.$re, by)(this)
  },
})
const subject = (s) => {
  if (typeof s !== 'string') throw typeError(`expected string or bytes-like object, got '${nameOf(s)}'`)
  return s
}
const group = (r) =>
  r.length === 1 ? r[0] : r.length === 2 ? (r[1] ?? '') : new Tuple([...r].slice(1).map((x) => x ?? ''))
// The text to put in, with \1 and \g<name>.
function template(p, by) {
  if (!by.includes('\\')) return () => by
  const fail = patternError(by)
  const parts = []
  const number = (n, at) => {
    if (n > p.$groups) fail(`invalid group reference ${n}`, at)
    parts.push(n)
  }
  const rule = /\\(?:g(<([^>]*)(>?))?|(0[0-7]{0,2}|[1-3][0-7]{2}|[1-9]\d?)|([\s\S]?))/g
  let last = 0
  for (const m of by.matchAll(rule)) {
    parts.push(by.slice(last, m.index))
    last = m.index + m[0].length
    const [all, angle, name, close, digits, c] = m
    if (all[1] === 'g') {
      if (!angle) fail('missing <', m.index + 2)
      if (!close) fail(name ? 'missing >, unterminated name' : 'missing group name', m.index + 3)
      if (!name) fail('missing group name', m.index + 3)
      if (/^\d+$/.test(name)) number(+name, m.index + 3)
      else if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(name))
        fail(`bad character in group name ${repr(name)}`, m.index + 3)
      else if (!(name in p.names)) throw err('IndexError', `unknown group name ${repr(name)}`)
      else parts.push(p.names[name])
    } else if (digits) {
      if (digits[0] === '0' || digits.length === 3) parts.push(String.fromCharCode(parseInt(digits, 8)))
      else number(+digits, m.index + 1)
    } else if (!c) fail('bad escape (end of pattern)', m.index)
    else if ('abfnrtv\\'.includes(c))
      parts.push({ a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\' }[c])
    else if (/[a-zA-Z]/.test(c)) fail(`bad escape \\${c}`, m.index)
    else parts.push('\\' + c)
  }
  parts.push(by.slice(last))
  return (m) => parts.map((x) => (typeof x === 'number' ? (m.r[x] ?? '') : x)).join('')
}
function substitute(p, by, s, n = 0) {
  n = idx(n)
  subject(s)
  const f = typeof by === 'function' || by?.$__call__ ? callable(by) : null
  if (!f && typeof by !== 'string')
    throw typeError(`decoding to str: need a bytes-like object, ${nameOf(by)} found`)
  const put = f ?? template(p, by)
  const out = []
  let last = 0
  let count = 0
  for (const r of p.each(s)) {
    if (last < r.index) out.push(s.slice(last, r.index))
    const v = put(new Match(p, r, s, r.whole, r.begin))
    if (v !== null) {
      if (typeof v !== 'string')
        throw typeError(`sequence item ${out.length}: expected str instance, ${nameOf(v)} found`)
      out.push(v)
    }
    last = r.index + r[0].length
    if (++count === n) break
  }
  out.push(s.slice(last))
  return [out.join(''), count]
}
const matching = (kind) => (p, s, from, to) => p.one(s, kind, from, to)
const reTable = {
  'search 2 4 string pos endpos': matching('g'),
  'match 2 4 string pos endpos': matching('y'),
  'fullmatch 2 4 string pos endpos': matching('f'),
  'findall 2 4 string pos endpos': (p, s, from, to) => Array.from(p.each(s, from, to), group),
  'finditer 2 4 string pos endpos'(p, s, from, to) {
    subject(s)
    const all = p.each(s, from, to)
    return new Iter(() => {
      const r = all.next()
      return r.done ? DONE : ok(new Match(p, r.value, s, r.value.whole, r.value.begin))
    }, 'callable_iterator')
  },
  'split 2 3 string maxsplit'(p, s, n = 0) {
    subject(s)
    n = idx(n)
    const out = []
    let last = 0
    let count = 0
    if (n >= 0)
      for (const r of p.each(s)) {
        out.push(s.slice(last, r.index), ...[...r].slice(1).map((x) => x ?? null))
        last = r.index + r[0].length
        if (++count === n) break
      }
    return [...out, s.slice(last)]
  },
  'sub 3 4 repl string count': (p, by, s, n) => substitute(p, by, s, n)[0],
  'subn 3 4 repl string count': (p, by, s, n) => new Tuple(substitute(p, by, s, n)),
}
const reFunctions = {}
for (const spec in reTable) {
  const f = reTable[spec]
  const [name, min, max, ...names] = spec.split(' ')
  const own = names.filter((n) => !/pos$/.test(n))
  reFunctions[`${name} ${min} ${own.length + 2} pattern ${own.join(' ')} flags`] = (p, ...a) => {
    const flags = a.length > own.length ? a.pop() : 0
    return f(pattern(p, flags ?? 0), ...a)
  }
  methods(Pattern.prototype, 'Pattern', {
    [`${name} ${min - 1} ${max - 1} ${names.join(' ')}`](...a) {
      return f(this, ...a)
    },
  })
}
hide(Pattern.prototype, 'eq$', function (b) {
  return b instanceof Pattern && b.$pattern === this.$pattern && b.$flags === this.$flags
})
hide(Pattern.prototype, 'key$', function () {
  return '\0e' + this.$flags + ':' + this.$pattern
})
export const installRe = (flags) =>
  module(
    're',
    {
      ...reFunctions,
      'compile 1 2 pattern flags': (p, f = 0) => pattern(p, f),
      'escape 1 1 pattern': (s) =>
        subject(s).replace(/[\s()[\]{}?*+\-|^$\\.&~#]/g, (c) => (c > '~' ? c : '\\' + c)),
      'purge 0': () => (compiled.clear(), null),
    },
    { ...flags, error: PatternError, PatternError, Pattern: T.Pattern, Match: T.Match },
    'template Scanner prefixmatch',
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
T.FrozenInstanceError = C.done(
  C.cls(
    function () {},
    function () {},
    'FrozenInstanceError',
    'FrozenInstanceError',
    [T.AttributeError],
  ),
)
function dataclass(X, o) {
  const fields = new Map()
  for (const b of [...X.mro].reverse())
    for (const f of b.fields$?.values() || []) if (b !== X) fields.set(f.name, f)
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
    } else
      f = new Field({
        name,
        default: v === undefined ? MISSING : v,
        factory: MISSING,
        init: true,
        repr: true,
        compare: true,
        hash: null,
        kw: o.kw_only,
      })
    if (f.default !== MISSING && (Array.isArray(f.default) || f.default?.unhashable$))
      throw valueError(
        `mutable default <class '${nameOf(f.default)}'> for field ${name} is not allowed: use default_factory`,
      )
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
    const values = names
      .filter((f) => f.default !== MISSING || f.factory !== MISSING)
      .map((f) => (f.factory !== MISSING ? MISSING : f.default))
    values.only = Object.fromEntries(
      only
        .filter((f) => f.default !== MISSING || f.factory !== MISSING)
        .map((f) => [f.name, f.factory !== MISSING ? MISSING : f.default]),
    )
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
      if (a.length !== order.length || only.length || a[a.length - 1] instanceof KW)
        a = bind(meta, values, a)
      for (let i = 0; i < order.length; i++) {
        const v = a[i]
        this['$' + order[i].name] =
          v === MISSING || v === undefined
            ? order[i].factory !== MISSING
              ? callable(order[i].factory)()
              : order[i].default
            : v
      }
      for (const f of rest) if (f.factory !== MISSING) this['$' + f.name] = callable(f.factory)()
      if (post) this.$__post_init__()
      return null
    }
    // bind already ran for keyword calls
    C.put(
      X,
      '__init__',
      Object.assign(init, {
        self: true,
        meta: { ...meta, only: [], extra: null, rest: null, dc: true },
        kw: true,
        cname: '__init__',
        wrap$: true,
      }),
    )
  }
  const list = (o, k) => new Tuple(all.filter((f) => f[k]).map((f) => o['$' + f.name] ?? attr(o, f.name)))
  const add = (k, f) => C.put(X, k, Object.assign(f, { self: true, cname: k }))
  if (o.repr && !has('__repr__'))
    add('__repr__', function () {
      return nested(
        this,
        () =>
          `${this.cls.qual}(${all
            .filter((f) => f.repr)
            .map((f) => f.name + '=' + repr(attr(this, f.name)))
            .join(', ')})`,
        '...',
      )
    })
  if (o.eq && !has('__eq__')) {
    add('__eq__', function (b) {
      if (this === b) return true
      if (b === null || typeof b !== 'object' || b.cls !== this.cls) return C.NotImplemented
      return C.same(list(this, 'compare'), list(b, 'compare'))
    })
  }
  if (o.order)
    for (const [k, f] of [
      ['__lt__', C.lt],
      ['__le__', C.le],
      ['__gt__', C.gt],
      ['__ge__', C.ge],
    ]) {
      if (has(k))
        throw typeError(
          `Cannot overwrite attribute ${k} in class ${X.cname}. Consider using functools.total_ordering`,
        )
      add(k, function (b) {
        return b?.cls === this.cls ? f(list(this, 'compare'), list(b, 'compare')) : C.NotImplemented
      })
    }
  if (o.eq && !has('__hash__')) {
    if (o.frozen || o.unsafe_hash)
      add('__hash__', function () {
        return B.hash(
          new Tuple(
            all
              .filter((f) => (f.hash === null ? f.compare : truthy(f.hash)))
              .map((f) => attr(this, f.name)),
          ),
        )
      })
    else hide(X.proto, '$__hash__', null)
  }
  hide(X.proto, '$__match_args__', new Tuple(names.map((f) => f.name)))
  if (o.frozen) {
    hide(X.proto, 'frozen$', true)
    hide(X.proto, 'ok$', false)
  }
  if (o.slots && X.mro.slice(1, -1).every((b) => b.slots)) {
    X.slots = new Set(fields.keys())
    hide(X.proto, 'slots$', X.slots)
    hide(X.proto, 'ok$', false)
  }
  return X
}
const dcOptions = {
  init: true,
  repr: true,
  eq: true,
  order: false,
  unsafe_hash: false,
  frozen: false,
  match_args: true,
  kw_only: false,
  slots: false,
  weakref_slot: false,
}
const fieldsOf = (v) => {
  const X = typeof v === 'function' ? v : v?.cls
  if (!X?.fields$) throw typeError('must be called with a dataclass type or instance')
  return X.fields$
}
const instance = (v, name) => {
  if (typeof v === 'function' || !v?.cls?.fields$)
    throw typeError(`${name}() should be called on dataclass instances`)
}
const asValue = (v, dict) => {
  if (v?.cls?.fields$ && typeof v === 'object')
    return dict([...v.cls.fields$.keys()].map((k) => [k, asValue(attr(v, k), dict)]))
  if (Array.isArray(v)) return v.map((x) => asValue(x, dict))
  if (v instanceof Tuple) return new Tuple(v.a.map((x) => asValue(x, dict)))
  if (v instanceof Dict)
    return dictOf([...v.entries()].map(([k, x]) => [asValue(k, dict), asValue(x, dict)]))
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
      const o = options('field', kw instanceof KW ? kw.m : null, {
        default: MISSING,
        default_factory: MISSING,
        init: true,
        repr: true,
        compare: true,
        hash: null,
        kw_only: false,
        metadata: null,
      })
      if (o.default !== MISSING && o.default_factory !== MISSING)
        throw valueError('cannot specify both default and default_factory')
      return new Field({
        default: o.default,
        factory: o.default_factory,
        init: truthy(o.init),
        repr: truthy(o.repr),
        compare: truthy(o.compare),
        hash: o.hash,
        kw: truthy(o.kw_only),
      })
    },
    'asdict 1'(v) {
      instance(v, 'asdict')
      return asValue(v, dictOf)
    },
    'astuple 1'(v) {
      instance(v, 'astuple')
      return asValue(v, (p) => new Tuple(p.map((x) => x[1])))
    },
    'is_dataclass 1': (v) => Boolean((typeof v === 'function' ? v : v?.cls)?.fields$),
    'fields 1': (v) =>
      new Tuple(
        [...fieldsOf(v).values()].map((f) => new Module('field', { name: f.name, default: f.default })),
      ),
    'replace 1 1 kw'(v, kw) {
      const all = new Map(
        [...fieldsOf(v).values()].filter((f) => f.init).map((f) => [f.name, attr(v, f.name)]),
      )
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
  const X = C.cls(
    function () {},
    function () {},
    name,
    name,
    [],
  )
  X.enum$ = more
  X.ns = {}
  X.names = []
  return X
}
const Enum = enumBase('Enum', { int: false })
const IntEnum = enumBase('IntEnum', { int: true })
const StrEnum = enumBase('StrEnum', { text: true })
const Flag = enumBase('Flag', { flag: true })
const IntFlag = enumBase('IntFlag', { flag: true, int: true })
const bitsOf = (n) => (n === 0 ? [] : Array.from({ length: 31 }, (_, i) => 2 ** i).filter((b) => n & b))
// class Color(str, Enum)
const mixed = {
  int: enumBase('Enum', { int: true, mixed: true }),
  str: enumBase('Enum', { text: true, mixed: true }),
}
const line = (X, ...more) => (X.mro = [X, ...more, ...(X === Enum ? [] : [Enum]), T.object])
line(IntEnum, T.int)
line(StrEnum, T.str)
line(Flag)
line(IntFlag, T.int, Flag)
line(mixed.int, T.int)
line(mixed.str, T.str)
C.onMix((bases) => {
  const [a, b] = bases
  if (bases.length === 2 && b === Enum && (a === T.int || a === T.str)) return [mixed[a.cname]]
  return bases
})
C.onEnum((X) => {
  const members = (X.members$ = new Map())
  const values = new Map()
  let last = 0
  const G = (...a) => {
    if (a.length !== 1) throw typeError(`${X.cname}() needs exactly one value here`)
    const [v] = a
    if (v?.cls === G) return v
    for (const [x, e] of values) if (same(x, v)) return e
    if (X.enum$.flag && typeof v === 'number' && Number.isInteger(v)) return combine(v)
    if (X.proto.$_missing_) {
      const r = attr(G, '_missing_')(v)
      if (r !== null) return r
    }
    throw valueError(`${repr(v)} is not a valid ${X.qual}`)
  }
  // Several flags together are a value of their own, made when first needed.
  const every = () => [...values.keys()].reduce((x, y) => x | y, 0)
  const combine = (n) => {
    const known = every()
    if (n < 0) n = X.enum$.int && n < -known - 1 ? n >>> 0 : known & n
    for (const [x, e] of values) if (x === n) return e
    if (n & ~known && !X.enum$.int) {
      const wide = Math.max(known, n).toString(2).length
      const show = (x) => '0b0 ' + x.toString(2).padStart(wide, '0')
      throw valueError(`${repr(G)} invalid value ${n}\n    given ${show(n)}\n  allowed ${show(known)}`)
    }
    const names = bitsOf(n).map((b) => [...values].find(([x]) => x === b)?.[1].$name)
    const rest = n & ~known
    const e = Object.create(G.proto)
    e.$value = e.$_value_ = n
    e.$name = e.$_name_ = n
      ? [...names.filter(Boolean), ...(rest ? [G.hexRest$ ? '0x' + rest.toString(16) : rest] : [])].join(
          '|',
        )
      : null
    values.set(n, e)
    return e
  }
  for (const k of Object.keys(X)) G[k] = X[k]
  hide(G.proto, 'cls', G)
  G.mro = [G, ...X.mro.slice(1)]
  X.real = G
  // Methods first, because __init__ of a class runs for each member above it.
  const isMember = (k) => typeof X.ns[k] !== 'function' && !/^_/.test(k)
  for (const k of X.names) if (!isMember(k)) C.put(G, k, X.ns[k])
  for (const k of X.names) {
    if (!isMember(k)) continue
    let v = X.ns[k]
    if (v instanceof Auto)
      v =
        X.enum$.mixed && X.enum$.text
          ? String(last + 1)
          : X.enum$.text
            ? k.toLowerCase()
            : X.enum$.flag
              ? last
                ? 2 ** last.toString(2).length
                : 1
              : last + 1
    if (typeof v === 'number') last = Math.max(last, v)
    let e
    for (const [x, m] of values) if (same(x, v)) e = m
    if (!e) {
      e = Object.create(G.proto)
      e.$value = v
      e.$name = k
      hide(e, '$_value_', v)
      hide(e, '$_name_', k)
      if (typeof G.proto.$__init__ === 'function' && G.proto.$__init__ !== T.object.proto.$__init__)
        e.$__init__(...(v instanceof Tuple ? v.a : [v]))
      values.set(v, e)
    }
    members.set(k, e)
    hide(G.proto, '$' + k, e)
  }
  const add = (k, f) => {
    if (!(k in X.ns)) hide(G.proto, k.startsWith('$') ? k : k, f)
  }
  const { enum$: kind } = X
  if (kind.flag) {
    G.listed$ = [...values].filter(([n]) => bitsOf(n).length === 1).map(([, e]) => e)
    const other = (f) =>
      function (b) {
        if (kind.int && typeof b === 'number') return combine(f(this.$value, b))
        return b?.cls === G ? combine(f(this.$value, b.$value)) : C.NotImplemented
      }
    const ops = { __or__: (a, b) => a | b, __and__: (a, b) => a & b, __xor__: (a, b) => a ^ b }
    for (const k in ops) {
      hide(G.proto, '$' + k, Object.assign(other(ops[k]), { self: true, bi: true, cname: k }))
      hide(G.proto, '$' + k.replace('__', '__r'), G.proto['$' + k])
    }
    const own = {
      __invert__() {
        return combine(~this.$value)
      },
      __bool__() {
        return this.$value !== 0
      },
      __contains__(b) {
        if (b?.cls !== G)
          throw typeError(`unsupported operand type(s) for 'in': '${nameOf(b)}' and '${X.cname}'`)
        return (b.$value & this.$value) === b.$value
      },
      __iter__() {
        return iter(bitsOf(this.$value).map(combine))
      },
      __len__() {
        return bitsOf(this.$value).length
      },
    }
    for (const k in own) hide(G.proto, '$' + k, Object.assign(own[k], { self: true, bi: true, cname: k }))
  }
  if (!X.names.includes('__str__'))
    add('str$', function () {
      if (!kind.mixed && (kind.int || kind.text)) return String(this.$value)
      return this.$name === null ? `${X.cname}(0)` : `${X.cname}.${this.$name}`
    })
  add('repr$', function () {
    return `<${X.cname}${this.$name === null ? '' : '.' + this.$name}: ${repr(this.$value)}>`
  })
  if (kind.int || kind.text) {
    const plain = (v) => (v?.cls?.enum$ ? v.$value : v)
    const as = (k, f) =>
      hide(
        G.proto,
        '$' + k,
        Object.assign(
          function (b) {
            return f(this.$value, plain(b))
          },
          { self: true, bi: true, cname: k },
        ),
      )
    as('__eq__', (a, b) => C.eq(a, b))
    as('__lt__', C.lt)
    as('__le__', C.le)
    as('__gt__', C.gt)
    as('__ge__', C.ge)
    as('__add__', C.add)
    as('__radd__', (a, b) => C.add(b, a))
    if (kind.int) {
      for (const [k, s] of Object.entries(signs)) {
        if (kind.flag && '|&^'.includes(s)) continue
        as(`__${k.replace('_', '')}__`, op(s))
        as(`__r${k.replace('_', '')}__`, (a, b) => operate(s, b, a))
      }
      as('__index__', (a) => a)
      as('__int__', (a) => a)
      as('__float__', (a) => flt(toFloat(a)))
      if (!kind.flag) as('__bool__', (a) => a !== 0)
    } else {
      as('__len__', (a) => len(a))
      as('__iter__', (a) => iter(a))
      as('__contains__', (a, b) => contains(a, b))
      as('__getitem__', (a, b) => getitem(a, b))
      as('__mul__', C.mul)
      as('__rmul__', C.mul)
      as('__mod__', C.mod)
      for (const p of Object.getOwnPropertyNames(String.prototype)) {
        const f = String.prototype[p]
        if (p[0] !== '$' || !f?.bi || p in X.proto || p.slice(1) in X.ns) continue
        hide(
          G.proto,
          p,
          Object.assign(function (...a) {
            return f.apply(this.$value, a)
          }, f),
        )
      }
    }
    hide(G.proto, '$__hash__', undefined)
    hide(G.proto, 'key$', function () {
      return key(this.$value)
    })
  }
  if (X.ns.__eq__ && !X.ns.__hash__) hide(G.proto, '$__hash__', null)
  return G
})
module(
  'enum',
  {
    'auto 0': () => new Auto(),
    'unique 1'(X) {
      const twice = [...(X.members$ || [])].filter(([k, e]) => k !== e.$name)
      if (twice.length)
        throw valueError(
          `duplicate values found in ${repr(X)}: ${twice.map(([k, e]) => `${k} -> ${e.$name}`).join(', ')}`,
        )
      return X
    },
  },
  { Enum, IntEnum, StrEnum, Flag, IntFlag },
  'EnumMeta EnumType member nonmember verify CONTINUOUS',
)

{
  const X = C.cls(
    function () {},
    function () {},
    'RegexFlag',
    'RegexFlag',
    [IntFlag],
  )
  X.hexRest$ = true
  X.ns = {
    NOFLAG: 0,
    ASCII: 256,
    A: 256,
    IGNORECASE: 2,
    I: 2,
    LOCALE: 4,
    L: 4,
    UNICODE: 32,
    U: 32,
    MULTILINE: 8,
    M: 8,
    DOTALL: 16,
    S: 16,
    VERBOSE: 64,
    X: 64,
    DEBUG: 128,
  }
  const F = C.done(X)
  F.from$ = 're'
  F.user = false
  const text = function () {
    return this.$value
      ? this.$name
          .split('|')
          .map((n) => (n[0] === '0' ? n : 're.' + n))
          .join('|')
      : 're.NOFLAG'
  }
  hide(F.proto, 'repr$', text)
  hide(F.proto, 'str$', text)
  installRe({ ...Object.fromEntries(F.members$), RegexFlag: F })
}

install(module, modules)
// typing.NamedTuple as a base class
export function finishNamed(X) {
  if (X.bases.includes(TypedBase)) return typedDict(X.cname)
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
    throw err(
      'ImportError',
      `the module '${name}' isn’t available here. These are: ${Object.keys(modules)
        .filter((n) => n[0] !== '_')
        .sort()
        .join(', ')}`,
    )
  const e = err('ModuleNotFoundError', `No module named '${name}'`)
  e.$name = name
  throw e
}
export function pull(name, what) {
  const m = load(name)
  const v = m['$' + what]
  if (v !== undefined) return v
  if (m.known$.includes(what)) throw err('ImportError', `${name}.${what} isn’t supported here`)
  throw err('ImportError', `cannot import name '${what}' from '${name}' (unknown location)`)
}
// After `from x import *`, a name that x has in Python but not here gets a clear message.
export function star(name) {
  for (const k of load(name).known$) if (k) (state.starred ??= new Map()).set(k, name)
}
export const exportsOf = (name) =>
  Object.keys(modules[name] || {})
    .filter((k) => /^\$[^_]/.test(k))
    .map((k) => k.slice(1))
void enumerate
void int
void max2
void reversed
void next
