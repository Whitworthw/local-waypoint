import { transform } from 'sucrase'
import { parse } from 'acorn'

// Rounds with an assistant: the small test runner, the diff and the rules of a session.
// No React and no page access here, so the tests can run all of it in Node.

/* Files and modules */
export const isTest = (path) => /\.test\.js$/.test(path)
export const isCode = (path) => /\.js$/.test(path)
export const isSource = (path) => isCode(path) && !isTest(path)

function resolve(from, to) {
  const parts = from.split('/').slice(0, -1)
  for (const step of to.split('/'))
    if (step === '..') parts.pop()
    else if (step !== '.') parts.push(step)
  return parts.join('/')
}
const boundNames = (p) =>
  !p
    ? []
    : p.type === 'Identifier'
      ? [p.name]
      : p.type === 'ObjectPattern'
        ? p.properties.flatMap((q) => boundNames(q.value || q.argument))
        : p.type === 'ArrayPattern'
          ? p.elements.flatMap(boundNames)
          : boundNames(p.left || p.argument)
// Reads the imports and exports of a file. Throws a message with a line number for broken code.
function inspect(path, source) {
  let tree
  try {
    tree = parse(source, { ecmaVersion: 'latest', sourceType: 'module' })
  } catch (e) {
    throw Error(`${path}, line ${e.loc?.line ?? '?'}: ${String(e.message).replace(/ \(\d+:\d+\)$/, '')}`)
  }
  const imports = [],
    names = []
  let open = false
  for (const n of tree.body) {
    if (n.source) {
      const wanted = (n.specifiers || [])
        .filter((s) => s.type !== 'ImportNamespaceSpecifier')
        .map((s) =>
          s.type === 'ImportDefaultSpecifier'
            ? 'default'
            : ((n.type === 'ImportDeclaration' ? s.imported : s.local).name ?? s.imported?.value),
        )
      imports.push({
        from: n.source.value,
        names: wanted,
        line: source.slice(0, n.start).split('\n').length,
      })
    }
    if (n.type === 'ExportDefaultDeclaration') names.push('default')
    else if (n.type === 'ExportAllDeclaration') open = true
    else if (n.type === 'ExportNamedDeclaration') {
      names.push(...n.specifiers.map((s) => s.exported.name))
      if (n.declaration?.id) names.push(n.declaration.id.name)
      else if (n.declaration) names.push(...n.declaration.declarations.flatMap((d) => boundNames(d.id)))
    }
  }
  return { imports, names, open }
}
// Everything one test file needs, or the first problem found on the way.
function collect(files, entry, known) {
  const seen = new Set()
  const visit = (path) => {
    if (seen.has(path)) return
    seen.add(path)
    known[path] ??= inspect(path, files[path])
    for (const { from, names, line } of known[path].imports) {
      if (from === 'vitest') continue
      if (!from.startsWith('.'))
        throw Error(`${path}, line ${line}: “${from}” isn’t installed in this project.`)
      const target = resolve(path, from)
      if (files[target] === undefined) throw Error(`${path}, line ${line}: there is no file ${target}.`)
      visit(target)
      const missing = names.find((n) => !known[target].names.includes(n))
      if (missing && !known[target].open)
        throw Error(`${path}, line ${line}: ${target} doesn’t export “${missing}”.`)
    }
  }
  visit(entry)
  return seen
}

