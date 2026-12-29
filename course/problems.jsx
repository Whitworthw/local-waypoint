import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { EditorView } from '@codemirror/view'
import { indentMore } from '@codemirror/commands'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
  CircleDot,
  CodeXml,
  Eye,
  FlaskConical,
  Gauge,
  IndentIncrease,
  KeyboardOff,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Tag,
  TriangleAlert,
  X,
  XCircle,
} from 'lucide-react'
import { extras, keep, lessonById, markDay } from './progress'
import { levels, patterns, problemById, problems, starter } from './bank/index.js'
import {
  isBack,
  judge,
  langNames,
  limits,
  mixed,
  order,
  pickNext,
  prepare,
  readArg,
  readCalls,
  release,
  schedule,
  show,
  showCall,
  typeName,
} from './judge.js'
import { Bar, Modal, Text, href } from './shared'
import { Code, Editor } from './editor'
import { calm, celebrate, tone } from './flair'

const patternById = Object.fromEntries(patterns.map((p) => [p.id, p]))
const mac = /Mac|iPhone|iPad/.test(navigator.platform)
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
const time = (ms) =>
  ms < 1 ? 'under 1 ms' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' seconds'

// A button that goes away after a press hands the focus to what it showed.
const land = (find) => setTimeout(() => find()?.focus({ preventScroll: true }), 30)

// How much of the screen an on-screen keyboard covers while someone types in the editor.
function useKeyboard(box) {
  const [space, set] = useState(null)
  useEffect(() => {
    const port = window.visualViewport
    if (!port || !matchMedia('(pointer: coarse)').matches) return
    const look = () => {
      const typing = box.current?.querySelector('.cm-editor')?.contains(document.activeElement)
      const up = typing && port.scale < 1.1 && innerHeight - port.height > 120
      set(up ? Math.max(0, Math.round(innerHeight - port.height - port.offsetTop)) : null)
    }
    // Moving from the editor to another control takes a moment.
    const soon = () => setTimeout(look, 60)
    const el = box.current
    port.addEventListener('resize', look)
    port.addEventListener('scroll', look)
    el.addEventListener('focusin', soon)
    el.addEventListener('focusout', soon)
    return () => {
      port.removeEventListener('resize', look)
      port.removeEventListener('scroll', look)
      el.removeEventListener('focusin', soon)
      el.removeEventListener('focusout', soon)
    }
  }, [])
  return space
}
const pairs = { '(': ')', '[': ']', '{': '}', "'": "'" }
const keyNames = {
  '(': 'Opening parenthesis',
  ')': 'Closing parenthesis',
  '[': 'Opening bracket',
  ']': 'Closing bracket',
  '{': 'Opening brace',
  '}': 'Closing brace',
  '=': 'Equals',
  "'": 'Quote',
  ';': 'Semicolon',
  ':': 'Colon',
  '<': 'Less than',
  '>': 'Greater than',
  _: 'Underscore',
}
// Symbols that hide two layers deep on a phone keyboard, and a way to run without closing it.
function Keys({ lang, space, getView, run }) {
  const type = (c) => {
    const view = getView()
    if (!view) return
    const { from, to } = view.state.selection.main
    const over =
      from === to && view.state.sliceDoc(from, from + 1) === c && Object.values(pairs).includes(c)
    const insert = over ? '' : pairs[c] ? c + view.state.sliceDoc(from, to) + pairs[c] : c
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor: over ? from + 1 : pairs[c] ? from + insert.length - 1 : from + insert.length },
      userEvent: 'input.type',
    })
  }
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only keeps the focus
    <div
      className="problemTyping row"
      role="group"
      aria-label="Code keys"
      style={{ transform: `translateY(-${space}px)` }}
      // The editor keeps the focus, so the keyboard stays open.
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="grow">
        <button aria-label="Indent" onClick={() => getView() && indentMore(getView())}>
          <IndentIncrease size={19} />
        </button>
        {[...(lang === 'py' ? "()[]:=_'{}<>" : "(){}[]=>;'<:")].map((c) => (
          <button key={c} aria-label={keyNames[c]} onClick={() => type(c)}>
            {c}
          </button>
        ))}
      </div>
      <button aria-label="Close the keyboard" onClick={() => getView()?.contentDOM.blur()}>
        <KeyboardOff size={19} />
      </button>
      <button
        className="btn small primary"
        aria-label="Run the examples"
        onClick={() => {
          getView()?.contentDOM.blur()
          run()
        }}
      >
        <Play />
        Run
      </button>
    </div>
  )
}

