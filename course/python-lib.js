// The built-in functions, types and methods of the Python engine. The modules are in python-modules.js.
import * as C from './python-core.js'
import { ascii, format, makeTrans, methods, roundFloat } from './python-text.js'

const {
  T,
  Dict,
  DONE,
  Exc,
  Float,
  FrozenSet,
  Gen,
  Items,
  Iter,
  KW,
  Keys,
  Obj,
  PySet,
  Range,
  Tuple,
  Values,
  add,
  attr,
  callable,
  defineType,
  delattr,
  dictOf,
  err,
  extend,
  find,
  flt,
  getitem,
  hooks,
  idx,
  it,
  iter,
  listOf,
  key,
  len,
  less,
  nameOf,
  next,
  operate,
  repr,
  same,
  setOf,
  setOp,
  setattr,
  state,
  str,
  text,
  toFloat,
  truthy,
  typeError,
  typeOf,
  unsupported,
  updateDict,
} = C
const valueError = (m) => err('ValueError', m)
const isInt = Number.isInteger
const numeric = (v) =>
  typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean' || v instanceof Float
export const isFloat = (v) => (typeof v === 'number' ? !isInt(v) : v instanceof Float)
const floatValue = (v) => (v instanceof Float ? v.v : v)
const norm = (x) => (x <= 9007199254740991n && x >= -9007199254740991n ? Number(x) : x)
export const big = (v) => BigInt(typeof v === 'boolean' ? +v : v)
// Options that may only be given by name.
export function options(name, kw, defaults) {
  if (!kw) return defaults
  const out = { ...defaults }
  for (const [k, v] of kw) {
    if (!(k in defaults)) throw C.unknown(name, k, Object.keys(defaults))
    out[k] = v
  }
  return out
}
export const lastKw = (a) => (a.length && a[a.length - 1] instanceof KW ? a.pop().m : null)

// ---------- Types ----------
class Hidden {}
const type = (...a) => {
  if (a.length === 1) return typeOf(a[0])
  if (a.length !== 3) throw typeError('type() takes 1 or 3 arguments')
  const [name, bases, ns] = a
  const K = function () {}
  const X = C.cls((...b) => C.construct(X, b), K, name, name, [...bases.a])
  for (const [k, v] of ns.entries()) X.ns[k] = v
  return C.done(X)
}
defineType('type', type, Hidden)
defineType('EnumType', () => null, class {}, T.type)
defineType('ABCMeta', () => null, class {}, T.type)

// Digits of other scripts also count: int('٣') is 3.
const digits = (s) =>
  s.replace(/\p{Nd}/gu, (c) => {
    let k = 0
    while (/\p{Nd}/u.test(String.fromCodePoint(c.codePointAt(0) - k - 1))) k++
    return String(k % 10)
  })
function parseInteger(s, base) {
  const bad = () => valueError(`invalid literal for int() with base ${base}: ${repr(s)}`)
  let t = s.trim().toLowerCase()
  let negative = false
  if (/^[-+]/.test(t)) {
    negative = t[0] === '-'
    t = t.slice(1)
  }
  if (/[^\0-\x7f]/.test(t)) t = digits(t)
  const prefix = { '0x': 16, '0o': 8, '0b': 2 }[t.slice(0, 2)]
  let b = base
  if (prefix && (base === 0 || base === prefix)) {
    b = prefix
    t = t.slice(2).replace(/^_/, '')
  } else if (base === 0) {
    b = 10
    if (/^0[0_]*[1-9]/.test(t)) throw bad()
  }
  if (!/^[\da-z]+(?:_[\da-z]+)*$/.test(t)) throw bad()
  t = t.replaceAll('_', '')
  if (b === 10) {
    if (!/^\d+$/.test(t)) throw bad()
    const n = t.length < 16 ? +t : norm(BigInt(t))
    if (t.length > 4300)
      throw valueError(
        'Exceeds the limit (4300 digits) for integer string conversion: value has ' +
          t.length +
          ' digits; use sys.set_int_max_str_digits() to increase the limit',
      )
    return negative ? (0 - 0 === n ? 0 : typeof n === 'bigint' ? -n : 0 - n) : n
  }
  let n = 0n
  for (const c of t) {
    const d = parseInt(c, 36)
    if (d >= b) throw bad()
    n = n * BigInt(b) + BigInt(d)
  }
  return norm(negative ? -n : n)
}
export function int(v, base) {
  if (v === undefined) return 0
  if (base !== undefined) {
    base = idx(base)
    if (typeof v !== 'string') throw typeError("int() can't convert non-string with explicit base")
    if (base !== 0 && (base < 2 || base > 36)) throw valueError('int() base must be >= 2 and <= 36, or 0')
    return parseInteger(v, base)
  }
  if (typeof v === 'number' && isInt(v)) return v
  if (typeof v === 'string') return parseInteger(v, 10)
  if (typeof v === 'boolean') return +v
  if (typeof v === 'bigint') return v
  if (typeof v === 'number' || v instanceof Float) return truncate(v)
  if (v?.$__int__) return v.$__int__()
  if (v?.$__index__) return v.$__index__()
  throw typeError(
    `int() argument must be a string, a bytes-like object or a real number, not '${nameOf(v)}'`,
  )
}
export function truncate(v, f = Math.trunc) {
  if (typeof v === 'boolean') return +v
  if (typeof v === 'bigint' || (typeof v === 'number' && isInt(v))) return v
  v = floatValue(v)
  if (v !== v) throw valueError('cannot convert float NaN to integer')
  if (!Number.isFinite(v)) throw err('OverflowError', 'cannot convert float infinity to integer')
  const r = f(v)
  return Number.isSafeInteger(r) ? r + 0 : BigInt(r)
}
defineType('int', int, class {})
int.names = ['', 'base']
Object.defineProperty(Number.prototype, 'cls', { value: T.int, writable: true, configurable: true })
const bool = (v) => (v === undefined ? false : truthy(v))
defineType('bool', bool, class {}, T.int)
const float = (v) => {
  if (v === undefined) return new Float(0)
  if (typeof v === 'string') {
    let t = v.trim().toLowerCase()
    if (/[^\0-\x7f]/.test(t)) t = digits(t)
    const special = /^([-+]?)(inf|infinity|nan)$/.exec(t)
    if (special) return special[2] === 'nan' ? NaN : special[1] === '-' ? -Infinity : Infinity
    if (!/^[-+]?(?:\d+(?:_\d+)*\.?(?:\d+(?:_\d+)*)?|\.\d+(?:_\d+)*)(?:e[-+]?\d+)?$/.test(t))
      throw valueError(`could not convert string to float: ${repr(v)}`)
    return flt(Number(t.replaceAll('_', '')))
  }
  if (v instanceof Float) return v
  if (numeric(v)) return flt(toFloat(v))
  if (v?.$__float__) return v.$__float__()
  if (v?.$__index__) return flt(toFloat(v.$__index__()))
  throw typeError(`float() argument must be a string or a real number, not '${nameOf(v)}'`)
}
defineType('float', float, Float)
defineType(
  'str',
  (v, encoding) => {
    if (encoding !== undefined)
      throw typeError(
        typeof encoding === 'string'
          ? `decoding to str: need a bytes-like object, ${nameOf(v)} found`
          : `str() argument 'encoding' must be str, not ${nameOf(encoding)}`,
      )
    return v === undefined ? '' : str(v)
  },
  String,
)
T.str.names = ['object', 'encoding', 'errors']
const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v.slice() : listOf(v))
defineType('list', (v) => (Array.isArray(v) && v.cls.user ? [...v] : list(v)), Array)
const tuple = (v) =>
  v === undefined
    ? new Tuple([])
    : v instanceof Tuple && !v.cls.user
      ? v
      : new Tuple(Array.isArray(v) ? [...v] : listOf(v))