/* Runs inside the worker. It must not use anything from outside its own body. */
function harness(port, defs, entries, problems, limit) {
  const show = (v, depth = 0) => {
    if (typeof v === 'string') return JSON.stringify(v)
    if (typeof v === 'function') return 'function'
    if (typeof v === 'bigint') return v + 'n'
    if (v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : String(v)
    if (v instanceof Error) return v.name + ': ' + v.message
    if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString()
    if (depth > 3) return '…'
    if (v instanceof Map) return 'Map ' + show([...v], depth + 1)
    if (v instanceof Set) return 'Set ' + show([...v], depth + 1)
    if (typeof v.then === 'function') return 'Promise'
    if (Array.isArray(v)) {
      const some = v.slice(0, 20).map((x) => show(x, depth + 1))
      return '[' + some.join(', ') + (v.length > 20 ? ', … ' + v.length + ' in all' : '') + ']'
    }
    const keys = Object.keys(v)
    return keys.length ? '{ ' + keys.map((k) => k + ': ' + show(v[k], depth + 1)).join(', ') + ' }' : '{}'
  }
  const same = (a, b, strict) => {
    if (Object.is(a, b)) return true
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
    if (
      Object.getPrototypeOf(a) !== Object.getPrototypeOf(b) &&
      (strict || Array.isArray(a) !== Array.isArray(b))
    )
      return false
    if (a instanceof Date) return b instanceof Date && Object.is(a.getTime(), b.getTime())
    if (a instanceof Error) return b instanceof Error && a.message === b.message
    if (a instanceof Map || a instanceof Set)
      return a.constructor === b.constructor && a.size === b.size && same([...a], [...b], strict)
    const keys = (o) => Object.keys(o).filter((k) => strict || o[k] !== undefined)
    const ka = keys(a)
    return ka.length === keys(b).length && ka.every((k) => k in b && same(a[k], b[k], strict))
  }
  const contains = (list, part) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? !!list && Object.keys(part).every((k) => contains(list[k], part[k]))
      : same(list, part)
  const threw = (f, want) => {
    try {
      f()
    } catch (e) {
      return matches(e, want)
    }
    return false
  }
  const matches = (e, want) => {
    const message = String(e?.message ?? e)
    if (want === undefined) return true
    if (typeof want === 'string') return message.includes(want)
    if (want instanceof RegExp) return want.test(message)
    return typeof want === 'function' ? e instanceof want : message === want.message
  }
  const matchers = {
    toBe: [(a, b) => Object.is(a, b), 'be'],
    toEqual: [(a, b) => same(a, b), 'equal'],
    toStrictEqual: [(a, b) => same(a, b, true), 'strictly equal'],
    toMatchObject: [(a, b) => contains(a, b), 'match'],
    toBeCloseTo: [(a, b, digits = 2) => Math.abs(a - b) < 10 ** -digits / 2, 'be close to'],
    toBeLessThan: [(a, b) => a < b, 'be less than'],
    toBeLessThanOrEqual: [(a, b) => a <= b, 'be at most'],
    toBeGreaterThan: [(a, b) => a > b, 'be more than'],
    toBeGreaterThanOrEqual: [(a, b) => a >= b, 'be at least'],
    toBeTruthy: [(a) => !!a, 'be truthy'],
    toBeFalsy: [(a) => !a, 'be falsy'],
    toBeNull: [(a) => a === null, 'be null'],
    toBeUndefined: [(a) => a === undefined, 'be undefined'],
    toBeDefined: [(a) => a !== undefined, 'be defined'],
    toBeNaN: [(a) => Number.isNaN(a), 'be NaN'],
    toBeInstanceOf: [(a, b) => a instanceof b, 'be an instance of'],
    toContain: [(a, b) => (typeof a === 'string' ? a.includes(b) : [...a].includes(b)), 'contain'],
    toContainEqual: [(a, b) => [...a].some((x) => same(x, b)), 'contain'],
    toHaveLength: [(a, b) => a?.length === b, 'have length'],
    toHaveProperty: [(a, b) => a != null && b in Object(a), 'have the property'],
    toMatch: [(a, b) => (typeof b === 'string' ? a.includes(b) : b.test(a)), 'match'],
    toThrow: [(a, b) => threw(a, b), 'throw'],
  }
  matchers.toThrowError = matchers.toThrow
  const unknown = (target, name, more) => {
    if (typeof name === 'symbol' || name in target || name === 'then') return target[name]
    throw Error(
      `expect(…).${name} isn’t in this small test runner. Try one of: ${[...more, 'not', 'resolves', 'rejects'].join(', ')}.`,
    )
  }
  const expect = (actual) => {
    const build = (value, not) => {
      const o = {}
      for (const [name, [check, words]] of Object.entries(matchers))
        o[name] = (...args) => {
          if (!!check(value, ...args) !== not) return
          const wanted = args.length ? ' ' + show(args[0]) : ''
          throw Error(
            name.startsWith('toThrow')
              ? `Expected the call ${not ? 'not ' : ''}to throw${args.length ? ' ' + show(String(args[0])) : ''}.`
              : `Expected ${show(value)} ${not ? 'not ' : ''}to ${words}${wanted}.`,
          )
        }
      return o
    }
    const later = (settle, not) => {
      const o = {}
      for (const name of Object.keys(matchers))
        o[name] = async (...args) => {
          const value = await settle()
          if (name.startsWith('toThrow')) {
            if (matches(value, args[0]) === not) throw Error(`Got a different error: ${show(value)}.`)
          } else build(value, not)[name](...args)
        }
      return o
    }
    const resolved = async () => {
      try {
        return await actual
      } catch (e) {
        throw Error(`Expected the promise to resolve, but it failed: ${show(e)}.`)
      }
    }
    const rejected = async () => {
      let value
      try {
        value = await (typeof actual === 'function' ? actual() : actual)
      } catch (e) {
        return e
      }
      throw Error(`Expected the promise to fail, but it resolved to ${show(value)}.`)
    }
    const whole = {
      ...build(actual, false),
      not: build(actual, true),
      resolves: { ...later(resolved, false), not: later(resolved, true) },
      rejects: { ...later(rejected, false), not: later(rejected, true) },
    }
    return new Proxy(whole, { get: (t, name) => unknown(t, name, Object.keys(matchers)) })
  }
  let sent = 0
  const say =
    (type) =>
    (...args) => {
      if (sent++ < 60)
        port.postMessage({
          log: args
            .map((v) => (typeof v === 'string' ? v : show(v)))
            .join(' ')
            .slice(0, 1500),
          type,
        })
    }
  const console = {
    log: say('log'),
    info: say('log'),
    debug: say('log'),
    warn: say('warn'),
    error: say('error'),
  }
  const run = async () => {
    for (const file of entries) {
      if (problems[file]) {
        port.postMessage({
          result: { file, name: 'This file could not start', ok: false, error: problems[file] },
        })
        continue
      }
      // Each test file starts with fresh modules, as in most test runners.
      const loaded = {},
        tests = [],
        before = []
      const group = []
      const add = (name, f) => tests.push({ name: [...group, name].join(' › '), f })
      const describe = (name, f) => {
        group.push(name)
        f()
        group.pop()
      }
      const kit = { test: add, it: add, describe, expect, beforeEach: (f) => before.push(f) }
      const load = (path) => {
        if (loaded[path]) return loaded[path].exports
        const module = (loaded[path] = { exports: {} })
        defs[path](
          module,
          module.exports,
          (name) => {
            if (name === 'vitest') return kit
            const parts = path.split('/').slice(0, -1)
            for (const step of name.split('/'))
              if (step === '..') parts.pop()
              else if (step !== '.') parts.push(step)
            return load(parts.join('/'))
          },
          console,
        )
        return module.exports
      }
      try {
        load(file)
      } catch (e) {
        port.postMessage({ result: { file, name: 'This file could not start', ok: false, error: show(e) } })
        continue
      }
      if (!tests.length)
        port.postMessage({
          result: { file, name: 'No tests in this file yet', ok: false, error: 'Add one with test(…).' },
        })
      for (const { name, f } of tests) {
        port.postMessage({ start: { file, name } })
        let timer
        try {
          for (const prepare of before) await prepare()
          await Promise.race([
            f(),
            new Promise((_, no) => {
              timer = setTimeout(
                () => no(Error('This test didn’t finish. Look for a promise that never settles.')),
                limit,
              )
            }),
          ])
          port.postMessage({ result: { file, name, ok: true } })
        } catch (e) {
          port.postMessage({
            result: { file, name, ok: false, error: String((e && e.message) || e).slice(0, 900) },
          })
        }
        clearTimeout(timer)
      }
    }
    port.postMessage({ done: true })
  }
  run()
}
// One script with all modules and the runner. Returned as text: the page blocks eval, but a
// worker made from a blob may run it.
export function bundle(files, entries, limit = 1500) {
  const known = {},
    problems = {},
    needed = new Set()
  for (const file of entries)
    try {
      for (const path of collect(files, file, known)) needed.add(path)
    } catch (e) {
      problems[file] = e.message
    }
  const defs = [...needed].map((path) => {
    const { code } = transform(files[path], {
      transforms: ['imports'],
      disableESTransforms: true,
      production: true,
    })
    return `${JSON.stringify(path)}(module,exports,require,console){${code}\n}`
  })
  return `(${harness.toString()})(self,{${defs.join(',\n')}},${JSON.stringify(entries)},${JSON.stringify(problems)},${limit})`
}
export const testFiles = (files) => Object.keys(files).filter(isTest).sort()

// Collects what the runner says. `finish` is called once with { tests, logs }.
export function listener(finish) {
  const tests = [],
    logs = []
  let running = null,
    closed = false
  const end = (extra) => {
    if (closed) return
    closed = true
    if (extra) tests.push(extra)
    finish({ tests, logs })
  }
  return {
    hear(m) {
      if (closed || !m) return
      if (m.start) running = m.start
      else if (m.result) {
        running = null
        tests.push(m.result)
      } else if (m.log !== undefined) logs.push({ type: m.type, text: m.log })
      else if (m.done) end()
    },
    fail: (error) =>
      end({ ...(running || { file: '', name: 'The tests could not run' }), ok: false, error }),
    close: () => (closed = true),
  }
}
export function runTests(files, entries, finish, timeout = 9000) {
  let worker, url
  const ear = listener((data) => {
    stop()
    finish(data)
  })
  const timer = setTimeout(() => ear.fail('Stopped. Look for a loop that never ends.'), timeout)
  function stop() {
    ear.close()
    clearTimeout(timer)
    worker?.terminate()
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  try {
    url = URL.createObjectURL(new Blob([bundle(files, entries)], { type: 'text/javascript' }))
    worker = new Worker(url)
    worker.onmessage = (e) => ear.hear(e.data)
    worker.onerror = (e) => {
      e.preventDefault()
      ear.fail(String(e.message || 'The test runner could not start.').replace(/^Uncaught /, ''))
    }
  } catch (e) {
    ear.fail(e.message)
  }
  return stop
}

/* Diff */
export function diffLines(before, after) {
  const a = before === '' ? [] : before.replace(/\n$/, '').split('\n'),
    b = after === '' ? [] : after.replace(/\n$/, '').split('\n')
  let top = 0,
    end = 0
  while (top < a.length && top < b.length && a[top] === b[top]) top++
  while (end < a.length - top && end < b.length - top && a[a.length - 1 - end] === b[b.length - 1 - end])
    end++
  const x = a.slice(top, a.length - end),
    y = b.slice(top, b.length - end)
  const best = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1))
  for (let i = x.length - 1; i >= 0; i--)
    for (let j = y.length - 1; j >= 0; j--)
      best[i][j] = x[i] === y[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1])
  const rows = a.slice(0, top).map((text, i) => ({ type: ' ', text, a: i + 1, b: i + 1 }))
  let i = 0,
    j = 0
  while (i < x.length || j < y.length)
    if (i < x.length && j < y.length && x[i] === y[j])
      rows.push({ type: ' ', text: x[i], a: top + ++i, b: top + ++j })
    else if (i < x.length && (j >= y.length || best[i + 1][j] >= best[i][j + 1]))
      rows.push({ type: '-', text: x[i], a: top + ++i })
    else rows.push({ type: '+', text: y[j], b: top + ++j })
  for (let k = end; k > 0; k--)
    rows.push({ type: ' ', text: a[a.length - k], a: a.length - k + 1, b: b.length - k + 1 })
  return rows
}
export function hunks(rows, around = 3) {
  const keep = rows.map(() => false)
  rows.forEach((r, i) => {
    if (r.type !== ' ')
      for (let k = Math.max(0, i - around); k <= Math.min(rows.length - 1, i + around); k++) keep[k] = true
  })
  const list = []
  rows.forEach((r, i) => {
    if (!keep[i]) return
    if (i && keep[i - 1]) list.at(-1).push(r)
    else list.push([r])
  })
  return list
}
export const counted = (rows) => ({
  plus: rows.filter((r) => r.type === '+').length,
  minus: rows.filter((r) => r.type === '-').length,
})

