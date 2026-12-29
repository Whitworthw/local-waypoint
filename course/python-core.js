// Python values and operators for the code that python-compile.js writes.
//
// None is null, True and False are booleans, str is a string and list is an array. An int is a number, or a
// BigInt when it no longer fits exactly. A float is a number too, unless it’s whole: then it’s a Float
// object, so that 2.0 and 2 stay different. Attributes and methods have a $ in front of their name, also on
// the prototypes of arrays and strings, so a method call is an ordinary JavaScript method call.

import { pow as power } from './python-math.js'

// `astral` turns on when a string has characters that take two places in JavaScript.
// `current` is the exception that an `except` block is handling, `depth` counts the Python calls that are
// running, `limit` is the recursion limit, and `starred` has the names that `import *` couldn’t bring.
export const state = {
  astral: false,
  line: 0,
  track: false,
  current: null,
  depth: 0,
  limit: 1000,
  starred: null,
  made: 0,
  out: () => {},
  ids: 0,
}
const isInt = Number.isInteger
const isSafe = Number.isSafeInteger
const MAX = BigInt(Number.MAX_SAFE_INTEGER)
const own = Object.hasOwn
const hidden = (o, k, value) =>
  Object.defineProperty(o, k, { value, writable: true, configurable: true, enumerable: false })
const wide = /[\ud800-\udfff]/
export const text = (s) => {
  if (!state.astral && wide.test(s)) state.astral = true
  return s
}

// Chrome closes the whole page when memory is full, so lists and text stop growing long before that.
const MOST = 16777216
const MOST_TEXT = 100000000
export const full = () => {
  throw err('MemoryError')
}
// The browser keeps every piece of a text that grows bit by bit, until somebody reads a character of it.
// Reading one after each million characters lets go of the pieces.
function concat(a, b) {
  const s = a + b
  const n = s.length
  if (n > 1048575 && (n ^ (a.length > b.length ? a.length : b.length)) > 1048575) {
    if (n > MOST_TEXT) full()
    state.peek = s.charCodeAt(0)
  }
  return s
}
// The items of anything in an array. `[...x]` would never end for an endless generator.
export function listOf(x) {
  const items = it(x)
  if (Array.isArray(items)) return [...items]
  const out = []
  for (const v of items) if (out.push(v) > MOST) full()
  return out
}

// ---------- Classes of values ----------
export const T = {}
export class Obj {}
hidden(Obj.prototype, 'ok$', true)
class Bare extends Obj {}
hidden(Bare.prototype, 'ok$', false)
hidden(Bare.prototype, 'bare', true)
export class Float {
  constructor(v) {
    this.v = v
  }
  valueOf() {
    return this.v
  }
}
export const flt = (v) => (isInt(v) ? new Float(v) : v)
export class Tuple {
  constructor(a) {
    this.a = a
    this.k = undefined
  }
  [Symbol.iterator]() {
    return this.$__iter__ ? ownIterator.call(this) : this.a[Symbol.iterator]()
  }
}
export const tuple = (...a) => new Tuple(a)
export class Slice {
  constructor(from, to, step) {
    this.$start = from
    this.$stop = to
    this.$step = step
  }
}
// Keyword arguments travel as one last argument of this class.
export class KW {
  constructor(m) {
    this.m = m
  }
}
export class Module {
  constructor(name, all) {
    this.mod$ = name
    for (const k in all) this['$' + k] = all[k]
  }
}
export class Super {
  constructor(from, self) {
    this.from = from
    this.self = self
  }
}
export const NotImplemented = new (class NotImplementedType {})()
export const Ellipsis = new (class Ellipsis {})()

export class Exc extends Obj {
  get line() {
    return this.at ? lineOf(this.at) : undefined
  }
  get message() {
    return str(this)
  }
  toString() {
    return this.cls.cname + ': ' + str(this)
  }
}
// The learner's line of the topmost generated frame. Chrome, Firefox and Node all name the file.
export function lineOf(at) {
  if (at.py) return at.py
  if (!at.map) return undefined
  // The start of a function has no line: a call with wrong arguments belongs to the caller.
  // Compiled ahead of time, the program is part of a script that has no name of its own.
  const place = at.map.anyFile ? /:(\d+):\d+\)?$/gm : /waypoint\.py[^:\n)]*:(\d+)/g
  for (const m of (at.stack || '').matchAll(place)) if (at.map[+m[1]]) return at.map[+m[1]]
}
export let lineMap = null
export const setMap = (m) => {
  if (m !== lineMap) budget = 100000
  lineMap = m
}
class Place extends Error {}
const place = () => {
  if (state.track) return { py: state.line, map: lineMap }
  const at = new Place()
  at.map = lineMap
  return at
}

// ---------- Types ----------
export function defineType(name, call, js, base = T.object) {
  T[name] ??= call
  call.cname = call.qual = name
  call.mro = base ? [call, ...base.mro] : [call]
  call.bases = base ? [base] : []
  call.proto = js.prototype
  call.js = js
  hidden(js.prototype, 'cls', call)
  return call
}
export const blank = (C) => (C.js === Obj ? new C.K() : make(C))
function make(C) {
  if (C.js === Tuple) return Reflect.construct(Tuple, [[]], C.K)
  if (C.js === Array) return Object.setPrototypeOf([], C.proto)
  return Reflect.construct(C.js, [], C.K)
}
defineType(
  'object',
  function () {
    if (arguments.length) throw err('TypeError', 'object() takes no arguments')
    return new Bare()
  },
  Obj,
  null,
)
T.object.K = Obj
const plain = (name, js, call) =>
  defineType(
    name,
    call ||
      function () {
        throw err('TypeError', `cannot create '${name}' instances`)
      },
    js,
  )
plain('NoneType', class {})
plain('function', class {})
plain('builtin_function_or_method', class {})
plain('method', class {})
plain('ellipsis', Ellipsis.constructor)
plain('NotImplementedType', NotImplemented.constructor)
plain('module', Module)
plain('super', Super)
plain('slice', Slice, function (a, b, c) {
  if (arguments.length === 1) return new Slice(null, a, null)
  return new Slice(a, b, c ?? null)
})

export function typeOf(v) {
  switch (typeof v) {
    case 'number':
      return isInt(v) ? T.int : T.float
    case 'string':
      return T.str
    case 'boolean':
      return T.bool
    case 'bigint':
      return T.int
    case 'function':
      if (v.mro) return v.enum$ ? T.EnumType : v.abc$ ? T.ABCMeta : T.type
      return v.prop
        ? T.property
        : v.bound !== undefined && !v.fn.bi
          ? T.method
          : v.bi || v.fn?.bi
            ? T.builtin_function_or_method
            : T.function
  }
  return v === null || v === undefined ? T.NoneType : v.cls || T.object
}
// Types written in C carry the name of their module in error messages, like 'collections.deque'.
export const nameOf = (v) => {
  const t = typeOf(v)
  return t.long$ ?? t.cname
}

// ---------- Errors ----------
export function err(type, ...args) {
  const C = typeof type === 'string' ? T[type] : type
  const e = new C.K()
  e.$args = new Tuple(args)
  e.at = place()
  if (state.current !== null) during(e)
  return e
}
// An error while another one is handled remembers that one as its __context__.
function during(e) {
  const old = state.current
  if (old === null || old === e) return
  for (let x = old; x; x = x.context$)
    if (x.context$ === e) {
      x.context$ = null
      break
    }
  hidden(e, 'context$', old)
}
export const typeError = (m) => err('TypeError', m)
const valueError = (m) => err('ValueError', m)
export const unsupported = (m) => err('NotImplementedError', m)
// Turn whatever JavaScript caught into a Python exception. Faults of the engine itself pass through.
export function caught(e) {
  if (e instanceof Exc) return e
  if (e instanceof Error && !(e instanceof Place)) {
    const m = String(e.message)
    if (/call stack|too much recursion/i.test(m))
      return keep(
        err(
          'RecursionError',
          `maximum recursion depth exceeded${state.limit > 1000 ? '. Python can go deeper with this limit, but not here' : ''}`,
        ),
        e,
      )
    if (
      /invalid (array|string|typed array) length|too big|out of memory|allocation/i.test(m) &&
      !(e instanceof TypeError)
    )
      return keep(err('MemoryError'), e)
    if (/already (running|executing)/i.test(m))
      return keep(err('ValueError', 'generator already executing'), e)
  }
  throw e
}
function keep(x, e) {
  if (!state.track) x.at = { stack: e.stack, map: lineMap }
  return x
}
export const tooDeep = () => err('RecursionError', 'maximum recursion depth exceeded')
export function raise(e, cause) {
  if (typeof e === 'function' && e.mro?.includes(T.BaseException)) e = e()
  if (!(e instanceof Exc)) return typeError('exceptions must derive from BaseException')
  if (cause !== undefined) {
    if (typeof cause === 'function' && cause.mro?.includes(T.BaseException)) cause = cause()
    if (cause !== null && !(cause instanceof Exc))
      return typeError('exception causes must derive from BaseException')
    e.$__cause__ = cause
    hidden(e, 'quiet$', true)
  }
  e.at ??= place()
  during(e)
  return e
}
export function matches(e, type) {
  if (type instanceof Tuple) return type.a.some((t) => matches(e, t))
  if (typeof type !== 'function' || !type.mro?.includes(T.BaseException))
    throw typeError('catching classes that do not inherit from BaseException is not allowed')
  return e.cls.mro.includes(type)
}
const errors = `BaseException -
Exception BaseException
SystemExit BaseException
KeyboardInterrupt BaseException
GeneratorExit BaseException
ArithmeticError Exception
ZeroDivisionError ArithmeticError
OverflowError ArithmeticError
FloatingPointError ArithmeticError
AssertionError Exception
AttributeError Exception
EOFError Exception
ImportError Exception
ModuleNotFoundError ImportError
LookupError Exception
IndexError LookupError
KeyError LookupError
MemoryError Exception
NameError Exception
UnboundLocalError NameError
OSError Exception
FileNotFoundError OSError
FileExistsError OSError
PermissionError OSError
TimeoutError OSError
ConnectionError OSError
RuntimeError Exception
NotImplementedError RuntimeError
RecursionError RuntimeError
StopIteration Exception
SyntaxError Exception
TypeError Exception
ValueError Exception
UnicodeError ValueError
Warning Exception
UserWarning Warning
DeprecationWarning Warning
RuntimeWarning Warning`
export const errorNames = []
for (const line of errors.split('\n')) {
  const [name, base] = line.split(' ')
  const js = base === '-' ? Exc : class extends T[base].js {}
  const C = defineType(name, (...a) => construct(C, a), js, base === '-' ? T.object : T[base])
  C.K = js
  errorNames.push(name)
}
T.IOError = T.EnvironmentError = T.OSError
Object.defineProperty(T.StopIteration.proto, '$value', {
  get() {
    return this.$args.a[0] ?? null
  },
})
Object.defineProperty(T.SystemExit.proto, '$code', {
  get() {
    return this.$args.a[0] ?? null
  },
})
hidden(Exc.prototype, '$__cause__', null)
hidden(Exc.prototype, 'context$', null)
hidden(Exc.prototype, 'quiet$', false)
for (const [name, key] of [
  ['$__context__', 'context$'],
  ['$__suppress_context__', 'quiet$'],
])
  Object.defineProperty(Exc.prototype, name, {
    configurable: true,
    get() {
      return this[key]
    },
    set(v) {
      hidden(this, key, v)
    },
  })

// ---------- Making objects of a class ----------
export function construct(C, args, kw) {
  if (!C.K) {
    if (!kw?.size) return C(...args)
    return callKw(C, args, kw)
  }
  if (own(C, 'protocol$')) throw typeError('Protocols cannot be instantiated')
  if (C.abstract?.length)
    throw typeError(
      `Can't instantiate abstract class ${C.cname} without an implementation for abstract method${C.abstract.length > 1 ? 's' : ''} ${C.abstract.map((x) => `'${x}'`).join(', ')}`,
    )
  let o
  const fresh = C.proto.$__new__
  if (fresh) {
    o = kw?.size ? callKw(fresh, [C, ...args], kw) : fresh(C, ...args)
    if (!typeOf(o).mro.includes(C)) return o
  } else o = blank(C)
  if (o instanceof Exc) {
    o.$args ??= new Tuple(args)
    if (!C.proto.$__init__) {
      if (kw?.size) throw typeError(`${C.cname}() takes no keyword arguments`)
      return o
    }
  }
  const init = o.$__init__
  if (init === undefined) {
    // A class based on tuple.
    if (fresh) return o
    if (kw?.size) throw typeError(`${C.cname}() takes no keyword arguments`)
    o.a = tupleItems(args)
    return o
  }
  if (init === objectInit && fresh) return o
  if (C.js === Tuple && !fresh) o.a = tupleItems(args)
  const got = kw?.size ? applyKw(init, o, args, kw) : init.apply(o, args)
  if (got !== null && got !== undefined)
    throw typeError(`__init__() should return None, not '${nameOf(got)}'`)
  return o
}
function tupleItems(args) {
  if (args.length > 1) throw typeError(`tuple expected at most 1 argument, got ${args.length}`)
  return args.length ? listOf(args[0]) : []
}
function objectInit() {
  if (arguments.length) throw typeError(this.cls.cname + '() takes no arguments')
  return null
}
objectInit.self = true
hidden(Obj.prototype, '$__init__', objectInit)
hidden(Exc.prototype, '$__init__', undefined)