defineType('tuple', tuple, Tuple)
const kwType = (f) => {
  f.kw = true
  return f
}
const dict = kwType((...a) => {
  const kw = lastKw(a)
  if (a.length > 1) throw typeError(`dict expected at most 1 argument, got ${a.length}`)
  const d = new Dict()
  if (a.length && a[0] === null) it(null)
  updateDict(d, a[0], kw)
  return d
})
defineType('dict', dict, Dict)
const set = (v) =>
  v === undefined ? new PySet() : setOf(v instanceof Dict || v instanceof PySet ? v : it(v))
defineType('set', set, PySet)
defineType(
  'frozenset',
  (v) =>
    v === undefined
      ? new FrozenSet()
      : v instanceof FrozenSet
        ? v
        : setOf(v instanceof Dict || v instanceof PySet ? v : it(v), FrozenSet),
  FrozenSet,
)
defineType('property', C.property, Hidden)
defineType('staticmethod', C.staticMethod, class {})
defineType('classmethod', C.classMethod, class {})
T.range.min = 1
T.range.max = 3
export const limits = { int: 2, bool: 1, float: 1, str: 3, list: 1, tuple: 1, set: 1, frozenset: 1 }

// What a subclass of a built-in type does with its arguments.
const startWith = (proto, f) =>
  Object.defineProperty(proto, '$__init__', {
    value: Object.assign(f, { self: true, kw: true, bi: true, cname: '__init__' }),
    writable: true,
    configurable: true,
  })
startWith(Array.prototype, function (v) {
  this.length = 0
  if (v !== undefined) extend(this, it(v))
  return null
})
startWith(Dict.prototype, function (...a) {
  const kw = lastKw(a)
  updateDict(this, a[0], kw)
  return null
})
startWith(PySet.prototype, function (v) {
  if (v !== undefined) for (const x of it(v)) this.add(x)
  return null
})

