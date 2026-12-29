// Turns a Python regular expression into a JavaScript one with the same meaning, or says why it can’t.
// `fail(message, position)` reports a mistake in the pattern, `refuse(message)` something JavaScript lacks.
const WORD = 'A-Za-z0-9_'
const SPACE = '\\t-\\r\\x1c-\\x20'
const WIDE = SPACE + '\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000'
const simple = { a: '\\x07', b: '\\x08', f: '\\f', n: '\\n', r: '\\r', t: '\\t', v: '\\v', '\\': '\\\\' }
const isDigit = (c) => c >= '0' && c <= '9' && c.length === 1
const isOctal = (c) => c >= '0' && c <= '7' && c.length === 1
const isLetter = (c) => /^[a-zA-Z]$/.test(c)
const hex = (n) => (n > 0xffff ? `\\u{${n.toString(16)}}` : '\\u' + n.toString(16).padStart(4, '0'))
const literal = (c) => (/[\^$\\.*+?()[\]{}|/]/.test(c) ? '\\' + c : c)
export const FLAGS = { i: 2, L: 4, m: 8, s: 16, u: 32, x: 64, a: 256 }

// `wide` is for text with characters outside ASCII. `shift` leaves room for groups in front.
export function translate(pattern, given, { wide = false, shift = 0, fail, refuse, quote }) {
  const chars = Array.from(pattern)
  const end = chars.length
  let at = 0
  let flags = given
  const names = {}
  const groups = [null]
  // Parts that may be skipped, and references back, to find where the two languages differ.
  const loose = []
  const loops = []
  const references = []
  const token = () => {
    const c = chars[at]
    if (c !== '\\') return c
    if (at + 1 >= end) fail('bad escape (end of pattern)', end - 1)
    return c + chars[at + 1]
  }
  const get = () => {
    const t = token()
    if (t !== undefined) at += t[0] === '\\' ? 2 : 1
    return t
  }
  const take = (c) => (chars[at] === c ? (at++, true) : false)
  const kinds = (d) => {
    const plain = !wide || flags & 256
    if (d === 'd') return plain ? '0-9' : '\\p{Nd}'
    if (d === 'w') return plain ? WORD : '\\p{L}\\p{N}_'
    return flags & 256 ? '\\t-\\r\\x20' : wide ? WIDE : SPACE
  }
  // Escapes that stand for one character, both inside and outside [ ].
  const escaped = (t) => {
    const start = at - 2
    const c = t[1]
    const long = { x: 2, u: 4, U: 8 }[c]
    if (long) {
      let digits = ''
      while (digits.length < long && /^[\da-fA-F]$/.test(chars[at] ?? '')) digits += chars[at++]
      if (digits.length !== long) fail(`incomplete escape \\${c}${digits}`, start)
      const n = parseInt(digits, 16)
      if (n > 0x10ffff) fail(`bad escape \\${c}${digits}`, start)
      return n
    }
    if (c === 'N') refuse('\\N{…} in a regular expression isn’t supported here')
    if (isLetter(c)) fail(`bad escape ${t}`, start)
    return c.codePointAt(0)
  }
  const octal = (digits, start) => {
    const n = parseInt(digits, 8)
    if (n > 0o377) fail(`octal escape value \\${digits} outside of range 0-0o377`, start)
    return n
  }
  function set() {
    const from = at - 1
    const negated = take('^')
    const inside = []
    const outside = []
    const open = () => fail('unterminated character set', from)
    const one = (t) => {
      if (t[0] !== '\\' || t.length === 1) return { code: t.codePointAt(0), text: t }
      const c = t[1]
      if ('dswDSW'.includes(c)) return { kind: c, text: t }
      if (simple[c]) return { code: { a: 7, b: 8, f: 12, n: 10, r: 13, t: 9, v: 11, '\\': 92 }[c], text: t }
      if (isOctal(c)) {
        const start = at - 2
        let digits = c
        while (digits.length < 3 && isOctal(chars[at] ?? '')) digits += chars[at++]
        return { code: octal(digits, start), text: '\\' + digits }
      }
      if (isDigit(c)) fail(`bad escape ${t}`, at - 2)
      const start = at - 2
      const code = escaped(t)
      return { code, text: chars.slice(start, at).join('') }
    }
    const add = (x) => {
      if (!x.kind) inside.push(hex(x.code))
      else if (x.kind === x.kind.toLowerCase()) inside.push(kinds(x.kind))
      else outside.push(`[^${kinds(x.kind.toLowerCase())}]`)
    }
    let count = 0
    for (;;) {
      const start = at
      const t = get()
      if (t === undefined) open()
      if (t === ']' && count) break
      count++
      const a = one(t)
      if (!take('-')) {
        add(a)
        continue
      }
      const u = get()
      if (u === undefined) open()
      if (u === ']') {
        add(a)
        inside.push('\\-')
        break
      }
      const b = one(u)
      if (a.kind || b.kind || b.code < a.code) fail(`bad character range ${a.text}-${b.text}`, start)
      inside.push(hex(a.code) + '-' + hex(b.code))
    }
    if (!outside.length) return `[${negated ? '^' : ''}${inside.join('')}]`
    const any = (inside.length ? [`[${inside.join('')}]`, ...outside] : outside).join('|')
    return negated ? `(?:(?!${any})[\\s\\S])` : `(?:${any})`
  }
  const boundary = () => {
    const w = `[${kinds('w')}]`
    return `(?:(?<=${w})(?!${w})|(?<!${w})(?=${w}))`
  }
  const refer = (n, low) => {
    references.push({ n, at })
    const g = groups[n]
    return { src: `(?:\\${n + shift})`, min: low ? g.min : 0, max: g.max, item: 'one' }
  }
  function escape(t) {
    const c = t[1]
    const start = at - 2
    if (c === 'A') return { src: '(?<![\\s\\S])', item: 'at' }
    if (c === 'Z' || c === 'z') return { src: '(?![\\s\\S])', item: 'at' }
    if (c === 'b') return { src: boundary(), item: 'at' }
    if (c === 'B') return { src: `(?!${boundary()})`, item: 'at' }
    if ('dsw'.includes(c)) return { src: `[${kinds(c)}]` }
    if ('DSW'.includes(c)) return { src: `[^${kinds(c.toLowerCase())}]` }
    if (simple[c]) return { src: simple[c] }
    if (c === '0') {
      let digits = c
      while (digits.length < 3 && isOctal(chars[at] ?? '')) digits += chars[at++]
      return { src: hex(octal(digits, start)) }
    }
    if (isDigit(c)) {
      let digits = c
      if (isDigit(chars[at] ?? '')) {
        digits += chars[at++]
        if (isOctal(c) && isOctal(digits[1]) && isOctal(chars[at] ?? '')) {
          digits += chars[at++]
          return { src: hex(octal(digits, start)) }
        }
      }
      const n = +digits
      if (n >= groups.length) fail(`invalid group reference ${n}`, start + 1)
      if (groups[n].open) fail('cannot refer to an open group', start)
      return refer(n, true)
    }
    return { src: hex(escaped(t)) }
  }
  const until = (close, what) => {
    let name = ''
    const start = at
    for (;;) {
      const c = chars[at++]
      if (c === undefined) fail(name ? `missing ${close}, unterminated name` : 'missing ' + what, start)
      if (c === close) break
      name += c
    }
    if (!name) fail('missing ' + what, start)
    if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(name)) fail(`bad character in group name ${quote(name)}`, start)
    return name
  }
  function parenthesis(first) {
    const start = at - 1
    let name
    let capture = true
    const early = () => fail('unexpected end of pattern', end)
    const close = () => {
      if (!take(')')) fail('missing ), unterminated subpattern', start)
    }
    if (take('?')) {
      const c = get()
      if (c === undefined) early()
      if (c === 'P') {
        if (take('<')) {
          name = until('>', 'group name')
          if (names[name])
            fail(
              `redefinition of group name ${quote(name)} as group ${groups.length}; was group ${names[name]}`,
              at - name.length - 1,
            )
        } else if (take('=')) {
          name = until(')', 'group name')
          const n = names[name]
          if (!n) fail(`unknown group name ${quote(name)}`, at - name.length - 1)
          if (groups[n].open) fail('cannot refer to an open group', at - name.length - 1)
          return refer(n, true)
        } else {
          const d = get()
          if (d === undefined) early()
          fail('unknown extension ?P' + d, start + 1)
        }
      } else if (c === ':') capture = false
      else if (c === '#') {
        for (;;) {
          if (at >= end) fail('missing ), unterminated comment', start)
          if (chars[at++] === ')') return null
        }
      } else if ('=!<'.includes(c)) {
        let behind = false
        let sign = c
        if (c === '<') {
          sign = get()
          if (sign === undefined) early()
          if (sign !== '=' && sign !== '!') fail('unknown extension ?<' + sign, start + 1)
          behind = true
        }
        const from = at
        const p = choice()
        close()
        if (sign === '!') loose.push([from, at])
        if (behind && p.min !== p.max) fail('look-behind requires fixed-width pattern')
        return { src: `(?${behind ? '<' : ''}${sign}${p.src})`, min: 0, max: 0 }
      } else if (c === '(') refuse('(?(1)…) in a regular expression isn’t supported here')
      else if (c === '>') refuse('(?>…) in a regular expression isn’t supported here')
      else if (FLAGS[c] || c === '-') {
        let on = 0
        let off = 0
        let d = c
        let minus = c === '-'
        while (d !== ')' && d !== ':') {
          if (d === '-') minus = true
          else if (!FLAGS[d])
            fail(
              d === undefined ? 'missing -, : or )' : isLetter(d) ? 'unknown flag' : 'missing -, : or )',
              at - (d === undefined ? 0 : 1),
            )
          else if (minus) off |= FLAGS[d]
          else on |= FLAGS[d]
          d = get()
        }
        if (d === ')') {
          if (!first) fail('global flags not at the start of the expression', start)
          // eslint-disable-next-line no-throw-literal -- a signal to parse again, caught in python-modules.js
          if (on & 64 && !(flags & 64)) throw { again: flags | on }
          flags |= on
          return null
        }
        const old = flags
        flags = (flags | on) & ~off
        const p = choice()
        close()
        const change = (old ^ flags) & 2
        flags = old
        return { ...p, src: change ? `(?${on & 2 ? 'i' : '-i'}:${p.src})` : `(?:${p.src})` }
      } else fail('unknown extension ?' + c, start + 1)
    }
    let g
    if (capture) {
      g = { open: true, start, name }
      if (name) names[name] = groups.length
      groups.push(g)
    }
    const p = choice()
    close()
    if (!capture) return { ...p, src: `(?:${p.src})` }
    Object.assign(g, { open: false, end: at, min: p.min, max: p.max })
    return { src: `(${p.src})`, min: p.min, max: p.max }
  }
  function choice(top) {
    const all = []
    const parts = []
    do {
      const from = at
      all.push(sequence(top && !all.length))
      parts.push([from, at])
    } while (take('|'))
    if (all.length > 1) loose.push(...parts)
    return {
      src: all.map((x) => x.src).join('|'),
      min: Math.min(...all.map((x) => x.min)),
      max: Math.max(...all.map((x) => x.max)),
    }
  }
  function sequence(top) {
    let src = ''
    let min = 0
    let max = 0
    let last = null
    let from = at
    const put = (x) => {
      flush()
      last = x && { min: 1, max: 1, ...(x.item === 'at' ? { min: 0, max: 0 } : {}), ...x }
    }
    const flush = () => {
      if (!last) return
      src += last.src
      min += last.min
      max += last.max
      last = null
    }
    for (;;) {
      const start = at
      const t = token()
      if (t === undefined || t === '|' || t === ')') break
      at += t[0] === '\\' ? 2 : 1
      if (flags & 64) {
        if (/^\s$/.test(t)) continue
        if (t === '#') {
          while (at < end && chars[at++] !== '\n');
          continue
        }
      }
      if ('*+?{'.includes(t)) {
        let low = 0
        let high = Infinity
        if (t === '?') high = 1
        else if (t === '+') low = 1
        else if (t === '{') {
          const here = at
          let [a, b] = ['', '']
          if (chars[at] === '}') {
            put({ src: '\\{' })
            from = start
            continue
          }
          while (isDigit(chars[at] ?? '')) a += chars[at++]
          if (take(',')) while (isDigit(chars[at] ?? '')) b += chars[at++]
          else b = a
          if (!take('}')) {
            at = here
            put({ src: '\\{' })
            from = start
            continue
          }
          if (a) low = +a
          if (b) high = +b
          if (high < low) fail('min repeat greater than max repeat', here)
        }
        if (!last || last.item === 'at') fail('nothing to repeat', start)
        if (last.item === 'repeat') fail('multiple repeat', start)
        const lazy = take('?')
        if (!lazy && take('+'))
          refuse('possessive repeats like a++ in a regular expression aren’t supported here')
        if (!low) loose.push([from, start])
        if (high > 1) loops.push([from, start, last.min])
        const x = last
        last = {
          src:
            x.src +
            (low === 0 && high === Infinity
              ? '*'
              : low === 1 && high === Infinity
                ? '+'
                : low === 0 && high === 1
                  ? '?'
                  : `{${low},${high === Infinity ? '' : high}}`) +
            (lazy ? '?' : ''),
          min: x.min * low,
          max: x.max ? x.max * high : 0,
          item: 'repeat',
        }
        continue
      }
      let x
      if (t === '[') x = { src: set() }
      else if (t === '.') x = { src: flags & 16 ? '[\\s\\S]' : '[^\\n]' }
      else if (t === '(') x = parenthesis(top && !src && !last)
      else if (t === '^') x = { src: flags & 8 ? '(?<![^\\n])' : '(?<![\\s\\S])', item: 'at' }
      else if (t === '$') x = { src: flags & 8 ? '(?![^\\n])' : '(?=\\n?(?![\\s\\S]))', item: 'at' }
      else if (t[0] === '\\') x = escape(t)
      else x = { src: literal(t) }
      if (x) {
        put(x)
        from = start
      }
    }
    flush()
    return { src, min, max }
  }
  const all = choice(true)
  if (at < end) fail('unbalanced parenthesis', at)
  const within = ([a, b], x) => x >= a && x < b
  for (const { n, at: where } of references)
    if (loose.some((r) => within(r, groups[n].start) && !within(r, where - 1)))
      refuse('a reference to a group that may be missing isn’t supported here')
  // In a repeat, Python keeps what a group matched in an earlier round. JavaScript forgets it.
  for (const g of groups.slice(1))
    for (const r of loops)
      if (
        within(r, g.start) &&
        (!r[2] ||
          loose.some(
            (l) => within(l, g.start) && l[0] >= r[0] && l[1] <= r[1] && !(l[0] === r[0] && l[1] === r[1]),
          ))
      )
        refuse(
          'a group in a repeat that some rounds may skip isn’t supported here. Try (?:…) instead of (…)',
        )
  return { src: all.src, flags, groups, names, empty: all.min === 0 }
}
