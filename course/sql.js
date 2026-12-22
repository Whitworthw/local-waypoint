// A small SQL engine for practice. It covers the queries that come up in analyst screens:
// joins, grouping, CASE, subqueries, WITH and window functions. Dates are text, so they
// compare and sort as written: 2027-01-31. It never touches storage or the network.
const words = new Set(
  `select distinct from where group by order having limit join left inner on as and or not in is null like
  between case when then else end with asc desc over partition union all exists true false`.split(/\s+/),
)
function tokenize(sql) {
  const out = []
  const re =
    /\s+|--[^\n]*|('(?:[^']|'')*')|(\d+(?:\.\d+)?)|([a-z_]\w*)|"([^"]+)"|(<=|>=|<>|!=|\|\||[-+*/%(),.<>=;])/giy
  let at = 0
  while (at < sql.length) {
    re.lastIndex = at
    const m = re.exec(sql)
    if (!m) throw Error(`Can’t read “${sql.slice(at, at + 12)}”.`)
    at = re.lastIndex
    if (m[1]) out.push({ t: 'str', v: m[1].slice(1, -1).replaceAll("''", "'") })
    else if (m[2]) out.push({ t: 'num', v: Number(m[2]) })
    else if (m[3]) {
      const low = m[3].toLowerCase()
      out.push(words.has(low) ? { t: 'word', v: low } : { t: 'name', v: m[3] })
    } else if (m[4]) out.push({ t: 'name', v: m[4] })
    else if (m[5]) out.push({ t: 'op', v: m[5] })
  }
  return out
}
const aggregates = ['count', 'sum', 'avg', 'min', 'max']
const ranks = ['row_number', 'rank', 'dense_rank', 'lag', 'lead']