// ---------- Methods of list, tuple, dict and set ----------
methods(Array.prototype, 'list', {
  'append 1'(v) {
    if (this.push(v) > 16777216) C.full()
    return null
  },
  'pop 0 1'(i) {
    if (!this.length) throw err('IndexError', 'pop from empty list')
    if (i === undefined || i === -1) return this.pop()
    if (i === 0) return this.shift()
    i = idx(i)
    if (i < 0) i += this.length
    if (i < 0 || i >= this.length) throw err('IndexError', 'pop index out of range')
    return this.splice(i, 1)[0]
  },
  'extend 1'(v) {
    extend(this, v)
    return null
  },
  'insert 2'(i, v) {
    i = idx(i)
    if (i < 0) i = Math.max(0, i + this.length)
    if (i === 0) this.unshift(v)
    else if (i >= this.length) this.push(v)
    else this.splice(i, 0, v)
    return null
  },
  'remove 1'(v) {
    const i = find(this, v)
    if (i < 0) throw valueError('list.remove(x): x not in list')
    this.splice(i, 1)
    return null
  },
  'index 1 3'(v, from, to) {
    const i = position(this, v, from, to)
    if (i < 0) throw valueError('list.index(x): x not in list')
    return i
  },
  'count 1'(v) {
    return count(this, v)
  },
  'clear 0'() {
    this.length = 0
    return null
  },
  'copy 0'() {
    return this.slice()
  },
  'reverse 0'() {
    this.reverse()
    return null
  },
  'sort 0 0 kw'(kw) {
    if (kw !== undefined && !(kw instanceof KW)) throw typeError('sort() takes no positional arguments')
    const o = options('sort', kw?.m, { key: null, reverse: false })
    sortList(this, o.key, truthy(o.reverse))
    return null
  },
})
const position = (a, v, from, to) => {
  const n = a.length
  from = from === undefined ? 0 : idx(from)
  to = to === undefined ? n : idx(to)
  return find(a, v, from < 0 ? Math.max(0, from + n) : from, to < 0 ? to + n : to)
}
const count = (a, v) => {
  let n = 0
  for (let i = find(a, v); i >= 0; i = find(a, v, i + 1)) n++
  return n
}
methods(Tuple.prototype, 'tuple', {
  'index 1 3'(v, from, to) {
    const i = position(this.a, v, from, to)
    if (i < 0) throw valueError('tuple.index(x): x not in tuple')
    return i
  },
  'count 1'(v) {
    return count(this.a, v)
  },
})
methods(Range.prototype, 'range', {
  'index 1'(v) {
    if (!this.has$(v)) throw valueError('range.index(x): x not in range')
    return (Number(floatValue(v)) - this.$start) / this.$step
  },
  'count 1'(v) {
    return +this.has$(v)
  },
})
Object.defineProperty(Range.prototype, '$__reversed__', {
  value: Object.assign(
    function () {
      const { $start: a, $step: s, n } = this
      return new Range(a + (n - 1) * s, a - s, -s)
    },
    { self: true, bi: true },
  ),
})
methods(Dict.prototype, 'dict', {
  'get 1 2'(k, or = null) {
    const v = this.m.get(key(k))
    return v === undefined ? or : v
  },
  'keys 0'() {
    return new Keys(this)
  },
  'values 0'() {
    return new Values(this)
  },
  'items 0'() {
    return new Items(this)
  },
  'pop 1 2'(k, or) {
    if (!arguments.length) throw typeError('pop expected at least 1 argument, got 0')
    const v = this.m.size ? this.get(k) : undefined
    if (v === undefined) {
      if (or !== undefined) return or
      throw err('KeyError', k)
    }
    this.del(k)
    return v
  },
  'popitem 0'() {
    if (!this.m.size) throw err('KeyError', 'popitem(): dictionary is empty')
    let last
    for (last of this.m);
    return this.take$(last)
  },
  'setdefault 1 2'(k, or = null) {
    const v = this.get(k)
    if (v !== undefined) return v
    this.put(k, or)
    return or
  },
  'update 0 1 kw'(...a) {
    const kw = lastKw(a)
    updateDict(this, a[0], kw)
    return null
  },
  'clear 0'() {
    this.m.clear()
    this.o = null
    return null
  },
  'copy 0'() {
    return this.copy$()
  },
  'fromkeys 1 2'(keys, v) {
    return dict.$fromkeys(keys, v)
  },
})
Dict.prototype.take$ = function ([h, v]) {
  const k = this.at(h)
  this.m.delete(h)
  this.o?.delete(h)
  return new Tuple([k, v])
}
Object.defineProperty(Dict.prototype, 'take$', { enumerable: false })
dict.$fromkeys = Object.assign(
  (keys, v = null) => {
    if (keys === undefined) throw typeError('fromkeys expected at least 1 argument, got 0')
    const d = new Dict()
    for (const k of it(keys)) d.put(k, v)
    return d
  },
  { bi: true, cname: 'fromkeys' },
)
Object.defineProperty(Dict.prototype, '$__reversed__', {
  configurable: true,
  value: Object.assign(
    function () {
      return iter([...this].reverse())
    },
    { self: true, bi: true },
  ),
})
for (const V of [Keys, Values, Items])
  Object.defineProperty(V.prototype, '$__reversed__', {
    value: Object.assign(
      function () {
        return iter([...this].reverse())
      },
      { self: true, bi: true },
    ),
  })
// The message names only the value itself in these methods.
const plain = (f) => {
  try {
    return f()
  } catch (e) {
    throw e.unhashable ? typeError(`unhashable type: '${e.unhashable}'`) : e
  }
}
const others = (a) => a.map((x) => (x instanceof PySet ? x : plain(() => setOf(it(x)))))
const reading = {
  'copy 0'() {
    return this.constructor === FrozenSet
      ? this
      : setOf(this, this.constructor === FrozenSet ? FrozenSet : PySet)
  },
  'union 0 *'(...a) {
    const s = setOf(this, this instanceof FrozenSet ? FrozenSet : PySet)
    for (const b of a)
      if (b instanceof PySet) C.addAll(s, b)
      else for (const v of it(b)) s.add(v)
    return s
  },
  'intersection 0 *'(...a) {
    const js = this instanceof FrozenSet ? FrozenSet : PySet
    if (!a.length) return setOf(this, js)
    let s = this
    for (const b of a) {
      if (b instanceof PySet) s = setOp('&', s, b)
      else {
        const r = new js()
        for (const v of plain(() => listOf(b).filter((x) => s.m.has(key(x, 'set element'))))) r.add(v)
        s = r
      }
    }
    return s
  },
  'difference 0 *'(...a) {
    const js = this instanceof FrozenSet ? FrozenSet : PySet
    let s = a[0] instanceof PySet ? setOp('-', this, a[0]) : setOf(this, js)
    a.forEach((b, i) => {
      if (i || !(b instanceof PySet)) for (const v of it(b)) s.del(v)
    })
    return s
  },
  'symmetric_difference 1'(b) {
    if (b instanceof PySet) return setOp('^', this, b)
    const s = setOf(it(b), this instanceof FrozenSet ? FrozenSet : PySet)
    C.toggle(s, this)
    return s
  },
  'issubset 1'(b) {
    return this.cmp$('<=', others([b])[0])
  },
  'issuperset 1'(b) {
    if (b instanceof PySet) return this.cmp$('>=', b)
    for (const v of it(b)) if (!this.m.has(key(v, 'set element'))) return false
    return true
  },
  'isdisjoint 1'(b) {
    for (const v of it(b)) if (this.m.has(key(v, 'set element'))) return false
    return true
  },
}
methods(FrozenSet.prototype, 'frozenset', reading)
const replace = (s, r) => {
  s.become(r)
  return null
}
methods(PySet.prototype, 'set', {
  ...Object.fromEntries(
    Object.entries(reading).map(([k, f]) => [
      k,
      (0,
      {
        f(...a) {
          return f.apply(this, a)
        },
      }).f,
    ]),
  ),
  'add 1'(v) {
    this.add(v)
    return null
  },
  'remove 1'(v) {
    if (!this.del(v)) throw err('KeyError', v)
    return null
  },
  'discard 1'(v) {
    this.del(v)
    return null
  },
  'pop 0'() {
    if (arguments.length) throw typeError(`set.pop() takes no arguments (${arguments.length} given)`)
    return C.popSet(this)
  },
  'clear 0'() {
    this.become(new PySet())
    return null
  },
  'update 0 *'(...a) {
    for (const b of a)
      if (b instanceof PySet) C.addAll(this, b)
      else for (const v of it(b)) this.add(v)
    return null
  },
  'intersection_update 0 *'(...a) {
    return replace(this, reading['intersection 0 *'].apply(this, a))
  },
  'difference_update 0 *'(...a) {
    for (const b of a) for (const v of b === this ? listOf(b) : it(b)) this.del(v)
    this.turn = null
    return null
  },
  'symmetric_difference_update 1'(b) {
    C.toggle(this, b instanceof PySet && b !== this ? b : setOf(b === this ? b : it(b)))
    this.turn = null
    return null
  },
})
// Numbers. In code that isn’t strict, like the bundle of the app, `this` is an object around the number.
const bare = (v) => v.valueOf()
const numberMethods = {
  'bit_length 0'() {
    return whole(bare(this)).toString(2).replace('-', '').replace(/^0$/, '').length
  },
  'bit_count 0'() {
    return whole(bare(this)).toString(2).replace(/[^1]/g, '').length
  },
  'is_integer 0'() {
    const v = floatValue(bare(this))
    return typeof v !== 'number' || (Number.isFinite(v) && isInt(v))
  },
  'conjugate 0'() {
    return whole(bare(this))
  },
  'as_integer_ratio 0'() {
    if (!isFloat(bare(this))) return new Tuple([whole(bare(this)), 1])
    let x = floatValue(bare(this))
    if (x !== x) throw valueError('cannot convert NaN to integer ratio')
    if (!Number.isFinite(x)) throw err('OverflowError', 'cannot convert Infinity to integer ratio')
    let d = 1n
    while (!isInt(x)) {
      x *= 2
      d *= 2n
    }
    return new Tuple([norm(BigInt(x)), norm(d)])
  },
}
const whole = (v) => {
  return typeof v === 'boolean' ? +v : v
}
for (const p of [Number.prototype, BigInt.prototype, Boolean.prototype])
  methods(p, 'int', { ...copyTable(numberMethods) })
{
  const { 'bit_length 0': _, 'bit_count 0': __, ...rest } = copyTable(numberMethods)
  methods(Float.prototype, 'float', rest)
}
// A float that isn’t whole is a number in JavaScript too, but it has no methods of an int.
for (const k of ['bit_length', 'bit_count']) {
  const f = Number.prototype['$' + k]
  Object.defineProperty(Number.prototype, '$' + k, {
    configurable: true,
    get() {
      return Number.isInteger(+this) ? f : undefined
    },
  })
}
for (const [k, or] of [
  ['numerator', null],
  ['denominator', 1],
  ['imag', 0],
])
  for (const p of [Number.prototype, BigInt.prototype, Boolean.prototype, Float.prototype])
    Object.defineProperty(p, '$' + k, {
      configurable: true,
      get() {
        const v = bare(this)
        if (isFloat(v)) return k === 'imag' ? new Float(0) : undefined
        return or === null ? whole(v) : or
      },
    })