// The method order for several base classes (C3).
function linear(C, bases) {
  const lists = [...bases.map((b) => [...b.mro]), [...bases]]
  const out = [C]
  for (;;) {
    const left = lists.filter((l) => l.length)
    if (!left.length) return out
    const next = left.find((l) => !left.some((m) => m.indexOf(l[0]) > 0))?.[0]
    if (!next)
      throw typeError(
        'Cannot create a consistent method resolution order (MRO) for bases ' +
          bases.map((b) => b.cname).join(', '),
      )
    out.push(next)
    for (const l of lists) if (l[0] === next) l.shift()
  }
}
let mixEnum = (bases) => bases
export const onMix = (f) => (mixEnum = f)
const fixed = ['int', 'str', 'float', 'bool', 'NoneType', 'range', 'function', 'slice', 'type']
const listOnly = ['__getitem__', '__setitem__', '__delitem__', '__len__', '__iter__', '__contains__']
export function cls(C, K, name, qual, bases, kw = new Map()) {
  const generic = bases.some((b) => b?.skip$)
  const abstract = bases.some((b) => b?.abc$)
  const protocol = bases.some((b) => b?.protocol$)
  bases = bases.filter((b) => !b?.skip$).map((b) => b?.asBase$ || b)
  if (abstract) C.abc$ = true
  if (bases.length > 1) bases = mixEnum(bases)
  for (const b of bases) {
    if (typeof b !== 'function' || !b.mro) throw typeError(`bases must be types, not '${nameOf(b)}'`)
    if (b === T.bool) throw typeError("type 'bool' is not an acceptable base type")
    if (fixed.includes(b.cname) && T[b.cname] === b)
      throw unsupported(`a class based on ${b.cname} isn’t supported here`)
    if (b.enum$ && b.members$?.size) throw typeError(`<enum '${name}'> cannot extend <enum '${b.cname}'>`)
  }
  const meta = kw.get('metaclass')
  if (meta) {
    if (meta !== T.ABCMeta && meta !== T.type) throw unsupported('metaclasses aren’t supported here')
    if (meta === T.ABCMeta) C.abc$ = true
    kw.delete('metaclass')
  }
  if (!bases.length) bases = [T.object]
  if (generic) C.generic$ = true
  if (protocol) C.protocol$ = true
  const special = bases.find((b) => b.js !== Obj)
  if (
    bases.some(
      (b) =>
        b.js !== Obj &&
        !(
          b.js === special.js ||
          special.js.prototype instanceof b.js ||
          b.js.prototype instanceof special.js
        ),
    )
  )
    throw typeError('multiple bases have instance lay-out conflict')
  C.js = special ? bases.reduce((a, b) => (b.js.prototype instanceof a ? b.js : a), special.js) : Obj
  C.K = K
  C.cname = name
  C.qual = qual
  C.user = true
  C.bases = bases
  C.mro = linear(C, bases)
  for (const b of bases)
    for (const k of ['enum$', 'abc$', 'nt$', 'factory$', 'generic$']) if (b[k] !== undefined) C[k] ??= b[k]
  let proto = T.object.proto
  for (const X of C.mro.slice(1, -1).reverse()) {
    if (X === T.int || X === T.str) continue // of an enum
    if (Object.getPrototypeOf(X.proto) === proto || !X.user) proto = X.proto
    else {
      proto = Object.create(proto, Object.getOwnPropertyDescriptors(X.proto))
      ;(X.copies ??= []).push(proto)
    }
  }
  C.proto = K.prototype = Object.create(proto)
  hidden(C.proto, 'cls', C)
  C.ns = Object.create(null)
  if (C.enum$)
    C.ns = new Proxy(C.ns, {
      set(o, k, v) {
        if (k in o && k[0] !== '_' && typeof o[k] !== 'function')
          throw typeError(`'${k}' already defined as ${repr(o[k])}`)
        o[k] = v
        return true
      },
    })
  C.notes = []
  if (kw.size) hidden(C, 'given$', kw)
  return C
}
// Class bodies are done: move their names to the prototype.
export function done(C) {
  let slots = C.ns.__slots__
  const given = C.given$
  if (slots !== undefined) {
    slots = typeof slots === 'string' ? [slots] : [...slots]
    delete C.ns.__slots__
  }
  C.names = Object.keys(C.ns)
  if (C.enum$) return finishEnum(C)
  for (const k of C.names) put(C, k, C.ns[k])
  if (
    slots &&
    !slots.includes('__dict__') &&
    C.js === Obj &&
    C.mro.slice(1, -1).every((b) => b.slots || !b.user)
  ) {
    C.slots = new Set([...slots, ...C.mro.slice(1).flatMap((b) => [...(b.slots || [])])])
    hidden(C.proto, 'ok$', false)
    hidden(C.proto, 'slots$', C.slots)
  }
  if (C.ns.__eq__ && !('__hash__' in C.ns)) hidden(C.proto, '$__hash__', null)
  if (C.js === Array && listOnly.some((k) => k in C.ns))
    throw unsupported(
      `a list subclass with its own ${listOnly.find((k) => k in C.ns)} isn’t supported here`,
    )
  if (C.js.prototype instanceof Dict || C.js === Dict) {
    if (C.ns.__iter__ || C.ns.__len__)
      throw unsupported('a dict subclass with its own __iter__ or __len__ isn’t supported here')
    if (C.ns.__getitem__ || C.ns.__setitem__ || C.ns.__delitem__ || C.ns.__contains__)
      hidden(C.proto, 'ov$', true)
  }
  if (C.abc$)
    C.abstract = [
      ...new Set(
        C.mro
          .flatMap((b) => (b.names || []).filter((n) => b.ns[n]?.abstract))
          .filter((n) => C.proto['$' + n]?.abstract),
      ),
    ].sort()
  if (C.js !== Obj || C.proto.$__new__ || C.abstract?.length || own(C, 'protocol$')) C = generic(C)
  for (const k of C.names) callHook(C, k)
  const hook = findIn(C.mro.slice(1), '$__init_subclass__')
  if (hook) unbound(hook)(C, ...(given ? [new KW(given)] : []))
  else if (given) throw noKeywords(C)
  return C
}
const noKeywords = (C) => typeError(`${C.cname}.__init_subclass__() takes no keyword arguments`)
function callHook(C, k) {
  const v = C.ns[k]
  if (v instanceof Obj && v.$__set_name__) v.$__set_name__(C, k)
}
function generic(C) {
  const G = (...a) => construct(G, a)
  for (const k of Object.keys(C)) G[k] = C[k]
  hidden(G.proto, 'cls', G)
  G.mro = [G, ...C.mro.slice(1)]
  C.real = G
  return G
}
let finishEnum = done
export const onEnum = (f) => (finishEnum = f)
// Store a class attribute. A Python function becomes a method that takes `this` as its first argument.
export function put(C, name, v) {
  const p = '$' + name
  if (typeof v === 'function' && !v.mro) {
    if (name === '__new__' || v.static$) v = v.static$ || (v.self ? unbound(v) : v)
    else if (v.meta || v.wrap$) v = method(v)
  } else if (v instanceof Obj && v.$__get__)
    throw unsupported('custom descriptors (__get__) aren’t supported here')
  if (name === '__init_subclass__' && !v.cm$) v = classMethod(v.self ? unbound(v) : v)
  if (v?.prop) {
    v.prop.name ??= name
    hidden(C.proto, 'ok$', false)
  }
  if (name === '__setattr__' || name === '__delattr__') hidden(C.proto, 'ok$', false)
  if (name === '__getattribute__') throw unsupported('__getattribute__ isn’t supported here')
  hidden(C.proto, p, v)
  for (const c of C.copies || []) hidden(c, p, v)
}
export function method(f) {
  if (f.self) return f
  if (f.asMethod) return f.asMethod
  const m = function (...a) {
    return f(this, ...a)
  }
  m.self = true
  m.meta = f.meta
  m.plain = f
  m.abstract = f.abstract
  m.cname = f.cname
  if (f.attrs$) m.attrs$ = true
  return (f.asMethod = m)
}
export function unbound(m) {
  if (!m.self) return m
  if (m.plain) return m.plain
  const f = function (self, ...a) {
    if (!arguments.length) {
      if (m.meta) badArgs({ ...m.meta, self: false }, [])
      throw typeError(`unbound method ${m.own}.${m.cname}() needs an argument`)
    }
    if (m.bi && m.own !== nameOf(self) && T[m.own] && !typeOf(self).mro.includes(T[m.own]))
      throw typeError(
        `descriptor '${m.cname}' for '${m.own}' objects doesn't apply to a '${nameOf(self)}' object`,
      )
    return m.apply(self, a)
  }
  f.meta = m.meta
  f.bi = m.bi
  f.cname = m.cname
  f.names = m.names && ['self', ...m.names]
  f.kw = m.kw
  f.asMethod = m
  f.abstract = m.abstract
  for (const k of Object.keys(m)) if (k[0] === '$') f[k] = m[k]
  return (m.plain = f)
}
export const staticMethod = (f) => {
  const g = () => {}
  g.static$ = f
  g.abstract = f.abstract
  return g
}
export const classMethod = (f) => {
  const m = function (...a) {
    const c = typeof this === 'function' ? this : this.cls
    if (a.length && a[a.length - 1] instanceof KW)
      return callKw(f, [c, ...a.slice(0, -1)], a[a.length - 1].m)
    return callable(f)(c, ...a)
  }
  m.self = true
  m.cm$ = true
  m.meta = f.meta
  m.cname = f.cname
  m.abstract = f.abstract
  return m
}
export function property(get = null, set = null, del = null) {
  const p = function (...a) {
    return callable(p.prop.get(this))(...a)
  }
  p.prop = { get: (o) => callable(p.fget)(o), set, del }
  p.fget = get
  p.abstract = get?.abstract
  p.$getter = (f) => property(f, set, del)
  p.$setter = (f) => property(get, f, del)
  p.$deleter = (f) => property(get, set, f)
  p.$fget = get
  p.$fset = set
  return p
}
const findIn = (mro, p) => {
  for (const c of mro) if (own(c.proto, p) && c.proto[p] !== undefined) return c.proto[p]
}
// super().name
export function superGet(from, self, name) {
  if (from.real) from = from.real
  const C = typeof self === 'function' ? self : self?.cls
  const at = C?.mro ? C.mro.indexOf(from) : -1
  if (at < 0)
    throw typeError(
      'super(type, obj): obj (instance of ' +
        nameOf(self) +
        ') is not an instance or subtype of type (' +
        from.cname +
        ').',
    )
  const rest = C.mro.slice(at + 1)
  const v = findIn(rest, '$' + name)
  if (v !== undefined && !(v === objectInit && self instanceof Exc)) return v
  const base = C.js
  if (name === '__init__')
    return base.prototype instanceof Exc || base === Exc
      ? function (...a) {
          this.$args = new Tuple(a)
          return null
        }
      : objectInit
  if (name === '__new__')
    return (cls, ...a) => {
      if (typeof cls !== 'function') throw typeError('object.__new__(X): X is not a type object')
      const o = blank(cls)
      if (o instanceof Tuple) o.a = tupleItems(a)
      return o
    }
  const d = dunder(self, name)
  if (d) return d
  throw err('AttributeError', `'super' object has no attribute '${name}'`)
}
export function superCall(from, self, name) {
  const f = superGet(from, self, name)
  if (typeof f !== 'function') return callable(f)
  if (f.prop) return callable(f.prop.get(self))
  return f
}

// ---------- Functions ----------
export function fn(f, meta, defaults) {
  f.meta = meta
  if (defaults) f.defaults = defaults
  if (meta.self) f.self = true
  return f
}
const list = (a) =>
  a.length === 1 ? a[0] : a.length === 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a.at(-1)
const quoted = (a) => list(a.map((x) => `'${x}'`))
function missing(meta, names, kind) {
  return typeError(
    `${meta.qual}() missing ${names.length} required ${kind} argument${names.length > 1 ? 's' : ''}: ${quoted(names)}`,
  )
}
// Called when the number of arguments is wrong. meta.self functions don't count `this`.
export function badArgs(meta, args) {
  const kw = args[args.length - 1] instanceof KW
  const given = args.length + (meta.self ? 1 : 0) - (kw ? 1 : 0)
  const need = meta.names.length - meta.defaults
  if (given < need) throw missing(meta, meta.names.slice(given, need), 'positional')
  throw tooMany(meta, given, 0)
}
function tooMany(meta, given, only) {
  const max = meta.names.length
  const min = max - meta.defaults
  const were = only
    ? `${given} positional argument${given === 1 ? '' : 's'} (and ${only} keyword-only argument${only === 1 ? '' : 's'}) were`
    : `${given} ${given === 1 ? 'was' : 'were'}`
  return typeError(
    `${meta.qual}() takes ${min < max ? `from ${min} to ${max}` : max} positional argument${max === 1 && min === max ? '' : 's'} but ${were} given`,
  )
}
function near(word, names) {
  let best
  let score = Math.max(1, Math.floor(word.length / 2))
  for (const n of names) {
    const row = Array.from({ length: n.length + 1 }, (_, i) => i)
    let prior
    for (let i = 1; i <= word.length; i++) {
      let diagonal = row[0]
      const older = prior
      prior = [...row]
      row[0] = i
      for (let j = 1; j <= n.length; j++) {
        const up = row[j]
        const same = word[i - 1] === n[j - 1]
        row[j] = Math.min(up + 1, row[j - 1] + 1, diagonal + (same ? 0 : 1))
        if (older && i > 1 && j > 1 && word[i - 1] === n[j - 2] && word[i - 2] === n[j - 1])
          row[j] = Math.min(row[j], older[j - 2] + 1)
        diagonal = up
      }
    }
    if (row[n.length] < score) {
      score = row[n.length]
      best = n
    }
  }
  return best
}
export function unknown(name, key, names) {
  const hint = near(key, names)
  return typeError(
    `${name}() got an unexpected keyword argument '${key}'${hint ? `. Did you mean '${hint}'?` : ''}`,
  )
}
// Line up arguments with parameters. Functions with *args, ** or keyword-only parameters always come here.
export function bind(meta, defaults, args, kw) {
  if (args.length && args[args.length - 1] instanceof KW) kw = args.pop().m
  const skip = meta.self ? 1 : 0
  const { names, only } = meta
  const n = names.length - skip
  const out = new Array(n)
  const extra = meta.extra ? new Dict() : null
  const given = args.length
  for (let i = 0; i < n; i++) out[i] = i < given ? args[i] : undefined
  let wrong
  let onlyCount = 0
  const more = only.map(() => undefined)
  if (kw)
    for (const [k, v] of kw) {
      const i = names.indexOf(k, skip)
      if (i >= 0 && !(meta.posonly > i)) {
        if (out[i - skip] !== undefined)
          throw typeError(`${meta.qual}() got multiple values for argument '${k}'`)
        out[i - skip] = v
      } else if (only.includes(k)) {
        more[only.indexOf(k)] = v
        onlyCount++
      } else if (extra) extra.put(k, v)
      else wrong ??= k
    }
  if (wrong !== undefined && names.includes(wrong))
    throw typeError(
      `${meta.qual}() got some positional-only arguments passed as keyword arguments: '${[...kw.keys()].filter((k) => names.indexOf(k) < meta.posonly && names.includes(k)).join(', ')}'`,
    )
  if (wrong !== undefined) throw unknown(meta.qual, wrong, [...names.slice(skip), ...only])
  if (given > n && !meta.rest) throw tooMany(meta, given + skip, onlyCount)
  const first = n - meta.defaults
  const lost = []
  for (let i = 0; i < n; i++)
    if (out[i] === undefined) {
      if (i < first) lost.push(names[i + skip])
      else out[i] = defaults[i - first]
    }
  if (lost.length) throw missing(meta, lost, 'positional')
  if (meta.rest) out.push(new Tuple(args.slice(n)))
  if (only.length) {
    const values = defaults ? defaults.only : {}
    const none = []
    only.forEach((k, i) => {
      if (more[i] === undefined) {
        if (values && own(values, k)) more[i] = values[k]
        else none.push(k)
      }
    })
    if (none.length) throw missing(meta, none, 'keyword-only')
    out.push(...more)
  }
  if (extra) out.push(extra)
  return out
}
const complex = (meta) => meta.rest || meta.extra || meta.only.length
export function applyKw(f, self, args, kw) {
  if (f.meta && !f.wrap$ && !f.plain) {
    if (complex(f.meta)) return f.apply(self, [...args, new KW(kw)])
    return f.apply(self, bind(f.meta, f.defaults, args, kw))
  }
  if (f.plain) return callKw(f.plain, [self, ...args], kw)
  if (f.cm$ || f.wrap$ || f.kw) return f.apply(self, [...args, new KW(kw)])
  if (f.names) {
    const out = [...args]
    for (const [k, v] of kw) {
      const i = f.names.indexOf(k)
      if (i < 0)
        throw f.style === 'py'
          ? unknown(f.cname, k, f.names)
          : typeError(`${f.cname}() got an unexpected keyword argument '${k}'`)
      if (i < args.length)
        throw typeError(
          f.style === 'py'
            ? `${f.cname}() got multiple values for argument '${k}'`
            : `argument for ${f.cname}() given by name ('${k}') and position (${i + 1})`,
        )
      out[i] = v
    }
    if (f.style)
      for (let i = args.length; i < f.min; i++)
        if (out[i] === undefined)
          throw f.style === 'py'
            ? missing(
                { qual: f.qual ?? f.cname },
                f.names.slice(0, f.min).filter((_, j) => out[j] === undefined),
                'positional',
              )
            : typeError(`${f.cname}() missing required argument '${f.names[i]}' (pos ${i + 1})`)
    return f.apply(self, out)
  }
  if (f.prop) return callKw(f.prop.get(self), args, kw)
  throw typeError(`${f.own ? f.own + '.' : ''}${f.cname || 'function'}() takes no keyword arguments`)
}
export function callKw(f, args, kw) {
  if (kw.twice$ !== undefined) checkTwice(f, kw)
  if (typeof f !== 'function') {
    if (f?.$__call__) return applyKw(f.$__call__, f, args, kw)
    return callable(f)
  }
  if (!kw.size) return f(...args)
  if (f.K) return construct(f, args, kw)
  if (f.bound !== undefined) return applyKw(f.fn, f.bound, args, kw)
  return applyKw(f, undefined, args, kw)
}
// Turn [name, value, name, value] into a map. A null name spreads a dict.
// A name that comes twice is noted for the call, which knows the name of the function.
export function keywords(...pairs) {
  const m = new Map()
  for (let i = 0; i < pairs.length; i += 2) {
    const [k, v] = [pairs[i], pairs[i + 1]]
    if (k !== null) {
      if (m.has(k)) m.twice$ ??= k
      m.set(k, v)
    } else {
      if (!(v instanceof Dict)) throw typeError(`Value after ** must be a mapping, not ${nameOf(v)}`)
      for (const [x, y] of v.entries()) {
        if (typeof x !== 'string') throw typeError('keywords must be strings')
        if (m.has(x)) m.twice$ ??= x
        m.set(x, y)
      }
    }
  }
  return m
}
export const nameFor = (f) =>
  `${f?.meta || f?.user ? '__main__.' : f?.own && f.own !== f.cname ? f.own + '.' : ''}${f?.meta?.qual ?? f?.qual ?? f?.cname ?? 'function'}`
