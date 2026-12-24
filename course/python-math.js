// Powers, logarithms and angles for the Python engine, rounded to the nearest float.
//
// The ones in JavaScript are often off in the last digit, and differ between browsers, so 2.0 ** 1.5 would
// show another number than in Python. A number here is a pair [h, l] that stands for h + l exactly.
const LN2 = [0.6931471805599453, 2.3190468138462996e-17]
const HALF_PI = [1.5707963267948966, 6.123233995736766e-17, -1.4973849048591833e-33]

const sum = (a, b) => {
  const h = a + b
  const t = h - a
  return [h, a - (h - t) + (b - t)]
}
const tidy = (a, b) => {
  const h = a + b
  return [h, b - (h - a)]
}
const product = (a, b) => {
  const h = a * b
  let t = 134217729 * a
  const a1 = t - (t - a)
  const a2 = a - a1
  t = 134217729 * b
  const b1 = t - (t - b)
  const b2 = b - b1
  return [h, a1 * b1 - h + a1 * b2 + a2 * b1 + a2 * b2]
}
const add = ([a, b], [c, d]) => {
  const [h, l] = sum(a, c)
  const [x, y] = sum(b, d)
  const [p, q] = tidy(h, l + x)
  return tidy(p, q + y)
}
const mul = ([a, b], [c, d]) => {
  const [h, l] = product(a, c)
  return tidy(h, l + (a * d + b * c))
}
const minus = ([a, b]) => [-a, -b]
const div = (a, b) => {
  const q = a[0] / b[0]
  const r = add(a, minus(mul(b, [q, 0])))
  return tidy(q, r[0] / b[0])
}
// 1 / n!, as pairs
const PARTS = [[1, 0]]
for (let n = 1; n < 30; n++) PARTS.push(div(PARTS[n - 1], [n, 0]))
// c[from] + c[from + step] * x + … up to c[to]. The terms from ‘plain’ on are too small to need a pair.
function series(x, from, plain, to, step) {
  let small = 0
  let n = to
  for (; n >= plain; n -= step) small = small * x[0] + PARTS[n][0]
  // total = total * x + PARTS[n], written out because everything here waits for this loop.
  const [xh, xl] = x
  let t = 134217729 * xh
  const x1 = t - (t - xh)
  const x2 = xh - x1
  let h = small
  let l = 0
  for (; n >= from; n -= step) {
    t = 134217729 * h
    const h1 = t - (t - h)
    const h2 = h - h1
    const p = h * xh
    const q = h1 * x1 - p + h1 * x2 + h2 * x1 + h2 * x2 + (h * xl + l * xh)
    const c = PARTS[n][0]
    const r = c + p
    l = c - r + p + (q + PARTS[n][1])
    h = r + l
    l = r - h + l
  }
  return [h, l]
}
// e ** x as [pair, k], for pair * 2 ** k
function power(x) {
  const k = Math.round(x[0] / LN2[0])
  const r = add(x, minus(mul(LN2, [k, 0])))
  let p = series([r[0] / 64, r[1] / 64], 0, 7, 12, 1)
  for (let i = 0; i < 6; i++) p = mul(p, p)
  return [p, k]
}
const scale = ([[h, l], k]) => {
  if (k > -1000 && k < 1000) return (h + l) * 2 ** k
  return (h + l) * 2 ** (k >> 1) * 2 ** (k - (k >> 1))
}
const view = new DataView(new ArrayBuffer(8))
// ln(x) for a positive x as [k, pair], for k * ln 2 + pair
function ln(x) {
  let k = 0
  if (x < 1e-300) {
    x *= 2 ** 100
    k = -100
  }
  view.setFloat64(0, x)
  const e = ((view.getUint32(0) >>> 20) & 2047) - 1023
  if (e || k) {
    x /= 2 ** e
    k += e
    if (x > 1.4142135623730951) {
      x /= 2
      k++
    }
  }
  if (x === 1) return [k, [0, 0]]
  const y = Math.log(x)
  const [p, n] = power([-y, 0])
  const [h, l] = add(mul(p, [x * 2 ** n, 0]), [-1, 0])
  return [k, add([y, 0], [h, l])]
}
const whole = ([k, p]) => add(mul(LN2, [k, 0]), p)
const usual = (x) => x > 0 && x < Infinity
export const log = (x) => (usual(x) ? whole(ln(x))[0] : Math.log(x))
export const log2 = (x) => {
  if (!usual(x)) return Math.log2(x)
  const [k, p] = ln(x)
  return add([k, 0], div(p, LN2))[0]
}
export const exp = (x) => (Math.abs(x) < 745 && x ? scale(power([x, 0])) : Math.exp(x))

export function pow(x, y) {
  if (y === 2) return x * x
  if (y === 1) return x
  if (y === -1) return 1 / x
  const r = x ** y
  if (!Number.isFinite(r) || !r || Math.abs(r) < 1e-290 || Math.abs(r) > 1e290) return r
  const size = Math.abs(x)
  if (size === 1 || !y) return r
  if (y === 0.5) return Math.sqrt(x)
  let p
  if (Number.isInteger(y) && Math.abs(y) <= 1024) {
    let base = [size, 0]
    p = [1, 0]
    for (let n = Math.abs(y); ; base = mul(base, base)) {
      if (n % 2) p = mul(p, base)
      n = Math.floor(n / 2)
      if (!n) break
    }
    if (y < 0) p = div([1, 0], p)
    p = p[0]
  } else p = scale(power(mul(whole(ln(size)), [y, 0])))
  if (p !== p) return r
  return r < 0 ? -p : p
}

// [sin x, cos x] as pairs
function turn(x) {
  const n = Math.round(x / HALF_PI[0])
  let r = [x, 0]
  if (n) for (const part of HALF_PI) r = add(r, minus(product(part, n)))
  const square = minus(mul(r, r))
  const s = mul(series(square, 1, 17, 27, 2), r)
  const c = series(square, 0, 18, 28, 2)
  return [
    [s, c],
    [c, minus(s)],
    [minus(s), minus(c)],
    [minus(c), s],
  ][((n % 4) + 4) % 4]
}
const near = (x) => Math.abs(x) < 1e6 && Math.abs(x) > 1e-8
export const sin = (x) => (near(x) ? turn(x)[0][0] : Math.sin(x))
export const cos = (x) => (near(x) ? turn(x)[1][0] : Math.cos(x))
export const tan = (x) => {
  if (!near(x)) return Math.tan(x)
  const [s, c] = turn(x)
  return div(s, c)[0]
}
// The angles start from the answer of JavaScript and take one step to the exact one.
export const atan2 = (y, x) => {
  const t = Math.atan2(y, x)
  if (!near(t) || !(Math.abs(x) < 1e150 && Math.abs(y) < 1e150 && Math.abs(x) + Math.abs(y) > 1e-150))
    return t
  const [s, c] = turn(t)
  const off = add(mul(c, [y, 0]), minus(mul(s, [x, 0])))
  return add([t, 0], [off[0] / (x * c[0] + y * s[0]), 0])[0]
}
export const atan = (x) => (Math.abs(x) < 1e150 ? atan2(x, 1) : Math.atan(x))
export const asin = (x) => {
  const t = Math.asin(x)
  if (!near(t) || Math.abs(x) > 0.999) return t
  const [s, c] = turn(t)
  return t + add([x, 0], minus(s))[0] / c[0]
}
export const acos = (x) => {
  const t = Math.acos(x)
  if (!near(t) || Math.abs(x) > 0.999) return t
  const [s, c] = turn(t)
  return t + add(c, [-x, 0])[0] / s[0]
}
