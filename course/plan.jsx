import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarPlus, Check, ChevronRight, Plus, Printer, X } from 'lucide-react'
import { download, durationText, extras, keep, lessonById, put, records, state } from './progress'
import { roleById, roles } from './careers-data.js'
import { gaps, roundNames, skills } from './plan-data.js'
import {
  buildPlan,
  calendar,
  dateText,
  dayNumber,
  enoughMinutes,
  hasPlan,
  isoDay,
  levelNames,
  localDay,
  readAd,
  readiness,
  roundById,
  roundChoices,
  skillById,
  startOf,
  validDay,
} from './plan-engine.js'

const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const short = { weekday: 'short', month: 'short', day: 'numeric' }
const listText = new Intl.ListFormat('en-US')
const levelText = { must: 'Must have', nice: 'Nice to have', mentioned: 'Part of the work' }

// Today, also when the page stays open past midnight.
function useToday() {
  const [today, setToday] = useState(localDay)
  useEffect(() => {
    let id
    const wait = () => {
      const now = localDay()
      setToday(now)
      const left = startOf(isoDay(dayNumber(now) + 1)) - Date.now()
      id = setTimeout(wait, Math.min(Math.max(left, 0) + 500, 3600000))
    }
    wait()
    const look = () => !document.hidden && setToday(localDay())
    document.addEventListener('visibilitychange', look)
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  return today
}
const usePlan = (today) =>
  useMemo(() => buildPlan(extras.plan, { records, extras }, today), [state.revision, today])
const away = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : count(n, 'day') + ' left')

export function Plan({ rest = [], s }) {
  const today = useToday()
  const ready = hasPlan(extras.plan)
  return ready && rest[0] !== 'edit' ? (
    <Overview {...{ today, s }} />
  ) : (
    <Setup key={ready ? 'edit' : 'new'} {...{ today, ready }} />
  )
}

// For the home page. Nothing shows until there is a plan.
export function PlanCard() {
  const today = useToday()
  const p = usePlan(today)
  if (!p) return null
  const { next } = p
  const link = p.mode === 'past' || !next?.href ? '#plan' : next.href
  return (
    <section className="panel planCard" aria-label="Your interview plan">
      <a className="planCardMain row" href={link}>
        <span className="grow">
          <small>
            {p.mode === 'past'
              ? 'Your interview date has passed'
              : (p.date ? 'Interview: ' + away(p.away).toLowerCase() : 'Your four-week plan') +
                (next ? ' · next step' : '')}
          </small>
          <strong>
            {p.mode === 'past'
              ? 'Note what they asked, or set a new date'
              : next
                ? next.title
                : p.mode === 'today'
                  ? 'You’re prepared. Good luck today.'
                  : 'Today’s part is done'}
          </strong>
        </span>
        {next && p.mode !== 'past' && <small className="planMinutes">{next.minutes} min</small>}
        <ChevronRight size={18} />
      </a>
      <a className="subtle planCardAll" href="#plan">
        See the plan
      </a>
    </section>
  )
}

// ---- Setup: an ad if there is one, then three choices.
const isRound = (id) => /^(?:no-)?round-/.test(id)
const found = (r) => r.skills.map((x) => x.id)
function Setup({ today, ready }) {
  const saved = extras.plan
  const [ad, setAd] = useState(saved.ad)
  const [result, setResult] = useState(() => (saved.ad ? readAd(saved.ad) : null))
  const [step, setStep] = useState(ready ? 2 : 1)
  const [chosen, setChosen] = useState(saved.skills)
  const [role, setRole] = useState(saved.role)
  const [date, setDate] = useState(saved.date)
  const [company, setCompany] = useState(saved.company)
  const [minutes, setMinutes] = useState(saved.minutes)
  const [note, setNote] = useState('')
  const [sure, setSure] = useState(false)
  const heading = useRef()
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) heading.current?.focus()
    moved.current = true
  }, [step])
  const go = (n) => {
    setNote('')
    setStep(n)
    window.scrollTo(0, 0)
  }
  const read = (e) => {
    e.preventDefault()
    const r = readAd(ad)
    if (r.kind === 'empty') return setNote('Paste an ad first, or continue without one.')
    if (r.kind === 'other')
      return setNote(
        'This doesn’t look like a job ad. Paste the part with the tasks and requirements, or continue without one.',
      )
    // Reading the same ad again keeps what you removed or added.
    if (ad !== saved.ad || !result) setChosen([...found(r), ...chosen.filter(isRound)])
    setResult(r)
    if (r.role) setRole(r.role)
    go(2)
  }
  const skip = () => {
    setAd('')
    setResult(null)
    setChosen(chosen.filter(isRound))
    go(2)
  }
  const save = (e) => {
    e.preventDefault()
    if (!roleById[role]) {
      setNote('Pick a role, so the plan knows what to practice.')
      return document.getElementById('planRole')?.focus()
    }
    if (date && !validDay(date)) {
      setNote('That date doesn’t exist. Pick another one, or leave it empty.')
      return document.getElementById('planDate')?.focus()
    }
    if (date && date < today) {
      setNote('That date has passed. Pick a later one, or leave it empty.')
      return document.getElementById('planDate')?.focus()
    }
    keep('plan', {
      ad,
      role,
      date,
      minutes,
      company: company.trim(),
      skills: chosen,
      started: ready ? saved.started : today,
      done: saved.done,
    })
    location.hash = '#plan'
    window.scrollTo(0, 0)
  }
  const message = (
    <p className="planNote" role="status">
      {note}
    </p>
  )
  if (step === 1)
    return (
      <main className="wrap page slim">
        <h1 tabIndex={-1} ref={heading}>
          Your interview plan
        </h1>
        <p className="lead">Paste a job ad and get a plan for each day until the interview.</p>
        <form className="panel padded planForm" onSubmit={read}>
          <label htmlFor="planAd">Job ad</label>
          <textarea
            id="planAd"
            rows={10}
            maxLength={12000}
            value={ad}
            onChange={(e) => setAd(e.target.value)}
            placeholder="Paste the whole ad, from the title to the requirements"
            aria-describedby="planPrivate"
          />
          <small id="planPrivate">The ad stays on this computer. Nothing is sent anywhere.</small>
          {ad.length >= 12000 && (
            <small role="status">
              That’s the most that fits. Check that the requirements are in the text above.
            </small>
          )}
          {message}
          <div className="row wrapButtons">
            <button className="btn primary">
              Read the ad <ArrowRight />
            </button>
            <button type="button" className="btn" onClick={skip}>
              Continue without an ad
            </button>
          </div>
        </form>
        {ready && (
          <a className="row subtle backLink planBelow" href="#plan">
            <ArrowLeft size={16} /> Back to the plan
          </a>
        )}
      </main>
    )
  return (
    <main className="wrap page planSetup">
      {ready ? (
        <a className="row subtle backLink" href="#plan">
          <ArrowLeft size={16} /> Back to the plan
        </a>
      ) : (
        <button className="row subtle backLink" onClick={() => go(1)}>
          <ArrowLeft size={16} /> Job ad
        </button>
      )}
      <h1 tabIndex={-1} ref={heading}>
        {ready ? 'Change your plan' : 'Three quick choices'}
      </h1>
      <div className={'planColumns' + (result || ready ? '' : ' single')}>
        <form className="panel padded planForm" onSubmit={save}>
          <label htmlFor="planRole">Role</label>
          <select id="planRole" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Pick the closest one</option>
            {[...new Set(roles.map((r) => r.group))].map((g) => (
              <optgroup key={g} label={g}>
                {roles
                  .filter((r) => r.group === g)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {result && !result.role && (
            <small>The ad doesn’t make the role clear, so pick one yourself.</small>
          )}
          {result?.role && (
            <small>
              {role === result.role
                ? result.sure
                  ? `From the ad: “${result.roleWhy}”. Change it if that’s wrong.`
                  : 'A guess from the skills in the ad. Change it if that’s wrong.'
                : `The ad sounds more like ${roleById[result.role].name.toLowerCase()}. Your choice counts.`}
            </small>
          )}
          <label htmlFor="planDate">Interview date</label>
          <input
            id="planDate"
            type="date"
            value={date}
            min={today}
            onChange={(e) => setDate(e.target.value)}
            aria-describedby="planDateHelp"
          />
          <small id="planDateHelp">No date yet? Skip this field and get a rolling four-week plan.</small>
          <span id="planMinutes" className="planLabel">
            Time each day
          </span>
          <div className="pills planPills" role="group" aria-labelledby="planMinutes">
            {[15, 30, 60, 90].map((m) => (
              <button key={m} type="button" aria-pressed={m === minutes} onClick={() => setMinutes(m)}>
                {m} min
              </button>
            ))}
          </div>
          <small>Pick what you can do on a bad day. You can change it any time.</small>
          <label htmlFor="planCompany">Company (optional)</label>
          <input
            id="planCompany"
            value={company}
            maxLength={80}
            autoComplete="off"
            onChange={(e) => setCompany(e.target.value)}
          />
          {result && (
            <small className="planBelowHint">
              Check the skills and rounds from the ad below, now or later.
            </small>
          )}
          {message}
          <div className="row wrapButtons">
            <button className="btn primary">
              {ready ? 'Save the plan' : 'Make my plan'} <ArrowRight />
            </button>
            {ready && (
              <button type="button" className="btn" onClick={() => go(1)}>
                {ad ? 'Change the ad' : 'Add a job ad'}
              </button>
            )}
          </div>
          {ready && (
            <button
              type="button"
              className="subtle planRemove"
              onClick={() => {
                if (!sure) return setSure(true)
                put('plan', {})
                location.hash = '#plan'
              }}
            >
              {sure ? 'Press again to remove the plan. Your progress stays.' : 'Remove this plan'}
            </button>
          )}
        </form>
        {(result || ready) && (
          <div className="planAd">
            {result && <AdSkills {...{ result, chosen, setChosen }} />}
            {role && <Rounds {...{ ad, role, chosen, setChosen, result }} />}
            {result && <Untaught list={result.gaps} />}
          </div>
        )}
      </div>
    </main>
  )
}
function AdSkills({ result, chosen, setChosen }) {
  const listed = found(result)
  const added = chosen.filter((id) => !listed.includes(id) && skillById[id])
  const others = skills.filter((x) => !listed.includes(x.id) && !chosen.includes(x.id))
  const groups = [...new Set(others.map((x) => x.group))]
  const kept = chosen.filter((id) => skillById[id]).length
  const toggle = (id) => setChosen(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])
  const level = [levelNames[result.level], result.years && `${result.years}+ years`]
    .filter(Boolean)
    .join(', ')
  return (
    <section className="panel padded" aria-label="What the ad asks for">
      <h2>What the ad asks for</h2>
      <p className="muted" role="status">
        {listed.length
          ? `${count(kept, 'skill')} in your plan. Remove what doesn’t matter to you.`
          : 'No skill from this app was found. Add the ones you know it needs.'}
        {result.kind === 'short' && ' The ad says little, so check this list yourself.'}
      </p>
      {level && (
        <p className="planLevel">
          <b>{level}</b>
          {result.levelWhy && <small>From “{result.levelWhy}”</small>}
        </p>
      )}
      {['must', 'mentioned', 'nice'].map((l) => {
        const list = result.skills.filter((x) => x.level === l)
        return (
          list.length > 0 && (
            <div key={l}>
              <h3>{levelText[l]}</h3>
              <ul className="planSkills">
                {list.map((x) => (
                  <SkillRow key={x.id} hit={x} on={chosen.includes(x.id)} toggle={toggle} />
                ))}
              </ul>
            </div>
          )
        )
      })}
      {added.length > 0 && (
        <div>
          <h3>Added by you</h3>
          <ul className="planSkills">
            {added.map((id) => (
              <SkillRow key={id} hit={{ id, words: [], lines: [] }} on toggle={toggle} />
            ))}
          </ul>
        </div>
      )}
      <label className="planAdd">
        Add a skill
        <select value="" onChange={(e) => e.target.value && toggle(e.target.value)}>
          <option value="">Pick one</option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {others
                .filter((x) => x.group === g)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
    </section>
  )
}
// The rounds that the plan practices, each with its reason and a switch.
function Rounds({ ad, role, chosen, setChosen, result }) {
  const list = roundChoices({ ad, role, skills: chosen })
  const last = list.filter((r) => r.on && r.kind !== 'assist').length === 1
  const others = (result?.rounds || []).filter((r) => !roundById[r.id].kind)
  const toggle = (r) => {
    const rest = chosen.filter((id) => !id.endsWith('round-' + r.kind))
    if (r.on === r.usual) rest.push((r.on ? 'no-' : '') + 'round-' + r.kind)
    setChosen(rest)
  }
  const reason = (r) => {
    if (!r.on) return 'Not in your plan'
    if (r.why === 'ad') return `From the ad: “${r.word}”`
    if (r.why === 'skill') return `A guess, because the ad asks for ${r.word}`
    if (r.why === 'you') return 'Added by you'
    return r.kind === 'assist' ? 'Some coding rounds allow one now' : 'Common for this role'
  }
  return (
    <section className="panel padded" aria-label="Rounds to practice">
      <h2>Rounds to practice</h2>
      <p className="muted">Turn off what you know won’t come up.</p>
      <ul className="planRounds">
        {list.map((r) => (
          <li key={r.kind} className={r.on ? '' : 'off'}>
            <label className="row">
              <input
                type="checkbox"
                checked={r.on}
                disabled={r.on && last && r.kind !== 'assist'}
                onChange={() => toggle(r)}
              />
              <span className="grow">
                <strong>{roundNames[r.kind]}</strong>
                <small>{reason(r)}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <p className="muted">
          The ad also names: {listText.format(others.map((r) => roundById[r.id].name.toLowerCase()))}.{' '}
          {others.length > 1 ? 'Their lessons are' : 'The lesson for it is'} in the core of the plan.
        </p>
      )}
    </section>
  )
}
function SkillRow({ hit, on, toggle }) {
  const { name } = skillById[hit.id]
  return (
    <li className={on ? '' : 'off'}>
      <span className="grow">
        <strong>{name}</strong>
        {hit.words.length > 0 && (
          <details>
            <summary>
              Found: <q>{hit.words.slice(0, 4).join('”, “')}</q>
            </summary>
            {hit.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
            {!hit.lines.length && <p>In a heading or a short list.</p>}
          </details>
        )}
      </span>
      <button
        type="button"
        className="icon"
        aria-label={(on ? 'Remove ' : 'Put back ') + name}
        onClick={() => toggle(hit.id)}
      >
        {on ? <X /> : <Plus />}
      </button>
    </li>
  )
}
const gapData = Object.fromEntries(gaps.map((g) => [g.id, g]))
function Untaught({ list }) {
  if (!list.length) return null
  return (
    <div className="panel padded planGaps">
      <h2>Not taught here</h2>
      <p className="muted">The ad also asks for these. Plan some time for them outside this app.</p>
      <ul>
        {list.map((g) => (
          <li key={g.id}>
            <strong>{gapData[g.id].name}</strong>
            <small>
              {g.id === 'clearance' ? 'Conditions' : levelText[g.level]} · found “
              {g.words.slice(0, 3).join('”, “')}”
            </small>
            <p>{gapData[g.id].advice}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---- The plan
const kindTag = { light: 'Light day', calm: 'Calm day' }
function Item({ x, today = false }) {
  const tick = () => {
    const done = extras.plan.done
    keep('plan', { done: x.done ? done.filter((id) => id !== x.manual) : [...done, x.manual] })
  }
  const label = (
    <span className="grow">
      {x.title}
      <small>{x.done ? 'Done' : x.note + ' · ' + x.minutes + ' min'}</small>
    </span>
  )
  return (
    <li className={'planItem row' + (x.done ? ' done' : '')}>
      {x.manual && today ? (
        <button className="tickButton" aria-pressed={x.done} aria-label={'Done: ' + x.title} onClick={tick}>
          <span className="tick">{x.done && <Check size={14} strokeWidth={3} />}</span>
        </button>
      ) : (
        <span className="tickButton">
          <span className="tick">{x.done && <Check size={14} strokeWidth={3} />}</span>
        </span>
      )}
      {x.href ? (
        <a className="row grow" href={x.href}>
          {label}
          <ChevronRight size={17} />
        </a>
      ) : (
        <span className="row grow">{label}</span>
      )}
    </li>
  )
}
const DayRow = ({ d }) => (
  <li className={'planDay ' + d.kind}>
    <span className="planDate">
      {dateText(d.date, short)}
      <small>{d.minutes} min</small>
    </span>
    <span className="planTitles">
      {kindTag[d.kind] && <b>{kindTag[d.kind]}</b>}
      {d.items.map((x) => (
        <span key={x.id} className={x.done ? 'done' : x.kind === 'mock' ? 'mock' : ''}>
          {x.title}
          {x.done && <span className="srOnly"> (done)</span>}
        </span>
      ))}
    </span>
  </li>
)
function NextStep({ p, today, s }) {
  const { next, mode } = p
  const items = p.days[0]?.items || []
  const left = items.filter((x) => !x.done)
  const others = items.filter((x) => x !== next)
  const kind = p.days[0]?.kind
  const last = Math.max(
    0,
    ...[...s.days].map((d) => {
      const [y, m, n] = d.split('-').map(Number)
      const iso = [y, String(m).padStart(2, '0'), String(n).padStart(2, '0')].join('-')
      return iso < today ? dayNumber(iso) : 0
    }),
  )
  const begun = dayNumber(extras.plan.started)
  const missed = dayNumber(today) - Math.max(last, begun) - 1
  const tick = () => keep('plan', { done: [...extras.plan.done, next.manual] })
  if (mode === 'past')
    return (
      <section className="panel padded planNext" aria-label="Next step">
        <h2>How did it go?</h2>
        <p>Write down the questions while you remember them. They’re the best practice for the next one.</p>
        <div className="row wrapButtons">
          <a className="btn primary" href="#plan/edit">
            Set a new date <ArrowRight />
          </a>
          <a className="btn" href="#stories">
            Open your stories
          </a>
        </div>
      </section>
    )
  if (mode === 'today')
    return (
      <section className="panel padded planNext" aria-label="Next step">
        <h2>It’s today</h2>
        <p>
          Nothing new to learn now. Eat something, open the link or leave early, and read one story once.
        </p>
        <div className="row wrapButtons">
          <a className="btn primary" href="#stories">
            Read one story <ArrowRight />
          </a>
        </div>
      </section>
    )
  return (
    <section className="panel padded planNext" aria-label="Next step">
      {missed >= 2 && (
        <p className="planBack">Welcome back. The plan starts again from today, and nothing is overdue.</p>
      )}
      <small>{next ? 'Next step · ' + next.minutes + ' min' : 'Today'}</small>
      <h2>{next ? next.title : 'Done for today'}</h2>
      <p>
        {next
          ? next.note
          : kind === 'calm'
            ? 'Stop here. Sleep helps more than another lesson.'
            : 'That’s enough. Anything more is a bonus.'}
      </p>
      <div className="row wrapButtons">
        {next?.href && (
          <a className="btn primary" href={next.href}>
            {/^Finish/.test(next.title) ? 'Continue' : 'Start'} <ArrowRight />
          </a>
        )}
        {next?.manual && (
          <button className={'btn' + (next.href ? '' : ' primary')} onClick={tick}>
            <Check /> Mark as done
          </button>
        )}
        {!next && p.tomorrow?.href && kind !== 'calm' && (
          <a className="btn" href={p.tomorrow.href}>
            Get ahead: {p.tomorrow.title}
          </a>
        )}
      </div>
      {others.length > 0 && <h3 className="planThen">{next ? 'Also today' : 'Finished today'}</h3>}
      <ol className="planToday">
        {others.map((x) => (
          <Item key={x.id} x={x} today />
        ))}
      </ol>
      <p className="muted" role="status">
        {items.length - left.length} of {items.length} done today
        {kind === 'light' && '. This is your lighter day of the week'}
        {kind === 'calm' && '. Keep the evening free'}
        {p.days[0].over && `. A round runs in one go, so today is longer than ${p.minutes} minutes`}.
      </p>
    </section>
  )
}
function Left({ p, today }) {
  const { left } = p
  const enough = useMemo(
    () => (left.core.length ? enoughMinutes(extras.plan, { records, extras }, today) : 0),
    [state.revision, today],
  )
  const more = [
    left.deeper && `${count(left.deeper, 'deeper lesson')} (${durationText(left.deeperMinutes)})`,
    left.problems && count(left.problems, 'coding problem'),
    left.stories && count(left.stories, 'story', 'stories'),
  ].filter(Boolean)
  const span = p.date
    ? `${count(p.days.length, 'day')} at ${p.minutes} minutes`
    : `Four weeks at ${p.minutes} minutes`
  return (
    <section className="panel padded planLeft">
      <h2>{left.core.length ? 'What doesn’t fit' : 'The core fits'}</h2>
      {left.core.length ? (
        <>
          <p>
            {span} {p.date && p.days.length === 1 ? 'isn’t' : 'aren’t'} enough for everything.{' '}
            {count(left.core.length, 'core lesson')} {left.core.length === 1 ? 'is' : 'are'} left out. If
            you find extra time, start at the top:
          </p>
          <ul className="plain">
            {left.core.slice(0, 5).map((id) => (
              <li key={id}>
                <a className="accent" href={'#learn/' + id}>
                  {lessonById[id].title}
                </a>
              </li>
            ))}
            {left.core.length > 5 && <li>and {left.core.length - 5} more</li>}
          </ul>
          {enough > 0 && (
            <button className="btn small" onClick={() => keep('plan', { minutes: enough })}>
              Fit them in with {enough} minutes a day
            </button>
          )}
        </>
      ) : (
        <p>All core lessons for this role and ad have a place.</p>
      )}
      {more.length > 0 && (
        <p className="muted">
          Also left out: {listText.format(more)}. The plan puts first what an interview for this role is
          most likely to test.
        </p>
      )}
      {left.cut > 0 && <p className="muted">The plan shows one year. The rest comes closer to the date.</p>}
    </section>
  )
}
function Ready({ today }) {
  const rounds = useMemo(() => readiness(extras.plan, { records, extras }, today), [state.revision, today])
  return (
    <section className="panel padded planReady">
      <h2>Practice for each round</h2>
      <ul>
        {rounds.map((r) => (
          <li key={r.kind}>
            <span className="row between">
              <strong>{r.name}</strong>
              <b>{r.score}%</b>
            </span>
            <span className="planBar" aria-hidden="true">
              <i style={{ transform: `scaleX(${r.score / 100})` }} />
            </span>
            <small>{r.parts.join(' · ')}</small>
            {r.next && (
              <a className="accent" href={r.next[1]}>
                {r.next[0]}
                <span className="srOnly"> for {r.name}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
      <details>
        <summary>What the number means</summary>
        <p>
          It’s the share of the practice for this round that you’ve done here. Mock rounds count more when
          you score well, and only from the last 45 days.
        </p>
        <p>
          It doesn’t know what you learned elsewhere, and it doesn’t predict an offer. An honest mock round
          often tells you more than the number.
        </p>
      </details>
    </section>
  )
}
function Export({ p, today }) {
  const [time, setTime] = useState('')
  const [range, setRange] = useState('14')
  const [note, setNote] = useState('')
  const save = (e) => {
    e.preventDefault()
    const file = calendar(p, { company: extras.plan.company, time, days: Number(range) })
    download('interview-plan-' + today + '.ics', file, 'text/calendar;charset=utf-8')
    setNote('Saved to your downloads. Open the file to add it to your calendar.')
  }
  return (
    <details className="panel padded planExport">
      <summary>
        <h2>Calendar and paper</h2>
      </summary>
      <form className="planForm" onSubmit={save}>
        <label htmlFor="planRange">Days</label>
        <select id="planRange" value={range} onChange={(e) => setRange(e.target.value)}>
          <option value="14">Next two weeks</option>
          <option value="366">The whole plan</option>
        </select>
        <label htmlFor="planTime">Start time (optional)</label>
        <input id="planTime" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        <small>
          Without a time, each day gets an all-day entry. The plan changes as you go, so two weeks is
          usually enough.
        </small>
        <div className="row wrapButtons">
          <button className="btn">
            <CalendarPlus /> Save calendar file
          </button>
          <button type="button" className="btn" onClick={() => window.print()}>
            <Printer /> Print
          </button>
        </div>
        <p className="planNote" role="status">
          {note}
        </p>
      </form>
    </details>
  )
}
function Overview({ today, s }) {
  const p = usePlan(today)
  const { company, ad } = extras.plan
  const missing = useMemo(() => (ad ? readAd(ad).gaps : []), [ad])
  // Paper shows every week, also the folded ones.
  useEffect(() => {
    let opened = []
    const before = () => {
      opened = [...document.querySelectorAll('.planWeek:not([open])')]
      for (const d of opened) d.open = true
    }
    const after = () => {
      for (const d of opened) d.open = false
      opened = []
    }
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])
  const weeks = []
  for (let i = 7; i < p.days.length; i += 7) weeks.push(p.days.slice(i, i + 7))
  const open = p.mode === 'date' || p.mode === 'rolling'
  return (
    <main className="wrap page planPage">
      <div className="row between pageTitle">
        <div>
          <h1 tabIndex={-1}>{open && p.date ? away(p.away) : 'Your interview plan'}</h1>
          <p className="planSub">
            {roleById[p.role].name}
            {company && ' at ' + company}
            {p.date && ' · ' + dateText(p.date)}
            {!p.date && ' · no date yet, so the next four weeks'}
          </p>
        </div>
        <a className="btn small planEdit" href="#plan/edit">
          Change
        </a>
      </div>
      <div className="planColumns">
        <div className="stack">
          <NextStep {...{ p, today, s }} />
          {open && p.days.length > 1 && (
            <section className="panel padded planWeekNow">
              <h2>{p.days.length > 7 ? 'The next days' : 'Until the interview'}</h2>
              <ol className="planDays">
                {p.days.slice(1, 7).map((d) => (
                  <DayRow key={d.date} d={d} />
                ))}
                {p.date && p.away < 7 && (
                  <li className="planDay interview">
                    <span className="planDate">{dateText(p.date, short)}</span>
                    <span className="planTitles">
                      <b>Interview{company && ': ' + company}</b>
                    </span>
                  </li>
                )}
              </ol>
            </section>
          )}
          {weeks.length > 0 && (
            <section className="planWeeks" aria-label="Later weeks">
              <h2 className="groupTitle">Later</h2>
              {weeks.map((w) => {
                const rounds = w.filter((d) => d.kind === 'mock').length
                return (
                  <details key={w[0].date} className="panel planWeek">
                    <summary>
                      <span className="grow">
                        {dateText(w[0].date, { month: 'short', day: 'numeric' })}
                        {w.length > 1 &&
                          ' to ' + dateText(w.at(-1).date, { month: 'short', day: 'numeric' })}
                      </span>
                      <small>
                        {durationText(w.reduce((t, d) => t + d.minutes, 0))}
                        {rounds > 0 && ' · ' + count(rounds, 'mock round')}
                      </small>
                    </summary>
                    <ol className="planDays">
                      {w.map((d) => (
                        <DayRow key={d.date} d={d} />
                      ))}
                    </ol>
                  </details>
                )
              })}
              <p className="muted">
                These days are a forecast. The plan is made again every day from what’s still open.
              </p>
            </section>
          )}
        </div>
        <div className="stack">
          {p.mode !== 'past' && <Ready today={today} />}
          {open && <Left {...{ p, today }} />}
          <Untaught list={missing} />
          {open && <Export {...{ p, today }} />}
        </div>
      </div>
    </main>
  )
}