export function checkTwice(f, kw) {
  if (kw.twice$ !== undefined)
    throw typeError(
      `${nameFor(f?.bound !== undefined ? f.fn : f)}() got multiple values for keyword argument '${kw.twice$}'`,
    )
}
export function spread(v) {
  if (Array.isArray(v)) return v
  try {
    return it(v)
  } catch (e) {
    if (e instanceof Exc && /not iterable/.test(str(e)))
      throw typeError(`Value after * must be an iterable, not ${nameOf(v)}`)
    throw e
  }
}
export function callable(f, name, kind) {
  if (typeof f === 'function') return f
  if (f === undefined) throw lost(name, kind)
  if (f?.$__call__) return (...a) => f.$__call__(...a)
  throw typeError(`'${nameOf(f)}' object is not callable`)
}
export function lost(name, kind) {
  if (kind === 'G' && state.starred?.has(name))
    return unsupported(`${state.starred.get(name)}.${name} isn’t supported here`)
  if (kind === 'L')
    return err(
      'UnboundLocalError',
      `cannot access local variable '${name}' where it is not associated with a value`,
    )
  if (kind === 'F')
    return err(
      'NameError',
      `cannot access free variable '${name}' where it is not associated with a value in enclosing scope`,
    )
  return err('NameError', `name '${name}' is not defined`)
}
export const unboundName = (name, kind) => {
  throw lost(name, kind)
}
function bound(self, f) {
  const b = function (...a) {
    return f.apply(self, a)
  }
  b.bound = self
  b.fn = f
  b.meta = f.meta
  b.cname = f.cname
  b.names = f.names
  b.kw = f.kw
  for (const k of Object.keys(f)) if (k[0] === '$') b[k] = f[k]
  return b
}

// ---------- Attributes ----------
// Python has these, this engine doesn’t. Say so instead of “no attribute”.
const absent = {
  str: 'encode format_map',
  int: 'from_bytes to_bytes',
  float: 'fromhex hex from_number',
}
function noAttr(x, name) {
  if (typeof x === 'function' && x.mro) {
    if (absent[x.cname]?.split(' ').includes(name) || (x.cname === 'EnumType' && !x.user))
      return unsupported(`${x.cname}.${name} isn’t supported here`)
    return err('AttributeError', `type object '${x.cname}' has no attribute '${name}'`)
  }
  if (x instanceof Module) {
    if (x.known$?.includes(name)) return unsupported(`${x.mod$}.${name} isn’t supported here`)
    return err('AttributeError', `module '${x.mod$}' has no attribute '${name}'`)
  }
  const t = nameOf(x)
  if (
    absent[t]?.split(' ').includes(name) ||
    (x instanceof Exc && ['__traceback__', 'with_traceback', 'add_note'].includes(name))
  )
    return unsupported(`${t}.${name} isn’t supported here`)
  return err('AttributeError', `'${t}' object has no attribute '${name}'`)
}
function attributes(x) {
  const d = new Dict()
  for (const k of Object.keys(x)) if (k[0] === '$' && x[k] !== undefined) d.put(k.slice(1), x[k])
  d.put = function (k, v) {
    Dict.prototype.put.call(this, k, v)
    setattr(x, k, v)
  }
  d.del = function (k) {
    delete x['$' + k]
    return Dict.prototype.del.call(this, k)
  }
  return d
}
const docs = (x) => x.meta?.doc ?? x.ns?.__doc__ ?? null
export function attr(x, name, fallback) {
  const p = '$' + name
  if (x === null || x === undefined) {
    if (name === '__class__') return T.NoneType
    if (fallback !== undefined) return fallback
    throw noAttr(x, name)
  }
  if (typeof x === 'function') {
    const v = functionAttr(x, name, p)
    if (v !== undefined) return v
    if (fallback !== undefined) return fallback
    throw noAttr(x, name)
  }
  if (x instanceof Super) {
    const v = superGet(x.from, x.self, name)
    if (typeof v !== 'function') return v
    return v.prop
      ? v.prop.get(x.self)
      : v.self
        ? bound(x.self, v)
        : v.static$ || name === '__new__'
          ? v
          : bound(x.self, v)
  }
  const v = x[p]
  if (v !== undefined) {
    if (typeof v !== 'function' || (typeof x === 'object' && own(x, p))) return v
    if (v.prop) {
      if (!x.$__getattr__ && fallback === undefined) return v.prop.get(x)
      const { depth } = state
      try {
        return v.prop.get(x)
      } catch (e) {
        if (!(e instanceof Exc) || !matches(e, T.AttributeError)) throw e
        state.depth = depth
        if (x.$__getattr__) return x.$__getattr__(name)
        return fallback
      }
    }
    return v.self ? bound(x, v) : v
  }
  if (name === '__class__') return typeOf(x)
  if (name === '__dict__' && (x instanceof Obj || (x instanceof Tuple && x.cls.user)) && !x.slots$)
    return attributes(x)
  if (name === '__doc__') return docs(typeOf(x))
  if (name === '__module__' && x instanceof Obj) return '__main__'
  if (name === '__name__' && x instanceof Module) return x.mod$
  const d = dunder(x, name)
  if (d) return bound(x, d)
  if (x.$__getattr__) {
    if (fallback === undefined) return x.$__getattr__(name)
    const { depth } = state
    try {
      return x.$__getattr__(name)
    } catch (e) {
      if (!(e instanceof Exc) || !matches(e, T.AttributeError)) throw e
      state.depth = depth
      return fallback
    }
  }
  if (fallback !== undefined) return fallback
  throw noAttr(x, name)
}
function functionAttr(x, name, p) {
  if (x.mro) {
    switch (name) {
      case '__name__':
        return x.cname
      case '__qualname__':
        return x.qual
      case '__mro__':
        return new Tuple(x.mro)
      case '__bases__':
        return new Tuple(x.bases)
      case '__base__':
        return x.bases[0] ?? null
      case '__module__':
        return x.user ? '__main__' : 'builtins'
      case '__doc__':
        return docs(x)
      case '__class__':
        return typeOf(x)
      case '__members__':
        if (x.members$) return dictOf([...x.members$])
        break
      case '__annotations__':
        return dictOf((x.notes || []).map((n) => [n, n]))
      case 'mro':
        return () => [...x.mro]
      case '__dict__':
        return dictOf((x.names || []).map((n) => [n, attr(x, n)]))
      case '__subclasses__':
        throw unsupported('__subclasses__ isn’t supported here')
    }
    if (own(x, p)) return x[p]
    if (x === T.type) return undefined
    const v = x.proto[p]
    if (v !== undefined && !(v === objectInit && name === '__init__')) {
      if (typeof v !== 'function' || v.prop) return v
      if (v.cm$) return bound(x, v)
      return v.self ? unbound(v) : v
    }
    if (name === '__new__') return (C, ...a) => superGet(x, C, '__new__')(C, ...a)
    if (name === '__init__')
      return (self, ...a) => {
        if (self instanceof Exc) self.$args = new Tuple(a)
        else if (self instanceof Dict || Array.isArray(self) || self instanceof PySet)
          x.proto.$__init__?.apply(self, a)
        return null
      }
    const d = dunder(x.proto, name, x)
    if (d) return unbound(d)
    return undefined
  }
  if (own(x, p) && x[p] !== undefined) return x[p]
  switch (name) {
    case '__name__':
      return x.meta?.name ?? x.cname ?? x.fn?.cname ?? '<lambda>'
    case '__qualname__':
      return x.meta?.qual ?? x.cname ?? '<lambda>'
    case '__doc__':
      return docs(x)
    case '__module__':
      return '__main__'
    case '__class__':
      return typeOf(x)
    case '__self__':
      return x.bound
    case '__func__':
      return x.fn && unbound(x.fn)
    case '__wrapped__':
      return x.wrapped
    case '__call__':
      return x
    case '__dict__':
      return attributes(x)
    case '__defaults__':
      return x.defaults ? new Tuple([...x.defaults]) : null
  }
}
export function setattr(x, name, v) {
  const p = '$' + name
  if (typeof x === 'function') {
    if (x.mro) {
      if (!x.user) throw typeError(`cannot set '${name}' attribute of immutable type '${x.cname}'`)
      if (x.members$?.has(name)) throw err('AttributeError', `cannot reassign member '${name}'`)
      if (name === '__name__') return void (x.cname = v)
      put(x, name, v)
      if (!x.names.includes(name)) x.names.push(name)
      x.ns[name] = v
      return
    }
    if (name === '__name__' && x.meta) return void (x.meta = { ...x.meta, name: v })
    if (name === '__qualname__' && x.meta) return void (x.meta = { ...x.meta, qual: v })
    if (name === '__doc__' && x.meta) return void (x.meta = { ...x.meta, doc: v })
    if (x.bi && !x.wrap$)
      throw err(
        'AttributeError',
        `'builtin_function_or_method' object has no attribute '${name}' and no __dict__ for setting new attributes`,
      )
    if (x.bound !== undefined) throw err('AttributeError', `'method' object has no attribute '${name}'`)
    x[p] = v
    return
  }
  if (x?.bare)
    throw err(
      'AttributeError',
      `'object' object has no attribute '${name}' and no __dict__ for setting new attributes`,
    )
  if (x !== null && typeof x === 'object' && x.cls?.user) {
    if (x.$__setattr__) return void x.$__setattr__(name, v)
    return rawSet(x, name, v)
  }
  if (x instanceof Module || (x instanceof Exc && !x.cls.user)) return void (x[p] = v)
  if (x?.setattr$) return x.setattr$(name, v)
  const t = nameOf(x)
  if (typeof x?.[p] === 'function')
    throw err('AttributeError', `'${t}' object attribute '${name}' is read-only`)
  throw err(
    'AttributeError',
    `'${t}' object has no attribute '${name}' and no __dict__ for setting new attributes`,
  )
}
export function rawSet(x, name, v) {
  const p = '$' + name
  const old = x[p]
  if (old?.prop && !own(x, p)) {
    if (old.prop.cached) return void hiddenOwn(x, p, v)
    if (!old.prop.set)
      throw err('AttributeError', `property '${name}' of '${x.cls.cname}' object has no setter`)
    return void callable(old.prop.set)(x, v)
  }
  if (x.frozen$) throw err(T.FrozenInstanceError, `cannot assign to field '${name}'`)
  if (x.slots$ && !x.slots$.has(name))
    throw err(
      'AttributeError',
      `'${x.cls.cname}' object has no attribute '${name}' and no __dict__ for setting new attributes`,
    )
  if (x.nt$ || x.cls.nt$) {
    if (x.cls.nt$.includes(name)) throw err('AttributeError', "can't set attribute")
  }
  x[p] = v
}
const hiddenOwn = (x, p, v) => (x[p] = v)
export function delattr(x, name) {
  const p = '$' + name
  if (typeof x === 'function' && x.mro && x.user && own(x.proto, p)) {
    delete x.proto[p]
    x.names = x.names.filter((n) => n !== name)
    return
  }
  if (x?.$__delattr__) return void x.$__delattr__(name)
  return rawDel(x, name)
}
export function rawDel(x, name) {
  const p = '$' + name
  const v = x?.[p]
  if (v?.prop && !own(x, p)) {
    if (v.prop.del) return void callable(v.prop.del)(x)
    throw err('AttributeError', `property '${name}' of '${nameOf(x)}' object has no deleter`)
  }
  if (x === null || x === undefined || typeof x !== 'object' || !own(x, p) || x[p] === undefined)
    throw noAttr(x, name)
  if (x.frozen$) throw err(T.FrozenInstanceError, `cannot delete field '${name}'`)
  delete x[p]
}
// Find the object to call `.$name(…)` on when the quick check in the generated code didn’t succeed.
export function m(x, name, count) {
  const p = '$' + name
  const f = x === null || x === undefined ? undefined : x[p]
  if (typeof f === 'function' && typeof x !== 'function' && !(x instanceof Super)) {
    if (f.bi) arity(f, count)
    return x
  }
  const v = attr(x, name)
  const g = callable(v)
  const b = g.bi ? g : g.fn
  if (b?.bi) arity(b, count, g === b && b.asMethod)
  return { [p]: g }
}
export function arity(f, count, loose) {
  if (count === undefined) return
  if (loose) count--
  if (f.min === undefined || (count >= f.min && count <= f.max)) return
  const name = f.own ? `${f.own}.${f.cname}` : (f.home ?? '') + f.cname
  if (f.count) throw typeError(f.count(count))
  if (f.style === 'py') {
    const names = f.qual ? ['self', ...f.names] : f.names
    badArgs(
      {
        qual: f.qual ?? f.cname,
        names: names.slice(0, names.length - f.names.length + f.max),
        defaults: f.max - f.min,
        self: Boolean(f.qual),
      },
      new Array(count).fill(null),
    )
  }
  if (f.style && f.names) {
    if (count < f.min)
      throw typeError(`${f.cname}() missing required argument '${f.names[count]}' (pos ${count + 1})`)
    throw typeError(`${f.cname}() takes at most ${f.max} arguments (${count} given)`)
  }
  if (f.max === 0) throw typeError(`${name}() takes no arguments (${count} given)`)
  if (f.min === 1 && f.max === 1) throw typeError(`${name}() takes exactly one argument (${count} given)`)
  const s = (n) => `${n} argument${n === 1 ? '' : 's'}`
  if (f.min === f.max) throw typeError(`${f.cname} expected ${s(f.min)}, got ${count}`)
  if (count < f.min) throw typeError(`${f.cname} expected at least ${s(f.min)}, got ${count}`)
  throw typeError(`${f.cname} expected at most ${s(f.max)}, got ${count}`)
}
export function callMethodKw(x, name, args, kw) {
  if (kw.twice$ !== undefined) checkTwice(attr(x, name), kw)
  if (x !== null && typeof x === 'object' && typeof x['$' + name] === 'function' && !own(x, '$' + name)) {
    const f = x['$' + name]
    if (f.self) return kw.size ? applyKw(f, x, args, kw) : (f.bi && arity(f, args.length), f.apply(x, args))
  }
  const f = attr(x, name)
  return callKw(f, args, kw)
}

