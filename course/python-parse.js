// Reads the part of Python that interview code uses and returns a syntax tree.
// Nothing here runs code. python.js turns the tree into JavaScript.
//
// Mistakes get the same message and line as in Python 3.15. Python reads a broken file twice: once to see
// that it’s broken, and once more to look for well-known mistakes. This parser looks for those mistakes at
// the place where it gets stuck, so correct code never pays for it. docs/python.md explains the details.
export class PySyntaxError extends Error {
  constructor(message, line, type = 'SyntaxError') {
    super(message)
    this.line = line
    this.type = type
  }
}
const set = (s) => new Set(s.split(' '))
const words = set(
  'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield',
)
const soft = set('match case type _ lazy')
const escapes = {
  n: '\n',
  t: '\t',
  r: '\r',
  '\\': '\\',
  "'": "'",
  '"': '"',
  b: '\b',
  f: '\f',
  v: '\v',
  a: '\x07',
}
const hexDigits = { x: 2, u: 4, U: 8 }

function unescape(s, line) {
  if (!s.includes('\\')) return s
  return s.replace(
    /\\(?:\r?\n|[0-7]{1,3}|x[\da-fA-F]{0,2}|u[\da-fA-F]{0,4}|U[\da-fA-F]{0,8}|N(?:\{[^}]*\})?|[\s\S])/g,
    (e, at) => {
      const c = e[1]
      const n = hexDigits[c]
      if (c === '\n' || c === '\r') return ''
      if (c >= '0' && c <= '7') return String.fromCodePoint(parseInt(e.slice(1), 8))
      if (c === 'N' && e.length > 2) throw new PySyntaxError('\\N{…} names aren’t supported here', line)
      const bad = (from, why) =>
        new PySyntaxError(
          `(unicode error) 'unicodeescape' codec can't decode bytes in position ${at}-${at + from - 1}: ${why}`,
          line,
        )
      if (c === 'N') throw bad(e.length, 'malformed \\N character escape')
      if (n) {
        if (e.length < n + 2) throw bad(e.length, `truncated \\${c}${'X'.repeat(n)} escape`)
        const code = parseInt(e.slice(2), 16)
        if (code > 0x10ffff) throw bad(e.length, 'illegal Unicode character')
        return String.fromCodePoint(code)
      }
      return escapes[c] ?? e
    },
  )
}