function copyTable(t) {
  return Object.fromEntries(
    Object.entries(t).map(([k, f]) => [
      k,
      (0,
      {
        f() {
          return f.call(this)
        },
      }).f,
    ]),
  )
}
for (const p of [Number.prototype, BigInt.prototype, Boolean.prototype, Float.prototype])
  Object.defineProperty(p, '$real', {
    get() {
      return whole(bare(this))
    },
  })
Object.defineProperty(C.Slice.prototype, '$indices', {
  value: Object.assign(
    function (n) {
      return new Tuple(C.bounds(idx(n), this.$start, this.$stop, this.$step).slice(0, 3))
    },
    { self: true, bi: true, cname: 'indices', own: 'slice', min: 1, max: 1 },
  ),
})
// Types find their methods on these.
T.int.proto = Number.prototype
T.bool.proto = Boolean.prototype
T.str.$maketrans = Object.assign((...a) => makeTrans(...a), { bi: true, cname: 'maketrans' })

// ---------- Sorting ----------
const byNumber = (a, b) => a - b
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
function kindOf(a) {
  let numbers = true
  let words = !state.astral
  for (let i = 0; i < a.length && (numbers || words); i++) {
    const v = a[i]
    if (typeof v !== 'number' || v !== v) numbers = false
    if (typeof v !== 'string') words = false
  }
  return numbers ? 'n' : words ? 's' : ''
}
const order = (a, b) => {
  if (a instanceof Tuple && b instanceof Tuple) {
    const x = a.a[0]
    const y = b.a[0]
    if (typeof x === 'number' && typeof y === 'number' && x !== y && x === x && y === y)
      return x < y ? -1 : 1
  }
  return less(a, b) ? -1 : less(b, a) ? 1 : 0
}
export function sortList(a, by, reverse) {
  if (by === null || !a.length) return sortNow(a, a, by, reverse)
  // While it sorts, the list looks empty, as in CPython.
  const all = a.splice(0)
  try {
    sortNow(all, all, by, reverse)
  } finally {
    const changed = a.length
    a.length = 0
    for (let i = 0; i < all.length; i++) a.push(all[i])
    if (changed) throw valueError('list modified during sort')
  }
  return a
}
function sortNow(a, _, by, reverse) {
  if (a.length < 2) {
    if (by !== null && a.length) callable(by)(a[0])
    return a
  }
  if (by === null) {
    const kind = kindOf(a)
    if (kind === 'n') {
      const f = Float64Array.from(a).sort()
      const n = a.length
      if (reverse) for (let i = 0; i < n; i++) a[i] = f[n - 1 - i]
      else for (let i = 0; i < n; i++) a[i] = f[i]
      return a
    }
    if (kind === 's') return a.sort(reverse ? (x, y) => byText(y, x) : byText)
    return general(a, a, reverse)
  }
  const f = callable(by)
  const keys = new Array(a.length)
  for (let i = 0; i < a.length; i++) keys[i] = f(a[i])
  return general(a, keys, reverse)
}
// The same comparisons as CPython in a list this short, so that values without an order give the same message
// and a __lt__ that prints shows the same lines: find a run that is in order, then insert the rest one by one.
function bySteps(a, keys, reverse) {
  const n = a.length
  const own = a === keys
  // Two lists, because objects that hold both would take longer to make than to sort.
  const k = Array.from(keys)
  const v = own ? k : Array.from(a)
  if (reverse) {
    k.reverse()
    if (!own) v.reverse()
  }
  const lower = (i, j) => less(k[i], k[j])
  const swap = (list, i, j) => {
    const x = list[i]
    list[i] = list[j]
    list[j] = x
  }
  const flip = (from, to) => {
    for (to--; from < to; from++, to--) {
      swap(k, from, to)
      if (!own) swap(v, from, to)
    }
  }
  let run = 1
  while (run < n && !lower(run, run - 1)) run++
  if (run < n && !(run > 1 && lower(0, run - 1))) {
    // It goes down. Equal items keep their order.
    if (run > 1) flip(0, run)
    let equal = 0
    for (run++; run < n; run++) {
      if (lower(run, run - 1)) {
        if (equal) flip(run - equal - 1, run)
        equal = 0
      } else if (lower(run - 1, run)) break
      else equal++
    }
    if (equal) flip(run - equal - 1, run)
    flip(0, run)
    while (run < n && !lower(run, run - 1)) run++
  }
  for (; run < n; run++) {
    const by = k[run]
    const item = v[run]
    let from = 0
    let to = run
    while (from < to) {
      const mid = (from + to) >> 1
      if (less(by, k[mid])) to = mid
      else from = mid + 1
    }
    for (let i = run; i > from; i--) {
      k[i] = k[i - 1]
      if (!own) v[i] = v[i - 1]
    }
    k[from] = by
    v[from] = item
  }
  if (reverse) v.reverse()
  for (let i = 0; i < n; i++) a[i] = v[i]
  return a
}
function general(a, keys, reverse) {
  const n = a.length
  const kind = kindOf(keys)
  const items = new Array(n)
  const compare = kind === 'n' ? byNumber : kind === 's' ? byText : order
  if (!kind && n < 64) return bySteps(a, keys, reverse)
  if (!kind)
    for (let i = 1; i < n; i++)
      if (reverse) less(keys[n - 1 - i], keys[n - i])
      else less(keys[i], keys[i - 1])
  for (let i = 0; i < n; i++) items[i] = { k: keys[i], v: a[i] }
  items.sort(reverse ? (x, y) => compare(y.k, x.k) : (x, y) => compare(x.k, y.k))
  for (let i = 0; i < n; i++) a[i] = items[i].v
  return a
}