function parse(sql) {
  const toks = tokenize(sql)
  let i = 0
  const peek = (v, n = 0) => toks[i + n]?.v === v && ['word', 'op'].includes(toks[i + n].t)
  const eat = (v) => peek(v) && ++i > 0
  const shown = () => (toks[i] ? `“${toks[i].v}”` : 'the end of the query')
  const need = (v) => {
    if (!eat(v)) throw Error(`Expected ${v.toUpperCase()} before ${shown()}.`)
  }
  const name = () => {
    if (toks[i]?.t !== 'name') throw Error(`Expected a name before ${shown()}.`)
    return toks[i++].v
  }
  const list = (fn) => {
    const out = [fn()]
    while (eat(',')) out.push(fn())
    return out
  }
  function query() {
    const ctes = []
    if (eat('with'))
      do {
        const n = name()
        need('as')
        need('(')
        ctes.push([n, query()])
        need(')')
      } while (eat(','))
    const q = select()
    const unions = []
    while (eat('union')) {
      const all = eat('all')
      unions.push({ all, q: select() })
    }
    const orders = []
    if (eat('order')) {
      need('by')
      orders.push(...ordering())
    }
    let limit = Infinity
    if (eat('limit')) limit = expr()
    return { ctes, ...q, unions, orders, limit }
  }
  const ordering = () =>
    list(() => {
      const e = expr()
      const desc = eat('desc')
      if (!desc) eat('asc')
      return { e, desc }
    })
  function source() {
    let from
    if (eat('(')) {
      from = { q: query() }
      need(')')
    } else from = { table: name() }
    eat('as')
    from.as = toks[i]?.t === 'name' ? name() : from.table || 'sub'
    return from
  }
  function select() {
    need('select')
    const distinct = eat('distinct')
    const cols = list(() => {
      if (eat('*')) return { star: true }
      if (toks[i]?.t === 'name' && peek('.', 1) && peek('*', 2)) {
        const star = name()
        i += 2
        return { star }
      }
      const e = expr()
      let as
      if (eat('as')) as = name()
      else if (toks[i]?.t === 'name') as = name()
      return { e, as: as || (e.k === 'col' ? e.name : e.k === 'fn' ? e.name : 'value') }
    })
    let from = null
    const joins = []
    if (eat('from')) {
      from = source()
      for (;;) {
        const left = eat('left')
        if (!left) eat('inner')
        if (!eat('join')) break
        const s = source()
        need('on')
        joins.push({ ...s, left, on: expr() })
      }
    }
    const where = eat('where') ? expr() : null
    let groups = null
    if (eat('group')) {
      need('by')
      groups = list(expr)
    }
    const having = eat('having') ? expr() : null
    return { distinct, cols, from, joins, where, groups, having }
  }
  const bin = (next, ops) => () => {
    let a = next()
    for (;;) {
      const op = ops.find((o) => peek(o))
      if (!op) return a
      i++
      a = { k: 'bin', op, a, b: next() }
    }
  }
  function atom() {
    if (eat('(')) {
      if (peek('select') || peek('with')) {
        const q = query()
        need(')')
        return { k: 'sub', q }
      }
      const e = expr()
      need(')')
      return e
    }
    if (eat('-')) return { k: 'bin', op: '-', a: { k: 'val', v: 0 }, b: atom() }
    if (eat('null')) return { k: 'val', v: null }
    if (eat('true')) return { k: 'val', v: true }
    if (eat('false')) return { k: 'val', v: false }
    if (eat('exists')) {
      need('(')
      const q = query()
      need(')')
      return { k: 'exists', q }
    }
    if (eat('case')) {
      const base = peek('when') ? null : expr()
      const whens = []
      while (eat('when')) {
        const w = expr()
        need('then')
        whens.push([base ? { k: 'bin', op: '=', a: base, b: w } : w, expr()])
      }
      const other = eat('else') ? expr() : { k: 'val', v: null }
      need('end')
      return { k: 'case', whens, other }
    }
    const t = toks[i]
    if (t?.t === 'str' || t?.t === 'num') {
      i++
      return { k: 'val', v: t.v }
    }
    if ((peek('left') && peek('(', 1)) || t?.t === 'name') {
      const first = String(toks[i++].v)
      if (eat('(')) {
        const fn = { k: 'fn', name: first.toLowerCase(), args: [] }
        if (eat('*')) fn.star = true
        else if (!peek(')')) {
          fn.distinct = eat('distinct')
          fn.args = list(expr)
        }
        need(')')
        if (eat('over')) {
          need('(')
          fn.over = { by: [], orders: [] }
          if (eat('partition')) {
            need('by')
            fn.over.by = list(expr)
          }
          if (eat('order')) {
            need('by')
            fn.over.orders = ordering()
          }
          need(')')
        }
        return fn
      }
      if (eat('.')) return { k: 'col', table: first, name: name() }
      return { k: 'col', name: first }
    }
    throw Error(`Can’t use ${shown()} here.`)
  }
  const add = bin(bin(atom, ['*', '/', '%']), ['+', '-', '||'])
  function compare() {
    let a = add()
    for (;;) {
      const op = ['=', '<>', '!=', '<=', '>=', '<', '>'].find((o) => peek(o))
      if (op) {
        i++
        a = { k: 'bin', op, a, b: add() }
        continue
      }
      if (eat('is')) {
        const not = eat('not')
        need('null')
        a = { k: 'null', a, not }
        continue
      }
      const not = peek('not') && ['in', 'like', 'between'].some((w) => peek(w, 1)) && eat('not')
      if (eat('in')) {
        need('(')
        a =
          peek('select') || peek('with')
            ? { k: 'in', a, q: query(), not }
            : { k: 'in', a, list: list(expr), not }
        need(')')
      } else if (eat('like')) a = { k: 'like', a, b: add(), not }
      else if (eat('between')) {
        const lo = add()
        need('and')
        a = { k: 'between', a, lo, hi: add(), not }
      } else return a
    }
  }
  const not = () => (eat('not') ? { k: 'not', a: not() } : compare())
  const and = bin(not, ['and'])
  function expr() {
    return bin(and, ['or'])()
  }
  const q = query()
  eat(';')
  if (i < toks.length) throw Error(`Didn’t expect ${shown()}.`)
  return q
}

const truth = (v) => (v === null || v === undefined ? null : Boolean(v))
const flip = (v) => (v === null ? null : !v)
const same = (v) => JSON.stringify(v)
function order(a, b) {
  if (a === b) return 0
  if (a === null || a === undefined) return -1
  if (b === null || b === undefined) return 1
  return a < b ? -1 : 1
}
function has(e, test) {
  if (!e || typeof e !== 'object') return false
  if (test(e)) return true
  return Object.entries(e).some(([k, v]) => k !== 'q' && has(v, test))
}
const isAgg = (e) => e.k === 'fn' && !e.over && aggregates.includes(e.name)

