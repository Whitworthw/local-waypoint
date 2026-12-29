// Text for the Python engine: number formatting, f-strings, % and the methods of str.
import {
  T,
  Dict,
  Exc,
  Float,
  Iter,
  KW,
  Tuple,
  charList,
  err,
  find,
  getitem,
  attr,
  callable,
  hooks,
  idx,
  len,
  listOf,
  nameOf,
  repr,
  setPercent,
  state,
  str,
  toFloat,
  truthy,
  typeError,
  unsupported,
} from './python-core.js'

const valueError = (m) => err('ValueError', m)

// ---------- Exact decimal digits of a float ----------
const view = new DataView(new ArrayBuffer(8))
// x = m * 2 ** e, exactly. x is positive and finite.
function split(x) {
  view.setFloat64(0, x)
  const n = view.getBigUint64(0)
  const e = Number((n >> 52n) & 2047n)
  const m = n & 0xfffffffffffffn
  return e ? [m | 0x10000000000000n, e - 1075] : [m, -1074]
}
const half = (a, b) => {
  // a / b, rounded half to even
  let q = a / b
  const r = (a % b) * 2n
  if (r > b || (r === b && q & 1n)) q++
  return q
}
// x with p digits after the point.
export function fixed(x, p) {
  // toFixed is exact too, but rounds a tie up. A tie has few binary digits.
  if (p <= 100 && x < 1e21 && (x * 2 ** (p + 1)) % 1) return x.toFixed(p)
  const [m, e] = split(x)
  const scale = 10n ** BigInt(p)
  const n = e >= 0 ? (m << BigInt(e)) * scale : half(m * scale, 1n << BigInt(-e))
  if (!p) return String(n)
  const s = String(n).padStart(p + 1, '0')
  return s.slice(0, -p) + '.' + s.slice(-p)
}
// The first p significant digits of x, and the power of ten of the first one.
function significant(x, p) {
  if (!x) return ['0'.repeat(p), 0]
  const [m, e] = split(x)
  let ten = Math.floor(Math.log10(x)) - 1
  for (;;) {
    const shift = p - 1 - ten
    let a = m
    let b = 1n
    if (e >= 0) a <<= BigInt(e)
    else b <<= BigInt(-e)
    if (shift >= 0) a *= 10n ** BigInt(shift)
    else b *= 10n ** BigInt(-shift)
    const low = a / b
    if (String(low).length > p) {
      ten++
      continue
    }
    if (String(low).length < p) {
      ten--
      continue
    }
    const s = String(half(a, b))
    return s.length > p ? [s.slice(0, p), ten + 1] : [s, ten]
  }
}
const power = (e) => (e < 0 ? '-' : '+') + String(Math.abs(e)).padStart(2, '0')
const exponent = (x, p) => {
  const [d, e] = significant(x, p + 1)
  return d[0] + (p ? '.' + d.slice(1) : '') + 'e' + power(e)
}
function general(x, p, alternate, repr = false) {
  p ||= 1
  const [d, e] = significant(x, p)
  const tidy = (s) => (alternate || !s.includes('.') ? s : s.replace(/\.?0+$/, ''))
  if (e < -4 || e >= p) return tidy(d[0] + (p > 1 ? '.' + d.slice(1) : '')) + 'e' + power(e)
  if (e < 0) return tidy('0.' + '0'.repeat(-e - 1) + d)
  const s = tidy(d.slice(0, e + 1) + (p > e + 1 ? '.' + d.slice(e + 1) : ''))
  return repr && !s.includes('.') ? s + '.0' : s
}
// round(x, n) for a float
export function roundFloat(x, n) {
  if (!Number.isFinite(x) || x === 0 || n > 323) return x
  const sign = x < 0 ? -1 : 1
  x = Math.abs(x)
  if (n >= 0) return sign * Number(fixed(x, n))
  if (n < -308) return sign * 0
  const [m, e] = split(x)
  const unit = 10n ** BigInt(-n)
  const v = e >= 0 ? half(m << BigInt(e), unit) : half(m, unit << BigInt(-e))
  return sign * Number(v * unit)
}