// ---------- Truth, equality and order ----------
export function truthy(v) {
  switch (typeof v) {
    case 'boolean':
      return v
    case 'number':
      return v !== 0
    case 'string':
      return v !== ''
    case 'object':
      if (v === null) return false
      if (v === NotImplemented) throw typeError('NotImplemented should not be used in a boolean context')
      if (Array.isArray(v)) return v.length > 0
      if (v instanceof Tuple && !v.$__len__ && !v.$__bool__) return v.a.length > 0
      if (v instanceof Float) return v.v !== 0
      if (v.$__bool__) {
        const b = v.$__bool__()
        if (typeof b !== 'boolean')
          throw typeError(`${nameOf(v)}.__bool__() must return a bool, not ${nameOf(b)}`)
        return b
      }
      if (v.$__len__) return len(v) > 0
      if (v.size$) return v.size$() > 0
      return true
    case 'undefined':
      return false
  }
  return true
}
const tr = (v) => v === true || (v !== false && truthy(v))
const isNum = (v) =>
  typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint' || v instanceof Float
const raw = (v) => (typeof v === 'boolean' ? +v : v instanceof Float ? v.v : v)
const isFloat = (v) => (typeof v === 'number' ? !isInt(v) : v instanceof Float)

// == as an operator. A class may answer with any value.
export function eq(a, b) {
  if (a === b) return a === null || typeof a !== 'object' || !a.$__eq__ ? true : userEq(a, b)
  if (typeof a === 'number' && typeof b === 'number') return false
  if (typeof a === 'string' && typeof b === 'string') return false
  return equal2(a, b)
}
export const ne = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return a !== b
  if (a?.$__ne__) {
    const r = a.$__ne__(b)
    if (r !== NotImplemented) return r
  }
  return !tr(eq(a, b))
}
// Equality inside lists, dicts and so on: the same object always counts as equal.
export const same = (a, b) =>
  a === b ||
  (a !== a && b !== b) ||
  (typeof a !== typeof b || typeof a === 'object' ? tr(equal2(a, b)) : false)
function userEq(a, b) {
  let r = a.$__eq__(b)
  if (r === NotImplemented && b?.$__eq__) r = b.$__eq__(a)
  return r === NotImplemented ? a === b : r
}
function equal2(a, b) {
  if (a?.$__eq__) return userEq(a, b)
  if (b?.$__eq__) return userEq(b, a)
  if (a === null || b === null) return false
  // eslint-disable-next-line eqeqeq -- a Python int can be a BigInt here, and 1n == 1 has to hold
  if (isNum(a)) return isNum(b) && raw(a) == raw(b)
  if (Array.isArray(a)) return Array.isArray(b) && sameItems(a, b)
  if (a instanceof Tuple) return b instanceof Tuple && sameItems(a.a, b.a)
  if (typeof a === 'function')
    return typeof b === 'function' && a.bound !== undefined && a.bound === b.bound && a.fn === b.fn
  return a.eq$ ? a.eq$(b) : a === b
}
export function sameItems(a, b) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false
  return true
}
export const is = (a, b) => a === b || (a !== a && b !== b)
export const lt = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a < b : order('<', a, b))
export const gt = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a > b : order('>', a, b))
export const le = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a <= b : order('<=', a, b))
export const ge = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a >= b : order('>=', a, b))
const cmpNames = { '<': '__lt__', '>': '__gt__', '<=': '__le__', '>=': '__ge__' }
const flip = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }
const by = (op, a, b) => (op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b)
function compareText(a, b) {
  const [x, y] = [[...a], [...b]]
  for (let i = 0; i < x.length && i < y.length; i++)
    if (x[i] !== y[i]) return x[i].codePointAt(0) - y[i].codePointAt(0)
  return x.length - y.length
}
function order(op, a, b) {
  if (typeof a === 'string' && typeof b === 'string')
    return state.astral ? by(op, compareText(a, b), 0) : by(op, a, b)
  if (isNum(a) && isNum(b)) return by(op, raw(a), raw(b))
  const x = a instanceof Tuple && b instanceof Tuple ? a.a : Array.isArray(a) && Array.isArray(b) ? a : null
  if (x && !a.cls.user) {
    const y = b instanceof Tuple ? b.a : b
    return orderItems(op, x, y)
  }
  const name = '$' + cmpNames[op]
  if (a?.[name] || b?.['$' + cmpNames[flip[op]]]) {
    const first = b?.cls?.user && a?.cls?.user && b.cls !== a.cls && b.cls.mro.includes(a.cls)
    const left = () => (a?.[name] ? a[name](b) : NotImplemented)
    const right = () => (b?.['$' + cmpNames[flip[op]]] ? b['$' + cmpNames[flip[op]]](a) : NotImplemented)
    let r = first ? right() : left()
    if (r === NotImplemented) r = first ? left() : right()
    if (r !== NotImplemented) return r
  }
  if (x) return orderItems(op, x, b instanceof Tuple ? b.a : b)
  const r = a?.cmp$?.(op, b)
  if (r !== undefined) return r
  throw typeError(`'${op}' not supported between instances of '${nameOf(a)}' and '${nameOf(b)}'`)
}
function orderItems(op, x, y) {
  const n = Math.min(x.length, y.length)
  for (let i = 0; i < n; i++) {
    const p = x[i]
    const q = y[i]
    if (p === q) continue
    if (typeof p === 'number' && typeof q === 'number') {
      if (p !== p && q !== q) continue
      return by(op, p, q)
    }
    if (!same(p, q)) return order(op, p, q)
  }
  return by(op, x.length, y.length)
}
export function less(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a < b
  // The pairs in heaps and sorted lists mostly start with different numbers.
  if (a instanceof Tuple && b instanceof Tuple && a.constructor === Tuple && b.constructor === Tuple) {
    const x = a.a[0]
    const y = b.a[0]
    if (typeof x === 'number' && typeof y === 'number' && x !== y && x === x && y === y) return x < y
    return tr(orderItems('<', a.a, b.a))
  }
  return tr(order('<', a, b))
}

// ---------- Hashing ----------
// Map keys: equal Python values must give the same JavaScript key, and different values different keys.
function noHash(v, what, inner = nameOf(v)) {
  const e = typeError(`cannot use '${nameOf(v)}' as a ${what} (unhashable type: '${inner}')`)
  e.unhashable = inner
  return e
}
export function key(v, what) {
  if (typeof v === 'number') return v
  if (typeof v === 'string') return v.charCodeAt(0) === 0 ? '\0s' + v : v
  return key2(v, what)
}
function key2(v, what = 'dict key') {
  if (v === null || typeof v === 'bigint') return v
  if (typeof v === 'boolean') return v ? 1 : 0
  if (typeof v === 'function') {
    if (v.bound !== undefined) return '\0m' + idOf(v.bound) + ' ' + idOf(v.fn)
    return v
  }
  if (v.$__hash__ === undefined) {
    if (v instanceof Tuple) return v.k === undefined ? tupleKey(v, what) : v.k
    if (v instanceof Float) return isSafe(v.v) ? v.v + 0 : BigInt(v.v)
    if (Array.isArray(v) || v.unhashable$) throw noHash(v, what)
    return v.key$ ? v.key$() : v
  }
  if (v.$__hash__ === null) throw noHash(v, what)
  return canon(v)
}
const groups = new Map()
// Objects with their own __hash__ and __eq__: the first equal object stands for all of them.
function canon(v) {
  const h = v.$__hash__()
  if (typeof h !== 'number' && typeof h !== 'bigint' && typeof h !== 'boolean')
    throw typeError('__hash__ method should return an integer')
  if (!v.$__eq__) return v
  const k = Number(h)
  const group = groups.get(k)
  if (!group) {
    groups.set(k, [v])
    return v
  }
  for (const g of group) if (g === v) return v
  for (const g of group) if (tr(userEq(g, v))) return g
  group.push(v)
  return v
}
function tupleKey(t, what) {
  const a = t.a
  if (a.length === 2) {
    const [x, y] = a
    if (
      typeof x === 'number' &&
      typeof y === 'number' &&
      x >= -33554432 &&
      x < 33554432 &&
      y >= -33554432 &&
      y < 33554432 &&
      isInt(x) &&
      isInt(y)
    )
      // Numbers above 2 ** 53 are never used for an int, so pairs can live there.
      return (t.k = (4503599627370496 + (x + 33554432) * 67108864 + (y + 33554432)) * 1024)
  } else if (a.length === 3) {
    const [x, y, z] = a
    if (
      typeof x === 'number' &&
      typeof y === 'number' &&
      typeof z === 'number' &&
      x >= -65536 &&
      x < 65536 &&
      y >= -65536 &&
      y < 65536 &&
      z >= -65536 &&
      z < 65536 &&
      isInt(x) &&
      isInt(y) &&
      isInt(z)
    )
      return (t.k = (4503599627370496 + ((x + 65536) * 131072 + y + 65536) * 131072 + z + 65536) * 2048)
  }
  let simple = true
  for (const x of a) if (typeof x === 'boolean' || x instanceof Float) simple = false
  if (!simple)
    return (t.k = tupleKey(
      new Tuple(a.map((x) => (typeof x === 'boolean' || (x instanceof Float && x.v === x.v) ? key(x) : x))),
      what,
    ))
  let s = '\0('
  let lasting = true
  try {
    for (const x of a) {
      const k = key(x, what)
      s += part(k)
      if (x !== null && typeof x === 'object' && x.$__hash__) lasting = false
    }
  } catch (e) {
    throw e.unhashable ? noHash(t, what, e.unhashable) : e
  }
  if (lasting) t.k = s
  return s
}
export function part(k) {
  switch (typeof k) {
    case 'number':
      return k + ','
    case 'string':
      return "'" + k.length + ':' + k
    case 'bigint':
      return k + 'n,'
  }
  return k === null ? 'N,' : 'o' + idOf(k) + ','
}
const ids = new WeakMap()
export function idOf(v) {
  if (v === null) return 1
  if (typeof v !== 'object' && typeof v !== 'function')
    return typeof v === 'number' && isInt(v) ? Math.abs(v) * 32 + 4000000 : 7
  let i = ids.get(v)
  if (!i) ids.set(v, (i = ++state.ids))
  return i
}

