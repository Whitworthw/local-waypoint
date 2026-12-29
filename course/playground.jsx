import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Copy, Download, Eraser, Lightbulb, Play, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { download, extras, keep, lessonById, markDay, put, records } from './progress'
import { Modal } from './shared'
import { Editor } from './editor'
import { exported, runPen } from './pen.js'
import { ideas, templates } from './pens.js'

const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => (n % 36).toString(36)).join('')
const kinds = { web: 'HTML, CSS, JS', react: 'React', ts: 'TypeScript' }
const alive = () => extras.playground.pens.filter((p) => !p.gone)
function savePen(pen, open = pen.id) {
  const pens = extras.playground.pens.filter((p) => p.id !== pen.id)
  keep('playground', { pens: [{ ...pen, at: Date.now() }, ...pens], open })
}
function create(template) {
  const { name, kind, html, css, js } = template
  const pen = { id: newId(), name, kind, html, css, js, at: Date.now() }
  savePen(pen)
  return pen
}
// Start from what someone typed in a lesson, or from its starting code.
function fromLesson(id) {
  const l = lessonById[id]
  if (!l || !['js', 'react', 'html'].includes(l.mode) || l.sql) return null
  const code = records[l.id].draft ?? l.starter
  const base = { name: l.title.slice(0, 60), html: '', css: '', js: '' }
  if (l.mode === 'html') return { ...base, kind: 'web', html: code }
  if (l.mode === 'react') return { ...base, kind: 'react', js: code }
  const show = /\bresult\b/.test(code) && !/console\.log/.test(code)
  return { ...base, kind: 'ts', js: code + (show ? '\n\nconsole.log(await result)\n' : '\n') }
}
const go = (id) => history.replaceState(null, '', '#playground/' + id)

