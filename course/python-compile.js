// Turns the syntax tree from python-parse.js into JavaScript for the functions in python-core.js.
//
// A Python variable x is $x in the module and _x in a function. Python functions become JavaScript
// functions, loops become loops, and operators become calls like add(a, b) that are quick for numbers.
import { PySyntaxError } from './python-parse.js'
import { flt, state, text } from './python-core.js'

const binary = {
  '+': 'add',
  '-': 'sub',
  '*': 'mul',
  '/': 'div',
  '//': 'floordiv',
  '%': 'mod',
  '**': 'pow',
  '&': 'and',
  '|': 'or',
  '^': 'xor',
  '<<': 'shl',
  '>>': 'shr',
  '@': 'matmul',
}
const compares = { '<': 'lt', '>': 'gt', '<=': 'le', '>=': 'ge', '==': 'eq', '!=': 'ne' }
const q = JSON.stringify
const unique = (a) => [...new Set(a)]

class Scope {
  constructor(kind, parent, props) {
    this.kind = kind // module, function, class, comp or types (the names in def f[T])
    this.parent = parent
    this.names = new Set()
    this.params = new Set()
    this.globals = new Set()
    this.nonlocals = new Set()
    this.deleted = new Set()
    this.known = new Set()
    this.read = new Set()
    this.noted = new Set()
    this.used = 0
    this.most = 0
    this.yields = false
    Object.assign(this, props)
  }
}
// Everything a block of statements assigns to.
function collect(scope, body) {
  const target = (t) => {
    if (t.type === 'Name') scope.names.add(t.name)
    else if (t.type === 'Tuple') t.items.forEach(target)
    else if (t.type === 'Star') target(t.value)
    else visit(t)
  }
  const visit = (n) => {
    if (n === null || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach(visit)
    switch (n.type) {
      case 'Def':
        scope.names.add(n.name)
        visit(n.decorators)
        visit(n.params.defaults)
        return visit(Object.values(n.params.onlyDefaults))
      case 'Lambda':
        visit(n.params.defaults)
        return visit(Object.values(n.params.onlyDefaults))
      case 'Class':
        scope.names.add(n.name)
        visit(n.decorators)
        visit(n.bases)
        return visit(n.keywords)
      case 'Name':
        return void scope.read.add(n.name)
      case 'Assign':
        if (n.simple) {
          const { name } = n.targets[0]
          if (scope.globals.has(name))
            throw new PySyntaxError(`annotated name '${name}' can't be global`, n.line)
          if (scope.nonlocals.has(name))
            throw new PySyntaxError(`annotated name '${name}' can't be nonlocal`, n.line)
          scope.noted.add(name)
        }
        visit(n.value)
        return n.targets.forEach(target)
      case 'Alias':
        return void scope.names.add(n.name)
      case 'Match':
        visit(n.value)
        for (const c of n.cases) {
          captures(c.pattern, (name) => scope.names.add(name))
          visit(c.guard)
          visit(c.body)
        }
        return
      case 'Augment':
        target(n.target)
        return visit(n.value)
      case 'For':
        target(n.target)
        break
      case 'With':
        for (const [, t] of n.items) if (t) target(t)
        break
      case 'Try':
        // Python removes the name of an exception at the end of its block.
        for (const h of n.handlers)
          if (h.name) {
            scope.names.add(h.name)
            scope.deleted.add(h.name)
          }
        break
      case 'Import':
        for (const [, name] of n.names) scope.names.add(name)
        return
      case 'From':
        for (const [, name] of n.names) scope.names.add(name)
        return
      case 'Walrus':
        scope.names.add(n.name)
        break
      case 'Del':
        for (const t of n.targets)
          if (t.type === 'Name') {
            scope.names.add(t.name)
            scope.deleted.add(t.name)
          } else visit(t)
        return
      case 'Scope': {
        const set = n.kind === 'global' ? scope.globals : scope.nonlocals
        for (const name of n.names) {
          if (scope.params.has(name))
            throw new PySyntaxError(`name '${name}' is parameter and ${n.kind}`, n.line)
          const late = scope.noted.has(name)
            ? 'annotated'
            : scope.names.has(name)
              ? 'assigned'
              : scope.read.has(name)
                ? 'used'
                : ''
          if (scope.kind === 'module' && n.kind === 'nonlocal')
            throw new PySyntaxError('nonlocal declaration not allowed at module level', n.line)
          if (late === 'annotated')
            throw new PySyntaxError(`annotated name '${name}' can't be ${n.kind}`, n.line)
          if (late === 'assigned')
            throw new PySyntaxError(`name '${name}' is assigned to before ${n.kind} declaration`, n.line)
          if (late === 'used')
            throw new PySyntaxError(`name '${name}' is used prior to ${n.kind} declaration`, n.line)
          set.add(name)
          if (scope.globals.has(name) && scope.nonlocals.has(name))
            throw new PySyntaxError(`name '${name}' is nonlocal and global`, scope.first$[name])
          ;(scope.first$ ??= {})[name] ??= n.line
        }
        return
      }
      case 'Yield':
        scope.yields = true
        break
    }
    for (const k in n) if (k !== 'type' && k !== 'line' && typeof n[k] === 'object') visit(n[k])
  }
  visit(body)
  for (const name of [...scope.globals, ...scope.nonlocals]) scope.names.delete(name)
}

// The names that a match pattern sets.
function captures(p, see) {
  if (!p) return
  if (p.p === 'name' || p.p === 'star') return p.name && see(p.name, p.line)
  for (const x of [p.pattern, ...(p.items || []), ...(p.values || []), ...(p.all || [])]) captures(x, see)
  if (p.p === 'as') see(p.name, p.line)
  if (p.rest) see(p.rest, p.line)
}
const always = (p) =>
  p.p === 'as' ? always(p.pattern) : p.p === 'or' ? p.all.some(always) : p.p === 'name'

// Whether the code has a node of one of these types, outside the functions and classes in it.
function holds(n, types) {
  if (n === null || typeof n !== 'object') return false
  if (Array.isArray(n)) return n.some((x) => holds(x, types))
  if (types.includes(n.type)) return true
  if (n.type === 'Def' || n.type === 'Lambda') return holds(n.decorators ?? null, types)
  for (const k in n) if (typeof n[k] === 'object' && holds(n[k], types)) return true
  return false
}

export class Compiler {
  constructor({ builtins, limits, exportsOf, arities }) {
    this.builtins = builtins
    this.limits = limits
    this.exportsOf = exportsOf
    this.arities = arities // method name → true when every built-in type takes this number of arguments
    this.consts = []
    this.sets = new Map()
    this.count = 0
    this.line = 0
    this.module = new Scope('module', null)
    this.scope = this.module
    this.loops = []
    this.again = '' // what comes before `continue`
    this.handler = null
    this.gone = new Set()
  }
  fail(message, line = this.line) {
    throw new PySyntaxError(message, line)
  }
  id(s) {
    return s + ++this.count
  }
  constant(code) {
    const old = this.consts.find((c) => c[1] === code)
    if (old) return old[0]
    const name = this.id('K')
    this.consts.push([name, code])
    return name
  }
  temp() {
    let s = this.scope
    while (s.kind === 'types') s = s.parent
    s.used++
    if (s.used > s.most) s.most = s.used
    return 't' + s.used
  }
  mark(line) {
    return `\x01${line}\x02` + (state.track ? `S.line=${line};` : '')
  }

  // ---------- Whole programs ----------
  program(body) {
    // `from x import *` has to be known before anything else.
    for (const n of body)
      if (n.type === 'From' && n.names === '*') {
        n.names = this.exportsOf(n.module).map((x) => [x, x])
        n.star = true
      }
    collect(this.module, body)
    this.findGlobals(body)
    const code = this.block(body)
    const names = [...this.module.names]
    const vars = [...names.map((n) => '$' + n), ...this.temps(this.module)]
    return this.lay(
      `(function(R,B,S){"use strict";const {${this.helpers}}=R;\n` +
        `${vars.length ? `var ${vars.join(',')};` : ''}const D=S.depth;R.hook(E);${this.constants()}${code}\x010\x02})`,
    )
  }
  constants() {
    const code = this.consts.map(([n, c]) => `const ${n}=${c};`).join('')
    this.consts = []
    return code
  }
  // Names that a function declares `global` belong to the module.
  findGlobals(body) {
    const visit = (n) => {
      if (n === null || typeof n !== 'object') return
      if (Array.isArray(n)) return n.forEach(visit)
      if (n.type === 'Scope' && n.kind === 'global') for (const x of n.names) this.module.names.add(x)
      // Deleting a variable of an outer function or the module: nobody can be sure that it exists.
      if (n.type === 'Del') for (const x of n.targets) if (x.type === 'Name') this.gone.add(x.name)
      if (n.type === 'Try') for (const h of n.handlers) if (h.name) this.gone.add(h.name)
      for (const k in n) if (typeof n[k] === 'object') visit(n[k])
    }
    visit(body)
  }
  expression(node) {
    collect(this.module, node)
    this.scope = this.module
    this.module.used = this.module.most = 0
    this.module.known = new Set()
    const extra = []
    collect(
      {
        names: { add: (n) => extra.push(n) },
        params: new Set(),
        read: new Set(),
        noted: new Set(),
        globals: new Set(),
        nonlocals: new Set(),
        deleted: new Set(),
      },
      node,
    )
    this.line = node.line
    const code = this.expr(node)
    const vars = [
      ...this.temps(this.module),
      ...extra.filter((n) => !this.declared.has(n)).map((n) => '$' + n),
    ]
    return `(()=>{${vars.length ? `var ${vars.join(',')};` : ''}${this.constants()}return ${code}\n})()`.replace(
      /\x01\d+\x02/g,
      '\n',
    )
  }
  temps(scope) {
    return Array.from({ length: scope.most }, (_, i) => 't' + (i + 1))
  }
  // Give every marked piece its own line and remember which Python line it came from.
  lay(code) {
    const map = [undefined]
    let out = ''
    let line = 0
    const parts = code.split(/\x01(\d+)\x02/)
    for (let i = 0; i < parts.length; i += 2) {
      if (i) {
        line = +parts[i - 1]
        out += '\n'
      }
      map.push(line || undefined)
      const breaks = parts[i].split('\n').length - 1
      for (let j = 0; j < breaks; j++) map.push(line || undefined)
      out += parts[i]
    }
    return { code: out, map }
  }

  // ---------- Names ----------
  where(name) {
    let s = this.scope
    const from = s
    let crossed = false
    let lazy = false
    for (; s; s = s.parent) {
      if (s.kind === 'module') return { scope: s, crossed }
      if (s.globals.has(name)) return { scope: this.module, crossed: true }
      if (s.nonlocals.has(name)) {
        crossed = true
        continue
      }
      if (s.names.has(name) && (s.kind !== 'class' || s === from)) return { scope: s, crossed, lazy }
      if (s.kind === 'function' || s.kind === 'class') crossed = true
      if (s.form === 'gen') lazy = true
    }
    return { scope: this.module, crossed }
  }
  mangle(name) {
    if (!name.startsWith('__') || name.endsWith('__')) return name
    for (let s = this.scope; s; s = s.parent)
      if (s.kind === 'class') return '_' + s.name.replace(/^_+/, '') + name
    return name
  }
  // The code to read a variable. `sure` means that it’s a plain JavaScript name with a value.
  read(name) {
    const { scope, crossed, lazy } = this.where(name)
    if (scope.kind === 'class') {
      const kept = this.scope
      this.scope = scope.parent
      const outer = this.read(name).code
      this.scope = kept
      return {
        code: `(${scope.ns}[${q(name)}]===undefined?${outer}:plainOf(${scope.ns}[${q(name)}]))`,
        sure: false,
      }
    }
    if (scope.kind === 'module') {
      const inBuiltins = Object.hasOwn(this.builtins, name)
      if (!scope.names.has(name)) {
        if (inBuiltins) return { code: 'B.' + name, sure: false, builtin: name }
        return { code: `unboundName(${q(name)},"G")`, sure: false }
      }
      const v = '$' + name
      if (!crossed && scope.known.has(name)) return { code: v, sure: true, v }
      if (inBuiltins) return { code: `(${v}===undefined?B.${name}:${v})`, sure: false }
      return { code: `(${v}===undefined?unboundName(${q(name)},"G"):${v})`, sure: false, v, kind: 'G' }
    }
    if (scope.kind === 'types') return { code: `typeParam(${q(name)})`, sure: false }
    const v = '_' + name
    const kind = crossed || lazy ? 'F' : 'L'
    if (
      (scope.params.has(name) ? !this.gone.has(name) : !crossed && scope.known.has(name)) &&
      !scope.deleted.has(name)
    )
      return { code: v, sure: true, v }
    return { code: `(${v}===undefined?unboundName(${q(name)},"${kind}"):${v})`, sure: false, v, kind }
  }
  builtin(node, name) {
    return node.type === 'Name' && node.name === name && this.read(name).builtin === name
  }
  store(name) {
    const { scope } = this.where(name)
    if (scope.kind === 'class') return `${scope.ns}[${q(this.mangle(name))}]`
    if (scope.kind === 'module') {
      if (!scope.names.has(name)) scope.names.add(name)
      return '$' + name
    }
    return '_' + name
  }
  learn(name) {
    const { scope, crossed } = this.where(name)
    if (!crossed && !scope.deleted.has(name) && !this.gone.has(name)) scope.known.add(name)
  }
  get flow() {
    let s = this.scope
    while (s.kind === 'comp') s = s.parent
    return s
  }

  // ---------- Expressions ----------
  // Code for a value. Parts from another line get their own line, for error messages.
  expr(n) {
    if (!n.line || n.line === this.line) return this.value(n)
    const { line } = this
    this.line = n.line
    const code = this.value(n)
    this.line = line
    if (/^[\w$.]+$/.test(code)) return code
    if (state.track) return `back((\x01${n.line}\x02S.line=${n.line},${code}\x01${line}\x02),${line})`
    return `(\x01${n.line}\x02${code}\x01${line}\x02)`
  }
  // The same for code that isn’t one expression in the tree.
  at(line, make) {
    const old = this.line
    if (line === old) return make()
    this.line = line
    const code = make()
    this.line = old
    if (state.track) return `back((\x01${line}\x02S.line=${line},${code}\x01${old}\x02),${old})`
    return `(\x01${line}\x02${code}\x01${old}\x02)`
  }
  // [code that evaluates it once, code to use it again]
  twice(n) {
    const code = this.expr(n)
    if (/^(?:[$_][\p{L}\p{N}_$]*|K\d+|-?\d+|null|true|false)$/u.test(code)) return [code, code]
    const t = this.temp()
    return [`(${t}=${code})`, t]
  }
  // Two operands, evaluated once and in order: [code that evaluates them, first, second]
  both(left, right) {
    const plain = /^(?:[$_][\p{L}\p{N}_$]*|K\d+|-?\d+)$/u
    const a = this.expr(left)
    const b = this.expr(right)
    const keep = (code) => {
      const t = this.temp()
      set.push(`${t}=${code}`)
      return t
    }
    const set = []
    // A name on the left could get another value while the right side runs.
    const first = /^-?\d+$/.test(a) || (plain.test(a) && plain.test(b)) ? a : keep(a)
    const second = plain.test(b) ? b : keep(b)
    return [set, first, second]
  }
  item({ value, index }) {
    if (index.type === 'String' || index.type === 'Tuple' || index.type === 'Format')
      return `getitem(${this.expr(value)},${this.expr(index)})`
    const [set, a, i] = this.both(value, index)
    if (i.startsWith('-') || i.startsWith('K')) return `(${[...set, `getitem(${a},${i})`]})`
    const t = this.temp()
    return `(${[...set, `Array.isArray(${a})&&${/^\d/.test(i) ? '' : `${i}>=0&&typeof ${i}==="number"&&`}(${t}=${a}[${i}])!==undefined?${t}:getitem(${a},${i})`]})`
  }
  // Quick code for small numbers, the usual case, in front of the function that knows every type.
  // A small whole number is always an int, because whole floats are Float objects.
  arithmetic(op, left, right) {
    const f = binary[op]
    if (
      !'+-*%//'.includes(op) ||
      op === '/' ||
      [left, right].some((x) => x.type === 'String' || x.type === 'List' || x.type === 'Format')
    )
      return `${f}(${this.expr(left)},${this.expr(right)})`
    const [set, a, b] = this.both(left, right)
    const literal = (x) => /^-?\d+$/.test(x)
    const slow = `${f}(${a},${b})`
    if ((literal(a) && Math.abs(a) > 2147483647) || (literal(b) && Math.abs(b) > 2147483647))
      return `(${[...set, slow]})`
    const low = op === '%' || op === '//'
    if (literal(b) && low && b <= 0) return `(${[...set, slow]})`
    const small = (x, least) =>
      literal(x) ? '' : `typeof ${x}==="number"&&(${x}|0)===${x}${least ? `&&${x}${least}` : ''}`
    const checks = [small(a, low && '>=0'), small(b, low && '>0')].filter(Boolean)
    if (low && literal(a) && a < 0) return `(${[...set, slow]})`
    let quick = `${a}${op}${b.startsWith('-') ? `(${b})` : b}`
    if (op === '//') quick = `Math.floor(${a}/${b})`
    if (op === '*') {
      const t = this.temp()
      checks.push(`(${t}=${quick})<=9007199254740991&&${t}>=-9007199254740991`)
      quick = `${t}+0`
    }
    return `(${[...set, `${checks.join('&&') || 'true'}?${quick}:${slow}`]})`
  }
  test(n) {
    switch (n.type) {
      case 'Constant':
        return n.name === 'True' ? 'true' : n.name === 'Ellipsis' ? 'true' : 'false'
      case 'Not':
        return `!${this.test(n.value)}`
      case 'Bool':
        return `(${n.items.map((x) => this.test(x)).join(n.op === 'and' ? '&&' : '||')})`
      case 'Compare':
        if (n.line === this.line) return this.compare(n, true)
    }
    return `tr(${this.expr(n)})`
  }
  one(op, a, b) {
    return op === 'in' ? `isIn(${a},${b})` : op === 'is' ? `is(${a},${b})` : `${compares[op]}(${a},${b})`
  }
  compare(n, asTest) {
    const { left, rest } = n
    const make = (op, a, b, last) => {
      if (op === 'not in') return `!isIn(${a},${b})`
      if (op === 'is not') return `!is(${a},${b})`
      const code = this.one(op, a, b)
      return (asTest || !last) && compares[op] ? `tr(${code})` : code
    }
    if (rest.length === 1) {
      const [op, right] = rest[0]
      if (right.type === 'Constant' && (op === 'is' || op === 'is not')) {
        const c = { None: 'null', True: 'true', False: 'false', Ellipsis: 'B.Ellipsis' }[right.name]
        return `(${this.expr(left)}${op === 'is' ? '===' : '!=='}${c})`
      }
      if (asTest && compares[op]) {
        const [set, a, b] = this.both(left, right)
        const checks = [a, b].filter((x) => !/^-?\d+$/.test(x)).map((x) => `typeof ${x}==="number"`)
        const js = { '==': '===', '!=': '!==' }[op] || op
        return `(${[...set, `${checks.join('&&') || 'true'}?${a}${js}${b}:tr(${compares[op]}(${a},${b}))`]})`
      }
      return make(op, this.expr(left), this.expr(right), true)
    }
    // a < b < c looks at b once, and stops at the first false answer.
    let a = this.expr(left)
    const parts = []
    let result
    rest.forEach(([op, right], i) => {
      const last = i === rest.length - 1
      const [first, again] = last ? [this.expr(right)] : this.twice(right)
      if (asTest || last) parts.push(make(op, a, first, true))
      else {
        result ??= this.temp()
        parts.push(
          `tr(${result}=${op === 'not in' || op === 'is not' ? make(op, a, first) : this.one(op, a, first)})`,
        )
      }
      a = again
    })
    if (asTest) return `(${parts.join('&&')})`
    return `(${parts.slice(0, -1).join('&&')}?${parts.at(-1)}:${result})`
  }
  number(s) {
    if (/^0[xob]/i.test(s) || /^\d+$/.test(s)) {
      const v = BigInt(/^\d+$/.test(s) ? s.replace(/^0+(?=\d)/, '') : s.toLowerCase())
      return v <= 9007199254740991n ? String(v) : this.constant(v + 'n')
    }
    const v = Number(s)
    return typeof flt(v) === 'number'
      ? v === Infinity
        ? 'Infinity'
        : String(v)
      : this.constant(`flt(${v})`)
  }
  string(s) {
    return q(text(s)).replace(
      /[\x7f-\x9f\u2028\u2029]/g,
      (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
    )
  }
  fixed(n) {
    // Tuples of plain values never change, so one is enough.
    return (
      ['Number', 'String', 'Constant'].includes(n.type) ||
      (n.type === 'Unary' && n.op === '-' && n.value.type === 'Number') ||
      (n.type === 'Tuple' && n.items.length > 0 && n.items.every((x) => this.fixed(x)))
    )
  }
  items(list, spread = 'spread') {
    return list
      .map((x) => (x.type === 'Star' ? `...${spread}(${this.expr(x.value)})` : this.expr(x)))
      .join(',')
  }
  value(n) {
    switch (n.type) {
      case 'Name':
        return this.read(this.mangle(n.name)).code
      case 'Raw':
        return n.code
      case 'Number':
        return this.number(n.text)
      case 'String':
        return this.string(n.value)
      case 'Constant':
        return { None: 'null', True: 'true', False: 'false', Ellipsis: 'B.Ellipsis' }[n.name]
      case 'Format':
        return this.format(n.parts)
      case 'List':
        return `[${this.items(n.items)}]`
      case 'Tuple': {
        if (this.fixed(n)) {
          const { line } = this
          const code = `new Tuple([${n.items.map((x) => this.value(x)).join(',')}])`
          this.line = line
          return this.constant(code)
        }
        return `new Tuple([${this.items(n.items)}])`
      }
      case 'Set':
        // CPython builds a set of three or more constants ahead of time, which shows in the order.
        if (n.items.length > 2 && n.items.every((x) => this.fixed(x))) {
          // Equal constants are one constant, so a later set comes in the order of the first.
          const items = n.items.map((x) => this.expr(x))
          const id = [...items].sort().join()
          if (!this.sets.has(id)) this.sets.set(id, items.join())
          return `setOf([${this.sets.get(id)}],PySet,true)`
        }
        return `setOf([${this.items(n.items, 'listOf')}])`
      case 'Dict':
        if (!n.entries.length) return 'new Dict()'
        return this.dict(n.entries)
      case 'Unary': {
        if (n.op === '-' && n.value.type === 'Number') {
          const c = this.number(n.value.text)
          if (/^[\d.e+-]+$/.test(c)) return c === '0' ? '0' : `-${c}`
          if (c === 'Infinity') return '-Infinity'
        }
        const v = this.expr(n.value)
        return n.op === '-' ? `neg(${v})` : `unary(${q(n.op)},${v})`
      }
      case 'Not':
        return `!${this.test(n.value)}`
      case 'Binary': {
        const { op, left, right } = n
        if (op === '%' && left.type === 'Binary' && left.op === '*' && left.line === this.line)
          return `mulmod(${this.expr(left.left)},${this.expr(left.right)},${this.expr(right)})`
        return this.arithmetic(op, left, right)
      }
      case 'Compare':
        return this.compare(n, false)
      case 'Bool': {
        // `a or b` gives one of its values, not True or False.
        const go = (i) => {
          if (i === n.items.length - 1) return this.expr(n.items[i])
          const [first, again] = this.twice(n.items[i])
          return n.op === 'or'
            ? `(tr(${first})?${again}:${go(i + 1)})`
            : `(tr(${first})?${go(i + 1)}:${again})`
        }
        return go(0)
      }
      case 'IfExp':
        return `(${this.test(n.test)}?${this.expr(n.body)}:${this.expr(n.orelse)})`
      case 'Walrus': {
        const v = this.expr(n.value)
        for (let s = this.scope; s?.kind === 'comp'; s = s.parent)
          if (s.names.has(n.name))
            this.fail(
              `assignment expression cannot rebind comprehension iteration variable '${n.name}'`,
              n.line,
            )
        if (this.scope.kind === 'comp' && this.flow.kind === 'class')
          this.fail('assignment expression within a comprehension cannot be used in a class body', n.line)
        if (this.iterating)
          this.fail('assignment expression cannot be used in a comprehension iterable expression', n.line)
        const { scope } = this
        while (this.scope.kind === 'comp') this.scope = this.scope.parent
        const to = this.store(n.name)
        this.scope = scope
        return `(${to}=${v})`
      }
      case 'Lambda':
        return this.func(
          { ...n, name: '<lambda>', body: [{ type: 'Return', value: n.value, line: n.value.line }] },
          false,
        )
      case 'Comp':
        return this.comp(n)
      case 'Attr': {
        if (n.name === '__annotations__') return `hintsOf(${this.expr(n.value)})`
        const name = this.mangle(n.name)
        const [first, again] = this.twice(n.value)
        const t = this.temp()
        // `x.name` straight away, and everything unusual in attr().
        return `((${t}=${first}?.$${name})!==undefined&&typeof ${t}!=="function"?${t}:attr(${again},${q(name)}))`
      }
      case 'Index':
        return this.item(n)
      case 'Part':
        return `new Slice(${this.slice(n)})`
      case 'Slice':
        return `getslice(${this.expr(n.value)},${this.slice(n)})`
      case 'Call':
        return this.call(n)
      case 'Yield': {
        const f = this.flow
        if (this.scope.kind === 'comp') {
          const what =
            { list: 'list comprehension', set: 'set comprehension', dict: 'dict comprehension' }[
              this.scope.form
            ] || 'generator expression'
          this.fail(`'yield' inside ${what}`, n.line)
        }
        if (f.kind !== 'function') this.fail(`'yield${n.from ? ' from' : ''}' outside function`, n.line)
        const code = n.value ? this.expr(n.value) : 'null'
        if (n.from && state.track)
          return `(T=yieldFrom(${code}),S.line=L,T=yield* T,L=S.line,S.line=${this.line},${this.resumed()}T??null)`
        if (n.from) return `(T=yield* yieldFrom(${code}),${this.resumed()}T??null)`
        return `(${this.yields(code)}??null)`
      }
      case 'Star':
        this.fail("can't use starred expression here", n.line)
    }
    throw Error('Unknown expression ' + n.type)
  }
  // Give a value to whoever runs the generator. `L` is the line where that code is.
  yields(code) {
    const more = this.resumed()
    if (state.track) return `(T=yield back(${code},L),L=S.line,S.line=${this.line},${more}T)`
    return more ? `(T=yield ${code},${more}T)` : `(yield ${code})`
  }
  // A generator goes on at the depth of its new caller, and still handles the same error.
  resumed() {
    if (this.scope.kind === 'comp') return ''
    return `${this.flow.guarded ? 'D=S.depth,' : ''}${this.handler ? `S.current=${this.handler},` : ''}`
  }
  // {'a': 1, **more, 'b': 2} adds its parts in order.
  dict(entries) {
    let code = ''
    let pairs = []
    const close = () => {
      if (pairs.length || !code) code = code ? `addDict(${code},[${pairs}])` : `makeDict([${pairs}])`
      pairs = []
    }
    for (const [k, v] of entries)
      if (k) {
        const key = this.expr(k)
        pairs.push(key, this.expr(v))
      } else {
        close()
        code = `spreadDict(${code},${this.expr(v)})`
      }
    if (pairs.length) close()
    return code
  }
  slice(n) {
    return [n.from, n.to, n.step].map((x) => (x ? this.expr(x) : 'null')).join(',')
  }
  format(parts) {
    const code = parts.map((p) => {
      if (typeof p === 'string') return this.string(p)
      const spec = p.spec.length ? this.format(p.spec) : ''
      const v = this.expr(p.value)
      return p.show || spec
        ? `fstring(${v},${p.show ? q(p.show) : 'null'}${spec ? ',' + spec : ''})`
        : `fstring(${v})`
    })
    if (!code.length) return '""'
    return code.length === 1 ? code[0] : `(${code.join('+')})`
  }
  call({ value: f, args, keywords }) {
    const spread = args.some((a) => a.type === 'Star')
    // super().name(…)
    const inside = this.superArgs()
    if (
      inside &&
      f.type === 'Attr' &&
      f.value.type === 'Call' &&
      this.builtin(f.value.value, 'super') &&
      !f.value.args.length
    ) {
      const [C, self] = inside
      const target = `superCall(${C},${self},${q(this.mangle(f.name))})`
      if (keywords.length)
        return `superKw(${target},${self},[${this.items(args)}],${this.keywords(keywords)})`
      return `${target}.call(${[self, ...(args.length ? [this.items(args)] : [])].join(',')})`
    }
    if (inside && this.builtin(f, 'super') && !args.length) return `new Super(${inside.join(',')})`
    if (keywords.length) {
      const kw = () => this.keywords(keywords)
      if (f.type === 'Attr')
        return `callMethodKw(${this.expr(f.value)},${q(this.mangle(f.name))},[${this.items(args)}],${kw()})`
      return `callKw(${this.expr(f)},[${this.items(args)}],${kw()})`
    }
    if (f.type === 'Attr') {
      const name = this.mangle(f.name)
      const [first, again] = this.twice(f.value)
      const known = this.arities(name, args.length)
      const fine = !spread && known !== false
      const check = fine ? '' : `&&!${again}.$${name}.bi`
      const target = `(typeof ${first}?.$${name}==="function"${check}?${again}:m(${again},${q(name)}${spread ? '' : ',' + args.length})).$${name}`
      const code = `${target}(${this.items(args)})`
      return f.line === this.line ? code : `(\x01${f.line}\x02${code}\x01${this.line}\x02)`
    }
    if (f.type === 'Name') {
      const at = this.read(this.mangle(f.name))
      if (at.builtin) return this.builtinCall(at.builtin, args, spread)
      if (at.v)
        return `(typeof ${at.v}==="function"?${at.v}:callable(${at.v},${q(f.name)},"${at.kind ?? 'G'}"))(${this.items(args)})`
    }
    const [first, again] = this.twice(f)
    return `(typeof ${first}==="function"?${again}:callable(${again}))(${this.items(args)})`
  }
  keywords(list) {
    const names = list.map(([k]) => k).filter(Boolean)
    const twice = names.find((k, i) => names.indexOf(k) !== i)
    if (twice) this.fail(`keyword argument repeated: ${twice}`)
    return `keywords(${list.map(([k, v]) => `${k ? q(k) : 'null'},${this.expr(v)}`).join(',')})`
  }
  superArgs() {
    let s = this.scope
    while (s && s.kind !== 'function') s = s.parent
    let c = s
    while (c && c.kind !== 'class') c = c.parent
    if (!c || !s.first) return null
    return [c.js, '_' + s.first]
  }
  builtinCall(name, args, spread) {
    const f = this.builtins[name]
    const n = args.length
    if (name === 'dir' && !n) return this.visible()
    if (!spread) {
      const min = f?.min ?? 0
      const max = f?.max ?? this.limits[name] ?? Infinity
      if (n < min || n > max) return `wrongCount(B.${name},${q(name)},${n},[${this.items(args)}])`
      const [a] = args
      if (n === 1 && a.type === 'Comp' && a.kind === 'gen') {
        // These read everything at once, so a list is quicker than a generator.
        if (['sum', 'min', 'max', 'sorted', 'tuple', 'frozenset', 'dict'].includes(name))
          return `B.${name}(${this.expr({ ...a, kind: 'list', was: 'gen' })})`
        if (name === 'list' || name === 'set' || name === 'any' || name === 'all')
          return this.expr({ ...a, kind: name, was: 'gen' })
      }
      if (n === 2 && (name === 'max' || name === 'min')) return `${name}2(${this.items(args)})`
      if (name === 'len') return `len(${this.expr(a)})`
      if (name === 'str' && n === 1) return `str(${this.expr(a)})`
    }
    if (typeof f !== 'function') return `callable(B.${name})(${this.items(args)})`
    return `B.${name}(${this.items(args)})`
  }

  // The names for dir() without arguments.
  visible() {
    const { flow } = this
    if (flow.kind === 'class') return `names(${flow.ns},["__firstlineno__","__module__","__qualname__"])`
    if (flow.kind === 'module') {
      const more = '__builtins__ __doc__ __file__ __loader__ __name__ __package__ __spec__'
      return `names({${[...flow.names].map((n) => `${q(n)}:$${n}`)}},${q(more.split(' '))})`
    }
    const free = [...flow.read].filter((n) => {
      const { scope } = this.where(n)
      return scope !== flow && scope.kind === 'function'
    })
    return `names({${unique([...flow.names, ...free]).map((n) => `${q(n)}:_${n}`)}},[])`
  }

  // ---------- Loops ----------
  // Code around a loop body. `iter` is a node, or code that is already evaluated.
  loop(target, iter, body) {
    const { type, value: f, args, keywords } = iter
    const { line } = this
    // Asking for the next value belongs to the line of the iterable, also when that isn’t the line of the loop.
    const at = iter.line ?? line
    const each = (name) => `for(${at === line ? name : `\x01${at}\x02${name}\x01${line}\x02`} of `
    const again = state.track ? `S.line=${at};` : ''
    const turn = (make) => () => {
      const old = this.again
      this.again = again
      const code = make()
      this.again = old
      return code + again
    }
    const call = type === 'Call' && !keywords.length && !args.some((a) => a.type === 'Star')
    const pair =
      target.type === 'Tuple' && target.items.length === 2 && !target.items.some((t) => t.type === 'Star')
    if (call && this.builtin(f, 'range') && args.length >= 1 && args.length <= 3) {
      const [a, b, s] = args.length === 1 ? [null, args[0]] : args
      const step = !s
        ? 1
        : s.type === 'Number' && /^[1-9]\d{0,9}$/.test(s.text)
          ? +s.text
          : s.type === 'Unary' &&
              s.op === '-' &&
              s.value.type === 'Number' &&
              /^[1-9]\d{0,9}$/.test(s.value.text)
            ? -s.value.text
            : 0
      if (step) {
        const i = this.id('i')
        const e = this.id('e')
        const from = a ? `bound(${this.expr(a)})` : '0'
        const to = `bound(${this.expr(b)},true)`
        const move = step === 1 ? `${i}++` : step === -1 ? `${i}--` : `${i}+=${step}`
        return [
          `for(let ${i}=${from},${e}=${to};${i}${step > 0 ? '<' : '>'}${e};${move}){`,
          () => this.assign(target, i) + body(),
          '}',
        ]
      }
    }
    if (call && this.builtin(f, 'range') && args.length === 3) {
      const [i, k, s] = ['i', 'k', 'r'].map((x) => this.id(x))
      return [
        `{const ${s}=B.range(${this.items(args)});for(let ${i}=${s}.$start,${k}=${s}.n;${k}>0;${k}--,${i}+=${s}.$step){`,
        () => this.assign(target, i) + body(),
        '}}',
      ]
    }
    if (call && pair && this.builtin(f, 'enumerate') && (args.length === 1 || args.length === 2)) {
      const v = this.id('v')
      const i = this.id('i')
      const src = this.id('s')
      return [
        `{const ${src}=over(${this.expr(args[0])});let ${i}=${args[1] ? `idx(${this.expr(args[1])})` : '0'};${each('const ' + v)}${src}){`,
        turn(() => this.assign(target.items[0], i) + `${i}++;` + this.assign(target.items[1], v) + body()),
        '}}',
      ]
    }
    if (call && pair && f.type === 'Attr' && f.name === 'items' && !args.length) {
      const v = this.id('v')
      return [
        `${each('const ' + v)}pairs(${this.expr(f.value)})){`,
        turn(() => this.assign(target, v) + body()),
        '}',
      ]
    }
    const from = `over(${this.expr(iter)})`
    if (target.type === 'Name' && this.where(target.name).scope.kind !== 'class') {
      const code = `${each(this.store(target.name))}${from}){`
      return [code, turn(() => (this.learn(target.name), body())), '}']
    }
    const v = this.id('v')
    return [`${each('const ' + v)}${from}){`, turn(() => this.assign(target, v) + body()), '}']
  }
  // The part after `in`, where := isn’t allowed.
  source(make) {
    const old = this.iterating
    this.iterating = true
    const made = make()
    this.iterating = old
    return made
  }
  comp(n) {
    const outer = this.scope
    const [first, ...others] = n.parts
    const inner = new Scope('comp', outer, { form: n.was || n.kind })
    const names = (t) =>
      t.type === 'Name'
        ? inner.names.add(t.name)
        : t.type === 'Tuple'
          ? t.items.forEach(names)
          : t.type === 'Star' && names(t.value)
    for (const p of n.parts) names(p.target)
    // The first iterable is worked out before the comprehension starts.
    let iter = first.iter
    let given = []
    let params = []
    if (
      iter.type === 'Call' &&
      this.builtin(iter.value, 'range') &&
      !iter.keywords.length &&
      iter.args.length <= 3 &&
      n.kind !== 'gen'
    ) {
      const names = []
      const args = iter.args.map((a) => {
        if (a.type === 'Star' || this.fixed(a)) return a
        const p = this.id('p')
        names.push(p)
        given.push(this.source(() => this.expr(a)))
        return { type: 'Raw', code: p }
      })
      if (!iter.args.some((a) => a.type === 'Star')) {
        iter = { ...iter, args }
        params = names
      } else given = []
    }
    if (iter === first.iter) {
      const p = this.id('p')
      params = [p]
      const from = this.source(() => this.expr(iter))
      given = [n.kind === 'gen' ? `iter(${from})` : from]
      iter = { type: 'Raw', code: p, line: first.iter.line }
    }
    this.scope = inner
    const r = this.id('r')
    // A generator expression inside a call like max(…) is one level deeper, though it runs as a list here.
    const deep = n.was && holds([n.item, n.parts], ['Call'])
    const out = (code) => (deep ? `{S.depth=D-1;return ${code};}` : `return ${code};`)
    const inside = () => {
      if (n.kind === 'dict') {
        if (!n.item) return `updateDict(${r},${this.expr(n.value)});`
        const k = this.expr(n.item)
        return `${r}.put(${k},${this.expr(n.value)});`
      }
      const { item } = n
      if (item.type === 'Star')
        return `for(const x of it(${this.expr(item.value)}))${n.kind === 'gen' ? this.yields('x') : n.kind === 'set' ? `${r}.add(x)` : `if(${r}.push(x)>16777216)full()`};`
      if (n.kind === 'any') return `if(${this.test(item)})${out('true')}`
      if (n.kind === 'all') return `if(!${this.test(item)})${out('false')}`
      const v = this.expr(item)
      return n.kind === 'gen'
        ? this.yields(v) + ';'
        : n.kind === 'set'
          ? `${r}.add(${v});`
          : `if(${r}.push(${v})>16777216)full();`
    }
    const nest = (i) => {
      if (i === n.parts.length) return inside()
      const p = i ? { ...others[i - 1], inner: true } : { ...first, iter }
      const make = () =>
        this.loop(p.target, p.iter, () => {
          const old = this.iterating
          this.iterating = false
          const tests = p.tests.map((t) => `if(!${this.test(t)}){${this.again}continue;}`).join('')
          const code = tests + nest(i + 1)
          this.iterating = old
          return code
        })
      const [open, middle, close] = this.source(make)
      return open + middle() + close
    }
    const body = nest(0)
    this.scope = outer
    const vars = [...[...inner.names].map((x) => '_' + x), ...this.temps(inner)]
    const start =
      (vars.length ? `var ${vars.join(',')};` : '') +
      (deep ? 'const D=S.depth+1;if(D>S.limit)throw tooDeep();S.depth=D;' : '')
    if (n.kind === 'gen')
      return `new Gen((function*(${params}){${state.track ? `let L=S.line,T;S.line=${this.line};` : ''}${start}${body}${state.track ? 'S.line=L;' : ''}})(${given}),"<genexpr>")`
    const up = deep ? 'S.depth=D-1;' : ''
    const [make, end] = {
      list: ['[]', r],
      set: ['new PySet()', r],
      dict: ['new Dict()', r],
      any: ['', 'false'],
      all: ['', 'true'],
    }[n.kind]
    return `((${params})=>{${start}${make ? `const ${r}=${make};` : ''}${body}${up}return ${end}})(${given})`
  }

  // ---------- Assignment ----------
  // `v` must be code that is safe to repeat: a name or a constant.
  assign(t, v) {
    switch (t.type) {
      case 'Name': {
        const code = `${this.store(t.name)}=${v};`
        this.learn(t.name)
        return code
      }
      case 'Attr': {
        const name = this.mangle(t.name)
        const [first, again] = this.twice(t.value)
        return `if(${first}?.ok$===true)${again}.$${name}=${v};else setattr(${again},${q(name)},${v});`
      }
      case 'Index':
        return this.setItem(t, v)
      case 'Slice':
        return `setslice(${this.expr(t.value)},${this.slice(t)},${v});`
      case 'Star':
        this.fail('starred assignment target must be in a list or tuple', t.line)
        break
      case 'Tuple': {
        const stars = t.items.filter((x) => x.type === 'Star').length
        if (stars > 1) this.fail('multiple starred expressions in assignment', t.line)
        const at = t.items.findIndex((x) => x.type === 'Star')
        const u = this.id('u')
        const direct = t.items.every((x) => x.type === 'Name')
        const n = t.items.length
        const get = stars ? `unpackStar(${v},${at},${n - at - 1})` : `unpack(${v},${n})`
        // Copy first when the assignments could change the list that is being unpacked.
        return `{const ${u}=${direct || stars ? get : `[...${get}]`};${t.items.map((x, i) => this.assign(x.type === 'Star' ? x.value : x, `${u}[${i}]`)).join('')}}`
      }
    }
    throw Error('Unknown target ' + t.type)
  }
  setItem({ value, index }, v) {
    if (['String', 'Tuple', 'Format'].includes(index.type))
      return `setitem(${this.expr(value)},${this.expr(index)},${v});`
    const [set, a, i] = this.both(value, index)
    const before = set.length ? `${set};` : ''
    if (/^[-K]/.test(i)) return `${before}setitem(${a},${i},${v});`
    return `${before}if(Array.isArray(${a})&&typeof ${i}==="number"&&(${i}|0)===${i}&&${i}>=0&&${i}<${a}.length)${a}[${i}]=${v};else setitem(${a},${i},${v});`
  }
  stable(n) {
    return (
      n.type === 'Constant' ||
      n.type === 'Number' ||
      (n.type === 'String' && n.value.length < 40) ||
      (n.type === 'Name' && this.read(n.name).sure)
    )
  }

  // ---------- Statements ----------
  block(list) {
    return list.map((n) => this.statement(n)).join('')
  }
  statement(n) {
    this.line = n.line
    this.scope.used = 0
    return this.mark(n.line) + this.run(n)
  }
  // Compile a branch and give back the names that are certain at its end.
  branch(list, before) {
    const { flow } = this
    flow.known = new Set(before)
    const code = this.block(list)
    const after = flow.known
    const last = list.at(-1)?.type
    return [code, ['Return', 'Raise', 'Break', 'Continue'].includes(last) ? null : after]
  }
  run(n) {
    const { flow } = this
    switch (n.type) {
      case 'Pass':
      case 'Scope':
        if (n.kind === 'nonlocal') this.checkNonlocal(n)
        else if (n.kind === 'global' && this.scope.kind === 'module') return ''
        return ''
      case 'Expr': {
        const v = n.value
        if (v.type === 'String' || v.type === 'Constant' || v.type === 'Number') return ''
        if (v.type === 'Yield' && !v.from && flow.kind === 'function' && this.scope.kind !== 'comp')
          return this.yields(v.value ? this.expr(v.value) : 'null') + ';'
        if (v.type === 'Star') this.fail("can't use starred expression here", n.line)
        return this.expr(v) + ';'
      }
      case 'Assign':
        return this.assignment(n)
      case 'Augment':
        return this.augment(n)
      case 'If': {
        const before = flow.known
        const test = this.test(n.test)
        const [body, a] = this.branch(n.body, before)
        const [orelse, b] = this.branch(n.orelse, before)
        flow.known = !a ? b || new Set(before) : !b ? a : new Set([...a].filter((x) => b.has(x)))
        return `if(${test}){${body}}${n.orelse.length ? `else{${orelse}}` : ''}`
      }
      case 'While':
      case 'For': {
        const before = new Set(flow.known)
        const done = n.orelse.length ? this.id('b') : ''
        this.loops.push(done)
        let code
        if (n.type === 'While') {
          const test = this.test(n.test)
          const old = this.again
          this.again = ''
          code = `while(${state.track ? `(S.line=${n.line},${test})` : test}){${this.branch(n.body, before)[0]}}`
          this.again = old
        } else {
          const [open, middle, close] = this.loop(n.target, n.iter, () => this.block(n.body))
          const reset = state.track ? `S.line=${n.line};` : ''
          code = open + reset + middle() + close
        }
        this.loops.pop()
        flow.known = new Set(before)
        if (!done) return code
        const orelse = this.block(n.orelse)
        flow.known = before
        return `{let ${done}=false;${code}if(!${done}){${orelse}}}`
      }
      case 'Break': {
        if (!this.loops.length || this.loops.at(-1) === null) this.fail("'break' outside loop", n.line)
        const done = this.loops.at(-1)
        return done ? `${done}=true;break;` : 'break;'
      }
      case 'Continue':
        if (!this.loops.length || this.loops.at(-1) === null)
          this.fail("'continue' not properly in loop", n.line)
        return this.again + 'continue;'
      case 'Return':
        if (flow.kind !== 'function') this.fail("'return' outside function", n.line)
        return this.gives(n.value ? this.expr(n.value) : 'null')
      case 'Raise':
        if (!n.value) return this.handler ? `throw ${this.handler};` : 'throw again();'
        return `throw raise(${this.expr(n.value)}${n.cause ? ',' + this.expr(n.cause) : ''});`
      case 'Assert':
        return `if(!${this.test(n.test)})throw err("AssertionError"${n.message ? ',' + this.expr(n.message) : ''});`
      case 'Del':
        return n.targets.map((t) => this.remove(t)).join('')
      case 'Import':
        return n.names
          .map(([module, name, whole]) => {
            const code = `${this.store(name)}=${whole ? `(load(${q(module)}),load(${q(name)}))` : `load(${q(module)})`};`
            this.learn(name)
            return code
          })
          .join('')
      case 'From':
        if (n.names === '*') this.fail('import * only allowed at module level', n.line)
        if (n.star && !n.names.length) return `star(${q(n.module)});`
        if (!n.names.length) return `load(${q(n.module)});`
        return (
          (n.star ? `star(${q(n.module)});` : '') +
          n.names
            .map(([what, name]) => {
              const code = `${this.store(name)}=pull(${q(n.module)},${q(what)});`
              this.learn(name)
              return code
            })
            .join('')
        )
      case 'Def': {
        const inClass = this.scope.kind === 'class'
        const special = ['__new__', '__init_subclass__', '__class_getitem__'].includes(n.name)
        const asMethod =
          inClass && !n.decorators.length && !special && n.params.names.length > n.params.defaults.length
        let f = this.typed(n, () => this.func(n, asMethod))
        if (inClass && n.name === '__class_getitem__') f = `B.classmethod(${f})`
        return this.named(n, f)
      }
      case 'Class':
        return this.named(
          n,
          this.typed(n, () => this.cls(n)),
        )
      case 'Alias': {
        const code = `${this.store(n.name)}=typeAlias(${q(n.name)});`
        this.learn(n.name)
        return code
      }
      case 'Match':
        return this.matches(n)
      case 'Try':
        return this.tries(n)
      case 'With':
        return this.withs(n)
    }
    throw Error('Unknown statement ' + n.type)
  }
  // Without line numbers in the stack, a function puts back the line of its caller.
  // It also puts back how deep the calls are.
  gives(code) {
    const { flow } = this
    if (!flow.counted) return state.track ? `return back(${code},L);` : `return ${code};`
    const line = state.track ? 'S.line=L;' : ''
    if (/^[\w$.]+$/.test(code)) return `{${line}S.depth=D-1;return ${code};}`
    return `{const z=${code};${line}S.depth=D-1;return z;}`
  }
  named(n, code) {
    for (const d of [...n.decorators].reverse())
      code = this.at(
        d.line,
        () => `callable(${this.expr(d)})(${state.track ? `back(${code},${d.line})` : code})`,
      )
    code = `${this.store(n.name)}=${code};`
    this.learn(n.name)
    return code
  }
  // Names in square brackets, as in `def first[T](a: list[T]) -> T`.
  typed(n, make) {
    if (!n.types.length) return make()
    const outer = this.scope
    this.scope = new Scope('types', outer)
    for (const x of n.types) this.scope.names.add(x)
    const code = make()
    this.scope = outer
    return code
  }

  // ---------- match ----------
  matches({ value, cases }) {
    const { flow } = this
    const before = new Set(flow.known)
    const v = this.id('m')
    let code = `const ${v}=${this.expr(value)};`
    const ends = []
    const labels = this.id('M')
    cases.forEach((c, i) => {
      this.line = c.line
      this.scope.used = 0
      flow.known = new Set(before)
      const names = new Map()
      const test = this.pattern(c.pattern, v, names)
      if (always(c.pattern) && !c.guard && i < cases.length - 1) this.unreachable(c.pattern)
      const set = [...names].map(([name, at]) => {
        const code = `${this.store(name)}=${at}`
        this.learn(name)
        return code
      })
      const kept = this.scope.used
      const guard = c.guard ? this.test(c.guard) : ''
      this.scope.used = kept
      const [body, after] = this.branch(c.body, flow.known)
      ends.push(after)
      const all =
        [test, set.length && `(${set.join(',')},true)`, guard].filter(Boolean).join('&&') || 'true'
      code += `${this.mark(c.line)}if(${all}){${body}break ${labels};}`
    })
    if (!cases.some((c) => always(c.pattern) && !c.guard)) ends.push(before)
    const live = ends.filter(Boolean)
    flow.known = live.length
      ? new Set([...live[0]].filter((x) => live.every((s) => s.has(x))))
      : new Set(before)
    return `${labels}:{${code}}`
  }
  unreachable(p) {
    while (p.p === 'as' || p.p === 'or') p = p.p === 'as' ? p.pattern : p.all.find(always)
    this.fail(
      `${p.name ? `name capture '${p.name}'` : 'wildcard'} makes remaining patterns unreachable`,
      p.line,
    )
  }
  // Code that checks `v` and puts captured values in temporary variables. '' always matches.
  pattern(p, v, names) {
    const keep = (name, from) => {
      if (names.has(name)) this.fail(`multiple assignments to name '${name}' in pattern`, p.line)
      names.set(name, from)
    }
    const and = (list) => list.filter(Boolean).join('&&')
    const part = (x, code) => {
      if (x.p === 'name' && !x.name) return ''
      const t = this.temp()
      return and([`(${t}=${code},true)`, this.pattern(x, t, names)])
    }
    switch (p.p) {
      case 'name':
        if (p.name) keep(p.name, v)
        return ''
      case 'as': {
        const code = this.pattern(p.pattern, v, names)
        keep(p.name, v)
        return code
      }
      case 'single':
        return `${v}===${this.value(p.value)}`
      case 'value':
        return `tr(eq(${v},${this.expr(p.value)}))`
      case 'or': {
        p.all.slice(0, -1).forEach((x) => always(x) && this.unreachable(x))
        let slots = null
        const codes = p.all.map((x) => {
          const own = new Map()
          const code = this.pattern(x, v, own)
          if (!slots) slots = new Map([...own.keys()].map((k) => [k, this.temp()]))
          else if (own.size !== slots.size || [...own.keys()].some((k) => !slots.has(k)))
            this.fail('alternative patterns bind different names', p.line)
          return (
            and([code, own.size && `(${[...own].map(([k, at]) => `${slots.get(k)}=${at}`)},true)`]) ||
            'true'
          )
        })
        for (const [k, t] of slots) keep(k, t)
        return `(${codes.map((c) => `(${c})`).join('||')})`
      }
      case 'seq': {
        const stars = p.items.filter((x) => x.p === 'star')
        if (stars.length > 1) this.fail('multiple starred names in sequence pattern', p.line)
        const at = p.items.findIndex((x) => x.p === 'star')
        const n = p.items.length - stars.length
        const t = this.temp()
        const items = p.items.map((x, i) => {
          if (x.p === 'star') {
            if (!x.name) return ''
            const list = this.temp()
            keep(x.name, list)
            return `(${list}=${t}.slice(${i},${t}.length-${n - i}),true)`
          }
          return part(x, at < 0 || i < at ? `${t}[${i}]` : `${t}[${t}.length-${p.items.length - i}]`)
        })
        return and([`(${t}=itemsOf(${v}))!==null`, `${t}.length${at < 0 ? '===' : '>='}${n}`, ...items])
      }
      case 'map': {
        const seen = new Set()
        for (const k of p.keys) {
          const id =
            k.type === 'Attr' ? null : JSON.stringify([k.type === 'Number' ? +k.text : (k.value ?? k.name)])
          if (id && seen.has(id))
            this.fail(
              `mapping pattern checks duplicate key (${k.type === 'String' ? `'${k.value}'` : (k.text ?? k.name)})`,
              p.line,
            )
          seen.add(id)
        }
        const keys = p.keys.map((k) => this.expr(k))
        const list = keys.map((k, i) => {
          const t = this.temp()
          return and([`(${t}=${v}.get(${k}))!==undefined`, this.pattern(p.values[i], t, names)])
        })
        if (p.rest) {
          const t = this.temp()
          keep(p.rest, t)
          list.push(`(${t}=withoutKeys(${v},[${keys}]),true)`)
        }
        return and([`${v} instanceof Dict`, ...list])
      }
      case 'class': {
        const twice = p.names.find((k, i) => p.names.indexOf(k) !== i)
        if (twice) this.fail(`attribute name repeated in class pattern: ${twice}`, p.line)
        const t = this.temp()
        const items = [...p.items, ...p.values].map((x, i) => part(x, `${t}[${i}]`))
        return and([
          `(${t}=partsOf(${v},${this.expr(p.cls)},${p.items.length},${q(p.names)}))!==null`,
          ...items,
        ])
      }
      case 'star':
        this.fail("can't use starred expression here", p.line)
    }
  }
  checkNonlocal(n) {
    for (const name of n.names) {
      let s = this.scope.parent
      while (s && !(s.kind === 'function' && s.names.has(name))) s = s.parent
      if (!s)
        this.fail(
          this.scope.kind === 'module'
            ? 'nonlocal declaration not allowed at module level'
            : `no binding for nonlocal '${name}' found`,
          n.line,
        )
    }
  }
  assignment(n) {
    const { targets, value } = n
    const [t] = targets
    let code = ''
    if (n.hint && this.scope.kind === 'class' && t.type === 'Name')
      code += `${this.scope.js}.notes.push({name:${q(t.name)},kind:${q(n.kind || '')}});`
    if (!value) return code
    if (targets.length === 1) {
      if (t.type === 'Name') {
        const v = this.expr(value)
        code += `${this.store(t.name)}=${v};`
        this.learn(t.name)
        return code
      }
      const literal = (value.type === 'Tuple' || value.type === 'List') && t.type === 'Tuple'
      if (
        literal &&
        value.items.length === t.items.length &&
        ![...value.items, ...t.items].some((x) => x.type === 'Star')
      ) {
        // a, b = b, a
        const list = value.items.map((x) => {
          if (x.type === 'Constant' || x.type === 'Number') return this.expr(x)
          const v = this.temp()
          code += `${v}=${this.expr(x)};`
          return v
        })
        return code + t.items.map((x, i) => this.assign(x, list[i])).join('')
      }
      if (this.stable(value)) return code + this.assign(t, this.expr(value))
    }
    const v = this.temp()
    return `${code}${v}=${this.expr(value)};${targets.map((x) => this.assign(x, v)).join('')}`
  }
  augment({ target: t, op, value }) {
    const f = 'i' + binary[op]
    // Numbers don’t care about the difference between a += b and a = a + b.
    if (t.type === 'Name' && value.type === 'Number' && '+-*%//'.includes(op) && op !== '/')
      return `${this.store(t.name)}=${this.arithmetic(op, t, value).replace(new RegExp(`:${binary[op]}\\((.*?)\\)\\)$`), `:${f}($1))`)};`
    if (t.type === 'Name')
      return `${this.store(t.name)}=${f}(${this.read(t.name).code},${this.expr(value)});`
    const [a, a2] = this.twice(t.value)
    const first = a === a2 ? '' : a + ';'
    if (t.type === 'Attr') {
      const name = this.mangle(t.name)
      const v = this.temp()
      return `${first}${v}=${f}(attr(${a2},${q(name)}),${this.expr(value)});if(${a2}?.ok$===true)${a2}.$${name}=${v};else setattr(${a2},${q(name)},${v});`
    }
    if (t.type === 'Slice') {
      const parts = [t.from, t.to, t.step].map((x) => (x ? this.twice(x) : ['null', 'null']))
      const before = parts.map(([x, y]) => (x === y ? '' : x + ';')).join('')
      const at = parts.map((p) => p[1]).join(',')
      return `${first}${before}setslice(${a2},${at},${f}(getslice(${a2},${at}),${this.expr(value)}));`
    }
    const [i, i2] = this.twice(t.index)
    return `${first}${i === i2 ? '' : i + ';'}setitem(${a2},${i2},${f}(getitem(${a2},${i2}),${this.expr(value)}));`
  }
  remove(t) {
    if (t.type === 'Tuple') return t.items.map((x) => this.remove(x)).join('')
    if (t.type === 'Name') {
      const at = this.store(t.name)
      return this.scope.kind === 'class'
        ? `delete ${at};`
        : `if(${at}===undefined)${this.read(t.name).code};${at}=undefined;`
    }
    if (t.type === 'Attr') return `delattr(${this.expr(t.value)},${q(this.mangle(t.name))});`
    if (t.type === 'Index') return `delitem(${this.expr(t.value)},${this.expr(t.index)});`
    return `setslice(${this.expr(t.value)},${this.slice(t)});`
  }
  tries({ body, handlers, orelse, last }) {
    const { flow } = this
    const before = new Set(flow.known)
    let code
    if (handlers.length) {
      const ok = orelse.length ? this.id('b') : ''
      const e = this.id('x')
      const [inside, after] = this.branch(body, before)
      const p = this.id('p')
      code = `try{${inside}${ok ? `${ok}=true;` : ''}}catch(${e}){${e}=caught(${e});S.depth=D;const ${p}=S.current;S.current=${e};try{`
      const old = this.handler
      this.handler = e
      const ends = [after]
      handlers.forEach((h, i) => {
        if (!h.test && i < handlers.length - 1) this.fail("default 'except:' must be last", h.line)
        this.line = h.line
        this.scope.used = 0
        flow.known = new Set(before)
        const test = h.test ? `matches(${e},${this.expr(h.test)})` : 'true'
        let start = ''
        if (h.name) start = this.assign({ type: 'Name', name: h.name }, e)
        const [part, end] = this.branch(h.body, flow.known)
        if (h.name) end?.delete(h.name)
        ends.push(end)
        code += `${i ? 'else ' : ''}${this.mark(h.line)}if(${test}){${start}${part}${h.name ? `${this.store(h.name)}=undefined;` : ''}}`
      })
      this.handler = old
      code += `else throw ${e}}finally{S.current=${p}}}`
      flow.known = new Set(after || before)
      if (ok) {
        const [more, end] = this.branch(orelse, after || before)
        ends[0] = end
        code = `{let ${ok}=false;${code}if(${ok}){${more}}}`
      }
      const live = ends.filter(Boolean)
      flow.known = live.length
        ? new Set([...live[0]].filter((x) => live.every((s) => s.has(x))))
        : new Set(before)
    } else {
      code = ''
      const [inside, after] = this.branch(body, before)
      code = `{${inside}}`
      flow.known = after || new Set(before)
    }
    if (last.length) {
      const known = flow.known
      const loops = this.loops
      const [end] = this.branch(last, before)
      this.loops = loops
      flow.known = known
      const [f, d, c] = ['f', 'd', 'c'].map((x) => this.id(x))
      // Give a JavaScript error its Python line before the next statements run.
      code = `{let ${f}=null;try{${code}}catch(x){throw ${f}=caught(x)}finally{const ${d}=S.depth,${c}=S.current;S.depth=D;if(${f}!==null)S.current=${f};try{${end}}finally{S.depth=${d};S.current=${c}}}}`
    }
    return code
  }
  withs({ items, body, line }) {
    const go = (i) => {
      if (i === items.length) return this.block(body)
      const [value, target] = items[i]
      const c = this.id('c')
      const v = this.id('v')
      const ok = this.id('b')
      const e = this.id('x')
      this.line = line
      const open = `const ${c}=${this.expr(value)};const ${v}=enter(${c});`
      const set = target ? this.assign(target, v) : ''
      const known = new Set(this.flow.known)
      const inside = go(i + 1)
      this.flow.known = known
      return `{${open}let ${ok}=true;try{${set}${inside}}catch(${e}){${ok}=false;${e}=caught(${e});S.depth=D;${this.mark(line)}if(!leave(${c},${e}))throw ${e}}finally{${this.mark(line)}if(${ok})leave(${c},null)}}`
    }
    return go(0)
  }

  // ---------- Functions and classes ----------
  path(name) {
    let out = name
    for (let s = this.scope; s; s = s.parent) {
      if (s.kind === 'function') out = s.name + '.<locals>.' + out
      else if (s.kind === 'class') out = s.name + '.' + out
    }
    return out
  }
  func(n, asMethod) {
    const { params: p, body, line } = n
    const outer = this.scope
    const kept = [this.line, this.loops, this.handler]
    if (p.twice) this.fail(`duplicate parameter '${p.twice[0]}' in function definition`, p.twice[1])
    const names = p.names.map((x) => this.mangle(x))
    const all = unique([...names, ...p.only, ...(p.rest ? [p.rest] : []), ...(p.extra ? [p.extra] : [])])
    const doc =
      n.type !== 'Lambda' && body[0]?.type === 'Expr' && body[0].value.type === 'String'
        ? body[0].value.value
        : undefined
    const meta = this.constant(
      q({
        name: n.name,
        qual: this.path(n.name),
        names,
        defaults: p.defaults.length,
        only: p.only,
        rest: !!p.rest,
        extra: !!p.extra,
        self: asMethod,
        posonly: p.posonly || 0,
        doc,
      }),
    )
    // Default values are worked out once, where the function is defined.
    const values = p.defaults.map((d) => this.expr(d))
    const only = Object.entries(p.onlyDefaults).map(([k, d]) => `${q(k)}:${this.expr(d)}`)
    const scope = new Scope('function', outer, { name: n.name, first: names[0] })
    for (const x of all) {
      scope.params.add(x)
      scope.names.add(x)
    }
    collect(scope, body)
    // Code without calls can’t recurse, so it doesn’t count.
    scope.guarded = holds(body, ['Try', 'With'])
    scope.counted = !scope.yields && (scope.guarded || holds(body, ['Call']))
    this.scope = scope
    this.loops = [null]
    this.handler = null
    const D = values.length || only.length ? this.id('d') : ''
    const complex = p.rest || p.extra || p.only.length
    const own = asMethod ? names.slice(1) : names
    let head = asMethod ? `var _${names[0]}=this;` : ''
    let signature
    if (complex) {
      const list = [...own, ...(p.rest ? [p.rest] : []), ...p.only, ...(p.extra ? [p.extra] : [])]
      signature = '...a'
      head += `a=bind(${meta},${D || 'null'},a);var ${list.map((x, i) => `_${x}=a[${i}]`).join(',')};`
    } else {
      signature = own.map((x) => '_' + x).join(',')
      const max = own.length
      const min = max - values.length
      head +=
        min === max
          ? `if(arguments.length!==${max})badArgs(${meta},arguments);`
          : `if(${min ? `arguments.length<${min}||` : ''}arguments.length>${max})badArgs(${meta},arguments);`
      values.forEach((_, i) => {
        const x = '_' + own[min + i]
        head += `if(${x}===undefined)${x}=${D}[${i}];`
      })
    }
    let code = this.block(body)
    const last = body.at(-1).type
    if (last !== 'Return' && last !== 'Raise') code += this.gives('null')
    if (state.track) head = 'let L=S.line,T;' + head
    if (scope.counted) head += 'const D=S.depth+1;if(D>S.limit)throw tooDeep();S.depth=D;'
    const vars = [
      ...[...scope.names].filter((x) => !scope.params.has(x)).map((x) => '_' + x),
      ...this.temps(scope),
    ]
    if (vars.length) code = `var ${vars.join(',')};` + code
    if (scope.yields)
      code = `return new Gen((function*(){let ${state.track ? 'L=S.line,' : ''}T,D=S.depth;${code}})(),${q(n.name)});`
    this.scope = outer
    ;[this.line, this.loops, this.handler] = kept
    void line
    // Mark the first line, so that a wrong call isn’t blamed on the function.
    const f = `function(${signature}){\x010\x02${head}${code}\x01${this.line}\x02}`
    const made = D
      ? `(${D}=>fn(${f},${meta},${D}))(defaults([${values.join(',')}],{${only.join(',')}}))`
      : `fn(${f},${meta})`
    const hints = [...(p.hints || []), ...(n.returns ? [['return', n.returns]] : [])]
    return this.hinted && n.type !== 'Lambda' ? this.withHints(made, hints) : made
  }
  // Type hints only run when the program asks for __annotations__, as in Python since 3.14.
  withHints(code, hints) {
    const { line } = this
    this.line = 0
    const list = hints.map(([k, e]) => `${q(k)},${this.expr(e)}`).join(',')
    this.line = line
    return `setHints(${code},()=>makeDict([${list}]))`
  }
  cls(n) {
    const outer = this.scope
    const kept = [this.line, this.loops, this.handler]
    const bases = this.items(n.bases)
    const kw = n.keywords.length ? ',' + this.keywords(n.keywords) : ''
    const js = this.id('C')
    const ns = this.id('n')
    const scope = new Scope('class', outer, { name: n.name, js, ns })
    const qual = this.path(n.name)
    collect(scope, n.body)
    this.scope = scope
    this.loops = [null]
    this.handler = null
    const hints = []
    for (const x of n.body)
      if (x.type === 'Assign' && x.hint) {
        if (x.simple) hints.push([x.targets[0].name, x.hintNode])
        const { hintNode: h } = x
        const base = h?.type === 'Index' ? h.value : h
        if (
          (base?.type === 'Name' && base.name === 'ClassVar') ||
          (base?.type === 'Attr' && base.name === 'ClassVar')
        )
          x.kind = 'ClassVar'
      }
    const first = n.body[0]
    const doc =
      first?.type === 'Expr' && first.value.type === 'String'
        ? `${ns}.__doc__=${this.string(first.value.value)};`
        : ''
    const body = this.block(n.body)
    let made = `done(${js})`
    if (this.hinted) made = this.withHints(made, hints)
    if (n.types.length) made = `generic(${made})`
    this.scope = outer
    const [line, loops, handler] = kept
    this.line = line
    this.loops = loops
    this.handler = handler
    const vars = [js, ...this.temps(scope)]
    const make =
      `function(a,b,c,d){\x010\x02const o=new K();switch(arguments.length){case 0:o.$__init__();break;case 1:o.$__init__(a);break;case 2:o.$__init__(a,b);break;` +
      `case 3:o.$__init__(a,b,c);break;case 4:o.$__init__(a,b,c,d);break;default:o.$__init__(...arguments)}return o\x01${line}\x02}`
    return `(()=>{var ${vars.join(',')};const K=function(){};${js}=cls(${make},K,${q(n.name)},${q(qual)},[${bases}]${kw});const ${ns}=${js}.ns;${doc}${body}${this.mark(line)}return ${js}=${made}})()`
  }
}
