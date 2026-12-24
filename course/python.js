'use strict'
// The line above has to stay: in the built app the modules become one plain script, and without it
// `this` in a method of a string would be a String object.
// Runs Python in the browser, offline. python-parse.js reads the code, python-compile.js turns it into
// JavaScript, and python-core.js, python-text.js, python-lib.js and python-modules.js are what that runs on.
import { parse, parseExpression, PySyntaxError } from './python-parse.js'
import * as core from './python-core.js'
import { fstring } from './python-text.js'
import { B, clearLine, flush, isInstance, limits, max2, min2 } from './python-lib.js'
import { Deque, allFunctions, exportsOf, finishNamed, load, pull } from './python-modules.js'
import { Compiler } from './python-compile.js'

const {
  T,
  Dict,
  Exc,
  Float,
  FrozenSet,
  Gen,
  Iter,
  Obj,
  PySet,
  Super,
  Tuple,
  attr,
  callable,
  err,
  flt,
  state,
  typeError,
  nameOf,
} = core
export { PySyntaxError }

// ---------- What the compiled code calls ----------
// What a loop goes through. The items of a tuple are in a plain array.
const over = (x) =>
  Array.isArray(x) || typeof x === 'string' ? x : x instanceof Tuple && !x.$__iter__ ? x.a : core.it(x)
// Chrome stops the whole page when `[...x]` never ends. A loop gets a MemoryError instead.
function gather(x) {
  if (Array.isArray(x)) return x
  const list = []
  for (const v of x) list.push(v)
  return list
}
const spread = (x) => gather(core.spread(x))
const unpackStar = (x, ...counts) =>
  core.unpackStar(x instanceof Gen || x instanceof Iter ? gather(x) : x, ...counts)
// `yield from`: an error thrown into the outer generator goes to the inner one first.
function yieldFrom(x) {
  const from = core.it(x)
  if (Array.isArray(from) || typeof from === 'string') return from
  const i = from[Symbol.iterator]()
  return {
    [Symbol.iterator]: () => ({
      next: (v) => i.next(v),
      return: (value) => (i instanceof Gen ? i.g.return(value) : { done: true, value }),
      throw(e) {
        if (!(i instanceof Gen)) throw e
        try {
          return i.g.throw(e)
        } catch (x) {
          throw x === e ? x : i.fix(x)
        }
      },
    }),
  }
}
// Browsers have more ways to say that memory is full than python-core.js knows.
function caught(e) {
  if (e instanceof RangeError && /maximum (bigint )?size/i.test(e.message)) {
    const { stack } = e
    e = Object.assign(new RangeError('out of memory'), { stack })
  }
  return core.caught(e)
}
const isIn = (v, x) => core.contains(x, v)
const tr = (v) => v === true || (v !== false && core.truthy(v))
// The ends of a range that a loop counts through. No loop gets as far as 2 ** 53, so a larger end can be rounded.
function bound(x, end) {
  if (typeof x !== 'bigint') return core.idx(x)
  if (end) return Number(x)
  throw core.unsupported('a range that starts beyond 2 ** 53 isn’t supported here')
}
function makeDict(list, d = new Dict()) {
  for (let i = 0; i < list.length; i += 2) d.put(list[i], list[i + 1])
  return d
}
const addDict = (d, list) => makeDict(list, d)
function spreadDict(d, more) {
  if (!(more instanceof Dict)) throw typeError(`'${nameOf(more)}' object is not a mapping`)
  core.updateDict(d, more)
  return d
}
const superKw = (f, self, args, kw) => (kw.size ? core.applyKw(f, self, args, kw) : f.apply(self, args))
// The pairs of a dict without a tuple for each.
function pairs(d) {
  if (!(d instanceof Dict) || d.$items !== Dict.prototype.$items)
    return core.it(core.m(d, 'items', 0).$items())
  if (d.o !== null) return d.$items()
  const { m } = d
  const n = m.size
  const i = m.entries()
  return {
    [Symbol.iterator]() {
      return this
    },
    next() {
      if (m.size !== n || d.m !== m) throw err('RuntimeError', 'dictionary changed size during iteration')
      return i.next()
    },
  }
}
function enter(c) {
  for (const name of ['__exit__', '__enter__'])
    if (attr(c, name, null) === null)
      throw typeError(
        `'${nameOf(c)}' object does not support the context manager protocol (missed ${name} method)`,
      )
  return c.$__enter__()
}
const leave = (c, e) => core.truthy(e ? c.$__exit__(e.cls, e, null) : c.$__exit__(null, null, null))
function wrongCount(f, name, n, args) {
  if (f.min !== undefined) core.arity(f, n)
  else core.arity({ cname: name, min: 0, max: limits[name] }, n)
  return f(...args)
}
const again = () => state.current || err('RuntimeError', 'No active exception to reraise')
const back = (v, line) => {
  state.line = line
  return v
}
const defaults = (list, only) => {
  list.only = only
  return list
}
const done = (C) => {
  if (C.factory$ !== 'named') return core.done(C)
  return finishNamed(C)
}
const nameFor = (f) =>
  `${f?.meta || f?.user ? '__main__.' : ''}${f?.meta?.qual ?? f?.qual ?? f?.cname ?? 'function'}`