// ---- The workbench: editor, tests and results. The interview room uses it as well.
export function Workbench({
  problem: p,
  lang,
  code,
  onCode,
  onLang,
  onResult,
  theme,
  submitLabel = 'Submit',
  compact = false,
  tools,
  after,
}) {
  const [run, setRun] = useState(null) // { kind, data }
  const [busy, setBusy] = useState('')
  const box = useRef(),
    panel = useRef(),
    out = useRef(),
    stop = useRef(),
    latest = useRef()
  latest.current = { code, onResult }
  const keyboard = useKeyboard(box)
  const [slowly, setSlowly] = useState(false)
  // Most runs end before anyone could press Stop, so the button waits a moment.
  useEffect(() => {
    if (!busy) return setSlowly(false)
    const timer = setTimeout(() => setSlowly(true), 350)
    return () => clearTimeout(timer)
  }, [busy])
  const halt = () => {
    stop.current?.()
    stop.current = null
    setBusy('')
  }
  useEffect(() => {
    setRun(null)
    return halt
  }, [p.id, lang])
  // Have the large case ready before it's needed.
  useEffect(() => {
    const timer = setTimeout(() => prepare(p), 700)
    return () => {
      clearTimeout(timer)
      release()
    }
  }, [p.id])
  function start(kind, cases) {
    halt()
    setBusy(kind)
    stop.current = judge(p, lang, latest.current.code, { cases }, (data) => {
      stop.current = null
      setBusy('')
      setRun((last) => ({ kind, data, n: (last?.n || 0) + 1 }))
      latest.current.onResult?.(data, kind === 'submit' ? 'submit' : 'run')
    })
  }
  const examples = () => start('run', 'examples')
  const submit = () => start('submit', 'all')
  useEffect(() => {
    if (!run) return
    // On a wide screen the results scroll by themselves, below the editor.
    if (getComputedStyle(out.current).overflowY === 'auto') out.current.scrollTop = 0
    else panel.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
  }, [run])
  const getView = () => {
    const el = box.current?.querySelector('.cm-editor')
    return el && EditorView.findFromDOM(el)
  }
  // Keep the line someone types above the key row.
  useEffect(() => {
    if (keyboard === null) return
    const at = getView()?.coordsAtPos(getView().state.selection.main.head)
    const port = window.visualViewport
    const hidden = at ? at.bottom - (port.offsetTop + port.height - 72) : 0
    if (hidden > 0) scrollBy(0, hidden)
  }, [keyboard, code])
  const goTo = (line) => {
    const view = getView()
    if (!view) return
    const { from, to } = view.state.doc.line(Math.min(line, view.state.doc.lines))
    view.dispatch({
      selection: { anchor: from, head: to },
      effects: EditorView.scrollIntoView(from, { y: 'center' }),
    })
    view.focus()
  }
  const key = (e) => {
    // After Escape, Tab moves on, for as long as someone needs. Typing brings indenting back.
    if (e.target.closest?.('.cm-content') && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key))
      getView()?.setTabFocusMode(e.key === 'Escape')
    if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey)) return
    e.preventDefault()
    e.stopPropagation()
    if (e.shiftKey) submit()
    else examples()
  }
  return (
    <div
      className={'problemBench' + (compact ? ' compact' : '') + (keyboard === null ? '' : ' typing')}
      onKeyDownCapture={key}
    >
      <p className="srOnly" role="status">
        {slowly ? 'Running your code.' : !busy && run ? spoken(run, lang) : ''}
      </p>
      <div className="problemEditor" ref={box}>
        <div className="problemEditorHead row between">
          <div className="pills" role="group" aria-label="Language">
            {Object.entries(langNames).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={lang === id}
                aria-label={name}
                onClick={() => id !== lang && onLang(id)}
              >
                <span className="problemLong">{name}</span>
                <span className="problemShort" aria-hidden="true">
                  {id === 'py' ? name : id.toUpperCase()}
                </span>
              </button>
            ))}
          </div>
          {tools}
        </div>
        <Editor
          key={p.id + lang}
          value={code}
          mode={lang}
          onChange={onCode}
          submit={examples}
          theme={theme}
          label={langNames[lang] + ' solution'}
        />
        <span id="editorKeys" className="srOnly">
          Press Escape, then Tab to leave the editor. Command or Control with Enter runs the examples. Add
          Shift to {submitLabel.toLowerCase()}.
        </span>
      </div>
      <div className="problemActions row">
        <small className="problemKeys grow" aria-hidden="true">
          <span>
            <kbd>{mac ? '⌘' : 'Ctrl'} Enter</kbd> runs, with <kbd>{mac ? '⇧' : 'Shift'}</kbd> it submits
          </span>
          <span>
            <kbd>Esc</kbd>, then <kbd>Tab</kbd> leaves the editor
          </span>
        </small>
        {slowly ? (
          <button className="btn" onClick={halt}>
            <X />
            Stop
          </button>
        ) : (
          <button className="btn" onClick={examples} aria-label="Run examples">
            <Play />
            <span>
              Run<span className="problemWide"> examples</span>
            </span>
          </button>
        )}
        <button className="btn primary" onClick={submit}>
          <Check />
          {submitLabel}
        </button>
      </div>
      <div className="problemOut" ref={out}>
        <div ref={panel} className="problemAnchor">
          <Results run={run} waiting={slowly} p={p} lang={lang} code={code} goTo={goTo} />
        </div>
        {after}
        <OwnTest key={p.id + lang} p={p} lang={lang} run={(args) => start('own', [args])} />
      </div>
      {keyboard !== null && <Keys lang={lang} space={keyboard} getView={getView} run={examples} />}
    </div>
  )
}
// What a screen reader says after a run.
function spoken(run, lang) {
  const [, title, more] = headline(run, lang)
  const { error, line, results } = run.data
  const bad = results.find((r) => r.error && !r.late)
  return [title + '.', more, error || bad?.error, line || bad?.line ? `Line ${line || bad.line}.` : '']
    .filter(Boolean)
    .join(' ')
}
function headline({ kind, data }, lang) {
  const { error, results, passed, total, slow } = data
  if (error) return ['miss', 'Your code didn’t run']
  if (kind === 'own') {
    const [r] = results
    if (r.error) return ['miss', r.late ? 'Your input took too long' : 'Your code stopped on this input']
    if (r.unknown)
      return [
        'plain',
        'Here’s what your code returns',
        'The sample solution has no answer for this input. Check the limits.',
      ]
    return r.ok
      ? ['success', 'Your input works', 'Your answer matches the sample solution.']
      : ['miss', 'The sample solution has a different answer']
  }
  if (slow)
    return [
      'slow',
      'Right, but too slow',
      `All ${passed} small tests pass. The large one ran longer than ${limits[lang] / 1000} seconds. Which work does your code repeat for every item?`,
    ]
  if (passed === total)
    return kind === 'run'
      ? [
          'success',
          total === 1 ? 'The example passes' : `All ${total} examples pass`,
          'Submit to check the rest.',
        ]
      : ['success', `All ${total} tests pass`, largeNote(results.at(-1), lang)]
  return ['miss', `${passed} of ${total} ${kind === 'run' ? 'examples' : 'tests'} pass`]
}
const largeNote = (r, lang) =>
  r.big
    ? `The large input took ${time(r.ms)}.` +
      (r.sample > 0 && lang !== 'py' && r.ms > 100 && r.ms > 2 * r.sample
        ? ` The sample solution needs ${time(r.sample)}.`
        : '')
    : ''
