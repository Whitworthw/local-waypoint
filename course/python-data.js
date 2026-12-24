// json, statistics and the everyday part of datetime for the Python engine.
import * as C from './python-core.js'
import { B, isFloat, isInstance, lastKw, options, sortList, truncate } from './python-lib.js'
import { methods } from './python-text.js'

const {
  T,
  Dict,
  Exc,
  Float,
  KW,
  Tuple,
  callable,
  defineType,
  dictOf,
  err,
  flt,
  idx,
  it,
  key,
  nameOf,
  repr,
  toFloat,
  truthy,
  typeError,
  unsupported,
} = C
const valueError = (m) => err('ValueError', m)
const isInt = Number.isInteger
const whole = (v) => (typeof v === 'number' && isInt(v)) || typeof v === 'bigint' || typeof v === 'boolean'
const hide = (o, k, value) =>
  Object.defineProperty(o, k, { value, writable: true, configurable: true, enumerable: false })
const failure = (name, base, from) => {
  const X = C.done(
    C.cls(
      function () {},
      function () {},
      name,
      name,
      [base],
    ),
  )
  X.from$ = from
  X.user = false
  return X
}

// ---------- json ----------
const short = { '"': '\\"', '\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\f': '\\f', '\b': '\\b' }
const code = (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')
const quoted = (s, plain) =>
  '"' +
  (plain
    ? s.replace(/["\\]|[^ -~]/g, (c) => short[c] ?? code(c))
    : s.replace(/["\\\0-\x1f]/g, (c) => short[c] ?? code(c))) +
  '"'
const dumpOptions = {
  skipkeys: false,
  ensure_ascii: true,
  check_circular: true,
  allow_nan: true,
  cls: null,
  indent: null,
  separators: null,
  default: null,
  sort_keys: false,
}
function dumps(value, kw) {
  const o = options('JSONEncoder.__init__', kw instanceof KW ? kw.m : null, dumpOptions)
  if (o.cls !== null) throw unsupported('json.dumps(cls=…) isn’t supported here. Use default=…')
  const plain = truthy(o.ensure_ascii)
  const step =
    o.indent === null
      ? null
      : typeof o.indent === 'string'
        ? o.indent
        : ' '.repeat(Math.max(0, idx(o.indent)))
  const [comma, colon] = o.separators === null ? [step === null ? ', ' : ',', ': '] : [...it(o.separators)]
  const open = new Set()
  const number = (v) => {
    if (whole(v)) return repr(typeof v === 'boolean' ? +v : v)
    const x = Number(v)
    if (Number.isFinite(x)) return repr(v)
    if (!truthy(o.allow_nan))
      throw valueError('Out of range float values are not JSON compliant: ' + repr(v))
    return x !== x ? 'NaN' : x > 0 ? 'Infinity' : '-Infinity'
  }
  const bare = (v) => (v?.cls?.enum$?.int || v?.cls?.enum$?.text ? v.$value : v)
  const around = (v, pad, [first, last], make) => {
    if (open.has(v)) throw valueError('Circular reference detected')
    open.add(v)
    const inner = step === null ? '' : pad + step
    const all = make(inner)
    open.delete(v)
    if (!all.length) return first + last
    return step === null
      ? first + all.join(comma) + last
      : first + inner + all.join(comma + inner) + pad + last
  }
  const write = (v, pad) => {
    v = bare(v)
    if (typeof v === 'string') return quoted(v, plain)
    if (v === null) return 'null'
    if (typeof v === 'boolean') return String(v)
    if (whole(v) || isFloat(v)) return number(v)
    if (Array.isArray(v) || v instanceof Tuple)
      return around(v, pad, '[]', (inner) =>
        Array.from(v instanceof Tuple ? v.a : v, (x) => write(x, inner)),
      )
    if (v instanceof Dict)
      return around(v, pad, '{}', (inner) => {
        let pairs = [...v.entries()]
        if (truthy(o.sort_keys))
          pairs = sortList(
            pairs.map((p) => new Tuple(p)),
            null,
            false,
          ).map((t) => t.a)
        const out = []
        for (const [name, x] of pairs) {
          let k = bare(name)
          if (typeof k !== 'string') {
            if (k === null) k = 'null'
            else if (typeof k === 'boolean') k = String(k)
            else if (whole(k) || isFloat(k)) k = number(k)
            else if (truthy(o.skipkeys)) continue
            else throw typeError(`keys must be str, int, float, bool or None, not ${nameOf(name)}`)
          }
          out.push(quoted(k, plain) + colon + write(x, inner))
        }
        return out
      })
    if (o.default === null)
      throw typeError(`Object of type ${v.cls?.cname ?? nameOf(v)} is not JSON serializable`)
    if (open.has(v)) throw valueError('Circular reference detected')
    open.add(v)
    const s = write(callable(o.default)(v), pad)
    open.delete(v)
    return s
  }
  return write(value, '\n')
}
const JSONDecodeError = failure('JSONDecodeError', T.ValueError, 'json.decoder')
const loadOptions = {
  cls: null,
  object_hook: null,
  parse_float: null,
  parse_int: null,
  parse_constant: null,
  object_pairs_hook: null,
}
function loads(s, kw) {
  if (typeof s !== 'string')
    throw typeError(`the JSON object must be str, bytes or bytearray, not ${nameOf(s)}`)
  const o = options('JSONDecoder.__init__', kw instanceof KW ? kw.m : null, loadOptions)
  if (o.cls !== null) throw unsupported('json.loads(cls=…) isn’t supported here')
  let at = 0
  const fail = (message, pos) => {
    const before = s.slice(0, pos)
    const line = before.split('\n').length
    const column = pos - before.lastIndexOf('\n')
    const e = err(JSONDecodeError, `${message}: line ${line} column ${column} (char ${pos})`)
    Object.assign(e, { $msg: message, $doc: s, $pos: pos, $lineno: line, $colno: column })
    throw e
  }
  const space = () => {
    while (at < s.length && ' \t\n\r'.includes(s[at])) at++
  }
  const text = () => {
    const begin = at++
    let out = ''
    for (;;) {
      const from = at
      while (at < s.length && s[at] !== '"' && s[at] !== '\\' && s[at] >= ' ') at++
      out += s.slice(from, at)
      if (at >= s.length) fail('Unterminated string starting at', begin)
      const c = s[at]
      if (c === '"') {
        at++
        return C.text(out)
      }
      if (c !== '\\') fail('Invalid control character at', at)
      const e = s[at + 1]
      if (e === undefined) fail('Unterminated string starting at', begin)
      if (e === 'u') {
        const digits = s.slice(at + 2, at + 6)
        if (!/^[\da-fA-F]{4}$/.test(digits)) fail('Invalid \\uXXXX escape', at + 1)
        out += String.fromCharCode(parseInt(digits, 16))
        at += 6
      } else {
        const v = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' }[e]
        if (v === undefined) fail('Invalid \\escape', at)
        out += v
        at += 2
      }
    }
  }
  const number = /-?(?:0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?/y
  const word = /null|true|false|NaN|-?Infinity/y
  const value = () => {
    const c = s[at]
    if (c === '"') return text()
    if (c === '{') return object()
    if (c === '[') {
      const out = []
      at++
      space()
      if (s[at] === ']') {
        at++
        return out
      }
      for (;;) {
        out.push(value())
        space()
        if (s[at] === ']') {
          at++
          return out
        }
        const comma = at
        if (s[at] !== ',') fail("Expecting ',' delimiter", at)
        at++
        space()
        if (s[at] === ']') fail('Illegal trailing comma before end of array', comma)
      }
    }
    word.lastIndex = number.lastIndex = at
    const w = word.exec(s)
    if (w) {
      at += w[0].length
      if (/[NI]/.test(w[0]) && o.parse_constant !== null) return callable(o.parse_constant)(w[0])
      return { null: null, true: true, false: false, NaN: NaN, Infinity: Infinity, '-Infinity': -Infinity }[
        w[0]
      ]
    }
    const n = number.exec(s)
    if (!n) fail('Expecting value', at)
    at += n[0].length
    if (n[1] || n[2]) return callable(o.parse_float ?? T.float)(n[0])
    return callable(o.parse_int ?? T.int)(n[0])
  }
  const object = () => {
    const pairs = []
    at++
    space()
    if (s[at] === '}') at++
    else
      for (;;) {
        if (s[at] !== '"') fail('Expecting property name enclosed in double quotes', at)
        const k = text()
        space()
        if (s[at] !== ':') fail("Expecting ':' delimiter", at)
        at++
        space()
        pairs.push([k, value()])
        space()
        if (s[at] === '}') {
          at++
          break
        }
        const comma = at
        if (s[at] !== ',') fail("Expecting ',' delimiter", at)
        at++
        space()
        if (s[at] === '}') fail('Illegal trailing comma before end of object', comma)
      }
    if (o.object_pairs_hook !== null) return callable(o.object_pairs_hook)(pairs.map((p) => new Tuple(p)))
    const d = dictOf(pairs)
    return o.object_hook === null ? d : callable(o.object_hook)(d)
  }
  space()
  const v = value()
  space()
  if (at < s.length) fail('Extra data', at)
  return v
}

// ---------- statistics, with exact sums ----------
const StatisticsError = failure('StatisticsError', T.ValueError, 'statistics')
const fraction = (v) => {
  if (whole(v)) return [BigInt(typeof v === 'boolean' ? +v : v), 1n]
  if (!isFloat(v)) throw typeError(`can't convert type '${nameOf(v)}' to numerator/denominator`)
  const [a, b] = v.$as_integer_ratio().a
  return [BigInt(a), BigInt(b)]
}
const plus = ([a, b], [c, d]) =>
  b === d
    ? [a + c, b]
    : b > d && b % d === 0n
      ? [a + c * (b / d), b]
      : d % b === 0n
        ? [a * (d / b) + c, d]
        : [a * d + c * b, b * d]
const total = (list) => list.map(fraction).reduce(plus, [0n, 1n])
const asInt = (x) => (x <= 9007199254740991n && x >= -9007199254740991n ? Number(x) : x)
const back = ([a, b], list) => (list.every(whole) && a % b === 0n ? asInt(a / b) : flt(C.bigDivide(a, b)))
const data = (v) => [...it(v)]
const need = (list, n, message) => {
  if (list.length < n) throw err(StatisticsError, message)
  return list
}
const sorted = (v) => sortList(data(v), null, false)
// The square root of a / b, rounded once.
const rootOf = ([a, b]) => {
  if (!a) return new Float(0)
  const bits = (x) => x.toString(2).length
  let shift = BigInt(bits(b) - bits(a) + 140)
  if (shift & 1n) shift++
  if (shift >= 0n) a <<= shift
  else b <<= -shift
  const r = BigInt(B.$isqrt(a / b))
  const half = shift / 2n
  const odd = r * r * b === a ? r : r | 1n
  return flt(half >= 0n ? C.bigDivide(odd, 1n << half) : Number(odd << -half))
}
const spread = (v, less, name, mean) => {
  const list = need(
    data(v),
    less + 1,
    `${name} requires at least ${less ? 'two data points' : 'one data point'}`,
  )
  const [a, b] = mean === null ? total(list) : fraction(mean)
  const n = mean === null ? BigInt(list.length) : 1n
  const squares = list.map(fraction).map(([x, y]) => {
    const top = x * b * n - a * y
    const low = y * b * n
    return [top * top, low * low]
  })
  const [x, y] = squares.reduce(plus, [0n, 1n])
  return [[x, y * BigInt(list.length - less)], list]
}
const counted = (v) => {
  const seen = new Map()
  for (const x of data(v)) {
    const k = key(x)
    const c = seen.get(k)
    if (c) c.n++
    else seen.set(k, { x, n: 1 })
  }
  return [...seen.values()]
}
const middle = (name) => (v) => {
  const a = need(sorted(v), 1, 'no median for empty data')
  const n = a.length
  if (n % 2) return a[(n - 1) / 2]
  if (name === 'low') return a[n / 2 - 1]
  if (name === 'high') return a[n / 2]
  return C.div(C.add(a[n / 2 - 1], a[n / 2]), 2)
}
const statistics = (math) => ({
  'mean 1 1 data'(v) {
    const list = need(data(v), 1, 'mean requires at least one data point')
    const [a, b] = total(list)
    return back([a, b * BigInt(list.length)], list)
  },
  'fmean 1 2 data weights'(v, weights = null) {
    const list = need(data(v), 1, 'fmean requires at least one data point')
    if (weights === null) return C.div(math.$fsum(list), list.length)
    const w = data(weights)
    if (w.length !== list.length) throw err(StatisticsError, 'data and weights must be the same length')
    const den = math.$fsum(w)
    if (!truthy(den)) throw err(StatisticsError, 'sum of weights must be non-zero')
    return C.div(math.$fsum(list.map((x, i) => C.mul(x, w[i]))), den)
  },
  'median 1 1 data': middle(),
  'median_low 1 1 data': middle('low'),
  'median_high 1 1 data': middle('high'),
  'mode 1 1 data'(v) {
    const all = counted(v)
    if (!all.length) throw err(StatisticsError, 'no mode for empty data')
    return all.reduce((a, b) => (b.n > a.n ? b : a)).x
  },
  'multimode 1 1 data'(v) {
    const all = counted(v)
    const top = Math.max(...all.map((c) => c.n))
    return all.filter((c) => c.n === top).map((c) => c.x)
  },
  'variance 1 2 data xbar'(v, mean = null) {
    return back(...spread(v, 1, 'variance', mean))
  },
  'pvariance 1 2 data mu'(v, mean = null) {
    return back(...spread(v, 0, 'pvariance', mean))
  },
  'stdev 1 2 data xbar'(v, mean = null) {
    return rootOf(spread(v, 1, 'stdev', mean)[0])
  },
  'pstdev 1 2 data mu'(v, mean = null) {
    return rootOf(spread(v, 0, 'pstdev', mean)[0])
  },
  'geometric_mean 1 1 data'(v) {
    const list = need(data(v), 1, 'Must have a non-empty dataset')
    for (const x of list) if (!(toFloat(x) > 0)) throw err(StatisticsError, 'No negative inputs allowed')
    return math.$exp(C.div(math.$fsum(list.map((x) => math.$log(x))), list.length))
  },
  'harmonic_mean 1 1 data'(v) {
    const list = need(data(v), 1, 'harmonic_mean requires at least one data point')
    for (const x of list)
      if (toFloat(x) < 0) throw err(StatisticsError, 'harmonic mean does not support negative values')
    if (list.length === 1) return list[0]
    if (!list.every(truthy)) return 0
    const [a, b] = total(list.map((x) => C.div(1, x)))
    return flt(C.bigDivide(BigInt(list.length) * b, a))
  },
  'quantiles 1 1 kw'(v, kw) {
    const o = options('quantiles', kw instanceof KW ? kw.m : null, { n: 4, method: 'exclusive' })
    const n = idx(o.n)
    if (n < 1) throw err(StatisticsError, 'n must be at least 1')
    const a = need(sorted(v), 1, 'must have at least one data point')
    if (a.length === 1) return new Array(n - 1).fill(a[0])
    const inclusive = o.method === 'inclusive'
    if (!inclusive && o.method !== 'exclusive') throw valueError(`Unknown method: ${repr(o.method)}`)
    const m = inclusive ? a.length - 1 : a.length + 1
    return Array.from({ length: n - 1 }, (_, k) => {
      const i = k + 1
      let j = Math.floor((i * m) / n)
      if (!inclusive) j = Math.min(Math.max(j, 1), a.length - 1)
      const delta = i * m - j * n
      const [x, y] = inclusive ? [a[j], a[j + 1]] : [a[j - 1], a[j]]
      return C.div(C.add(C.mul(x, n - delta), C.mul(y, delta)), n)
    })
  },
})

// ---------- datetime ----------
const DAY = 86400
const daysIn = (y, m) =>
  m === 2
    ? y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
      ? 29
      : 28
    : [4, 6, 9, 11].includes(m)
      ? 30
      : 31
const utc = (y, m, d) => {
  const x = new Date(0)
  x.setUTCFullYear(y, m - 1, d)
  return Math.round(x.getTime() / 86400000)
}
const FIRST = utc(1, 1, 1)
const ordinal = (y, m, d) => utc(y, m, d) - FIRST + 1
const pad = (n, w = 2) => String(n).padStart(w, '0')
const weekdays = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
const months =
  'January February March April May June July August September October November December'.split(' ')
const range = (name, v, low, high) => {
  v = idx(v)
  if (v < low || v > high) throw valueError(`${name} must be in ${low}..${high}, not ${v}`)
  return v
}
class Delta {
  // Microseconds as a BigInt, so that no size loses digits.
  constructor(us) {
    this.us = us
    const n = Number(us / 1000000n) / DAY
    if (Math.abs(n) > 999999999)
      throw err('OverflowError', `days=${Math.floor(n)}; must have magnitude <= 999999999`)
  }
  get parts() {
    const day = BigInt(DAY) * 1000000n
    let days = this.us / day
    let rest = this.us % day
    if (rest < 0n) {
      rest += day
      days--
    }
    return [Number(days), Number(rest / 1000000n), Number(rest % 1000000n)]
  }
  repr$() {
    const names = ['days', 'seconds', 'microseconds']
    const all = this.parts.map((n, i) => n && `${names[i]}=${n}`).filter(Boolean)
    return `datetime.timedelta(${all.join(', ') || '0'})`
  }
  str$() {
    const [d, s, us] = this.parts
    return `${d ? `${d} day${Math.abs(d) === 1 ? '' : 's'}, ` : ''}${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}${us ? '.' + pad(us, 6) : ''}`
  }
  eq$(b) {
    return b instanceof Delta && b.us === this.us
  }
  key$() {
    return '\0d' + this.us
  }
  cmp$(op, b) {
    if (b instanceof Delta) return compare(op, this.us, b.us)
  }
  size$() {
    return undefined
  }
  op$(op, b) {
    if (b instanceof Delta) {
      if (op === '+') return new Delta(this.us + b.us)
      if (op === '-') return new Delta(this.us - b.us)
      if ('/%'.includes(op[0]) && !b.us) throw err('ZeroDivisionError', 'division by zero')
      if (op === '/') return flt(C.bigDivide(this.us, b.us))
      if (op === '//') return C.floordiv(asInt(this.us), asInt(b.us))
      if (op === '%') return new Delta(BigInt(C.mod(asInt(this.us), asInt(b.us))))
    }
    if (op === '*' && whole(b)) return new Delta(this.us * BigInt(b))
    if ((op === '//' || op === '/') && whole(b)) {
      if (!Number(b)) throw err('ZeroDivisionError', 'division by zero')
      return new Delta(op === '//' ? BigInt(C.floordiv(asInt(this.us), b)) : nearest(this.us, BigInt(b)))
    }
    if ((op === '*' || op === '/') && isFloat(b)) {
      const [x, y] = fraction(b)
      if (op === '/' && !x) throw err('ZeroDivisionError', 'division by zero')
      return new Delta(op === '*' ? nearest(this.us * x, y) : nearest(this.us * y, x))
    }
  }
  rop$(op, a) {
    if (op === '*') return this.op$('*', a)
  }
  get $days() {
    return this.parts[0]
  }
  get $seconds() {
    return this.parts[1]
  }
  get $microseconds() {
    return this.parts[2]
  }
}
delete Delta.prototype.size$
const compare = (op, a, b) => (op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b)
// a / b, rounded half to even
const nearest = (a, b) => {
  if (b < 0n) [a, b] = [-a, -b]
  let q = a / b
  let r = a % b
  if (r < 0n) {
    r += b
    q--
  }
  return r * 2n > b || (r * 2n === b && q & 1n) ? q + 1n : q
}
const units = [86400000000n, 1000000n, 1n, 1000n, 60000000n, 3600000000n, 604800000000n]
const timedelta = (...a) => {
  let us = 0n
  let rest = 0
  a.forEach((v, i) => {
    if (v === undefined) return
    if (whole(v)) us += BigInt(v) * units[i]
    else if (isFloat(v)) {
      const n = Math.trunc(Number(v))
      if (!Number.isFinite(n)) truncate(v)
      const [x, y] = fraction(flt(Number(v) - n))
      us += BigInt(n) * units[i]
      const part = x * units[i]
      us += part / y
      rest += Number(part % y) / Number(y)
    } else throw typeError(`unsupported type for timedelta ${timedelta.names[i]} component: ${nameOf(v)}`)
  })
  const low = Math.floor(rest)
  const d = rest - low
  return new Delta(us + BigInt(d > 0.5 || (d === 0.5 && (BigInt(low) + us) & 1n) ? low + 1 : low))
}
defineType('timedelta', timedelta, Delta)
timedelta.names = ['days', 'seconds', 'microseconds', 'milliseconds', 'minutes', 'hours', 'weeks']
methods(Delta.prototype, 'timedelta', {
  'total_seconds 0'() {
    return flt(C.bigDivide(this.us, 1000000n))
  },
})
const unary = (js, k, f) =>
  hide(
    js.prototype,
    '$' + k,
    Object.assign(
      function () {
        return f(this)
      },
      { self: true, bi: true, cname: k, min: 0, max: 0 },
    ),
  )
unary(Delta, '__neg__', (d) => new Delta(-d.us))
unary(Delta, '__pos__', (d) => d)
unary(Delta, '__abs__', (d) => new Delta(d.us < 0n ? -d.us : d.us))
unary(Delta, '__bool__', (d) => d.us !== 0n)

const checkDate = (y, m, d) => {
  if (m === undefined || d === undefined || y === undefined)
    throw typeError(
      `function missing required argument '${y === undefined ? 'year' : m === undefined ? 'month' : 'day'}' (pos ${y === undefined ? 1 : m === undefined ? 2 : 3})`,
    )
  y = range('year', y, 1, 9999)
  m = range('month', m, 1, 12)
  d = idx(d)
  if (d < 1 || d > daysIn(y, m))
    throw valueError(`day ${d} must be in range 1..${daysIn(y, m)} for month ${m} in year ${y}`)
  return [y, m, d]
}
const clock = (h, m, s, us) => [
  range('hour', h, 0, 23),
  range('minute', m, 0, 59),
  range('second', s, 0, 59),
  range('microsecond', us, 0, 999999),
]
const noZone = (z) => {
  if (z !== null && z !== undefined) throw unsupported('time zones aren’t supported here')
}
class Day {
  constructor(y, m, d) {
    this.$year = y
    this.$month = m
    this.$day = d
  }
  get number() {
    return ordinal(this.$year, this.$month, this.$day)
  }
  // Microseconds since year 1, to compare and subtract.
  get us() {
    return BigInt(this.number) * 86400000000n
  }
  at(us) {
    const [y, m, d] = fromOrdinal(us / 86400000000n)
    return new Day(y, m, d)
  }
  repr$() {
    return `datetime.date(${this.$year}, ${this.$month}, ${this.$day})`
  }
  str$() {
    return `${pad(this.$year, 4)}-${pad(this.$month)}-${pad(this.$day)}`
  }
  format$(s) {
    return strftime(this, s)
  }
  eq$(b) {
    return b?.constructor === this.constructor && b.us === this.us
  }
  key$() {
    return '\0t' + this.constructor.name.length + this.us
  }
  cmp$(op, b) {
    if (b?.constructor === this.constructor) return compare(op, this.us, b.us)
    if (b instanceof Day) throw typeError(`can't compare ${nameOf(this)} to ${nameOf(b)}`)
  }
  op$(op, b) {
    if (b instanceof Delta && (op === '+' || op === '-')) {
      // A date ignores hours.
      const by = this instanceof Moment ? b.us : BigInt(b.parts[0]) * 86400000000n
      return this.at(op === '+' ? this.us + by : this.us - by)
    }
    if (op === '-' && b?.constructor === this.constructor) return new Delta(this.us - b.us)
  }
  rop$(op, a) {
    if (op === '+' && a instanceof Delta) return this.op$('+', a)
  }
}
class Moment extends Day {
  constructor(y, m, d, h = 0, min = 0, s = 0, us = 0) {
    super(y, m, d)
    this.$hour = h
    this.$minute = min
    this.$second = s
    this.$microsecond = us
    this.$tzinfo = null
  }
  get us() {
    return (
      super.us +
      BigInt(this.$hour * 3600 + this.$minute * 60 + this.$second) * 1000000n +
      BigInt(this.$microsecond)
    )
  }
  at(us) {
    const s = us / 1000000n
    return new Moment(
      ...fromOrdinal(us / 86400000000n),
      Number((s / 3600n) % 24n),
      Number((s / 60n) % 60n),
      Number(s % 60n),
      Number(us % 1000000n),
    )
  }
  repr$() {
    const all = [this.$year, this.$month, this.$day, this.$hour, this.$minute]
    if (this.$second || this.$microsecond) all.push(this.$second)
    if (this.$microsecond) all.push(this.$microsecond)
    return `datetime.datetime(${all.join(', ')})`
  }
  str$() {
    return this.$isoformat(' ')
  }
}
const fromOrdinal = (n) => {
  n = Number(n)
  if (n < 1 || n > 3652059) throw err('OverflowError', 'date value out of range')
  const x = new Date((n - 1 + FIRST) * 86400000)
  return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]
}
const hms = (t) =>
  `${pad(t.$hour)}:${pad(t.$minute)}:${pad(t.$second)}${t.$microsecond ? '.' + pad(t.$microsecond, 6) : ''}`
class Clock {
  constructor(h, m, s, us) {
    this.$hour = h
    this.$minute = m
    this.$second = s
    this.$microsecond = us
  }
  get us() {
    return ((this.$hour * 60 + this.$minute) * 60 + this.$second) * 1e6 + this.$microsecond
  }
  repr$() {
    const all = [this.$hour, this.$minute]
    if (this.$second || this.$microsecond) all.push(this.$second)
    if (this.$microsecond) all.push(this.$microsecond)
    return `datetime.time(${all.join(', ')})`
  }
  str$() {
    return hms(this)
  }
  format$(s) {
    return strftime(this, s)
  }
  eq$(b) {
    return b instanceof Clock && b.us === this.us
  }
  key$() {
    return '\0T' + this.us
  }
  cmp$(op, b) {
    if (b instanceof Clock) return compare(op, this.us, b.us)
  }
}
const weekday = (d) => (d.number + 6) % 7
function strftime(t, s) {
  if (typeof s !== 'string') throw typeError(`strftime() argument 1 must be str, not ${nameOf(s)}`)
  const h = t.$hour ?? 0
  const has = t instanceof Day
  const d = has ? t : new Day(1900, 1, 1)
  return s.replace(/%([\s\S]?)/g, (all, c) => {
    switch (c) {
      case 'Y':
        return String(d.$year)
      case 'm':
        return pad(d.$month)
      case 'd':
        return pad(d.$day)
      case 'H':
        return pad(h)
      case 'M':
        return pad(t.$minute ?? 0)
      case 'S':
        return pad(t.$second ?? 0)
      case 'f':
        return pad(t.$microsecond ?? 0, 6)
      case 'y':
        return pad(d.$year % 100)
      case 'A':
        return weekdays[weekday(d)]
      case 'a':
        return weekdays[weekday(d)].slice(0, 3)
      case 'B':
        return months[d.$month - 1]
      case 'b':
        return months[d.$month - 1].slice(0, 3)
      case 'j':
        return pad(d.number - ordinal(d.$year, 1, 1) + 1, 3)
      case 'I':
        return pad(h % 12 || 12)
      case 'p':
        return h < 12 ? 'AM' : 'PM'
      case 'w':
        return String((weekday(d) + 1) % 7)
      case 'u':
        return String(weekday(d) + 1)
      case 'F':
        return `${d.$year}-${pad(d.$month)}-${pad(d.$day)}`
      case 'T':
        return `${pad(h)}:${pad(t.$minute ?? 0)}:${pad(t.$second ?? 0)}`
      case 'z':
      case 'Z':
        return ''
      case '%':
        return '%'
    }
    throw unsupported(`strftime(“${all}”) isn’t supported here`)
  })
}
const readers = {
  Y: '(\\d\\d\\d\\d)',
  m: '(1[0-2]|0[1-9]|[1-9])',
  d: '(3[01]|[12]\\d|0[1-9]|[1-9]| [1-9])',
  H: '(2[0-3]|[01]\\d|\\d)',
  I: '(1[0-2]|0[1-9]|[1-9]| [1-9])',
  M: '([0-5]\\d|\\d)',
  S: '(6[01]|[0-5]\\d|\\d)',
  f: '(\\d{1,6})',
  y: '(\\d\\d)',
  p: '(am|pm)',
  j: '(36[0-6]|3[0-5]\\d|[12]\\d\\d|0[1-9]\\d|00[1-9]|[1-9]\\d|0[1-9]|[1-9])',
}
readers.b = `(${months.map((m) => m.slice(0, 3)).join('|')})`
readers.B = `(${months
  .slice()
  .sort((a, b) => b.length - a.length)
  .join('|')})`
readers.a = `(${weekdays.map((m) => m.slice(0, 3)).join('|')})`
readers.A = `(${weekdays.join('|')})`
function strptime(s, f) {
  for (const [i, v] of [s, f].entries())
    if (typeof v !== 'string') throw typeError(`strptime() argument ${i + 1} must be str, not ${nameOf(v)}`)
  const order = []
  const source = f.replace(/%([\s\S]?)|[\\^$.|?*+()[\]{}]|\s+/g, (all, c) => {
    if (c === undefined) return /\s/.test(all) ? '\\s+' : '\\' + all
    if (c === '%') return '%'
    const parts = { F: 'Y-m-d', T: 'H:M:S' }[c]
    if (parts) return parts.replace(/[A-Za-z]/g, (x) => (order.push(x), readers[x]))
    if (!readers[c]) {
      if (/[zZUWcxXGVu]/.test(c)) throw unsupported(`strptime(“${all}”) isn’t supported here`)
      throw valueError(c ? `'${c}' is a bad directive in format '${f}'` : `stray %% in format '${f}'`)
    }
    order.push(c)
    return readers[c]
  })
  const m = new RegExp('^' + source, 'i').exec(s)
  if (!m) throw valueError(`time data ${repr(s)} does not match format ${repr(f)}`)
  if (m[0].length < s.length) throw valueError(`unconverted data remains: ${s.slice(m[0].length)}`)
  const got = {}
  order.forEach((c, i) => (got[c] = m[i + 1]))
  const month = got.m
    ? +got.m
    : got.b || got.B
      ? months.findIndex((x) => x.toLowerCase().startsWith((got.b || got.B).toLowerCase())) + 1
      : 1
  const year = got.Y ? +got.Y : got.y ? +got.y + (+got.y > 68 ? 1900 : 2000) : 1900
  let hour = got.H ? +got.H : got.I ? +got.I % 12 : 0
  if (got.p && !got.H && got.p.toLowerCase() === 'pm') hour += 12
  if (got.j && !got.d)
    return new Moment(...fromOrdinal(ordinal(year, 1, 1) + +got.j - 1), hour, +(got.M ?? 0), +(got.S ?? 0))
  return datetime(
    year,
    month,
    +(got.d ?? 1),
    hour,
    +(got.M ?? 0),
    +(got.S ?? 0),
    got.f ? +got.f.padEnd(6, '0') : 0,
  )
}
const badIso = (s) => valueError(`Invalid isoformat string: ${repr(s)}`)
const isoText = (s) => {
  if (typeof s !== 'string') throw typeError('fromisoformat: argument must be str')
  return s
}
const date = (y, m, d) => new Day(...checkDate(y, m, d))
const datetime = (y, m, d, h = 0, min = 0, s = 0, us = 0, zone = null) => {
  noZone(zone)
  return new Moment(...checkDate(y, m, d), ...clock(h, min, s, us))
}
const time = (h = 0, m = 0, s = 0, us = 0, zone = null) => {
  noZone(zone)
  return new Clock(...clock(h, m, s, us))
}
defineType('date', date, Day)
defineType('datetime', datetime, Moment, date)
defineType('time', time, Clock)
date.names = ['year', 'month', 'day']
datetime.names = ['year', 'month', 'day', 'hour', 'minute', 'second', 'microsecond', 'tzinfo']
time.names = ['hour', 'minute', 'second', 'microsecond', 'tzinfo']
for (const X of [date, datetime, time, timedelta]) {
  X.from$ = 'datetime'
  X.long$ = 'datetime.' + X.cname
  X.setattr$ = undefined
}
const onType = (X, table) => {
  for (const k in table) X['$' + k] = Object.assign(table[k], { bi: true, cname: k })
}
const now = () => {
  const x = new Date()
  return new Moment(
    x.getFullYear(),
    x.getMonth() + 1,
    x.getDate(),
    x.getHours(),
    x.getMinutes(),
    x.getSeconds(),
    x.getMilliseconds() * 1000,
  )
}
onType(date, {
  today() {
    const x = now()
    return new Day(x.$year, x.$month, x.$day)
  },
  fromordinal: (n) => new Day(...fromOrdinal(idx(n))),
  fromisoformat(s) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(isoText(s)) || /^(\d{4})(\d\d)(\d\d)$/.exec(s)
    if (!m) throw badIso(s)
    return date(+m[1], +m[2], +m[3])
  },
})
onType(datetime, {
  now(zone) {
    noZone(zone)
    return now()
  },
  today: now,
  strptime,
  combine: (d, t) => new Moment(d.$year, d.$month, d.$day, t.$hour, t.$minute, t.$second, t.$microsecond),
  fromordinal: (n) => new Moment(...fromOrdinal(idx(n))),
  fromtimestamp() {
    throw unsupported('datetime.fromtimestamp depends on a time zone, so it isn’t supported here')
  },
  fromisoformat(s) {
    const m =
      /^(\d{4})-?(\d\d)-?(\d\d)(?:[\s\S](\d\d)(?::?(\d\d)(?::?(\d\d)(?:[.,](\d+))?)?)?)?(Z|[-+]\d\d:?\d\d)?$/.exec(
        isoText(s),
      )
    if (!m) throw badIso(s)
    noZone(m[8])
    return datetime(
      +m[1],
      +m[2],
      +m[3],
      +(m[4] ?? 0),
      +(m[5] ?? 0),
      +(m[6] ?? 0),
      +(m[7] ?? '').slice(0, 6).padEnd(6, '0'),
    )
  },
})
date.$min = new Day(1, 1, 1)
date.$max = new Day(9999, 12, 31)
datetime.$min = new Moment(1, 1, 1)
datetime.$max = new Moment(9999, 12, 31, 23, 59, 59, 999999)
const changed = (make) =>
  Object.assign(function (...a) {
    const kw = lastKw(a)
    const names = make.names.slice(0, -1).concat(make === date ? 'day' : [])
    const all = names.map((n, i) => a[i] ?? this['$' + n])
    if (kw)
      for (const [k, v] of kw) {
        const i = names.indexOf(k)
        if (i < 0 && k !== 'tzinfo') throw C.unknown('replace', k, [])
        if (i < 0) noZone(v)
        else all[i] = v
      }
    return make(...all)
  })
methods(Day.prototype, 'date', {
  'weekday 0'() {
    return weekday(this)
  },
  'isoweekday 0'() {
    return weekday(this) + 1
  },
  'toordinal 0'() {
    return this.number
  },
  'isoformat 0'() {
    return Day.prototype.str$.call(this)
  },
  'strftime 1'(s) {
    return strftime(this, s)
  },
  'replace 0 3 kw': changed(date),
})
methods(Moment.prototype, 'datetime', {
  'date 0'() {
    return new Day(this.$year, this.$month, this.$day)
  },
  'time 0'() {
    return new Clock(this.$hour, this.$minute, this.$second, this.$microsecond)
  },
  'isoformat 0 1 sep'(sep = 'T') {
    return Day.prototype.str$.call(this) + sep + hms(this)
  },
  'replace 0 7 kw': changed(datetime),
  'timestamp 0'() {
    throw unsupported('datetime.timestamp depends on a time zone, so it isn’t supported here')
  },
})
methods(Clock.prototype, 'time', {
  'isoformat 0'() {
    return hms(this)
  },
  'strftime 1'(s) {
    return strftime(this, s)
  },
  'replace 0 4 kw': changed(time),
})
export function install(module, modules) {
  module(
    'json',
    { 'dumps 1 1 kw': dumps, 'loads 1 1 kw': loads },
    { JSONDecodeError },
    'dump load JSONEncoder JSONDecoder',
  )
  B.$isqrt = modules.math.$isqrt
  hide(B, '$isqrt', B.$isqrt)
  module(
    'statistics',
    statistics(modules.math),
    { StatisticsError },
    'NormalDist correlation covariance linear_regression median_grouped kde kde_random',
  )
  module(
    'datetime',
    {},
    { date, datetime, time, timedelta, MINYEAR: 1, MAXYEAR: 9999 },
    'timezone tzinfo UTC',
  )
}
void Exc
void isInstance