export function Playground({ id, from, theme }) {
  const [pen, setPen] = useState(() => {
    if (id === 'new')
      return create(fromLesson(from) || templates.find((t) => t.id === from) || templates[0])
    const list = alive()
    return list.find((p) => p.id === (id || extras.playground.open)) || list[0] || create(templates[0])
  })
  useEffect(() => go(pen.id), [pen.id])
  return <Bench key={pen.id} first={pen} theme={theme} show={setPen} />
}
function Bench({ first, theme, show }) {
  const [pen, set] = useState(first)
  const [logs, setLogs] = useState([])
  const [tab, setTab] = useState('js')
  const [view, setView] = useState('code') // Phones show the code or the result.
  const [auto, setAuto] = useState(true)
  const [list, setList] = useState(false)
  const [note, setNote] = useState('')
  const frame = useRef(),
    session = useRef(),
    latest = useRef(pen),
    saved = useRef(pen),
    end = useRef()
  latest.current = pen
  const files =
    pen.kind === 'web'
      ? [
          ['html', 'HTML'],
          ['css', 'CSS'],
          ['js', 'JS'],
        ]
      : pen.kind === 'react'
        ? [
            ['js', 'App'],
            ['css', 'CSS'],
            ['html', 'HTML'],
          ]
        : [
            ['js', 'TypeScript'],
            ['html', 'HTML'],
            ['css', 'CSS'],
          ]

  function start() {
    session.current?.stop()
    setLogs([])
    session.current = runPen(frame.current, latest.current, ({ type, text }) => {
      if (type === 'ready') return
      if (type === 'clear') return setLogs([])
      setLogs((all) => [...all.slice(-299), { type, text, n: (all.at(-1)?.n ?? 0) + 1 }])
    })
  }
  function store() {
    if (saved.current === latest.current) return
    saved.current = latest.current
    savePen(latest.current)
  }
  useEffect(() => {
    if (!auto) return
    const timer = setTimeout(start, pen === first ? 0 : 550)
    return () => clearTimeout(timer)
  }, [pen.html, pen.css, pen.js, auto])
  useEffect(() => {
    const timer = setTimeout(store, 400)
    return () => clearTimeout(timer)
  }, [pen])
  useEffect(() => {
    addEventListener('pagehide', store)
    return () => {
      removeEventListener('pagehide', store)
      store()
      session.current?.stop()
    }
  }, [])
  useEffect(() => {
    end.current?.scrollTo(0, end.current.scrollHeight)
  }, [logs])
  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(''), 2500)
    return () => clearTimeout(timer)
  }, [note])

  const edit = (patch) => set((p) => ({ ...p, ...patch }))
  const errors = logs.filter((l) => l.type === 'error').length
  const phone = (to) => {
    setView(to)
    if (to === 'result' && !auto) start()
  }
  const save = () => {
    try {
      download(
        (pen.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'pen') + '.html',
        exported(pen),
        'text/html',
      )
    } catch (e) {
      setNote('Fix the error first: ' + e.message)
    }
  }
  return (
    <main className={'bench show-' + view}>
      <div className="benchBar row">
        <h1 tabIndex={-1} className="srOnly">
          Playground
        </h1>
        <button className="btn small" onClick={() => setList(true)} aria-haspopup="dialog">
          Pens
          <ChevronDown size={16} />
        </button>
        <input
          className="penName grow"
          aria-label="Pen name"
          value={pen.name}
          maxLength={60}
          onChange={(e) => edit({ name: e.target.value })}
        />
        <label className="autoRun row">
          <input type="checkbox" role="switch" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          Auto-run
        </label>
        <button className="icon wide" aria-label="Download as HTML" title="Download as HTML" onClick={save}>
          <Download size={18} />
        </button>
        <button
          className="btn small primary"
          onClick={() => {
            start()
            phone('result')
            markDay()
          }}
        >
          <Play size={15} fill="currentColor" />
          Run
        </button>
      </div>
      <div className="benchTabs row" role="tablist" aria-label="Files">
        {files.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key && view === 'code'}
            data-file={tab === key || undefined}
            onClick={() => {
              setTab(key)
              setView('code')
            }}
          >
            {label}
          </button>
        ))}
        <span className="grow" />
        <button
          role="tab"
          className="phoneOnly"
          aria-selected={view === 'result'}
          onClick={() => phone('result')}
        >
          Result
          {errors > 0 && <i className="errorDot" aria-label={errors + ' errors'} />}
        </button>
      </div>
      <section className="benchCode" aria-label="Code">
        <Editor
          key={tab}
          value={pen[tab]}
          mode={tab === 'js' ? (pen.kind === 'web' ? 'js' : pen.kind === 'react' ? 'react' : 'ts') : tab}
          label={files.find(([k]) => k === tab)[1] + ' code'}
          theme={theme}
          onChange={(text) => edit({ [tab]: text })}
          submit={start}
        />
        <span id="editorKeys" className="srOnly">
          Press Escape, then Tab to leave the editor. Press Command or Control and Enter to run.
        </span>
      </section>
      <section className="benchOut" aria-label="Result">
        <iframe
          ref={frame}
          title="Pen result"
          sandbox="allow-scripts"
          className={pen.kind === 'ts' && !pen.html ? 'small' : ''}
        />
        <div className="console">
          <div className="consoleHead row between">
            <strong>Console</strong>
            <span className="row">
              <button className="icon" aria-label="Clear console" onClick={() => setLogs([])}>
                <Eraser size={16} />
              </button>
              <button className="icon" aria-label="Run again" onClick={start}>
                <RotateCcw size={16} />
              </button>
            </span>
          </div>
          <div className="consoleLines" ref={end} role="log" aria-label="Console output" tabIndex={0}>
            {logs.map((l) => (
              <pre key={l.n} translate="no" className={l.type}>
                {l.text}
              </pre>
            ))}
            {!logs.length && <p className="muted">console.log(…) shows up here.</p>}
          </div>
          <Ask
            run={(code) => {
              setLogs((all) => [...all, { type: 'ask', text: code, n: (all.at(-1)?.n ?? 0) + 1 }])
              session.current?.ask(code)
            }}
          />
        </div>
      </section>
      {note && (
        <p className="toast" role="status">
          {note}
        </p>
      )}
      {list && <Pens pen={pen} close={() => setList(false)} store={store} show={show} />}
    </main>
  )
}
function Ask({ run }) {
  const [text, set] = useState('')
  const past = useRef([]),
    at = useRef(0)
  return (
    <form
      className="ask1 row"
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        past.current.push(text)
        at.current = past.current.length
        run(text)
        set('')
      }}
    >
      <span aria-hidden="true">›</span>
      <input
        aria-label="Run a line of code"
        placeholder="Try a line, such as 2 ** 10"
        value={text}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]
          if (!step) return
          e.preventDefault()
          at.current = Math.min(past.current.length, Math.max(0, at.current + step))
          set(past.current[at.current] || '')
        }}
      />
    </form>
  )
}
function Pens({ pen, close, store, show }) {
  const [, tick] = useState(0)
  const [removed, setRemoved] = useState(null)
  const idea = useMemo(() => ideas[Math.floor(Math.random() * ideas.length)], [])
  const open = (next) => {
    store()
    close()
    if (next.id !== pen.id) {
      keep('playground', { open: next.id })
      show(next)
    }
  }
  const list = alive()
  return (
    <Modal title="Your pens" close={close}>
      <div className="penList">
        {list.map((p) => (
          <div className="row" key={p.id}>
            <button
              className="grow penRow"
              aria-current={p.id === pen.id || undefined}
              onClick={() => open(p)}
            >
              <strong>{p.name || 'Untitled'}</strong>
              <small>
                {kinds[p.kind]} ·{' '}
                {new Date(p.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </small>
            </button>
            <button
              className="icon"
              aria-label={'Duplicate ' + p.name}
              title="Duplicate"
              onClick={() => {
                store()
                const source = alive().find((q) => q.id === p.id)
                open(create({ ...source, name: (source.name + ' copy').slice(0, 60) }))
              }}
            >
              <Copy size={16} />
            </button>
            {p.id !== pen.id && (
              <button
                className="icon"
                aria-label={'Delete ' + p.name}
                title="Delete"
                onClick={() => {
                  // Keep a marker, so an older copy in another tab or backup can’t bring it back.
                  put('playground', {
                    ...extras.playground,
                    pens: extras.playground.pens.map((q) =>
                      q.id === p.id ? { ...q, gone: true, at: Date.now() } : q,
                    ),
                  })
                  setRemoved(p)
                  tick((n) => n + 1)
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      {removed && (
        <p className="row between undo" role="status">
          <span>Deleted “{removed.name}”.</span>
          <button
            className="btn small"
            onClick={() => {
              savePen({ ...removed, gone: false }, pen.id)
              setRemoved(null)
            }}
          >
            Undo
          </button>
        </p>
      )}
      <h3>Start a new one</h3>
      <div className="templates">
        {templates.map((t) => (
          <button key={t.id} className="btn" onClick={() => open(create(t))}>
            <Plus size={16} />
            <span>
              {t.name}
              <small>{t.about}</small>
            </span>
          </button>
        ))}
      </div>
      <button
        className="idea1 row"
        onClick={() => {
          const t = templates.find((v) => v.id === idea[1])
          open(create({ ...t, name: idea[0].slice(0, 60) }))
        }}
      >
        <Lightbulb size={19} className="accent" />
        <span className="grow">
          <strong>No idea what to build?</strong>
          <small>{idea[0]}</small>
        </span>
      </button>
    </Modal>
  )
}
