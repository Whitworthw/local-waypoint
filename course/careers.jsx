import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CalendarCheck,
  Check,
  FileText,
  Map as Route,
  MessageSquare,
  Mic,
  Puzzle,
  Zap,
} from 'lucide-react'
import { countUnit, byUnit, extras, keep, lessonById, passes, paths, selectPath } from './progress'
import { Bar, href } from './shared'
import { mastery } from './quiz.js'
import { roundTopics } from './plan-data.js'
import { cultures, market, missing, readOn, roleById, roles, sources, weeks } from './careers-data.js'

const dateText = (d) =>
  new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const Source = ({ id }) => (
  <a className="source" href={sources[id][2]} target="_blank" rel="noopener noreferrer">
    {sources[id][0]}: {sources[id][1]} <ArrowUpRight size={14} />
  </a>
)
export function Careers({ rest }) {
  if (rest[0] === 'sources') return <Sources />
  const role = roleById[rest[0]]
  return role ? <Role role={role} /> : <Overview />
}
const ready = (role) => role.skills.filter(([, id]) => passes(lessonById[id])).length
function Overview() {
  const groups = [...new Set(roles.map((r) => r.group))]
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Get hired in 2027</h1>
      <p className="lead">
        Pick a role. You’ll see what it needs, how large companies test it and what to practice first.
      </p>
      <div className="duo prepare">
        <a className="panel padded row shortcut" href="#plan">
          <CalendarCheck className="accent" />
          <span className="grow">
            <strong>Interview plan</strong>
            <small>From your date and the job ad to one step a day</small>
          </span>
          <ArrowRight size={18} />
        </a>
        <a className="panel padded row shortcut" href="#resume">
          <FileText className="accent" />
          <span className="grow">
            <strong>Résumé check</strong>
            <small>What a job ad asks for that yours doesn’t show</small>
          </span>
          <ArrowRight size={18} />
        </a>
        <a className="panel padded row shortcut" href="#stories">
          <Mic className="accent" />
          <span className="grow">
            <strong>Story bank</strong>
            <small>Your best stories, ready to tell in two minutes</small>
          </span>
          <ArrowRight size={18} />
        </a>
        <a className="panel padded row shortcut" href="#room">
          <MessageSquare className="accent" />
          <span className="grow">
            <strong>Interview room</strong>
            <small>A timed round, follow-up questions and a scorecard</small>
          </span>
          <ArrowRight size={18} />
        </a>
      </div>
      {groups.map((g) => (
        <section key={g}>
          <h2 className="groupTitle">{g}</h2>
          <div className="roleGrid">
            {roles
              .filter((r) => r.group === g)
              .map((r) => (
                <a key={r.id} className="panel roleCard" href={'#careers/' + r.id}>
                  <strong>{r.name}</strong>
                  <p>{r.does}</p>
                  <span className="row between">
                    <small>
                      {ready(r)} of {r.skills.length} skills
                    </small>
                    <ArrowRight size={17} />
                  </span>
                </a>
              ))}
          </div>
        </section>
      ))}
      <h2 className="groupTitle">What employers say about 2027</h2>
      <div className="facts">
        {market.map((m) => (
          <div className="panel fact" key={m.n + m.lesson}>
            <strong>{m.n}</strong>
            <p>{m.text}</p>
            <a href={href(lessonById[m.lesson])} className="accent">
              {lessonById[m.lesson].title}
            </a>
            <a className="source" href={m.url} target="_blank" rel="noopener noreferrer">
              {m.from} <ArrowUpRight size={14} />
            </a>
          </div>
        ))}
      </div>
      <h2 className="groupTitle">How five large companies differ</h2>
      <div className="panel cultures">
        {cultures.map(([name, text, id, lesson]) => (
          <div key={name}>
            <strong>{name}</strong>
            <p>{text}</p>
            <span>
              <a href={href(lessonById[lesson])} className="accent">
                Practice: {lessonById[lesson].title}
              </a>
              <Source id={id} />
            </span>
          </div>
        ))}
      </div>
      <a className="btn sourcesLink" href="#careers/sources">
        What was read, and what isn’t public
      </a>
    </main>
  )
}
// The practice pages that fit how this role is interviewed.
const coded = ['frontend', 'backend', 'manager', 'customer']
function practiceFor(role) {
  const topic = roundTopics.role[role.id]?.split(' ')[0]
  return [
    [topic ? '#room/' + topic : '#room', MessageSquare, 'Mock round', 'Out loud, with follow-up questions'],
    ...(coded.includes(role.id)
      ? [
          ['#problems', Puzzle, 'Coding problems', 'JavaScript, TypeScript or Python'],
          ['#assist', Bot, 'Round with an AI assistant', 'Direct it and catch its mistakes'],
        ]
      : []),
    ['#stories', Mic, 'Story bank', 'Your best stories in two minutes'],
  ]
}
function Role({ role }) {
  const next = role.skills.find(([, id]) => !passes(lessonById[id])) || role.skills[0]
  const lesson = lessonById[next[1]]
  const path = paths.find((p) => p.id === role.path)
  // The setup page starts with this role already picked.
  const startPlan = () => extras.plan.started || keep('plan', { role: role.id })
  return (
    <main className="wrap page role">
      <a className="row subtle backLink" href="#careers">
        <ArrowLeft size={16} /> All roles
      </a>
      <h1 tabIndex={-1}>{role.name}</h1>
      <p className="lead">{role.does}</p>
      <div className="row wrapButtons roleStart">
        <a className="btn primary" href={href(lesson)}>
          {ready(role) ? 'Continue' : 'Start'}: {lesson.title} <ArrowRight />
        </a>
        {path && (
          <a className="btn" href="#path" onClick={() => selectPath(path.id)}>
            <Route /> Open the full path
          </a>
        )}
      </div>
      <section className="panel padded">
        <h2>What you need to show</h2>
        <ul className="skills">
          {role.skills.map(([text, id, module]) => {
            const unit = byUnit[module]
            const done = passes(lessonById[id])
            const known = mastery(module, extras.quick.cards)
            return (
              <li key={id} className={done ? 'done' : ''}>
                <span className="tick">{done && <Check size={15} strokeWidth={3} />}</span>
                <a className="grow" href={href(lessonById[id])}>
                  <strong>{text}</strong>
                  <small>
                    {unit.title} · {countUnit(unit)} of {unit.lessons.length} lessons
                  </small>
                  <Bar value={countUnit(unit)} max={unit.lessons.length} />
                </a>
                <a
                  className="btn small"
                  href={'#quick/test/' + module}
                  aria-label={'Micro test: ' + unit.title}
                >
                  <Zap /> {known.known ? known.known + '/' + known.total : 'Test'}
                </a>
              </li>
            )
          })}
        </ul>
      </section>
      <section className="panel padded">
        <h2>How it’s tested</h2>
        <dl className="rounds">
          {role.rounds.map(([name, text, id]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {text}
                <Source id={id} />
              </dd>
            </div>
          ))}
        </dl>
        {role.gap && <p className="muted">{role.gap}</p>}
        <p className="muted">
          Read on {dateText(readOn)}. Companies change their process, so ask your recruiter.
        </p>
      </section>
      <section className="panel padded">
        <h2>Prove it</h2>
        <p>{role.task}</p>
      </section>
      <h2 className="groupTitle">Practice the interview</h2>
      <div className="duo pairs prepare">
        {practiceFor(role).map(([to, I, title, note]) => (
          <a className="panel padded row shortcut" href={to} key={title}>
            <I className="accent" />
            <span className="grow">
              <strong>{title}</strong>
              <small>{note}</small>
            </span>
            <ArrowRight size={18} />
          </a>
        ))}
      </div>
      <div className="row between planLine">
        <h2 className="groupTitle">Your four weeks</h2>
        <a className="btn small" href="#plan" onClick={startPlan}>
          <CalendarCheck /> {extras.plan.started ? 'Open your plan' : 'Plan it day by day'}
        </a>
      </div>
      <ol className="weeks4">
        {weeks.map(([when, title, text, ids]) => (
          <li className="panel" key={when}>
            <small>{when}</small>
            <strong>{title}</strong>
            <p>{text}</p>
            {ids.map((id) => (
              <a key={id} className="accent" href={href(lessonById[id])}>
                {lessonById[id].title}
              </a>
            ))}
          </li>
        ))}
      </ol>
    </main>
  )
}
function Sources() {
  return (
    <main className="wrap page slim">
      <a className="row subtle backLink" href="#careers">
        <ArrowLeft size={16} /> Careers
      </a>
      <h1 tabIndex={-1}>What was read</h1>
      <p className="lead">
        These public pages were read on {dateText(readOn)}. The lessons use their ideas in new words, with
        new examples.
      </p>
      <section className="panel padded">
        <ul className="sourceList">
          {Object.keys(sources).map((id) => (
            <li key={id}>
              <Source id={id} />
            </li>
          ))}
        </ul>
      </section>
      <section className="panel padded">
        <h2>What isn’t here</h2>
        <ul className="plain">
          {missing.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </section>
      <p className="muted">
        Local Waypoint isn’t connected to any of these companies. It can prepare you, but it can’t promise a
        job.
      </p>
    </main>
  )
}
