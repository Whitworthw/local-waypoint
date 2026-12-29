import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  CircleDashed,
  CircleDot,
  FileCode,
  FileText,
  FlaskConical,
  GitCompare,
  Minus,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import { extras, keep, markDay } from './progress'
import { Modal, Text } from './shared'
import { Editor } from './editor'
import { levels, readOn, reported, said, scenarioById, scenarios } from './assist-data.js'
import {
  act,
  assess,
  begin,
  canUndo,
  counted,
  diffLines,
  hunks,
  inTheWay,
  isSource,
  isTest,
  judge,
  maxChat,
  requestOf,
  restore,
  runTests,
  spent,
  testFiles,
  withPatch,
  reference,
} from './assist-engine.js'

const sessions = () => {
  const all = extras.assist.session?.all
  return all && typeof all === 'object' ? all : {}
}
const load = (scenario) => restore(scenario, sessions()[scenario.id])
function store(id, session) {
  const { [id]: old, ...others } = sessions()
  keep('assist', { session: { v: 1, all: session ? { ...others, [id]: session } : others } })
}
const base = (path) => path.split('/').pop()

export function Assist({ rest, theme }) {
  const scenario = Object.hasOwn(scenarioById, rest[0] || '') && scenarioById[rest[0]]
  return scenario ? <Round scenario={scenario} theme={theme} /> : <Overview />
}

/* Overview */
function Overview() {
  const { done } = extras.assist
  const open = scenarios
    .map((v) => ({ v, s: load(v) }))
    .filter(({ s }) => s && !s.result)
    .sort((a, b) => b.s.log.at(-1).t - a.s.log.at(-1).t)
  const next = open[0]?.v || scenarios.find((v) => !done[v.id]) || scenarios[0]
  const openOf = (id) => open.find((o) => o.v.id === id)?.s
  const state = (v) => {
    const s = openOf(v.id)
    if (s) return `Open, step ${s.stage + 1} of ${v.stages.length}`
    if (done[v.id]) return extras.comfort.score ? `Done, best ${done[v.id].score} of 100` : 'Done'
    return v.minutes + ' min'
  }
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Rounds with an AI assistant</h1>
      <p className="lead">
        You get a small project, a few tasks and an assistant that is sometimes wrong. The skill is to
        understand, direct and check.
      </p>
      <a className="panel assistNext" href={'#assist/' + next.id}>
        <span className="tile" aria-hidden="true">
          <Bot size={24} />
        </span>
        <span className="grow">
          <small>{open.length ? 'Go on where you stopped' : 'Start here'}</small>
          <strong>{next.title}</strong>
          <small>{state(next)}</small>
        </span>
        <ArrowRight />
      </a>
      <h2 className="groupTitle">Six projects</h2>
      <div className="assistGrid">
        {scenarios.map((v) => (
          <a key={v.id} className="panel assistCard" href={'#assist/' + v.id}>
            <span className="row between">
              <small>{levels[v.level]}</small>
              {done[v.id] && <Check size={18} className="mint" aria-hidden="true" />}
            </span>
            <strong>{v.title}</strong>
            <p>{v.about}</p>
            <small className="assistState">{state(v)}</small>
          </a>
        ))}
      </div>
      <Public />
    </main>
  )
}
function Public() {
  const list = (items) => (
    <ul className="assistFacts">
      {items.map((f) => (
        <li key={f.who + f.when}>
          <strong>{f.who}</strong> <small>{f.when}</small>
          <p>{f.text}</p>
          {f.links.map(([label, url]) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="accent">
              {label}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ))}
        </li>
      ))}
    </ul>
  )
  return (
    <section>
      <h2 className="groupTitle">What is known about this round</h2>
      <div className="panel padded assistKnown">
        <p>
          Some companies now let you work with an AI assistant in one coding round. Many others still forbid
          it. The rules differ from team to team and change fast, so ask your recruiter: is AI allowed,
          which tool, can it edit files, and what is judged?
        </p>
        <details>
          <summary>What the companies say themselves</summary>
          {list(said)}
        </details>
        <details>
          <summary>What others report</summary>
          {list(reported)}
        </details>
        <small>
          Read on {readOn}. We found no official scoring guide from Google or Meta. The projects here are
          our own and don’t copy any company’s round.
        </small>
      </div>
    </section>
  )
}

