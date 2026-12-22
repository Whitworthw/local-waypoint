import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  Flame,
  RotateCcw,
  Timer,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import { byUnit, extras, keep, lessonById, lessons, markDay, passes, records, units } from './progress'
import { review } from './extras.js'
import {
  advance,
  answer,
  byModule,
  current,
  dueQuestions,
  finished,
  mastery,
  pick,
  score,
  shortCheck,
  startRun,
} from './quiz.js'
import { Bar, Text, Tile, href } from './shared'
import { Code } from './editor'
import { celebrate, tone } from './flair'

export function record(q, ok) {
  const { cards } = extras.quick
  keep('quick', { cards: { ...cards, [q.id]: review(cards[q.id], ok) } })
  markDay()
}
export function Question({ entry, answered, choose, label }) {
  const { q, order } = entry
  return (
    <>
      <p className="ask">
        <Text>{q.ask}</Text>
      </p>
      {q.code && <Code content={q.code} mode={/^\s*</.test(q.code) ? 'html' : 'react'} />}
      <div className="choices quickChoices" role="group" aria-label={label || 'Answers'}>
        {order.map((n, i) => {
          const tone = !answered ? '' : n === 0 ? ' right' : answered.choice === i ? ' wrong' : ' faded'
          return (
            <button key={n} className={'row' + tone} disabled={!!answered} onClick={() => choose(i)}>
              <span>
                {answered && n === 0 ? (
                  <Check size={15} strokeWidth={3} />
                ) : answered?.choice === i ? (
                  <X size={15} strokeWidth={3} />
                ) : (
                  i + 1
                )}
              </span>
              <span>
                <Text>{q.options[n]}</Text>
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
function Run({ kind, unit, list, title, again }) {
  const [run, set] = useState(() => startRun(list))
  const card = useRef(),
    next = useRef(),
    saved = useRef(false)
  const entry = current(run),
    over = finished(run)
  const choose = (i) => {
    if (run.answered || !entry || i >= entry.order.length) return
    const after = answer(run, i)
    if (!entry.again) record(entry.q, after.answered.ok)
    tone(after.answered.ok ? 'good' : 'bad')
    set(after)
  }
  useEffect(() => {
    if (run.answered) next.current?.focus({ preventScroll: true })
  }, [run.answered])
  useEffect(() => {
    const key = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
      if (/^[1-4]$/.test(e.key)) choose(Number(e.key) - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const right = score(run)
  useEffect(() => {
    if (!over || saved.current) return
    saved.current = true
    keep('quick', {
      runs: [...extras.quick.runs, { at: Date.now(), kind, unit: unit || '', right, total: run.total }],
    })
    tone('win')
    celebrate(card.current, right === run.total ? 30 : 16)
  }, [over])
  const missed = Object.entries(run.first)
    .filter(([, ok]) => !ok)
    .map(([id]) => run.line.find((e) => e.q.id === id).q.lesson)
  if (over)
    return (
      <section className="panel quizCard flow" ref={card}>
        <p className="eyebrow">Done</p>
        <h2 className="bigScore">
          {right} <span>of {run.total} first time</span>
        </h2>
        <p>
          {right === run.total
            ? 'Clean run. These come back in a few days, just before you would forget them.'
            : 'Every miss is fixed, and it comes back tomorrow. Misses are the part that teaches.'}
        </p>
        {missed.length > 0 && (
          <div>
            <h3>Worth another look</h3>
            {[...new Set(missed)].map((id) => (
              <a className="row linkline" key={id} href={href(lessonById[id])}>
                <Tile id={lessonById[id].unit} />
                <span className="grow">
                  {lessonById[id].title}
                  <small>{byUnit[lessonById[id].unit].title}</small>
                </span>
                <ArrowRight size={17} />
              </a>
            ))}
          </div>
        )}
        <div className="row wrapButtons">
          <button className="btn primary" onClick={again}>
            <RotateCcw />
            Go again
          </button>
          <a className="btn" href="#path">
            Stop here
          </a>
        </div>
      </section>
    )
  const done = Object.keys(run.first).length
  return (
    <section className="panel quizCard" ref={card}>
      <div className="row between quizTop">
        <small>
          {title}
          {entry.again && ' · one more try'}
        </small>
        <small>
          {run.answered || entry.again ? done : done + 1} / {run.total}
        </small>
      </div>
      <Bar value={done} max={run.total} />
      <div className="quizBody" key={run.at}>
        <Question entry={entry} answered={run.answered} choose={choose} />
      </div>
      <div role="status">
        {run.answered && (
          <div className={'reply ' + (run.answered.ok ? 'success' : 'miss')}>
            <strong className="row">
              {run.answered.ok ? <CircleCheck /> : <XCircle />}
              {run.answered.ok ? 'Right' : 'Not quite'}
            </strong>
            <p>
              <Text>{entry.q.why}</Text>
            </p>
          </div>
        )}
      </div>
      {run.answered && (
        <div className="row between quizNext">
          <a className="subtle row" href={href(lessonById[entry.q.lesson])}>
            Open the lesson
          </a>
          <button className="btn primary" ref={next} onClick={() => set(advance(run))}>
            {run.at + 1 >= run.line.length ? 'Finish' : 'Next'} <ArrowRight />
          </button>
        </div>
      )}
    </section>
  )
}
function Sheet({ unit, start }) {
  const u = byUnit[unit]
  return (
    <section className="panel padded flow sheet">
      <h2>One-page summary</h2>
      <p>Read it once, cover it, then answer from memory. That order works better than reading it twice.</p>
      <ul>
        {u.lessons.map((l) => (
          <li key={l.id}>
            <a href={href(l)}>{l.title}</a>
            <span>
              <Text>{l.takeaway}</Text>
            </span>
          </li>
        ))}
      </ul>
      <button className="btn primary" onClick={start}>
        Start the cram <ArrowRight />
      </button>
    </section>
  )
}
export function Quick({ rest, s }) {
  const [kind, unit] = rest
  const { cards } = extras.quick
  const [turn, again] = useState(0)
  const [read, setRead] = useState(false)
  const u = byUnit[unit]
  const list = useMemo(() => {
    if (kind === 'check')
      return shortCheck({
        cards,
        seen: lessons.filter((l) => records[l.id].visited).map((l) => l.id),
        next: s.next,
      })
    if (kind === 'test' && u) return pick(byModule(unit), cards, 6)
    if (kind === 'cram' && u) return pick(byModule(unit), cards, 99)
    return null
  }, [kind, unit, turn])
  if (list) {
    const title = kind === 'check' ? '60-second check' : u.title + (kind === 'cram' ? ' cram' : '')
    return (
      <main className="wrap page slim">
        <a className="subtle row backLink" href="#quick">
          <ArrowLeft size={17} />
          Micro tests
        </a>
        <h1 tabIndex={-1}>{title}</h1>
        {kind === 'cram' && !read ? (
          <Sheet unit={unit} start={() => setRead(true)} />
        ) : (
          <Run key={turn} {...{ kind, unit, list, title }} again={() => again(turn + 1)} />
        )}
      </main>
    )
  }
  const due = dueQuestions(cards).length
  const groups = [
    ['On your path', s.path.modules.filter((m) => byModule(m.id).length)],
    ['Everything else', units.filter((m) => !s.path.modules.includes(m) && byModule(m.id).length)],
  ]
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Micro tests</h1>
      <p className="lead">
        Short rounds of recall. You see the answer right away, and anything you miss comes back until it
        sticks.
      </p>
      <div className="duo">
        <a className="panel padded feature" href="#quick/check">
          <Timer className="accent" />
          <h2>60-second check</h2>
          <p>
            {due
              ? due + (due === 1 ? ' question is' : ' questions are') + ' ready to review.'
              : 'Five questions from what you’ve opened so far.'}
          </p>
          <span className="btn primary">
            Start <ArrowRight />
          </span>
        </a>
        <a className="panel padded feature" href={'#quick/cram/' + s.next.unit}>
          <Flame className="accent" />
          <h2>Cram a module</h2>
          <p>
            One page to read, then every question until you’ve had each one right. Up next:{' '}
            {byUnit[s.next.unit].title}.
          </p>
          <span className="btn">
            Open <ArrowRight />
          </span>
        </a>
      </div>
      {groups.map(
        ([label, mods]) =>
          mods.length > 0 && (
            <section key={label}>
              <h2 className="groupTitle">{label}</h2>
              <div className="testGrid">
                {mods.map((m) => {
                  const k = mastery(m.id, cards)
                  return (
                    <div className="panel testRow" key={m.id}>
                      <div className="row">
                        <Tile id={m.id} />
                        <span className="grow">
                          <strong>{m.title}</strong>
                          <small>
                            {k.known} of {k.total} answered right
                          </small>
                        </span>
                      </div>
                      <Bar value={k.known} max={k.total} />
                      <div className="row">
                        <a
                          className="btn small"
                          href={'#quick/test/' + m.id}
                          aria-label={'Micro test: ' + m.title}
                        >
                          <Zap />
                          Micro test
                        </a>
                        <a
                          className="btn small"
                          href={'#quick/cram/' + m.id}
                          aria-label={'Cram: ' + m.title}
                        >
                          <Flame />
                          Cram
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          ),
      )}
    </main>
  )
}
// The question that belongs to one lesson, shown once after the reading or the exercise.
export function Recall({ lesson }) {
  const q = useMemo(
    () =>
      pick(
        byModule(lesson.unit).filter((x) => x.lesson === lesson.id),
        extras.quick.cards,
        1,
      )[0],
    [lesson],
  )
  const [run, set] = useState(() => q && startRun([q]))
  if (!q || finished(run)) return null
  const entry = current(run)
  return (
    <section className="recall">
      <h3 className="row">
        <Zap size={16} /> Quick recall
      </h3>
      <Question
        entry={entry}
        answered={run.answered}
        label="Quick recall answers"
        choose={(i) => {
          const after = answer(run, i)
          if (!entry.again) record(q, after.answered.ok)
          tone(after.answered.ok ? 'good' : 'bad')
          set(after)
        }}
      />
      <div role="status">
        {run.answered && (
          <p className={'reply ' + (run.answered.ok ? 'success' : 'miss')}>
            <Text>{q.why}</Text>
          </p>
        )}
      </div>
    </section>
  )
}
