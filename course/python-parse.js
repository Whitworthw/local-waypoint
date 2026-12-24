// Reads the part of Python that interview code uses and returns a syntax tree.
// Nothing here runs code. python.js turns the tree into JavaScript.
export class PySyntaxError extends Error {
  constructor(message, line, type = 'SyntaxError') {
    super(message)
    this.line = line
    this.type = type
  }
}
const words = new Set(
  'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(
    ' ',
  ),
)
const ops =
  /^(?:\*\*=|\/\/=|>>=|<<=|\.\.\.|->|:=|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|@=|\*\*|\/\/|<<|>>|[-+*/%@&|^~<>()[\]{},:.;=])/
const number = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][-+]?\d+)?|\d[\d_]*\.?(?:[eE][-+]?\d+)?)/
const escapes = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', 0: '\0', b: '\b', f: '\f', v: '\v', a: '\x07' }

function unescape(s, line) {
  return s.replace(/\\(?:\r?\n|x[\da-fA-F]{2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|N\{[^}]*\}|[\s\S])/g, (e) => {
    const c = e[1]
    if (c === '\n' || c === '\r') return ''
    if ('xuU'.includes(c) && e.length > 2) return String.fromCodePoint(parseInt(e.slice(2), 16))
    if (c === 'N') throw new PySyntaxError('\\N{…} names aren’t supported here', line)
    return escapes[c] ?? e
  })
}
export function lex(source, startLine = 1, inner = false) {
  const tokens = []
  const indents = [0]
  const open = []
  let i = 0
  let line = startLine
  let fresh = !inner
  const push = (t, v, extra) => tokens.push({ t, v, line, ...extra })
  source = source.replace(/\r\n?/g, '\n')
  while (i < source.length) {
    if (fresh) {
      let width = 0
      let j = i
      for (; source[j] === ' ' || source[j] === '\t'; j++) width += source[j] === '\t' ? 8 - (width % 8) : 1
      if (source[j] === '#') while (j < source.length && source[j] !== '\n') j++
      if (source[j] === '\n') {
        i = j + 1
        line++
        continue
      }
      if (j >= source.length) break
      i = j
      fresh = false
      if (width > indents.at(-1)) {
        indents.push(width)
        push('indent')
      } else {
        while (width < indents.at(-1)) {
          indents.pop()
          push('dedent')
        }
        if (width !== indents.at(-1))
          throw new PySyntaxError('unindent does not match any outer indentation level', line, 'IndentationError')
      }
    }
    const c = source[i]
    if (c === '\n') {
      if (!open.length && !inner) {
        push('newline')
        fresh = true
      }
      line++
      i++
      continue
    }
    if (c === ' ' || c === '\t' || c === '\f') {
      i++
      continue
    }
    if (c === '#') {
      while (i < source.length && source[i] !== '\n') i++
      continue
    }
    if (c === '\\' && source[i + 1] === '\n') {
      i += 2
      line++
      continue
    }
    const rest = source.slice(i, i + 80)
    const quote = /^([rRbBuUfF]{0,2})('''|"""|'|")/.exec(rest)
    if (quote) {
      const [all, prefix, q] = quote
      const flags = prefix.toLowerCase()
      if (flags.includes('b')) throw new PySyntaxError('bytes aren’t supported here', line)
      const from = line
      let j = i + all.length
      let depth = 0
      for (; ; j++) {
        if (j >= source.length || (q.length === 1 && source[j] === '\n' && !depth))
          throw new PySyntaxError(`unterminated ${q.length > 1 ? 'triple-quoted ' : ''}string literal`, from)
        if (source[j] === '\\') {
          if (source[j + 1] === '\n') line++
          j++
          continue
        }
        if (source[j] === '\n') line++
        // Inside the braces of an f-string, the same quote may appear again.
        if (flags.includes('f')) {
          if (source[j] === '{' && !depth && source[j + 1] === '{') {
            j++
            continue
          }
          if (source[j] === '{') depth++
          else if (source[j] === '}' && depth) depth--
        }
        if (!depth && source.startsWith(q, j)) break
        if (depth && q.length === 1 && source.startsWith(q, j) && !/\}/.test(source.slice(j, j + 200).split('\n')[0])) break
      }
      const raw = source.slice(i + all.length, j)
      const end = line
      line = from
      if (flags.includes('f')) push('fstring', raw, { raw: flags.includes('r') })
      else push('string', flags.includes('r') ? raw : unescape(raw, line))
      line = end
      i = j + q.length
      continue
    }
    const n = /^[\d.]/.test(rest) && number.exec(rest)
    if (n && n[0] !== '.') {
      const all = number.exec(source.slice(i, i + 5000))[0]
      i += all.length
      if (/^[jJ]/.test(source.slice(i))) throw new PySyntaxError('complex numbers aren’t supported here', line)
      if (/^\w/.test(source.slice(i))) throw new PySyntaxError('invalid decimal literal', line)
      if (/^0\d*[1-9]/.test(all) && /^\d+$/.test(all))
        throw new PySyntaxError('leading zeros in decimal integer literals are not permitted', line)
      push('number', all.replaceAll('_', ''))
      continue
    }
    const name = /^[\p{L}\p{Nl}_][\p{L}\p{Mn}\p{Mc}\p{Nd}\p{Nl}\p{Pc}]*/u.exec(source.slice(i, i + 300))
    if (name) {
      i += name[0].length
      push(words.has(name[0]) ? 'word' : 'name', name[0])
      continue
    }
    const op = ops.exec(rest)
    if (!op) {
      const curly = { '“': '"', '”': '"', '‘': "'", '’': "'" }[c]
      throw new PySyntaxError(
        curly ? `invalid character '${c}'. Use a straight quote: ${curly}` : `invalid character '${c}'`,
        line,
      )
    }
    const v = op[0]
    i += v.length
    if ('([{'.includes(v)) open.push([v, line])
    else if (')]}'.includes(v)) {
      const last = open.pop()
      if (!last) throw new PySyntaxError(`unmatched '${v}'`, line)
      if ('([{'.indexOf(last[0]) !== ')]}'.indexOf(v))
        throw new PySyntaxError(`closing parenthesis '${v}' does not match opening parenthesis '${last[0]}'`, line)
    }
    push('op', v)
  }
  if (open.length) throw new PySyntaxError(`'${open[0][0]}' was never closed`, open[0][1])
  if (!inner) {
    if (tokens.length && tokens.at(-1).t !== 'newline') push('newline')
    while (indents.length > 1) {
      indents.pop()
      push('dedent')
    }
  }
  push('end')
  return tokens
}

const compare = new Set(['==', '!=', '<', '>', '<=', '>='])
const binary = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%', '@']]
const augmented = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=', '&=', '|=', '^=', '<<=', '>>='])

export function parse(source) {
  return new Parser(lex(source)).module()
}
export function parseExpression(source) {
  const p = new Parser(lex(source.trim(), 1, true))
  const value = p.tuple()
  if (p.next.t !== 'end') p.fail('invalid syntax')
  return value
}
class Parser {
  constructor(tokens) {
    this.tokens = tokens
    this.i = 0
  }
  get next() {
    return this.tokens[this.i]
  }
  is(v) {
    const n = this.next
    return (n.t === 'op' || n.t === 'word') && n.v === v
  }
  take(v) {
    if (this.is(v)) return this.tokens[this.i++]
  }
  need(v, message) {
    const got = this.take(v)
    if (got) return got
    if (v === ':') this.fail(message || "expected ':'")
    this.fail(message || 'invalid syntax')
  }
  fail(message, line = this.next.line, type) {
    // An error at the start of a line usually belongs to the line before.
    throw new PySyntaxError(message, this.next.t === 'end' ? this.tokens[Math.max(0, this.i - 1)].line : line, type)
  }
  name() {
    if (this.next.t !== 'name') this.fail('invalid syntax')
    return this.tokens[this.i++].v
  }
  node(type, props, line) {
    return { type, line, ...props }
  }
  module() {
    const body = []
    while (this.next.t !== 'end') {
      if (this.next.t === 'indent') this.fail('unexpected indent', undefined, 'IndentationError')
      body.push(...this.statement())
    }
    return body
  }
  block(what) {
    this.need(':')
    if (this.next.t !== 'newline') return this.simpleLine()
    this.i++
    if (this.next.t !== 'indent')
      this.fail(`expected an indented block after ${what}`, undefined, 'IndentationError')
    this.i++
    const body = []
    while (this.next.t !== 'dedent' && this.next.t !== 'end') {
      if (this.next.t === 'indent') this.fail('unexpected indent', undefined, 'IndentationError')
      body.push(...this.statement())
    }
    if (this.next.t === 'dedent') this.i++
    return body
  }
  simpleLine() {
    const list = [this.simple()]
    while (this.take(';')) if (this.next.t !== 'newline') list.push(this.simple())
    if (this.next.t !== 'newline') {
      const n = this.next
      if (n.t === 'op' && n.v === '=') this.fail("invalid syntax. Maybe you meant '==' instead of '='?")
      this.fail('invalid syntax')
    }
    this.i++
    return list
  }
  statement() {
    const { t, v, line } = this.next
    if (t === 'op' && v === '@') return [this.decorated()]
    if (t !== 'word') {
      if (t === 'name' && v === 'match' && this.looksLikeMatch())
        this.fail('match statements aren’t supported here. Use if and elif.')
      return this.simpleLine()
    }
    switch (v) {
      case 'if':
        return [this.ifs()]
      case 'while': {
        this.i++
        const test = this.named()
        const body = this.block("'while' statement")
        return [this.node('While', { test, body, orelse: this.otherwise() }, line)]
      }
      case 'for': {
        this.i++
        const target = this.targets('in')
        this.need('in')
        const iter = this.tuple()
        const body = this.block("'for' statement")
        return [this.node('For', { target, iter, body, orelse: this.otherwise() }, line)]
      }
      case 'def':
        return [this.def([])]
      case 'class':
        return [this.cls([])]
      case 'try':
        return [this.tries()]
      case 'with': {
        this.i++
        const items = []
        do {
          const value = this.test()
          items.push([value, this.take('as') ? this.target(this.or()) : null])
        } while (this.take(','))
        return [this.node('With', { items, body: this.block("'with' statement") }, line)]
      }
      case 'async':
      case 'await':
        this.fail('async code isn’t supported here')
    }
    return this.simpleLine()
  }
  looksLikeMatch() {
    // `match x:` starts a statement, `match = 1` or `match(…)` doesn't.
    let depth = 0
    const n = this.tokens[this.i + 1]
    if (n.t === 'op' && ['=', '.', ',', ')', ':', ';'].includes(n.v)) return false
    if (n.t === 'newline') return false
    for (let i = this.i + 1; this.tokens[i].t !== 'newline'; i++) {
      const x = this.tokens[i]
      if (x.t !== 'op') continue
      if ('([{'.includes(x.v)) depth++
      if (')]}'.includes(x.v)) depth--
      if (!depth && x.v === ':') return this.tokens[i + 1].t === 'newline'
      if (!depth && (x.v === '=' || augmented.has(x.v))) return false
    }
    return false
  }
  otherwise() {
    return this.take('else') ? this.block("'else' statement") : []
  }
  ifs() {
    const { line } = this.tokens[this.i++]
    const test = this.named()
    if (this.is('=')) this.fail("invalid syntax. Maybe you meant '==' instead of '='?")
    const body = this.block("'if' statement")
    const orelse = this.is('elif') ? [this.ifs()] : this.otherwise()
    return this.node('If', { test, body, orelse }, line)
  }
  decorated() {
    const list = []
    while (this.take('@')) {
      list.push(this.named())
      if (this.next.t !== 'newline') this.fail('invalid syntax')
      this.i++
    }
    if (this.is('def')) return this.def(list)
    if (this.is('class')) return this.cls(list)
    this.fail('invalid syntax')
  }
  def(decorators) {
    const { line } = this.need('def')
    const name = this.name()
    this.need('(', "expected '('")
    const params = this.params(')', true)
    this.need(')')
    if (this.take('->')) this.test()
    const body = this.block('function definition')
    return this.node('Def', { name, params, body, decorators }, line)
  }
  params(end, hints) {
    const p = { names: [], defaults: [], rest: null, only: [], onlyDefaults: {}, extra: null }
    let star = false
    while (!this.is(end)) {
      if (this.take('/')) {
        p.posonly = p.names.length
        this.take(',')
        continue
      }
      if (this.take('**')) {
        p.extra = this.name()
        if (hints && this.take(':')) this.test()
      } else if (this.take('*')) {
        star = true
        if (!this.is(',')) {
          p.rest = this.name()
          if (hints && this.take(':')) this.test()
        }
      } else {
        const name = this.name()
        if ([...p.names, ...p.only].includes(name))
          this.fail(`duplicate argument '${name}' in function definition`)
        if (hints && this.take(':')) this.test()
        const value = this.take('=') ? this.test() : null
        if (star) {
          p.only.push(name)
          if (value) p.onlyDefaults[name] = value
        } else {
          if (!value && p.defaults.length) this.fail('parameter without a default follows parameter with a default')
          p.names.push(name)
          if (value) p.defaults.push(value)
        }
      }
      if (!this.take(',')) break
    }
    return p
  }
  cls(decorators) {
    const { line } = this.need('class')
    const name = this.name()
    let bases = []
    let keywords = []
    if (this.take('(')) ({ args: bases, keywords } = this.args())
    return this.node('Class', { name, bases, keywords, body: this.block('class definition'), decorators }, line)
  }
  tries() {
    const { line } = this.need('try')
    const body = this.block("'try' statement")
    const handlers = []
    while (this.is('except')) {
      const at = this.tokens[this.i++].line
      if (this.is('*')) this.fail('except* isn’t supported here')
      let test = null
      let name = null
      if (!this.is(':')) {
        test = this.tuple()
        if (this.take('as')) name = this.name()
      }
      handlers.push({ test, name, line: at, body: this.block("'except' statement") })
    }
    const orelse = this.take('else') ? this.block("'else' statement") : []
    const last = this.take('finally') ? this.block("'finally' statement") : []
    if (!handlers.length && !last.length) this.fail("expected 'except' or 'finally' block")
    return this.node('Try', { body, handlers, orelse, last }, line)
  }
  simple() {
    const { t, v, line } = this.next
    if (t === 'word') {
      const one = { pass: 'Pass', break: 'Break', continue: 'Continue' }[v]
      if (one) {
        this.i++
        return this.node(one, {}, line)
      }
      if (v === 'return') {
        this.i++
        const value = this.next.t === 'newline' || this.is(';') ? null : this.tuple()
        return this.node('Return', { value }, line)
      }
      if (v === 'global' || v === 'nonlocal') {
        this.i++
        const names = [this.name()]
        while (this.take(',')) names.push(this.name())
        return this.node('Scope', { kind: v, names }, line)
      }
      if (v === 'raise') {
        this.i++
        const value = this.next.t === 'newline' || this.is(';') ? null : this.test()
        return this.node('Raise', { value, cause: value && this.take('from') ? this.test() : null }, line)
      }
      if (v === 'assert') {
        this.i++
        const test = this.test()
        return this.node('Assert', { test, message: this.take(',') ? this.test() : null }, line)
      }
      if (v === 'del') {
        this.i++
        const target = this.target(this.tuple())
        return this.node('Del', { targets: target.type === 'Tuple' ? target.items : [target] }, line)
      }
      if (v === 'import') {
        this.i++
        const names = []
        do {
          let module = this.name()
          while (this.take('.')) module += '.' + this.name()
          names.push([module, this.take('as') ? this.name() : module.split('.')[0]])
        } while (this.take(','))
        return this.node('Import', { names }, line)
      }
      if (v === 'from') {
        this.i++
        let module = this.name()
        while (this.take('.')) module += '.' + this.name()
        this.need('import')
        if (this.take('*')) return this.node('From', { module, names: '*' }, line)
        const wrapped = this.take('(')
        const names = []
        do {
          if (wrapped && this.is(')')) break
          const name = this.name()
          names.push([name, this.take('as') ? this.name() : name])
        } while (this.take(','))
        if (wrapped) this.need(')')
        return this.node('From', { module, names }, line)
      }
    }
    if (t === 'name' && v === 'print' && this.tokens[this.i + 1].t === 'string')
      this.fail("Missing parentheses in call to 'print'. Did you mean print(...)?")
    const first = this.is('yield') ? this.yields() : this.tuple()
    const n = this.next
    if (n.t === 'op' && augmented.has(n.v)) {
      this.i++
      if (!['Name', 'Attr', 'Index'].includes(first.type))
        this.fail("'" + describe(first) + "' is an illegal expression for augmented assignment")
      const value = this.is('yield') ? this.yields() : this.tuple()
      return this.node('Augment', { target: first, op: n.v.slice(0, -1), value }, line)
    }
    if (this.take(':')) {
      const hintNode = this.test()
      const value = this.take('=') ? (this.is('yield') ? this.yields() : this.tuple()) : null
      const target = this.target(first)
      if (target.type === 'Tuple') this.fail('only single target (not tuple) can be annotated')
      return this.node('Assign', { targets: [target], value, hint: true, hintNode }, line)
    }
    if (this.is('=')) {
      const targets = [first]
      let value
      while (this.take('=')) {
        value = this.is('yield') ? this.yields() : this.tuple()
        targets.push(value)
      }
      targets.pop()
      return this.node('Assign', { targets: targets.map((x) => this.target(x)), value }, line)
    }
    if (n.t === 'op' && (n.v === '+' || n.v === '-') && first.type === 'Name') this.fail('invalid syntax')
    return this.node('Expr', { value: first }, line)
  }
  // Check that something can be assigned to.
  target(e) {
    if (['Name', 'Attr', 'Index', 'Slice'].includes(e.type)) return e
    if (e.type === 'Star') return { ...e, value: this.target(e.value) }
    if (e.type === 'Tuple' || e.type === 'List')
      return { ...e, type: 'Tuple', items: e.items.map((x) => this.target(x)) }
    throw new PySyntaxError(
      `cannot assign to ${describe(e)} here. Maybe you meant '==' instead of '='?`,
      e.line,
    )
  }
  targets(end) {
    const { line } = this.next
    const items = []
    let comma = false
    do {
      if (this.is(end)) break
      const star = this.take('*')
      const e = this.binary(0)
      items.push(this.target(star ? this.node('Star', { value: e }, line) : e))
      comma = this.is(',')
    } while (this.take(','))
    return items.length === 1 && !comma ? items[0] : this.node('Tuple', { items }, line)
  }
  yields() {
    const { line } = this.need('yield')
    if (this.take('from')) return this.node('Yield', { from: true, value: this.test() }, line)
    const empty = this.next.t === 'newline' || this.is(')') || this.is(']')
    return this.node('Yield', { value: empty ? null : this.tuple() }, line)
  }
  starred() {
    const { line } = this.next
    if (this.take('*')) return this.node('Star', { value: this.or() }, line)
    return this.named()
  }
  ends() {
    const n = this.next
    return (
      n.t === 'newline' ||
      n.t === 'end' ||
      (n.t === 'op' && (/^[)\]}:;=]$/.test(n.v) || augmented.has(n.v))) ||
      (n.t === 'word' && ['for', 'in', 'as'].includes(n.v))
    )
  }
  tuple() {
    const { line } = this.next
    const first = this.starred()
    if (!this.is(',')) {
      if (first.type === 'Star') this.fail("can't use starred expression here")
      return first
    }
    const items = [first]
    while (this.take(',')) {
      if (this.ends()) break
      items.push(this.starred())
    }
    return this.node('Tuple', { items }, line)
  }
  named() {
    if (this.next.t === 'name' && this.tokens[this.i + 1].t === 'op' && this.tokens[this.i + 1].v === ':=') {
      const { line } = this.next
      const name = this.name()
      this.i++
      return this.node('Walrus', { name, value: this.test() }, line)
    }
    return this.test()
  }
  test() {
    const { line } = this.next
    if (this.take('lambda')) {
      const params = this.params(':', false)
      this.need(':')
      return this.node('Lambda', { params, value: this.test() }, line)
    }
    const value = this.or()
    if (!this.is('if')) return value
    this.i++
    const test = this.or()
    this.need('else', "expected 'else' after 'if' expression")
    return this.node('IfExp', { test, body: value, orelse: this.test() }, line)
  }
  or() {
    const left = this.and()
    if (!this.is('or')) return left
    const items = [left]
    while (this.take('or')) items.push(this.and())
    return this.node('Bool', { op: 'or', items }, left.line)
  }
  and() {
    const left = this.not()
    if (!this.is('and')) return left
    const items = [left]
    while (this.take('and')) items.push(this.not())
    return this.node('Bool', { op: 'and', items }, left.line)
  }
  not() {
    const { line } = this.next
    if (this.take('not')) return this.node('Not', { value: this.not() }, line)
    return this.comparison()
  }
  comparison() {
    const left = this.binary(0)
    const rest = []
    for (;;) {
      const n = this.next
      if (n.t === 'op' && compare.has(n.v)) {
        this.i++
        rest.push([n.v, this.binary(0)])
      } else if (this.take('in')) rest.push(['in', this.binary(0)])
      else if (this.is('not') && this.tokens[this.i + 1].v === 'in') {
        this.i += 2
        rest.push(['not in', this.binary(0)])
      } else if (this.take('is')) rest.push([this.take('not') ? 'is not' : 'is', this.binary(0)])
      else break
    }
    return rest.length ? this.node('Compare', { left, rest }, left.line) : left
  }
  binary(level) {
    if (level === binary.length) return this.unary()
    let left = this.binary(level + 1)
    while (this.next.t === 'op' && binary[level].includes(this.next.v)) {
      const { v, line } = this.tokens[this.i++]
      if (v === '@') this.fail('matrix multiplication isn’t supported here', line)
      left = this.node('Binary', { op: v, left, right: this.binary(level + 1) }, left.line)
    }
    return left
  }
  unary() {
    const { t, v, line } = this.next
    if (t === 'op' && (v === '-' || v === '+' || v === '~')) {
      this.i++
      return this.node('Unary', { op: v, value: this.unary() }, line)
    }
    const base = this.postfix()
    if (this.take('**')) return this.node('Binary', { op: '**', left: base, right: this.unary() }, line)
    return base
  }
  postfix() {
    let e = this.atom()
    for (;;) {
      // Python reports a method call on the line of its name, and everything else where it starts.
      const { line } = e
      if (this.take('.')) {
        const at = this.next.line
        e = this.node('Attr', { value: e, name: this.name() }, at)
      } else if (this.take('(')) e = this.node('Call', { value: e, ...this.args() }, line)
      else if (this.take('[')) {
        e = this.subscript(e, line)
        this.need(']')
      } else return e
    }
  }
  subscript(value, line) {
    const part = () => (this.is(':') || this.is(']') || this.is(',') ? null : this.named())
    const from = part()
    if (this.take(':')) {
      const to = part()
      const step = this.take(':') ? part() : null
      if (this.is(',')) this.fail('slices with several dimensions aren’t part of Python lists')
      return this.node('Slice', { value, from, to, step }, line)
    }
    if (!from) this.fail('invalid syntax')
    if (!this.is(',')) return this.node('Index', { value, index: from }, line)
    const items = [from]
    while (this.take(',')) if (!this.is(']')) items.push(this.named())
    return this.node('Index', { value, index: this.node('Tuple', { items }, line) }, line)
  }
  args() {
    const args = []
    const keywords = []
    while (!this.is(')')) {
      const { line } = this.next
      if (this.take('**')) keywords.push([null, this.test()])
      else if (this.take('*')) args.push(this.node('Star', { value: this.test() }, line))
      else if (this.next.t === 'name' && this.tokens[this.i + 1].t === 'op' && this.tokens[this.i + 1].v === '=') {
        const name = this.name()
        this.i++
        keywords.push([name, this.test()])
      } else {
        const e = this.named()
        if (this.is('for')) args.push(this.comprehension('gen', { item: e }, line))
        else {
          if (keywords.length) this.fail('positional argument follows keyword argument')
          args.push(e)
        }
      }
      if (!this.take(',')) break
    }
    if (!this.is(')')) this.fail('invalid syntax. Perhaps you forgot a comma?')
    this.i++
    return { args, keywords }
  }
  comprehension(kind, props, line) {
    const parts = []
    while (this.is('for') || this.is('async')) {
      if (this.is('async')) this.fail('async code isn’t supported here')
      this.i++
      const target = this.targets('in')
      this.need('in')
      const iter = this.or()
      const tests = []
      while (this.take('if')) tests.push(this.condition())
      parts.push({ target, iter, tests })
    }
    return this.node('Comp', { kind, ...props, parts }, line)
  }
  condition() {
    if (this.next.t === 'name' && this.tokens[this.i + 1].v === ':=') return this.named()
    return this.or()
  }
  atom() {
    const token = this.next
    const { t, v, line } = token
    if (t === 'name') {
      this.i++
      return this.node('Name', { name: v }, line)
    }
    if (t === 'number') {
      this.i++
      return this.node('Number', { text: v }, line)
    }
    if (t === 'string' || t === 'fstring') {
      const parts = []
      while (this.next.t === 'string' || this.next.t === 'fstring') {
        const s = this.tokens[this.i++]
        if (s.t === 'string') parts.push(s.v)
        else parts.push(...fstring(s))
      }
      return parts.every((p) => typeof p === 'string')
        ? this.node('String', { value: parts.join('') }, line)
        : this.node('Format', { parts }, line)
    }
    if (t === 'word' && ['True', 'False', 'None'].includes(v)) {
      this.i++
      return this.node('Constant', { name: v }, line)
    }
    if (this.take('...')) return this.node('Constant', { name: 'Ellipsis' }, line)
    if (this.take('(')) {
      if (this.take(')')) return this.node('Tuple', { items: [] }, line)
      if (this.is('yield')) {
        const y = this.yields()
        this.need(')')
        return y
      }
      const first = this.starred()
      if (this.is('for')) {
        const gen = this.comprehension('gen', { item: first }, line)
        this.need(')')
        return gen
      }
      if (!this.is(',')) {
        this.need(')', 'invalid syntax. Perhaps you forgot a comma?')
        return first
      }
      const items = [first]
      while (this.take(',')) if (!this.is(')')) items.push(this.starred())
      this.need(')', 'invalid syntax. Perhaps you forgot a comma?')
      return this.node('Tuple', { items }, line)
    }
    if (this.take('[')) {
      const items = []
      if (!this.is(']')) {
        items.push(this.starred())
        if (this.is('for')) {
          const list = this.comprehension('list', { item: items[0] }, line)
          this.need(']')
          return list
        }
        while (this.take(',')) if (!this.is(']')) items.push(this.starred())
      }
      this.need(']', 'invalid syntax. Perhaps you forgot a comma?')
      return this.node('List', { items }, line)
    }
    if (this.take('{')) return this.braces(line)
    if (t === 'newline' || t === 'end') this.fail('invalid syntax. The line ends too early.')
    if (t === 'word') this.fail(`invalid syntax near '${v}'`)
    this.fail(t === 'indent' ? 'unexpected indent' : 'invalid syntax')
  }
  braces(line) {
    const entries = []
    const items = []
    if (!this.is('}')) {
      for (;;) {
        if (this.take('**')) entries.push([null, this.or()])
        else {
          const first = this.starred()
          if (this.take(':')) {
            const value = this.test()
            if (this.is('for')) {
              const dict = this.comprehension('dict', { item: first, value }, line)
              this.need('}')
              return dict
            }
            entries.push([first, value])
          } else {
            if (this.is('for')) {
              const set = this.comprehension('set', { item: first }, line)
              this.need('}')
              return set
            }
            items.push(first)
          }
        }
        if (!this.take(',') || this.is('}')) break
      }
    }
    this.need('}', 'invalid syntax. Perhaps you forgot a comma?')
    if (items.length && entries.length) this.fail('invalid syntax')
    return items.length ? this.node('Set', { items }, line) : this.node('Dict', { entries }, line)
  }
}
// Split an f-string into text and { value, show, spec } parts.
function fstring({ v: raw, line, raw: plain }) {
  const parts = []
  let text = ''
  const flush = () => {
    if (text) parts.push(plain ? text : unescape(text, line))
    text = ''
  }
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i]
    if ((c === '{' || c === '}') && raw[i + 1] === c) {
      text += c
      i++
      continue
    }
    if (c === '}') throw new PySyntaxError("f-string: single '}' is not allowed", line)
    if (c !== '{') {
      text += c
      if (c === '\\' && i + 1 < raw.length) text += raw[++i]
      continue
    }
    flush()
    let depth = 0
    let quote = ''
    let j = i + 1
    let colon = -1
    let bang = -1
    for (; j < raw.length; j++) {
      const x = raw[j]
      if (quote) {
        if (x === '\\') j++
        else if (x === quote) quote = ''
        continue
      }
      if (colon < 0 && (x === '"' || x === "'")) quote = x
      else if ('([{'.includes(x)) depth++
      else if (x === '}' && !depth) break
      else if (')]}'.includes(x)) depth--
      else if (x === ':' && !depth && colon < 0) colon = j
      else if (x === '!' && !depth && colon < 0 && raw[j + 1] !== '=') bang = j
    }
    if (j >= raw.length) throw new PySyntaxError("f-string: expecting '}'", line)
    const end = bang > 0 ? bang : colon > 0 ? colon : j
    let code = raw.slice(i + 1, end)
    let show = bang > 0 ? raw[bang + 1] : null
    if (/[^=!<>]=\s*$/.test(code)) {
      parts.push(code)
      code = code.replace(/=\s*$/, '')
      if (!show && colon < 0) show = 'r'
    }
    if (!code.trim()) throw new PySyntaxError('f-string: valid expression required before }', line)
    const inner = new Parser(lex(code, line, true))
    const value = inner.tuple()
    if (inner.next.t !== 'end') throw new PySyntaxError('f-string: invalid syntax', line)
    const spec = colon > 0 ? fstring({ v: raw.slice(colon + 1, j), line, raw: plain }) : []
    parts.push({ value, show, spec })
    i = j
  }
  flush()
  return parts
}
function describe(e) {
  return (
    {
      Call: 'function call',
      Number: 'literal',
      String: 'literal',
      Constant: e.name,
      Compare: 'comparison',
      Dict: 'dict literal',
      Set: 'set display',
      Tuple: 'tuple',
      List: 'list',
      Comp: 'comprehension',
      IfExp: 'conditional expression',
    }[e.type] || 'expression'
  )
}
