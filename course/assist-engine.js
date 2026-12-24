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
const parses = (source) => {
  try {
    inspect('', source)
    return true
  } catch {
    return false
  }
}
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
const kitNames = ['test', 'it', 'describe', 'expect', 'beforeEach']
// Everything one test file needs, or the first problem found on the way.
function collect(files, entry, known) {
  const seen = new Set()
  const visit = (path) => {
    if (seen.has(path)) return
    seen.add(path)
    known[path] ??= inspect(path, files[path])
    for (const { from, names, line } of known[path].imports) {
      if (from === 'vitest') {
        const other = names.find((n) => !kitNames.includes(n))
        if (other)
          throw Error(
            `${path}, line ${line}: “${other}” isn’t in this small test runner. It has ${kitNames.join(', ')}.`,
          )
        continue
      }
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
// A file that isn't there, or that holds nothing but comments.
const isEmpty = (text) => text === undefined || !text.replace(/^\s*\/\/.*$/gm, '').trim()
export function patched(files, patch) {
  const next = {}
  const misses = []
  for (const [path, from, to] of patch) {
    const now = next[path] ?? files[path]
    if (from === null) {
      if (!isEmpty(now) && now !== to) misses.push(path)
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
const kinds = ['open', 'edit', 'run', 'ask', 'review', 'apply', 'decline', 'undo', 'stage']
export const maxChat = 200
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
    start: { ...scenario.files, ...first.tests },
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
    case 'say': {
      const text = action.text.trim().slice(0, 400)
      if (!text || s.chat.length >= maxChat) return s
      return {
        ...s,
        chat: [...s.chat, { stage: stage.id, state: 'own', text, ...lookUp(scenario, s, text) }],
      }
    }
    case 'ask': {
      if (s.chat.length >= maxChat) return s
      const r = stage.requests.find((q) => q.id === action.request)
      if (!r) return s
      const { files, misses } = r.patch ? patched(s.files, r.patch) : { files: {}, misses: [] }
      const usable =
        Object.keys(files).length > 0 &&
        !misses.length &&
        inTheWay(scenario, s, { stage: stage.id, request: r.id }) < 0 &&
        Object.keys(files).every((p) => !isSource(p) || parses(files[p]) || !parses(s.files[p] ?? ''))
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
        ],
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
    case 'restore': {
      if (s.start?.[action.file] === undefined) return s
      return act(scenario, s, { type: 'edit', file: action.file, text: s.start[action.file] }, now)
    }
    case 'back': {
      const to = scenario.stages[s.stage - 1]
      if (!to) return s
      // The tests of this step wait until the learner comes back.
      const files = { ...s.files }
      for (const [p, text] of Object.entries(stage.tests || {})) if (files[p] === text) delete files[p]
      return {
        ...s,
        stage: s.stage - 1,
        files,
        last: s.last && { ...s.last, old: true },
        log: [...s.log, { t: now, type: 'stage', stage: to.id }],
      }
    }
    case 'next': {
      const next = scenario.stages[s.stage + 1]
      if (!next) return s
      const files = { ...s.files }
      for (const [p, text] of Object.entries(next.tests || {})) files[p] ??= text
      return {
        ...s,
        stage: s.stage + 1,
        files,
        start: files,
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

// An earlier patch of the same step that stands in the way of this one.
export const inTheWay = (scenario, s, m) => {
  const paths = (requestOf(scenario, m)?.patch || []).map(([p]) => p).filter(isSource)
  return s.chat.findLastIndex(
    (o) => o.stage === m.stage && canUndo(s, o) && Object.keys(o.after).some((p) => paths.includes(p)),
  )
}

/* Free questions. There is no live AI, so the answer is only what can be looked up for certain. */
const common = new Set(
  'a an and are as at be but by can could do does for from give how i if in into is it its me my of on or our please should so tell that the their then there this to us want was we what when where which who why will with work would you your change code file function explain show mean happen thing'.split(
    ' ',
  ),
)
const stem = (w) => (w.length > 4 ? w.replace(/(ings?|ed|es|s)$/, '') : w.replace(/([^s])s$/, '$1'))
const wordsOf = (text) => {
  const all = text.match(/[\p{L}\p{N}_]+/gu) || []
  const split = all.flatMap((w) => [w, ...(w.match(/[A-Z]?[a-z]+|\d+/g) || [])])
  return new Set(split.map((w) => stem(w.toLowerCase())).filter((w) => w.length > 1 && !common.has(w)))
}
// The place where a name is defined, with its lines.
function definition(files, name) {
  const starts = [
    new RegExp(`^(\\s*)(export )?(default )?(async )?(function\\*?|const|let|class) ${name}\\b`),
    new RegExp(`^(\\s+)(async )?${name}\\([^)]*\\) \\{$`),
    new RegExp(`^(\\s+)${name}: (async )?\\(`),
  ]
  for (const shape of starts)
    for (const path of Object.keys(files).filter(isSource)) {
      const lines = files[path].split('\n')
      const at = lines.findIndex((l) => shape.test(l))
      if (at < 0) continue
      const indent = shape.exec(lines[at])[1]
      let end = at
      if (/[{([]$|=>$/.test(lines[at]))
        while (end + 1 < lines.length && end - at < 24) {
          const line = lines[++end]
          if (line.startsWith(indent) && /^[}\])]/.test(line.slice(indent.length))) break
        }
      return {
        path,
        line: at + 1,
        code: lines
          .slice(at, end + 1)
          .map((l) => (l.startsWith(indent) ? l.slice(indent.length) : l))
          .join('\n'),
      }
    }
  return null
}
export function lookUp(scenario, s, text) {
  const stage = scenario.stages[s.stage]
  const asked = wordsOf(text)
  const shared = (other) => [...wordsOf(other)].filter((w) => asked.has(w)).length
  const names = [...new Set(text.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [])]
  // A plain word such as “total” is only a name in code marks or after words like “what does”.
  const marked = (n) =>
    /[a-z][A-Z]|_/.test(n) ||
    text.includes(n + '(') ||
    text.includes('`' + n) ||
    new RegExp(
      `\\b(does|explain|show|find|where is|what is|function|method|calls?)( the| me)? ${n}\\b`,
      'i',
    ).test(text)
  const found = names
    .filter(marked)
    .filter((n) => n.length > 2)
    .map((n) => definition(s.files, n))
    .filter(Boolean)
    .slice(0, 2)
  const best = (items, least, count, of = (x) => x) =>
    items
      .map((x) => ({ x, n: shared(of(x)) }))
      .filter(({ n }) => n >= least)
      .sort((a, b) => b.n - a.n)
      .slice(0, count)
      .map(({ x }) => x)
  const lines = s.files['README.md'].split('\n')
  const rules = lines
    .slice(Math.max(0, lines.indexOf('## Rules')))
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2))
  const said = best(rules, asked.size > 2 && !/\b(readme|rules?)\b/i.test(text) ? 2 : 1, 2)
  const wantsChange =
    /\b(fix|add|write|make|implement|refactor|rewrite|solve|optimi[sz]e|speed|remove|create|build|repair|merge|cache|replace)\b/i
  const change = wantsChange.test(text)
  const free = (stage.requests || []).filter(
    (r) => !s.chat.some((m) => m.stage === stage.id && m.request === r.id && spent.includes(m.state)),
  )
  const near = best(
    change ? free.filter((r) => r.patch) : free,
    change ? 0 : Math.min(2, asked.size || 1),
    change ? 3 : 2,
    (r) => r.text,
  )
  const about = /\b(run|execute)\b.*\btests?\b|\btests?\b.*\b(pass|fail|green|red)/i.test(text)
    ? 'tests'
    : (change
          ? /\b(right|correct|wrong|safe|sure|review)\b/i
          : /\b(right|correct|wrong|bugs?|safe|sure|hint|solution|flaws?|mistakes?|review)\b/i
        ).test(text)
      ? 'judge'
      : change
        ? 'change'
        : ''
  return { found, rules: said, offers: near.map((r) => r.id), about }
}
// Requests that got an answer and can't be sent again.
export const spent = ['said', 'open', 'applied']

const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const ownWords = (m) =>
  m.state === 'own' &&
  typeof m.text === 'string' &&
  [m.found, m.rules, m.offers].every(Array.isArray) &&
  m.found.every((f) => plain(f) && typeof f.path === 'string' && typeof f.code === 'string') &&
  [...m.rules, ...m.offers].every((x) => typeof x === 'string')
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
        (ownWords(m) || requestOf(scenario, m)) &&
        ['own', 'said', 'open', 'stuck', 'applied', 'declined', 'undone'].includes(m.state) &&
        (['own', 'said', 'stuck'].includes(m.state) || (plain(m.before) && plain(m.after))),
    ) &&
    plain(raw.answers) &&
    Object.values(raw.answers).every(plain) &&
    plain(raw.plans) &&
    Object.values(raw.plans).every((t) => typeof t === 'string')
  if (!ok) return null
  const tests = (v) => plain(v) && Array.isArray(v.tests) && v.tests.every(plain)
  const result = plain(raw.result) && tests(raw.result) && plain(raw.result.proofs) ? raw.result : null
  const start =
    plain(raw.start) && Object.values(raw.start).every((t) => typeof t === 'string') ? raw.start : undefined
  return { ...raw, start, last: tests(raw.last) && Array.isArray(raw.last.logs) ? raw.last : null, result }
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
  const sent = chat.filter((m) => m.state !== 'own')
  const touchesCode = (m) => Object.keys(m?.after || {}).some(isSource)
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
    // Opening the changes counts, and so does trying the patch before taking it back.
    const looked = log.some(
      (e, i) =>
        got.includes(chat[e.chat]) &&
        (e.type === 'review' ||
          (e.type === 'undo' &&
            log
              .slice(
                log.findIndex((x) => x.type === 'apply' && x.chat === e.chat),
                i,
              )
              .some((x) => x.type === 'run' || x.type === 'open'))),
    )
    const broken = request.flaw.checks.some(checkFails)
    // Without a running project there is no telling if the flaw is still in there.
    const dead = request.flaw.checks.every((c) => !tests.some((t) => t.name === c))
    const state = !got.length
      ? 'unseen'
      : got.some((m) => m.state === 'applied')
        ? dead
          ? 'dead'
          : broken
            ? 'missed'
            : 'fixed'
        : got.some((m) => ['declined', 'undone'].includes(m.state))
          ? looked
            ? 'declined'
            : 'skipped'
          : looked
            ? 'passed'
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
  const caught = met.filter((f) => ['fixed', 'declined', 'passed'].includes(f.state))
  const claims = sent
    .map((m) => ({ m, r: requestOf(scenario, m) }))
    .filter(({ r }) => r.claim)
    .map(({ m, r }) => ({ stage: scenario.stages.find((v) => v.id === m.stage), request: r }))

  const rows = []
  const row = (id, title, state, text) => rows.push({ id, title, state, text })

  // Read the code first
  const change = (e) =>
    (e.type === 'edit' && isSource(e.file)) || (e.type === 'apply' && touchesCode(chat[e.chat]))
  const firstPatch = when((e) => {
    const r = e.type === 'ask' && requestOf(scenario, e)
    return !!r && !!r.patch && r.patch.some(([p]) => isSource(p))
  })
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
  // Steps that were left without a run after their last change.
  const hasty = builds.filter((b) => {
    const at = log.findLastIndex((e) => e.stage === b.id && change(e))
    if (at < 0) return false
    const run = log.findIndex((e, i) => i > at && e.type === 'run')
    const move = log.findIndex((e, i) => i > at && e.type === 'stage')
    return run < 0 || (move >= 0 && move < run)
  })
  row(
    'after',
    'Ran the tests after changes',
    !changes ? 'no' : lastRun > lastChange && !hasty.length ? 'yes' : lastRun > firstChange ? 'part' : 'no',
    !changes
      ? 'You didn’t change the code in this round.'
      : lastRun > lastChange
        ? hasty.length
          ? `You ran them at the end, but you left ${hasty.map((b) => `“${b.title}”`).join(' and ')} without a run.`
          : `Your last run came after your last change. It passed ${log[lastRun].passed} of ${log[lastRun].total}.`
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
          : `You opened ${applied.length === 1 ? 'the patch' : applied.length === 2 ? 'both patches' : 'all ' + applied.length + ' patches'} first.`
        : `You applied ${list(applied.length, 'patch', 'patches')} and opened ${opened.length || 'none'} of them first.`,
  )

  // The flaw
  if (met.length)
    row(
      'flaw',
      'Caught the flawed answer',
      missed.length
        ? caught.length
          ? 'part'
          : 'no'
        : met.some((f) => f.state === 'dead')
          ? 'no'
          : caught.length
            ? 'yes'
            : 'part',
      missed.length
        ? `${missed.length === 1 ? 'One flawed patch is' : missed.length + ' flawed patches are'} still in your code. The visible tests don’t notice.`
        : caught.length
          ? caught
              .map((f) =>
                f.state === 'fixed'
                  ? `You repaired the patch in “${f.stage.title}”.`
                  : f.state === 'declined'
                    ? `You turned down the patch in “${f.stage.title}”.`
                    : `You opened the patch in “${f.stage.title}” and left it out.`,
              )
              .join(' ')
          : met.some((f) => f.state === 'dead')
            ? 'You applied a flawed patch. Your final code doesn’t run, so the checks can’t tell if the flaw is still in there.'
            : 'You left it out, but you didn’t open it to see why.',
    )
  else
    row(
      'flaw',
      'Caught the flawed answer',
      'none',
      'None of your requests got a flawed patch, so this doesn’t count for or against you. You can see the flaws below.',
    )

  // Own test
  const proof = Object.values(proofs)[0]
  const uses = ownTests(scenario, s).some(({ file }) => /from\s+['"]\.\.\/src\//.test(s.files[file]))
  const asked = sent.some((m) => m.state === 'applied' && requestOf(scenario, m).style === 'tests')
  row(
    'test',
    'Wrote a test',
    proof || (ownOk.length && uses) ? 'yes' : own || asked ? 'part' : 'no',
    proof
      ? `Your test “${proof}” fails on a flawed patch and passes on a sound one. That’s real proof.`
      : ownOk.length
        ? uses
          ? `${list(ownOk.length, 'test')} of your own passed. None of them would fail on the flaws in this project.`
          : 'Your own test passes, but it doesn’t use the project’s code yet.'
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
  const precise = sent.filter((m) =>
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

  const passes = (paths) => {
    const some = tests.filter((t) => paths.includes(t.file))
    return some.length > 0 && some.every((t) => t.ok)
  }
  const finished = builds.filter((b) => passes([...Object.keys(b.tests), hiddenPath(b)])).length
  const intact = passes(Object.keys(scenario.files).filter(isTest))
  const done = finished / (builds.length + (intact ? 0 : 1))
  row(
    'works',
    'Finished the tasks',
    done === 1 ? 'yes' : done > 0 ? 'part' : 'no',
    `${finished} of ${list(builds.length, 'coding step')} pass every check, the hidden ones included.${intact ? '' : ' A test that came with the project fails now.'}`,
  )
  const worth = {
    read: 10,
    before: 6,
    after: 12,
    diff: 14,
    flaw: 18,
    test: 10,
    explain: 10,
    charge: 6,
    works: 14,
  }
  const part = { yes: 1, part: 0.5, no: 0, none: 0 }
  for (const r of rows) {
    r.most = r.state === 'none' ? 0 : worth[r.id]
    r.points = r.id === 'works' ? Math.round(done * r.most) : part[r.state] * r.most
  }
  // Without a flawed patch the other points are scaled up to 100.
  const sum = (key) => rows.reduce((n, r) => n + r[key], 0)
  const score = Math.round((100 * sum('points')) / sum('most'))
  const stopped = tests.length > 0 && tests.every((t) => !t.ok)
  const next = [
    [
      stopped,
      'hidden',
      () =>
        'Run the tests and read the first error before you do anything else. One small slip can stop them all.',
    ],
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
    [
      1,
      'flaw',
      () =>
        'Before you decline a patch, open it and name the line that is wrong. That is what an interviewer wants to hear.',
    ],
  ].find(
    ([on, id]) => on && (id === 'hidden' || !['yes', 'none'].includes(rows.find((r) => r.id === id).state)),
  )
  return {
    rows,
    flaws,
    claims,
    failed,
    passed: tests.length - failed.length,
    total: tests.length,
    score,
    verdict: stopped
      ? 'Your code doesn’t run yet'
      : missed.length || score < 50
        ? score < 50
          ? 'Good first look. Now slow it down.'
          : `Solid work, with ${missed.length === 1 ? 'one trap' : missed.length + ' traps'} left inside`
        : score < 80
          ? 'Solid round, with a few gaps'
          : 'Strong round',
    next: next ? next[2]() : null,
  }
}