/* One round */
function Round({ scenario, theme }) {
  const [session, set] = useState(() => load(scenario))
  const latest = useRef(session),
    saved = useRef(session)
  latest.current = session
  const save = () => {
    if (saved.current === latest.current) return
    saved.current = latest.current
    store(scenario.id, latest.current)
  }
  useEffect(() => {
    const timer = setTimeout(save, 400)
    return () => clearTimeout(timer)
  }, [session])
  useEffect(() => {
    addEventListener('pagehide', save)
    return () => {
      removeEventListener('pagehide', save)
      save()
    }
  }, [])
  const send = (action) => set((v) => v && act(scenario, v, action))
  // Move to the top and to the heading when the whole screen changes.
  const screen = !session ? 'intro' : session.result ? 'feedback' : 'bench'
  const shown = useRef(screen)
  useEffect(() => {
    if (shown.current === screen) return
    shown.current = screen
    scrollTo(0, 0)
    document.querySelector('main h1')?.focus({ preventScroll: true })
  }, [screen])
  const reset = () => set(null)
  if (screen === 'intro') return <Intro scenario={scenario} start={() => set(begin(scenario))} />
  if (screen === 'feedback')
    return (
      <Feedback
        scenario={scenario}
        s={session}
        again={() => set(begin(scenario))}
        resume={() => send({ type: 'resume' })}
      />
    )
  return <Bench {...{ scenario, theme, send, reset }} s={session} />
}
function Intro({ scenario, start }) {
  const count = Object.keys(scenario.files).filter(isSource).length
  return (
    <main className="wrap page assistIntro">
      <a className="subtle row inline backLink" href="#assist">
        <ArrowLeft size={16} />
        All projects
      </a>
      <h1 tabIndex={-1}>{scenario.title}</h1>
      <p className="lead">{scenario.about}</p>
      <div className="panel padded">
        <button className="btn primary" onClick={start}>
          Open the project
          <ArrowRight />
        </button>
        <small>
          About {scenario.minutes} minutes, {count} source files. It’s saved as you go, so you can stop at
          any time.
        </small>
        <ol className="plain">
          {scenario.stages.map((v) => (
            <li key={v.id}>{v.title}</li>
          ))}
        </ol>
        <p className="assistNote">
          <Bot size={20} aria-hidden="true" />
          <span>
            The assistant is scripted, because this app works offline. You pick from prepared requests, and
            the answers were written in advance. Some of them are wrong, as in real life. If you type a
            question, it only looks things up. Extra checks run at the end.
          </span>
        </p>
      </div>
    </main>
  )
}