const idle = {
  js: 'Results show up here.',
  ts: 'Results show up here. Types are for you. They aren’t checked.',
  py: 'Results show up here. This Python knows what interviews use, not every library.',
}
function Results({ run, waiting, p, lang, code, goTo }) {
  const [picked, pick] = useState(0)
  useEffect(() => {
    if (!run) return
    pick(run.data.results.findIndex((r) => !r.ok))
  }, [run])
  if (waiting) return <p className="problemIdle">Running your code…</p>
  if (!run) return <p className="problemIdle">{idle[lang]}</p>
  const [mood, title, more] = headline(run, lang)
  const { data } = run
  // When every test passes there is nothing to look into, so the details stay closed.
  const r = data.results[picked] || (data.results.length === 1 && run.kind !== 'submit' && data.results[0])
  const large = data.results.find((c) => c.big)
  const Icon = { success: CircleCheck, slow: Gauge, miss: XCircle, plain: CircleDot }[mood]
  return (
    <section className={'problemResult ' + mood} key={run.n} aria-label="Results">
      <div className="problemHeadline">
        <h2 className="row">
          <Icon size={21} />
          {title}
        </h2>
        {more && <p>{more}</p>}
      </div>
      {data.error && <Mistake {...data} code={code} goTo={goTo} />}
      {data.error && <Printed logs={data.logs} />}
      {data.results.length > 1 && (
        <div className="problemCases" role="group" aria-label="Tests">
          {data.results.map((c, i) => (
            <button
              key={i}
              aria-pressed={r === c}
              className={c.ok ? 'yes' : 'no'}
              aria-label={`${c.big ? 'Large input' : 'Test ' + (i + 1)}, ${c.ok ? 'passes' : 'fails'}`}
              onClick={() => pick(r === c && c.ok ? -1 : i)}
            >
              {c.ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
              {c.big ? 'Large' : i + 1}
            </button>
          ))}
          {run.kind === 'submit' && p.big && !large && data.total > data.results.length && (
            <span>Large input runs once these pass</span>
          )}
        </div>
      )}
      {r && <Case r={r} p={p} lang={lang} code={code} goTo={goTo} />}
    </section>
  )
}
function Mistake({ error, line, code, goTo }) {
  const source = line && code.split('\n')[line - 1]?.trim()
  return (
    <div className="problemMistake">
      <p>
        <Text>{error}</Text>
      </p>
      {line > 0 && (
        <button className="row" onClick={() => goTo(line)} aria-label={`Go to line ${line}`}>
          <b>Line {line}</b>
          {source && <code translate="no">{source.length > 90 ? source.slice(0, 90) + '…' : source}</code>}
        </button>
      )}
    </div>
  )
}
function Printed({ logs }) {
  if (!logs?.length) return null
  return (
    <Field name="Printed">
      <pre translate="no" tabIndex={0} aria-label="Printed output">
        {logs.join('\n')}
      </pre>
    </Field>
  )
}
const Field = ({ name, tone: mood = '', children }) => (
  <div className={'problemField ' + mood}>
    <span>{name}</span>
    {children}
  </div>
)
function Case({ r, p, lang, code, goTo }) {
  const calls = p.cls && r.args
  // For a class, point at the first call with a different answer.
  const off =
    calls && Array.isArray(r.got) && !r.ok ? r.got.findIndex((v, i) => show(v) !== show(r.want?.[i])) : -1
  return (
    <div className="problemCase">
      {r.error && !(r.big && r.late) && <Mistake {...r} code={code} goTo={goTo} />}
      {calls ? (
        <Field name="Calls">
          <ol className="problemCalls" tabIndex={0} aria-label="Calls and results">
            {r.args.slice(0, 60).map((call, i) => {
              const got = r.got?.[i],
                want = r.want?.[i]
              const quiet = (got ?? null) === null && (want ?? null) === null
              return (
                <li
                  key={i}
                  className={
                    i === off || (r.error && i === r.call) ? 'off' : off >= 0 && i > off ? 'later' : ''
                  }
                >
                  <code translate="no">{showCall(p, call, lang)}</code>
                  {r.error && i === r.call && (want ?? null) !== null && (
                    <span>
                      <b>expected {show(want, lang)}</b>
                    </span>
                  )}
                  {!quiet && r.got && (
                    <span>
                      {show(got, lang)}
                      {i === off && <b> expected {show(want, lang)}</b>}
                    </span>
                  )}
                </li>
              )
            })}
            {r.args.length > 60 && <li>… {r.args.length} calls in total</li>}
          </ol>
        </Field>
      ) : (
        <>
          <Field name="Input">
            <pre translate="no" tabIndex={0} aria-label="Input">
              {p.params.map(([name], i) => name1(name, lang) + ' = ' + show(r.args[i], lang)).join('\n')}
            </pre>
          </Field>
          {!r.error && (
            <Field name="Your output" tone={r.ok === false ? 'no' : ''}>
              <pre translate="no" tabIndex={0} aria-label="Your output">
                {show(r.got, lang)}
              </pre>
              {r.got === undefined || (r.got === null && lang === 'py' && r.ok === false) ? (
                <small>
                  <Text>Nothing came back. Is a `return` missing?</Text>
                </small>
              ) : null}
            </Field>
          )}
          {!r.unknown && !(r.ok && !r.error) && (
            <Field name="Expected" tone="yes">
              <pre translate="no" tabIndex={0} aria-label="Expected">
                {show(r.want, lang)}
              </pre>
              {p.valid && <small>Other answers can be right, too.</small>}
              {p.compare === 'order' || p.compare === 'deep' ? <small>Any order is fine.</small> : null}
            </Field>
          )}
        </>
      )}
      {off >= 0 && (r.got[off] ?? null) === null && (
        <small>
          <Text>Nothing came back. Is a `return` missing?</Text>
        </small>
      )}
      {r.why && !r.ok && (
        <p className="problemWhy">
          <Text>{r.why}</Text>
        </p>
      )}
      <Printed logs={r.logs} />
      {!r.late && !r.error && r.ok !== false && (
        <small className="problemTime">{r.big ? largeNote(r, lang) : `Took ${time(r.ms)}.`}</small>
      )}
    </div>
  )
}
// Python spells names in snake_case.
const name1 = (name, lang) =>
  lang === 'py' ? name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase() : name
function OwnTest({ p, lang, run }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [values, set] = useState(() => {
    const [args] = p.cases[0]
    return p.cls
      ? [args.map((c) => showCall(p, c, lang).replace(/^new /, '')).join('\n')]
      : args.map((a) => show(a, lang, 1000).replace(/\n\s*/g, ' '))
  })
  const [wrong, setWrong] = useState({})
  const fields = p.cls ? [['One call on each line', null]] : p.params
  const submit = (e) => {
    e?.preventDefault()
    const found = {}
    const args = values.map((v, i) => {
      try {
        return p.cls ? readCalls(p, v) : readArg(v, fields[i][1])
      } catch (e) {
        found[i] = e.message
      }
    })
    setWrong(found)
    const first = Object.keys(found)[0]
    if (first) return document.getElementById(id + first)?.focus()
    run(p.cls ? args[0] : args)
  }
  return (
    <div className="problemOwn">
      <button className="problemFold row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <FlaskConical size={18} />
        <span className="grow">Try your own input</span>
        <ChevronDown size={18} />
      </button>
      {open && (
        <form onSubmit={submit} className="arrive">
          {fields.map(([name, type], i) => (
            <label key={name} htmlFor={id + i}>
              <span>
                {p.cls ? name : <code translate="no">{name1(name, lang)}</code>}
                {type && <small>{typeName(type)}</small>}
              </span>
              <textarea
                id={id + i}
                rows={p.cls ? Math.min(8, values[i].split('\n').length + 1) : 1}
                value={values[i]}
                spellCheck="false"
                autoCapitalize="off"
                autoCorrect="off"
                aria-invalid={!!wrong[i]}
                aria-describedby={wrong[i] ? id + i + 'e' : undefined}
                onChange={(e) => set(values.map((v, n) => (n === i ? e.target.value : v)))}
                onKeyDown={(e) => {
                  const other = e.shiftKey || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing
                  if (e.key === 'Enter' && !p.cls && !other) submit(e)
                }}
              />
              {wrong[i] && (
                <small className="problemWrong" id={id + i + 'e'} role="alert">
                  {wrong[i]}
                </small>
              )}
            </label>
          ))}
          <button className="btn">
            <Play />
            Run this input
          </button>
        </form>
      )}
    </div>
  )
}

// ---- One problem.
const state = () => extras.problems
const draftKey = (id, lang) => id + ':' + lang
// Help used since the page was opened. It decides how soon a solved problem returns.
const help = new Map()
const helped = (id) => help.get(id) || { hints: 0, named: false, gave: false }
// The history entry remembers this page through a reload: the help used and what a phone showed.
const page = (id) => (history.state?.problem === id ? history.state : {})
const remember = (id, patch) =>
  history.replaceState({ ...page(id), ...patch, problem: id }, '', location.href)
// A draft from before the due date is the old solution. Coming back means starting fresh.
const isOld = (id, draft) => {
  const s = state().solved[id]
  return !!draft && isBack(s) && draft.at < s.again
}
function firstCode(p, lang) {
  const draft = state().drafts[draftKey(p.id, lang)]
  return draft && !isOld(p.id, draft) ? draft.code : starter(p, lang)
}
const todayKey = () => new Date().toDateString()
function following(p, mix) {
  const gave = [...help].filter(([, h]) => h.gave).map(([id]) => id)
  const skip = [p.id, ...gave]
  if (!mix) return pickNext(problems, patterns, state(), { skip, after: true }).problem
  const { solved } = state()
  const line = mixed(problems, todayKey()).filter((q) => !skip.includes(q.id))
  return line.find((q) => isBack(solved[q.id])) || line.find((q) => !solved[q.id]) || line[0] || p
}
function Problem({ p, mix, theme }) {
  const [lang, setLang] = useState(state().lang)
  const [code, setCode] = useState(() => firstCode(p, lang))
  // Phones show the task or the code.
  const [view, setView] = useState(page(p.id).view === 'code' ? 'code' : 'task')
  const [aid, setAid] = useState(() => {
    const { help: used } = page(p.id)
    if (used && !help.has(p.id)) help.set(p.id, used)
    return helped(p.id)
  })
  const [won, setWon] = useState(null) // the new schedule after solving
  const [asking, ask] = useState(false)
  // Where things stood when the page opened.
  const [before] = useState(() => state().solved[p.id])
  const [back] = useState(() => isBack(before))
  const [old, setOld] = useState(() => {
    const draft = state().drafts[draftKey(p.id, lang)]
    return isOld(p.id, draft) ? draft.code : ''
  })
  const dirty = useRef(null),
    after = useRef()
  const known = !!won || (!!before && !back)
  const finished = known || aid.gave
  const store = () => {
    if (!dirty.current) return
    const { key, code } = dirty.current
    dirty.current = null
    keep('problems', { drafts: { ...state().drafts, [key]: { code, at: Date.now() } } })
  }
  const edit = (text) => {
    if (text === code) return
    setCode(text)
    dirty.current = { key: draftKey(p.id, lang), code: text }
  }
  useEffect(() => {
    const timer = setTimeout(store, 400)
    return () => clearTimeout(timer)
  }, [code])
  useEffect(() => {
    addEventListener('pagehide', store)
    return () => {
      removeEventListener('pagehide', store)
      store()
    }
  }, [])
  const change = (next) => {
    store()
    keep('problems', { lang: next })
    setLang(next)
    setCode(firstCode(p, next))
  }
  const updateAid = (patch) => {
    const next = { ...helped(p.id), ...patch }
    help.set(p.id, next)
    remember(p.id, { help: next })
    setAid(next)
  }
  const result = (data, kind) => {
    markDay()
    const right = !data.error && data.passed === data.total
    if (kind !== 'submit') return
    store()
    const tries = { ...state().tries, [p.id]: (state().tries[p.id] || 0) + 1 }
    if (!right) {
      tone('bad')
      return keep('problems', { tries })
    }
    const { hints, named, gave } = helped(p.id)
    const record = schedule(state().solved[p.id], {
      hints: gave ? 9 : Math.max(hints, named ? 1 : 0),
      lang,
    })
    keep('problems', { tries, solved: { ...state().solved, [p.id]: record } })
    tone('win')
    setWon(record)
    setOld('')
  }
  useEffect(() => {
    if (!won) return
    help.delete(p.id)
    remember(p.id, { help: undefined })
    celebrate(after.current)
  }, [won])
  const giveUp = () => {
    updateAid({ gave: true })
    remember(p.id, { view: 'code' })
    setView('code')
    setTimeout(() => {
      after.current?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })
      after.current?.querySelector('h2')?.focus({ preventScroll: true })
    }, 30)
  }
  const see = (next) => {
    remember(p.id, { view: next })
    setView(next)
    scrollTo(0, 0)
  }
  return (
    <main className={'page problemPage show-' + view}>
      <p className="srOnly" role="status">
        {won ? 'Solved. ' + when(won) : ''}
      </p>
      <div className="problemTop">
        <a className="backLink row subtle" href={mix ? '#problems/mixed' : '#problems'}>
          <ArrowLeft size={17} />
          {mix ? 'Mix' : 'Problems'}
        </a>
        <div className="pills problemViews" role="group" aria-label="Show">
          <button aria-pressed={view === 'task'} onClick={() => see('task')}>
            Task
          </button>
          <button aria-pressed={view === 'code'} onClick={() => see('code')}>
            Code
          </button>
        </div>
      </div>
      <div className="problemColumns">
        <div className="problemTask">
          <h1 tabIndex={-1}>{p.title}</h1>
          <p className="problemMeta">
            {levels[p.level - 1]} · about {p.minutes} minutes
            {won || (before && !back) ? (
              <span className="mint row">
                <CircleCheck size={16} /> Solved
              </span>
            ) : back ? (
              <span className="accent row">
                <RotateCcw size={15} /> Due again
              </span>
            ) : null}
          </p>
          <div className="problemPrompt">
            {p.prompt.map((s) => (
              <p key={s}>
                <Text>{s}</Text>
              </p>
            ))}
          </div>
          <Examples p={p} lang={lang} />
          <h2>Limits</h2>
          <ul className="problemLimits">
            {p.limits.map((s) => (
              <li key={s}>
                <Text>{s}</Text>
              </li>
            ))}
          </ul>
          <Questions p={p} />
          <Hints p={p} aid={aid} updateAid={updateAid} known={finished} giveUp={giveUp} />
          <div className="problemStart">
            <button className="btn primary" onClick={() => see('code')}>
              <CodeXml />
              Write the code
            </button>
          </div>
        </div>
        <div className="problemWork">
          {old && (
            <p className="problemOld row">
              <span className="grow">
                You solved this before. Start from an empty editor and see what stuck.
              </span>
              <button
                className="btn small"
                onClick={() => {
                  setCode(old)
                  setOld('')
                  land(() => document.querySelector('.problemEditor .cm-content'))
                }}
              >
                Show my old code
              </button>
            </p>
          )}
          <Workbench
            problem={p}
            lang={lang}
            code={code}
            onCode={edit}
            onLang={change}
            onResult={result}
            theme={theme}
            tools={
              <button
                className="icon"
                aria-label="Start over"
                title="Start over"
                disabled={code === starter(p, lang)}
                onClick={() => ask(true)}
              >
                <RotateCcw />
              </button>
            }
            after={
              finished && (
                <After
                  ref={after}
                  p={p}
                  lang={lang}
                  won={won}
                  before={before}
                  gave={aid.gave}
                  next={following(p, mix)}
                  mix={mix}
                />
              )
            }
          />
        </div>
      </div>
      {asking && (
        <Modal title="Start over?" close={() => ask(false)}>
          <p>
            This clears your {langNames[lang]} code for this problem. Your other languages stay as they are.
          </p>
          <div className="row wrapButtons problemAsk">
            <button className="btn" data-autofocus onClick={() => ask(false)}>
              Keep my code
            </button>
            <button
              className="btn"
              onClick={() => {
                dirty.current = null
                const drafts = { ...state().drafts }
                delete drafts[draftKey(p.id, lang)]
                keep('problems', { drafts })
                setCode(starter(p, lang))
                ask(false)
              }}
            >
              <RotateCcw />
              Clear it
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}
function Examples({ p, lang }) {
  return (
    <>
      <h2>{p.show === 1 ? 'Example' : 'Examples'}</h2>
      {p.cases.slice(0, p.show).map(([args, want, why], i) => (
        <div className="problemExample" key={i}>
          {p.cls ? (
            <ol className="problemCalls">
              {args.map((call, n) => (
                <li key={n}>
                  <code translate="no">{showCall(p, call, lang)}</code>
                  {want[n] !== null && <span>{show(want[n], lang)}</span>}
                </li>
              ))}
            </ol>
          ) : (
            <pre>
              {p.params.map(([name], n) => name1(name, lang) + ' = ' + show(args[n], lang)).join('\n')}
              {'\n'}
              <b>
                <span aria-hidden="true">→ </span>
                <span className="srOnly">Answer: </span>
                {show(want, lang)}
              </b>
            </pre>
          )}
          {why && (
            <small>
              <Text>{why}</Text>
            </small>
          )}
        </div>
      ))}
    </>
  )
}
function Fold({ icon: I, title, note, children }) {
  const [open, set] = useState(false)
  return (
    <div className="problemHelp">
      <button className="problemFold row" aria-expanded={open} onClick={() => set(!open)}>
        <I size={18} />
        <span className="grow">{title}</span>
        {note && <small>{note}</small>}
        <ChevronDown size={18} />
      </button>
      {open && <div className="arrive problemFolded">{children}</div>}
    </div>
  )
}
function Questions({ p }) {
  // The one that doesn't help is the last in the data, so mix them.
  const list = useMemo(
    () =>
      mixed(
        p.ask.map((a) => ({ id: a[0], answer: a[1], useful: a[2] })),
        p.id,
      ),
    [p.id],
  )
  const [seen, set] = useState([])
  return (
    <Fold icon={Eye} title="Questions to ask first">
      <p>Which would you ask the interviewer? One of them doesn’t help.</p>
      <ul className="problemAsks">
        {list.map((q) => (
          <li key={q.id}>
            <button
              aria-expanded={seen.includes(q.id)}
              onClick={() => set(seen.includes(q.id) ? seen.filter((x) => x !== q.id) : [...seen, q.id])}
            >
              “{q.id}”
            </button>
            {seen.includes(q.id) && (
              <p className="arrive">
                <b className={q.useful ? 'mint' : 'muted'}>
                  {q.useful ? 'Worth asking.' : 'Doesn’t help.'}
                </b>{' '}
                <Text>{q.answer}</Text>
              </p>
            )}
          </li>
        ))}
      </ul>
    </Fold>
  )
}
const hintNames = ['A nudge', 'The idea', 'The steps']
function Hints({ p, aid, updateAid, known, giveUp }) {
  const [sure, setSure] = useState(false)
  const list = useRef(),
    named = useRef(),
    show = useRef()
  const pattern = patternById[p.pattern]
  return (
    <>
      <Fold icon={Lightbulb} title="Hints" note={aid.hints ? `${aid.hints} of 3 used` : undefined}>
        <ol className="problemHints" aria-live="polite" ref={list}>
          {p.hints.slice(0, aid.hints).map((h, i) => (
            <li key={h} className="arrive" tabIndex={-1}>
              <b>{hintNames[i]}</b>
              <Text>{h}</Text>
            </li>
          ))}
        </ol>
        {aid.hints < 3 ? (
          <button
            className="btn small"
            onClick={() => {
              updateAid({ hints: aid.hints + 1 })
              if (aid.hints === 2) land(() => list.current?.lastElementChild)
            }}
          >
            <Lightbulb />
            Show {hintNames[aid.hints].toLowerCase()}
          </button>
        ) : (
          <p>That’s all three. Write the steps as comments first, then fill in the code.</p>
        )}
      </Fold>
      <Fold icon={Tag} title="Pattern">
        {known || aid.named ? (
          <div tabIndex={-1} ref={named}>
            <PatternNote pattern={pattern} />
          </div>
        ) : (
          <>
            <p>Spotting the pattern is half the work. Name your guess out loud, then check.</p>
            <button
              className="btn small"
              onClick={() => {
                updateAid({ named: true })
                land(() => named.current)
              }}
            >
              <Eye />
              Show the pattern
            </button>
          </>
        )}
      </Fold>
      {!known && (
        <Fold icon={BookOpen} title="Sample solution">
          <p>
            Stuck for ten minutes or more? Reading a good solution is a fair way to learn. Close it
            afterwards and write it yourself.
          </p>
          {sure ? (
            <div className="row wrapButtons" role="group" aria-label="Show the sample solution?">
              <button className="btn small" autoFocus onClick={giveUp}>
                Yes, show it
              </button>
              <button
                className="btn small"
                onClick={() => {
                  setSure(false)
                  land(() => show.current)
                }}
              >
                Keep trying
              </button>
            </div>
          ) : (
            <button className="btn small" ref={show} onClick={() => setSure(true)}>
              Show the solution
            </button>
          )}
        </Fold>
      )}
    </>
  )
}
function PatternNote({ pattern }) {
  const lesson = lessonById[pattern.lesson]
  return (
    <div className="problemPattern">
      <strong>{pattern.title}</strong>
      <p>{pattern.idea}</p>
      {lesson && (
        <a className="subtle row accent" href={href(lesson)}>
          <BookOpen size={16} />
          Lesson: {lesson.title}
        </a>
      )}
    </div>
  )
}
function when(record) {
  if (!record?.again) return 'That was the last review. This one is yours.'
  const days = Math.max(1, Math.round((record.again - new Date().setHours(4, 0, 0, 0)) / 86400000))
  return `It comes back ${days === 1 ? 'tomorrow' : `in ${days} days`}, so it sticks.`
}
function After({ ref, p, lang, won, before, gave, next, mix }) {
  const [told, tell] = useState(false)
  const answer = useRef()
  const [open, setOpen] = useState(gave)
  useEffect(() => {
    if (gave) setOpen(true)
  }, [gave])
  const source = lang === 'py' ? p.py : p.js
  const target = '#problems/' + next.id + (mix ? '/mixed' : '')
  return (
    <section className="panel padded problemAfter arrive" ref={ref} aria-label="After solving">
      <h2 tabIndex={-1}>{won ? 'Solved' : gave ? 'The sample solution' : 'You solved this one'}</h2>
      <p>
        {won
          ? when(won)
          : gave
            ? 'Read it line by line and say why each line is there. Then clear your editor and write it from memory.'
            : when(before)}
      </p>
      {(won || !gave) && next.id !== p.id && (
        <a className={'btn' + (won ? ' primary' : '')} href={target}>
          Next problem <ArrowRight />
        </a>
      )}
      <PatternNote pattern={patternById[p.pattern]} />
      <button className="problemFold row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <CodeXml size={18} />
        <span className="grow">Sample solution</span>
        <ChevronDown size={18} />
      </button>
      {open && (
        <div className="arrive">
          {lang === 'ts' && <small>In JavaScript. It runs in TypeScript, too.</small>}
          <Code content={source.trim()} mode={lang === 'py' ? 'py' : 'js'} />
        </div>
      )}
      <dl className="problemCost">
        <div>
          <dt>Time</dt>
          <dd>{p.cost.time}</dd>
        </div>
        <div>
          <dt>Memory</dt>
          <dd>{p.cost.space}</dd>
        </div>
      </dl>
      <p>
        <Text>{p.cost.why}</Text>
      </p>
      <h3>A likely follow-up</h3>
      <p className="problemFollow">
        <Text>{'“' + p.follow[0] + '”'}</Text>
      </p>
      {told ? (
        <p className="arrive" tabIndex={-1} ref={answer}>
          <Text>{p.follow[1]}</Text>
        </p>
      ) : (
        <button
          className="btn small"
          onClick={() => {
            tell(true)
            land(() => answer.current)
          }}
        >
          Say your answer, then compare
        </button>
      )}
      {gave && !won && next.id !== p.id && (
        <p>
          <a className="subtle row accent" href={target}>
            Go to another problem <ArrowRight size={16} />
          </a>
        </p>
      )}
    </section>
  )
}

// ---- The list.
const statusNames = {
  all: 'Any status',
  new: 'Not started',
  open: 'Started',
  solved: 'Solved',
  back: 'Due again',
}
const statusOf = (p) => {
  const { solved, drafts, tries } = state()
  if (solved[p.id]) return isBack(solved[p.id]) ? 'back' : 'solved'
  return tries[p.id] || Object.keys(langNames).some((l) => drafts[draftKey(p.id, l)]) ? 'open' : 'new'
}
const marks = {
  new: [Circle, 'Not started'],
  open: [CircleDot, 'Started'],
  solved: [CircleCheck, 'Solved'],
  back: [RotateCcw, 'Due again'],
}
function Row({ p, mix }) {
  const status = statusOf(p)
  const [I, label] = marks[status]
  return (
    <a className="problemRow row" href={'#problems/' + p.id + (mix ? '/mixed' : '')}>
      <I size={20} className={'problemMark ' + status} aria-hidden="true" />
      <span className="grow">
        {p.title}
        <small>
          {levels[p.level - 1]} · {p.minutes} min
          {status !== 'new' && ' · ' + label}
        </small>
      </span>
      <ArrowRight size={17} />
    </a>
  )
}
// Filters survive a visit to a problem.
const every = { query: '', level: '0', status: 'all', pattern: 'all' }
let filters = every
let groups = null // ids of the open patterns
const reasons = {
  back: 'Due again. A short review now saves a long one later.',
  open: 'You started this one.',
  new: 'Next in line.',
  done: 'Every problem is solved. This one was the longest ago.',
}
function List({ mix, lost }) {
  const [f, setF] = useState(filters)
  filters = f
  const { solved } = state()
  const gave = [...help].filter(([, h]) => h.gave).map(([id]) => id)
  const next = pickNext(problems, patterns, state(), { skip: gave })
  const due = problems
    .filter((p) => isBack(solved[p.id]) && p.id !== next.problem.id)
    .sort((a, b) => solved[a.id].again - solved[b.id].again)
  const shuffled = useMemo(() => mixed(problems, todayKey()), [])
  const [opened, setOpened] = useState(() => groups || [next.problem.pattern])
  const search = useRef()
  const fold = (list) => setOpened((groups = list))
  const [more, setMore] = useState(10)
  const set = (patch) => setF({ ...f, ...patch })
  const narrowed = f.query.trim() || f.level !== '0' || f.status !== 'all' || (!mix && f.pattern !== 'all')
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean)
  const fits = (p) =>
    (f.level === '0' || p.level === Number(f.level)) &&
    (f.status === 'all' || statusOf(p) === f.status) &&
    (mix || f.pattern === 'all' || p.pattern === f.pattern) &&
    // Searching a pattern's name in the mixed list would give it away.
    words.every((w) =>
      (p.title + ' ' + p.prompt.join(' ') + (mix ? '' : ' ' + patternById[p.pattern].title))
        .toLowerCase()
        .includes(w),
    )
  const found = (mix ? shuffled : order(problems, patterns)).filter(fits)
  const done = problems.filter((p) => solved[p.id]).length
  const start = mix
    ? found.find((p) => statusOf(p) === 'back') || found.find((p) => !solved[p.id]) || found[0]
    : null
  const pick = mix ? start && { problem: start, reason: '' } : next
  return (
    <main className="wrap page problemList">
      <h1 tabIndex={-1}>Coding problems</h1>
      <p className="lead">
        {mix
          ? 'No pattern names here. Working out which one fits is the practice.'
          : 'Learn one pattern, then use it. Everything runs here, in three languages.'}
      </p>
      {lost && (
        <p className="problemLost" role="status">
          <TriangleAlert size={18} /> That problem isn’t here. Pick another one below.
        </p>
      )}
      <div className="problemHero">
        {pick && (
          <a
            className="panel padded feature problemNext"
            href={'#problems/' + pick.problem.id + (mix ? '/mixed' : '')}
          >
            <small>{mix ? 'First in today’s mix' : reasons[pick.reason]}</small>
            <h2>{pick.problem.title}</h2>
            <p>
              {levels[pick.problem.level - 1]} · about {pick.problem.minutes} minutes
              {!mix && pick.reason === 'new' && ' · ' + patternById[pick.problem.pattern].title}
            </p>
            <span className="btn primary">
              {pick.reason === 'open' ? 'Continue' : 'Start'} <ArrowRight />
            </span>
          </a>
        )}
        <section className="panel padded problemTotal">
          <h2>
            {done} of {problems.length} solved
          </h2>
          <Bar value={done} max={problems.length} />
          {due.length ? (
            <>
              <h3>Due again</h3>
              {due.slice(0, 3).map((p) => (
                <Row p={p} key={p.id} mix={mix} />
              ))}
              {due.length > 3 && (
                <button className="subtle" onClick={() => set({ status: 'back' })}>
                  Show all {due.length}
                </button>
              )}
            </>
          ) : (
            <p>
              Solved problems return after 3, 10 and 30 days, and sooner if you used hints.
              {!next.reason.startsWith('back') && done > 0 && ' Nothing else is due today.'}
            </p>
          )}
        </section>
      </div>
      <div className="problemBar">
        <nav className="pills" aria-label="Order of the list">
          <a href="#problems" aria-current={!mix ? 'page' : undefined}>
            By pattern
          </a>
          <a href="#problems/mixed" aria-current={mix ? 'page' : undefined}>
            <Shuffle size={15} /> Mixed
          </a>
        </nav>
        <label className="problemSearch">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            ref={search}
            aria-label="Search problems"
            placeholder="Search problems"
            value={f.query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
        <select aria-label="Level" value={f.level} onChange={(e) => set({ level: e.target.value })}>
          <option value="0">Any level</option>
          {levels.map((l, i) => (
            <option key={l} value={i + 1}>
              {l}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={f.status} onChange={(e) => set({ status: e.target.value })}>
          {Object.entries(statusNames).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        {!mix && (
          <select aria-label="Pattern" value={f.pattern} onChange={(e) => set({ pattern: e.target.value })}>
            <option value="all">Any pattern</option>
            {patterns.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="problemCount" role="status">
        {narrowed ? (found.length ? plural(found.length, 'problem') : 'No problem fits.') : ''}
        {narrowed && (
          <button
            className="subtle accent"
            onClick={() => {
              setF(every)
              land(() => search.current)
            }}
          >
            Clear filters
          </button>
        )}
      </p>
      {mix ? (
        <div className="panel problemRows">
          {found.slice(0, more).map((p) => (
            <Row p={p} key={p.id} mix />
          ))}
          {found.length > more && (
            <button className="problemMore" onClick={() => setMore(more + 20)}>
              Show more
            </button>
          )}
        </div>
      ) : (
        patterns.map((t) => {
          const all = problems.filter((p) => p.pattern === t.id)
          const rows = found.filter((p) => p.pattern === t.id).sort((a, b) => a.level - b.level)
          if (!all.length || (narrowed && !rows.length)) return null
          const open = !!narrowed || opened.includes(t.id)
          const count = all.filter((p) => solved[p.id]).length
          const lesson = lessonById[t.lesson]
          return (
            <section className="panel problemGroup" key={t.id}>
              <h2>
                <button
                  className="row"
                  aria-expanded={open}
                  disabled={!!narrowed}
                  onClick={() => fold(open ? opened.filter((id) => id !== t.id) : [...opened, t.id])}
                >
                  <span className="grow">
                    {t.title}
                    <small>{t.idea}</small>
                  </span>
                  <span className="problemDone">
                    {count === all.length ? <CircleCheck size={18} className="mint" /> : null}
                    <span className="srOnly">Solved: </span>
                    {count} of {all.length}
                  </span>
                  {!narrowed && <ChevronDown size={18} />}
                </button>
              </h2>
              {open && (
                <div className="problemRows arrive">
                  {lesson && !narrowed && (
                    <a className="problemLesson row" href={href(lesson)}>
                      <BookOpen size={17} />
                      New to this? Take the lesson “{lesson.title}” first.
                    </a>
                  )}
                  {rows.map((p) => (
                    <Row p={p} key={p.id} />
                  ))}
                </div>
              )}
            </section>
          )
        })
      )}
    </main>
  )
}
export function Problems({ rest = [], theme }) {
  const [id, mode] = rest
  const p = Object.hasOwn(problemById, id || '') ? problemById[id] : null
  const lost = !!id && id !== 'mixed' && !p
  useEffect(() => {
    if (lost) history.replaceState(null, '', '#problems')
  }, [lost])
  if (p) return <Problem p={p} mix={mode === 'mixed'} theme={theme} />
  return <List mix={id === 'mixed'} lost={lost} />
}