// ---------- Numbers ----------
const norm = (x) => (x <= MAX && x >= -MAX ? Number(x) : x)
export const toFloat = (v) => {
  if (typeof v !== 'bigint') return Number(raw(v))
  const n = Number(v)
  if (!Number.isFinite(n)) throw err('OverflowError', 'int too large to convert to float')
  return n
}
export function add(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    const r = a + b
    if (isInt(a) && isInt(b)) return isSafe(r) ? r : BigInt(a) + BigInt(b)
    return isInt(r) ? new Float(r) : r
  }
  if (typeof a === 'string' && typeof b === 'string') return concat(a, b)
  return binary('+', a, b)
}
export function sub(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    const r = a - b
    if (isInt(a) && isInt(b)) return isSafe(r) ? r : BigInt(a) - BigInt(b)
    return isInt(r) ? new Float(r) : r
  }
  return binary('-', a, b)
}
export function mul(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    const r = a * b
    if (isInt(a) && isInt(b)) return isSafe(r) ? r + 0 : BigInt(a) * BigInt(b)
    return isInt(r) ? new Float(r) : r
  }
  return binary('*', a, b)
}
export function div(a, b) {
  if (typeof a === 'number' && typeof b === 'number' && b !== 0) {
    const r = a / b
    return isInt(r) ? new Float(r) : r
  }
  return binary('/', a, b)
}
export function floordiv(a, b) {
  if (typeof a === 'number' && typeof b === 'number' && b !== 0 && isInt(a) && isInt(b))
    return Math.floor(a / b) + 0
  return binary('//', a, b)
}
export function mod(a, b) {
  if (typeof a === 'number' && typeof b === 'number' && b !== 0 && isInt(a) && isInt(b)) {
    const r = a % b
    return r !== 0 && r < 0 !== b < 0 ? r + b : r + 0
  }
  return binary('%', a, b)
}
// a * b % m without a detour through BigInt, for hashes and counting modulo a prime.
export function mulmod(a, b, m) {
  if (
    typeof a === 'number' &&
    typeof b === 'number' &&
    typeof m === 'number' &&
    isInt(a) &&
    isInt(b) &&
    isInt(m) &&
    m > 0
  ) {
    const r = a * b
    if (isSafe(r)) {
      const x = r % m
      return x < 0 ? x + m : x + 0
    }
    if (m <= 2147483648) {
      a %= m
      b %= m
      if (a < 0) a += m
      if (b < 0) b += m
      const high = Math.floor(a / 65536)
      return (((((high * b) % m) * 65536) % m) + (a - high * 65536) * b) % m
    }
  }
  return mod(mul(a, b), m)
}
export function pow(a, b) {
  if (typeof a === 'number' && typeof b === 'number' && isInt(a) && isInt(b) && b >= 0) {
    let r = 1
    let base = a
    let e = b
    for (;;) {
      if (e % 2) r *= base
      e = Math.floor(e / 2)
      if (!e) break
      base *= base
      if (base > 9007199254740991) return norm(BigInt(a) ** BigInt(b))
    }
    return isSafe(r) ? r + 0 : norm(BigInt(a) ** BigInt(b))
  }
  return binary('**', a, b)
}
export const neg = (a) => {
  if (typeof a === 'number') return isInt(a) ? 0 - a : -a
  return unary('-', a)
}
export function unary(op, a) {
  if (typeof a === 'boolean') a = +a
  if (op === '-' || op === '+') {
    if (typeof a === 'number') return op === '+' ? a : isInt(a) ? 0 - a : -a
    if (typeof a === 'bigint') return op === '+' ? a : norm(-a)
    if (a instanceof Float) return op === '+' ? a : new Float(-a.v)
  } else {
    if (typeof a === 'number' && isInt(a)) return -a - 1
    if (typeof a === 'bigint') return norm(~a)
  }
  const f = a?.[{ '-': '$__neg__', '+': '$__pos__', '~': '$__invert__' }[op]]
  if (f) return f.call(a)
  throw typeError(`bad operand type for unary ${op}: '${nameOf(a)}'`)
}
const small = (v) => typeof v === 'number' && (v | 0) === v
export const and = (a, b) => (small(a) && small(b) ? a & b : bits('&', a, b))
export const or = (a, b) => (small(a) && small(b) ? a | b : bits('|', a, b))
export const xor = (a, b) => (small(a) && small(b) ? a ^ b : bits('^', a, b))
function bits(op, a, b) {
  if (typeof a === 'boolean' && typeof b === 'boolean')
    return op === '&' ? a && b : op === '|' ? a || b : a !== b
  if (typeof a === 'number' && typeof b === 'number' && a >= 0 && b >= 0 && isInt(a) && isInt(b)) {
    const x = Math.floor(a / 4294967296)
    const y = Math.floor(b / 4294967296)
    if (op === '&') return (x & y) * 4294967296 + ((a & b) >>> 0)
    if (op === '|') return (x | y) * 4294967296 + ((a | b) >>> 0)
    return (x ^ y) * 4294967296 + ((a ^ b) >>> 0)
  }
  return binary(op, a, b)
}
export function shl(a, b) {
  if (small(a) && small(b) && b >= 0 && b < 1000) {
    const r = a * 2 ** b
    if (isSafe(r)) return r
  }
  return binary('<<', a, b)
}
export function shr(a, b) {
  if (small(a) && small(b) && b >= 0) return b > 31 ? (a < 0 ? -1 : 0) : a >> b
  return binary('>>', a, b)
}
const floatMod = (a, b) => {
  let r = a % b
  if (r !== r) return r
  if (r) {
    if (r < 0 !== b < 0) r += b
  } else r = b < 0 ? -0 : 0
  return r
}
// The same steps as CPython, so that the last digit is the same too.
export const floatFloor = (a, b) => {
  const r = a % b
  let d = (a - r) / b
  if (r && r < 0 !== b < 0) d -= 1
  if (d !== d) return d
  if (!d) return a / b < 0 || Object.is(a / b, -0) ? -0 : 0
  const f = Math.floor(d)
  return d - f > 0.5 ? f + 1 : f
}
const zero = () => err('ZeroDivisionError', 'division by zero')
const bitLength = (x) => x.toString(2).length
export function bigDivide(a, b) {
  const negative = a < 0n !== b < 0n
  if (a < 0n) a = -a
  if (b < 0n) b = -b
  if (!a) return 0
  const shift = bitLength(a) - bitLength(b) - 66
  if (shift < 0) a <<= BigInt(-shift)
  else b <<= BigInt(shift)
  let q = a / b
  if (a % b) q |= 1n
  const r = Number(q) * 2 ** shift
  if (!Number.isFinite(r)) throw err('OverflowError', 'integer division result too large for a float')
  return negative ? -r : r
}
function intOp(op, a, b) {
  if (op === '/') {
    if (!b) throw zero()
    return flt(!a && b < 0 ? -0 : bigDivide(BigInt(a), BigInt(b)))
  }
  a = BigInt(a)
  b = BigInt(b)
  switch (op) {
    case '+':
      return norm(a + b)
    case '-':
      return norm(a - b)
    case '*':
      return norm(a * b)
    case '//':
    case '%': {
      if (!b) throw zero()
      let r = a % b
      if (r && r < 0n !== b < 0n) r += b
      return norm(op === '%' ? r : (a - r) / b)
    }
    case '**':
      if (b < 0n) return floatOp('**', toFloat(norm(a)), toFloat(norm(b)))
      return norm(a ** b)
    case '&':
      return norm(a & b)
    case '|':
      return norm(a | b)
    case '^':
      return norm(a ^ b)
  }
  if (b < 0n) throw valueError('negative shift count')
  if (op === '<<') {
    if (a && b > 1000000000n) throw err('MemoryError')
    return norm(a << b)
  }
  return b > 1000000000n ? (a < 0n ? -1 : 0) : norm(a >> b)
}
function floatOp(op, a, b) {
  switch (op) {
    case '+':
      return flt(a + b)
    case '-':
      return flt(a - b)
    case '*':
      return flt(a * b)
    case '/':
      if (!b) throw zero()
      return flt(a / b)
    case '//':
      if (!b) throw zero()
      return flt(floatFloor(a, b))
    case '%':
      if (!b) throw zero()
      return flt(floatMod(a, b))
    case '**': {
      if (!a && b < 0) throw err('ZeroDivisionError', 'zero to a negative power')
      if (a < 0 && Number.isFinite(a) && Number.isFinite(b) && !isInt(b))
        throw unsupported('this power gives a complex number, which isn’t supported here')
      if (a === 1 || (a === -1 && !Number.isFinite(b) && b === b)) return new Float(1)
      const r = power(a, b)
      if (!Number.isFinite(r) && Number.isFinite(a) && Number.isFinite(b))
        throw err('OverflowError', 34, 'Numerical result out of range')
      return flt(r)
    }
  }
}
const names = {
  '+': 'add',
  '-': 'sub',
  '*': 'mul',
  '/': 'truediv',
  '//': 'floordiv',
  '%': 'mod',
  '**': 'pow',
  '&': 'and',
  '|': 'or',
  '^': 'xor',
  '<<': 'lshift',
  '>>': 'rshift',
  'divmod()': 'divmod',
}
export let formatPercent = null
export const setPercent = (f) => (formatPercent = f)
export function binary(op, a, b) {
  if (isNum(a) && isNum(b)) {
    if (!isFloat(a) && !isFloat(b)) return intOp(op, a, b)
    const r = floatOp(op, toFloat(a), toFloat(b))
    if (r !== undefined) return r
  }
  const r = userBinary(op, a, b)
  if (r !== NotImplemented) return r
  if (op === '+') {
    if (Array.isArray(a) && Array.isArray(b)) return a.length + b.length > 2 * MOST ? full() : [...a, ...b]
    if (a instanceof Tuple && b instanceof Tuple) return new Tuple([...a.a, ...b.a])
    const t = typeof a === 'string' ? 'str' : Array.isArray(a) ? 'list' : a instanceof Tuple ? 'tuple' : ''
    if (t) throw typeError(`can only concatenate ${t} (not "${nameOf(b)}") to ${t}`)
  }
  if (op === '*') {
    if (isSequence(a)) return repeat(a, b)
    if (isSequence(b)) return repeat(b, a)
  }
  if (op === '%' && typeof a === 'string') return formatPercent(a, b)
  const s = a?.op$ ? a.op$(op, b) : b?.rop$ ? b.rop$(op, a) : undefined
  if (s !== undefined) return s
  if (op === '|' && isType(a) && isType(b) && (a !== null || b !== null)) return union([a, b])
  throw typeError(
    `unsupported operand type(s) for ${op === '**' ? '** or pow()' : op}: '${nameOf(a)}' and '${nameOf(b)}'`,
  )
}
const isType = (x) => x === null || (typeof x === 'function' && x.mro) || x?.typing$
// int | None and list[int]: types that describe a value.
export class Union {
  constructor(a) {
    this.a = a
  }
  repr$() {
    return this.a.map(typeText).join(' | ')
  }
  eq$(b) {
    return (
      b instanceof Union && this.a.length === b.a.length && this.a.every((x) => b.a.some((y) => same(x, y)))
    )
  }
}
hidden(Union.prototype, 'typing$', true)
export function union(all) {
  const out = []
  for (let x of all.flatMap((y) => (y instanceof Union ? y.a : [y]))) {
    x ??= T.NoneType
    if (!out.some((y) => same(x, y))) out.push(x)
  }
  return out.length === 1 ? out[0] : new Union(out)
}
export const typeText = (x) => {
  if (x === T.NoneType || x === null) return 'None'
  if (x === Ellipsis) return '...'
  if (Array.isArray(x)) return '[' + x.map(typeText).join(', ') + ']'
  if (typeof x !== 'function' || !x.mro)
    return typeof x === 'function' ? (x.meta?.qual ?? x.cname) : repr(x)
  return (x.user ? '__main__.' : x.from$ ? x.from$ + '.' : '') + x.qual
}
export class Alias {
  constructor(origin, args, name) {
    this.origin = origin
    this.args = args instanceof Tuple ? args.a : [args]
    this.name = name
    this.$__origin__ = origin
    this.$__args__ = new Tuple(this.args)
  }
  get asBase$() {
    return typeof this.origin === 'function' && this.origin.mro ? this.origin : undefined
  }
  get skip$() {
    return this.origin?.skip$
  }
  repr$() {
    return `${this.name ?? typeText(this.origin)}[${this.args.length ? this.args.map(typeText).join(', ') : '()'}]`
  }
  eq$(b) {
    return b instanceof Alias && same(this.origin, b.origin) && sameItems(this.args, b.args)
  }
  $__call__(...a) {
    if (this.name)
      throw typeError(
        `Type ${this.name.slice(7)} cannot be instantiated; use ${this.origin.cname}() instead`,
      )
    return this.origin(...a)
  }
}
hidden(Alias.prototype, 'typing$', true)
defineType('Union', () => null, Union)
T.Union.from$ = 'typing'
defineType('GenericAlias', () => null, Alias)
T.GenericAlias.from$ = 'types'
const isSequence = (v) => typeof v === 'string' || Array.isArray(v) || v instanceof Tuple
function repeat(a, n) {
  if (typeof n === 'boolean') n = +n
  if (n?.$__index__) n = n.$__index__()
  if (typeof n === 'bigint') throw err('OverflowError', "cannot fit 'int' into an index-sized integer")
  if (typeof n !== 'number' || !isInt(n))
    throw typeError(`can't multiply sequence by non-int of type '${nameOf(n)}'`)
  if (n < 0) n = 0
  // A loop that never ends and keeps large lists fills the memory too, so everything made here is added up.
  state.made += typeof a === 'string' ? (n * a.length) / 4 : n * len(a)
  if (state.made > 300000000) full()
  if (typeof a === 'string') return n * a.length > 5 * MOST_TEXT ? full() : a.repeat(n)
  const x = a instanceof Tuple ? a.a : a
  if (n * x.length > 2 * MOST) full()
  let out
  if (x.length === 1) out = new Array(n).fill(x[0])
  else {
    out = []
    for (let i = 0; i < n; i++) for (let j = 0; j < x.length; j++) out.push(x[j])
  }
  return a instanceof Tuple ? new Tuple(out) : out
}
export function userBinary(op, a, b) {
  const name = names[op]
  const left = a?.['$__' + name + '__']
  const right = b?.['$__r' + name + '__']
  if (!left && !right) return NotImplemented
  const first = right && b.cls !== a?.cls && a?.cls?.user && b.cls.mro.includes(a.cls)
  if (first) {
    const r = right.call(b, a)
    if (r !== NotImplemented) return r
  }
  if (left) {
    const r = left.call(a, b)
    if (r !== NotImplemented) return r
  }
  return right && !first && b.cls !== a?.cls ? right.call(b, a) : NotImplemented
}
const plainOps = {
  '+': add,
  '-': sub,
  '*': mul,
  '/': div,
  '//': floordiv,
  '%': mod,
  '**': pow,
  '&': and,
  '|': or,
  '^': xor,
  '<<': shl,
  '>>': shr,
}
export const operate = (op, a, b) => plainOps[op](a, b)
// a op= b
export function aug(op, a, b) {
  if (a !== null && typeof a === 'object') {
    if (Array.isArray(a)) {
      if (op === '+') {
        extend(a, b)
        return a
      }
      if (op === '*') {
        const all = repeat(a, b)
        a.length = 0
        for (const x of all) a.push(x)
        return a
      }
    }
    const f = a['$__i' + names[op] + '__']
    if (f) {
      const r = f.call(a, b)
      if (r !== NotImplemented) return r
    }
    if (a.iop$) {
      const r = a.iop$(op, b)
      if (r !== undefined) return r
    }
  }
  try {
    return plainOps[op](a, b)
  } catch (e) {
    if (e instanceof Exc && e.cls === T.TypeError) {
      const s = e.$args.a[0]
      if (
        typeof s === 'string' &&
        s.startsWith('unsupported operand type(s) for ' + (op === '**' ? '** or pow()' : op) + ':')
      )
        e.$args = new Tuple([s.replace(/for .*?:/, () => `for ${op === '**' ? '**=' : op + '='}:`)])
    }
    throw e
  }
}
export const iadd = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return add(a, b)
  if (typeof a === 'string' && typeof b === 'string') return concat(a, b)
  return aug('+', a, b)
}
const inplace = (op, f) => (a, b) =>
  typeof a === 'number' && typeof b === 'number' ? f(a, b) : aug(op, a, b)
export const isub = (a, b) => (typeof a === 'number' && typeof b === 'number' ? sub(a, b) : aug('-', a, b))
export const imul = (a, b) => (typeof a === 'number' && typeof b === 'number' ? mul(a, b) : aug('*', a, b))
export const idiv = inplace('/', div)
export const ifloordiv = (a, b) =>
  typeof a === 'number' && typeof b === 'number' ? floordiv(a, b) : aug('//', a, b)
export const imod = inplace('%', mod)
export const ipow = inplace('**', pow)
export const iand = inplace('&', and)
export const ior = (a, b) => (typeof a === 'number' && typeof b === 'number' ? or(a, b) : aug('|', a, b))
export const ixor = inplace('^', xor)
export const ishl = inplace('<<', shl)
export const ishr = inplace('>>', shr)
export function extend(a, b) {
  if (Array.isArray(b)) {
    const n = b.length
    for (let i = 0; i < n; i++) a.push(b[i])
  } else for (const x of it(b)) if (a.push(x) > MOST) full()
}