// ---------- Functions ----------
export const iterator = (next, name) => new Iter(next, name)
const starts = (v) => it(v)[Symbol.iterator]()
function best(name, sign) {
  const better = (a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return sign > 0 ? a > b : a < b
    return truthy(sign > 0 ? C.gt(a, b) : C.lt(a, b))
  }
  const f = function (...a) {
    const kw = lastKw(a)
    const o = options(name, kw, { key: null, default: undefined })
    if (!a.length) throw typeError(`${name} expected at least 1 argument, got 0`)
    if (a.length > 1 && o.default !== undefined)
      throw typeError(`Cannot specify a default for ${name}() with multiple positional arguments`)
    const by = o.key === null ? null : callable(o.key)
    let top
    let topKey
    for (const v of a.length > 1 ? a : it(a[0])) {
      const k = by ? by(v) : v
      if (top === undefined || better(k, topKey)) {
        top = v
        topKey = k
      }
    }
    if (top !== undefined) return top
    if (o.default !== undefined) return o.default
    throw valueError(`${name}() iterable argument is empty`)
  }
  f.kw = true
  return f
}
export function isInstance(v, t) {
  if (t instanceof Tuple) return t.a.some((x) => isInstance(v, x))
  if (t instanceof C.Union) return t.a.some((x) => isInstance(v, x))
  if (t instanceof C.Alias) throw typeError('isinstance() argument 2 cannot be a parameterized generic')
  if (t?.check$) return t.check$(v)
  if (typeof t !== 'function' || !t.mro)
    throw typeError('isinstance() arg 2 must be a type, a tuple of types, or a union')
  return typeOf(v).mro.includes(t)
}
// An array as it is, and anything else in pieces, because it may never end.
function* parts(items) {
  if (Array.isArray(items)) return yield items
  let piece = []
  for (const v of items)
    if (piece.push(v) === 1000) {
      yield piece
      piece = []
    }
  yield piece
}
export function sum(items, from) {
  if (from instanceof KW) from = options('sum', from.m, { start: 0 }).start
  let total = from ?? 0
  if (typeof total === 'string') throw typeError("sum() can't sum strings [use ''.join(seq) instead]")
  // Python adds floats with a correction for lost digits.
  const i = it(items)
  if (typeof total === 'number' || total instanceof Float) {
    // Whole numbers first, then floats from the first float on, and then anything else.
    let mode = isFloat(total) ? 'float' : 'int'
    let s = Number(total)
    let c = 0
    const close = (next) => {
      mode = next
      total = flt(c && Number.isFinite(c) ? s + c : s)
    }
    for (const all of parts(i)) {
      let at = 0
      while (mode === 'int' && at < all.length) {
        const v = all[at++]
        const r = typeof v === 'number' && typeof total === 'number' && isInt(v) ? total + v : NaN
        total = Number.isSafeInteger(r) ? r : add(total, v)
        if (isFloat(total)) {
          mode = 'float'
          s = Number(total)
        } else if (typeof total !== 'number' && typeof total !== 'bigint') mode = 'other'
      }
      if (mode === 'float')
        for (; at < all.length; at++) {
          const v = all[at]
          if (typeof v !== 'number' && !(v instanceof Float) && typeof v !== 'boolean') {
            if (typeof v !== 'bigint' || BigInt.asIntN(64, v) !== v) {
              close('other')
              break
            }
          }
          const x = Number(v)
          const t = s + x
          if (Math.abs(s) >= Math.abs(x)) c += s - t + x
          else c += x - t + s
          s = t
        }
      for (; at < all.length; at++) total = add(total, all[at])
    }
    if (mode === 'float') close('')
    return total
  }
  if (Array.isArray(total)) total = total.slice()
  else for (const v of i) total = add(total, v)
  if (Array.isArray(total))
    for (const v of i) {
      if (!Array.isArray(v)) add(total, v)
      extend(total, v)
    }
  return total
}
export function abs(v) {
  if (typeof v === 'number') return Math.abs(v)
  if (typeof v === 'bigint') return v < 0n ? -v : v
  if (typeof v === 'boolean') return +v
  if (v instanceof Float) return new Float(Math.abs(v.v))
  if (v?.$__abs__) return v.$__abs__()
  throw typeError(`bad operand type for abs(): '${nameOf(v)}'`)
}
function round(v, n = null) {
  if (typeof v === 'boolean') v = +v
  if (v?.$__round__) return n === null ? v.$__round__() : v.$__round__(n)
  if (!numeric(v)) throw typeError(`type ${nameOf(v)} doesn't define __round__ method`)
  if (n !== null) n = idx(n)
  if (!isFloat(v)) {
    if (n === null || n >= 0) return v
    const unit = 10n ** BigInt(-n)
    const x = BigInt(v)
    const r = ((x % unit) + unit) % unit
    const low = x - r
    const twice = r * 2n
    return norm(twice > unit || (twice === unit && (low / unit) & 1n) ? low + unit : low)
  }
  const x = floatValue(v)
  if (n === null)
    return truncate(v, (y) => {
      const f = Math.floor(y)
      const d = y - f
      return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f
    })
  return flt(roundFloat(x, n))
}
const M61 = 2305843009213693951n
const M64 = 18446744073709551615n
export function hash(v) {
  if (typeof v === 'boolean') return +v
  if (typeof v === 'number' && isInt(v)) return v === -1 ? -2 : v
  if (typeof v === 'bigint') {
    let r = (v < 0n ? -v : v) % M61
    if (v < 0n) r = -r
    return norm(r === -1n ? -2n : r)
  }
  if (typeof v === 'number' || v instanceof Float) {
    let x = floatValue(v)
    if (x !== x) return 0
    if (!Number.isFinite(x)) return x > 0 ? 314159 : -314159
    if (isInt(x)) return hash(norm(BigInt(x)))
    const sign = x < 0 ? -1n : 1n
    x = Math.abs(x)
    let e = 0
    while (!isInt(x)) {
      x *= 2
      e++
    }
    let r = BigInt(x) % M61
    for (; e > 0; e--) r = r & 1n ? (r + M61) >> 1n : r >> 1n
    r *= sign
    return norm(r === -1n ? -2n : r)
  }
  if (typeof v === 'string') {
    let h = 1469598103934665603n
    if (!v) return 0
    for (let i = 0; i < v.length; i++) h = ((h ^ BigInt(v.charCodeAt(i))) * 1099511628211n) & M64
    return norm(BigInt.asIntN(61, h))
  }
  if (v === null) return 4238894112
  if (v instanceof Tuple && v.$__hash__ === undefined) {
    let a = 2870177450012600261n
    for (const x of v.a) {
      a = (a + (BigInt(hash(x)) & M64) * 14029467366897019727n) & M64
      a = ((a << 31n) | (a >> 33n)) & M64
      a = (a * 11400714785074694791n) & M64
    }
    a = (a + (BigInt(v.a.length) ^ (2870177450012600261n ^ 3527539n))) & M64
    if (a === M64) return 1546275796
    return norm(BigInt.asIntN(64, a))
  }
  if (typeof v === 'object' && v.$__hash__) {
    const h = v.$__hash__()
    if (typeof h !== 'number' && typeof h !== 'bigint' && typeof h !== 'boolean')
      throw typeError('__hash__ method should return an integer')
    return hash(h)
  }
  let k
  try {
    k = key(v)
  } catch (e) {
    if (e instanceof Exc) throw typeError(`unhashable type: '${nameOf(v)}'`)
    throw e
  }
  return typeof k === 'string' ? hash(k) : C.idOf(v)
}
hooks.hash = hash
hooks.round = round
const inBase = (base, prefix) => (v) => {
  if (v?.$__index__) v = v.$__index__()
  if (!numeric(v) || isFloat(v))
    throw typeError(`'${nameOf(v)}' object cannot be interpreted as an integer`)
  v = typeof v === 'boolean' ? +v : v
  return (v < 0 ? '-' : '') + prefix + (v < 0 ? -v : v).toString(base)
}
let line = ''
export const flush = () => {
  if (line) {
    const s = line
    line = ''
    state.out(s)
  }
}
export const clearLine = () => (line = '')
function print(...a) {
  const kw = lastKw(a)
  let sep = ' '
  let end = '\n'
  if (kw) {
    const o = options('print', kw, { sep: null, end: null, file: null, flush: false })
    if (o.sep !== null) sep = o.sep
    if (o.end !== null) end = o.end
    if (typeof sep !== 'string') throw typeError(`sep must be None or a string, not ${nameOf(sep)}`)
    if (typeof end !== 'string') throw typeError(`end must be None or a string, not ${nameOf(end)}`)
    if (o.file !== null && !o.file.std$) throw unsupported('print(file=…) isn’t supported here')
  }
  line += a.map(str).join(sep) + end
  if (!line.includes('\n')) return null
  const lines = line.split('\n')
  line = lines.pop()
  for (const l of lines) state.out(l)
  return null
}
function pow(a, b, m = null) {
  if (m === null) return operate('**', a, b)
  for (const v of [a, b, m]) {
    if (!numeric(v))
      throw typeError(
        `unsupported operand type(s) for ** or pow(): '${nameOf(a)}', '${nameOf(b)}', '${nameOf(m)}'`,
      )
    if (isFloat(v)) throw typeError('pow() 3rd argument not allowed unless all arguments are integers')
  }
  let [x, e, n] = [big(a), big(b), big(m)]
  if (!n) throw valueError('pow() 3rd argument cannot be 0')
  const negative = n < 0n
  if (negative) n = -n
  x = ((x % n) + n) % n
  if (e < 0n) {
    let [r, s, p, q] = [n, x, 0n, 1n]
    while (s) {
      const d = r / s
      ;[r, s] = [s, r - d * s]
      ;[p, q] = [q, p - d * q]
    }
    if (r !== 1n) throw valueError('base is not invertible for the given modulus')
    x = ((p % n) + n) % n
    e = -e
  }
  let r = 1n % n
  while (e) {
    if (e & 1n) r = (r * x) % n
    x = (x * x) % n
    e >>= 1n
  }
  if (negative && r) r -= n
  return norm(r)
}
export function reversed(v) {
  if (Array.isArray(v)) {
    let i = v.length
    return new Iter(
      () => (--i >= 0 && i < v.length ? { done: false, value: v[i] } : ((i = 0), DONE)),
      'list_reverseiterator',
    )
  }
  if (typeof v === 'string') return iterator(iter([...v].reverse()).next, 'reversed')
  if (v instanceof Tuple) return iterator(iter([...v.a].reverse()).next, 'reversed')
  if (v?.$__reversed__) return iter(v.$__reversed__())
  if (v?.back$) return v.back$()
  if (v?.members$) return iter(listOf(v).reverse())
  if (v?.$__len__ && v.$__getitem__) {
    let i = len(v)
    return new Iter(() => (--i >= 0 ? { done: false, value: v.$__getitem__(i) } : DONE), 'reversed')
  }
  throw typeError(`'${nameOf(v)}' object is not reversible`)
}
export function zip(...a) {
  const kw = lastKw(a)
  const strict = truthy(options('zip', kw, { strict: false }).strict)
  const all = a.map(starts)
  let over = !all.length
  return new Iter(() => {
    if (over) return DONE
    const out = new Array(all.length)
    for (let i = 0; i < all.length; i++) {
      const r = all[i].next()
      if (r.done) {
        over = true
        if (strict) {
          const s = (n) => (n > 1 ? `arguments 1-${n}` : 'argument 1')
          if (i) throw valueError(`zip() argument ${i + 1} is shorter than ${s(i)}`)
          for (let j = 1; j < all.length; j++)
            if (!all[j].next().done) throw valueError(`zip() argument ${j + 1} is longer than ${s(j)}`)
        }
        return DONE
      }
      out[i] = r.value
    }
    return { done: false, value: new Tuple(out) }
  }, 'zip')
}
export function map(f, ...a) {
  if (!a.length) throw typeError('map() must have at least two arguments.')
  const all = a.map(starts)
  if (all.length === 1) {
    const [i] = all
    return new Iter(() => {
      const r = i.next()
      return r.done ? DONE : { done: false, value: callable(f)(r.value) }
    }, 'map')
  }
  return new Iter(() => {
    const args = []
    for (const i of all) {
      const r = i.next()
      if (r.done) return DONE
      args.push(r.value)
    }
    return { done: false, value: callable(f)(...args) }
  }, 'map')
}
export function filter(f, a) {
  const i = starts(a)
  const test = f === null ? (x) => x : f
  return new Iter(() => {
    for (;;) {
      const r = i.next()
      if (r.done) return DONE
      if (truthy(callable(test)(r.value))) return { done: false, value: r.value }
    }
  }, 'filter')
}
export function enumerate(a, n = 0) {
  if (a === undefined) throw typeError("enumerate() missing required argument 'iterable'")
  const i = starts(a)
  if (typeof n !== 'bigint') n = idx(n)
  return new Iter(() => {
    const r = i.next()
    return r.done ? DONE : { done: false, value: new Tuple([n++, r.value]) }
  }, 'enumerate')
}
const word = (name) => {
  if (typeof name !== 'string') throw typeError(`attribute name must be string, not '${nameOf(name)}'`)
  return name
}
const never = (name, why) => () => {
  throw unsupported(`${name}() isn’t supported here${why ? '. ' + why : ''}`)
}
export const B = {}
// 'name min max' and optional parameter names.
const pythonStyle = new Set(['copy', 'random', 're', 'json', 'statistics', 'dataclasses'])
const homes = {
  math: 'math',
  heapq: '_heapq',
  bisect: '_bisect',
  functools: '_functools',
  operator: '_operator',
  itertools: 'itertools',
}
// Functions of a module are often called through a name of the learner’s, so they count their arguments themselves.
function checked(f, min, max, kw) {
  if (!min && max === Infinity) return f
  const wrong = (n) => C.arity(g, n)
  let g
  if (kw || max > 3)
    g = (...a) => {
      const n = a.length - (a[a.length - 1] instanceof KW ? 1 : 0)
      if (n < min || n > max) wrong(n)
      return f(...a)
    }
  else if (max === 1)
    g = function (a) {
      if (arguments.length > max || arguments.length < min) wrong(arguments.length)
      return f(a)
    }
  else if (max === 2)
    g = function (a, b) {
      if (arguments.length > max || arguments.length < min) wrong(arguments.length)
      return f(a, b)
    }
  else
    g = function (a, b, c) {
      if (arguments.length > max || arguments.length < min) wrong(arguments.length)
      return f(a, b, c)
    }
  for (const k of Object.keys(f)) g[k] = f[k]
  return g
}
export function functions(into, table, module) {
  for (const spec in table) {
    const [name, min, max, ...names] = spec.split(' ')
    const f = module
      ? checked(table[spec], +min, max === '*' ? Infinity : +(max ?? min), names[0] === 'kw')
      : table[spec]
    Object.assign(f, { bi: true, cname: name, min: +min, max: max === '*' ? Infinity : +(max ?? min) })
    if (module) {
      f.style = pythonStyle.has(module) && names.length && names[0] !== 'kw' ? 'py' : 'c'
      if (homes[module]) f.home = homes[module] + '.'
      if (module === 'random') f.qual = 'Random.' + name
    }
    if (names[0] === 'kw') f.kw = true
    else if (names.length) f.names = names
    if (module) f.from$ = module
    into[name] = f
  }
  return into
}
functions(B, {
  'abs 1': abs,
  'all 1'(a) {
    for (const v of it(a)) if (!truthy(v)) return false
    return true
  },
  'any 1'(a) {
    for (const v of it(a)) if (truthy(v)) return true
    return false
  },
  'ascii 1': ascii,
  'bin 1': inBase(2, '0b'),
  'oct 1': inBase(8, '0o'),
  'hex 1': inBase(16, '0x'),
  'callable 1': (v) => typeof v === 'function' || Boolean(v?.$__call__),
  'chr 1'(n) {
    n = idx(n)
    if (n < 0 || n > 0x10ffff) throw valueError('chr() arg not in range(0x110000)')
    return text(String.fromCodePoint(n))
  },
  'ord 1'(s) {
    if (typeof s !== 'string') throw typeError(`ord() expected string of length 1, but ${nameOf(s)} found`)
    if (s.length === 1) return s.charCodeAt(0)
    if (len(s) !== 1) throw typeError(`ord() expected a character, but string of length ${len(s)} found`)
    return s.codePointAt(0)
  },
  'delattr 2'(o, k) {
    delattr(o, word(k))
    return null
  },
  'dir 1'(o) {
    const out = new Set()
    for (let p = o?.mro ? o.proto : o; p && p !== Object.prototype; p = Object.getPrototypeOf(p))
      for (const k of Object.getOwnPropertyNames(p))
        if (k[0] === '$' && p[k] !== undefined) out.add(k.slice(1))
    return [...out].sort(byText)
  },
  'divmod 2'(a, b) {
    const r = C.userBinary('divmod()', a, b)
    if (r !== C.NotImplemented) return r
    if (!numeric(a) || !numeric(b))
      throw typeError(`unsupported operand type(s) for divmod(): '${nameOf(a)}' and '${nameOf(b)}'`)
    return new Tuple([C.floordiv(a, b), C.mod(a, b)])
  },
  'enumerate 1 2 iterable start': enumerate,
  'filter 2': filter,
  'format 1 2'(v, s = '') {
    if (typeof s !== 'string') throw typeError(`format() argument 2 must be str, not ${nameOf(s)}`)
    return format(v, s)
  },
  'getattr 2 3'(o, k, or) {
    return attr(o, word(k), or)
  },
  'hasattr 2'(o, k) {
    return attr(o, word(k), missing) !== missing
  },
  'hash 1': hash,
  'id 1': (v) => C.idOf(v) * 48 + 4300000000,
  'isinstance 2': isInstance,
  'issubclass 2'(a, b) {
    if (!a?.mro) throw typeError('issubclass() arg 1 must be a class')
    if (b instanceof Tuple || b instanceof C.Union) return b.a.some((x) => B.issubclass(a, x))
    if (!b?.mro) throw typeError('issubclass() arg 2 must be a class, a tuple of classes, or a union')
    return a.mro.includes(b)
  },
  'iter 1 2': iter,
  'len 1': len,
  'map 0 *': map,
  'max 0 * kw': best('max', 1),
  'min 0 * kw': best('min', -1),
  'next 1 2': next,
  'pow 2 3 base exp mod': pow,
  'print 0 * kw': print,
  'repr 1': repr,
  'reversed 1': reversed,
  'round 1 2 number ndigits': round,
  'setattr 3'(o, k, v) {
    setattr(o, word(k), v)
    return null
  },
  'sorted 1 1 kw'(a, kw) {
    if (a === undefined || a instanceof KW) throw typeError('sorted expected 1 argument, got 0')
    if (kw !== undefined && !(kw instanceof KW)) throw typeError('sorted expected 1 argument, got 2')
    const o = options('sort', kw?.m, { key: null, reverse: false })
    return sortList(list(a), o.key, truthy(o.reverse))
  },
  'sum 1 2 kw': sum,
  'vars 1'(o) {
    const d = attr(o, '__dict__', null)
    if (d === null) throw typeError('vars() argument must have __dict__ attribute')
    return d
  },
  'zip 0 * kw': zip,
  'input 0 1': never('input', 'Pass values to your function instead.'),
  'open 0 *': never('open', 'There are no files.'),
  'eval 0 *': never('eval'),
  'exec 0 *': never('exec'),
  'compile 0 *': never('compile'),
  'globals 0': never('globals'),
  'locals 0': never('locals'),
  'breakpoint 0 *': () => null,
  '__import__ 0 *': never('__import__', 'Use an import statement.'),
  'complex 0 *': never('complex'),
  'bytes 0 *': never('bytes'),
  'bytearray 0 *': never('bytearray'),
  'memoryview 0 *': never('memoryview'),
  'help 0 *': never('help'),
  'exit 0 1'(v) {
    throw v === undefined ? err('SystemExit') : err('SystemExit', v)
  },
})
B.quit = B.exit
B.round.count = (n) =>
  n
    ? `round() takes at most 2 arguments (${n} given)`
    : "round() missing required argument 'number' (pos 1)"