const plainOf = (v) => (typeof v === 'function' && v.self && !v.mro ? core.unbound(v) : v)
// ---------- match ----------
// The items of a value that a [pattern] can match, or null. Text isn’t a sequence here.
const itemsOf = (v) =>
  Array.isArray(v)
    ? v
    : v instanceof Tuple
      ? v.a
      : v instanceof Deque || v instanceof core.Range || v?.seq$
        ? [...v]
        : null
function withoutKeys(d, keys) {
  const out = new Dict()
  for (const [k, v] of d.entries()) if (!keys.some((x) => core.same(x, k))) out.put(k, v)
  return out
}
const selfMatch = ['bool', 'dict', 'float', 'frozenset', 'int', 'list', 'set', 'str', 'tuple']
const nothing = {}
// What Point(x, y=0) looks at: the attributes for its patterns, or null.
function partsOf(v, C, count, names) {
  if (typeof C !== 'function' || !C.mro) throw typeError('called match pattern must be a class')
  if (!isInstance(v, C)) return null
  const out = []
  if (count) {
    const known = attr(C, '__match_args__', null)
    if (known === null && C.mro.some((b) => selfMatch.includes(b.cname) && T[b.cname] === b)) {
      if (count > 1) throw typeError(`${C.cname}() accepts 1 positional sub-pattern (${count} given)`)
      out.push(v)
    } else {
      if (known !== null && !(known instanceof Tuple))
        throw typeError(`${C.cname}.__match_args__ must be a tuple (got ${nameOf(known)})`)
      const all = known?.a ?? []
      if (count > all.length)
        throw typeError(
          `${C.cname}() accepts ${all.length} positional sub-pattern${all.length === 1 ? '' : 's'} (${count} given)`,
        )
      const twice = names.find((k) => all.slice(0, count).includes(k))
      if (twice) throw typeError(`${C.cname}() got multiple sub-patterns for attribute '${twice}'`)
      names = [...all.slice(0, count), ...names]
    }
  }
  for (const k of names) {
    const x = attr(v, k, nothing)
    if (x === nothing) return null
    out.push(x)
  }
  return out
}

// ---------- Types ----------
const typeParam = (name) => (typeParams[name] ??= attr(load('typing'), 'TypeVar')(name))
const typeParams = {}
class Alias {
  constructor(name) {
    this.name = name
    this.typing$ = true
  }
  repr$() {
    return this.name
  }
  item$() {
    return this
  }
}
Object.defineProperty(Alias.prototype, 'cls', {
  value: Object.assign(() => {}, { cname: 'TypeAliasType', qual: 'TypeAliasType', mro: [T.object] }),
})
const typeAlias = (name) => new Alias(name)
const generic = (C) => ((C.generic$ = true), C)
const setHints = (x, make) => ((x.hints$ = make), x)
const hintsOf = (x) => (x?.hints$ ? (x.hintsMade$ ??= x.hints$()) : attr(x, '__annotations__'))