function execute(q, tables, outer) {
  const local = { ...tables }
  for (const [n, sub] of q.ctes || []) local[n.toLowerCase()] = execute(sub, local, outer)
  const load = (s) => {
    if (s.q) return execute(s.q, local, outer)
    const rows = local[s.table.toLowerCase()]
    if (!rows) throw Error(`There is no table named “${s.table}”.`)
    return rows
  }
  function lookup(scope, table, n) {
    for (let s = scope; s; s = s.outer) {
      const found = []
      for (const [as, row] of Object.entries(s.rows || {})) {
        if (table && as !== table.toLowerCase()) continue
        const key = Object.keys(row).find((c) => c.toLowerCase() === n.toLowerCase())
        if (key) found.push(row[key])
      }
      if (found.length > 1) throw Error(`“${n}” is in more than one table. Write the table name first.`)
      if (found.length) return found[0]
      if (!table && s.alias && Object.hasOwn(s.alias, n.toLowerCase())) return s.alias[n.toLowerCase()]
    }
    throw Error(`There is no column named “${table ? table + '.' : ''}${n}”.`)
  }
  function math(op, a, b) {
    if (a === null || b === null) return null
    if (op === '+') return Number(a) + Number(b)
    if (op === '-') return Number(a) - Number(b)
    if (op === '*') return Number(a) * Number(b)
    if (op === '||') return String(a) + String(b)
    if (Number(b) === 0) return null
    return op === '%' ? a % b : a / b
  }
  function total(fn, group) {
    if (fn.star) return group.length
    let vals = group.map((s) => value(fn.args[0], s)).filter((v) => v !== null && v !== undefined)
    if (fn.distinct) vals = [...new Map(vals.map((v) => [same(v), v])).values()]
    if (fn.name === 'count') return vals.length
    if (!vals.length) return null
    if (fn.name === 'min') return vals.reduce((a, b) => (order(b, a) < 0 ? b : a))
    if (fn.name === 'max') return vals.reduce((a, b) => (order(b, a) > 0 ? b : a))
    const sum = vals.reduce((a, b) => a + Number(b), 0)
    return fn.name === 'sum' ? sum : sum / vals.length
  }
  const plain = {
    coalesce: (...a) => a.find((v) => v !== null && v !== undefined) ?? null,
    round: (v, d = 0) => (v === null ? null : Number(Math.round(Number(v + 'e' + d)) + 'e-' + d)),
    lower: (v) => v && v.toLowerCase(),
    upper: (v) => v && v.toUpperCase(),
    length: (v) => (v === null ? null : String(v).length),
    abs: (v) => (v === null ? null : Math.abs(v)),
    nullif: (a, b) => (a === b ? null : a),
    substr: (v, at, n) =>
      v === null ? null : String(v).slice(at - 1, n === undefined ? undefined : at - 1 + n),
    left: (v, n) => (v === null ? null : String(v).slice(0, n)),
  }
  plain.substring = plain.substr
  function value(e, s) {
    switch (e.k) {
      case 'val':
        return e.v
      case 'col':
        return lookup(s, e.table, e.name)
      case 'bin': {
        if (e.op === 'and' || e.op === 'or') {
          const a = truth(value(e.a, s)),
            b = truth(value(e.b, s))
          if (e.op === 'and')
            return a === false || b === false ? false : a === null || b === null ? null : true
          return a || b ? true : a === null || b === null ? null : false
        }
        const a = value(e.a, s),
          b = value(e.b, s)
        if (['+', '-', '*', '/', '%', '||'].includes(e.op)) return math(e.op, a, b)
        if (a === null || b === null || a === undefined || b === undefined) return null
        const c = order(a, b)
        return {
          '=': c === 0,
          '<>': c !== 0,
          '!=': c !== 0,
          '<': c < 0,
          '>': c > 0,
          '<=': c <= 0,
          '>=': c >= 0,
        }[e.op]
      }
      case 'not':
        return flip(truth(value(e.a, s)))
      case 'null': {
        const v = value(e.a, s)
        const yes = v === null || v === undefined
        return e.not ? !yes : yes
      }
      case 'in': {
        const a = value(e.a, s)
        const vals = e.q
          ? execute(e.q, local, s).map((r) => Object.values(r)[0])
          : e.list.map((x) => value(x, s))
        if (a === null) return null
        const yes =
          vals.some((v) => v !== null && order(a, v) === 0) || (vals.includes(null) ? null : false)
        return e.not ? flip(yes) : yes
      }
      case 'like': {
        const a = value(e.a, s)
        if (a === null) return null
        const re = value(e.b, s)
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          .replaceAll('%', '.*')
          .replaceAll('_', '.')
        const yes = new RegExp('^' + re + '$', 'is').test(a)
        return e.not ? !yes : yes
      }
      case 'between': {
        const a = value(e.a, s)
        if (a === null) return null
        const yes = order(a, value(e.lo, s)) >= 0 && order(a, value(e.hi, s)) <= 0
        return e.not ? !yes : yes
      }
      case 'case':
        for (const [w, t] of e.whens) if (value(w, s)) return value(t, s)
        return value(e.other, s)
      case 'exists':
        return execute(e.q, local, s).length > 0
      case 'sub': {
        const rows = execute(e.q, local, s)
        if (rows.length > 1) throw Error('A subquery used as one value returned more than one row.')
        return rows.length ? Object.values(rows[0])[0] : null
      }
      case 'fn': {
        if (e.over) return s.windows.get(e)
        if (aggregates.includes(e.name)) {
          if (!s.group)
            throw Error(`Use ${e.name.toUpperCase()} in SELECT, HAVING or ORDER BY, not in WHERE.`)
          return total(e, s.group)
        }
        if (!plain[e.name]) throw Error(`This practice engine doesn’t have the function “${e.name}”.`)
        return plain[e.name](...e.args.map((a) => value(a, s)))
      }
    }
  }
  function core(q) {
    let scopes = [{ rows: {}, outer }]
    if (q.from) {
      scopes = load(q.from).map((row) => ({ rows: { [q.from.as.toLowerCase()]: row }, outer }))
      for (const j of q.joins) {
        const rows = load(j)
        const as = j.as.toLowerCase()
        const empty = Object.fromEntries(Object.keys(rows[0] || {}).map((k) => [k, null]))
        scopes = scopes.flatMap((s) => {
          const hits = rows
            .map((row) => ({ rows: { ...s.rows, [as]: row }, outer }))
            .filter((x) => value(j.on, x))
          return hits.length || !j.left ? hits : [{ rows: { ...s.rows, [as]: empty }, outer }]
        })
      }
    }
    if (q.where) scopes = scopes.filter((s) => value(q.where, s))
    const aliased = (e) =>
      e.k === 'val' && Number.isInteger(e.v)
        ? q.cols[e.v - 1]?.e
        : (e.k === 'col' &&
            !e.table &&
            q.cols.find((c) => c.e && c.as.toLowerCase() === e.name.toLowerCase())?.e) ||
          e
    const grouped =
      q.groups ||
      q.having ||
      q.cols.some((c) => c.e && has(c.e, isAgg)) ||
      q.orders?.some((o) => has(o.e, isAgg))
    if (grouped) {
      const keys = (q.groups || []).map(aliased)
      const bare = (e) =>
        has(e, (x) => x.k === 'col') &&
        !keys.some((k) => same(k) === same(e) || (k.k === 'col' && e.k === 'col' && k.name === e.name))
      const loose = (e) => {
        if (!e || typeof e !== 'object' || isAgg(e) || keys.some((k) => same(k) === same(e))) return null
        if (e.k === 'col') return bare(e) ? e.name : null
        for (const [k, v] of Object.entries(e)) {
          if (k === 'q') continue
          for (const x of Array.isArray(v) ? v.flat() : [v]) {
            const found = loose(x)
            if (found) return found
          }
        }
        return null
      }
      for (const c of q.cols) {
        const found = c.star ? '*' : loose(c.e)
        if (found)
          throw Error(`Add “${found}” to GROUP BY or put it inside a function such as COUNT or SUM.`)
      }
      const groups = new Map()
      for (const s of scopes) {
        const k = same(keys.map((e) => value(e, s)))
        if (!groups.has(k)) groups.set(k, [])
        groups.get(k).push(s)
      }
      if (!q.groups && !groups.size) groups.set('', [])
      scopes = [...groups.values()].map((group) => ({ rows: group[0]?.rows || {}, outer, group }))
      if (q.having)
        scopes = scopes.filter((s) => {
          s.alias = {}
          for (const c of q.cols) if (!has(c.e, (e) => e.over)) s.alias[c.as.toLowerCase()] = value(c.e, s)
          return value(q.having, s)
        })
    }
    // Window functions see the filtered rows, after grouping.
    const fns = []
    has([q.cols, q.orders], (e) => (e.over && fns.push(e), false))
    for (const s of scopes) s.windows = new Map()
    for (const fn of fns) {
      const parts = new Map()
      for (const s of scopes) {
        const k = same(fn.over.by.map((e) => value(e, s)))
        if (!parts.has(k)) parts.set(k, [])
        parts.get(k).push(s)
      }
      for (const rows of parts.values()) {
        const cmp = sorter(fn.over.orders)
        const sorted = fn.over.orders.length ? [...rows].sort(cmp) : rows
        let rank = 0,
          dense = 0
        sorted.forEach((s, n) => {
          const tie = n > 0 && cmp(sorted[n - 1], s) === 0
          if (!tie) {
            rank = n + 1
            dense++
          }
          let v
          if (fn.name === 'row_number') v = n + 1
          else if (fn.name === 'rank') v = rank
          else if (fn.name === 'dense_rank') v = dense
          else if (fn.name === 'lag' || fn.name === 'lead') {
            const step = fn.args[1] ? value(fn.args[1], s) : 1
            const near = sorted[fn.name === 'lag' ? n - step : n + step]
            v = near ? value(fn.args[0], near) : fn.args[2] ? value(fn.args[2], s) : null
          } else if (aggregates.includes(fn.name)) {
            const frame = fn.over.orders.length ? sorted.filter((x) => cmp(x, s) <= 0) : sorted
            v = total(fn, frame)
          } else throw Error(`“${fn.name}” can’t be used with OVER. Try ${ranks.join(', ')} or SUM.`)
          s.windows.set(fn, v)
        })
      }
    }
    const out = scopes.map((s) => {
      const row = {}
      for (const c of q.cols) {
        if (c.star) {
          if (!q.from) throw Error('SELECT * needs a FROM.')
          for (const [as, r] of Object.entries(s.rows))
            if (c.star === true || as === c.star.toLowerCase())
              for (const [k, v] of Object.entries(r)) row[Object.hasOwn(row, k) ? as + '.' + k : k] = v
        } else {
          let n = c.as
          for (let x = 2; Object.hasOwn(row, n); x++) n = c.as + '_' + x
          row[n] = value(c.e, s) ?? null
        }
      }
      s.alias = Object.fromEntries(Object.entries(row).map(([k, v]) => [k.toLowerCase(), v]))
      return { row, s }
    })
    if (!q.distinct) return out
    return [...new Map(out.toReversed().map((o) => [same(o.row), o])).values()].toReversed()
  }
  function sorter(orders, find = value) {
    return (a, b) => {
      for (const { e, desc } of orders) {
        const c = order(find(e, a), find(e, b))
        if (c) return desc ? -c : c
      }
      return 0
    }
  }
  let rows = core(q)
  for (const u of q.unions || []) {
    rows = rows.concat(core(u.q))
    if (!u.all) rows = [...new Map(rows.map((o) => [same(o.row), o])).values()]
  }
  if (q.orders?.length) {
    const byAlias = (e, o) => {
      if (e.k === 'val' && Number.isInteger(e.v)) return Object.values(o.row)[e.v - 1]
      if (e.k === 'col' && !e.table) {
        const alias = o.s.alias[e.name.toLowerCase()]
        if (alias !== undefined) return alias
      }
      return value(e, o.s)
    }
    rows = [...rows].sort(sorter(q.orders, byAlias))
  }
  const limit = typeof q.limit === 'object' ? value(q.limit, { rows: {} }) : q.limit
  return rows.slice(0, limit).map((o) => o.row)
}
export function run(sql, tables) {
  const text = sql.replace(/--[^\n]*/g, '').trim()
  if (!text) throw Error('Write a query first.')
  if (!/^(select|with)\b/i.test(text))
    throw Error('Start with SELECT or WITH. This practice database is read-only.')
  const set = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k.toLowerCase(), v]))
  return execute(parse(sql), set, null)
}