// ---------- Positions and slices ----------
export function idx(v, message, index = false) {
  if (typeof v === 'number' && isInt(v)) return v
  if (typeof v === 'boolean') return +v
  if (typeof v === 'bigint')
    throw index
      ? err('IndexError', "cannot fit 'int' into an index-sized integer")
      : err('OverflowError', 'Python int too large to convert to C ssize_t')
  if (v?.$__index__) return idx(v.$__index__(), undefined, index)
  throw typeError(
    message ? message(nameOf(v)) : `'${nameOf(v)}' object cannot be interpreted as an integer`,
  )
}
const sliceIndex = (v, or) => {
  if (v === null) return or
  if (typeof v === 'bigint') return v > 0n ? Number.MAX_SAFE_INTEGER : -Number.MAX_SAFE_INTEGER
  return idx(v, () => 'slice indices must be integers or have an __index__ method')
}
export function bounds(n, from, to, step) {
  const s = sliceIndex(step, 1)
  if (!s) throw valueError('slice step cannot be zero')
  const low = s > 0 ? 0 : -1
  const high = s > 0 ? n : n - 1
  const fit = (v) => {
    v = sliceIndex(v, 0)
    if (v < 0) v += n
    return v < low ? low : v > high ? high : v
  }
  const a = from === null ? (s > 0 ? low : high) : fit(from)
  const b = to === null ? (s > 0 ? high : low) : fit(to)
  return [a, b, s, Math.max(0, Math.ceil((b - a) / s))]
}
const chars = (s) => (state.astral && wide.test(s) ? Array.from(s) : s)
export const charList = chars
function pick(x, from, to, step) {
  if (step === null || step === 1) {
    if (from === null && to === null) return x.slice()
    if ((from === null || small(from)) && (to === null || small(to)))
      return x.slice(from ?? 0, to ?? x.length)
  }
  const [a, b, s, n] = bounds(x.length, from, to, step)
  if (s === 1) return x.slice(a, Math.max(a, b))
  const out = new Array(n)
  for (let i = 0, j = a; i < n; i++, j += s) out[i] = x[j]
  return typeof x === 'string' ? out.join('') : out
}
export function getslice(x, from, to, step) {
  if (Array.isArray(x)) {
    const r = pick(x, from, to, step)
    return x.cls.user ? [...r] : r
  }
  if (typeof x === 'string') {
    const c = chars(x)
    const r = pick(c, from, to, step)
    return typeof r === 'string' ? r : r.join('')
  }
  if (x instanceof Tuple && !x.$__getitem__) return new Tuple(pick(x.a, from, to, step))
  if (x?.$__getitem__) return x.$__getitem__(new Slice(from, to, step))
  if (x?.slice$) return x.slice$(from, to, step)
  if (x?.item$) return x.item$(new Slice(from, to, step))
  if (x instanceof Dict) return getitem(x, new Slice(from, to, step))
  throw typeError(`'${nameOf(x)}' object is not subscriptable`)
}
export function setslice(x, from, to, step, v) {
  if (!Array.isArray(x)) {
    if (x?.$__setitem__) return void x.$__setitem__(new Slice(from, to, step), v)
    throw typeError(
      `'${nameOf(x)}' object does not support ${v === undefined ? 'item deletion' : 'item assignment'}`,
    )
  }
  const [a, b, s, n] = bounds(x.length, from, to, step)
  if (v === undefined) {
    if (s === 1) x.splice(a, Math.max(0, b - a))
    else {
      const gone = new Set()
      for (let i = 0; i < n; i++) gone.add(a + i * s)
      const rest = x.filter((_, i) => !gone.has(i))
      x.length = 0
      for (const y of rest) x.push(y)
    }
    return
  }
  let items
  if (v !== null && typeof v === 'object' && (Array.isArray(v) || v[Symbol.iterator])) items = listOf(v)
  else if (typeof v === 'string') items = [...v]
  else throw typeError(`must assign iterable to extended slice`)
  if (s === 1) {
    if (items.length === Math.max(0, b - a)) for (let i = 0; i < items.length; i++) x[a + i] = items[i]
    else {
      const tail = x.slice(Math.max(a, b))
      x.length = a
      for (const y of items) x.push(y)
      for (const y of tail) x.push(y)
    }
  } else {
    if (items.length !== n)
      throw valueError(`attempt to assign sequence of size ${items.length} to extended slice of size ${n}`)
    for (let i = 0; i < n; i++) x[a + i * s] = items[i]
  }
}
export function getitem(x, i) {
  if (Array.isArray(x)) {
    if (typeof i === 'number') {
      if (i < 0) i += x.length
      if (i >= 0 && i < x.length) {
        const v = x[i]
        if (v !== undefined) return v
      }
    }
    return slowItem(x, x, i, 'list')
  }
  if (x instanceof Dict && !x.ov$) {
    const v = x.m.get(key(i))
    return v === undefined ? x.miss(i) : v
  }
  if (x instanceof Tuple && !x.$__getitem__) {
    if (typeof i === 'number') {
      if (i < 0) i += x.a.length
      const v = x.a[i]
      if (v !== undefined) return v
    }
    return slowItem(x, x.a, i, 'tuple')
  }
  if (typeof x === 'string') {
    if (typeof i === 'number' && !state.astral && isInt(i)) {
      const v = x[i < 0 ? i + x.length : i]
      if (v !== undefined) return v
      throw err('IndexError', 'string index out of range')
    }
    return slowItem(x, chars(x), i, 'string')
  }
  if (x?.$__getitem__) return x.$__getitem__(i)
  if (x?.item$) return x.item$(i)
  if (x instanceof Alias) throw typeError(`${typeText(x)} is not a generic class`)
  if (typeof x === 'function' && x.mro) {
    if (x.members$) {
      const v = typeof i === 'string' ? x.members$.get(i) : undefined
      if (v === undefined) throw err('KeyError', i)
      return v
    }
    const f = x.proto.$__class_getitem__
    if (f) return f.call(x, i)
    if (x.generic$) return x
    if (!x.user && generics.has(x.cname)) return new Alias(x, i)
    throw typeError(`type '${x.cname}' is not subscriptable`)
  }
  throw typeError(`'${nameOf(x)}' object is not subscriptable`)
}
const generics = new Set(
  'list dict set frozenset tuple type deque defaultdict OrderedDict Counter'.split(' '),
)
function slowItem(x, a, i, what) {
  if (i instanceof Slice) return getslice(x, i.$start, i.$stop, i.$step)
  const at = idx(
    i,
    (t) =>
      what === 'string'
        ? `string indices must be integers, not '${t}'`
        : `${what} indices must be integers or slices, not ${t}`,
    true,
  )
  const n = a.length
  // For a list or tuple, a number already has the length added.
  const v = a[at < 0 && (what === 'string' || typeof i !== 'number') ? at + n : at]
  if (v === undefined) throw err('IndexError', `${what} index out of range`)
  return v
}
export function setitem(x, i, v) {
  if (Array.isArray(x)) {
    if (typeof i === 'number') {
      if (i < 0) i += x.length
      if (i >= 0 && i < x.length && isInt(i)) {
        x[i] = v
        return
      }
      if (isInt(i)) throw err('IndexError', 'list assignment index out of range')
    }
    if (i instanceof Slice) return setslice(x, i.$start, i.$stop, i.$step, v)
    return setitem(
      x,
      idx(i, (t) => `list indices must be integers or slices, not ${t}`, true),
      v,
    )
  }
  if (x instanceof Dict && !x.ov$) return x.put(i, v)
  if (x?.$__setitem__) return void x.$__setitem__(i, v)
  if (x?.setItem$) return x.setItem$(i, v)
  if (x instanceof Dict) return x.put(i, v)
  throw typeError(`'${nameOf(x)}' object does not support item assignment`)
}
export function delitem(x, i) {
  if (Array.isArray(x)) {
    if (i instanceof Slice) return setslice(x, i.$start, i.$stop, i.$step)
    i = idx(i, (t) => `list indices must be integers or slices, not ${t}`, true)
    if (i < 0) i += x.length
    if (i < 0 || i >= x.length) throw err('IndexError', 'list assignment index out of range')
    if (i === x.length - 1) x.pop()
    else x.splice(i, 1)
    return
  }
  if (x instanceof Dict && !(x.ov$ && x.$__delitem__)) {
    if (!x.del(i)) throw err('KeyError', i)
    return
  }
  if (x?.$__delitem__) return void x.$__delitem__(i)
  if (x?.delItem$) return x.delItem$(i)
  throw typeError(`'${nameOf(x)}' object doesn't support item deletion`)
}
export function len(x) {
  if (Array.isArray(x)) return x.length
  if (typeof x === 'string') return state.astral ? chars(x).length : x.length
  if (x instanceof Tuple && !x.$__len__) return x.a.length
  if (x instanceof Dict) return x.m.size
  if (x?.$__len__) {
    const n = idx(x.$__len__())
    if (n < 0) throw valueError('__len__() should return >= 0')
    return n
  }
  if (x?.size$) return x.size$()
  if (x?.members$) return x.listed$?.length ?? new Set(x.members$.values()).size
  throw typeError(`object of type '${nameOf(x)}' has no len()`)
}
export function contains(x, v) {
  if (x instanceof PySet) return x.has$(v)
  if (x instanceof Dict && !x.ov$) return x.m.has(key(v))
  if (typeof x === 'string') {
    if (typeof v !== 'string')
      throw typeError(`'in <string>' requires string as left operand, not ${nameOf(v)}`)
    return x.includes(v)
  }
  if (Array.isArray(x)) return find(x, v) >= 0
  if (x instanceof Tuple && !x.$__contains__) return find(x.a, v) >= 0
  if (x?.$__contains__) return truthy(x.$__contains__(v))
  if (x?.has$) return x.has$(v)
  if (x instanceof Dict) return x.m.has(key(v))
  if (x?.members$) return [...x.members$.values()].some((e) => e === v || same(e.$value, v))
  let items
  try {
    items = it(x)
    if (x instanceof Obj) items = [items[Symbol.iterator]()].map((i) => ({ [Symbol.iterator]: () => i }))[0]
  } catch (e) {
    if (e instanceof Exc && /not iterable/.test(str(e)))
      throw typeError(`argument of type '${nameOf(x)}' is not a container or iterable`)
    throw e
  }
  for (const y of items) if (same(y, v)) return true
  return false
}
export function find(a, v, from = 0, to = a.length) {
  const t = typeof v
  for (let i = from; i < to && i < a.length; i++) {
    const x = a[i]
    if (x === v || ((typeof x !== t || t === 'object') && same(x, v)) || (x !== x && v !== v)) return i
  }
  return -1
}

// ---------- Going through things ----------
export class Iter {
  constructor(next, name) {
    this.next = next
    if (name) this.name$ = name
  }
  [Symbol.iterator]() {
    return this
  }
  get cls() {
    return (iterTypes[this.name$] ??= iterType(this.name$))
  }
}
Iter.prototype.name$ = 'iterator'
const iterTypes = {}
function iterType(name) {
  const f = () => {
    throw typeError(`cannot create '${name}' instances`)
  }
  f.cname = f.qual = name
  f.proto = Iter.prototype
  f.mro = [f, T.object]
  f.bases = [T.object]
  return f
}
export const DONE = { done: true, value: undefined }
export const iterOver = (items, name) => {
  const i = items[Symbol.iterator]()
  let over = false
  return new Iter(() => {
    if (over) return DONE
    const r = i.next()
    if (r.done) over = true
    return r
  }, name)
}
const notIterable = (x) => typeError(`'${nameOf(x)}' object is not iterable`)
export function it(x) {
  if (Array.isArray(x) || typeof x === 'string') return x
  if (x !== null && typeof x === 'object' && x[Symbol.iterator]) return x
  if (x?.members$) return x.listed$ ?? new Set(x.members$.values())
  throw notIterable(x)
}
function ownIterator() {
  if (this.$__iter__) {
    const i = this.$__iter__()
    if (i instanceof Iter || i instanceof Gen) return i
    if (!i?.$__next__)
      throw typeError(`${nameOf(this)}.__iter__() must return an iterator, not ${nameOf(i)}`)
    return userIter(i)
  }
  if (this.$__getitem__) {
    let n = 0
    return {
      next: () => {
        const { depth } = state
        try {
          return { done: false, value: this.$__getitem__(n++) }
        } catch (e) {
          if (!(e instanceof Exc) || !matches(e, T.IndexError)) throw e
          state.depth = depth
          return DONE
        }
      },
    }
  }
  throw notIterable(this)
}
hidden(Obj.prototype, Symbol.iterator, ownIterator)
const userIter = (i) => ({
  next() {
    const { depth } = state
    try {
      return { done: false, value: i.$__next__() }
    } catch (e) {
      if (!(e instanceof Exc) || !matches(e, T.StopIteration)) throw e
      state.depth = depth
      return DONE
    }
  },
})
export function iter(x, end) {
  if (end !== undefined) {
    if (typeof x !== 'function' && !x?.$__call__) throw typeError('iter(v, w): v must be callable')
    const f = callable(x)
    return new Iter(() => {
      const value = f()
      return same(value, end) ? DONE : { done: false, value }
    }, 'callable_iterator')
  }
  if (x instanceof Iter || x instanceof Gen) return x
  if (Array.isArray(x)) return iterOver(x, 'list_iterator')
  if (typeof x === 'string') return iterOver(x, 'str_iterator')
  if (x instanceof Tuple && !x.$__iter__) return iterOver(x.a, 'tuple_iterator')
  if (x instanceof Dict || x instanceof View) return x[Symbol.iterator]()
  if ((x instanceof Obj || x instanceof Tuple) && x.$__iter__) {
    const i = x.$__iter__()
    if (!(i instanceof Iter || i instanceof Gen || i?.$__next__))
      throw typeError(`${nameOf(x)}.__iter__() must return an iterator, not ${nameOf(i)}`)
    return i
  }
  return iterOver(it(x), nameOf(x) + '_iterator')
}
export function next(x, end) {
  if (x instanceof Iter || x instanceof Gen) {
    const r = x.next()
    if (!r.done) return r.value
    if (end !== undefined) return end
    throw r.value === undefined || r.value === null ? err('StopIteration') : err('StopIteration', r.value)
  }
  if (x?.$__next__) {
    if (end === undefined) return x.$__next__()
    const { depth } = state
    try {
      return x.$__next__()
    } catch (e) {
      if (!(e instanceof Exc) || !matches(e, T.StopIteration)) throw e
      state.depth = depth
      return end
    }
  }
  throw typeError(`'${nameOf(x)}' object is not an iterator`)
}
export class Gen {
  constructor(g, name) {
    this.g = g
    this.name = name
    this.begun = false
  }
  [Symbol.iterator]() {
    return this
  }
  next(v) {
    // The same as run('next', v), but with one call less, so that generators can go deeper.
    const { depth, current, line } = state
    if (depth >= state.limit) throw tooDeep()
    state.depth = depth + 1
    this.begun = true
    try {
      const r = this.g.next(v)
      state.line = line
      return r
    } catch (e) {
      throw this.fix(e, line)
    } finally {
      state.depth = depth
      state.current = current
    }
  }
  // The code of a generator runs one call deeper than its caller, and handles its own errors.
  run(how, v) {
    const { depth, current, line } = state
    if (depth >= state.limit) throw tooDeep()
    state.depth = depth + 1
    try {
      const r = this.g[how](v)
      state.line = line
      return r
    } catch (e) {
      throw this.fix(e, line)
    } finally {
      state.depth = depth
      state.current = current
    }
  }
  // `line` is where the caller is.
  fix(e, line) {
    if (e instanceof Exc) {
      if (!matches(e, T.StopIteration)) return e
      state.line = line
      const x = err('RuntimeError', 'generator raised StopIteration')
      x.$__cause__ = e
      hidden(x, 'context$', e)
      hidden(x, 'quiet$', true)
      return x
    }
    return caught(e)
  }
  $send(v) {
    if (!this.begun && v !== null) throw typeError("can't send non-None value to a just-started generator")
    const r = this.next(v)
    if (!r.done) return r.value
    throw r.value === undefined || r.value === null ? err('StopIteration') : err('StopIteration', r.value)
  }
  $throw(e) {
    const r = this.run('throw', raise(e))
    if (!r.done) return r.value
    throw r.value === undefined || r.value === null ? err('StopIteration') : err('StopIteration', r.value)
  }
  $close() {
    if (!this.begun) {
      this.g.return(null)
      return null
    }
    let r
    try {
      r = this.run('throw', err('GeneratorExit'))
    } catch (e) {
      if (!(e instanceof Exc) || !(matches(e, T.GeneratorExit) || matches(e, T.StopIteration))) throw e
      return null
    }
    if (!r.done) throw err('RuntimeError', 'generator ignored GeneratorExit')
    return r.value ?? null
  }
}
plain('generator', Gen)
for (const k of ['$send', '$throw', '$close'])
  Object.assign(Gen.prototype[k], { self: true, bi: true, cname: k.slice(1), own: 'generator' })
export const yieldFrom = (x) => {
  const i = it(x)
  return Array.isArray(i) || typeof i === 'string' ? i : { [Symbol.iterator]: () => i[Symbol.iterator]() }
}
export function unpack(v, n) {
  const a = Array.isArray(v) ? v : v instanceof Tuple && !v.$__iter__ ? v.a : null
  if (a) {
    if (a.length === n) return a
    if (a.length < n) throw valueError(`not enough values to unpack (expected ${n}, got ${a.length})`)
    throw valueError(`too many values to unpack (expected ${n}, got ${a.length})`)
  }
  const out = []
  for (const x of unpackable(v)) {
    if (out.length === n)
      throw valueError(
        `too many values to unpack (expected ${n}${v instanceof Dict ? `, got ${len(v)}` : ''})`,
      )
    out.push(x)
  }
  if (out.length < n) throw valueError(`not enough values to unpack (expected ${n}, got ${out.length})`)
  return out
}
const unpackable = (v) => {
  try {
    return it(v)
  } catch {
    throw typeError(`cannot unpack non-iterable ${nameOf(v)} object`)
  }
}
export function unpackStar(v, before, after) {
  const a = listOf(unpackable(v))
  if (a.length < before + after)
    throw valueError(`not enough values to unpack (expected at least ${before + after}, got ${a.length})`)
  return [...a.slice(0, before), a.slice(before, a.length - after), ...a.slice(a.length - after)]
}
export class Range {
  constructor(a, b, s) {
    this.$start = a
    this.$stop = b
    this.$step = s
    this.n = Math.max(0, Math.ceil((b - a) / s))
  }
  *[Symbol.iterator]() {
    const { $start: a, $step: s, n } = this
    for (let i = 0; i < n; i++) yield a + i * s
  }
  size$() {
    return this.n
  }
  item$(i) {
    if (i instanceof Slice) return this.slice$(i.$start, i.$stop, i.$step)
    if (typeof i === 'bigint') throw err('IndexError', 'range object index out of range')
    i = idx(i, (t) => `range indices must be integers or slices, not ${t}`)
    if (i < 0) i += this.n
    if (i < 0 || i >= this.n) throw err('IndexError', 'range object index out of range')
    return this.$start + i * this.$step
  }
  slice$(from, to, step) {
    const [a, b, s] = bounds(this.n, from, to, step)
    return new Range(this.$start + a * this.$step, this.$start + b * this.$step, this.$step * s)
  }
  has$(v) {
    if (typeof v === 'boolean') v = +v
    if (v instanceof Float) v = v.v
    if (typeof v !== 'number') return false
    const d = v - this.$start
    return d % this.$step === 0 && d / this.$step >= 0 && d / this.$step < this.n
  }
  eq$(b) {
    if (!(b instanceof Range) || this.n !== b.n) return false
    return !this.n || (this.$start === b.$start && (this.n === 1 || this.$step === b.$step))
  }
  key$() {
    return '\0r' + this.n + ',' + (this.n && this.$start) + ',' + (this.n > 1 && this.$step)
  }
}
export function range(a, b, s) {
  if (b === undefined) {
    b = a
    a = 0
  }
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    typeof s !== 'number' ||
    !isInt(a) ||
    !isInt(b) ||
    !isInt(s)
  ) {
    if (typeof a === 'bigint' || typeof b === 'bigint' || typeof s === 'bigint')
      throw unsupported('a range with numbers above 2 ** 53 isn’t supported here')
    a = idx(a)
    b = idx(b)
    s = s === undefined ? 1 : idx(s)
  }
  if (!s) throw valueError('range() arg 3 must not be zero')
  return new Range(a, b, s)
}
defineType('range', range, Range)