// a @ b, which only classes of your own have here.
function matmul(a, b, inPlace) {
  for (const [x, name, y] of [
    [a, inPlace && '$__imatmul__', b],
    [a, '$__matmul__', b],
    [b, '$__rmatmul__', a],
  ])
    if (name && x?.[name]) {
      const r = x[name](y)
      if (r !== core.NotImplemented) return r
    }
  throw typeError(
    `unsupported operand type(s) for @${inPlace ? '=' : ''}: '${nameOf(a)}' and '${nameOf(b)}'`,
  )
}
const imatmul = (a, b) => matmul(a, b, true)
const helpers = {
  ...core,
  spread,
  unpackStar,
  yieldFrom,
  caught,
  Tuple,
  Dict,
  PySet,
  Gen,
  Super,
  over,
  bound,
  isIn,
  tr,
  makeDict,
  addDict,
  spreadDict,
  superKw,
  pairs,
  enter,
  leave,
  wrongCount,
  again,
  back,
  defaults,
  done,
  plainOf,
  nameFor,
  fstring,
  max2,
  min2,
  load,
  pull,
  itemsOf,
  withoutKeys,
  partsOf,
  typeParam,
  typeAlias,
  generic,
  setHints,
  hintsOf,
  matmul,
  imatmul,
}
const used =
  'add sub mul div floordiv mod pow and or xor shl shr mulmod iadd isub imul idiv ifloordiv imod ipow iand ior ixor ishl ishr ' +
  'neg unary lt gt le ge eq ne is isIn tr it over iter idx len str getitem getslice setitem setslice delitem delattr attr setattr m callable callKw callMethodKw applyKw ' +
  'keywords nameFor spread superCall Super fn bind badArgs defaults unboundName plainOf cls done Tuple Dict PySet Gen setOf makeDict addDict bound spreadDict superKw pairs unpack unpackStar yieldFrom flt fstring ' +
  'raise caught matches err again enter leave wrongCount back max2 min2 load pull Slice updateDict itemsOf withoutKeys partsOf typeParam typeAlias generic setHints hintsOf matmul imatmul'

// Which built-in methods accept a number of arguments: true, false, or undefined for other names.
const arities = new Map()
for (const p of [
  Array,
  String,
  Tuple,
  Dict,
  PySet,
  FrozenSet,
  Deque,
  T.Counter.js,
  T.OrderedDict.js,
  Number,
  Float,
  Gen,
  core.Range,
])
  for (const k of Object.getOwnPropertyNames(p.prototype)) {
    if (k[0] !== '$') continue
    const f = Object.getOwnPropertyDescriptor(p.prototype, k).value
    if (!f?.bi || f.min === undefined) continue
    const name = k.slice(1)
    if (!arities.has(name)) arities.set(name, [])
    arities.get(name).push(f)
  }
for (const f of Object.values(allFunctions))
  if (f.min !== undefined) {
    if (!arities.has(f.cname)) arities.set(f.cname, [])
    arities.get(f.cname).push(f)
  }
const accepts = (name, n) => {
  if (name === 'pop' && n < 2) return true // these check for themselves
  return arities.get(name)?.every((f) => n >= f.min && n <= f.max)
}