B.sorted.count = (n) => `sorted expected 1 argument, got ${n}`
B.enumerate.count = (n) =>
  n
    ? `enumerate() takes at most 2 arguments (${n} given)`
    : "enumerate() missing required argument 'iterable'"
Array.prototype.$sort.count = () => 'sort() takes no positional arguments'
for (const k of ['$split', '$rsplit'])
  String.prototype[k].count = (n) => `${k.slice(1)}() takes at most 2 arguments (${n} given)`
String.prototype.$replace.count = (n) =>
  n < 2
    ? `replace() takes at least 2 positional arguments (${n} given)`
    : `replace() takes at most 3 arguments (${n} given)`
const missing = new Obj()
for (const name of 'object type int bool float str list tuple dict set frozenset property staticmethod classmethod range slice'.split(
  ' ',
))
  B[name] = T[name]
B.super = Object.assign(
  (a, b) => {
    if (a === undefined) throw err('RuntimeError', 'super(): no arguments')
    return new C.Super(a, b)
  },
  { mro: undefined, bi: true, cname: 'super' },
)
for (const name of C.errorNames) B[name] = T[name]
B.IOError = T.OSError
B.NotImplemented = C.NotImplemented
B.Ellipsis = C.Ellipsis
B.__name__ = '__main__'
B.__debug__ = true
B.__doc__ = null
B.__file__ = 'main.py'

export function max2(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return b > a ? b : a
  return B.max(a, b)
}
export function min2(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return b < a ? b : a
  return B.min(a, b)
}
void Gen
void same
void setOp