// ---------- dict ----------
export class Dict {
  constructor() {
    this.m = new Map()
    this.o = null // the original keys, where they differ from the keys of the map
  }
  size$() {
    return this.m.size
  }
  put(k, v) {
    const h = key(k)
    if (h !== k && !this.m.has(h)) (this.o ??= new Map()).set(h, k)
    this.m.set(h, v)
  }
  get(k) {
    return this.m.get(key(k))
  }
  del(k) {
    const h = key(k)
    this.o?.delete(h)
    return this.m.delete(h)
  }
  at(h) {
    const k = this.o === null ? undefined : this.o.get(h)
    return k === undefined ? h : k
  }
  miss(k) {
    if (this.$__missing__) return this.$__missing__(k)
    throw err('KeyError', k)
  }
  [Symbol.iterator]() {
    return new DictIter(this, 0)
  }
  *entries() {
    for (const [h, v] of this.m) yield [this.at(h), v]
  }
  eq$(b) {
    if (!(b instanceof Dict) || b.m.size !== this.m.size) return false
    for (const [h, v] of this.m) {
      const w = b.m.get(h)
      if (w === undefined || !same(v, w)) return false
    }
    return true
  }
  op$(op, b) {
    if (op !== '|' || !(b instanceof Dict)) return undefined
    const d = this.copy$()
    for (const [k, v] of b.entries()) d.put(k, v)
    return d
  }
  iop$(op, b) {
    if (op !== '|') return undefined
    updateDict(this, b)
    return this
  }
  copy$() {
    const d = this.fresh$()
    d.m = new Map(this.m)
    d.o = this.o && new Map(this.o)
    return d
  }
  fresh$() {
    return new Dict()
  }
}
hidden(Dict.prototype, 'ov$', false)
hidden(Dict.prototype, 'unhashable$', true)
class DictIter extends Iter {
  constructor(d, what) {
    super(undefined, ['dict_keyiterator', 'dict_valueiterator', 'dict_itemiterator'][what])
    delete this.next
    this.d = d
    this.n = this.left = d.m.size
    this.what = what
    this.i = what === 0 ? d.m.keys() : what === 1 ? d.m.values() : d.m.entries()
  }
  next() {
    const d = this.d
    if (d.m.size !== this.n) {
      if (this.n < 0) return DONE
      this.n = -2
      throw err(
        'RuntimeError',
        d.cls === T.OrderedDict
          ? 'OrderedDict mutated during iteration'
          : 'dictionary changed size during iteration',
      )
    }
    const r = this.i.next()
    if (r.done) {
      this.n = -1
      this.d = { m: { size: -1 } }
      return r
    }
    if (--this.left < 0) {
      this.n = -2
      throw err('RuntimeError', 'dictionary keys changed during iteration')
    }
    if (this.what === 0) return d.o === null ? r : { done: false, value: d.at(r.value) }
    if (this.what === 1) return r
    return { done: false, value: new Tuple([d.o === null ? r.value[0] : d.at(r.value[0]), r.value[1]]) }
  }
}
export function dictOf(pairs) {
  const d = new Dict()
  for (const [k, v] of pairs) d.put(k, v)
  return d
}
export function updateDict(d, src, kw) {
  const set = (k, v) => d.put(k, v)
  if (src !== undefined && src !== null) {
    if (src instanceof Dict) for (const [k, v] of [...src.entries()]) set(k, v)
    else if (src?.$keys) for (const k of it(src.$keys())) set(k, getitem(src, k))
    else {
      let i = 0
      for (const x of it(src)) {
        let p
        try {
          p = listOf(x)
        } catch (e) {
          if (e instanceof Exc && /not iterable/.test(str(e))) throw typeError('object is not iterable')
          throw e
        }
        if (p.length !== 2)
          throw valueError(`dictionary update sequence element #${i} has length ${p.length}; 2 is required`)
        set(p[0], p[1])
        i++
      }
    }
  } else if (src === null) throw notIterable(null)
  if (kw) for (const [k, v] of kw) set(k, v)
}
class View {
  constructor(d) {
    this.d = d
  }
  size$() {
    return this.d.m.size
  }
  asSet() {
    return setOf(this)
  }
  op$(op, b) {
    if (this.what === 1 || !'&|-^'.includes(op)) return undefined
    return setOp(op, this.asSet(), b instanceof PySet ? b : setOf(it(b)))
  }
  rop$(op, a) {
    if (this.what === 1 || !'&|-^'.includes(op) || !(a instanceof PySet)) return undefined
    return setOp(op, a, this.asSet())
  }
  cmp$(op, b) {
    if (this.what !== 1 && (b instanceof View || b instanceof PySet))
      return this.asSet().cmp$(op, b instanceof View ? b.asSet() : b)
  }
  eq$(b) {
    if (this.what === 1) return this === b
    return (b instanceof View || b instanceof PySet) && this.asSet().eq$(b instanceof View ? b.asSet() : b)
  }
  [Symbol.iterator]() {
    return new DictIter(this.d, this.what)
  }
}
export class Keys extends View {
  has$(k) {
    return this.d.m.has(key(k))
  }
}
Keys.prototype.what = 0
export class Values extends View {}
Values.prototype.what = 1
export class Items extends View {
  has$(p) {
    if (!(p instanceof Tuple) || p.a.length !== 2) return false
    const v = this.d.get(p.a[0])
    return v !== undefined && same(v, p.a[1])
  }
}
Items.prototype.what = 2
plain('dict_keys', Keys)
plain('dict_values', Values)
plain('dict_items', Items)

// ---------- set ----------
export class PySet {
  constructor() {
    this.m = new Map()
    this.turn = null
    this.size = 8
    this.placed = 0
    this.gone = null
  }
  size$() {
    return this.m.size
  }
  // Takes the contents of another set.
  become(b) {
    this.m = b.m
    this.size = b.size
    this.placed = b.placed
    this.gone = b.gone
    this.turn = null
  }
  drop(h) {
    const { m } = this
    if (!m.has(h)) return false
    if (typeof h !== 'number' || !few(1)) return m.delete(h)
    if (m.size + dead(this) > 4 && m.size > this.placed && sizeOf(this) !== this.size) settle(this)
    this.gone ??= new Set()
    this.gone.add(h & (this.size - 1))
    return this.m.delete(h)
  }
  add(v) {
    const h = key(v, 'set element')
    if (!this.m.has(h)) {
      this.m.set(h, v)
      if (this.gone !== null && typeof h === 'number') this.gone.delete(h & (this.size - 1))
      this.turn = null
    }
  }
  del(v) {
    if (Array.isArray(v) || v instanceof Dict) key(v, 'set element')
    return this.drop(v instanceof PySet ? frozenKey(v) : key(v, 'set element'))
  }
  has$(v) {
    return this.m.has(v instanceof PySet ? frozenKey(v) : key(v, 'set element'))
  }
  [Symbol.iterator]() {
    const n = this.m.size
    const i = setOrder(this)[Symbol.iterator]()
    let over = false
    return {
      next: () => {
        if (over) return DONE
        if (this.m.size !== n) throw err('RuntimeError', 'Set changed size during iteration')
        const r = i.next()
        over = r.done
        return r
      },
    }
  }
  eq$(b) {
    if (!(b instanceof PySet) || b.m.size !== this.m.size) return false
    for (const h of this.m.keys()) if (!b.m.has(h)) return false
    return true
  }
  cmp$(op, b) {
    if (b instanceof View) b = b.asSet()
    if (!(b instanceof PySet)) return undefined
    if (op[0] === '>') return b.cmp$(flip[op], this)
    if (op === '<' ? this.m.size >= b.m.size : this.m.size > b.m.size) return false
    for (const h of this.m.keys()) if (!b.m.has(h)) return false
    return true
  }
  op$(op, b) {
    if (b instanceof View && b.what !== 1) b = b.asSet()
    if (!(b instanceof PySet) || !'&|-^'.includes(op)) return undefined
    return setOp(op, this, b)
  }
  iop$(op, b) {
    if (this instanceof FrozenSet) return undefined
    if (b instanceof View && b.what !== 1) b = b.asSet()
    if (!(b instanceof PySet)) return undefined
    if (op === '|') addAll(this, b)
    else if (op === '-') for (const h of [...b.m.keys()]) this.drop(h)
    else if (op === '^') toggle(this, b === this ? setOf(b) : b)
    else if (op === '&') this.become(setOp('&', this, b))
    else return undefined
    this.turn = null
    return this
  }
}
hidden(PySet.prototype, 'unhashable$', true)
export class FrozenSet extends PySet {
  key$() {
    return (this.k ??= frozenKey(this))
  }
}
hidden(FrozenSet.prototype, 'unhashable$', false)
for (const k of 'add remove discard pop clear update intersection_update difference_update symmetric_difference_update'.split(
  ' ',
))
  hidden(FrozenSet.prototype, '$' + k, undefined)
const frozenKey = (s) => '\0f' + [...s.m.keys()].map(part).sort().join('')
// `constant` is for a set written out with three or more constants, which CPython copies from a constant.
export function setOf(items, js = PySet, constant = false) {
  const s = new js()
  const m = s.m
  if (items instanceof PySet) {
    copyInto(s, items)
    return s
  }
  if (items instanceof Dict) {
    if (items.m.size > 4) s.size = fit(items.m.size * 2)
    items = it(items)
  }
  for (const v of items) {
    const h = key(v, 'set element')
    if (!m.has(h)) m.set(h, v)
  }
  if (constant) copyInto(s, s)
  return s
}
function copyInto(s, b) {
  const n = b.m.size
  if (n > 4 || (n > 1 && (b.size > 8 || dead(b)))) {
    const size = n > 4 ? fit(n * 2) : 8
    const order = few(n) ? setOrder(b) : null
    if (Array.isArray(order) && (order.size !== size || order.dead)) {
      s.m = new Map(order.map((v) => [key(v), v]))
      s.size = size
      s.placed = n
      return
    }
  }
  if (s !== b) s.m = new Map(b.m)
  s.size = b.size
  s.placed = b.placed
  s.gone = b.gone && new Set(b.gone)
}
// Adds all of another set.
export function addAll(s, b) {
  s.turn = null
  const n = s.m.size
  const more = b.m.size
  if (!n) return copyInto(s, b)
  let from = b.m
  if (few(n + more)) {
    const fill = n + more + dead(s)
    if (fill > 4 && fill * 5 >= (sizeOf(s) - 1) * 3) {
      settle(s)
      s.gone = null
      s.size = fit((n + more) * 2)
    }
    const order = more > 1 ? setOrder(b) : null
    if (Array.isArray(order)) from = order.map((v) => [key(v), v])
  }
  for (const [h, v] of from) if (!s.m.has(h)) s.m.set(h, v)
}
export function setOp(op, a, b) {
  const js = a instanceof FrozenSet ? FrozenSet : PySet
  if (op === '|') {
    const s = setOf(a, js)
    addAll(s, b)
    return s
  }
  if (op === '^') {
    const s = setOf(b, js)
    toggle(s, a)
    return s
  }
  if (op === '-' && a.m.size >> 2 > b.m.size) {
    const s = setOf(a, js)
    for (const h of b.m.keys()) s.drop(h)
    return s
  }
  const s = new js()
  const m = s.m
  const [x, y] = op === '&' && b.m.size <= a.m.size ? [b, a] : [a, b]
  const want = op === '&'
  for (const [h, v] of x.m) if (y.m.has(h) === want) m.set(h, v)
  if (m.size > 1 && few(x.m.size)) reorder(s, x)
  return s
}
// Takes out what is in b, and adds the rest of b.
export function toggle(s, b) {
  const order = few(b.m.size) ? setOrder(b) : b.m.values()
  for (const v of order) {
    const h = key(v)
    if (!s.drop(h)) s.add(v)
  }
}
// The elements of s, in the order in which they are found in x.
function reorder(s, x) {
  const all = setOrder(x)
  if (!Array.isArray(all)) return
  const m = new Map()
  for (const v of all) {
    const h = key(v)
    if (s.m.has(h)) m.set(h, v)
  }
  s.m = m
}

// CPython shows a set in the order of its hash table. Fill the same table to get the same order. This is for
// numbers, None and tuples of them. Other values come in the order they were added, because CPython
// shuffles text on every run.
//
// A set that was made from another set remembers how: its first `placed` elements went into a table with
// room for `size`, in that order. `gone` has the places that removed elements left behind.
const P1 = [0x9e3779b1, 0x85ebca87]
const P2 = [0xc2b2ae3d, 0x27d4eb4f]
let high = 0
let low = 0
// (high, low) times b, in 64 bits.
function times([bh, bl]) {
  const a0 = low & 65535
  const a1 = low >>> 16
  const b0 = bl & 65535
  const b1 = bl >>> 16
  const x = a0 * b0
  const y = a1 * b0 + (x >>> 16)
  const z = a0 * b1 + (y & 65535)
  const carry = a1 * b1 + Math.floor(y / 65536) + Math.floor(z / 65536)
  high = (carry + Math.imul(high, bl) + Math.imul(low, bh)) >>> 0
  low = (((z & 65535) << 16) | (x & 65535)) >>> 0
}
// Puts the hash of v into (high, low). False if it isn't the same on every run.
function hashOf(v) {
  if (typeof v === 'number' && isInt(v)) {
    if (v === -1) v = -2
    high = Math.floor(v / 4294967296) >>> 0
    low = v >>> 0
    return true
  }
  if (v instanceof Tuple && v.$__hash__ === undefined && v.cls === T.tuple) {
    let h = 0x27d4eb2f
    let l = 0x165667c5
    for (const x of v.a) {
      if (!hashOf(x)) return false
      times(P2)
      l += low
      h = (h + high + (l > 4294967295 ? 1 : 0)) >>> 0
      l >>>= 0
      high = ((h << 31) | (l >>> 1)) >>> 0
      low = ((l << 31) | (h >>> 1)) >>> 0
      times(P1)
      h = high
      l = low
    }
    l += (v.a.length ^ 0x165667c5 ^ 3527539) >>> 0
    high = (h + 0x27d4eb2f + (l > 4294967295 ? 1 : 0)) >>> 0
    low = l >>> 0
    if (high === 4294967295 && low === 4294967295) {
      high = 0
      low = 1546275796
    }
    return true
  }
  if (
    v !== null &&
    typeof v !== 'number' &&
    typeof v !== 'boolean' &&
    typeof v !== 'bigint' &&
    !(v instanceof Float)
  )
    return false
  const h = BigInt.asUintN(64, BigInt(hooks.hash(v)))
  high = Number(h >> 32n)
  low = Number(h & 4294967295n)
  return true
}
// The order is worked out again when a small set is copied or changed. A program that does this a lot would
// get slow, so it stops after a while, and the order may then differ from CPython.
let budget = 0
const few = (n) => n < 100 && budget > 0 && (budget -= n) > 0
const fit = (n) => {
  let size = 8
  while (size <= n) size *= 2
  return size
}
const grown = (used) => fit(used > 50000 ? used * 2 : used * 4)
const dead = (s) => (s.gone ? s.gone.size : 0)
// The size of the table that CPython would have now.
function sizeOf(s) {
  let { size } = s
  let left = dead(s)
  for (;;) {
    const full = Math.max(Math.ceil(((size - 1) * 3) / 5) - left, s.placed + 1)
    if (s.m.size < full) return size
    size = grown(full)
    left = 0
  }
}
// Fixes the size of the table. Called before elements leave, because a table never gets smaller.
function settle(s) {
  const order = few(s.m.size) ? setOrder(s) : null
  const size = sizeOf(s)
  if (size !== s.size) s.gone = null
  s.size = size
  s.placed = s.m.size
  if (Array.isArray(order)) s.m = new Map(order.map((v) => [key(v), v]))
}
export function setOrder(s) {
  const n = s.m.size
  if (n < 2) return s.m.values()
  const all = new Array(n)
  const highs = new Uint32Array(n)
  const lows = new Uint32Array(n)
  let at = 0
  for (const v of s.m.values()) {
    if (!hashOf(v)) return s.m.values()
    all[at] = v
    highs[at] = high
    lows[at++] = low
  }
  const size = s.size
  let left = dead(s)
  let mask = size - 1
  let table = new Int32Array(size).fill(-1)
  const place = (k) => {
    let h = highs[k]
    let l = lows[k]
    let i = l & mask
    for (;;) {
      const end = i + 9 <= mask ? i + 9 : i
      for (let j = i; j <= end; j++)
        if (table[j] < 0) {
          table[j] = k
          return
        }
      l = ((l >>> 5) | (h << 27)) >>> 0
      h >>>= 5
      i = (Math.imul(i, 5) + 1 + l) & mask
    }
  }
  for (let k = 0; k < n; k++) {
    place(k)
    const used = k + 1
    if (used > s.placed && (used + left) * 5 >= mask * 3) {
      left = 0
      const old = table
      const next = grown(used)
      table = new Int32Array(next).fill(-1)
      mask = next - 1
      for (let i = 0; i < old.length; i++) if (old[i] >= 0) place(old[i])
    }
  }
  const out = new Array(n)
  let k = 0
  for (let i = 0; i <= mask; i++) if (table[i] >= 0) out[k++] = all[table[i]]
  out.size = mask + 1
  out.dead = left
  return out
}
export function popSet(s) {
  if (!s.m.size) throw err('KeyError', 'pop from an empty set')
  if (s.m.size <= 1000 && !s.turn) s.turn = [...setOrder(s)].reverse()
  let v
  if (s.turn) {
    do v = s.turn.pop()
    while (s.turn.length && !s.m.has(key(v)))
  }
  if (v === undefined || !s.m.has(key(v))) v = s.m.values().next().value
  s.drop(key(v))
  return v
}