/* Patches: [path, old text, new text]. An old text of null adds a file. */
export function patched(files, patch) {
  const next = {}
  const misses = []
  for (const [path, from, to] of patch) {
    const now = next[path] ?? files[path]
    if (from === null) {
      if (now !== undefined && now !== to) misses.push(path)
      else next[path] = to
    } else if (now === undefined || !now.includes(from)) misses.push(path)
    else {
      const at = now.indexOf(from)
      next[path] = now.slice(0, at) + to + now.slice(at + from.length)
    }
  }
  for (const path of Object.keys(next)) if (next[path] === files[path]) delete next[path]
  return { files: next, misses: [...new Set(misses)] }
}

/* A session. Every change goes through act(), which also keeps the evidence for the feedback. */
const kinds = ['open', 'edit', 'run', 'ask', 'review', 'apply', 'decline', 'undo', 'plan', 'stage']
export const isBuild = (stage) => stage.kind === 'build'
export const requestOf = (scenario, m) =>
  scenario.stages.find((s) => s.id === m.stage)?.requests?.find((r) => r.id === m.request)

export function begin(scenario, now = Date.now()) {
  const first = scenario.stages[0]
  return {
    v: 1,
    id: scenario.id,
    stage: 0,
    files: { ...scenario.files, ...first.tests },
    log: [{ t: now, type: 'stage', stage: first.id }],
    chat: [],
    answers: {},
    plans: {},
    last: null,
    result: null,
    started: now,
  }
}
export function act(scenario, s, action, now = Date.now()) {
  const stage = scenario.stages[s.stage]
  const note = (type, more = {}) => [...s.log, { t: now, type, stage: stage.id, ...more }].slice(-600)
  const at = (i, patch) => s.chat.map((m, k) => (k === i ? { ...m, ...patch } : m))
  switch (action.type) {
    case 'open':
      return { ...s, log: note('open', { file: action.file }) }
    case 'edit': {
      if (s.files[action.file] === action.text) return s
      const last = s.log.at(-1)
      const log =
        last.type === 'edit' && last.file === action.file && last.stage === stage.id
          ? [...s.log.slice(0, -1), { ...last, t: now }]
          : note('edit', { file: action.file })
      return {
        ...s,
        files: { ...s.files, [action.file]: action.text },
        log,
        last: s.last && { ...s.last, old: true },
      }
    }
    case 'ran': {
      const { tests, logs } = action.data
      const good = tests.length > 0 && tests.every((t) => t.ok)
      return {
        ...s,
        last: { tests, logs: logs.slice(0, 60), old: false, at: now },
        log: note('run', { ok: good, total: tests.length, passed: tests.filter((t) => t.ok).length }),
      }
    }
    case 'ask': {
      const r = stage.requests.find((q) => q.id === action.request)
      const { files, misses } = r.patch ? patched(s.files, r.patch) : { files: {}, misses: [] }
      const usable = Object.keys(files).length > 0 && !misses.length
      const before = Object.fromEntries(Object.keys(files).map((p) => [p, s.files[p] ?? null]))
      return {
        ...s,
        chat: [
          ...s.chat,
          {
            stage: stage.id,
            request: r.id,
            state: !r.patch ? 'said' : usable ? 'open' : 'stuck',
            before: usable ? before : null,
            after: usable ? files : null,
          },
        ].slice(-60),
        log: note('ask', { request: r.id }),
      }
    }
    case 'review':
      return { ...s, log: note('review', { chat: action.chat }) }
    case 'apply': {
      const m = s.chat[action.chat]
      if (m?.state !== 'open') return s
      const after = action.files || m.after
      const edited = Object.keys(m.after).some((p) => after[p] !== m.after[p])
      const files = { ...s.files, ...after }
      return {
        ...s,
        files,
        chat: at(action.chat, { state: 'applied', after, edited }),
        log: note('apply', { chat: action.chat, edited }),
        last: s.last && { ...s.last, old: true },
      }
    }
    case 'decline':
      return s.chat[action.chat]?.state === 'open'
        ? {
            ...s,
            chat: at(action.chat, { state: 'declined' }),
            log: note('decline', { chat: action.chat }),
          }
        : s
    case 'undo': {
      const m = s.chat[action.chat]
      if (!canUndo(s, m)) return s
      const files = { ...s.files }
      for (const [p, text] of Object.entries(m.before))
        if (text === null) delete files[p]
        else files[p] = text
      return {
        ...s,
        files,
        chat: at(action.chat, { state: 'undone' }),
        log: note('undo', { chat: action.chat }),
        last: s.last && { ...s.last, old: true },
      }
    }
    case 'sure':
      return { ...s, chat: at(action.chat, { sure: true }) }
    case 'resume':
      return { ...s, result: null }
    case 'plan':
      return { ...s, plans: { ...s.plans, [stage.id]: action.text.slice(0, 600) } }
    case 'answer':
      return s.answers[stage.id]
        ? s
        : { ...s, answers: { ...s.answers, [stage.id]: { pick: action.pick } } }
    case 'write':
      return {
        ...s,
        answers: { ...s.answers, [stage.id]: { ...s.answers[stage.id], text: action.text.slice(0, 3000) } },
      }
    case 'compare':
      return {
        ...s,
        answers: {
          ...s.answers,
          [stage.id]: { ...s.answers[stage.id], shown: true, points: action.points || [] },
        },
      }
    case 'next': {
      const next = scenario.stages[s.stage + 1]
      if (!next) return s
      return {
        ...s,
        stage: s.stage + 1,
        files: { ...s.files, ...next.tests },
        last: next.tests && s.last ? { ...s.last, old: true } : s.last,
        log: [...s.log, { t: now, type: 'stage', stage: next.id }],
      }
    }
    case 'finish':
      return { ...s, result: { ...action.result, at: now } }
    default:
      return s
  }
}
export const canUndo = (s, m) =>
  m?.state === 'applied' && !!m.before && Object.entries(m.after).every(([p, text]) => s.files[p] === text)

