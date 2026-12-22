import { useEffect, useState, useSyncExternalStore } from 'react'
import { Check, ChevronRight, Timer, X } from 'lucide-react'
import { byUnit, day, extras, keep, lessons, records } from './progress'
import { minutesChoices } from './extras.js'
import { dailyPlan, dueQuestions } from './quiz.js'
import { href } from './shared'

const sameDay = (at) => {
  if (!at) return false
  const d = new Date(at)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-') === day(0)
}
// An optional timer. It shows time passing and never locks anything.
let sprint = null
const listeners = new Set()
const setSprint = (v) => {
  sprint = v
  for (const cb of listeners) cb()
}
const useSprint = () =>
  useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => sprint,
  )
export function SprintBar() {
  const active = useSprint()
  const [, tick] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [active])
  if (!active) return null
  const left = Math.max(0, active.end - Date.now())
  const mins = Math.ceil(left / 60000)
  return (
    <div className={'sprintBar row' + (left ? '' : ' over')} role={left ? undefined : 'status'}>
      <span className="track" aria-hidden="true">
        <i style={{ transform: `scaleX(${left / (active.minutes * 60000)})` }} />
      </span>
      <Timer size={15} />
      <span className="grow">
        {left ? 'About ' + mins + ' min left' : 'Time’s up. Take a break or keep going, both count.'}
      </span>
      {!left && (
        <button className="subtle" onClick={() => setSprint({ minutes: 5, end: Date.now() + 300000 })}>
          5 more
        </button>
      )}
      <button className="icon" aria-label="Stop timer" onClick={() => setSprint(null)}>
        <X size={16} />
      </button>
    </div>
  )
}
const cues = ['I finish my coffee', 'I sit down at my desk', 'I finish lunch', 'I put dinner away']
const actions = ['do a 60-second check', 'open one lesson', 'read one step']
function IfThen() {
  const { cue, action } = extras.comfort
  const [edit, setEdit] = useState(false)
  if (!edit)
    return (
      <button className="ifThen row" onClick={() => setEdit(true)}>
        <span className="grow">
          {cue && action ? (
            <>
              When <b>{cue}</b>, I’ll <b>{action}</b>.
            </>
          ) : (
            'Pick a cue: “When I finish my coffee, I’ll open one lesson.”'
          )}
        </span>
        <span className="accent">{cue && action ? 'Change' : 'Set it'}</span>
      </button>
    )
  return (
    <form
      className="ifThen flow"
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        keep('comfort', { cue: data.get('cue').trim(), action: data.get('action').trim() })
        setEdit(false)
      }}
    >
      <label>
        When
        <input name="cue" list="cues" defaultValue={cue || cues[0]} maxLength={120} autoFocus />
      </label>
      <datalist id="cues">
        {cues.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <label>
        I’ll
        <input name="action" list="actions" defaultValue={action || actions[0]} maxLength={120} />
      </label>
      <datalist id="actions">
        {actions.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <button className="btn small primary">Save</button>
    </form>
  )
}
export function Today({ s }) {
  const running = useSprint()
  const { minutes } = extras.comfort
  const { cards, runs } = extras.quick
  const due = dueQuestions(cards).length
  const today = runs.filter((r) => sameDay(r.at))
  const passed = lessons.find((l) => sameDay(records[l.id].passed))
  const items = dailyPlan({ minutes, due: due || today.some((r) => r.kind === 'check'), next: s.next }).map(
    (item) =>
      ({
        check: {
          ...item,
          label: '60-second check',
          note: due ? due + ' ready to review' : 'Five quick questions',
          href: '#quick/check',
          done: today.some((r) => r.kind === 'check'),
        },
        lesson: {
          ...item,
          label: passed ? passed.title : s.next.title,
          note: 'One lesson · ' + (passed || s.next).minutes + ' min',
          href: href(passed || s.next),
          done: !!passed,
        },
        test: {
          ...item,
          label: byUnit[item.unit]?.title + ' micro test',
          note: 'Six questions · about 3 min',
          href: '#quick/test/' + item.unit,
          done: today.some((r) => r.kind === 'test' || r.kind === 'cram'),
        },
        arcade: {
          ...item,
          label: 'One arcade level',
          note: 'Same ideas, faster hands',
          href: '#arcade',
          done: sameDay(extras.arcade.at),
        },
      })[item.id],
  )
  const left = items.filter((i) => !i.done).length
  const first = items.find((i) => !i.done)
  return (
    <section className="panel today" aria-label="Today">
      <div className="todayHead">
        <div>
          <h2>{left ? 'Today' : 'Done for today'}</h2>
          <small>
            {left
              ? left === items.length
                ? 'Start with the first one. That’s enough.'
                : left + ' to go. Stopping here still counts.'
              : 'Anything more is a bonus.'}
          </small>
        </div>
        <div className="pills" role="group" aria-label="Time you have">
          {minutesChoices.map((m) => (
            <button key={m} aria-pressed={m === minutes} onClick={() => keep('comfort', { minutes: m })}>
              {m} min
            </button>
          ))}
        </div>
      </div>
      <ol className="todayList">
        {items.map((i) => (
          <li key={i.id}>
            <a className={'row' + (i.done ? ' done' : i === first ? ' first' : '')} href={i.href}>
              <span className="tick">{i.done && <Check size={14} strokeWidth={3} />}</span>
              <span className="grow">
                {i.label}
                <small>{i.done ? 'Done' : i.note}</small>
              </span>
              <ChevronRight size={17} />
            </a>
          </li>
        ))}
      </ol>
      <div className="row todayFoot">
        <IfThen />
        {!running && (
          <button
            className="btn small"
            onClick={() => setSprint({ minutes, end: Date.now() + minutes * 60000 })}
          >
            <Timer />
            {minutes}-minute timer
          </button>
        )}
        <a className="subtle" href="#how">
          Why it works this way
        </a>
      </div>
    </section>
  )
}