// ---------- Format specs ----------
const spec = /^(?:([\s\S])?([<>=^]))?([-+ ])?(z)?(#)?(0)?(\d+)?([,_])?(?:\.(\d+)([,_])?)?([\s\S])?$/u
function group(digits, sep, size) {
  if (!sep) return digits
  const out = []
  for (let i = digits.length; i > 0; i -= size) out.unshift(digits.slice(Math.max(0, i - size), i))
  return out.join(sep)
}
function place(body, sign, { fill, align, width, sep, size }) {
  const n = [...(sign + body)].length
  if (width <= n && !(align === '=' && fill === '0' && sep)) return sign + body
  if (align === '=') {
    if (fill === '0' && sep) {
      // Zeros in front also get separators.
      const [, head, tail] = (size === 4 ? /^([\da-fA-F]*)(.*)$/ : /^(\d*)(.*)$/).exec(body)
      let d = head.replaceAll(sep, '')
      while (sign.length + group(d, sep, size).length + tail.length < width) d = '0' + d
      return sign + group(d, sep, size) + tail
    }
    return sign + fill.repeat(width - n) + body
  }
  const gap = width - n
  if (align === '<') return sign + body + fill.repeat(gap)
  if (align === '^') return fill.repeat(gap >> 1) + sign + body + fill.repeat(gap - (gap >> 1))
  return fill.repeat(gap) + sign + body
}
// The same few specs come back again and again.
const specs = new Map()
function parseSpec(s) {
  let m = specs.get(s)
  if (m === undefined) {
    if (specs.size > 500) specs.clear()
    specs.set(s, (m = spec.exec(s)))
  }
  return m
}
export function format(v, s) {
  if (s === '') return str(v)
  if (v?.$__format__) return v.$__format__(s)
  const isBig = typeof v === 'bigint'
  const isNumber = typeof v === 'number' || isBig || v instanceof Float || typeof v === 'boolean'
  const isText = typeof v === 'string'
  if (!isNumber && !isText) {
    if (v?.format$) return v.format$(s)
    throw typeError(`unsupported format string passed to ${nameOf(v)}.__format__`)
  }
  const m = parseSpec(s)
  if ((!m || m[11] === '.') && /^(?:[^]?[<>=^])?[-+ ]?z?#?0?\d*[,_]?\.(?!\d)/u.test(s))
    throw valueError('Format specifier missing precision')
  if (!m) throw valueError(`Invalid format specifier '${s}' for object of type '${nameOf(v)}'`)
  const [, fill, align, sign = '-', noMinus, alternate, zero, width = '', sep, precision, , type = ''] = m
  const p = {
    fill: fill ?? (zero ? '0' : ' '),
    align: align ?? (zero && !isText ? '=' : isText ? '<' : '>'),
    width: +width,
    sep,
    size: 3,
  }
  if (
    sep &&
    !'deEfFgG%'.includes(type || (isText ? '-' : 'd')) &&
    !(sep === '_' && 'boxX'.includes(type || '-'))
  )
    throw valueError(`Cannot specify '${sep}' with '${type || 's'}'.`)
  const name = nameOf(v)
  const code = () => valueError(`Unknown format code '${type}' for object of type '${name}'`)
  if (isText) {
    if (type && type !== 's') throw code()
    if (m[3]) throw valueError(`${sign === ' ' ? 'Space' : 'Sign'} not allowed in string format specifier`)
    if (alternate) throw valueError('Alternate form (#) not allowed in string format specifier')
    if (p.align === '=') throw valueError("'=' alignment not allowed in string format specifier")
    const c = [...v]
    return place(precision === undefined ? v : c.slice(0, +precision).join(''), '', p)
  }
  if (typeof v === 'boolean') v = +v
  const whole = isBig || (typeof v === 'number' && Number.isInteger(v))
  if (whole && (type === '' || 'bcdoxXn'.includes(type))) {
    if (precision !== undefined) throw valueError('Precision not allowed in integer format specifier')
    if (noMinus) throw valueError('Negative zero coercion (z) not allowed in integer format specifier')
    if (type === 'c' && m[3]) throw valueError("Sign not allowed with integer format specifier 'c'")
    if (type === 'c' && alternate)
      throw valueError("Alternate form (#) not allowed with integer format specifier 'c'")
    if (type === 'c' && isBig && BigInt.asIntN(64, v) !== v)
      throw err('OverflowError', 'Python int too large to convert to C long')
    if (type === 'c' && !(v >= 0 && v < 0x110000))
      throw err('OverflowError', '%c arg not in range(0x110000)')
    if (type === 'c') return place(String.fromCodePoint(Number(v)), '', p)
    const negative = v < 0
    const base = { b: 2, o: 8, x: 16, X: 16 }[type] || 10
    let body = (negative ? -v : v).toString(base)
    if (type === 'X') body = body.toUpperCase()
    p.size = base === 10 ? 3 : 4
    const front = (negative ? '-' : sign === '-' ? '' : sign) + (alternate && base !== 10 ? '0' + type : '')
    return place(group(body, sep, p.size), front, p)
  }
  if (!'eEfFgG%n'.includes(type)) throw code()
  let x = toFloat(v)
  if (type === '%') x *= 100
  let negative = x < 0 || Object.is(x, -0)
  x = Math.abs(x)
  const n = precision === undefined ? 6 : +precision
  let body
  const low = type.toLowerCase()
  if (!Number.isFinite(x)) body = x !== x ? 'nan' : 'inf'
  else if (low === 'f' || low === '%') body = fixed(x, n)
  else if (low === 'e') body = exponent(x, n)
  else if (low === 'g' || low === 'n') body = general(x, n, alternate)
  else if (precision === undefined) body = str(v instanceof Float ? new Float(x) : x)
  else {
    // No type: like g, but always with a digit after the point, and with an exponent one step sooner.
    const p = n || 1
    let [d, e] = significant(x, p)
    if (!alternate) d = d.replace(/(?!^)0+$/, '')
    if (e < -4 || e >= p - 1) body = d[0] + (d.length > 1 ? '.' + d.slice(1) : '') + 'e' + power(e)
    else if (e < 0) body = '0.' + '0'.repeat(-e - 1) + d
    else body = d.slice(0, e + 1).padEnd(e + 1, '0') + '.' + (d.slice(e + 1) || '0')
  }
  if (noMinus && !/[1-9]/.test(body.replace(/e.*/, ''))) negative = false
  if (type === '%') body += '%'
  if (type === 'E' || type === 'G' || type === 'F') body = body.toUpperCase()
  if (alternate && !body.includes('.') && Number.isFinite(x)) body = body.replace(/^\d+/, '$&.')
  if (sep) body = body.replace(/^\d+/, (d) => group(d, sep, 3))
  return place(body, negative && !(x !== x) ? '-' : sign === '-' ? '' : sign, p)
}
hooks.format = (v, s) => {
  if (s) throw typeError(`unsupported format string passed to ${nameOf(v)}.__format__`)
  return str(v)
}
export const ascii = (v) =>
  repr(v).replace(/[^\0-\x7f]/gu, (c) => {
    const n = c.codePointAt(0)
    return n > 0xffff
      ? '\\U' + n.toString(16).padStart(8, '0')
      : n > 0xff
        ? '\\u' + n.toString(16).padStart(4, '0')
        : '\\x' + n.toString(16).padStart(2, '0')
  })
const shown = (v, how) => {
  if (how === 'r') return repr(v)
  if (how === 's') return str(v)
  if (how === 'a') return ascii(v)
  throw valueError(`Unknown conversion specifier ${how}`)
}
export const fstring = (v, how, s) => {
  v = how ? shown(v, how) : v
  return s === '' || s === undefined
    ? typeof v === 'string'
      ? v
      : v?.$__format__
        ? v.$__format__('')
        : str(v)
    : format(v, s)
}

// '%d items' % 3
setPercent((s, args) => {
  const list = args instanceof Tuple ? args.a : [args]
  let i = 0
  let used = false
  const out = s.replace(
    /%(?:\((.*?)\))?([-#0 +]*)(\*|\d+)?(?:\.(\*|\d+))?[hlL]?([\s\S]?)/g,
    (all, name, flags, width, precision, type, at) => {
      if (all === '%%') return '%'
      if (type === '')
        throw valueError(all === '%' ? `stray % at position ${at}` : `incomplete format at position ${at}`)
      if (name === undefined && all.length === 2 && i < list.length) {
        const v = list[i]
        if (type === 's') return str(list[i++])
        if (type === 'd' && typeof v === 'number' && Number.isInteger(v)) return String(list[i++])
      }
      const what = () =>
        name !== undefined
          ? `format argument ${repr(name)}:`
          : args instanceof Tuple
            ? `format argument ${i}:`
            : 'format argument:'
      const star = () => {
        const n = take()
        if (typeof n !== 'number' || !Number.isInteger(n))
          throw typeError(`${what()} * requires int, not ${nameOf(n)}`)
        return n
      }
      const take = () => {
        if (i >= list.length) throw typeError(`not enough arguments for format string (got ${list.length})`)
        return list[i++]
      }
      if (width === '*') {
        width = star()
        if (width < 0) {
          flags += '-'
          width = -width
        }
      }
      if (precision === '*') precision = star()
      let v
      if (name !== undefined) {
        if (!(args instanceof Dict)) throw typeError(`format requires a mapping, not ${nameOf(args)}`)
        v = getitem(args, name)
        used = true
      } else v = take()
      if (!'diouxXeEfFgGcrsa'.includes(type))
        throw valueError(
          /[a-zA-Z]/.test(type)
            ? `unsupported format %${type} at position ${at}`
            : `stray % at position ${at} or unexpected format character '${type}'${type === '%' ? '' : ' (U+' + type.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ')'} at position ${at + all.length - type.length}`,
        )
      const left = flags.includes('-')
      const fill = flags.includes('0') && !left ? '0' : ''
      const sign = flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : ''
      const size = width === undefined ? '' : String(width)
      const dot = precision === undefined ? '' : '.' + precision
      if ('rsa'.includes(type)) return format(shown(v, type), (left ? '<' : '>') + size + dot)
      if (
        type === 'c' &&
        (typeof v === 'string'
          ? len(v) !== 1
          : typeof v !== 'bigint' && typeof v !== 'boolean' && !Number.isInteger(v))
      )
        throw typeError(
          `${what()} %c requires an integer or a unicode character, not ${typeof v === 'string' ? `a string of length ${len(v)}` : nameOf(v)}`,
        )
      if (type === 'c' && typeof v !== 'string' && !(v >= 0 && v < 0x110000))
        throw err('OverflowError', `${what()} %c argument not in range(0x110000)`)
      if (type === 'c')
        return format(typeof v === 'string' ? v : String.fromCodePoint(idx(v)), (left ? '<' : '>') + size)
      const numeric =
        typeof v === 'number' || typeof v === 'bigint' || typeof v === 'boolean' || v instanceof Float
      // The digits, with zeros up to the precision, and up to the width with the flag 0.
      const whole = (body) => {
        const [, head, digits] = /^([-+ ]?(?:0[oxX])?)(.+)$/.exec(body)
        body = head + digits.padStart(+(precision ?? 0), '0')
        if (left) return body.padEnd(+size)
        return fill
          ? head + body.slice(head.length).padStart(+size - head.length, '0')
          : body.padStart(+size)
      }
      if ('diu'.includes(type)) {
        if (!numeric) throw typeError(`${what()} %${type} requires a real number, not ${nameOf(v)}`)
        return whole(format(T.int(v), sign + 'd'))
      }
      if ('oxX'.includes(type)) {
        if (!numeric || v instanceof Float || !Number.isInteger(Number(v)))
          throw typeError(`${what()} %${type} requires an integer, not ${nameOf(v)}`)
        return whole(format(v, sign + (flags.includes('#') ? '#' : '') + type))
      }
      if (!numeric) throw typeError(`${what()} %${type} requires a real number, not ${nameOf(v)}`)
      return format(
        v instanceof Float ? v : new Float(toFloat(v)),
        (left ? '<' : '') + sign + (flags.includes('#') ? '#' : '') + fill + size + dot + type,
      )
    },
  )
  if (i < list.length && !used && !(args instanceof Dict))
    throw typeError(
      `not all arguments converted during string formatting (required ${i}, got ${list.length})`,
    )
  return out
})

// ---------- '{} and {name}'.format(…) ----------
function formatText(s, args, kw, depth = 2) {
  if (depth < 0) throw valueError('Max string recursion exceeded')
  let out = ''
  const auto = formatText.auto
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c !== '{' && c !== '}') {
      out += c
      continue
    }
    if (s[i + 1] === c && depth === 2) {
      out += c
      i++
      continue
    }
    if (c === '}') throw valueError("Single '}' encountered in format string")
    let open = 1
    let j = i + 1
    for (; j < s.length && open; j++)
      if (s[j] === '{') open++
      else if (s[j] === '}') open--
    if (open)
      throw valueError(
        i + 1 >= s.length ? "Single '{' encountered in format string" : "expected '}' before end of string",
      )
    const inside = s.slice(i + 1, j - 1)
    const [, field, how, , rest = ''] = /^((?:\[[^\]]*\]|[^:![])*)(?:!(\w))?(:([\s\S]*))?$/.exec(
      inside,
    ) || ['', inside]
    const [, first, more] = /^([^.[]*)([\s\S]*)$/.exec(field)
    let v
    if (first === '' || /^\d+$/.test(first)) {
      if (first === '') {
        if (auto.manual)
          throw valueError('cannot switch from manual field specification to automatic field numbering')
      } else {
        if (auto.n)
          throw valueError('cannot switch from automatic field numbering to manual field specification')
        auto.manual = true
      }
      const n = first === '' ? auto.n++ : +first
      if (n >= args.length)
        throw err('IndexError', `Replacement index ${n} out of range for positional args tuple`)
      v = args[n]
    } else {
      if (!kw?.has(first)) throw err('KeyError', first)
      v = kw.get(first)
    }
    for (const [, name, at] of more.matchAll(/\.([^.[]+)|\[([^\]]*)\]/g))
      v = name !== undefined ? attr(v, name) : getitem(v, /^\d+$/.test(at) ? +at : at)
    out += fstring(v, how, formatText(rest, args, kw, depth - 1))
    i = j - 1
  }
  return out
}

// ---------- Methods ----------
// `spec` is 'name min max', with the parameter names after it when they may be used as keywords.
export function methods(proto, own, table) {
  for (const spec in table) {
    const [name, min, max, ...names] = spec.split(' ')
    const f = table[spec]
    Object.assign(f, {
      self: true,
      bi: true,
      cname: name,
      own,
      min: +min,
      max: max === '*' ? Infinity : +(max ?? min),
    })
    if (names[0] === 'kw') f.kw = true
    else if (names.length) f.names = names
    Object.defineProperty(proto, '$' + name, {
      value: f,
      writable: true,
      configurable: true,
      enumerable: false,
    })
  }
}
const space = /[\s\x1c-\x1f\x85]/u
// In code that isn’t strict, like the bundle of the app, `this` is an object around the text.
const cp = (s) => (state.astral ? charList(s + '') : s + '')
const need = (v, name, n) => {
  if (typeof v !== 'string') throw typeError(`${name}() argument ${n} must be str, not ${nameOf(v)}`)
}
// Where to look, from optional start and stop positions.
function part(s, from, to) {
  const c = cp(s)
  const n = c.length
  const fit = (v, or) => {
    if (v === undefined || v === null) return or
    v = idx(v, () => 'slice indices must be integers or None or have an __index__ method')
    return v < 0 ? Math.max(0, v + n) : v
  }
  const a = fit(from, 0)
  const b = Math.min(n, fit(to, n))
  if (typeof c === 'string') return [a, b, a > b ? null : a === 0 && b === n ? s : s.slice(a, b)]
  return [a, b, a > b ? null : c.slice(a, b).join('')]
}
const seek = (last, name) =>
  function (x, from, to) {
    need(x, name, 1)
    const [a, , inside] = part(this, from, to)
    if (inside === null) return -1
    const i = last ? inside.lastIndexOf(x) : inside.indexOf(x)
    return i < 0 ? -1 : a + (state.astral ? len(inside.slice(0, i)) : i)
  }
const findFirst = seek(false, 'find')
const findLast = seek(true, 'rfind')
const where = (f) =>
  function (...a) {
    const i = f.apply(this, a)
    if (i < 0) throw valueError('substring not found')
    return i
  }
const strip = (left, right) =>
  function (set) {
    if (set !== undefined && set !== null && typeof set !== 'string')
      throw typeError((left && right ? '' : left ? 'l' : 'r') + 'strip arg must be None or str')
    const bad = typeof set === 'string' ? (c) => set.includes(c) : (c) => space.test(c)
    let a = 0
    let b = this.length
    const c = cp(this)
    b = c.length
    if (left) while (a < b && bad(c[a])) a++
    if (right) while (b > a && bad(c[b - 1])) b--
    return typeof c === 'string' ? c.slice(a, b) : c.slice(a, b).join('')
  }
const separator = (sep) => {
  if (sep !== null && typeof sep !== 'string') throw typeError(`must be str or None, not ${nameOf(sep)}`)
  if (sep === '') throw valueError('empty separator')
}
const cut = (last) =>
  function (sep = null, max = -1) {
    separator(sep)
    max = idx(max)
    if (max < 0) max = Infinity
    if (sep !== null && max === Infinity) return this.split(sep)
    if (sep !== null) {
      const all = this.split(sep)
      if (all.length <= max + 1) return all
      return last
        ? [all.slice(0, all.length - max).join(sep), ...all.slice(all.length - max)]
        : [...all.slice(0, max), all.slice(max).join(sep)]
    }
    const s = this + ''
    if (max === Infinity) {
      const out = s.split(/[\s\x1c-\x1f\x85]+/u)
      if (out[0] === '') out.shift()
      if (out.length && out[out.length - 1] === '') out.pop()
      return out
    }
    const out = []
    if (!last) {
      let i = 0
      while (i < s.length) {
        while (i < s.length && space.test(s[i])) i++
        if (i >= s.length) break
        if (out.length === max) {
          out.push(s.slice(i))
          break
        }
        const from = i
        while (i < s.length && !space.test(s[i])) i++
        out.push(s.slice(from, i))
      }
      return out
    }
    let i = s.length
    while (i > 0) {
      while (i > 0 && space.test(s[i - 1])) i--
      if (!i) break
      if (out.length === max) {
        out.unshift(s.slice(0, i))
        break
      }
      const to = i
      while (i > 0 && !space.test(s[i - 1])) i--
      out.unshift(s.slice(i, to))
    }
    return out
  }
const affix = (test, name) =>
  function (x, from, to) {
    const list = x instanceof Tuple ? x.a : [x]
    for (const y of list)
      if (typeof y !== 'string')
        throw typeError(
          x instanceof Tuple
            ? `tuple for ${name} must only contain str, not ${nameOf(y)}`
            : `${name} first arg must be str or a tuple of str, not ${nameOf(y)}`,
        )
    const inside = from === undefined ? this : part(this, from, to)[2]
    return inside !== null && list.some((y) => inside[test](y))
  }
const pad = (side) =>
  function (width, fill = ' ') {
    width = idx(width)
    if (typeof fill !== 'string')
      throw typeError(`The fill character must be a unicode character, not ${nameOf(fill)}`)
    if (len(fill) !== 1) throw typeError('The fill character must be exactly one character long')
    const gap = width - len(this + '')
    if (gap <= 0) return this + ''
    if (side === 'l') return this + fill.repeat(gap)
    if (side === 'r') return fill.repeat(gap) + this
    const left = (gap >> 1) + (gap & width & 1)
    return fill.repeat(left) + this + fill.repeat(gap - left)
  }
const all = (pattern) =>
  function () {
    return pattern.test(this)
  }
const upper = /\p{Lu}|\p{Lt}/u
const cased = /[\p{Lu}\p{Ll}\p{Lt}]/u
// The first letter of a word: 'ǆ' becomes 'ǅ' and 'ß' becomes 'Ss'.
const initial = (c) => {
  if (c < '\x80') return c.toUpperCase()
  if (/[Ǆ-ǌǱ-ǳ]/.test(c))
    return {
      Ǆ: 'ǅ',
      ǅ: 'ǅ',
      ǆ: 'ǅ',
      Ǉ: 'ǈ',
      ǈ: 'ǈ',
      ǉ: 'ǈ',
      Ǌ: 'ǋ',
      ǋ: 'ǋ',
      ǌ: 'ǋ',
      Ǳ: 'ǲ',
      ǲ: 'ǲ',
      ǳ: 'ǲ',
    }[c]
  const [a, ...rest] = c.toUpperCase()
  return a + rest.join('').toLowerCase()
}
const title = (s) => {
  const low = s.toLowerCase()
  const direct = low.length === s.length
  let out = ''
  let inside = false
  let i = 0
  for (const c of s) {
    out += inside ? (direct ? low.slice(i, i + c.length) : c.toLowerCase()) : initial(c)
    i += c.length
    inside = /\p{L}/u.test(c) && c.toLowerCase() !== c.toUpperCase()
  }
  return out
}
function translate(map) {
  let out = ''
  for (const c of this) {
    const v = map instanceof Dict ? map.get(c.codePointAt(0)) : undefined
    if (v === undefined) out += c
    else if (v !== null) out += typeof v === 'number' ? String.fromCodePoint(v) : v
  }
  return out
}
export function makeTrans(a, b, c) {
  const d = new Dict()
  if (b === undefined) {
    if (!(a instanceof Dict))
      throw typeError('if you give only one argument to maketrans it must be a dict')
    for (const [k, v] of a.entries()) {
      if (typeof k === 'string' && len(k) !== 1)
        throw valueError('string keys in translatetable must be of length 1')
      d.put(typeof k === 'string' ? k.codePointAt(0) : k, v)
    }
    return d
  }
  const [x, y] = [[...a], [...b]]
  if (x.length !== y.length) throw valueError('the first two maketrans arguments must have equal length')
  x.forEach((k, i) => d.put(k.codePointAt(0), y[i].codePointAt(0)))
  for (const k of c || '') d.put(k.codePointAt(0), null)
  return d
}
methods(String.prototype, 'str', {
  'join 1'(items) {
    let list = items
    if (!Array.isArray(items)) {
      try {
        list = listOf(items)
      } catch (e) {
        if (e instanceof Exc && /not iterable/.test(str(e))) throw typeError('can only join an iterable')
        throw e
      }
    }
    if (list.some((x) => x?.cls?.enum$?.text))
      list = Array.from(list, (x) => (x?.cls?.enum$?.text ? x.$value : x))
    for (let i = 0; i < list.length; i++)
      if (typeof list[i] !== 'string')
        throw typeError(`sequence item ${i}: expected str instance, ${nameOf(list[i])} found`)
    return list.join(this)
  },
  'split 0 2 sep maxsplit': cut(false),
  'rsplit 0 2 sep maxsplit': cut(true),
  'splitlines 0 1 keepends'(keep = false) {
    const out =
      this.match(/[^\n\r\v\f\x1c-\x1e\x85\u2028\u2029]*(?:\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]|$)/g) ||
      []
    if (out[out.length - 1] === '') out.pop()
    return truthy(keep)
      ? out
      : out.map((s) => s.replace(/(?:\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029])$/, ''))
  },
  'strip 0 1': strip(true, true),
  'lstrip 0 1': strip(true, false),
  'rstrip 0 1': strip(false, true),
  'lower 0'() {
    return this.toLowerCase()
  },
  'upper 0'() {
    return this.toUpperCase()
  },
  'casefold 0'() {
    return this.toLowerCase().replaceAll('ß', 'ss').replaceAll('ς', 'σ')
  },
  'capitalize 0'() {
    if (this.length < 2) return initial(this + '')
    const n = String.fromCodePoint(this.codePointAt(0)).length
    return (
      initial(this.slice(0, n)) +
      (/[^\0-\x7f]/.test(this)
        ? this.toLowerCase().slice(this.slice(0, n).toLowerCase().length)
        : this.slice(n).toLowerCase())
    )
  },
  'title 0'() {
    return title(this)
  },
  'swapcase 0'() {
    return Array.from(this, (c) => (upper.test(c) ? c.toLowerCase() : c.toUpperCase())).join('')
  },
  'find 1 3': findFirst,
  'rfind 1 3': findLast,
  'index 1 3': where(seek(false, 'index')),
  'rindex 1 3': where(seek(true, 'rindex')),
  'count 1 3'(x, from, to) {
    need(x, 'count', 1)
    const [a, b, inside] = part(this, from, to)
    if (inside === null) return 0
    if (x === '') return b - a + 1
    let n = 0
    for (let i = inside.indexOf(x); i >= 0; i = inside.indexOf(x, i + x.length)) n++
    return n
  },
  'replace 2 3 old new count'(a, b, n = -1) {
    need(a, 'replace', 1)
    need(b, 'replace', 2)
    n = idx(n)
    if (n < 0 && a !== '') return this.replaceAll(a, () => b)
    if (a === '') {
      const c = [...this]
      if (n < 0) n = c.length + 1
      let out = ''
      for (let i = 0; i <= c.length; i++) out += (i < n ? b : '') + (c[i] ?? '')
      return out
    }
    const parts = this.split(a)
    return parts.length <= n + 1 ? parts.join(b) : [...parts.slice(0, n), parts.slice(n).join(a)].join(b)
  },
  'startswith 1 3': affix('startsWith', 'startswith'),
  'endswith 1 3': affix('endsWith', 'endswith'),
  'removeprefix 1'(x) {
    return x !== '' && this.startsWith(x) ? this.slice(x.length) : this + ''
  },
  'removesuffix 1'(x) {
    return x !== '' && this.endsWith(x) ? this.slice(0, -x.length) : this + ''
  },
  'partition 1'(sep) {
    separator(sep)
    const i = this.indexOf(sep)
    return new Tuple(i < 0 ? [this + '', '', ''] : [this.slice(0, i), sep, this.slice(i + sep.length)])
  },
  'rpartition 1'(sep) {
    separator(sep)
    const i = this.lastIndexOf(sep)
    return new Tuple(i < 0 ? ['', '', this + ''] : [this.slice(0, i), sep, this.slice(i + sep.length)])
  },
  'ljust 1 2': pad('l'),
  'rjust 1 2': pad('r'),
  'center 1 2': pad('c'),
  'zfill 1'(n) {
    const gap = idx(n) - len(this + '')
    if (gap <= 0) return this + ''
    return /^[-+]/.test(this) ? this[0] + '0'.repeat(gap) + this.slice(1) : '0'.repeat(gap) + this
  },
  'expandtabs 0 1 tabsize'(n = 8) {
    let col = 0
    let out = ''
    for (const c of this) {
      if (c === '\t') {
        const gap = n > 0 ? n - (col % n) : 0
        out += ' '.repeat(gap)
        col += gap
      } else {
        out += c
        col = c === '\n' || c === '\r' ? 0 : col + 1
      }
    }
    return out
  },
  'translate 1': translate,
  'maketrans 1 3'(a, b, c) {
    return makeTrans(a, b, c)
  },
  'format 0 * kw'(...a) {
    const kw = a[a.length - 1] instanceof KW ? a.pop().m : null
    formatText.auto = { n: 0, manual: false }
    return formatText(this + '', a, kw)
  },
  'isdigit 0': all(/^[\p{Nd}²³¹⁰⁴-⁹₀-₉]+$/u),
  'isdecimal 0': all(/^\p{Nd}+$/u),
  'isnumeric 0': all(/^\p{N}+$/u),
  'isalpha 0': all(/^\p{L}+$/u),
  'isalnum 0': all(/^[\p{L}\p{N}]+$/u),
  'isspace 0': all(/^[\s\x1c-\x1f\x85]+$/u),
  'isascii 0': all(/^[\0-\x7f]*$/),
  'isidentifier 0': all(/^[\p{L}\p{Nl}_][\p{L}\p{Mn}\p{Mc}\p{Nd}\p{Nl}\p{Pc}]*$/u),
  'isprintable 0': all(/^(?:[^\p{C}\p{Z}]| )*$/u),
  'islower 0'() {
    return cased.test(this) && !upper.test(this)
  },
  'isupper 0'() {
    return cased.test(this) && !/[\p{Ll}\p{Lt}]/u.test(this)
  },
  'istitle 0'() {
    return cased.test(this) && title(this) === this + ''
  },
  'encode 0 2'() {
    throw unsupported('bytes aren’t supported here')
  },
})
void callable
void find
void Iter
