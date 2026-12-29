import { TutorSetup } from './tutor-setup'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  XCircle,
  Lightbulb,
  Eye,
  BookOpen,
  Download,
  RotateCcw,
  Maximize,
  Minimize,
  Send,
  Sparkles,
  ExternalLink,
  NotebookPen,
  Zap,
  Award,
  FileCode,
  CodeXml,
} from 'lucide-react'
import {
  labURL,
  byUnit,
  lessons,
  lessonById,
  change,
  records,
  passes,
  stats,
  problem,
  extras,
  keep,
} from './progress'
import { Text, Modal, Pin, Tile, href } from './shared'
import { run } from './runner'
import { SprintBoard } from './board'
import { MockRound } from './round'
import { gradeBoard, describeBoard, gradeRound, describeRound } from './workshop.js'
import { Editor, Code, project } from './editor'
import { shortcut } from './search.js'
import { Recall } from './quick'
import { celebrate, tone } from './flair'
const modes = {
  js: 'JavaScript',
  react: 'React · JSX',
  html: 'HTML · CSS · JS',
  choice: 'Scenario',
  round: 'Mock round',
}
// Some lessons share a mode but not a language.
const language = (l) => (l.sql ? 'sql' : l.py ? 'py' : l.ts ? 'ts' : l.mode)
function sequence(l, s) {
  return s.path.lessons.includes(l) ? s.path.lessons : lessons
}
function TutorMessage({ answer }) {
  return answer.split('```').map((s, i) =>
    i % 2 ? (
      <Code
        key={i}
        content={s.replace(/^(js|jsx|javascript|html|css|tsx|ts|python|py)?\s*/i, '').trimEnd()}
        mode={/^py/i.test(s) ? 'py' : 'react'}
      />
    ) : (
      <div key={i}>
        <Text>{s}</Text>
      </div>
    ),
  )
}
function choiceContext(l, r) {
  return ['choice', 'board', 'round'].includes(l.mode)
    ? [l.example, l.challenge, r.answer?.slice(0, 1100)].filter(Boolean).join('\n')
    : ''
}
export function Tutor({ id, close }) {
  const l = lessonById[id],
    r = records[id],
    on = document.documentElement.hasAttribute('data-gateway')
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    log = useRef()
  const chats = (r.events || []).filter((e) => e.type === 'chat')
  useEffect(() => {
    if (chats.length || busy) log.current.scrollTop = log.current.scrollHeight
  }, [chats.length, busy])
  async function send(e) {
    e.preventDefault()
    const question = records[id].question?.trim()
    if (!question || busy || !on) return
    setBusy(true)
    setError('')
    try {
      const history = chats
        .slice(-3)
        .map((t) => ({ question: t.question.slice(0, 360), answer: t.answer.slice(0, 650) }))
      const context = l
        ? [
            l.title,
            l.py && 'The learner writes Python and knows JavaScript.',
            l.why,
            l.task,
            choiceContext(l, r),
            l.choices?.join(' | '),
            l.cards && describeBoard(l, r.moves || []),
            l.prompts && describeRound(l, r.round).slice(0, 1800),
            r.choice != null ? l.choices?.[r.choice] : '',
            r.events?.findLast((e) => e.type === 'check')?.feedback,
            (r.draft ?? l.starter ?? '').slice(0, 2200),
          ]
            .filter(Boolean)
            .join('\n')
            .slice(0, 3900)
        : 'Front-end and UX engineering. The learner is on the course overview.'
      if (/\bsk-[a-z0-9_-]{16,}/i.test(JSON.stringify({ context, history, question })))
        throw Error('Remove the API key from your work before sending.')
      const response = await fetch('/api/tutor', {
        method: 'POST',
        credentials: 'same-origin',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          'X-JS-Practice': 'tutor',
          'X-Waypoint-Session': document.documentElement.dataset.session || '',
        },
        body: JSON.stringify({ context, history, question }),
        signal: AbortSignal.timeout(29000),
      })
      if (response.status === 401 || response.status === 403)
        throw Error('Check your key with node start.cjs --setup and use the address it prints.')
      if (response.status === 402) throw Error('Check your OpenAI API billing and limits.')
      if (response.status === 429) throw Error('Too many requests. Try again in a minute.')
      if (response.redirected || !response.headers.get('content-type')?.includes('application/json'))
        throw Error('Open the address your local server printed.')
      const { answer, model } = await response.json()
      if (!response.ok || model !== 'gpt-6-luna' || !answer?.trim())
        throw Error('The tutor couldn’t reply. Your question is here for another try.')
      change(id, { question: '' }, { type: 'chat', question, answer, model })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Ask tutor" side close={close}>
      <small>
        {l?.title || 'Course help'} · {on ? 'GPT-6 Luna' : 'AI off'}
      </small>
      <div className={'chat' + (on ? '' : ' manualHelp')} role="log" ref={log}>
        {!chats.length && (
          <>
            <Sparkles className="accent" />
            <h3>{l ? 'What’s unclear?' : 'What are you working on?'}</h3>
            <p>
              {on
                ? 'Ask for a hint, an example, or a walkthrough.'
                : 'Hints, worked examples and practice checks are always available here.'}
            </p>
          </>
        )}
        {!on && l && (
          <div className="builtIn flow">
            <details>
              <summary>Show a hint</summary>
              <p>
                <Text>{l.hint}</Text>
              </p>
            </details>
            <details>
              <summary>Walk through the steps</summary>
              <ol>
                {l.steps.map((step, i) => (
                  <li key={i}>
                    <Text>{step}</Text>
                  </li>
                ))}
              </ol>
            </details>
            <details>
              <summary>See the example</summary>
              <Code content={l.example} mode={language(l)} />
            </details>
          </div>
        )}
        {!on && !l && (
          <a className="btn" href={labURL('refresher')}>
            Try the 30-minute refresher
          </a>
        )}
        {chats.map((t, i) => (
          <div key={i}>
            <p className="question">{t.question}</p>
            <TutorMessage answer={t.answer} />
          </div>
        ))}
        {busy && <p>Thinking…</p>}
        {error && <p role="alert">{error}</p>}
      </div>
      {on ? (
        <form onSubmit={send} className="flow">
          <div className="row wrapButtons">
            {(l
              ? ['Give me a hint', 'Explain with a UI example']
              : ['What should I study first?', 'Quiz me on JavaScript']
            ).map((label) => (
              <button
                key={label}
                className="btn small"
                disabled={busy}
                type="button"
                onClick={() => change(id, { question: label })}
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            rows="3"
            maxLength={1600}
            placeholder="Ask a question…"
            aria-label="Ask a question"
            value={r.question || ''}
            disabled={busy}
            onChange={(e) => {
              const value = e.target.value
              if (/\bsk-[a-z0-9_-]{16,}/i.test(value)) {
                setError('Never paste keys into chat. Use the terminal setup prompt.')
                return
              }
              setError('')
              change(id, { question: value })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e)
            }}
          />
          <button className="btn primary" disabled={busy || !r.question?.trim()}>
            Send <Send />
          </button>
          <small>
            Sends this question, lesson, current code or scenario response, and recent chat to OpenAI. Uses
            your API credits. Saved in your report.
          </small>
        </form>
      ) : (
        <TutorSetup />
      )}
    </Modal>
  )
}
const drills = {
  'js-clean': 'arrow',
  'js-conditions': 'ternary',
  'js-prefs': 'nullish',
  'js-copy': 'spread',
  'js-loop': 'forOf',
  'js-stepper': 'uiClosures',
  'data-map': 'map',
  'data-move': 'toSpliced',
  'data-filter': 'filter',
  'data-sort': 'toSorted',
  'data-find': 'find',
  'data-reduce': 'reduce',
  'data-slice': 'slice',
  'data-async': 'async',
}
function Explain({ l }) {
  const [example, set] = useState(false)
  const frame = useRef(),
    list = useRef()
  // Someone coming back to a finished lesson sees everything at once.
  const guided = extras.comfort.steps && !passes(l)
  const [shown, show] = useState(guided ? 1 : l.steps.length)
  const all = shown >= l.steps.length
  const visible = guided ? l.steps.slice(0, shown) : l.steps
  useEffect(() => {
    if (!example || !frame.current) return
    return run(frame.current, l, l.solution, false, () => {})
  }, [example])
  return (
    <article className="guide flow">
      <p className="why">
        <Text>{l.why}</Text>
      </p>
      <ol ref={list} aria-live="polite">
        {visible.map((p, i) => (
          <li key={i} className={guided && i === shown - 1 && i ? 'arrive' : ''}>
            <Text>{p}</Text>
          </li>
        ))}
      </ol>
      {guided && !all && (
        <div className="row stepMore">
          <button className="btn small" onClick={() => show(shown + 1)}>
            Next step
            <span className="muted">
              {shown} of {l.steps.length}
            </span>
          </button>
          <button className="subtle" onClick={() => show(l.steps.length)}>
            Show all
          </button>
        </div>
      )}
      <div className="example">
        <div className="row between">
          <strong>Example</strong>
          {['react', 'html'].includes(l.mode) && (
            <button className="subtle row" onClick={() => set(!example)}>
              {example ? 'Show example' : 'See goal'} <Eye size={16} />
            </button>
          )}
        </div>
        {example ? (
          <iframe ref={frame} title="Finished example" sandbox="allow-scripts allow-forms" />
        ) : (
          <Code content={l.example} mode={language(l)} />
        )}
      </div>
      <div className="row wrapButtons docs">
        {drills[l.id] && (
          <a href={labURL('drills/' + drills[l.id])} className="row subtle inline">
            <RotateCcw size={14} />
            Practice 10 more
          </a>
        )}
        {['js', 'react', 'html'].includes(l.mode) && !l.sql && !l.py && (
          <a className="row subtle inline" href={'#playground/new/' + l.id}>
            <CodeXml size={14} />
            Open in playground
          </a>
        )}
        <button
          className="row subtle inline"
          onClick={() => {
            keep('comfort', { steps: !extras.comfort.steps })
            show(extras.comfort.steps ? 1 : l.steps.length)
          }}
        >
          {extras.comfort.steps ? 'Always show all steps' : 'Show one step at a time'}
        </button>
        {l.page && (
          <a className="row subtle inline" href={'#' + l.page[0]}>
            {l.page[1]}
          </a>
        )}
        {l.docs && (
          <a className="row subtle inline" target="_blank" rel="noreferrer" href={l.docs}>
            Read the docs <ExternalLink size={14} />
          </a>
        )}
      </div>
    </article>
  )
}
// Build the contents on first open. A long history would otherwise highlight
// every saved attempt again on each keystroke.
function Fold({ label, tone, className, children }) {
  const [opened, setOpened] = useState(false)
  return (
    <details
      className={className}
      onToggle={(e) => {
        if (e.currentTarget.open) setOpened(true)
      }}
    >
      <summary className={tone}>{label}</summary>
      {opened && children()}
    </details>
  )
}
function HistoryLog({ r, l }) {
  const checks = r.events?.filter((e) => e.type === 'check')
  if (!checks?.length) return null
  return (
    <Fold className="attempts" label={'Attempt history (' + checks.length + ')'}>
      {() =>
        checks
          .map((e, i) => (
            <Fold
              key={i}
              tone={e.ok ? 'mint' : ''}
              label={(e.ok ? 'Passed' : 'Retry') + ' · ' + new Date(e.at).toLocaleString()}
            >
              {() => (
                <>
                  <Code content={e.draft || ''} mode={language(l)} />
                  <p>{e.feedback}</p>
                </>
              )}
            </Fold>
          ))
          .reverse()
      }
    </Fold>
  )
}
function Tables({ tables }) {
  return (
    <div className="tables">
      {Object.entries(tables).map(([name, rows]) => (
        <details key={name} open={Object.keys(tables).length < 3}>
          <summary>
            <code translate="no">{name}</code> · {rows.length} rows
          </summary>
          <div className="tableScroll" tabIndex={0} role="group" aria-label={'Table ' + name}>
            <Grid rows={rows} />
          </div>
        </details>
      ))}
    </div>
  )
}
export function Grid({ rows }) {
  if (!rows.length) return <p className="muted">No rows</p>
  const cols = Object.keys(rows[0])
  return (
    <table>
      <thead>
        <tr>
          {cols.map((c) => (
            <th key={c}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.slice(0, 40).map((r, i) => (
          <tr key={i}>
            {cols.map((c) => (
              <td key={c}>{r[c] === null ? <em>null</em> : String(r[c])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function Exercise({ l, theme, open, s }) {
  const r = records[l.id],
    board = l.mode === 'board',
    spoken = l.mode === 'round',
    pick = l.mode === 'choice',
    choice = board || spoken || pick,
    moves = board ? (r.moves ?? l.cards.map(() => 0)) : [],
    visual = ['react', 'html'].includes(l.mode)
  const draft = board
      ? describeBoard(l, moves)
      : spoken
        ? describeRound(l, r.round)
        : (r.draft ?? l.starter),
    frame = useRef(),
    checks = useRef(),
    running = useRef(),
    saved = useRef()
  const [out, setOut] = useState(null),
    [busy, setBusy] = useState(false),
    [bonus, setBonus] = useState(null)
  const [hint, setHint] = useState(false),
    [answer, setAnswer] = useState(false)
  const [notes, setNotes] = useState(false)
  const [width, setWidth] = useState(100)
  const last = r.events?.findLast((e) => e.type === 'check')
  const right = r.choice === l.correct
  // An update can reorder answers. Show a saved result only while it still agrees with the lesson.
  const tested = !last
    ? null
    : pick
      ? last.choice === r.choice && last.ok === right
        ? { ...last, feedback: l.reasons[r.choice] }
        : null
      : last.draft === draft
        ? last
        : null
  const ok = !!tested?.ok
  const route = sequence(l, s)
  const next = route[route.indexOf(l) + 1] || route.find((lesson) => lesson !== l && !passes(lesson))
  const handleEdit = (patch) => {
    running.current?.()
    setBusy(false)
    setBonus(null)
    change(l.id, patch)
  }
  useEffect(() => {
    if (choice) return
    setOut(null)
    let stop
    const timer = setTimeout(() => {
      stop = run(frame.current, l, draft, false, setOut)
    }, 330)
    return () => {
      clearTimeout(timer)
      stop?.()
    }
  }, [draft])
  useEffect(() => () => running.current?.(), [])
  function submit() {
    if (busy) return
    const before = stats()
    const finish = (data) => {
      const grade = board ? gradeBoard(l, moves) : spoken ? gradeRound(l, r.round) : null
      const ok = grade
        ? grade.ok
        : choice
          ? l.correct === r.choice
          : !data.error && data.checks?.length === l.tests.length && data.checks.every((t) => t.ok)
      const feedback = grade
        ? grade.feedback
        : choice
          ? l.reasons[r.choice]
          : data.error ||
            l.tests
              .map(
                ([text], i) =>
                  (data.checks[i].ok ? 'Passed: ' : 'Try again: ') +
                  text +
                  (data.checks[i].error ? ' (' + data.checks[i].error + ')' : ''),
              )
              .join('\n')
      const event = {
        type: 'check',
        ok,
        feedback,
        ...(pick ? { choice: r.choice, draft: l.choices[r.choice] } : { draft }),
      }
      const current = records[l.id]
      if (!choice && (current.draft ?? l.starter) !== draft) {
        setBusy(false)
        return
      }
      const passed = current.passed
      change(l.id, ok && !passed ? { passed: Date.now() } : {}, event)
      setBusy(false)
      tone(ok ? 'win' : 'bad')
      if (ok && !passed) {
        requestAnimationFrame(() => celebrate(saved.current))
        const after = stats()
        setBonus({
          draft,
          points: after.xp - before.xp,
          level: after.level > before.level ? after.level : null,
          milestone: after.milestones.length > before.milestones.length,
          badges: after.badges.filter((b, i) => b.won && !before.badges[i].won),
        })
      }
      requestAnimationFrame(() => {
        if (saved.current?.getBoundingClientRect().bottom > innerHeight - 8)
          saved.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      })
    }
    if (choice) finish({})
    else {
      setBusy(true)
      running.current = run(checks.current, l, draft, true, finish)
    }
  }
  return (
    <section className="panel exercise">
      <div className="row between">
        <h2>
          {board ? l.board || 'Sprint board' : spoken ? 'Mock round' : choice ? 'Your call' : 'Your turn'}
        </h2>
        <span className="row xp">
          <Zap size={15} fill="currentColor" />
          {passes(l) ? '25 XP earned' : '+25 XP'}
        </span>
      </div>
      <p className="task">
        <Text>{l.task}</Text>
      </p>
      {l.sql && <Tables tables={l.sql} />}
      {board ? (
        <SprintBoard lesson={l} moves={moves} update={(moves) => handleEdit({ moves })} />
      ) : spoken ? (
        <MockRound lesson={l} round={r.round} update={(round) => handleEdit({ round })} />
      ) : choice ? (
        <div className="choices">
          {l.choices.map((v, i) => (
            <button
              key={v}
              className={'row ' + (r.choice === i ? 'selected' : '')}
              aria-pressed={r.choice === i}
              onClick={() => handleEdit({ choice: i })}
            >
              <span>{'ABCD'[i]}</span>
              <span>
                <Text>{v}</Text>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="workbox">
            <div className="row workHead between">
              <span className="row">
                <FileCode size={16} />
                {l.sql ? 'SQL' : l.py ? 'Python' : l.ts ? 'TypeScript' : modes[l.mode]}
              </span>
              <span className="editorKeys" id="editorKeys">
                Esc, then Tab to leave the editor
              </span>
              <button
                className="row subtle"
                disabled={draft === l.starter}
                onClick={() => {
                  if (confirm('Restore the starter code? Your previous attempts stay in your report.'))
                    handleEdit({ draft: l.starter })
                }}
              >
                <RotateCcw size={14} />
                Reset
              </button>
            </div>
            <Editor
              value={draft}
              mode={language(l)}
              theme={theme}
              onChange={(draft) => handleEdit({ draft })}
              submit={submit}
            />
            <div className="liveHead row">
              <i />
              Live {visual ? 'preview' : 'result'}
              {visual && (
                <label className="row">
                  {width}%
                  <input
                    aria-label="Preview width"
                    type="range"
                    min="35"
                    max="100"
                    step="5"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                  />
                </label>
              )}
            </div>
            {visual && (
              <iframe
                style={{ width: width + '%' }}
                title="Live preview"
                sandbox="allow-scripts allow-forms"
                ref={frame}
              />
            )}
            {visual && (
              <iframe
                className="checks"
                title="Exercise checks"
                aria-hidden="true"
                tabIndex={-1}
                sandbox="allow-scripts allow-forms"
                ref={checks}
              />
            )}
            {l.sql && Array.isArray(out?.rows) && (
              <div className="tableScroll result" tabIndex={0} role="group" aria-label="Query result">
                <Grid rows={out.rows} />
              </div>
            )}
            {(out?.error || out?.output || !visual) && !(l.sql && out?.rows) && (
              <pre translate="no" className={'output ' + (out?.error ? 'error' : '')}>
                {out?.error ||
                  out?.output ||
                  (out
                    ? l.sql
                      ? 'Write a query to see rows.'
                      : l.py
                        ? 'Set result or use print() to see a value.'
                        : 'Set result or use console.log() to see a value.'
                    : 'Running…')}
              </pre>
            )}
          </div>
        </>
      )}
      <div className="row wrapButtons actionRow">
        <button
          type="button"
          onClick={submit}
          className="btn primary"
          disabled={busy || (pick && !Number.isInteger(r.choice))}
        >
          {busy
            ? 'Checking…'
            : board
              ? 'Check board'
              : spoken
                ? 'Finish round'
                : choice
                  ? 'Check answer'
                  : 'Run checks'}
          {!choice && <kbd aria-hidden="true">{shortcut('↵')}</kbd>}
        </button>
        <button
          onClick={() => {
            if (!hint) change(l.id, {}, { type: 'hint' })
            setHint(!hint)
          }}
          aria-expanded={hint}
          className="row subtle"
        >
          <Lightbulb size={17} />
          Hint
        </button>
        <button className="row subtle" onClick={() => open('tutor')}>
          <Sparkles size={16} />
          Ask tutor
        </button>
      </div>
      {hint && (
        <div className="hint">
          <Text>{l.hint}</Text>
        </div>
      )}
      <div ref={saved} role="status" className="result">
        {tested && (
          <div className={ok ? 'success' : 'miss'}>
            <strong className="row">
              {ok ? <CircleCheck /> : <XCircle />}
              {ok ? (bonus?.milestone ? 'Module complete' : 'You got it') : 'Try again'}
              {bonus && bonus.draft === draft && <span className="xp">+{bonus.points} XP</span>}
            </strong>
            {(!ok || choice) && (
              <p>
                <Text>{tested.feedback}</Text>
              </p>
            )}
            {ok && (
              <p>
                <Text>{l.takeaway}</Text>
              </p>
            )}
            {bonus?.level && <h3>Level {bonus.level} reached!</h3>}
            {bonus?.badges.map((b) => (
              <div className="row" key={b.label}>
                <Award size={17} />
                {b.label} unlocked
              </div>
            ))}
            {ok && (
              <a href={next ? href(next) : '#progress'} className="btn primary">
                {next ? 'Next lesson' : 'View progress'} <ArrowRight />
              </a>
            )}
          </div>
        )}
      </div>
      {ok && <Recall key={l.id} lesson={l} />}
      {ok && l.challenge && (
        <div className="flow challenge">
          <h3>{l.unit === 'team' ? 'Write the handoff' : 'Try it out loud'}</h3>
          <p>
            <Text>{l.challenge}</Text>
          </p>
          <textarea
            value={r.answer || ''}
            rows="4"
            placeholder="Write your response here…"
            aria-label="Your response"
            onChange={(e) => change(l.id, { answer: e.target.value })}
          />
          <details>
            <summary>Compare with a sample answer</summary>
            <p>
              <Text>{l.model}</Text>
            </p>
          </details>
        </div>
      )}
      <div className="row wrapButtons footActions">
        {!choice && (
          <button
            className="row subtle"
            aria-expanded={answer}
            onClick={() => {
              if (!answer) change(l.id, {}, { type: 'solution' })
              setAnswer(!answer)
            }}
          >
            <Eye size={16} />
            {answer ? 'Hide solution' : 'See solution'}
          </button>
        )}
        <button className="row subtle" onClick={() => setNotes(!notes)} aria-expanded={notes}>
          <NotebookPen size={16} />
          {r.notes ? 'My notes' : 'Add note'}
        </button>
        {l.mode === 'react' && (
          <button className="row subtle" onClick={() => project(draft)}>
            <Download size={16} />
            Download project
          </button>
        )}
      </div>
      {answer && <Code content={l.solution} mode={language(l)} />}
      {notes && (
        <textarea
          rows="4"
          placeholder="What do you want to remember?"
          aria-label="Lesson notes"
          value={r.notes || ''}
          onChange={(e) => change(l.id, { notes: e.target.value })}
        />
      )}
      <HistoryLog r={r} l={l} />
    </section>
  )
}
export function Lesson({ l, s, focus, setFocus, open, theme }) {
  const u = byUnit[l.unit],
    route = sequence(l, s),
    n = route.indexOf(l)
  const [guide, setGuide] = useState(false)
  return (
    <main className={'wrap study ' + (focus ? 'focused' : '')}>
      <div className="row between crumb">
        <a className="subtle row" href="#path">
          <ArrowLeft size={17} />
          Learning path
        </a>
        <div className="row">
          <Pin l={l} />
          <button className="btn small" onClick={() => setFocus(!focus)}>
            {focus ? <Minimize /> : <Maximize />}
            {focus ? 'Exit focus' : 'Focus'}
          </button>
        </div>
      </div>
      <div className="row topic">
        <Tile id={u.id} />
        <div className="grow">
          <strong>
            {u.title}
            {l.final ? ' · Milestone' : ''}
          </strong>
          <small>
            Lesson {l.n + 1} of {u.lessons.length} · {l.minutes} min
          </small>
        </div>
        {passes(l) && <CircleCheck className="mint" />}
      </div>
      <div className="segments row">
        {u.lessons.map((d) => (
          <a
            href={href(d)}
            aria-label={d.title}
            title={d.title}
            aria-current={d === l ? 'page' : undefined}
            key={d.id}
            className={d === l ? 'here' : passes(d) ? 'done' : ''}
          />
        ))}
      </div>
      <h1 tabIndex={-1}>{l.title}</h1>
      {focus && (
        <button className="row subtle" onClick={() => setGuide(!guide)}>
          <BookOpen size={17} />
          {guide ? 'Hide explanation' : 'Review explanation'}
        </button>
      )}
      <div className="workspace">
        {(!focus || guide) && <Explain l={l} />}
        <Exercise {...{ l, theme, open, s }} />
      </div>
      <footer className="row between">
        {n > 0 ? (
          <a href={href(route[n - 1])} className="subtle row">
            <ChevronLeft size={16} />
            Previous
          </a>
        ) : (
          <span />
        )}
        <small>{problem ? 'In this tab' : 'Saved in this browser'}</small>
        {route[n + 1] ? (
          <a href={href(route[n + 1])} className="subtle row">
            {passes(l) ? 'Next' : 'Skip for now'}
            <ChevronRight size={16} />
          </a>
        ) : (
          <a className="subtle" href="#progress">
            Progress
          </a>
        )}
      </footer>
    </main>
  )
}