// Chrome, Node and Firefox tell the line of generated code in a stack. Safari doesn’t, so there the
// generated code keeps the line itself.
function readsLines() {
  try {
    // Safari drops a function from the stack at `return f()`, so endless recursion there would never end.
    ;(0, eval)(
      '(()=>{"use strict";const f=()=>{null.x};\nconst g=()=>f();\ng()})()\n//# sourceURL=waypoint.py',
    )
  } catch (e) {
    const { stack } = e
    return core.lineOf({ stack, map: [0, 1] }) === 1 && core.lineOf({ stack, map: [0, 0, 2] }) === 2
  }
  return false
}
state.track = !readsLines()
export const trackLines = (on) => (state.track = on)

class TreeNodeBase {}
void TreeNodeBase
// TreeNode and ListNode are ready for the learner’s code, the way coding sites have them.
const nodes = `
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
    def __repr__(self):
        return f"TreeNode({self.val!r})"
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
    def __repr__(self):
        return f"ListNode({self.val!r})"
`
let ready = null
function nodeClasses() {
  if (!ready) {
    const { hook } = compile(nodes)
    ready = { TreeNode: hook('$TreeNode'), ListNode: hook('$ListNode') }
  }
  return ready
}
function translate(source) {
  const compiler = new Compiler({
    builtins: ready ? { ...B, ...ready } : B,
    limits,
    exportsOf,
    arities: accepts,
  })
  compiler.helpers = used.split(' ').join(',')
  compiler.hinted = source.includes('__annotations__')
  const { code, map } = compiler.program(parse(source))
  compiler.declared = new Set(compiler.module.names)
  return { compiler, code, map }
}
// The JavaScript for a program. Throws a PySyntaxError when the program isn’t right.
export const check = (source) => translate(source).code
function compile(source) {
  const { compiler, code, map } = translate(source)
  core.setMap(map)
  let hook
  const f = (0, eval)(code + '\n//# sourceURL=waypoint.py')
  const run = () => f({ ...helpers, hook: (h) => (hook = h) }, ready ? { ...B, ...ready } : B, state)
  try {
    run()
  } catch (e) {
    throw caught(e)
  }
  return { compiler, hook, map }
}

// ---------- The session ----------
export function start(source, { print = () => {} } = {}) {
  if ('stackTraceLimit' in Error) Error.stackTraceLimit = 40
  clearLine()
  state.current = null
  state.out = print
  nodeClasses()
  // Whatever runs, finish the last line of output and report Python errors.
  const guard = (f) => {
    state.out = print
    try {
      return f()
    } catch (e) {
      throw e instanceof PySyntaxError ? e : caught(e)
    } finally {
      flush()
    }
  }
  const { compiler, hook, map } = guard(() => compile(source))
  const at = (f) =>
    guard(() => {
      core.setMap(map)
      return f()
    })
  const has = (name) => compiler.declared.has(name) && hook('$' + name) !== undefined
  const get = (name) => {
    if (has(name)) return hook('$' + name)
    return ready[name] ?? B[name] ?? core.unboundName(name, 'G')
  }
  const into = (v, kind) => fromJs(v, kind, get)
  return {
    eval: (expr) => at(() => hook(compiler.expression(parseExpression(expr)))),
    truthy: (v) => at(() => core.truthy(v)),
    repr: (v) => at(() => core.repr(v)),
    has,
    get: (name) => at(() => get(name)),
    call: (name, args, kinds = [], out) =>
      at(() => toJs(callable(get(name))(...args.map((a, i) => into(a, kinds[i]))), out)),
    make: (name, args = []) => at(() => callable(get(name))(...args.map((a) => into(a)))),
    method: (obj, name, args = []) =>
      at(() => toJs(callable(attr(obj, name))(...args.map((a) => into(a))))),
  }
}