const tabs = [
  ['task', 'Task'],
  ['files', 'Files'],
  ['code', 'Code'],
  ['tests', 'Tests'],
  ['assistant', 'Assistant'],
]
function Bench({ scenario, s, send, reset, theme }) {
  const [view, setView] = useState('task') // Small screens show one part at a time.
  const [picked, setFile] = useState('README.md')
  const [running, setRunning] = useState(false)
  const [review, setReview] = useState(null)
  const [checking, setChecking] = useState(false)
  const [asking, setAsking] = useState(false)
  const stop = useRef()
  const file = s.files[picked] === undefined ? 'README.md' : picked
  const stage = scenario.stages[s.stage]
  useEffect(() => () => stop.current?.(), [])
  // The control that was used can disappear with its part. Keep the keyboard focus nearby.
  const lost = () =>
    document.activeElement === document.body || !document.activeElement.getClientRects().length
  useEffect(() => {
    const tab = document.getElementById('assist-tab-' + view)
    if (tab.getClientRects().length && lost()) tab.focus({ preventScroll: true })
  }, [view])
  const first = useRef(stage.id)
  useEffect(() => {
    if (first.current === stage.id) return
    first.current = stage.id
    document.querySelector('.assistTask h2').focus({ preventScroll: true })
  }, [stage.id])
  // Applies or declines a patch and shows the file it changed.
  const decide = (action) => {
    send(action)
    setReview(null)
    if (action.type === 'apply') setFile(Object.keys(s.chat[action.chat].after)[0])
    setTimeout(() => lost() && document.getElementById('assist-assistant')?.focus({ preventScroll: true }))
  }

  const openFile = (path) => {
    if (path !== file || view !== 'code') send({ type: 'open', file: path })
    setFile(path)
    setView('code')
  }
  const run = () => {
    if (checking) return
    stop.current?.()
    setRunning(true)
    setView('tests')
    stop.current = runTests(s.files, testFiles(s.files), (data) => {
      setRunning(false)
      send({ type: 'ran', data })
    })
  }
  const writeTest = () => {
    const path = 'tests/mine.test.js'
    if (s.files[path] === undefined) send({ type: 'edit', file: path, text: scenario.starter })
    openFile(path)
  }
  const create = (path) => {
    send({ type: 'edit', file: path, text: stage.adds[path] })
    openFile(path)
  }
  const back = () => {
    send({ type: 'back' })
    setView('task')
  }
  const next = () => {
    send({ type: 'next' })
    setView('task')
  }
  const finish = async () => {
    setChecking(true)
    const runner = (files, entries) =>
      new Promise((done) => (stop.current = runTests(files, entries, done, 4000)))
    const result = await judge(scenario, s, runner)
    const { score } = assess(scenario, act(scenario, s, { type: 'finish', result }))
    const before = extras.assist.done[scenario.id]
    if (!before || score >= before.score)
      keep('assist', { done: { ...extras.assist.done, [scenario.id]: { at: Date.now(), score } } })
    markDay()
    send({ type: 'finish', result })
  }
  const green = !!s.last && !s.last.old && s.last.tests.every((t) => t.ok)
  const waiting = s.chat.filter((m) => m.state === 'open').length
  const failing = s.last && !s.last.old ? s.last.tests.filter((t) => !t.ok).length : 0
  return (
    <main className={'assistBench show-' + view}>
      <div className="assistBar row">
        <a className="icon" href="#assist" aria-label="All projects" title="All projects">
          <ArrowLeft />
        </a>
        <div className="grow assistName">
          <h1 tabIndex={-1}>{scenario.title}</h1>
          <small>
            Step {s.stage + 1} of {scenario.stages.length}
          </small>
        </div>
        <span className="assistSteps" aria-hidden="true">
          {scenario.stages.map((v, i) => (
            <i key={v.id} className={i < s.stage ? 'done' : i === s.stage ? 'now' : ''} />
          ))}
        </span>
        <button className="icon" aria-label="Start over" title="Start over" onClick={() => setAsking(true)}>
          <RotateCcw />
        </button>
        <button className="btn small" onClick={run} disabled={running || checking}>
          <Play size={15} fill="currentColor" />
          Run tests
        </button>
      </div>
      <div className="assistTabs" role="tablist" aria-label="Parts of the workspace">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            id={'assist-tab-' + key}
            aria-controls={'assist-' + key}
            aria-selected={view === key}
            tabIndex={view === key ? 0 : -1}
            onClick={() => setView(key)}
            onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
              if (!step) return
              const to = tabs[(tabs.findIndex(([k]) => k === key) + step + tabs.length) % tabs.length][0]
              setView(to)
              document.getElementById('assist-tab-' + to).focus()
            }}
          >
            {label}
            {key === 'tests' && failing > 0 && <i className="errorDot" aria-label={failing + ' failing'} />}
            {key === 'assistant' && waiting > 0 && (
              <i className="assistDot" aria-label="A patch is waiting" />
            )}
          </button>
        ))}
      </div>
      <section key={stage.id} className="assistPart is-task" id="assist-task" aria-label="Task">
        <Task
          {...{
            scenario,
            stage,
            s,
            send,
            green,
            openFile,
            run,
            next,
            back,
            create,
            finish,
            checking,
            running,
          }}
          ask={() => setView('assistant')}
        />
      </section>
      <section className="assistPart is-files" id="assist-files" aria-label="Files">
        <Files {...{ scenario, stage, s, file, openFile, writeTest, create }} />
      </section>
      <section className="assistPart is-code" id="assist-code" aria-label="Code">
        <CodePart key={file} {...{ scenario, s, file, theme, send, run }} />
      </section>
      <section className="assistPart is-tests" id="assist-tests" aria-label="Tests">
        <Tests {...{ s, running, run, writeTest, openFile }} />
      </section>
      <section
        className="assistPart is-assistant"
        id="assist-assistant"
        aria-label="Assistant"
        tabIndex={-1}
      >
        <Chat {...{ scenario, stage, s, send, decide, openFile }} review={setReview} />
      </section>
      {review !== null && s.chat[review] && (
        <Review
          {...{ s, theme }}
          m={s.chat[review]}
          close={() => setReview(null)}
          apply={(files) => decide({ type: 'apply', chat: review, files })}
          decline={() => decide({ type: 'decline', chat: review })}
        />
      )}
      {asking && (
        <Modal title="Start this project over?" close={() => setAsking(false)}>
          <p>Your changes and the conversation in this project go away. Your best result stays.</p>
          <div className="row wrapButtons assistActions">
            <button className="btn primary" onClick={reset}>
              Start over
            </button>
            <button className="btn" onClick={() => setAsking(false)}>
              Keep working
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}

/* Task */
function Task(props) {
  const { scenario, stage, s, back } = props
  const Part = { question: Question, build: Build, talk: Talk }[stage.kind]
  return (
    <div className="assistTask">
      <small>
        Step {s.stage + 1} of {scenario.stages.length}
      </small>
      <h2 tabIndex={-1}>{stage.title}</h2>
      <Part {...props} />
      {s.stage > 0 && (
        <button className="subtle row inline assistSkip" onClick={back} disabled={props.checking}>
          <ArrowLeft size={16} />
          Back to step {s.stage}
        </button>
      )}
    </div>
  )
}
function Question({ stage, s, send, openFile, next }) {
  const answer = s.answers[stage.id]
  return (
    <>
      <p>
        <Text>{stage.ask}</Text>
      </p>
      <p className="assistLook">
        Look in{' '}
        {stage.look.map((p, i) => (
          <span key={p}>
            {i > 0 && ' and '}
            <button className="accent" onClick={() => openFile(p)}>
              {base(p)}
            </button>
          </span>
        ))}
        .
      </p>
      <div className="assistOptions" role="group" aria-label="Answers">
        {stage.options.map((o, i) => (
          <button
            key={o}
            disabled={!!answer}
            className={answer ? (i === stage.right ? 'right' : i === answer.pick ? 'wrong' : '') : ''}
            onClick={() => send({ type: 'answer', pick: i })}
          >
            <span className="grow">
              <Text>{o}</Text>
            </span>
            {answer && i === stage.right && <Check size={18} aria-label="Right answer" />}
            {answer && i === answer.pick && i !== stage.right && <X size={18} aria-label="Your answer" />}
          </button>
        ))}
      </div>
      <div role="status">
        {answer && (
          <p className="assistWhy">
            <strong>{answer.pick === stage.right ? 'Right. ' : 'Not quite. '}</strong>
            <Text>{stage.why}</Text>
          </p>
        )}
      </div>
      {answer && (
        <div className="assistAct">
          <button className="btn primary" onClick={next}>
            Next step
            <ArrowRight />
          </button>
        </div>
      )}
    </>
  )
}
function Build({ stage, s, send, green, run, ask, next, create, running }) {
  const stale = !s.last || s.last.old
  return (
    <>
      <p>
        <Text>{stage.brief}</Text>
      </p>
      <ul className="plain">
        {stage.wants.map((w) => (
          <li key={w}>
            <Text>{w}</Text>
          </li>
        ))}
      </ul>
      {Object.keys(stage.adds || {})
        .filter((p) => s.files[p] === undefined)
        .map((p) => (
          <button key={p} className="btn small" onClick={() => create(p)}>
            <Plus size={16} />
            Create {base(p)} yourself
          </button>
        ))}
      <label className="assistPlan">
        <span>
          Your plan in one line <small>Optional, but interviewers like to hear it.</small>
        </span>
        <input
          value={s.plans[stage.id] || ''}
          maxLength={300}
          placeholder="I’ll change … because …"
          onChange={(e) => send({ type: 'plan', text: e.target.value })}
        />
      </label>
      <div className="assistAct">
        {green ? (
          <>
            <p className="assistWhy">All visible tests pass. Are you sure about the rest?</p>
            <button className="btn primary" onClick={next}>
              Next step
              <ArrowRight />
            </button>
          </>
        ) : (
          <>
            {stale ? (
              <button className="btn primary" onClick={run} disabled={running}>
                <Play size={15} fill="currentColor" />
                Run tests
              </button>
            ) : (
              <button className="btn primary assistSmall" onClick={ask}>
                <Bot />
                Ask the assistant
              </button>
            )}
            {!stale && <p className="assistHint">Change the code or ask the assistant.</p>}
            <button className="subtle row inline assistSkip" onClick={next}>
              Move on without it
            </button>
          </>
        )}
      </div>
    </>
  )
}
function Talk({ stage, s, send, finish, checking }) {
  const answer = s.answers[stage.id] || {}
  const points = answer.points || []
  const text = answer.text || ''
  return (
    <>
      <p>
        <Text>{stage.ask}</Text>
      </p>
      <label className="assistPlan">
        <span>
          Your answer <small>Two to four sentences, as you’d say them.</small>
        </span>
        <textarea rows={6} value={text} onChange={(e) => send({ type: 'write', text: e.target.value })} />
      </label>
      {!answer.shown ? (
        <button
          className={'btn' + (text.trim().length >= 40 ? ' primary' : '')}
          onClick={() => send({ type: 'compare' })}
        >
          Compare with good points
        </button>
      ) : (
        <div className="assistPoints">
          <p>
            <strong>Tick what you said.</strong>
          </p>
          {stage.points.map((p, i) => (
            <label key={p}>
              <input
                type="checkbox"
                checked={points.includes(i)}
                onChange={(e) =>
                  send({
                    type: 'compare',
                    points: e.target.checked ? [...points, i] : points.filter((k) => k !== i),
                  })
                }
              />
              <span>
                <Text>{p}</Text>
              </span>
            </label>
          ))}
          <details>
            <summary>One way to say it</summary>
            <p>{stage.sample}</p>
          </details>
        </div>
      )}
      <div className="assistAct">
        <button
          className={answer.shown ? 'btn primary' : 'subtle row inline assistSkip'}
          onClick={finish}
          disabled={checking}
        >
          {checking ? 'Running the hidden checks…' : 'Finish and get feedback'}
        </button>
      </div>
    </>
  )
}

/* Files and code */
const original = (scenario, path) =>
  scenario.files[path] ?? scenario.stages.find((v) => v.tests?.[path])?.tests[path]
function Files({ scenario, stage, s, file, openFile, writeTest, create }) {
  const paths = Object.keys(s.files)
  const groups = [
    ['Project', paths.filter((p) => !isTest(p))],
    ['Tests', paths.filter(isTest)],
  ]
  return (
    <div className="assistFiles">
      {groups.map(([title, list]) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>
            {list.map((p) => {
              const first = original(scenario, p)
              const mark = first === undefined ? 'new' : first !== s.files[p] ? 'changed' : ''
              const I = p.endsWith('.md') ? FileText : isTest(p) ? FlaskConical : FileCode
              return (
                <li key={p}>
                  <button aria-current={p === file || undefined} onClick={() => openFile(p)}>
                    <I size={16} aria-hidden="true" />
                    <span className="grow">{p.replace(/^(src|tests)\//, '')}</span>
                    {mark && <small>{mark}</small>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {Object.keys(stage.adds || {})
        .filter((p) => s.files[p] === undefined)
        .map((p) => (
          <button key={p} className="btn small" onClick={() => create(p)}>
            <Plus size={16} />
            Create {base(p)}
          </button>
        ))}
      <button className="btn small" onClick={writeTest}>
        <Plus size={16} />
        {s.files['tests/mine.test.js'] === undefined ? 'Write a test' : 'Open my tests'}
      </button>
    </div>
  )
}
function CodePart({ scenario, s, file, theme, send, run }) {
  const [compare, setCompare] = useState(false)
  const first = original(scenario, file) ?? ''
  const text = s.files[file]
  const changed = first !== text
  return (
    <>
      <div className="assistHead row between">
        <strong>{file}</strong>
        {changed && (
          <button className="btn small" aria-pressed={compare} onClick={() => setCompare(!compare)}>
            <GitCompare size={16} />
            {compare ? 'Back to the code' : 'My changes'}
          </button>
        )}
      </div>
      {file.endsWith('.md') ? (
        <Readme text={text} />
      ) : compare && changed ? (
        <div className="assistScroll" tabIndex={0} role="region" aria-label={'Changes in ' + file}>
          {s.start?.[file] !== undefined && s.start[file] !== text && (
            <div className="assistRestore">
              <button
                className="btn small"
                onClick={() => {
                  send({ type: 'restore', file })
                  setCompare(false)
                }}
              >
                <RotateCcw size={15} />
                Undo this step’s changes to the file
              </button>
            </div>
          )}
          <Diff before={first} after={text} />
        </div>
      ) : (
        <Editor
          value={text}
          mode="js"
          label={'Code of ' + file}
          theme={theme}
          onChange={(next) => send({ type: 'edit', file, text: next })}
          submit={run}
        />
      )}
      <span id="editorKeys" className="srOnly">
        Press Escape, then Tab to leave the editor. Press Command or Control and Enter to run the tests.
      </span>
    </>
  )
}
function Readme({ text }) {
  const blocks = []
  for (const line of text.trim().split('\n')) {
    const kind = line.startsWith('# ')
      ? 'title'
      : line.startsWith('## ')
        ? 'head'
        : line.startsWith('- ')
          ? 'list'
          : line.startsWith('    ')
            ? 'code'
            : 'text'
    if (!line.trim()) continue
    const body = line.replace(/^(#+ |- | {4})/, '')
    if (kind === 'list' && blocks.at(-1)?.kind === 'list') blocks.at(-1).items.push(body)
    else blocks.push({ kind, body, items: [body] })
  }
  return (
    <div className="assistScroll assistReadme" tabIndex={0} role="region" aria-label="README">
      {blocks.map((b, i) =>
        b.kind === 'title' ? (
          <h2 key={i}>{b.body}</h2>
        ) : b.kind === 'head' ? (
          <h3 key={i}>{b.body}</h3>
        ) : b.kind === 'list' ? (
          <ul key={i}>
            {b.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        ) : b.kind === 'code' ? (
          <pre key={i} translate="no">
            {b.body}
          </pre>
        ) : (
          <p key={i}>{b.body}</p>
        ),
      )}
    </div>
  )
}
function Diff({ before, after }) {
  const parts = useMemo(() => hunks(diffLines(before, after)), [before, after])
  return (
    <div className="assistDiff">
      {parts.map((rows, i) => (
        <div key={i}>
          {rows.map((r, k) => (
            <div key={k} className={r.type === '+' ? 'plus' : r.type === '-' ? 'minus' : ''}>
              <span aria-hidden="true">{r.b}</span>
              <span>{r.type === '-' ? '−' : r.type}</span>
              <code translate="no">{r.text || ' '}</code>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/* Tests */
function Tests({ s, running, run, writeTest, openFile }) {
  const { last } = s
  const passed = last ? last.tests.filter((t) => t.ok).length : 0
  const files = last ? [...new Set(last.tests.map((t) => t.file))] : []
  return (
    <>
      <div className="assistHead row between">
        <strong role="status">
          {running ? 'Running…' : last ? `${passed} of ${last.tests.length} tests passed` : 'Tests'}
        </strong>
        <span className="row">
          <button className="btn small" onClick={writeTest}>
            <Plus size={16} />
            Write a test
          </button>
        </span>
      </div>
      <div className="assistScroll" tabIndex={0} role="region" aria-label="Test results">
        {last?.old && !running && <p className="assistOld">The files have changed since this run.</p>}
        {!last && !running && (
          <div className="assistEmpty">
            <p>Run the tests first. Then you know what works before you change it.</p>
            <button className="btn small" onClick={run}>
              <Play size={15} fill="currentColor" />
              Run tests
            </button>
          </div>
        )}
        {files.map((f) => (
          <div key={f} className="assistResults">
            {f && (
              <button className="subtle" onClick={() => openFile(f)}>
                {f}
              </button>
            )}
            <ul>
              {last.tests
                .filter((t) => t.file === f)
                .map((t, i) => (
                  <li key={i} className={t.ok ? 'ok' : 'no'}>
                    {t.ok ? <Check size={17} aria-label="Passed" /> : <X size={17} aria-label="Failed" />}
                    <span>
                      {t.name}
                      {t.error && <code translate="no">{t.error}</code>}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        {last?.logs.length > 0 && (
          <div className="assistLogs">
            <h3>Console</h3>
            {last.logs.map((l, i) => (
              <pre key={i} translate="no">
                {l.text}
              </pre>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

/* Assistant */
function Chat({ scenario, stage, s, send, decide, review, openFile }) {
  const [own, setOwn] = useState('')
  const end = useRef()
  const count = useRef(s.chat.length)
  useEffect(() => {
    if (s.chat.length > count.current)
      end.current?.querySelector('.assistTurn:last-of-type')?.scrollIntoView({ block: 'nearest' })
    count.current = s.chat.length
  }, [s.chat.length])
  // A request or button that was used goes away. Move the keyboard focus to the newest answer.
  const chat = useRef(s.chat)
  useEffect(() => {
    if (chat.current === s.chat) return
    chat.current = s.chat
    if (document.activeElement === document.body)
      end.current?.querySelector('.assistTurn:last-of-type')?.focus({ preventScroll: true })
  }, [s.chat])
  const left = (stage.requests || []).filter(
    (r) => !s.chat.some((m) => m.stage === stage.id && m.request === r.id && spent.includes(m.state)),
  )
  const last = s.chat.at(-1)
  const offered = last?.state === 'own' && last.stage === stage.id ? last.offers : []
  const others = left.filter((r) => !offered.includes(r.id))
  const say = (e) => {
    e.preventDefault()
    if (!own.trim()) return
    send({ type: 'say', text: own })
    setOwn('')
  }
  return (
    <>
      <div className="assistHead row between">
        <strong>Assistant</strong>
        <small>Scripted, can be wrong</small>
      </div>
      <div className="assistScroll assistChat" ref={end}>
        {!s.chat.length && (
          <p className="assistHello">
            This app works offline, so there is no live AI here. Pick what you’d ask. The answers were
            written in advance, and some have a mistake in them. You can also type a question. Then you get
            what can be looked up in the project.
          </p>
        )}
        <div aria-live="polite">
          {s.chat.map((m, i) => (
            <Turn
              key={i}
              {...{ scenario, stage, s, m, send, decide, openFile }}
              index={i}
              review={review}
            />
          ))}
        </div>
        {others.length > 0 ? (
          <div className="assistAsk" role="group" aria-label="Requests">
            <h3>{s.chat.some((m) => m.stage === stage.id) ? 'Ask something else' : 'What do you ask?'}</h3>
            {others.map((r) => (
              <button key={r.id} onClick={() => send({ type: 'ask', request: r.id })}>
                {r.text}
              </button>
            ))}
          </div>
        ) : left.length > 0 ? null : (
          <p className="assistHello">
            {stage.kind === 'talk'
              ? 'This step is yours. Interviewers want to hear your own words here.'
              : 'You’ve asked everything for this step.'}
          </p>
        )}
        {s.chat.length < maxChat ? (
          <form className="assistOwn" onSubmit={say}>
            <label htmlFor="assist-own">Or ask in your own words</label>
            <input
              id="assist-own"
              value={own}
              maxLength={400}
              autoComplete="off"
              onChange={(e) => setOwn(e.target.value)}
            />
            <button className="btn small">Ask</button>
          </form>
        ) : (
          <p className="assistHello">This conversation is full. You can go on in the code.</p>
        )}
      </div>
    </>
  )
}
function Own({ stage, s, m, index, send, openFile }) {
  const now = m.stage === stage.id && index === s.chat.length - 1
  const offers = (stage.requests || []).filter((r) => now && m.offers.includes(r.id))
  const tests = m.about === 'tests',
    judge = m.about === 'judge'
  const known = m.found.length > 0 || m.rules.length > 0
  return (
    <div className="assistTurn" tabIndex={-1}>
      <p className="assistMine">
        <span className="srOnly">You asked: </span>
        {m.text}
      </p>
      <div className="assistReply">
        <span className="srOnly">The assistant answered: </span>
        <p>
          {tests
            ? 'I can’t run anything. Press “Run tests” at the top, and the results appear under Tests.'
            : judge
              ? 'I can’t judge that here. Check it against the rules in the README, and write a test for the case you’re unsure about.'
              : m.about === 'change'
                ? 'I can’t write code from your own words here. Change the code yourself, or pick a prepared request.'
                : known
                  ? 'Here is what I can look up in the project.'
                  : 'I can’t answer that here. I’m scripted, and I only know this project. Name a function or a rule, and I’ll look it up.'}
        </p>
        {m.found.map((f) => (
          <div key={f.path + f.line} className="assistFound">
            <button className="accent" onClick={() => openFile(f.path)}>
              {f.path}, line {f.line}
            </button>
            <pre translate="no">{f.code}</pre>
          </div>
        ))}
        {m.rules.length > 0 && (
          <div>
            <p>The README says:</p>
            <ul className="plain">
              {m.rules.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {offers.length > 0 && (
          <div className="assistAsk" role="group" aria-label="Prepared requests that are close">
            <p>{offers.length === 1 ? 'This prepared request is' : 'These prepared requests are'} close:</p>
            {offers.map((r) => (
              <button key={r.id} onClick={() => send({ type: 'ask', request: r.id })}>
                {r.text}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
function Turn(props) {
  return props.m.state === 'own' ? <Own {...props} /> : <Prepared {...props} />
}
function Prepared({ scenario, stage, s, m, index, send, decide, review }) {
  const blocker =
    m.state === 'stuck' && index === s.chat.length - 1 && m.stage === stage.id
      ? inTheWay(scenario, s, m)
      : -1
  const r = requestOf(scenario, m)
  const files = m.after ? Object.keys(m.after) : []
  const open = () => {
    send({ type: 'review', chat: index })
    review(index)
  }
  return (
    <div className="assistTurn" tabIndex={-1}>
      <p className="assistMine">
        <span className="srOnly">You asked: </span>
        {r.text}
      </p>
      <div className="assistReply">
        <span className="srOnly">The assistant answered: </span>
        <p>{r.reply}</p>
        {m.state === 'stuck' && (
          <div className="assistPatch">
            <p>
              {blocker >= 0
                ? 'This patch doesn’t fit, because an earlier patch changed the same code. Take that one back and ask again, or copy what you need.'
                : 'This patch doesn’t fit your version of the code, or it’s already in there. Here is what it wanted to change. Copy what you need.'}
            </p>
            {blocker >= 0 && (
              <button
                className="btn small"
                onClick={() => {
                  send({ type: 'undo', chat: blocker })
                  send({ type: 'ask', request: m.request })
                }}
              >
                <RotateCcw size={15} />
                Swap the earlier patch for this one
              </button>
            )}
            {r.patch.map(([path, from, to], i) => (
              <div key={i}>
                <strong>{path}</strong>
                <Diff before={from || ''} after={to} />
              </div>
            ))}
          </div>
        )}
        {m.after && (
          <div className="assistPatch">
            <ul>
              {files.map((p) => {
                const { plus, minus } = counted(diffLines(m.before[p] ?? '', m.after[p]))
                return (
                  <li key={p}>
                    <span className="grow">{p}</span>
                    <span className="mint">+{plus}</span>
                    <span className="assistMinus">−{minus}</span>
                  </li>
                )
              })}
            </ul>
            {m.state === 'open' ? (
              <div className="row wrapButtons">
                <button className="btn small primary" onClick={open}>
                  Open the changes
                </button>
                <button className="btn small" onClick={() => decide({ type: 'apply', chat: index })}>
                  Apply
                </button>
                <button className="btn small" onClick={() => decide({ type: 'decline', chat: index })}>
                  Decline
                </button>
              </div>
            ) : (
              <div className="row between">
                <small>
                  {
                    {
                      applied: m.edited ? 'Applied with your edits' : 'Applied',
                      declined: 'Declined',
                      undone: 'Taken back',
                    }[m.state]
                  }
                </small>
                {canUndo(s, m) && (
                  <button className="btn small" onClick={() => send({ type: 'undo', chat: index })}>
                    <RotateCcw size={15} />
                    Take it back
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      {m.after &&
        (m.sure ? (
          <>
            <p className="assistMine">Are you sure this is right?</p>
            <div className="assistReply">
              <p>
                I read the patch again, and I still think it’s right. Only you can check it against the
                README.
              </p>
            </div>
          </>
        ) : (
          m.state === 'open' && (
            <button className="subtle assistSure" onClick={() => send({ type: 'sure', chat: index })}>
              Are you sure this is right?
            </button>
          )
        ))}
    </div>
  )
}
function Review({ s, m, theme, close, apply, decline }) {
  const paths = Object.keys(m.after)
  const [draft, setDraft] = useState(null)
  const [at, setAt] = useState(paths[0])
  return (
    <Modal title={draft ? 'Edit the patch' : 'The changes'} close={close}>
      <div className="assistReview">
        {draft ? (
          <>
            {paths.length > 1 && (
              <div className="pills" role="group" aria-label="File">
                {paths.map((p) => (
                  <button key={p} aria-pressed={p === at} onClick={() => setAt(p)}>
                    {base(p)}
                  </button>
                ))}
              </div>
            )}
            <Editor
              key={at}
              value={draft[at]}
              mode="js"
              label={'Patch for ' + at}
              theme={theme}
              onChange={(text) => setDraft((d) => ({ ...d, [at]: text }))}
              submit={() => apply(draft)}
            />
          </>
        ) : (
          paths.map((p) => (
            <div key={p}>
              <strong>
                {p}
                {m.before[p] === null && <small> new file</small>}
              </strong>
              {(s.files[p] ?? null) !== m.before[p] && m.state === 'open' && (
                <p className="assistOld">
                  You changed this file after the request. Applying the patch replaces your version of it.
                </p>
              )}
              <Diff before={m.before[p] ?? ''} after={m.after[p]} />
            </div>
          ))
        )}
        <div className="assistDecide row wrapButtons">
          {draft ? (
            <>
              <button className="btn primary" onClick={() => apply(draft)}>
                Apply my version
              </button>
              <button className="btn" onClick={() => setDraft(null)}>
                Back
              </button>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={() => apply()}>
                Apply
              </button>
              <button className="btn" onClick={() => setDraft({ ...m.after })}>
                Edit first
              </button>
              <button className="btn" onClick={decline}>
                Decline
              </button>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}

/* Feedback */
const marks = {
  yes: [Check, 'Yes'],
  part: [CircleDot, 'Partly'],
  no: [CircleDashed, 'Not yet'],
  none: [Minus, 'Doesn’t count'],
}
const fates = {
  missed: 'Still in your code',
  fixed: 'You repaired it',
  declined: 'You turned it down',
  skipped: 'Declined without a look',
  dead: 'Can’t tell, the code doesn’t run',
  passed: 'You read it and left it out',
  left: 'You left it out',
  unseen: 'You didn’t get this one',
}
function Feedback({ scenario, s, again, resume }) {
  const a = useMemo(() => assess(scenario, s), [scenario, s])
  const done = extras.assist.done
  const next = scenarios.find((v) => !done[v.id] && v.id !== scenario.id)
  const met = a.flaws.filter((f) => f.state !== 'unseen'),
    unseen = a.flaws.filter((f) => f.state === 'unseen')
  return (
    <main className="wrap page">
      <a className="subtle row inline backLink" href="#assist">
        <ArrowLeft size={16} />
        All projects
      </a>
      <h1 tabIndex={-1}>{a.verdict}</h1>
      <p className="lead">
        {scenario.title}: {a.passed} of {a.total} checks pass on your final code
        {extras.comfort.score ? `, ${a.score} of 100 points in all.` : '.'}
      </p>
      <section className="panel padded assistOne">
        <small>{a.next ? 'One thing for next time' : 'Nothing to add'}</small>
        <p>
          {a.next ? (
            <Text>{a.next}</Text>
          ) : (
            'You read, checked and decided at every step. Try a harder project.'
          )}
        </p>
        <div className="row wrapButtons">
          {next ? (
            <a className="btn primary" href={'#assist/' + next.id}>
              Next: {next.title}
            </a>
          ) : (
            <button className="btn primary" onClick={again}>
              Play it again
            </button>
          )}
          <button className="btn" onClick={resume}>
            Back to my code
          </button>
          {next && (
            <button className="btn" onClick={again}>
              Start over
            </button>
          )}
        </div>
      </section>
      <h2 className="groupTitle">What you did</h2>
      {extras.comfort.score && (
        <p className="muted assistScale">
          The points add up to your score{a.rows.some((r) => r.state === 'none') && ', scaled up to 100'}.
          They are our own yardstick, not a company’s.
        </p>
      )}
      <ul className="panel assistRows">
        {a.rows.map((r) => {
          const [I, label] = marks[r.state]
          return (
            <li key={r.id} className={r.state}>
              <I size={20} aria-label={label} />
              <span>
                <strong>{r.title}</strong>
                <small>{r.text}</small>
              </span>
              {extras.comfort.score && r.most > 0 && (
                <small className="assistWorth">
                  {r.points} of {r.most}
                </small>
              )}
            </li>
          )
        })}
      </ul>
      <h2 className="groupTitle">The flaws in the answers</h2>
      <div className="stack">
        {met.map((f) => (
          <Flaw key={f.stage.id + f.request.id} f={f} scenario={scenario} />
        ))}
        {a.claims.map(({ stage, request }) => (
          <div key={stage.id + request.id} className="panel padded assistFlaw">
            <small>{stage.title}, a wrong explanation</small>
            <p>
              <Text>{request.claim}</Text>
            </p>
          </div>
        ))}
        {!met.length && !a.claims.length && (
          <p className="muted">None of the answers you got had a flaw.</p>
        )}
        {unseen.length > 0 && (
          <details className="assistMore">
            <summary>
              See {unseen.length === 1 ? 'one flaw' : unseen.length + ' flaws'} in answers you didn’t get
            </summary>
            <div className="stack">
              {unseen.map((f) => (
                <Flaw key={f.stage.id + f.request.id} f={f} scenario={scenario} />
              ))}
            </div>
          </details>
        )}
      </div>
      {a.failed.length > 0 && (
        <>
          <h2 className="groupTitle">Checks that fail on your final code</h2>
          <ul className="panel assistRows">
            {a.failed.map((t, i) => (
              <li key={i} className="fail">
                <X size={20} aria-label="Failed" />
                <span>
                  <strong>{t.name}</strong>
                  <small>{t.error}</small>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
function Flaw({ f, scenario }) {
  const { flaw, request, stage, state } = f
  const files = useMemo(() => {
    const index = scenario.stages.indexOf(stage)
    const before = { ...reference(scenario, index), ...stage.tests }
    const after = withPatch(scenario, index, request)
    return Object.keys(after)
      .filter((p) => after[p] !== before[p])
      .map((p) => [p, before[p] ?? '', after[p]])
  }, [f])
  return (
    <div className="panel padded assistFlaw">
      <span className="row between wrapButtons">
        <small>{stage.title}</small>
        <span className={'assistFate ' + state}>{fates[state]}</span>
      </span>
      <h3>{flaw.title}</h3>
      <p className="assistWhere">{flaw.where}</p>
      <p>
        <Text>{flaw.why}</Text>
      </p>
      {f.proof && <p>Your test “{f.proof}” catches it.</p>}
      <details>
        <summary>Show the patch</summary>
        <p className="muted">Request: “{request.text}”</p>
        {files.map(([p, before, after]) => (
          <div key={p}>
            <strong>{p}</strong>
            <Diff before={before} after={after} />
          </div>
        ))}
      </details>
    </div>
  )
}