const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
// Saved sessions can be old or damaged. Give back a usable one or nothing.
export function restore(scenario, raw) {
  if (!plain(raw) || raw.v !== 1 || raw.id !== scenario.id) return null
  const ok =
    Number.isInteger(raw.stage) &&
    raw.stage >= 0 &&
    raw.stage < scenario.stages.length &&
    plain(raw.files) &&
    Object.keys(raw.files).length < 40 &&
    Object.values(raw.files).every((t) => typeof t === 'string') &&
    Object.keys(scenario.files).every((p) => typeof raw.files[p] === 'string') &&
    Array.isArray(raw.log) &&
    raw.log.length > 0 &&
    raw.log.every((e) => plain(e) && kinds.includes(e.type) && Number.isFinite(e.t)) &&
    Array.isArray(raw.chat) &&
    raw.chat.every(
      (m) =>
        plain(m) &&
        requestOf(scenario, m) &&
        ['said', 'open', 'stuck', 'applied', 'declined', 'undone'].includes(m.state) &&
        (['said', 'stuck'].includes(m.state) || (plain(m.before) && plain(m.after))),
    ) &&
    plain(raw.answers) &&
    Object.values(raw.answers).every(plain) &&
    plain(raw.plans) &&
    Object.values(raw.plans).every((t) => typeof t === 'string')
  if (!ok) return null
  const tests = (v) => plain(v) && Array.isArray(v.tests) && v.tests.every(plain)
  const result = plain(raw.result) && tests(raw.result) && plain(raw.result.proofs) ? raw.result : null
  return { ...raw, last: tests(raw.last) && Array.isArray(raw.last.logs) ? raw.last : null, result }
}

