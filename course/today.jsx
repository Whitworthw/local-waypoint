import { useEffect, useState, useSyncExternalStore } from 'react'
import { Building2, Check, ChevronRight, CodeXml, DoorOpen, Timer, X } from 'lucide-react'
import { byUnit, day, extras, keep, lessons, records } from './progress'
import { minutesChoices } from './extras.js'
import { dailyPlan, dueQuestions } from './quiz.js'
import { hasPlan, localDay } from './plan-engine.js'
import { problemById, problems } from './bank/index.js'
import { href, noCode } from './shared'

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
// A plan with a date that hasn't passed decides what comes next. Everything else steps back.
export const planned = () => hasPlan(extras.plan) && (!extras.plan.date || extras.plan.date >= localDay())
// Five quiet days or more. Then the way back in is one small step.
const awayLong = (s) => {
  if (!s.days.size) return false
  for (let n = 0; n < 5; n++) if (s.days.has(day(-n))) return false
  return true
}
// The last item of a long day uses the skills in the way an interview does.
function rehearsal(s) {
  const { items, runs } = extras.stories
  if (noCode(s.path)) {
    const some = items.some((v) => !v.gone)
    return {
      label: some ? 'Tell one story out loud' : 'Write down one story',
      note: 'Story bank · about 5 min',
      href: '#stories',
      done: runs.some((r) => sameDay(r.at)) || items.some((v) => !v.gone && sameDay(v.at)),
    }
  }
  const { solved } = extras.problems
  if (s.count < 10 && !byUnit[s.next.unit].interview && !Object.keys(solved).length)
    return {
      label: 'One arcade level',
      note: 'Same ideas, faster hands',
      href: '#arcade',
      done: sameDay(extras.arcade.at),
    }
  const today = Object.keys(solved).find((id) => problemById[id] && sameDay(solved[id].at))
  const p =
    problemById[today] ||
    [1, 2, 3].flatMap((n) => problems.filter((v) => v.level === n)).find((v) => !solved[v.id]) ||
    problems[0]
  return {
    label: p.title,
    note: 'Coding problem · about ' + p.minutes + ' min',
    href: '#problems/' + p.id,
    done: !!today,
  }
}
export function todayItems(s) {
  const { minutes } = extras.comfort
  const { cards, runs } = extras.quick
  const due = dueQuestions(cards).length
  const today = runs.filter((r) => sameDay(r.at))
  const checked = today.some((r) => r.kind === 'check')
  const check = {
    id: 'check',
    label: '60-second check',
    note: due ? due + ' ready to review' : 'Five quick questions',
    href: '#quick/check',
    done: checked,
  }
  if (planned()) return [check]
  const passed = lessons.find((l) => sameDay(records[l.id].passed))
  const lesson = passed || s.next
  return dailyPlan({ minutes, due: due || checked || awayLong(s), next: s.next }).map((item) => ({
    id: item.id,
    ...{
      check,
      lesson: {
        label: lesson.title,
        note: 'One lesson · ' + lesson.minutes + ' min',
        href: href(lesson),
        done: !!passed,
      },
      test: {
        label: byUnit[item.unit]?.title + ' micro test',
        note: 'Six questions · about 3 min',
        href: '#quick/test/' + item.unit,
        done: today.some((r) => r.kind === 'test' || r.kind === 'cram'),
      },
      arcade: item.id === 'arcade' && rehearsal(s),
    }[item.id],
  }))
}
const List = ({ items, first }) => (
  <ol className="todayList">
    {items.map((i) => (
      <li key={i.id}>
        <a className={'row' + (i.done ? ' done' : i === first ? ' first' : '')} href={i.href}>
          {i.icon ? (
            <i.icon className="accent" size={20} aria-hidden="true" />
          ) : (
            <span className="tick">{i.done && <Check size={14} strokeWidth={3} />}</span>
          )}
          <span className="grow">
            {i.label}
            <small>{i.done ? 'Done' : i.note}</small>
          </span>
          <ChevronRight size={17} />
        </a>
      </li>
    ))}
  </ol>
)
// Before anything is chosen or done, three small things that show how the app works.
export function FirstLook() {
  const code = lessons[0]
  const work = byUnit.onboarding.lessons[0]
  return (
    <section className="panel today" aria-label="Look around">
      <h2>Only have a few minutes?</h2>
      <small>Try one of these. You can choose a role later.</small>
      <List
        items={[
          {
            id: 'code',
            icon: CodeXml,
            label: code.title,
            note: 'JavaScript · ' + code.minutes + ' min',
            href: href(code),
          },
          {
            id: 'work',
            icon: DoorOpen,
            label: work.title,
            note: 'No code · ' + work.minutes + ' min',
            href: href(work),
          },
          {
            id: 'game',
            icon: Building2,
            label: 'Run a small company',
            note: 'A game · stop any time',
            href: '#company',
          },
        ]}
      />
    </section>
  )
}
export function Today({ s }) {
  const running = useSprint()
  const { minutes } = extras.comfort
  const items = todayItems(s)
  const left = items.filter((i) => !i.done).length
  const first = items.find((i) => !i.done)
  const short = planned()
  const [title, note] = short
    ? left
      ? ['Short on time?', 'Do this instead. It still counts.']
      : ['Quick check done', 'That counts as a day of practice.']
    : !left
      ? ['Done for today', 'Anything more is a bonus.']
      : awayLong(s)
        ? ['Welcome back', 'Everything is where you left it. The first one is enough for today.']
        : [
            'Today',
            left === items.length
              ? 'Start with the first one. That’s enough.'
              : left + ' to go. Stopping here still counts.',
          ]
  return (
    <section className="panel today" aria-label="Today">
      <div className="todayHead">
        <div>
          <h2>{title}</h2>
          <small>{note}</small>
        </div>
        {!short && (
          <div className="pills" role="group" aria-label="Time you have">
            {minutesChoices.map((m) => (
              <button key={m} aria-pressed={m === minutes} onClick={() => keep('comfort', { minutes: m })}>
                {m} min
              </button>
            ))}
          </div>
        )}
      </div>
      <List items={items} first={!short && first} />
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
        {!short && (
          <a className="subtle" href="#how">
            Why it works this way
          </a>
        )}
      </div>
    </section>
  )
}