// ---------- Text ----------
export function floatRepr(x) {
  if (x !== x) return 'nan'
  if (x === Infinity) return 'inf'
  if (x === -Infinity) return '-inf'
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0'
  const [digits, e] = x.toExponential().split('e')
  const n = +e
  if (n < -4 || n >= 16) return digits + 'e' + (n < 0 ? '-' : '+') + String(Math.abs(n)).padStart(2, '0')
  const s = String(x)
  return s.includes('.') ? s : s + '.0'
}
export function quote(s) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'"
  let out = q
  for (const c of s) {
    const n = c.codePointAt(0)
    if (c === q || c === '\\') out += '\\' + c
    else if (n >= 32 && n < 127) out += c
    else if (c === '\n') out += '\\n'
    else if (c === '\t') out += '\\t'
    else if (c === '\r') out += '\\r'
    else if (n < 32 || (n >= 127 && n <= 160) || n === 173) out += '\\x' + n.toString(16).padStart(2, '0')
    else if (/[\p{C}\p{Z}]/u.test(c))
      out += n > 0xffff ? '\\U' + n.toString(16).padStart(8, '0') : '\\u' + n.toString(16).padStart(4, '0')
    else out += c
  }
  return out + q
}
const busy = new Set()
export function nested(x, make, again) {
  if (busy.has(x)) return again
  busy.add(x)
  try {
    return make()
  } finally {
    busy.delete(x)
  }
}
export const address = (x) => '0x' + (4300000000 + idOf(x) * 48).toString(16)
const checkText = (x, s, what) => {
  if (typeof s !== 'string') throw typeError(`${nameOf(x)}.${what}() must return a str, not ${nameOf(s)}`)
  return s
}
export function repr(x) {
  switch (typeof x) {
    case 'number':
      return isInt(x) ? String(x) : floatRepr(x)
    case 'string':
      return quote(x)
    case 'boolean':
      return x ? 'True' : 'False'
    case 'bigint':
      return bigText(x)
    case 'undefined':
      return 'None'
    case 'function':
      return functionRepr(x)
  }
  if (x === null) return 'None'
  if (x.$__repr__) return checkText(x, x.$__repr__(), '__repr__')
  if (Array.isArray(x)) return nested(x, () => '[' + x.map(repr).join(', ') + ']', '[...]')
  if (x.repr$) return x.repr$()
  if (x instanceof Tuple) return tupleRepr(x)
  if (x instanceof Float) return floatRepr(x.v)
  if (x instanceof Dict) return dictRepr(x)
  if (x instanceof PySet) {
    const frozen = x instanceof FrozenSet || x.cls.user
    const name = x.cls.cname
    if (!x.m.size) return name + '()'
    const s = nested(x, () => '{' + Array.from(setOrder(x), repr).join(', ') + '}', '...')
    return frozen ? `${name}(${s})` : s
  }
  if (x instanceof Exc) return x.cls.cname + '(' + x.$args.a.map(repr).join(', ') + ')'
  if (x instanceof Range) return `range(${x.$start}, ${x.$stop}${x.$step === 1 ? '' : ', ' + x.$step})`
  if (x instanceof Keys || x instanceof Values || x instanceof Items)
    return (x.d.cls === T.OrderedDict ? 'o' : '') + nameOf(x) + '([' + Array.from(x, repr).join(', ') + '])'
  if (x instanceof Slice) return `slice(${repr(x.$start)}, ${repr(x.$stop)}, ${repr(x.$step)})`
  if (x instanceof Module) return `<module '${x.mod$}' (built-in)>`
  if (x instanceof Gen) return `<generator object ${x.name} at ${address(x)}>`
  if (x === NotImplemented) return 'NotImplemented'
  if (x === Ellipsis) return 'Ellipsis'
  const C = typeOf(x)
  return `<${C.user ? '__main__.' : C.from$ ? C.from$ + '.' : ''}${C.qual} object at ${address(x)}>`
}
export const tupleRepr = (x) =>
  nested(x, () => '(' + x.a.map(repr).join(', ') + (x.a.length === 1 ? ',)' : ')'), '(...)')
export const dictRepr = (x) =>
  nested(
    x,
    () => '{' + Array.from(x.entries(), ([k, v]) => repr(k) + ': ' + repr(v)).join(', ') + '}',
    '{...}',
  )
function functionRepr(x) {
  if (x.repr$) return x.repr$()
  if (x.mro)
    return x.enum$
      ? `<enum '${x.cname}'>`
      : `<class '${x.user ? '__main__.' : x.from$ ? x.from$ + '.' : ''}${x.qual}'>`
  if (x.prop) return `<property object at ${address(x)}>`
  if (x.bound !== undefined) {
    if (x.fn.bi) return `<built-in method ${x.cname} of ${nameOf(x.bound)} object at ${address(x.bound)}>`
    return `<bound method ${x.meta?.qual ?? x.cname} of ${repr(x.bound)}>`
  }
  if (x.bi)
    return x.asMethod
      ? `<method '${x.cname}' of '${x.asMethod.own}' objects>`
      : `<built-in function ${x.cname}>`
  if (x.static$) return `<staticmethod(${repr(x.static$)})>`
  return `<function ${x.$__qualname__ ?? x.meta?.qual ?? x.cname ?? '<lambda>'} at ${address(x)}>`
}
export function bigText(x) {
  const s = String(x)
  if (s.length > 4301)
    throw valueError(
      'Exceeds the limit (4300 digits) for integer string conversion; use sys.set_int_max_str_digits() to increase the limit',
    )
  return s
}
export function str(x) {
  if (typeof x === 'string') return x
  if (typeof x === 'number') return isInt(x) ? String(x) : floatRepr(x)
  if (x !== null && typeof x === 'object') {
    if (x.$__str__) return checkText(x, x.$__str__(), '__str__')
    if (x instanceof Exc && !x.$__repr__) return excText(x)
    if (x instanceof Exc) return excText(x)
    if (x.str$) return x.str$()
  }
  return repr(x)
}
function excText(x) {
  const a = x.$args?.a || []
  if (!a.length) return ''
  if (a.length > 1) return repr(x.$args)
  return x.cls.mro.includes(T.KeyError) ? repr(a[0]) : str(a[0])
}

// Double-underscore methods called by name, like x.__len__() or super().__getitem__(k).
const objectDunder = {
  __init_subclass__: Object.assign(
    function (kw) {
      if (kw instanceof KW && kw.m.size) throw noKeywords(this)
      return null
    },
    { kw: true },
  ),
  __repr__() {
    return `<__main__.${this.cls?.qual ?? nameOf(this)} object at ${address(this)}>`
  },
  __str__() {
    return repr(this)
  },
  __eq__(b) {
    return this === b ? true : NotImplemented
  },
  __ne__(b) {
    return this !== b
  },
  __hash__() {
    return idOf(this)
  },
  __setattr__(k, v) {
    rawSet(this, k, v)
    return null
  },
  __delattr__(k) {
    rawDel(this, k)
    return null
  },
  __getattribute__(k) {
    return attr(this, k)
  },
  __format__(spec) {
    return hooks.format(this, spec)
  },
  __sizeof__() {
    return 16
  },
}
// In code that isn’t strict, like the bundle of the app, `this` is an object around a number or text.
const bare = (v) => v.valueOf()
const op1 = (f) =>
  function (b) {
    return f(bare(this), b)
  }
const valueDunder = {
  __repr__() {
    if (bare(this) instanceof Dict) return dictRepr(bare(this))
    if (bare(this) instanceof Tuple) return tupleRepr(bare(this))
    if (bare(this) instanceof Exc)
      return bare(this).cls.cname + '(' + bare(this).$args.a.map(repr).join(', ') + ')'
    return Array.isArray(bare(this)) ? '[' + bare(this).map(repr).join(', ') + ']' : repr(bare(this))
  },
  __str__() {
    return bare(this) instanceof Exc ? excText(bare(this)) : valueDunder.__repr__.call(bare(this))
  },
  __hash__() {
    const v = bare(this)
    return hooks.hash(v instanceof Tuple ? new Tuple(v.a) : v)
  },
  __eq__: op1((a, b) => {
    const like = (x) =>
      isNum(x)
        ? 'n'
        : Array.isArray(x)
          ? 'l'
          : x instanceof Tuple
            ? 't'
            : x instanceof Dict
              ? 'd'
              : x instanceof PySet
                ? 's'
                : typeof x === 'string'
                  ? 'u'
                  : typeOf(x)
    if (like(a) !== like(b)) return NotImplemented
    return a.$__eq__ ? (a.eq$?.(b) ?? sameItems(a.a || a, b.a || b)) : eq(a, b)
  }),
}
const sized = {
  __len__() {
    const v = bare(this)
    return v instanceof Dict ? v.m.size : v instanceof Tuple ? v.a.length : len(v)
  },
  __iter__() {
    const v = bare(this)
    return v instanceof Dict ? v[Symbol.iterator]() : iter(v instanceof Tuple ? new Tuple(v.a) : v)
  },
  __contains__(v) {
    const x = bare(this)
    return x instanceof Dict ? x.m.has(key(v)) : contains(x instanceof Tuple ? new Tuple(x.a) : x, v)
  },
}
const items = {
  __getitem__(i) {
    if (!(bare(this) instanceof Dict))
      return bare(this) instanceof Tuple ? getitem(new Tuple(bare(this).a), i) : getitem(bare(this), i)
    const v = bare(this).m.get(key(i))
    return v === undefined ? bare(this).miss(i) : v
  },
}
const setters = {
  __setitem__(i, v) {
    if (this instanceof Dict) this.put(i, v)
    else setitem(this, i, v)
    return null
  },
  __delitem__(i) {
    if (this instanceof Dict) {
      if (!this.del(i)) throw err('KeyError', i)
    } else delitem(this, i)
    return null
  },
}
const compares = {}
const isUnsupported = (e) =>
  e instanceof Exc && e.cls === T.TypeError && /^(unsupported operand|'.*' not supported)/.test(str(e))
// What x.__add__(y) gives: NotImplemented where the operator would go on to ask y.
const asked = (f) => (a, b) => {
  if (isNum(a) && !isFloat(a) && isFloat(b)) return NotImplemented
  try {
    return f(a, b)
  } catch (e) {
    if (isUnsupported(e)) return NotImplemented
    throw e
  }
}
const maths = {
  __bool__() {
    return truthy(bare(this))
  },
  __neg__() {
    return neg(bare(this))
  },
  __abs__() {
    return less(bare(this), 0) ? neg(bare(this)) : bare(this)
  },
  __int__() {
    return T.int(bare(this))
  },
  __float__() {
    return T.float(bare(this))
  },
  __ne__: op1(ne),
}
for (const [op, n] of Object.entries(names))
  if (plainOps[op]) {
    maths['__' + n + '__'] = op1(asked(plainOps[op]))
    maths['__r' + n + '__'] = op1(asked((a, b) => plainOps[op](b, a)))
  }
maths.__divmod__ = op1(asked((a, b) => new Tuple([floordiv(a, b), mod(a, b)])))
maths.__round__ = function (n) {
  return hooks.round(bare(this), n ?? null)
}
maths.__trunc__ = maths.__int__
const nextDunder = {
  __next__() {
    return next(this)
  },
  __iter__() {
    return this
  },
}
Object.assign(compares, {
  __lt__: op1(asked(lt)),
  __le__: op1(asked(le)),
  __gt__: op1(asked(gt)),
  __ge__: op1(asked(ge)),
})
export const hooks = { hash: null, format: null, round: null }
for (const t of [objectDunder, valueDunder, sized, items, setters, compares, maths, nextDunder])
  for (const k in t) Object.assign(t[k], { self: true, bi: true, cname: k, own: 'object' })
function dunder(x, name, type) {
  if (!name.startsWith('__')) return undefined
  const user = x instanceof Obj
  const js = type?.js
  if (!user && js !== Obj) {
    const like = js ? js.prototype : Object(x)
    const isNumber = isNum(x) || type === T.int || type === T.float || type === T.bool
    if (isNumber && maths[name]) return maths[name]
    if (isNumber && compares[name]) return compares[name]
    if (like instanceof Iter || like instanceof Gen) {
      if (nextDunder[name]) return nextDunder[name]
    } else if (!isNumber) {
      if (
        sized[name] &&
        (like instanceof Array ||
          like instanceof String ||
          like.size$ ||
          like instanceof Tuple ||
          like instanceof View)
      )
        return sized[name]
      const seq = like instanceof Array || like instanceof String || like instanceof Tuple
      if (items[name] && (seq || like instanceof Dict || like instanceof Range || like.item$))
        return items[name]
      if (setters[name] && (like instanceof Array || like instanceof Dict || like.setItem$))
        return setters[name]
      if (compares[name] && (seq || like.cmp$)) return compares[name]
      if ((name === '__add__' || name === '__mul__') && seq) return maths[name]
      if (name === '__ne__') return maths[name]
      if (/^__(or|and|sub|xor)__$/.test(name) && like.op$) return maths[name]
    }
    if (valueDunder[name]) {
      if (name === '__hash__' && (Array.isArray(x) || x?.unhashable$)) return undefined
      return valueDunder[name]
    }
  }
  if (x instanceof Exc && (name === '__str__' || name === '__repr__')) return valueDunder[name]
  return objectDunder[name]
}
