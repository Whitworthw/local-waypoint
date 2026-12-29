import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleCheck,
  CircleMinus,
  Code as CodeIcon,
  Eye,
  EyeOff,
  LifeBuoy,
  MessageSquare,
  Network,
  Pause,
  Play,
  Route,
  Send,
  Timer,
  XCircle,
} from 'lucide-react'
import { extras, keep, markDay, passes, lessonById } from './progress'
import { roles } from './careers-data.js'
import { levels, problemById } from './bank/index.js'
import {
  basis,
  dimensions,
  limits,
  loops,
  marks,
  people,
  personById,
  quickReplies,
  readings,
  selfChecks,
} from './room-data.js'
import { schedule } from './judge.js'
import * as engine from './room-engine.js'
import { Text } from './shared'
import { Code } from './editor'
import { Workbench } from './problems'
import { celebrate, tone } from './flair'

// Typing is saved after a short wait, everything else right away.
let waiting = null
let timer
function flush() {
  clearTimeout(timer)
  if (!waiting) return
  const session = waiting
  waiting = null
  keep('room', { session: engine.writeSession(session) })
}
addEventListener('pagehide', flush)
// `live` says whether this tab shows the open round right now.
function useSession(live) {
  const [session, set] = useState(() => {
    flush()
    return engine.readSession(extras.room.session)
  })
  const now = useRef(session)
  // Another tab saved something. Show that, and leave an open round to the other tab,
  // because two clocks in one round would overwrite each other.
  const [elsewhere, setElsewhere] = useState(false)
  const away = useRef(false)
  const leaveIt = (on) => {
    away.current = on
    setElsewhere(on)
  }
  useEffect(() => {
    const changed = (e) => {
      if (e.key !== null && !e.key.endsWith('app:room')) return
      clearTimeout(timer)
      waiting = null
      now.current = engine.readSession(extras.room.session)
      set(now.current)
      leaveIt(live && !!openRound(now.current))
    }
    addEventListener('storage', changed)
    return () => removeEventListener('storage', changed)
  }, [live])
  useEffect(() => {
    if (!live) leaveIt(false)
  }, [live])
  const takeOver = () => {
    leaveIt(false)
    act((x) => x)
  }
  const update = (patch, soon) => {
    now.current = { ...now.current, damaged: false, ...patch }
    set(now.current)
    waiting = now.current
    clearTimeout(timer)
    if (soon) timer = setTimeout(flush, 500)
    else flush()
  }
  // `change` gets the round and returns the next one.
  const act = (change, soon) => {
    if (away.current) return
    const { round } = now.current
    if (round) update({ round: change(engine.tick(round)) }, soon)
  }
  return { session, update, act, now, elsewhere, takeOver }
}
const go = (hash) => {
  if (location.hash === '#' + hash) dispatchEvent(new Event('hashchange'))
  else location.hash = hash
}
const roleName = (id) => roles.find((r) => r.id === id)?.name || 'Interview'
const myRole = (s) =>
  Object.hasOwn(loops, extras.plan.role)
    ? extras.plan.role
    : roles.find((r) => r.path === s.path.id && Object.hasOwn(loops, r.id))?.id || ''
const roundName = (r) =>
  r.kind === 'coding' ? problemById[r.topic].title : engine.roundTitle(engine.talkById[r.topic])
const dayText = (at) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const clock = (ms) => {
  const s = Math.floor(Math.abs(ms) / 1000)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}
const openRound = (session) => (session.round && session.round.stage !== 'score' ? session.round : null)

export function Room({ rest, theme, s }) {
  const [kind, extra] = rest
  const store = useSession(kind === 'live')
  const props = { store, s, theme }
  if (kind === 'live' && store.session.round) return <Live {...props} />
  if (kind === 'coding') return <CodingSetup {...props} level={Number(extra)} />
  if (kind === 'design' || kind === 'role') return <TalkList {...props} kind={kind} />
  if (kind === 'loop') return <Loop {...props} />
  if (kind === 'history') return <History />
  if (Object.hasOwn(engine.talkById, kind || ''))
    return <TalkSetup {...props} lesson={engine.talkById[kind]} />
  return <Overview {...props} />
}
const Back = ({ to = 'room', children = 'Interview room' }) => (
  <a className="row subtle backLink" href={'#' + to}>
    <ArrowLeft size={16} /> {children}
  </a>
)

// ---- First screen