// ---------- Plain data in and out ----------
const LIMIT = 1000000
export function fromJs(v, kind, get = (name) => nodeClasses()[name]) {
  if (kind === 'tree') {
    if (!v?.length) return null
    const Node = callable(get('TreeNode'))
    const root = Node(into(v[0]))
    const queue = [root]
    let i = 1
    for (const n of queue) {
      if (i >= v.length) break
      for (const side of ['left', 'right'])
        if (i < v.length) {
          const x = v[i++]
          if (x === null || x === undefined) continue
          const child = Node(into(x))
          core.setattr(n, side, child)
          queue.push(child)
        }
    }
    return root
  }
  if (kind === 'list') {
    const Node = callable(get('ListNode'))
    let head = null
    for (let i = (v?.length ?? 0) - 1; i >= 0; i--) {
      const n = Node(into(v[i]))
      core.setattr(n, 'next', head)
      head = n
    }
    return head
  }
  if (Array.isArray(v) && typeof kind === 'string' && kind.endsWith('[]'))
    return v.map((x) => fromJs(x, kind.slice(0, -2), get))
  if (kind === 'float' && typeof v === 'number') return flt(v)
  return into(v)
}
function into(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? (Number.isSafeInteger(v) ? v + 0 : BigInt(v)) : v
  if (typeof v === 'string') return core.text(v)
  if (v === null || v === undefined) return null
  if (Array.isArray(v)) return v.map(into)
  if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype)
    return core.dictOf(Object.entries(v).map(([k, x]) => [core.text(k), into(x)]))
  return v
}
const field = (n, name) => attr(n, name, null)
export function toJs(v, kind, depth = 0) {
  if (kind === 'tree' || (!kind && v instanceof Obj && v.$left !== undefined && v.$right !== undefined)) {
    if (v !== null && !(v instanceof Obj)) return toJs(v)
    const out = []
    const queue = [v]
    for (const n of queue) {
      if (out.length > LIMIT) break
      if (n === null || n === undefined) out.push(null)
      else {
        out.push(toJs(field(n, 'val')))
        queue.push(field(n, 'left'), field(n, 'right'))
      }
    }
    while (out.length && out.at(-1) === null) out.pop()
    return out
  }
  if (kind === 'list' || (!kind && v instanceof Obj && v.$next !== undefined && v.$val !== undefined)) {
    if (v !== null && !(v instanceof Obj)) return toJs(v)
    const out = []
    for (let n = v; n !== null && out.length < LIMIT; n = field(n, 'next')) out.push(toJs(field(n, 'val')))
    return out
  }
  const inner = typeof kind === 'string' && kind.endsWith('[]') ? kind.slice(0, -2) : undefined
  const each = (x) => toJs(x, /tree|list/.test(inner || '') ? inner : undefined, depth + 1)
  if (depth > 500) throw err('RecursionError', 'the result is nested too deeply, or contains itself')
  if (v === null || v === undefined) return null
  if (typeof v === 'bigint') return Number(v)
  if (typeof v !== 'object') return typeof v === 'function' ? core.repr(v) : v
  if (v instanceof Float) return v.v
  if (Array.isArray(v)) return v.map(each)
  if (v instanceof Tuple) return v.a.map(each)
  if (v instanceof Dict) {
    const all = [...v.entries()].map(([k, x]) => [toJs(k), toJs(x, undefined, depth + 1)])
    return all.every(([k]) => typeof k === 'string') ? Object.fromEntries(all) : all
  }
  if (v instanceof Exc || v instanceof Obj) return core.repr(v)
  if (v instanceof Iter || v instanceof Gen || v[Symbol.iterator]) {
    const out = []
    for (const x of v) {
      if (out.length >= LIMIT) break
      out.push(each(x))
    }
    return out
  }
  return core.repr(v)
}
// One line for the learner, like “IndexError: list index out of range (line 4)”.
export function describe(e) {
  try {
    if (!(e instanceof PySyntaxError)) e = caught(e)
  } catch {
    return String(e?.message || e)
  }
  const name = e instanceof PySyntaxError ? e.type : e.cls.cname
  let message
  try {
    message = e instanceof PySyntaxError ? e.message : core.str(e)
  } catch {
    message = ''
  }
  const { line } = e
  return name + (message ? ': ' + message : '') + (line ? ` (line ${line})` : '')
}