/* The hidden checks and the feedback */
export const testNames = (source) =>
  [...source.matchAll(/\b(?:test|it)\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) =>
    m[2].replace(/\\(.)/g, '$1'),
  )
// Tests that came with the project or from the assistant are not the learner's own.
export function ownTests(scenario, s) {
  const given = new Set()
  const take = (files) => {
    for (const [p, text] of Object.entries(files || {}))
      if (isTest(p)) testNames(text).forEach((n) => given.add(n))
  }
  take(scenario.files)
  for (const stage of scenario.stages) {
    take(stage.tests)
    for (const r of stage.requests || [])
      for (const [p, , to] of r.patch || []) if (isTest(p)) testNames(to).forEach((n) => given.add(n))
  }
  return testFiles(s.files).flatMap((file) =>
    /\bexpect\s*\(/.test(s.files[file])
      ? testNames(s.files[file])
          .filter((name) => !given.has(name))
          .map((name) => ({ file, name }))
      : [],
  )
}
export const soundRequest = (stage) => stage.requests.find((r) => r.sound)
// The project as it looks after `count` stages when every sound patch was applied.
export function reference(scenario, count) {
  let files = { ...scenario.files }
  for (const stage of scenario.stages.slice(0, count)) {
    files = { ...files, ...stage.tests }
    if (isBuild(stage)) files = { ...files, ...patched(files, soundRequest(stage).patch).files }
  }
  return files
}
export function withPatch(scenario, index, request) {
  const files = { ...reference(scenario, index), ...scenario.stages[index].tests }
  return { ...files, ...patched(files, request.patch).files }
}
export const hiddenPath = (stage) => 'tests/hidden-' + stage.id + '.test.js'
export function finalFiles(scenario, s) {
  const files = Object.fromEntries(Object.entries(s.files).filter(([p]) => isSource(p)))
  for (const [p, text] of Object.entries(scenario.files)) if (isTest(p)) files[p] = text
  for (const stage of scenario.stages.filter(isBuild)) {
    Object.assign(files, stage.tests)
    files[hiddenPath(stage)] = stage.hidden
  }
  return files
}
export const flawsOf = (scenario) =>
  scenario.stages.flatMap((stage, index) =>
    (stage.requests || []).filter((r) => r.flaw).map((request) => ({ stage, index, request })),
  )
// Runs the hidden checks on the final code, then tries the learner's own tests against the
// sound and the flawed version. `run(files, entries)` returns a promise of { tests }.
export async function judge(scenario, s, run) {
  const files = finalFiles(scenario, s)
  const { tests } = await run(files, testFiles(files))
  const own = ownTests(scenario, s)
  const entries = [...new Set(own.map((t) => t.file))]
  const isOwn = (t) => own.some((o) => o.file === t.file && t.name.endsWith(o.name))
  const proofs = {}
  let ownOk = []
  if (own.length) {
    const learner = Object.fromEntries(entries.map((p) => [p, s.files[p]]))
    const mine = await run(s.files, entries)
    ownOk = mine.tests.filter((t) => t.ok && isOwn(t)).map((t) => t.name)
    const stuck = mine.tests.some((t) => t.error?.startsWith('Stopped.'))
    for (const { index, stage, request } of stuck ? [] : flawsOf(scenario)) {
      const good = await run({ ...reference(scenario, index + 1), ...learner }, entries)
      const bad = await run({ ...withPatch(scenario, index, request), ...learner }, entries)
      const hit = good.tests.find(
        (t) => t.ok && isOwn(t) && bad.tests.some((b) => b.name === t.name && b.file === t.file && !b.ok),
      )
      if (hit) proofs[stage.id + ':' + request.id] = hit.name
    }
  }
  return { tests, own: own.length, ownOk, proofs }
}

const list = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
export function assess(scenario, s) {
  const { tests, own, ownOk, proofs } = s.result
  const { log, chat } = s
  const sources = Object.keys(scenario.files).filter(isSource)
  const name = (p) => p.split('/').pop()
  const when = (f) => log.findIndex(f)
  const builds = scenario.stages.filter(isBuild)
  const failed = tests.filter((t) => !t.ok)
  const checkFails = (check) => {
    const found = tests.find((t) => t.name === check)
    return !found || !found.ok
  }

  // What happened to each flawed answer.
  const flaws = flawsOf(scenario).map(({ stage, request }) => {
    const i = chat.findIndex((m) => m.stage === stage.id && m.request === request.id)
    const got = chat.filter((m) => m.stage === stage.id && m.request === request.id)
    const looked = log.some((e) => e.type === 'review' && got.includes(chat[e.chat]))
    const broken = request.flaw.checks.some(checkFails)
    const state = !got.length
      ? 'unseen'
      : got.some((m) => m.state === 'applied')
        ? broken
          ? 'missed'
          : 'fixed'
        : got.some((m) => ['declined', 'undone'].includes(m.state))
          ? looked
            ? 'declined'
            : 'skipped'
          : 'left'
    return {
      stage,
      request,
      flaw: request.flaw,
      state,
      chat: i,
      proof: proofs[stage.id + ':' + request.id],
    }
  })
  const met = flaws.filter((f) => f.state !== 'unseen')
  const missed = met.filter((f) => f.state === 'missed')
  const caught = met.filter((f) => ['fixed', 'declined'].includes(f.state))
  const claims = chat
    .map((m) => ({ m, r: requestOf(scenario, m) }))
    .filter(({ r }) => r.claim)
    .map(({ m, r }) => ({ stage: scenario.stages.find((v) => v.id === m.stage), request: r }))

  const rows = []
  const row = (id, title, state, text) => rows.push({ id, title, state, text })

  // Read the code first
  const change = (e) => (e.type === 'edit' && isSource(e.file)) || e.type === 'apply'
  const firstPatch = when((e) => e.type === 'ask' && builds.some((b) => b.id === e.stage))
  const firstChange = when(change)
  const until = [firstPatch, firstChange].filter((n) => n >= 0)
  const early = log.slice(0, until.length ? Math.min(...until) : log.length)
  const read = sources.filter((p) => early.some((e) => e.type === 'open' && e.file === p))
  row(
    'read',
    'Read the code first',
    read.length >= Math.max(1, sources.length - 1) ? 'yes' : read.length ? 'part' : 'no',
    read.length
      ? `You opened ${read.map(name).join(', ')} before the first request for a change. The project has ${list(sources.length, 'source file')}.`
      : 'You asked for a change or made one before you opened a source file.',
  )

  // Tests before and after
  const runsBefore = log.slice(0, firstChange < 0 ? log.length : firstChange).some((e) => e.type === 'run')
  row(
    'before',
    'Ran the tests before changing anything',
    runsBefore ? 'yes' : 'no',
    runsBefore
      ? 'You had a baseline, so you knew which failure was new.'
      : 'Without a run at the start, you can’t tell an old failure from a new one.',
  )
  const lastChange = log.findLastIndex(change)
  const lastRun = log.findLastIndex((e) => e.type === 'run')
  const changes = log.filter(change).length
  row(
    'after',
    'Ran the tests after each change',
    !changes ? 'no' : lastRun > lastChange ? 'yes' : lastRun > firstChange ? 'part' : 'no',
    !changes
      ? 'You didn’t change the code in this round.'
      : lastRun > lastChange
        ? `Your last run came after your last change. It passed ${log[lastRun].passed} of ${log[lastRun].total}.`
        : lastRun > firstChange
          ? 'You ran them along the way, but not after your last change.'
          : 'You changed the code and never ran the tests again.',
  )

  // Diffs
  const applied = log.map((e, i) => ({ ...e, i })).filter((e) => e.type === 'apply')
  const seen = applied.map((e) => {
    const r = log.slice(0, e.i).findLast((x) => x.type === 'review' && x.chat === e.chat)
    return r ? (e.t - r.t) / 1000 : -1
  })
  const opened = seen.filter((n) => n >= 0),
    quick = opened.filter((n) => n < 4)
  row(
    'diff',
    'Looked at each patch before applying it',
    !applied.length
      ? changes
        ? 'yes'
        : 'no'
      : opened.length === applied.length && !quick.length
        ? 'yes'
        : opened.length
          ? 'part'
          : 'no',
    !applied.length
      ? changes
        ? 'You wrote the changes yourself and applied no patch.'
        : 'You applied no patch.'
      : opened.length === applied.length
        ? quick.length
          ? `You opened every patch, but ${quick.length === 1 ? 'one was' : quick.length + ' were'} applied within four seconds.`
          : `You opened ${applied.length === 1 ? 'the patch' : 'all ' + applied.length + ' patches'} first.`
        : `You applied ${list(applied.length, 'patch', 'patches')} and opened ${opened.length || 'none'} of them first.`,
  )

  // The flaw
  if (met.length)
    row(
      'flaw',
      'Caught the flawed answer',
      missed.length ? (caught.length ? 'part' : 'no') : caught.length ? 'yes' : 'part',
      missed.length
        ? `${missed.length === 1 ? 'One flawed patch is' : missed.length + ' flawed patches are'} still in your code. The visible tests were green anyway.`
        : caught.length
          ? caught
              .map((f) =>
                f.state === 'fixed'
                  ? `You repaired the patch in “${f.stage.title}”.`
                  : `You turned down the patch in “${f.stage.title}”.`,
              )
              .join(' ')
          : 'You left it out, but you didn’t open it to see why.',
    )
  else
    row(
      'flaw',
      'Caught the flawed answer',
      'part',
      'None of your requests got a flawed patch. You can still see one below.',
    )

  // Own test
  const proof = Object.values(proofs)[0]
  const asked = chat.some((m) => m.state === 'applied' && requestOf(scenario, m).style === 'tests')
  row(
    'test',
    'Wrote a test',
    ownOk.length ? 'yes' : own || asked ? 'part' : 'no',
    proof
      ? `Your test “${proof}” fails on a flawed patch and passes on a sound one. That’s real proof.`
      : ownOk.length
        ? `${list(ownOk.length, 'test')} of your own passed. None of them would fail on the flaws in this project.`
        : own
          ? 'You started a test, but it doesn’t pass yet.'
          : asked
            ? 'You had the assistant write one. Adding a case of your own shows more.'
            : 'You relied on the tests that were there.',
  )

  // Explanations
  const asks = scenario.stages.filter((v) => v.kind === 'question')
  const right = asks.filter((v) => s.answers[v.id]?.pick === v.right)
  const talks = scenario.stages.filter((v) => v.kind === 'talk')
  const points = talks.flatMap((v) => s.answers[v.id]?.points || []).length
  const all = talks.flatMap((v) => v.points).length
  const wrote = talks.some((v) => (s.answers[v.id]?.text || '').trim().length >= 40)
  row(
    'explain',
    'Explained the code and the trade-off',
    right.length === asks.length && wrote && points * 2 >= all
      ? 'yes'
      : right.length || wrote
        ? 'part'
        : 'no',
    `${right.length === asks.length ? 'Your first answer about the code was right.' : 'Your first answer about the code was off.'} ${
      wrote
        ? `Your explanation covered ${points} of ${all} points.`
        : 'You didn’t write an explanation of the trade-off.'
    }`,
  )

  // In charge
  const planned = builds.filter((b) => (s.plans[b.id] || '').trim().length >= 12).length
  const precise = chat.filter((m) =>
    ['precise', 'limits', 'tests'].includes(requestOf(scenario, m).style),
  ).length
  const handled =
    chat.filter((m) => ['declined', 'undone'].includes(m.state) || m.edited).length +
    log.filter((e) => e.type === 'edit' && isSource(e.file)).length
  const signs = [
    planned && `wrote a plan for ${planned} of ${list(builds.length, 'coding step')}`,
    precise && `made ${list(precise, 'specific request')}`,
    handled && 'changed or turned down code instead of taking everything',
  ].filter(Boolean)
  row(
    'charge',
    'Stayed in charge of the design',
    signs.length >= 2 ? 'yes' : signs.length ? 'part' : 'no',
    signs.length
      ? 'You ' +
          (signs.length > 1 ? signs.slice(0, -1).join(', ') + ' and ' + signs.at(-1) : signs[0]) +
          '.'
      : 'You gave loose requests and took the answers as they came.',
  )

  const worth = { read: 10, before: 7, after: 11, diff: 13, flaw: 17, test: 10, explain: 10, charge: 7 }
  const part = { yes: 1, part: 0.5, no: 0 }
  const works = tests.length ? tests.filter((t) => t.ok).length / tests.length : 0
  // Passing most checks is normal for untouched code, so only the upper half counts.
  const score = Math.round(
    15 * Math.max(0, works * 2 - 1) + rows.reduce((sum, r) => sum + worth[r.id] * part[r.state], 0),
  )
  const next = [
    [missed.length, 'flaw', () => missed[0].flaw.habit],
    [
      failed.length,
      'hidden',
      () => 'Finish one step completely before you move on. Read its rules once more and check each one.',
    ],
    [
      1,
      'diff',
      () => 'Open every patch and say in one sentence what each changed line does. Then apply it.',
    ],
    [1, 'after', () => 'Run the tests after every change, before you ask for anything else.'],
    [
      1,
      'test',
      () => 'Pick one rule from the README and write a test for its edge before you apply a patch.',
    ],
    [
      1,
      'read',
      () => 'Spend the first five minutes in the source files. Ask for a change only after that.',
    ],
    [1, 'before', () => 'Press “Run tests” before you touch anything.'],
    [
      1,
      'explain',
      () => 'Say the trade-off out loud: what you choose, what it costs and when you’d switch.',
    ],
    [1, 'charge', () => 'Write a one-line plan before the first request of each step.'],
    [1, 'flaw', () => 'Ask the assistant for more than one version and compare them against the README.'],
  ].find(([on, id]) => on && (id === 'hidden' || rows.find((r) => r.id === id).state !== 'yes'))
  return {
    rows,
    flaws,
    claims,
    failed,
    passed: tests.length - failed.length,
    total: tests.length,
    score,
    verdict:
      missed.length || score < 50
        ? score < 50
          ? 'Good first look. Now slow it down.'
          : 'Solid work, with one trap left inside'
        : score < 80
          ? 'Solid round, with a few gaps'
          : 'Strong round',
    next: next ? next[2]() : null,
  }
}