function Overview({ store, s }) {
  const { session } = store
  const { runs } = extras.room
  const role = myRole(s)
  const first = engine.recommend({ session, runs, role })
  const step = session.loop && session.loop.steps[engine.loopNext(session.loop)]
  const round = session.round
  let card
  if (first.type === 'open')
    card = [
      'Your open round',
      roundName(round),
      'Everything is where you left it. ' +
        (engine.left(round) > 0
          ? 'You have ' + engine.minutesText(engine.left(round)) + ' left.'
          : 'The time is up, and you can still finish.'),
      'live',
      'Continue',
    ]
  else if (first.type === 'loop')
    card = [
      'Next in your loop',
      engine.loopStepTitle(step),
      roleName(session.loop.role) + ', about ' + engine.loopStepMinutes(step) + ' minutes.',
      'loop',
      'Open the loop',
    ]
  else if (first.type === 'coding')
    card = [
      'Recommended',
      'Coding round',
      levels[first.level - 1] +
        ' level, about ' +
        engine.codingLength(first.level) +
        ' minutes. You ask, plan, write, test and explain, like in a real one.',
      'coding/' + first.level,
      'Set it up',
    ]
  else {
    const l = engine.talkById[first.topic]
    card = [
      'Recommended',
      engine.roundTitle(l),
      'About ' + engine.talkMinutes(l) + ' minutes. You answer out loud, one question at a time.',
      l.id,
      'Set it up',
    ]
  }
  const count = (kind) => engine.talkRounds.filter((l) => engine.kindOf(l) === kind).length
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Interview room</h1>
      <p className="lead">
        A mock interview with a clock, an interviewer and an honest scorecard. The interviewer is scripted
        and works offline, so nobody is watching.
      </p>
      {session.damaged && (
        <p className="panel padded roomNote" role="status">
          A saved round couldn’t be opened completely, so what didn’t fit was left out. Your finished rounds
          are safe.
        </p>
      )}
      <a className="panel padded roomFirst" href={'#room/' + card[3]}>
        <span className="grow">
          <span className="eyebrow">{card[0]}</span>
          <h2>{card[1]}</h2>
          <p>{card[2]}</p>
        </span>
        <span className="btn primary">
          {card[4]} <ArrowRight />
        </span>
      </a>
      <h2 className="groupTitle">All rounds</h2>
      <div className="roomKinds roomFour">
        {[
          [
            'coding',
            CodeIcon,
            'Coding',
            'One problem in JavaScript, TypeScript or Python. You never see its topic.',
          ],
          [
            'design',
            Network,
            'System design',
            count('design') + ' rounds about interfaces, services and AI products.',
          ],
          [
            'role',
            MessageSquare,
            'Behavioral and role',
            count('role') + ' rounds for people, product, operations, planning and more.',
          ],
          [
            'loop',
            Route,
            'Full loop',
            'Several rounds for one role, with breaks. Spread them over days if you like.',
          ],
        ].map(([to, Icon, title, words]) => (
          <a className="panel roomKind" key={to} href={'#room/' + to}>
            <Icon className="accent" aria-hidden="true" />
            <span className="grow">
              <strong>{title}</strong>
              <small>{words}</small>
            </span>
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        ))}
      </div>
      {runs.length > 0 && <Runs runs={runs} short />}
    </main>
  )
}
const kindNames = { coding: 'Coding', design: 'System design', role: 'Behavioral and role' }
function RunTitle({ r }) {
  const title = engine.topicTitle(r)
  const href =
    r.kind === 'coding'
      ? Object.hasOwn(problemById, r.topic) && '#problems/' + r.topic
      : Object.hasOwn(engine.talkById, r.topic) && '#room/' + r.topic
  return href ? (
    <a className="roomAgain" href={href}>
      {title}
    </a>
  ) : (
    <strong>{title}</strong>
  )
}
function Runs({ runs, short }) {
  const shown = [...runs].reverse().slice(0, short ? 4 : 100)
  const trends = Object.keys(kindNames)
    .map((kind) => [kind, engine.trend(runs, kind)])
    .filter(([, t]) => t)
  return (
    <section>
      <div className="row between roomRunsHead">
        {short && <h2 className="groupTitle">Your last rounds</h2>}
        {short && runs.length > 4 && (
          <a className="subtle row" href="#room/history">
            See all {runs.length}
          </a>
        )}
      </div>
      {trends.length > 0 && (
        <div className="roomTrends">
          {trends.map(([kind, t]) => {
            const last = runs.filter((r) => r.kind === kind).slice(-8)
            return (
              <div className="panel roomTrend" key={kind}>
                <div className="roomColumns" aria-hidden="true">
                  {last.map((r) => (
                    <i key={r.at} style={{ height: Math.max(6, engine.averageOf(r) * 25) + '%' }} />
                  ))}
                </div>
                <div>
                  <strong>{kindNames[kind]}</strong>
                  <small>{t.text}</small>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <ul className="panel roomRuns">
        {shown.map((r) => (
          <li key={r.at}>
            <span className="grow">
              <RunTitle r={r} />
              <small>
                {dayText(r.at)} · {kindNames[r.kind] || 'Round'} · {r.minutes} min
              </small>
              {!short && Object.keys(r.scores).some((id) => dimensions[id]) && (
                <small className="roomScores">
                  {Object.entries(r.scores)
                    .filter(([id]) => dimensions[id])
                    .map(([id, n]) => (
                      <span key={id}>
                        {dimensions[id][0]} <b>{n}</b>
                      </span>
                    ))}
                </small>
              )}
              {r.note && <small>{r.note}</small>}
            </span>
            <span className="roomAverage">
              {engine.averageOf(r).toFixed(1)}
              <small>of 4</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
function History() {
  return (
    <main className="wrap page slim">
      <Back />
      <h1 tabIndex={-1}>Finished rounds</h1>
      {extras.room.runs.length ? (
        <Runs runs={extras.room.runs} />
      ) : (
        <p>Nothing here yet. Your first scorecard will show up after a round.</p>
      )}
    </main>
  )
}

// ---- Setting up

function Pick({ legend, name, options, value, set }) {
  return (
    <fieldset className="roomPick">
      <legend>{legend}</legend>
      <div>
        {options.map(([id, title, about]) => (
          <label key={id} className={about ? 'wide' : ''}>
            <input type="radio" name={name} checked={value === id} onChange={() => set(id)} />
            <span>
              {title}
              {about && <small>{about}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
const PickPerson = ({ prefs, set }) => (
  <Pick
    legend="Interviewer"
    name="person"
    value={prefs.person}
    set={(person) => set({ person })}
    options={people.map((p) => [p.id, p.name + ' · ' + p.style, p.about])}
  />
)
const More = (props) => (
  <details className="roomExtra">
    <summary>Interviewer: {personById[props.prefs.person].name}. Change this or hide the clock</summary>
    <PickPerson {...props} />
    <HideClock {...props} />
  </details>
)
const HideClock = ({ prefs, set }) => (
  <label className="row between switchRow">
    <span>
      Hide the clock
      <small>The interviewer still tells you when time gets short.</small>
    </span>
    <input
      type="checkbox"
      role="switch"
      checked={prefs.hide}
      onChange={(e) => set({ hide: e.target.checked })}
    />
  </label>
)
const OpenNotice = ({ session }) =>
  openRound(session) ? (
    <p className="roomNote panel padded">
      “{roundName(session.round)}” is still open. A new round replaces it without a score.{' '}
      <a className="accent" href="#room/live">
        Go back to it
      </a>
    </p>
  ) : null
function CodingSetup({ store, level }) {
  const { session, update } = store
  const { prefs } = session
  const [choice, choose] = useState(level >= 1 && level <= 3 ? level : prefs.level)
  const [length, setLength] = useState(0)
  const set = (patch) => update({ prefs: { ...store.now.current.prefs, ...patch } })
  const lang = prefs.lang || extras.problems.lang
  const minutes = length || engine.codingLength(choice)
  const start = () => {
    const problem = engine.pickProblem({
      level: choice,
      lang,
      runs: extras.room.runs,
      solved: extras.problems.solved,
    })
    const round = engine.startCoding({
      problem,
      lang,
      length: minutes,
      person: prefs.person,
      hide: prefs.hide,
    })
    update({ prefs: { ...store.now.current.prefs, lang, level: choice }, round })
    go('room/live')
  }
  return (
    <main className="wrap page slim">
      <Back />
      <h1 tabIndex={-1}>Coding round</h1>
      <p className="lead">
        One problem. You ask questions, plan, write, test and explain. The settings below are a good start.
      </p>
      <OpenNotice session={session} />
      <section className="panel padded roomSetup">
        <Pick
          legend="Language"
          name="lang"
          options={engine.languages}
          value={lang}
          set={(v) => set({ lang: v })}
        />
        <Pick
          legend="Level"
          name="level"
          options={[...levels.map((l, i) => [i + 1, l]), [0, 'Surprise me']]}
          value={choice}
          set={choose}
        />
        <Pick
          legend="Length"
          name="length"
          options={engine.lengths.map((n) => [n, n + ' min'])}
          value={minutes}
          set={setLength}
        />
        <button className="btn primary roomGo" onClick={start}>
          Start the round <ArrowRight />
        </button>
        <More prefs={prefs} set={set} />
      </section>
      <p className="roomNoted">
        Here you work without an assistant. Some companies now allow one, so ask your recruiter, and{' '}
        <a className="accent" href="#assist">
          practice a round with an AI assistant
        </a>{' '}
        as well.
      </p>
    </main>
  )
}
function TalkList({ kind }) {
  const { runs } = extras.room
  const list = engine.talkRounds.filter((l) => engine.kindOf(l) === kind)
  return (
    <main className="wrap page">
      <Back />
      <h1 tabIndex={-1}>{kind === 'design' ? 'System design rounds' : 'Behavioral and role rounds'}</h1>
      <p className="lead">
        {kind === 'design'
          ? 'You lead, the interviewer digs in. Have paper ready for a sketch.'
          : 'One question at a time, answered out loud. Pick the round that’s closest to your next interview.'}
      </p>
      <div className="roomKinds">
        {list.map((l) => {
          const last = runs.filter((r) => r.topic === l.id).at(-1)
          return (
            <a className="panel roomKind" key={l.id} href={'#room/' + l.id}>
              <span className="grow">
                <strong>{engine.roundTitle(l)}</strong>
                <small>
                  {l.prompts.length} questions · about {engine.talkMinutes(l)} min
                  {last && ' · last time ' + engine.averageOf(last).toFixed(1) + ' of 4'}
                </small>
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          )
        })}
      </div>
    </main>
  )
}
function TalkSetup({ store, lesson }) {
  const { session, update } = store
  const { prefs } = session
  const set = (patch) => update({ prefs: { ...store.now.current.prefs, ...patch } })
  const kind = engine.kindOf(lesson)
  const all = lesson.prompts.length
  const [questions, setQuestions] = useState(all)
  const start = () => {
    update({
      round: engine.startTalk({
        lesson,
        questions,
        take: engine.takeFor(extras.room.runs, lesson.id),
        person: prefs.person,
        hide: prefs.hide,
      }),
    })
    go('room/live')
  }
  return (
    <main className="wrap page slim">
      <Back to={'room/' + kind}>
        {kind === 'design' ? 'System design rounds' : 'Behavioral and role rounds'}
      </Back>
      <h1 tabIndex={-1}>{engine.roundTitle(lesson)}</h1>
      <p className="lead">
        {all} questions, each with a follow-up. Answer out loud
        {kind === 'design' ? ', with paper for a sketch,' : ''} and score yourself afterwards.
        {engine.takeFor(extras.room.runs, lesson.id) > 0 && ' The follow-ups are new this time.'}
      </p>
      <OpenNotice session={session} />
      <section className="panel padded roomSetup">
        <Pick
          legend="Length"
          name="questions"
          options={[
            [all, 'All ' + all + ' questions', 'About ' + engine.talkMinutes(lesson) + ' minutes'],
            [
              engine.SHORT,
              'First ' + engine.SHORT + ' questions',
              'About ' + engine.talkMinutes(lesson, engine.SHORT) + ' minutes',
            ],
          ]}
          value={questions}
          set={setQuestions}
        />
        <button className="btn primary roomGo" onClick={start}>
          Start the round <ArrowRight />
        </button>
        <More prefs={prefs} set={set} />
      </section>
    </main>
  )
}

// ---- Full loop

function Loop({ store, s }) {
  const { session, update } = store
  const { loop, prefs } = session
  const [role, setRole] = useState(() => myRole(s) || 'frontend')
  const [asking, ask] = useState(false)
  if (!loop) {
    const steps = engine.loopSteps(role)
    return (
      <main className="wrap page slim">
        <Back />
        <h1 tabIndex={-1}>Full loop</h1>
        <p className="lead">
          The rounds of a whole interview day for one role. Do them in one go or over several days.
          Companies differ, so ask your recruiter for the real plan.
        </p>
        <section className="panel padded roomSetup">
          <label className="roomField">
            <strong>Role</strong>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {roles
                .filter((r) => Object.hasOwn(loops, r.id))
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
          </label>
          <ol className="roomSteps">
            {steps.map((x, i) => (
              <li key={i}>
                <span className="roomDot">{i + 1}</span>
                <span className="grow">
                  {engine.loopStepTitle(x)}
                  <small>about {engine.loopStepMinutes(x)} min</small>
                </span>
              </li>
            ))}
          </ol>
          <button className="btn primary roomGo" onClick={() => update({ loop: engine.startLoop(role) })}>
            Start this loop <ArrowRight />
          </button>
        </section>
      </main>
    )
  }
  const at = engine.loopNext(loop)
  const step = loop.steps[at]
  const open = openRound(session)
  const inside = open && open.step === at && at >= 0
  const last = Math.max(0, ...loop.steps.map((x) => x.at))
  const result = at < 0 ? engine.loopReading(loop) : null
  const start = () => {
    const common = { person: people[at % people.length].id, hide: prefs.hide, step: at }
    const lang = prefs.lang || extras.problems.lang
    const round =
      step.kind === 'coding'
        ? engine.startCoding({
            ...common,
            lang,
            length: engine.codingLength(step.level),
            problem: engine.pickProblem({
              level: step.level,
              lang,
              runs: extras.room.runs,
              solved: extras.problems.solved,
            }),
          })
        : engine.startTalk({
            ...common,
            lesson: engine.talkById[step.topic],
            take: engine.takeFor(extras.room.runs, step.topic),
          })
    update({ round })
    go('room/live')
  }
  const weakest = result && loop.steps[result.weakest]
  return (
    <main className="wrap page slim">
      <Back />
      <h1 tabIndex={-1}>{roleName(loop.role)} loop</h1>
      {result ? (
        <section className="panel padded roomResult flow">
          <p className="eyebrow">The whole loop</p>
          <h2>{result.id === 'ready' ? 'A strong loop' : readings[result.id][0]}</h2>
          <p>
            {result.id === 'ready'
              ? 'No round fell behind, and most of them were strong.'
              : result.id === 'close'
                ? 'No round was weak. A little more in each one makes the difference.'
                : 'At least one round held the loop back. Real panels look at all of them together.'}
          </p>
          <p>{limits}</p>
          <div className="row wrapButtons">
            <a
              className="btn primary"
              href={weakest.kind === 'coding' ? '#room/coding/' + weakest.level : '#room/' + weakest.topic}
            >
              Practice the weakest: {engine.loopStepTitle(weakest)} <ArrowRight />
            </a>
          </div>
        </section>
      ) : (
        <p className="lead">
          {last && Date.now() - last < 3 * 3600000
            ? 'Take ten minutes first. Stand up, drink some water, look at something far away. The next round waits until you start it.'
            : last
              ? 'Welcome back. Round ' + (at + 1) + ' of ' + loop.steps.length + ' is next.'
              : 'Do one round now. The others wait, also until tomorrow.'}
        </p>
      )}
      <section className="panel padded roomSetup">
        <ol className="roomSteps">
          {loop.steps.map((x, i) => (
            <li key={i} className={x.at ? 'done' : i === at ? 'now' : ''}>
              <span className="roomDot">{x.at ? <Check size={15} strokeWidth={3} /> : i + 1}</span>
              <span className="grow">
                {engine.loopStepTitle(x)}
                <small>
                  {x.at
                    ? dayText(x.at) + ' · ' + engine.verdict(x)
                    : 'about ' + engine.loopStepMinutes(x) + ' min' + (i === at ? ' · next' : '')}
                </small>
              </span>
            </li>
          ))}
        </ol>
        {open && !inside && <OpenNotice session={session} />}
        <div className="row wrapButtons">
          {!result &&
            (inside ? (
              <a className="btn primary roomGo" href="#room/live">
                Continue round {at + 1} <ArrowRight />
              </a>
            ) : (
              <button className="btn primary roomGo" onClick={start}>
                Start round {at + 1} <ArrowRight />
              </button>
            ))}
          {asking ? (
            <span className="row wrapButtons" role="group" aria-label="End this loop?">
              <button
                className="btn"
                onClick={() => {
                  const { round } = store.now.current
                  update({ loop: null, round: round && { ...round, step: -1 } })
                  ask(false)
                }}
              >
                Yes, end the loop
              </button>
              <button className="btn" autoFocus onClick={() => ask(false)}>
                Keep it
              </button>
            </span>
          ) : (
            <button className="btn" onClick={() => (result ? update({ loop: null }) : ask(true))}>
              {result ? 'Plan a new loop' : 'End this loop'}
            </button>
          )}
        </div>
      </section>
    </main>
  )
}

// ---- The round itself

function Clock({ round: r }) {
  const [, beat] = useState(0)
  useEffect(() => {
    const id = setInterval(() => beat((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const rest = engine.left(r) - (r.running ? Math.min(engine.AWAY, Math.max(0, Date.now() - r.last)) : 0)
  return (
    <span className={'roomClock' + (rest < 0 ? ' over' : '')} role="timer">
      {rest < 0 ? '+' : ''}
      {clock(rest)}
      <span className="srOnly">{rest < 0 ? ' over time' : ' left'}</span>
    </span>
  )
}
const stepNames = {
  coding: ['Ask', 'Plan', 'Code', 'Test', 'Explain'],
  talk: ['Answer', 'Score'],
}
function stepAt(r) {
  if (r.kind !== 'coding') return r.stage === 'talk' ? 0 : 1
  return r.stage === 'code'
    ? r.runs.length || r.submits.length
      ? 3
      : 2
    : { clarify: 0, plan: 1, explain: 4 }[r.stage]
}
const roomy = matchMedia('(min-width: 941px)')
function useWide() {
  const [wide, set] = useState(roomy.matches)
  useEffect(() => {
    const change = () => set(roomy.matches)
    roomy.addEventListener('change', change)
    return () => roomy.removeEventListener('change', change)
  }, [])
  return wide
}
function Live({ store, theme }) {
  const { session, act, update } = store
  const r = session.round
  const main = useRef()
  const wide = useWide()
  const [talking, talk] = useState(false)
  const speak = () => {
    talk(true)
    requestAnimationFrame(() => main.current?.querySelector('.roomSay input')?.focus())
  }
  const place = r.stage + (r.kind === 'coding' ? '' : r.q + (r.digging ? 'b' : ''))
  const shown = useRef(place)
  // Move the clock, and let the interviewer react.
  useEffect(() => {
    act((x) => x)
    let beats = 0
    const id = setInterval(() => act((x) => x, ++beats % 3 !== 0), 5000)
    const leave = () => act((x) => x)
    addEventListener('pagehide', leave)
    return () => {
      clearInterval(id)
      removeEventListener('pagehide', leave)
    }
  }, [])
  // A new step starts at its own heading.
  useEffect(() => {
    if (shown.current === place) return
    shown.current = place
    talk(false)
    scrollTo(0, 0)
    main.current?.querySelector('[data-step]')?.focus({ preventScroll: true })
  }, [place])
  if (r.stage === 'score') return <Score store={store} />
  if (store.elsewhere) return <Elsewhere title={roundName(r)} go={store.takeOver} />
  const live = !['mark', 'self'].includes(r.stage)
  const names = stepNames[r.kind === 'coding' ? 'coding' : 'talk']
  const now = stepAt(r)
  const Stage =
    r.stage === 'self'
      ? Self
      : r.kind !== 'coding'
        ? r.stage === 'talk'
          ? Answer
          : Mark
        : { clarify: Clarify, plan: Plan, code: Write, explain: Explain }[r.stage]
  const problem = r.kind === 'coding' ? problemById[r.topic] : null
  return (
    <main className={'wrap page roomLive' + (live ? '' : ' slim')} ref={main}>
      <h1 className="srOnly" tabIndex={-1}>
        {r.kind === 'coding' ? 'Coding round' : roundName(r)}
      </h1>
      <div className="roomBar">
        <ol className="roomTrack" aria-label="Parts of the round">
          {r.stage !== 'self' &&
            names.map((name, i) => (
              <li
                key={name}
                className={i < now ? 'done' : i === now ? 'now' : ''}
                aria-current={i === now ? 'step' : undefined}
              >
                {name}
              </li>
            ))}
        </ol>
        {live && (
          <span className="row roomTools">
            {!r.hide && <Clock round={r} />}
            <button
              className="icon"
              aria-label={r.hide ? 'Show the clock' : 'Hide the clock'}
              title={r.hide ? 'Show the clock' : 'Hide the clock'}
              onClick={() => {
                act((x) => ({ ...x, hide: !x.hide }))
                update({ prefs: { ...store.now.current.prefs, hide: !r.hide } })
              }}
            >
              {r.hide ? <Eye /> : <EyeOff />}
            </button>
            {r.running && (
              <button
                className="icon"
                aria-label="Pause the round"
                title="Pause"
                onClick={() => act((x) => engine.pause(x))}
              >
                <Pause />
              </button>
            )}
          </span>
        )}
      </div>
      {!r.running ? (
        <Paused r={r} go={() => act((x) => engine.resume(x))} />
      ) : live ? (
        <div className="roomSplit">
          <aside className="roomSide">
            <Talk r={r} act={act} wide={wide} open={talking} set={talk} />
            {wide && ['plan', 'code', 'explain'].includes(r.stage) && <Problem p={problem} folded open />}
          </aside>
          <div className="roomStage">
            <Stage {...{ r, act, problem, theme, wide, speak }} />
            <Leave store={store} />
          </div>
        </div>
      ) : (
        <Stage {...{ r, act, problem, theme, store }} />
      )}
    </main>
  )
}
function Elsewhere({ title, go }) {
  return (
    <main className="wrap page">
      <section className="panel padded roomPaused flow">
        <h1 tabIndex={-1}>Open in another tab</h1>
        <p role="status">“{title}” is running in another tab, so this one is waiting. Nothing is lost.</p>
        <button className="btn primary" onClick={go}>
          Continue here instead <ArrowRight />
        </button>
      </section>
    </main>
  )
}
function Paused({ r, go }) {
  const button = useRef()
  useEffect(() => button.current?.focus({ preventScroll: true }), [])
  return (
    <section className="panel padded roomPaused flow">
      <h2>{r.why === 'away' ? 'Welcome back' : 'Paused'}</h2>
      <p>
        {r.why === 'away'
          ? 'You were away, so the clock stopped. Nothing is lost.'
          : 'The clock has stopped. Do what you need to do. This doesn’t change your scores.'}
      </p>
      <button className="btn primary" ref={button} onClick={go}>
        <Play /> Continue
      </button>
    </section>
  )
}
function Leave({ store }) {
  const [open, set] = useState(null)
  const { act, update } = store
  const scorable = engine.enough(store.session.round)
  if (!open)
    return (
      <button className="subtle row roomLeave" autoFocus={open === false} onClick={() => set(true)}>
        End this round early
      </button>
    )
  return (
    <div className="roomLeaving" role="group" aria-label="End this round?">
      <p>
        {scorable
          ? 'Score what you have so far, or throw this round away?'
          : 'There isn’t enough to score yet. Keep going, or throw this round away?'}
      </p>
      <div className="row wrapButtons">
        <button className="btn primary" autoFocus onClick={() => set(false)}>
          Keep going
        </button>
        {scorable && (
          <button
            className="btn"
            onClick={() => act((x) => (x.kind === 'coding' ? engine.toSelf(x) : engine.finishTalk(x)))}
          >
            Score it now
          </button>
        )}
        <button
          className="btn"
          onClick={() => {
            const loop = store.now.current.round.step >= 0
            update({ round: null })
            go(loop ? 'room/loop' : 'room')
          }}
        >
          Throw it away
        </button>
      </div>
    </div>
  )
}
function Talk({ r, act, wide, open, set }) {
  const [line, setLine] = useState('')
  const log = useRef()
  const person = personById[r.person]
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [r.chat.length, open])
  const send = (e) => {
    e.preventDefault()
    if (!line.trim()) return
    act((x) => engine.say(x, line))
    setLine('')
  }
  // After a check-in, a few answers are one tap away.
  const lastSilence = r.seen.lastIndexOf('silence') > r.seen.lastIndexOf('said')
  const fresh = r.chat.findLastIndex((c) => c.who === 'them')
  const who = (
    <span className="row">
      <span className="roomFace" aria-hidden="true">
        {person.name[0]}
      </span>
      <span>
        <strong>{person.name}</strong>
        <small>Interviewer, scripted</small>
      </span>
    </span>
  )
  return (
    <section
      className={'panel roomTalk' + (open ? ' open' : '')}
      aria-label={'Conversation with ' + person.name}
    >
      {wide ? (
        <div className="roomWho">{who}</div>
      ) : (
        <button className="row between roomWho" aria-expanded={open} onClick={() => set(!open)}>
          {who}
          <span className="row roomMore">
            {open ? 'Close' : 'Talk'} <ChevronDown size={16} />
          </span>
        </button>
      )}
      <div className="roomLog" role="log" aria-label="What was said" tabIndex={0} ref={log}>
        {r.chat.map((c, i) => (
          <p key={i} className={c.who + (i === fresh ? ' latest' : '')}>
            <span className="srOnly">{c.who === 'me' ? 'You: ' : person.name + ': '}</span>
            <Text>{c.text}</Text>
          </p>
        ))}
      </div>
      {lastSilence && r.kind === 'coding' && (
        <div className="row wrapButtons roomQuick">
          {quickReplies.map(([id, words]) => (
            <button
              className="btn small"
              key={id}
              onClick={() => act((x) => engine.quickReply(x, id, words))}
            >
              {words}
            </button>
          ))}
        </div>
      )}
      <form className="row roomSay" onSubmit={send}>
        <input
          aria-label={'Say something to ' + person.name}
          placeholder={
            r.kind !== 'coding' && engine.hasFacts(r.topic) ? 'Ask about the case' : 'Ask or say something'
          }
          value={line}
          maxLength={400}
          onChange={(e) => setLine(e.target.value)}
        />
        <button className="btn" aria-label="Send">
          <Send />
        </button>
      </form>
    </section>
  )
}

// ---- Coding, step by step

const show = (v) => (v === undefined ? 'undefined' : JSON.stringify(v))
export function describeExample(p, [args, out]) {
  if (p.cls)
    return args
      .map(([name, ...rest], i) => {
        const call =
          (name === 'constructor' ? 'new ' + p.cls : name) + '(' + rest.map(show).join(', ') + ')'
        return call + (name === 'constructor' || out[i] === null ? '' : ' → ' + show(out[i]))
      })
      .join('\n')
  return p.params.map(([name], i) => name + ' = ' + show(args[i])).join('\n') + '\n→ ' + show(out)
}
function Problem({ p, folded, open }) {
  // Folded, the title is no heading, so the parts move up one level.
  const Title = folded ? 'h2' : 'h3'
  const body = (
    <>
      {p.prompt.map((t) => (
        <p key={t}>
          <Text>{t}</Text>
        </p>
      ))}
      <Title className="roomPart">Examples</Title>
      {p.cases.slice(0, p.show || 2).map((c, i) => (
        <div key={i} className="roomExample">
          <pre translate="no" tabIndex={0}>
            {describeExample(p, c)}
          </pre>
          {c[2] && (
            <small>
              <Text>{c[2]}</Text>
            </small>
          )}
        </div>
      ))}
      {p.limits?.length > 0 && (
        <>
          <Title className="roomPart">Limits</Title>
          <ul className="plain">
            {p.limits.map((l) => (
              <li key={l}>
                <Text>{l}</Text>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
  return folded ? (
    <details className="panel padded roomProblem" open={open}>
      <summary>
        <strong>{p.title}</strong>
      </summary>
      {body}
    </details>
  ) : (
    <section className="panel padded roomProblem">
      <h2 tabIndex={-1} data-step>
        {p.title}
      </h2>
      {body}
    </section>
  )
}
function Costs({ p, legend, name, options, value, set }) {
  return (
    <div>
      <Pick {...{ legend, name, value, set }} options={options.map((o) => [o, o])} />
      {name !== 'space' && engine.usesLetters(p) && (
        <small className="roomLetters">
          Each letter or word stands for a size in the problem, such as n for the number of items.
        </small>
      )}
    </div>
  )
}
function Clarify({ r, act, problem: p }) {
  return (
    <>
      <Problem p={p} />
      <section className="panel padded roomAsk">
        <h2>What would you ask?</h2>
        <p>Pick only what helps you to solve it, or type your own question to the interviewer.</p>
        <ul>
          {engine
            .shuffled(
              p.ask.map((q, i) => [q, i]),
              p.id + r.at,
            )
            .map(([[question, answer], i]) => (
              <li key={i} tabIndex={-1}>
                {r.asked.includes(i) ? (
                  <div className="asked">
                    <strong className="row">
                      <Check size={16} /> <Text>{question}</Text>
                    </strong>
                    <p>
                      <Text>{answer}</Text>
                    </p>
                  </div>
                ) : (
                  <button
                    className="btn"
                    onClick={(e) => {
                      // The button goes away, so keep the place for keyboard users.
                      e.currentTarget.closest('li').focus({ preventScroll: true })
                      act((x) => engine.ask(x, i))
                    }}
                  >
                    <span>
                      <Text>{question}</Text>
                    </span>
                  </button>
                )}
              </li>
            ))}
        </ul>
        <button className="btn primary roomGo" onClick={() => act(engine.toPlan)}>
          I’m ready to plan <ArrowRight />
        </button>
      </section>
    </>
  )
}
function Plan({ r, act, problem: p, wide }) {
  return (
    <>
      <section className="panel padded roomPlan">
        <h2 tabIndex={-1} data-step>
          How will you solve it?
        </h2>
        <label className="roomField">
          <strong>Your approach</strong>
          <small>Say it out loud, then write one to three sentences.</small>
          <textarea
            rows="4"
            value={r.plan}
            maxLength={4000}
            placeholder="I would go through…"
            onChange={(e) => {
              const plan = e.target.value
              act((x) => engine.touch({ ...x, plan }), true)
            }}
          />
        </label>
        <Costs
          p={p}
          legend="Time you expect it to take"
          name="cost"
          options={engine.costOptions(p)}
          value={r.cost}
          set={(cost) => act((x) => engine.touch({ ...x, cost }))}
        />
        <button className="btn primary roomGo" onClick={() => act(engine.toCode)}>
          Start coding <ArrowRight />
        </button>
      </section>
      {!wide && <Problem p={p} folded />}
    </>
  )
}
function Write({ r, act, problem: p, theme, wide }) {
  const over = useRef(false)
  return (
    <>
      <h2 className="srOnly" tabIndex={-1} data-step>
        Write and test your code
      </h2>
      {!wide && <Problem p={p} folded />}
      <label className="roomField panel padded roomCases">
        <strong>Cases you want to check</strong>
        <small>One per line, before you submit. For example, the smallest input.</small>
        <textarea
          rows="2"
          value={r.cases}
          maxLength={2000}
          onChange={(e) => {
            const cases = e.target.value
            act((x) => engine.touch({ ...x, cases }), true)
          }}
        />
      </label>
      <Workbench
        problem={p}
        lang={r.lang}
        code={r.code}
        theme={theme}
        compact
        submitLabel="Submit"
        onCode={(code) => act((x) => engine.touch({ ...x, code }), true)}
        onLang={(lang) => act((x) => engine.switchLang(x, lang))}
        onResult={(result, kind) => {
          const facts = engine.readResult(result)
          if (kind !== 'submit') return act((x) => engine.ran(x, facts))
          if (over.current) return
          over.current = facts.ok
          tone(facts.ok ? 'good' : 'bad')
          act((x) => engine.submitted(x, facts))
        }}
      />
      <div className="row wrapButtons roomHelp">
        <button
          className="btn"
          disabled={r.hints >= p.hints.length}
          onClick={() => act((x) => engine.help(x))}
        >
          <LifeBuoy /> {r.hints >= p.hints.length ? 'No hints left' : 'Ask for help'}
        </button>
        <small>
          {r.hints >= p.hints.length
            ? 'You’ve had all three.'
            : 'A hint costs half a point in problem solving. ' + (p.hints.length - r.hints) + ' left.'}
        </small>
        <button className="btn" onClick={() => act(engine.toExplain)}>
          Stop coding, talk about it <ArrowRight />
        </button>
      </div>
    </>
  )
}
const focusNew = (el) => el?.focus({ preventScroll: true })
function Explain({ r, act, problem: p }) {
  const [seen, see] = useState(r.followMark >= 0)
  const next = useRef()
  useEffect(() => {
    if (r.opened) next.current?.focus({ preventScroll: false })
  }, [r.opened])
  return (
    <>
      {r.back && (
        <section className="panel padded roomPlan roomBack">
          <small>{personById[r.person].name} asks first. Answer out loud.</small>
          <p>{r.back}</p>
        </section>
      )}
      <section className="panel padded roomPlan">
        <h2 tabIndex={-1} data-step>
          What does a strong solution cost?
        </h2>
        <p>Say why, out loud. You’ll see on the scorecard how it compares.</p>
        <Costs
          p={p}
          legend="Time"
          name="time"
          options={engine.costOptions(p)}
          value={r.time}
          set={(time) => act((x) => engine.touch({ ...x, time }))}
        />
        <Costs
          p={p}
          legend="Extra memory"
          name="space"
          options={engine.costOptions(p, 'space')}
          value={r.space}
          set={(space) => act((x) => engine.touch({ ...x, space }))}
        />
        {!r.opened && (
          <button
            className="btn primary roomGo"
            disabled={!r.time || !r.space}
            onClick={() => act(engine.openFollow)}
          >
            Next question <ArrowRight />
          </button>
        )}
      </section>
      {r.opened && (
        <section className="panel padded roomPlan">
          <h2 tabIndex={-1} ref={next}>
            <Text>{p.follow[0]}</Text>
          </h2>
          <label className="roomField">
            <strong>Your notes</strong>
            <small>Answer out loud first. A few words here are enough.</small>
            <textarea
              rows="3"
              value={r.follow}
              maxLength={4000}
              onChange={(e) => {
                const follow = e.target.value
                act((x) => engine.touch({ ...x, follow }), true)
              }}
            />
          </label>
          {seen ? (
            <>
              <p className="reply roomSample" tabIndex={-1} ref={focusNew}>
                <strong>One good answer: </strong>
                <Text>{p.follow[1]}</Text>
              </p>
              <Pick
                legend="Did your answer make the same point?"
                name="follow"
                options={marks.map((m, i) => [i, m])}
                value={r.followMark}
                set={(followMark) => act((x) => ({ ...x, followMark }))}
              />
            </>
          ) : (
            <button className="btn" onClick={() => see(true)}>
              I’ve answered. Compare
            </button>
          )}
          <button
            className="btn primary roomGo"
            disabled={r.followMark < 0}
            onClick={() => act(engine.toSelf)}
          >
            Finish the interview <ArrowRight />
          </button>
        </section>
      )}
    </>
  )
}

// ---- Spoken rounds

function QuestionClock({ r, minutes }) {
  const [, beat] = useState(0)
  useEffect(() => {
    const id = setInterval(() => beat((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const spent = r.answers[r.q].ms + Math.min(engine.AWAY, Math.max(0, Date.now() - r.last))
  return (
    <small className="roomPer">
      <Timer size={15} aria-hidden="true" /> {clock(spent)} on this question. Aim for about {minutes} min.
    </small>
  )
}
function Answer({ r, act, speak }) {
  const lesson = engine.talkById[r.topic]
  const p = lesson.prompts[r.q]
  const a = r.answers[r.q]
  const write = (key) => (e) => {
    const { value } = e.target
    act(
      (x) =>
        engine.touch({ ...x, answers: x.answers.map((v, i) => (i === x.q ? { ...v, [key]: value } : v)) }),
      true,
    )
  }
  return (
    <>
      <section className="panel padded roomPlan">
        <p className="roomScene">
          <Text>{lesson.task.replace(/^Answer as if an interviewer asked: /, '')}</Text>
        </p>
        <small>
          Question {r.q + 1} of {r.answers.length}
          {r.digging && ' · follow-up'}
        </small>
        <h2 tabIndex={-1} data-step key={r.q + '' + r.digging} className="roomQuestion">
          <Text>{r.digging ? engine.followUp(lesson, r.q, r.take) : p.ask}</Text>
        </h2>
        {!r.hide && <QuestionClock r={r} minutes={p.minutes + (r.digging ? 1 : 0)} />}
        {!r.digging && engine.hasFacts(r.topic) && (
          <button className="subtle row roomAskThem" onClick={speak}>
            <MessageSquare size={17} aria-hidden="true" /> Something unclear? Ask{' '}
            {personById[r.person].name}
          </button>
        )}
        <label className="roomField">
          <strong>Notes</strong>
          <small>Answer out loud. Write down only your main points, you’ll need them for the score.</small>
          <textarea
            key={r.digging ? 'more' : 'notes'}
            rows={r.digging ? 3 : 5}
            value={r.digging ? a.more : a.notes}
            maxLength={4000}
            onChange={write(r.digging ? 'more' : 'notes')}
          />
        </label>
        <button
          className="btn primary roomGo"
          onClick={() => act(r.digging ? engine.nextQuestion : engine.dig)}
        >
          {!r.digging
            ? 'I’ve answered'
            : r.q + 1 < r.answers.length
              ? 'Next question'
              : 'Finish the interview'}{' '}
          <ArrowRight />
        </button>
      </section>
    </>
  )
}
function Mark({ r, act }) {
  const lesson = engine.talkById[r.topic]
  const p = lesson.prompts[r.q]
  const a = r.answers[r.q]
  const set = (patch) =>
    act((x) => ({ ...x, answers: x.answers.map((v, i) => (i === x.q ? { ...v, ...patch(v) } : v)) }))
  const count = r.reached || r.answers.length
  const last = r.q + 1 >= count
  return (
    <section className="panel padded roomPlan">
      <small>
        Scoring question {r.q + 1} of {count}. The clock has stopped.
        {a.ms > 0 && ' You spent ' + clock(a.ms) + ' on this one.'}
      </small>
      <h2 tabIndex={-1} data-step>
        <Text>{p.ask}</Text>
      </h2>
      {(a.notes || a.more) && (
        <blockquote className="roomNotes">
          {a.notes}
          {a.more && <span>{a.more}</span>}
        </blockquote>
      )}
      <fieldset className="roomPoints">
        <legend>Tick only what you really said</legend>
        {p.points.map((point, n) => (
          <label key={point}>
            <input
              type="checkbox"
              checked={a.hits.includes(n)}
              onChange={(e) => {
                const on = e.target.checked
                set((v) => ({
                  hits: on ? [...new Set([...v.hits, n])].sort() : v.hits.filter((h) => h !== n),
                }))
              }}
            />
            <span>
              <Text>{point}</Text>
            </span>
          </label>
        ))}
      </fieldset>
      <Pick
        legend={
          <>
            Could you answer the follow-up?
            <span className="roomDug">{engine.followUp(lesson, r.q, r.take)}</span>
          </>
        }
        name={'held' + r.q}
        options={marks.map((m, i) => [i, m])}
        value={a.held}
        set={(held) => set(() => ({ held }))}
      />
      <details key={r.q}>
        <summary>Compare with a sample answer</summary>
        <p>
          <Text>{p.model}</Text>
        </p>
      </details>
      <div className="row wrapButtons">
        {r.q > 0 && (
          <button className="btn" onClick={() => act((x) => ({ ...x, q: x.q - 1 }))}>
            <ArrowLeft /> Back
          </button>
        )}
        <button
          className="btn primary roomGo"
          disabled={a.held < 0}
          onClick={() => act((x) => (last ? engine.toSelf(x) : { ...x, q: x.q + 1 }))}
        >
          {last ? 'Last step' : 'Next'} <ArrowRight />
        </button>
      </div>
      {a.held < 0 && <small>Pick an answer for the follow-up to go on.</small>}
    </section>
  )
}

// ---- Scorecard

function Self({ r, act, store }) {
  const open = engine.selfOpen(r)
  const finish = () => {
    const { round, loop } = store.now.current
    const card = engine.scorecard(round)
    const next = engine.nextStep(round, card, (id) => !!lessonById[id] && passes(lessonById[id]))
    const done = { ...round, stage: 'score', saved: true }
    // A round with nothing in it doesn't belong in the history.
    if (!round.saved && card.reading !== 'short') {
      keep('room', { runs: [...extras.room.runs, engine.runOf(round, card, next)] })
      if (round.kind === 'coding' && engine.solved(round) && !extras.problems.solved[round.topic])
        keep('problems', {
          solved: {
            ...extras.problems.solved,
            [round.topic]: schedule(undefined, { hints: round.hints, lang: round.lang }),
          },
        })
      markDay()
      tone('win')
    }
    store.update({
      round: done,
      loop:
        loop && round.step >= 0 && card.reading !== 'short' ? engine.finishStep(loop, round, card) : loop,
    })
  }
  return (
    <section className="panel padded roomPlan">
      <h2 tabIndex={-1} data-step>
        What only you can judge
      </h2>
      <p>Nobody else sees this. An honest “No” gives you a better next step than a kind “Yes”.</p>
      {selfChecks[r.kind].map(([id, words]) => (
        <Pick
          key={id}
          legend={words}
          name={'self-' + id}
          options={marks.map((m, i) => [i, m])}
          value={r.self[id] ?? -1}
          set={(v) => act((x) => engine.setSelf(x, id, v))}
        />
      ))}
      <button className="btn primary roomGo" disabled={open > 0} onClick={finish}>
        See my scorecard <ArrowRight />
      </button>
      {open > 0 && <small role="status">{open} left to answer.</small>}
    </section>
  )
}
function Score({ store }) {
  const { session, update } = store
  const r = session.round
  const box = useRef()
  const card = engine.scorecard(r)
  const next = engine.nextStep(r, card, (id) => !!lessonById[id] && passes(lessonById[id]))
  const p = r.kind === 'coding' ? problemById[r.topic] : null
  const loop = r.step >= 0 && session.loop
  useEffect(() => {
    box.current.querySelector('h1').focus({ preventScroll: true })
    if (card.reading === 'ready') celebrate(box.current, 18)
  }, [])
  const close = (to) => {
    update({ round: null })
    go(to)
  }
  return (
    <main className="wrap page roomScore" ref={box}>
      <p className="eyebrow">Scorecard · {roundName(r)}</p>
      <h1 tabIndex={-1}>{card.title}</h1>
      <p className="lead">{card.text}</p>
      {card.reading !== 'short' && <p className="roomNoted">{basis[p ? 'coding' : 'talk']}</p>}
      <section className="panel padded roomNext">
        <div className="grow">
          <span className="eyebrow">Your next step</span>
          <h2>{next.label}</h2>
          <p>{next.why}</p>
        </div>
        {loop ? (
          <a className="btn" href={next.href}>
            Open it
          </a>
        ) : (
          <a className="btn primary" href={next.href}>
            Open it <ArrowRight />
          </a>
        )}
      </section>
      <div className="roomCards" hidden={card.reading === 'short'}>
        {(card.reading === 'short' ? [] : card.parts).map((d) => (
          <section className="panel padded" key={d.id}>
            <div className="row between">
              <h2>{d.name}</h2>
              <strong className="roomNumber">
                {d.score} <small>of 4</small>
              </strong>
            </div>
            <span className="roomMeter" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <i key={n} className={n <= d.score ? 'on' : ''} />
              ))}
            </span>
            <ul>
              {d.items.map((i) => (
                <li key={i.text}>
                  {i.good ? (
                    <CircleCheck size={17} className="mint" aria-label="Good:" role="img" />
                  ) : i.good === false ? (
                    <XCircle size={17} className="roomMiss" aria-label="Missing:" role="img" />
                  ) : (
                    <CircleMinus size={17} className="roomHalf" aria-label="Noted:" role="img" />
                  )}
                  <span>
                    <Text>{i.text}</Text>
                    {i.from === 'you' && <em className="roomSource">Your mark</em>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {card.notes.map((n) => (
        <p key={n} className="roomNoted">
          {n}
        </p>
      ))}
      {card.reading !== 'short' && <p className="roomNoted">{limits}</p>}
      {card.reading === 'short' && (
        <p className="roomNoted">
          This round isn’t saved in your history{loop ? ', and the loop still waits for it' : ''}.
        </p>
      )}
      {p && (
        <details className="panel padded roomProblem">
          <summary>
            <strong>Compare with a sample solution</strong>
          </summary>
          <Code content={r.lang === 'py' ? p.py : p.js} mode={r.lang === 'py' ? 'py' : 'js'} />
          <p>
            <Text>{'`' + p.cost.time + '` time, `' + p.cost.space + '` space. ' + p.cost.why}</Text>
          </p>
          <h3>Your code</h3>
          <Code content={r.code} mode={r.lang} />
        </details>
      )}
      <div className="row wrapButtons roomDone">
        {loop && (
          <button className="btn primary" onClick={() => close('room/loop')}>
            Back to your loop <ArrowRight />
          </button>
        )}
        <button
          className="btn"
          onClick={() => close(r.kind === 'coding' ? 'room/coding' : 'room/' + r.topic)}
        >
          {r.kind === 'coding' ? 'Another coding round' : 'Do it again'}
        </button>
        <button className="btn" onClick={() => close('room')}>
          Close
        </button>
      </div>
    </main>
  )
}