// ---------- From text to tokens ----------
const blank = /[ \t\f]*/y
const nameAt = /[\p{ID_Start}_]\p{ID_Continue}*/uy
const opAt =
  /\*\*=|\/\/=|>>=|<<=|\.\.\.|->|:=|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|@=|\*\*|\/\/|<<|>>|[-+*/%@&|^~<>()[\]{},:.;=!$?`]/y
const quoteAt = /([a-zA-Z]{0,2})('''|"""|'|")/y
const digits = /\d(?:_?\d)*/y
const exponent = /[eE][-+]?\d(?:_?\d)*/y
const based = {
  x: [/(?:_?[\da-fA-F])*/y, 'hexadecimal'],
  o: [/(?:_?[0-7])*/y, 'octal'],
  b: [/(?:_?[01])*/y, 'binary'],
}

class Lexer {
  constructor(source, line = 1) {
    this.s = source
    this.i = 0
    this.line = line
    this.tokens = []
    this.open = []
    this.strings = [] // the f-strings around the current place
    this.lost = null // the bracket that is never closed
  }
  fail(message, line = this.line, type) {
    throw new PySyntaxError(message, line, type)
  }
  // For mistakes that the parser finds in Python, so that an earlier mistake comes first.
  later(message) {
    const e = new PySyntaxError(message, this.line)
    e.late = true
    throw e
  }
  push(t, v, extra) {
    this.tokens.push({ t, v, line: this.line, level: this.open.length, ...extra })
  }
  match(re) {
    re.lastIndex = this.i
    const m = re.exec(this.s)
    if (m) this.i = re.lastIndex
    return m
  }
  // A mistake in the tokens only counts when the parser gets there, or when nothing before it is wrong.
  program() {
    const { tokens } = this
    try {
      this.read()
    } catch (e) {
      if (!(e instanceof PySyntaxError)) throw e
      this.error = e
      this.tokens = tokens
      this.line = e.line
      // An f-string that starts well, but has a mistake between its braces.
      this.push(e.late ? 'late' : 'error', e)
    }
    this.push('end', undefined, { lost: this.lost })
    return this
  }
  read() {
    const { s } = this
    const indents = [[0, 0]]
    while (this.i < s.length) {
      // The start of a line, outside brackets. A tab goes to the next column that’s a multiple of 8.
      let width = 0
      let strict = 0
      let joined
      for (; ; this.i++) {
        const c = s[this.i]
        if (c === ' ') {
          width++
          strict++
        } else if (c === '\t') {
          width = (Math.floor(width / 8) + 1) * 8
          strict++
        } else if (c === '\f') width = strict = 0
        else if (c === '\\') {
          this.continued()
          joined ??= [width, strict]
          this.i--
        } else break
      }
      if (joined?.[0]) [width, strict] = joined
      if (s[this.i] === '#') this.comment()
      if (this.i >= s.length) break
      if (s[this.i] === '\n') {
        this.i++
        this.line++
        continue
      }
      const tabs = () =>
        this.fail('inconsistent use of tabs and spaces in indentation', this.line, 'TabError')
      const [top, topStrict] = indents.at(-1)
      if (width === top) {
        if (strict !== topStrict) tabs()
      } else if (width > top) {
        if (strict <= topStrict) tabs()
        indents.push([width, strict])
        this.push('indent')
      } else {
        let n = 0
        for (; width < indents.at(-1)[0]; n++) indents.pop()
        const [now, nowStrict] = indents.at(-1)
        if (width !== now)
          this.fail('unindent does not match any outer indentation level', this.line, 'IndentationError')
        if (strict !== nowStrict) tabs()
        while (n--) this.push('dedent')
      }
      while (this.one());
    }
    const last = Math.max(1, s.split('\n').length - (s.endsWith('\n') ? 1 : 0))
    this.lost = this.open.at(-1) || null
    if (!this.lost && this.tokens.length && this.tokens.at(-1).t !== 'newline') this.push('newline')
    this.line = this.lost ? this.line : last
    while (indents.length > 1 && !this.lost) {
      indents.pop()
      this.push('dedent')
    }
  }
  // A backslash at the end of a line.
  continued() {
    const { s } = this
    this.i++
    if (this.i >= s.length || (s[this.i] === '\n' && this.i === s.length - 1))
      this.fail('unexpected EOF while parsing')
    if (s[this.i] !== '\n') this.fail('unexpected character after line continuation character')
    this.i++
    this.line++
  }
  comment() {
    const end = this.s.indexOf('\n', this.i)
    this.i = end < 0 ? this.s.length : end
  }
  // Read one token. False at the end of a line that isn’t inside brackets, and at the end of the text.
  one() {
    const { s } = this
    this.match(blank)
    const c = s[this.i]
    if (c === undefined) return false
    if (c === '#') {
      this.comment()
      return true
    }
    if (c === '\n') {
      const over = !this.open.length && !this.strings.length
      if (over) this.push('newline')
      this.line++
      this.i++
      return !over
    }
    if (c === '\\') {
      this.continued()
      return true
    }
    const start = this.i
    const q = this.match(quoteAt)
    if (q) {
      const kind = q[1].toLowerCase()
      if (['', 'r', 'u', 'b', 'f', 't', 'br', 'rb', 'fr', 'rf', 'tr', 'rt'].includes(kind)) {
        this.string(kind, q[2])
        return true
      }
      const both = [...kind].filter((x, i) => 'ubrft'.includes(x) && kind.indexOf(x) === i)
      if (both.length === 2) {
        const [a, b] = both.sort((x, y) => 'ubrft'.indexOf(x) - 'ubrft'.indexOf(y))
        this.fail(`'${a}' and '${b}' prefixes are incompatible`)
      }
      this.i = start
    }
    if ((c >= '0' && c <= '9') || (c === '.' && /\d/.test(s[this.i + 1] || ''))) {
      this.number()
      return true
    }
    const name = this.match(nameAt)
    if (name) {
      // Python treats look-alike letters, such as wide Latin letters, as the same name.
      const v = /^[\w]*$/.test(name[0]) ? name[0] : name[0].normalize('NFKC')
      this.odd()
      this.push(words.has(v) ? 'word' : 'name', v)
      return true
    }
    const op = this.match(opAt)
    if (!op) this.odd(true)
    const v = op[0]
    if (v === '(' || v === '[' || v === '{') this.open.push({ v, line: this.line })
    else if (v === ')' || v === ']' || v === '}') {
      const last = this.open.pop()
      if (!last || (last.field && v !== '}'))
        this.fail((this.strings.length ? 'f-string: ' : '') + `unmatched '${v}'`)
      if ('([{'.indexOf(last.v) !== ')]}'.indexOf(v))
        this.fail(
          `closing parenthesis '${v}' does not match opening parenthesis '${last.v}'` +
            (last.line === this.line ? '' : ` on line ${last.line}`),
        )
    }
    this.push('op', v)
    return true
  }
  // A character that can’t be part of a program. Right after a name, only letters from outside ASCII count.
  odd(always) {
    const code = this.s.codePointAt(this.i)
    if (code === undefined || (!always && code < 128)) return
    const c = String.fromCodePoint(code)
    const hex = code.toString(16).toUpperCase().padStart(4, '0')
    if (/[\p{C}\p{Z}]/u.test(c)) this.fail(`invalid non-printable character U+${hex}`)
    this.fail(`invalid character '${c}' (U+${hex})`)
  }
  number() {
    const { s } = this
    const start = this.i
    const letter = s[start] === '0' ? s[start + 1]?.toLowerCase() : ''
    let kind = 'decimal'
    if (based[letter]) {
      this.i += 2
      const [re, name] = based[letter]
      kind = name
      const got = this.match(re)[0]
      const next = s[this.i] || ''
      if (/\d/.test(next)) this.fail(`invalid digit '${next}' in ${name} literal`)
      if (!got || next === '_') this.fail(`invalid ${name} literal`)
    } else {
      const whole = this.match(digits)
      let float = false
      if (s[this.i] === '.') {
        this.i++
        float = true
        this.match(digits)
      }
      if (this.match(exponent)) float = true
      if (s[this.i] === '_') this.fail('invalid decimal literal')
      if (/^[jJ]$/.test(s[this.i] || '')) this.fail('complex numbers aren’t supported here')
      if (!float && /^0[\d_]*[1-9]/.test(whole[0]))
        this.fail(
          'leading zeros in decimal integer literals are not permitted; use an 0o prefix for octal integers',
        )
    }
    // `1if x else 2` is allowed, `12abc` isn’t.
    const text = s.slice(start, this.i)
    if (
      /^[\p{ID_Start}_]/u.test(s.slice(this.i, this.i + 2)) &&
      !/^(?:and|else|for|if|in|is|not|or)(?!\w)/.test(s.slice(this.i, this.i + 5))
    )
      this.fail(`invalid ${kind} literal`)
    this.push('number', text.replaceAll('_', ''))
  }
  string(kind, q) {
    if (kind.includes('b')) this.fail('bytes aren’t supported here. Use str.')
    if (kind.includes('t')) this.fail('t-strings aren’t supported here. Use an f-string.')
    const raw = kind.includes('r')
    const line = this.line
    if (kind.includes('f')) {
      const parts = this.fstring(q, raw, line)
      const end = this.line
      this.line = line
      this.push('fstring', parts)
      this.line = end
      return
    }
    const { s } = this
    const long = q.length === 3
    const from = this.i
    let j = from
    let end = line
    for (; ; j++) {
      const c = s[j]
      if (c === undefined || (c === '\n' && !long)) {
        // Inside an f-string this quote was more likely meant as the end of the f-string.
        if (this.strings.at(-1) === q) this.fail("f-string: expecting '}'")
        if (long) {
          const last = s.endsWith('\n') ? end - 1 : end
          this.fail(`unterminated triple-quoted string literal (detected at line ${last})`, line)
        }
        const escaped = new RegExp(`\\\\${q}[^${q}]*$`).test(s.slice(from, j))
        this.fail(
          `unterminated string literal (detected at line ${end})` +
            (escaped ? '; perhaps you escaped the end quote?' : ''),
          line,
        )
      }
      if (c === '\\') {
        j++
        if (s[j] === '\n') end++
      } else if (c === '\n') end++
      else if (c === q[0] && (!long || s.startsWith(q, j))) break
    }
    const text = s.slice(from, j)
    this.i = j + q.length
    this.push('string', raw ? text : unescape(text, line))
    this.line = end
  }
  // The parts of an f-string: text, and { tokens, show, spec } for what’s between braces.
  fstring(q, raw, line, inSpec = 0) {
    const { s } = this
    const parts = []
    let text = ''
    const flush = () => {
      if (text) parts.push(raw ? text : unescape(text, this.line))
      text = ''
    }
    for (;;) {
      const c = s[this.i]
      if (!inSpec && s.startsWith(q, this.i)) {
        this.i += q.length
        flush()
        return parts
      }
      if (c === undefined || (c === '\n' && q.length === 1)) {
        if (inSpec && c)
          this.fail('f-string: newlines are not allowed in format specifiers for single quoted f-strings')
        if (inSpec) this.fail("f-string: expecting '}'")
        const last = q.length === 3 && s.endsWith('\n') ? this.line - 1 : this.line
        this.fail(
          `unterminated ${q.length === 3 ? 'triple-quoted ' : ''}f-string literal (detected at line ${last})`,
          line,
        )
      }
      if (inSpec && s.startsWith(q, this.i)) this.fail("f-string: expecting '}'")
      if (c === '}') {
        if (inSpec) {
          flush()
          return parts
        }
        if (s[this.i + 1] !== '}') this.fail("f-string: single '}' is not allowed")
        text += '}'
        this.i += 2
      } else if (c === '{' && s[this.i + 1] === '{' && !inSpec) {
        text += '{'
        this.i += 2
      } else if (c === '{') {
        flush()
        this.i++
        if (inSpec > 2) this.fail('f-string: expressions nested too deeply')
        const from = this.i
        const part = this.field(q, raw, inSpec)
        // {x=} shows the text before the value too.
        if (part.debug !== undefined) parts.push(s.slice(from, part.debug))
        parts.push(part)
      } else if (c === '\\' && !raw) {
        // \N{…} is one escape, and any other backslash leaves the brace alone.
        const named =
          s[this.i + 1] === 'N' && s[this.i + 2] === '{' ? s.indexOf('}', this.i) - this.i + 1 : 0
        const size = named > 0 ? named : s[this.i + 1] === '{' || s[this.i + 1] === '}' ? 1 : 2
        const piece = s.slice(this.i, this.i + size)
        text += size === 1 ? '\\\\' : piece
        if (piece[1] === '\n') this.line++
        this.i += size
      } else {
        if (c === '\n') this.line++
        text += c
        this.i++
      }
    }
  }
  field(q, raw, inSpec) {
    const { s } = this
    const kept = [this.tokens, this.open]
    this.tokens = []
    const from = this.line
    this.open = [{ v: '{', line: from, field: true }]
    this.strings.push(q)
    let debug
    let ended = ''
    for (;;) {
      this.space()
      if (this.i >= s.length) this.fail("'{' was never closed", from)
      if (this.open.length === 1) {
        const c = s[this.i]
        if (c === '}' || c === ':' || (c === '!' && s[this.i + 1] !== '=')) {
          ended = c
          break
        }
        if (c === '=' && s[this.i + 1] !== '=') {
          const next = /^=[\s]*/.exec(s.slice(this.i))[0]
          const after = s[this.i + next.length]
          if (after === '}' || after === ':' || after === '!') {
            if (!this.tokens.length) this.later("f-string: valid expression required before '='")
            debug = this.i + next.length
            this.line += next.split('\n').length - 1
            this.i = debug
            ended = after
            break
          }
        }
      }
      const first = !this.tokens.length
      this.one()
      const [t] = this.tokens
      if (first && t && !(startsValue(t) || t.v === '*' || (t.v === 'yield' && t.t === 'word')))
        this.later("f-string: expecting a valid expression after '{'")
    }
    if (!this.tokens.length) this.later(`f-string: valid expression required before '${ended}'`)
    this.push('end')
    const [tokens] = [this.tokens]
    ;[this.tokens, this.open] = kept
    this.strings.pop()
    const part = { tokens, debug, show: null, spec: [], line: from, ended }
    if (ended === '!') {
      this.i++
      const name = this.match(nameAt)?.[0]
      if (!name) {
        if (/\s/.test(s[this.i] || ''))
          this.fail('f-string: conversion type must come right after the exclamation mark')
        this.fail(
          s[this.i] === '}' || s[this.i] === ':'
            ? 'f-string: missing conversion character'
            : 'f-string: invalid conversion character',
        )
      }
      if (!['s', 'r', 'a'].includes(name))
        this.fail(`f-string: invalid conversion character '${name}': expected 's', 'r', or 'a'`)
      part.show = name
      this.space()
      if (s[this.i] !== '}' && s[this.i] !== ':') this.fail("f-string: expecting ':' or '}'")
    }
    if (s[this.i] === ':') {
      this.i++
      part.spec = this.fstring(q, raw, this.line, inSpec + 1)
    }
    this.i++
    if (debug !== undefined && !part.show && !part.spec.length) part.show = 'r'
    return part
  }
  space() {
    for (;;) {
      this.match(blank)
      if (this.s[this.i] === '#') this.comment()
      if (this.s[this.i] !== '\n') return
      this.line++
      this.i++
    }
  }
}
export function lex(source) {
  return new Lexer(source.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n')).program()
}

// ---------- From tokens to a tree ----------
const compare = set('== != < > <= >=')
const binary = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%', '@']]
const augmented = set('+= -= *= /= //= %= **= &= |= ^= <<= >>= @=')
const starts = set('( [ { - + ~ ...')
const startWords = set('None True False not lambda await')
const GENERIC = 'invalid syntax'
const startsValue = (n) =>
  n.t === 'name' ||
  n.t === 'late' ||
  n.t === 'number' ||
  n.t === 'string' ||
  n.t === 'fstring' ||
  (n.t === 'op' && starts.has(n.v)) ||
  (n.t === 'word' && startWords.has(n.v))
const MAYBE = "invalid syntax. Maybe you meant '==' or ':=' instead of '='?"

export function parse(source) {
  const { tokens, lost, error } = lex(source)
  const parser = new Parser(tokens)
  try {
    return parser.module()
  } catch (e) {
    if (!(e instanceof PySyntaxError)) throw e
    // Python reads on after a mistake. An unfinished string further down is the likelier cause.
    if (
      error &&
      !error.late &&
      !/Indent|Tab/.test(error.type) &&
      !(e.generic && e.type === 'IndentationError')
    )
      throw error
    // So is a bracket that stays open on an earlier line.
    if (lost && parser.reached > lost.line) throw unclosed(lost)
    throw e
  }
}
const unclosed = ({ v, line }) => new PySyntaxError(`'${v}' was never closed`, line)
export function parseExpression(source) {
  // The brackets allow new lines, and leave the line numbers alone.
  const p = new Parser(lex('(' + source.trim() + '\n)').tokens)
  p.i++
  const value = p.stars()
  p.need(')')
  if (p.next.t !== 'newline') p.fail()
  return value
}
class Parser {
  constructor(tokens) {
    this.tokens = tokens
    this.i = 0
    this.far = 0
  }
  get next() {
    return this.tokens[this.i]
  }
  get after() {
    return this.tokens[Math.min(this.i + 1, this.tokens.length - 1)]
  }
  // The line of the last token that Python has looked at.
  get reached() {
    return this.tokens[Math.max(this.i, this.far)].line
  }
  is(v) {
    const n = this.next
    return n.v === v && (n.t === 'op' || n.t === 'word')
  }
  soft(v) {
    return this.next.t === 'name' && this.next.v === v
  }
  take(v) {
    if (this.is(v)) return this.tokens[this.i++]
  }
  need(v) {
    return this.take(v) || this.fail()
  }
  fail(message, line = this.next.line, type) {
    const { t, v, lost } = this.next
    const generic = !message
    if (t === 'error') throw v
    if (generic && lost) throw unclosed(lost)
    // Python has read past these before it gives up.
    if (generic && this.next.level && ['pass', 'break', 'continue'].includes(v))
      this.far = Math.max(this.far, this.i + 1)
    if (generic && (t === 'indent' || t === 'dedent')) {
      message = t === 'indent' ? 'unexpected indent' : 'unexpected unindent'
      type = 'IndentationError'
    }
    const e = new PySyntaxError(message || GENERIC, line, type)
    e.generic = generic
    throw e
  }
  // Read ahead for a well-known mistake. Undefined when the code there is wrong in some other way.
  attempt(f) {
    const { i } = this
    try {
      return f()
    } catch (e) {
      if (!e.generic && !(this.calm && this.next.t !== 'error')) throw e
    } finally {
      this.far = Math.max(this.far, this.i)
      this.i = i
    }
  }
  // The same for a value. The start of a value is enough: Python sees `b` in `f(a b +)`.
  ahead(f = () => this.test()) {
    for (const read of [f, () => this.or(), () => this.postfix(), () => this.atom()]) {
      const found = this.attempt(() => [read(), this.tokens[this.i - 1].level])
      if (found) return found
    }
  }
  // Read ahead without looking for mistakes on the way.
  calmly(f) {
    const old = this.calm
    this.calm = true
    try {
      return f()
    } finally {
      this.calm = old
    }
  }
  name() {
    if (this.next.t !== 'name') this.fail()
    return this.tokens[this.i++].v
  }
  node(type, props, line) {
    return { type, line, ...props }
  }
  module() {
    const body = []
    while (this.next.t !== 'end') body.push(...this.statement())
    this.futures(body)
    return body
  }
  futures(body) {
    const known =
      'nested_scopes generators division absolute_import with_statement print_function unicode_literals barry_as_FLUFL generator_stop annotations'
    let first = true
    for (const [i, n] of body.entries()) {
      const future = n.type === 'From' && n.module === '__future__'
      if (future && !first)
        this.fail('from __future__ imports must occur at the beginning of the file', n.line)
      if (future)
        for (const [name] of n.names === '*' ? [['*']] : n.names) {
          if (name === 'braces') this.fail('not a chance', n.line)
          if (!known.split(' ').includes(name)) this.fail(`future feature ${name} is not defined`, n.line)
        }
      else if (i || n.type !== 'Expr' || n.value.type !== 'String') first = false
    }
  }

  // ---------- Statements ----------
  colon(forced) {
    if (this.take(':')) return
    if (forced || this.next.t === 'newline') this.fail("expected ':'")
    this.fail()
  }
  block(what, line, forced) {
    this.colon(forced)
    if (this.next.t !== 'newline') return this.simpleLine()
    this.i++
    if (this.next.t !== 'indent')
      this.fail(`expected an indented block after ${what} on line ${line}`, undefined, 'IndentationError')
    this.i++
    const body = []
    while (this.next.t !== 'dedent' && this.next.t !== 'end') body.push(...this.statement())
    if (this.next.t === 'dedent') this.i++
    return body
  }
  simpleLine() {
    const list = [this.simple()]
    while (this.take(';')) {
      if (this.next.t === 'newline') break
      list.push(this.simple())
    }
    if (this.next.t !== 'newline') this.fail()
    this.i++
    return list
  }
  statement() {
    const { t, v, line } = this.next
    if (t === 'op' && v === '@') return [this.decorated()]
    if (t === 'name') {
      if (v === 'match') {
        const m = this.match(line)
        if (m) return [m]
      }
      if (v === 'case' && this.attempt(() => (this.i++, this.patterns(), this.guard(), this.need(':'))))
        this.fail('case statement must be inside match statement')
      return this.simpleLine()
    }
    if (t !== 'word') return this.simpleLine()
    switch (v) {
      case 'if':
        return [this.ifs()]
      case 'while': {
        this.i++
        const test = this.condition()
        const body = this.block("'while' statement", line)
        return [this.node('While', { test, body, orelse: this.otherwise() }, line)]
      }
      case 'for': {
        this.i++
        const target = this.forTarget()
        this.need('in')
        const iter = this.stars()
        const body = this.block("'for' statement", line)
        return [this.node('For', { target, iter, body, orelse: this.otherwise() }, line)]
      }
      case 'def':
        return [this.def([])]
      case 'class':
        return [this.cls([])]
      case 'try':
        return [this.tries()]
      case 'with':
        return [this.withs()]
      case 'async':
        if (['def', 'for', 'with'].includes(this.after.v)) this.fail('async code isn’t supported here')
    }
    return this.simpleLine()
  }
  otherwise() {
    const { line } = this.next
    if (!this.take('else')) return []
    const body = this.block("'else' statement", line, true)
    if (this.is('elif')) this.fail("'elif' block follows an 'else' block")
    return body
  }
  ifs() {
    const { line, v } = this.tokens[this.i++]
    const test = this.condition()
    const body = this.block(`'${v}' statement`, line)
    const orelse = this.is('elif') ? [this.ifs()] : this.otherwise()
    return this.node('If', { test, body, orelse }, line)
  }
  condition() {
    const e = this.named()
    this.wrongAssign(e)
    return e
  }
  withs() {
    const { line } = this.need('with')
    let items
    // `with (a as b, c as d):` or `with (some expression) as x:`
    if (this.is('(')) {
      const { i } = this
      let j = i
      const level = this.next.level - 1
      while (
        j < this.tokens.length - 2 &&
        !(this.tokens[j].t === 'op' && this.tokens[j].v === ')' && this.tokens[j].level === level)
      )
        j++
      const end = this.tokens[j + 1]
      if (end.v === ':' || end.t === 'newline' || end.t === 'end') {
        this.i++
        try {
          items = this.withItems(')')
          this.need(')')
          if (!this.is(':')) this.colon()
        } catch (e) {
          if (!e.generic) throw e
          this.far = Math.max(this.far, this.i)
          this.i = i
          items = null
        }
      }
    }
    items ??= this.withItems(':')
    return this.node('With', { items, body: this.block("'with' statement", line) }, line)
  }
  withItems(end) {
    const items = []
    for (;;) {
      const value = this.test()
      let target = null
      if (this.take('as')) {
        const { i } = this
        target = this.bitwise(true)
        // Without brackets, `with a as b, c:` has two items.
        const bad = invalidTarget(target)
        if (bad && (this.is(',') || this.is(')') || this.is(':')))
          this.fail('cannot assign to ' + describe(bad), bad.line)
        if (bad) {
          this.i = i
          this.fail()
        }
        target = this.target(target)
      }
      items.push([value, target])
      if (!this.take(',')) return items
      if (this.is(end)) {
        if (end === ':')
          this.fail("the last 'with' item has a trailing comma", this.tokens[this.i - 1].line)
        return items
      }
    }
  }
  decorated() {
    const list = []
    while (this.take('@')) {
      const e = this.named()
      if (this.next.t !== 'newline') this.fail()
      list.push(e)
      this.i++
    }
    if (this.is('def')) return this.def(list)
    if (this.is('class')) return this.cls(list)
    if (this.is('async')) this.fail('async code isn’t supported here')
    this.fail()
  }
  typeParams() {
    const names = []
    if (!this.take('[')) return names
    if (this.is(']')) this.fail('Type parameter list cannot be empty')
    do {
      if (this.is(']')) break
      if (!this.take('**')) this.take('*')
      names.push(this.name())
      if (this.take(':')) this.test()
      if (this.take('=')) this.starred()
    } while (this.take(','))
    this.need(']')
    return names
  }
  def(decorators) {
    const { line } = this.need('def')
    const name = this.name()
    const types = this.typeParams()
    if (!this.is('(')) this.fail("expected '('")
    this.i++
    const params = this.params(')', true)
    this.need(')')
    const returns = this.take('->') ? this.hint() : null
    const body = this.block('function definition', line, true)
    return this.node('Def', { name, params, body, decorators, types, returns }, line)
  }
  // The type after -> or a colon. Without one, Python asks for the colon of the function first.
  hint() {
    if (this.is(':')) this.fail("expected ':'", this.tokens[this.i - 1].line)
    return this.stars()
  }
  params(end, hints) {
    const p = { names: [], defaults: [], rest: null, only: [], onlyDefaults: {}, extra: null, hints: [] }
    const seen = new Set()
    const lambda = !hints
    let star = false
    const param = (unpacked) => {
      const { line } = this.next
      const name = this.name()
      if (seen.has(name)) p.twice ??= [name, line]
      seen.add(name)
      if (hints && this.take(':'))
        p.hints.push([name, unpacked && this.is('*') ? this.starred() : this.test()])
      return name
    }
    while (!this.is(end)) {
      const at = this.i
      if (this.take('**')) {
        p.extra = param()
        if (this.is('=')) this.fail('var-keyword parameter cannot have default value')
        if (this.take(',') && !this.is(end)) {
          if (this.next.t === 'name' || ['*', '**', '/'].includes(this.next.v))
            this.fail('parameters cannot follow var-keyword parameter')
          this.fail()
        }
        break
      }
      if (this.take('/')) {
        if (star) this.fail('/ must be ahead of *', this.tokens[at].line)
        if (p.posonly) this.fail('/ may appear only once', this.tokens[at].line)
        if (!p.names.length) this.fail('at least one parameter must precede /', this.tokens[at].line)
        p.posonly = p.names.length
        if (this.is('*')) this.fail('expected comma between / and *')
      } else if (this.take('*')) {
        if (star) this.fail('* may appear only once', this.tokens[at].line)
        star = true
        if (this.is(',')) {
          const { v, t } = this.after
          if (v === end || v === '**')
            this.fail('named parameters must follow bare *', this.tokens[at].line)
          if (t !== 'name' && v !== '*') {
            this.i++
            this.fail()
          }
        } else if (this.is(end)) this.fail('named parameters must follow bare *', this.tokens[at].line)
        else {
          p.rest = param(true)
          if (this.is('=')) this.fail('var-positional parameter cannot have default value')
        }
      } else {
        if (this.is('(')) {
          const inside = this.attempt(() => {
            this.i++
            do this.name()
            while (this.take(',') && !this.is(')'))
            return this.need(')')
          })
          if (inside)
            this.fail(`${lambda ? 'Lambda expression' : 'Function'} parameters cannot be parenthesized`)
        }
        const name = param()
        let value = null
        if (this.take('=')) {
          if (this.is(',') || this.is(end))
            this.fail('expected default value expression', this.tokens[this.i - 1].line)
          value = this.test()
        }
        if (star) {
          p.only.push(name)
          if (value) p.onlyDefaults[name] = value
        } else {
          if (!value && p.defaults.length)
            this.fail('parameter without a default follows parameter with a default', this.tokens[at].line)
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
    const types = this.typeParams()
    let bases = []
    let keywords = []
    if (this.take('(')) ({ args: bases, keywords } = this.args(true))
    return this.node(
      'Class',
      { name, bases, keywords, body: this.block('class definition', line), decorators, types },
      line,
    )
  }
  tries() {
    const { line } = this.need('try')
    const body = this.block("'try' statement", line, true)
    const handlers = []
    while (this.is('except')) {
      const at = this.tokens[this.i++].line
      if (this.is('*')) {
        this.i++
        if (this.is(':') || this.next.t === 'newline') this.fail('expected one or more exception types', at)
        if (handlers.length) this.fail("cannot have both 'except' and 'except*' on the same 'try'", at)
        this.fail('except* isn’t supported here', at)
      }
      let test = null
      let name = null
      if (!this.is(':') && this.next.t !== 'newline') {
        const from = this.next
        const items = [this.test()]
        let comma = false
        while (this.take(',')) {
          comma = true
          if (this.is(':')) break
          items.push(this.test())
        }
        test = comma ? this.node('Tuple', { items }, from.line) : items[0]
        if (this.take('as')) {
          const plain = this.next.t === 'name' && (this.after.v === ':' || this.after.t === 'newline')
          if (comma && plain && this.after.v === ':')
            this.fail("multiple exception types must be parenthesized when using 'as'", from.line)
          if (!plain) {
            const e = this.attempt(() => {
              const e = this.test()
              this.need(':')
              return e
            })
            if (e) this.fail('cannot use except statement with ' + describe(e), e.line)
          }
          name = this.name()
        }
      }
      handlers.push({ test, name, line: at, body: this.block("'except' statement", at) })
    }
    if (!handlers.length && !this.is('finally')) this.fail("expected 'except' or 'finally' block")
    let orelse = []
    let last = []
    const other = this.next.line
    if (this.take('else')) orelse = this.block("'else' statement", other, true)
    const final = this.next.line
    if (this.take('finally')) last = this.block("'finally' statement", final, true)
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
      switch (v) {
        case 'return': {
          this.i++
          const value = this.next.t === 'newline' || this.is(';') ? null : this.stars()
          return this.node('Return', { value }, line)
        }
        case 'global':
        case 'nonlocal': {
          this.i++
          const names = [this.name()]
          while (this.take(',')) names.push(this.name())
          return this.node('Scope', { kind: v, names }, line)
        }
        case 'raise': {
          this.i++
          if (this.is('from')) this.fail("did you forget an expression between 'raise' and 'from'?")
          const value = this.next.t === 'newline' || this.is(';') ? null : this.test()
          let cause = null
          if (value && this.take('from')) {
            if (this.next.t === 'newline') this.fail("did you forget an expression after 'from'?")
            cause = this.test()
          }
          return this.node('Raise', { value, cause }, line)
        }
        case 'assert':
          return this.asserts()
        case 'del': {
          this.i++
          const target = this.stars()
          const bad = invalidTarget(target, 'del')
          if (bad) this.fail('cannot delete ' + describe(bad), bad.line)
          return this.node(
            'Del',
            { targets: target.type === 'Tuple' && !target.paren ? target.items : [target] },
            line,
          )
        }
        case 'import':
          return this.imports(line)
        case 'from':
          return this.from(line)
        case 'await':
          this.fail('async code isn’t supported here')
      }
    }
    if (t === 'name' && v === 'type' && this.after.t === 'name') {
      this.i++
      const name = this.name()
      const types = this.typeParams()
      this.need('=')
      return this.node('Alias', { name, types, value: this.test() }, line)
    }
    if (
      t === 'name' &&
      v === 'lazy' &&
      (this.after.v === 'import' || this.after.v === 'from') &&
      this.after.t === 'word'
    ) {
      this.i++
      return this.is('import') ? this.imports(line) : this.from(line)
    }
    return this.assignment(line)
  }
  asserts() {
    const { line } = this.need('assert')
    const part = () => {
      const e = this.test()
      if (this.is(':=')) this.fail('cannot use named expression without parentheses here', e.line)
      if (this.is('=') && this.attempt(() => (this.i++, this.test())))
        this.fail(`cannot assign to ${describe(e)} here. Maybe you meant '==' instead of '='?`, e.line)
      return e
    }
    const test = part()
    return this.node('Assert', { test, message: this.take(',') ? part() : null }, line)
  }
  dotted() {
    let module = this.name()
    while (this.take('.')) module += '.' + this.name()
    return module
  }
  alias(name) {
    if (!this.take('as')) return name
    const { t, v } = this.after
    if (this.next.t === 'name' && (t === 'newline' || v === ',' || v === ')' || v === ';'))
      return this.name()
    const e = this.attempt(() => this.test())
    if (e && (e.type !== 'Name' || t !== 'op'))
      this.fail(`cannot use ${describe(e)} as import target`, e.line)
    this.name()
    this.fail()
  }
  imports(line) {
    this.i++
    if (this.next.t === 'newline') this.fail("Expected one or more names after 'import'")
    const names = []
    do {
      const module = this.dotted()
      names.push([module, this.alias(module.split('.')[0]), module.includes('.') && !this.asName()])
    } while (this.take(','))
    if (this.is('from') && this.attempt(() => (this.i++, this.dotted())))
      this.fail("Did you mean to use 'from ... import ...' instead?", line)
    return this.node('Import', { names }, line)
  }
  asName() {
    return this.tokens[this.i - 2]?.v === 'as'
  }
  from(line) {
    this.i++
    if (this.is('.') || this.is('...')) this.fail('relative imports aren’t supported here')
    const module = this.dotted()
    this.need('import')
    if (this.take('*')) return this.node('From', { module, names: '*' }, line)
    if (this.next.t === 'newline') this.fail("Expected one or more names after 'import'")
    const wrapped = this.take('(')
    const names = []
    do {
      if (names.length && wrapped && this.is(')')) break
      if (names.length && !wrapped && this.next.t === 'newline')
        this.fail('trailing comma not allowed without surrounding parentheses')
      const name = this.name()
      names.push([name, this.alias(name)])
    } while (this.take(','))
    if (wrapped) this.need(')')
    return this.node('From', { module, names }, line)
  }
  rightSide() {
    return this.is('yield') ? this.yields() : this.stars()
  }
  assignment(line) {
    const first = this.is('yield') ? this.yields() : this.stars()
    const n = this.next
    if (first.type === 'Tuple' && !first.paren && this.starts()) this.lostComma()
    if (n.t !== 'op') return this.node('Expr', { value: first }, line)
    if (augmented.has(n.v)) {
      if (!['Name', 'Attr', 'Index', 'Slice'].includes(first.type) || first.type === 'Yield') {
        if (this.attempt(() => (this.i++, this.rightSide())))
          this.fail(`'${describe(first)}' is an illegal expression for augmented assignment`, first.line)
      }
      this.i++
      return this.node('Augment', { target: first, op: n.v.slice(0, -1), value: this.rightSide() }, line)
    }
    if (n.v === ':') {
      this.i++
      const bare = first.type === 'Tuple' && !first.paren
      const list = first.type === 'Tuple' ? 'tuple' : first.type === 'List' ? 'list' : ''
      const good = ['Name', 'Attr', 'Index', 'Slice'].includes(first.type)
      const hintNode = good ? this.test() : this.attempt(() => this.test())
      if (!good && hintNode)
        this.fail(
          list ? `only single target (not ${list}) can be annotated` : 'illegal target for annotation',
          first.line,
        )
      if (!good) this.fail(undefined, bare ? n.line : undefined)
      const value = this.take('=') ? this.rightSide() : null
      return this.node(
        'Assign',
        { targets: [first], value, hint: true, hintNode, simple: first.type === 'Name' && !first.paren },
        line,
      )
    }
    if (n.v === ':=') {
      const e = lastItem(first)
      if (e.type !== 'Name' || e.paren) this.notNamed(e)
      this.fail()
    }
    if (n.v !== '=') return this.node('Expr', { value: first }, line)
    const targets = []
    let value = first
    while (this.is('=')) {
      if (value.type === 'Yield' && !value.paren)
        this.fail('assignment to yield expression not possible', value.line)
      const bad = invalidTarget(value)
      if (bad) {
        this.wrongFirst(first)
        this.fail('cannot assign to ' + describe(bad), bad.line)
      }
      targets.push(value)
      this.i++
      if (!this.starts() && !this.is('yield') && !this.is('*')) this.fail()
      value = this.rightSide()
    }
    return this.node('Assign', { targets: targets.map((x) => this.target(x)), value }, line)
  }
  // `a, b c = 1, 2`: Python goes on with the values after `b`.
  lostComma() {
    this.attempt(() => {
      while (this.starts() || this.is('*')) {
        this.item()
        this.take(',')
      }
    })
  }
  // Python looks at the last value before the first `=` when an assignment doesn’t work out.
  wrongFirst(first) {
    const { i } = this
    while (this.i > 0 && !(this.tokens[this.i - 1].t === 'newline' || this.tokens[this.i - 1].v === ';'))
      this.i--
    let depth = 0
    for (; this.i < i; this.i++) {
      const { t, v } = this.next
      if (t !== 'op') continue
      if (v === '=' && !depth) break
      if (v === '(' || v === '[' || v === '{') depth++
      else if (v === ')' || v === ']' || v === '}') depth--
    }
    this.wrongAssign(lastItem(first))
    this.i = i
  }
  // `=` where a comparison was meant: `if x = 1:`
  wrongAssign(e) {
    if (!this.is('=') || !isBitwise(e)) return
    const check = (f) => () => {
      this.i++
      f()
      return !this.is('=') && !this.is(':=')
    }
    const { i } = this
    this.i++
    const whole = this.attempt(() => this.bitwise())
    this.i = i
    const ok = this.attempt(check(() => (whole ? this.bitwise() : this.atom())))
    if (!ok) return
    if (e.type === 'Name' && !e.paren) this.fail(MAYBE, e.line)
    const first = leftmost(e)
    if (
      ['List', 'Tuple'].includes(first.type) ||
      (first.type === 'Comp' && ['gen', 'list'].includes(first.kind) && first.kind === 'gen')
    )
      return
    if (first.type === 'Constant' && first.name !== 'Ellipsis') return
    this.fail(`cannot assign to ${describe(e)} here. Maybe you meant '==' instead of '='?`, e.line)
  }
  notNamed(e) {
    if (this.attempt(() => (this.i++, this.test())))
      this.fail('cannot use assignment expressions with ' + describe(e), e.line)
  }
  // Lists and tuples of targets have one type in the tree.
  target(e) {
    if (e.type === 'Star') return { ...e, value: this.target(e.value) }
    if (e.type === 'Tuple' || e.type === 'List')
      return { ...e, type: 'Tuple', items: e.items.map((x) => this.target(x)) }
    return e
  }
  forTarget(inside) {
    const { line } = this.next
    const { i } = this
    const items = []
    let comma = false
    do {
      if (this.is('in') || this.ends()) break
      const star = this.take('*')
      const e = this.bitwise()
      items.push(star ? this.node('Star', { value: e }, line) : e)
      comma = this.is(',')
    } while (this.take(','))
    if (!items.length) this.fail()
    if (inside && !this.is('in')) this.fail("'in' expected after for-loop variables", line)
    const target = items.length === 1 && !comma ? items[0] : this.node('Tuple', { items }, line)
    const end = this.i
    this.i = i
    const all = inside ? target : this.attempt(() => this.stars())
    const bad = all && invalidTarget(all, 'for')
    if (bad) this.fail('cannot assign to ' + describe(bad), bad.line)
    this.i = end
    if (!this.is('in') || invalidTarget(target)) this.fail()
    return this.target(target)
  }

  // ---------- match ----------
  match(line) {
    if (!this.looksLikeMatch()) return null
    const { i } = this
    this.i++
    const value = this.stars(true)
    if (!this.is(':') && this.next.t === 'newline') {
      const e = this.next
      this.i = i
      // `match -x` and the like are ordinary expressions.
      if (this.attempt(() => this.simpleLine())) return null
      this.fail("expected ':'", e.line)
    }
    this.colon()
    if (this.next.t !== 'newline') this.fail()
    this.i++
    if (this.next.t !== 'indent')
      this.fail(
        `expected an indented block after 'match' statement on line ${line}`,
        undefined,
        'IndentationError',
      )
    this.i++
    const cases = []
    while (this.next.t !== 'dedent' && this.next.t !== 'end') {
      const at = this.next.line
      if (!this.soft('case')) this.fail()
      this.i++
      const pattern = this.patterns()
      const guard = this.guard()
      cases.push({ pattern, guard, line: at, body: this.block("'case' statement", at) })
    }
    if (this.next.t === 'dedent') this.i++
    return this.node('Match', { value, cases }, line)
  }
  guard() {
    return this.take('if') ? this.condition() : null
  }
  looksLikeMatch() {
    const n = this.after
    if (this.starts(n) && !'([-+'.includes(n.v)) return true
    if (n.t !== 'op' || !['(', '[', '{', '-', '+', '~', '*', '...'].includes(n.v))
      return n.t === 'name' || n.t === 'string' || n.t === 'number'
    for (let i = this.i + 1; this.tokens[i].t !== 'newline' && this.tokens[i].t !== 'end'; i++)
      if (this.tokens[i].v === ':' && this.tokens[i].level === this.next.level)
        return this.tokens[i + 1].t === 'newline'
    return false
  }
  patterns() {
    const { line } = this.next
    const first = this.maybeStar()
    if (!this.is(',')) {
      if (first.p === 'star') this.fail()
      return first
    }
    const items = [first]
    while (this.take(',')) {
      if (this.is(':') || this.is('if')) break
      items.push(this.maybeStar())
    }
    return { p: 'seq', items, line }
  }
  maybeStar() {
    const { line } = this.next
    if (!this.take('*')) return this.pattern()
    const name = this.name()
    return { p: 'star', name: name === '_' ? null : name, line }
  }
  pattern() {
    const { line } = this.next
    const all = [this.closed()]
    while (this.take('|')) all.push(this.closed())
    const pattern = all.length === 1 ? all[0] : { p: 'or', all, line }
    if (!this.take('as')) return pattern
    if (this.soft('_') && this.after.v !== '.') this.fail("cannot use '_' as a target")
    if (this.next.t !== 'name' || ['.', '(', '['].includes(this.after.v)) {
      const e = this.attempt(() => this.test())
      if (e) this.fail(`cannot use ${describe(e)} as pattern target`, e.line)
    }
    return { p: 'as', pattern, name: this.name(), line }
  }
  closed() {
    const { t, v, line } = this.next
    if (t === 'number' || (t === 'op' && v === '-')) {
      const sign = this.take('-')
      if (this.next.t !== 'number') this.fail()
      const number = this.atom()
      if (this.is('+') || this.is('-')) this.fail('imaginary number required in complex literal')
      return {
        p: 'value',
        value: sign ? this.node('Unary', { op: '-', value: number }, line) : number,
        line,
      }
    }
    if (t === 'string') return { p: 'value', value: this.atom(), line }
    if (t === 'fstring') this.fail('patterns may only match literals and attribute lookups')
    if (t === 'word' && ['None', 'True', 'False'].includes(v))
      return { p: 'single', value: this.atom(), line }
    if (t === 'name') {
      let e = this.node('Name', { name: this.name() }, line)
      while (this.take('.')) e = this.node('Attr', { value: e, name: this.name() }, line)
      if (this.is('(')) return this.classPattern(e, line)
      if (e.type === 'Attr') return { p: 'value', value: e, line }
      if (this.is('=')) this.fail()
      return { p: 'name', name: e.name === '_' ? null : e.name, line }
    }
    if (this.take('(')) {
      if (this.take(')')) return { p: 'seq', items: [], line }
      const first = this.maybeStar()
      if (!this.is(',')) {
        this.need(')')
        return first.p === 'star' ? this.fail() : first
      }
      return this.sequence([first], ')', line)
    }
    if (this.take('[')) return this.sequence([], ']', line)
    if (this.take('{')) return this.mapping(line)
    this.fail()
  }
  sequence(items, end, line) {
    while (items.length ? this.take(',') && !this.is(end) : !this.is(end)) items.push(this.maybeStar())
    this.need(end)
    return { p: 'seq', items, line }
  }
  mapping(line) {
    const out = { p: 'map', keys: [], values: [], rest: null, line }
    while (!this.is('}')) {
      if (out.rest)
        this.fail(
          'double star pattern must be the last (right-most) subpattern in the mapping pattern',
          line,
        )
      if (this.take('**')) {
        out.rest = this.name()
        if (out.rest === '_') {
          this.i--
          this.fail()
        }
      } else {
        const k = this.closed()
        if (k.p !== 'value' && k.p !== 'single') this.fail()
        this.need(':')
        out.keys.push(k.value)
        out.values.push(this.pattern())
      }
      if (!this.take(',')) break
    }
    this.need('}')
    return out
  }
  classPattern(cls, line) {
    this.need('(')
    const out = { p: 'class', cls, items: [], names: [], values: [], line }
    while (!this.is(')')) {
      if (this.next.t === 'name' && this.after.v === '=') {
        out.names.push(this.name())
        this.i++
        out.values.push(this.pattern())
      } else {
        const at = this.next.line
        out.items.push(this.pattern())
        if (out.names.length) this.fail('positional patterns follow keyword patterns', at)
      }
      if (!this.take(',')) break
    }
    this.need(')')
    return out
  }

  // ---------- Expressions ----------
  yields() {
    const { line } = this.need('yield')
    if (this.take('from')) return this.node('Yield', { from: true, value: this.test() }, line)
    const empty =
      this.next.t === 'newline' || this.next.t === 'end' || [')', ']', '}', '=', ';'].includes(this.next.v)
    return this.node('Yield', { value: empty ? null : this.stars() }, line)
  }
  starts(n = this.next) {
    return startsValue(n)
  }
  ends() {
    const n = this.next
    return !this.starts() && !(n.t === 'op' && n.v === '*')
  }
  // Values with commas in between, which make a tuple.
  stars(named) {
    const { line } = this.next
    const one = () => (named || this.is('*') ? this.starred(named) : this.test())
    const first = one()
    if (!this.is(',')) return first
    const items = [first]
    while (this.take(',')) {
      if (this.ends()) break
      items.push(one())
    }
    return this.node('Tuple', { items }, line)
  }
  starred(named = true) {
    const { line } = this.next
    if (this.take('*')) {
      const from = this.i
      const value = this.bitwise()
      if (this.starts()) this.forgotten(value, from)
      return this.node('Star', { value }, line)
    }
    if (!named) return this.test()
    return this.named()
  }
  named() {
    if (this.next.t === 'name' && this.after.t === 'op' && this.after.v === ':=') {
      const { line } = this.next
      const name = this.name()
      this.i++
      return this.node('Walrus', { name, value: this.test() }, line)
    }
    const e = this.test()
    if (this.is(':=')) this.notNamed(e)
    return e
  }
  test() {
    const { line } = this.next
    const from = this.i
    if (this.take('lambda')) {
      const params = this.params(':', false)
      if (this.next.fstring)
        this.fail('f-string: lambda expressions are not allowed without parentheses', line)
      this.need(':')
      return this.node('Lambda', { params, value: this.test() }, line)
    }
    const value = this.or()
    if (this.is('if')) return this.ifElse(value, line)
    if (this.starts()) this.forgotten(value, from)
    return value
  }
  ifElse(value, line) {
    this.i++
    const { i } = this
    let test
    try {
      test = this.or()
    } catch (e) {
      if (!e.generic) throw e
      this.far = Math.max(this.far, this.i)
      const at = this.i
      this.i = i
      if (this.ahead()) this.fail("expected 'else' after 'if' expression", line)
      this.i = at
      this.fail()
    }
    if (!this.is('else')) {
      if (this.is(':') || this.next.fstring) this.fail()
      this.fail("expected 'else' after 'if' expression", line)
    }
    this.i++
    const at = this.i
    try {
      return this.node('IfExp', { test, body: value, orelse: this.test() }, line)
    } catch (e) {
      const stuck = this.i
      this.i = at
      if (e.generic && !this.ahead()) this.fail("expected expression after 'else', but statement is given")
      this.i = stuck
      throw e
    }
  }
  // Two values next to each other.
  forgotten(value, from) {
    const old = value.type === 'Name' && !value.paren && ['print', 'exec'].includes(value.name)
    if (old && !this.is('(')) {
      if (this.ahead(() => this.stars()))
        this.fail(
          `Missing parentheses in call to '${value.name}'. Did you mean ${value.name}(...)?`,
          value.line,
        )
      return
    }
    const first = this.tokens[from]
    if (first.t === 'name' && soft.has(first.v)) return
    if (first.t === 'name' && this.tokens[from + 1].t === 'string')
      return void this.attempt(() => this.test())
    if (this.calm) return
    const found = this.calmly(() => this.ahead())
    // Outside brackets, two values next to each other could mean anything.
    if (!found || !found[1]) return
    const strings =
      value.type === 'String' && this.next.t === 'name' && ['string', 'fstring'].includes(this.after.t)
    this.fail(
      strings
        ? 'invalid syntax. Is this intended to be part of the string?'
        : 'invalid syntax. Perhaps you forgot a comma?',
      this.tokens[this.i - 1].line,
    )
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
    const left = this.bitwise()
    const rest = []
    for (;;) {
      const n = this.next
      if (n.t === 'op') {
        if (!compare.has(n.v)) break
        this.i++
        rest.push([n.v, this.bitwise()])
      } else if (n.t !== 'word') break
      else if (this.take('in')) rest.push(['in', this.bitwise()])
      else if (n.v === 'not' && this.after.v === 'in' && this.after.t === 'word') {
        this.i += 2
        rest.push(['not in', this.bitwise()])
      } else if (this.take('is')) rest.push([this.take('not') ? 'is not' : 'is', this.bitwise()])
      else break
    }
    return rest.length ? this.node('Compare', { left, rest }, left.line) : left
  }
  bitwise() {
    return this.binary(0)
  }
  binary(level) {
    if (level === binary.length) return this.unary()
    let left = this.binary(level + 1)
    while (this.next.t === 'op' && binary[level].includes(this.next.v)) {
      const { v } = this.tokens[this.i++]
      if (level > 3 && this.is('not')) {
        const { line } = this.next
        if (this.attempt(() => this.not())) this.fail("'not' after an operator must be parenthesized", line)
      }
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
    if (this.is('await')) this.fail('async code isn’t supported here')
    let e = this.atom()
    for (;;) {
      // Python reports a method call on the line of its name, and everything else where it starts.
      if (this.next.t !== 'op') return e
      const { line } = e
      if (this.take('.')) {
        const at = this.next.line
        e = this.node('Attr', { value: e, name: this.name(), start: e.start ?? line }, at)
      } else if (this.take('('))
        e = this.node('Call', { value: e, ...this.args(), start: e.start ?? line }, line)
      else if (this.take('[')) {
        const start = e.start ?? line
        e = this.subscript(e, start)
        this.need(']')
      } else return e
    }
  }
  subscript(value, line) {
    const end = () => this.is(':') || this.is(']') || this.is(',')
    const part = () => (end() ? null : this.test())
    const one = () => {
      if (this.is('*')) return this.starred()
      const at = this.next.line
      let from = null
      if (!end()) {
        from = this.named()
        this.wrongAssign(from)
      }
      if (from?.type !== 'Walrus' && this.take(':')) {
        const to = part()
        const step = this.take(':') ? part() : null
        return this.node('Part', { from, to, step }, at)
      }
      if (!from) {
        // Inside brackets, `a[]` looks like two values.
        if (this.is(']') && this.tokens[this.i - 1].level > 1 && this.tokens[this.i - 1].v === '[')
          this.fail('invalid syntax. Perhaps you forgot a comma?', this.tokens[this.i - 2].line)
        this.fail()
      }
      return from
    }
    const first = one()
    if (!this.is(',') && first.type !== 'Star') {
      const { from, to, step } = first
      if (first.type === 'Part') return this.node('Slice', { value, from, to, step }, line)
      return this.node('Index', { value, index: first }, line)
    }
    const items = [first]
    while (this.take(',')) if (!this.is(']')) items.push(one())
    return this.node('Index', { value, index: this.node('Tuple', { items }, line) }, line)
  }
  args(inClass) {
    const args = []
    const keywords = []
    let unpacked = false
    while (!this.is(')')) {
      const { line, t } = this.next
      if (this.take('**')) {
        const e = this.test()
        if (this.is('=')) this.fail('cannot assign to keyword argument unpacking', line)
        if (this.is('for')) this.fail('cannot use dict unpacking in generator expression', line)
        keywords.push([null, e, this.tokens[this.i - 1].line])
        unpacked = true
      } else if (this.take('*')) {
        if (!this.starts()) this.fail('Invalid star expression', line)
        const e = this.node('Star', { value: this.test() }, line)
        if (this.is('=')) this.fail('cannot assign to iterable argument unpacking', line)
        if (this.is('for')) {
          args.push(this.comprehension('gen', { item: e }, line))
          this.alone(args, keywords, line)
        } else {
          if (unpacked)
            this.fail(
              'iterable argument unpacking follows keyword argument unpacking',
              keywords.findLast(([k]) => k === null)[2],
            )
          args.push(e)
        }
      } else if (t === 'name' && this.after.t === 'op' && this.after.v === '=') {
        const name = this.name()
        this.i++
        if (this.is(',') || this.is(')')) this.fail('expected argument value expression', line)
        const value = this.test()
        if (this.is('for') && this.attempt(() => this.parts())) this.fail(MAYBE, line)
        keywords.push([name, value, line])
      } else {
        const follows = keywords.length
          ? `positional argument follows keyword argument${unpacked ? ' unpacking' : ''}`
          : ''
        const e = this.argument(follows)
        if (this.is('=')) {
          if (
            t === 'word' &&
            this.tokens[this.i - 1].line === line &&
            ['True', 'False', 'None'].includes(e.name)
          )
            this.fail(`cannot assign to ${e.name}`, line)
          this.fail('expression cannot contain assignment, perhaps you meant "=="?', line)
        }
        if (this.is('for') || this.is('async')) {
          const comp = this.comprehension('gen', { item: e }, line)
          if (inClass) this.fail()
          args.push(comp)
          this.alone(args, keywords, line)
        } else {
          args.push(e)
          if (follows) {
            // Python has to see the end of the arguments, or another mistake comes first.
            const end = this.attempt(() => {
              if (this.take(',')) this.args()
              else this.need(')')
              return this.tokens[this.i - 1].line
            })
            this.fail(follows, end)
          }
        }
      }
      if (!this.take(',')) break
    }
    this.need(')')
    return { args, keywords }
  }
  argument(follows) {
    if (this.next.t === 'name' && this.after.t === 'op' && this.after.v === ':=') return this.named()
    const { i } = this
    try {
      return this.test()
    } catch (e) {
      const at = this.i
      this.i = i
      if (follows && e.generic && this.ahead()) this.fail(follows)
      this.i = at
      throw e
    }
  }
  // f(x for x in y) is fine, as long as it’s the only argument.
  alone(args, keywords, line) {
    if (args.length > 1 || keywords.length || this.is(','))
      this.fail('Generator expression must be parenthesized', line)
  }
  parts() {
    const parts = []
    while (this.is('for') || this.is('async')) {
      if (this.take('async')) this.fail('async code isn’t supported here')
      this.i++
      const target = this.forTarget(true)
      this.need('in')
      const iter = this.or()
      const tests = []
      while (this.take('if')) tests.push(this.or())
      parts.push({ target, iter, tests })
    }
    return parts
  }
  comprehension(kind, props, line) {
    return this.node('Comp', { kind, ...props, parts: this.parts() }, line)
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
    if (t === 'string' || t === 'fstring') return this.strings(line)
    if (t === 'word' && (v === 'True' || v === 'False' || v === 'None')) {
      this.i++
      return this.node('Constant', { name: v }, line)
    }
    if (t === 'late') throw v
    if (t !== 'op') this.fail()
    if (this.take('...')) return this.node('Constant', { name: 'Ellipsis' }, line)
    if (this.take('(')) return this.group(line)
    if (this.take('[')) {
      const items = this.is(']') ? [] : [this.item()]
      if (items.length && (this.is('for') || this.is('async'))) {
        const list = this.comprehension('list', { item: items[0] }, line)
        this.need(']')
        return list
      }
      this.more(items, ']')
      return this.node('List', { items }, line)
    }
    if (this.take('{')) return this.braces(line)
    this.fail()
  }
  strings(line) {
    const parts = []
    let formatted = false
    while (this.next.t === 'string' || this.next.t === 'fstring') {
      const s = this.tokens[this.i++]
      if (s.t === 'string') parts.push(s.v)
      else {
        formatted = true
        parts.push(...this.fields(s.v))
      }
    }
    if (parts.every((p) => typeof p === 'string'))
      return this.node('String', { value: parts.join(''), f: formatted }, line)
    return this.node('Format', { parts }, line)
  }
  fields(parts) {
    return parts.map((p) => {
      if (typeof p === 'string') return p
      const end = p.tokens.at(-1)
      end.fstring = p.ended === ':'
      const inner = new Parser(p.tokens)
      let value
      try {
        value = inner.rightSide()
        if (inner.next.t !== 'end') inner.fail()
      } catch (e) {
        if (!e.generic) throw e
        const expected =
          p.debug === undefined && !inner.is('=') ? "'=', or '!', or ':', or '}'" : "'!', or ':', or '}'"
        throw new PySyntaxError(
          'f-string: expecting ' + expected,
          p.tokens[Math.max(0, Math.min(inner.i, p.tokens.length - 2))].line,
        )
      }
      return { value, show: p.show, spec: this.fields(p.spec) }
    })
  }
  item() {
    const e = this.starred()
    this.wrongAssign(e)
    return e
  }
  more(items, end) {
    let comma = false
    while (this.take(',')) {
      comma = true
      if (this.is(end)) break
      if (end !== ')' && this.is('for') && this.attempt(() => this.parts()?.length)) this.lostParens(items)
      items.push(this.item())
    }
    if (end !== ')' && comma && this.is('for') && this.attempt(() => this.parts()?.length))
      this.lostParens(items)
    this.need(end)
    return comma
  }
  lostParens(items) {
    this.fail('did you forget parentheses around the comprehension target?', items[0].line)
  }
  group(line) {
    if (this.take(')')) return this.node('Tuple', { items: [], paren: true }, line)
    if (this.is('yield')) {
      const y = this.yields()
      this.need(')')
      return { ...y, paren: true }
    }
    if (this.is('**')) {
      if (this.attempt(() => (this.i++, this.test(), this.need(')'))))
        this.fail('cannot use dict unpacking here')
      this.fail()
    }
    if (this.is('*') && !this.starts(this.after)) this.fail('Invalid star expression')
    const first = this.item()
    if (this.is('for') || this.is('async')) {
      const gen = this.comprehension('gen', { item: first }, line)
      this.need(')')
      return gen
    }
    if (this.is(')')) {
      if (first.type === 'Star') this.fail('cannot use starred expression here', first.line)
      this.i++
      return { ...first, paren: true, group: first.paren }
    }
    const items = [first]
    this.more(items, ')')
    return this.node('Tuple', { items, paren: true }, line)
  }
  braces(line) {
    if (this.take('}')) return this.node('Dict', { entries: [] }, line)
    const close = (n) => {
      this.need('}')
      return n
    }
    const at = this.next.line
    if (!this.is('**')) {
      const first = this.item()
      if (!this.is(':')) {
        if (this.is('for') || this.is('async'))
          return close(this.comprehension('set', { item: first }, line))
        const items = [first]
        while (this.take(',')) {
          if (this.is('}')) break
          if (this.is('**') && this.attempt(() => (this.i++, this.test())))
            this.fail('cannot use dict unpacking here')
          if (this.is('for') && this.attempt(() => this.parts()?.length)) this.lostParens(items)
          items.push(this.item())
        }
        if (this.is('for') && this.attempt(() => this.parts()?.length)) this.lostParens(items)
        return close(this.node('Set', { items }, line))
      }
      if (first.type === 'Star') this.fail('cannot use a starred expression in a dictionary key', at)
      if (first.type === 'Walrus') this.fail()
      const value = this.entry()
      if (this.is('for') || this.is('async'))
        return close(this.comprehension('dict', { item: first, value }, line))
      return this.pairs([[first, value]], line)
    }
    this.i++
    const all = this.bitwise()
    if (this.is(':')) this.fail('cannot use dict unpacking in a dictionary key', at)
    if (this.is('for') || this.is('async'))
      return close(this.comprehension('dict', { item: null, value: all }, line))
    if (!this.is(',') && !this.is('}') && this.starts()) this.forgotten(all, this.i - 1)
    return this.pairs([[null, all]], line)
  }
  // The value after a key and its colon.
  entry() {
    this.need(':')
    if (this.is(',') || this.is('}'))
      this.fail("expression expected after dictionary key and ':'", this.tokens[this.i - 1].line)
    const { line } = this.next
    if (this.is('*') && this.attempt(() => (this.i++, this.bitwise())))
      this.fail('cannot use a starred expression in a dictionary value', line)
    return this.test()
  }
  pairs(entries, line) {
    while (this.take(',')) {
      if (this.is('}')) break
      if (this.take('**')) {
        entries.push([null, this.bitwise()])
        continue
      }
      if (this.is('*')) this.fail()
      const key = this.test()
      if (!this.is(':')) this.fail("':' expected after dictionary key", key.line)
      entries.push([key, this.entry()])
    }
    this.need('}')
    return this.node('Dict', { entries }, line)
  }
}
const lastItem = (e) => (e.type === 'Tuple' && !e.paren && e.items.length ? e.items.at(-1) : e)
const isBitwise = (e) =>
  e.paren || !['Not', 'Compare', 'Bool', 'IfExp', 'Lambda', 'Walrus', 'Star', 'Yield'].includes(e.type)
function leftmost(e) {
  while (!e.paren && (e.type === 'Binary' || ['Attr', 'Call', 'Index', 'Slice'].includes(e.type)))
    e = e.type === 'Binary' ? e.left : e.value
  return e.group || (e.paren && e.type !== 'Tuple') ? { type: 'Group' } : e
}
// The first part of a target that can’t be assigned to, or deleted.
function invalidTarget(e, kind) {
  if (e.type === 'Tuple' || e.type === 'List') {
    for (const x of e.items) {
      const bad = invalidTarget(x, kind)
      if (bad) return bad
    }
    return null
  }
  if (e.type === 'Star') return kind === 'del' ? e : invalidTarget(e.value, kind)
  if (e.type === 'Compare' && kind === 'for') return e.rest[0][0] === 'in' ? invalidTarget(e.left, kind) : e
  return ['Name', 'Attr', 'Index', 'Slice'].includes(e.type) ? null : e
}
const comps = {
  gen: 'generator expression',
  list: 'list comprehension',
  set: 'set comprehension',
  dict: 'dict comprehension',
}
const kinds = {
  Name: 'name',
  Attr: 'attribute',
  Index: 'subscript',
  Slice: 'subscript',
  Star: 'starred',
  Call: 'function call',
  Number: 'literal',
  String: 'literal',
  Format: 'f-string expression',
  Compare: 'comparison',
  Dict: 'dict literal',
  Set: 'set display',
  Tuple: 'tuple',
  List: 'list',
  IfExp: 'conditional expression',
  Lambda: 'lambda',
  Yield: 'yield expression',
  Walrus: 'named expression',
}
export const describe = (e) =>
  e.f
    ? kinds.Format
    : e.type === 'Comp'
      ? comps[e.kind]
      : e.type === 'Constant'
        ? e.name === 'Ellipsis'
          ? 'ellipsis'
          : e.name
        : kinds[e.type] || 'expression'
