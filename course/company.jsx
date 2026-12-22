import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  BookOpen,
  FastForward,
  Minus,
  Pause,
  Play,
  Plus,
  Rocket,
  SlidersHorizontal,
  Users,
} from 'lucide-react'
import { extras, keep, lessonById, markDay, put } from './progress'
import { Bar, href } from './shared'
import { celebrate, tone, useCalm } from './flair'
import * as sim from './company-engine.js'
import { areas, eventById } from './company-events.js'

const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US')
const short = (n) => {
  const a = Math.abs(n),
    s = n < 0 ? '−$' : '$'
  return a >= 1e6
    ? s + (a / 1e6).toFixed(1) + 'M'
    : a >= 10000
      ? s + Math.round(a / 1000) + 'k'
      : s + Math.round(a).toLocaleString('en-US')
}
export function Company() {
  const [game, set] = useState(() => sim.readGame(extras.company.game))
  // Another tab or a restored backup may bring a different game. Keep the one on screen until it changes.
  const save = (g, extra) => put('company', { ...extras.company, ...extra, game: g })
  if (!game)
    return (
      <Start
        begin={(options) => {
          const g = sim.newGame(options)
          save(g)
          set(g)
        }}
      />
    )
  return (
    <Desk key={game.name + game.product} first={game} save={save} quit={() => (save(null), set(null))} />
  )
}
function Start({ begin }) {
  const [name, setName] = useState('')
  const [product, setProduct] = useState('learning')
  const { best, finished } = extras.company
  return (
    <main className="wrap page slim">
      <a className="row subtle backLink" href="#play">
        <ArrowLeft size={16} /> Play
      </a>
      <h1 tabIndex={-1}>Runway</h1>
      <p className="lead">
        You have $75,000, two people and an idea. Keep the company alive for a year, and handle what real
        teams run into on the way.
      </p>
      <form
        className="panel padded startCompany"
        onSubmit={(e) => {
          e.preventDefault()
          begin({ name: name || 'Kitchen Table', product })
        }}
      >
        <label>
          Company name
          <input
            value={name}
            maxLength={30}
            placeholder="Kitchen Table"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <fieldset>
          <legend>What do you make?</legend>
          <div className="choiceGrid">
            {sim.products.map((p) => (
              <label key={p.id} className={product === p.id ? 'on' : ''}>
                <input
                  type="radio"
                  name="product"
                  checked={product === p.id}
                  onChange={() => setProduct(p.id)}
                />
                <strong>{p.name}</strong>
                <small>{p.text}</small>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn primary big">
          Open the doors <ArrowRight />
        </button>
        <small className="muted">
          About 20 minutes a year. It saves after every step, so stop whenever you like.
          {finished > 0 && ` Your best year: ${best} points.`}
        </small>
      </form>
    </main>
  )
}
const speeds = [2600, 1300, 600]
function Desk({ first, save, quit }) {
  const [g, set] = useState(first)
  const [running, run] = useState(false)
  const [speed, setSpeed] = useState(0)
  const [tab, setTab] = useState('release')
  const latest = useRef(g)
  const act = (fn, ...args) => {
    const next = fn(latest.current, ...args)
    if (next === latest.current) return
    latest.current = next
    set(next)
    save(next)
  }
  useEffect(() => {
    if (!running || g.waiting) return
    const timer = setTimeout(() => act(sim.tick), speeds[speed])
    return () => clearTimeout(timer)
  }, [g, running, speed])
  useEffect(() => {
    const hide = () => document.hidden && run(false)
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  const left = sim.runway(g)
  const load = sim.supportLoad(g)
  const tabs = [
    ['release', Rocket, 'Release'],
    ['team', Users, 'Team'],
    ['focus', SlidersHorizontal, 'Focus'],
    ['money', Banknote, 'Money'],
  ]
  return (
    <main className="wrap page companyPage">
      <div className="row between companyTop">
        <a className="icon" href="#play" aria-label="Back to Play">
          <ArrowLeft size={19} />
        </a>
        <h1 tabIndex={-1}>{g.name}</h1>
        <span className="muted week1">
          Year {sim.yearOf(g)}, week {((g.week - 1) % 52) + 1}
        </span>
      </div>
      <div className="vitals">
        <Vital
          label="Cash"
          value={short(g.cash)}
          warn={left < 10}
          note={left === Infinity ? 'You make a profit' : `Lasts ${left} weeks`}
        />
        <Vital
          label="Customers"
          value={Math.round(g.users).toLocaleString('en-US')}
          trend={trend(g, 1)}
          note={load > 130 ? 'Waiting for answers' : 'Well looked after'}
          warn={load > 130}
        />
        <Vital
          label="Morale"
          value={Math.round(g.morale)}
          meter={g.morale}
          warn={g.morale < 45}
          note={g.energy < 50 ? 'People are tired' : 'Energy is fine'}
        />
        <Vital
          label="Quality"
          value={Math.round(g.quality)}
          meter={g.quality}
          warn={g.quality < 40}
          note={g.debt > 35 ? 'Old mess slows you down' : 'Reputation ' + Math.round(g.rep)}
        />
      </div>
      <Office g={g} running={running && !g.waiting} />
      <div className="row between playRow">
        <button className="btn primary" onClick={() => run(!running)} disabled={!!g.waiting}>
          {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          {running ? 'Pause' : 'Run'}
        </button>
        <div className="pills" role="group" aria-label="Speed">
          {['1×', '2×', '4×'].map((label, i) => (
            <button key={label} aria-pressed={speed === i} onClick={() => setSpeed(i)}>
              {label}
            </button>
          ))}
        </div>
        <button
          className="icon"
          aria-label="Next week"
          title="Next week"
          disabled={!!g.waiting}
          onClick={() => {
            run(false)
            act(sim.tick)
          }}
        >
          <FastForward size={18} />
        </button>
      </div>
      <div className="grid companyGrid">
        <section className="panel">
          <div className="deskTabs" role="tablist" aria-label="Company">
            {tabs.map(([id, I, label]) => (
              <button
                key={id}
                role="tab"
                id={'tab-' + id}
                aria-selected={tab === id}
                aria-controls="deskPanel"
                onClick={() => setTab(id)}
              >
                <I size={18} />
                {label}
              </button>
            ))}
          </div>
          <div
            className="deskPanel"
            id="deskPanel"
            role="tabpanel"
            aria-labelledby={'tab-' + tab}
            key={tab}
          >
            {tab === 'release' && <Release g={g} act={act} />}
            {tab === 'team' && <Team g={g} act={act} />}
            {tab === 'focus' && <Focus g={g} act={act} load={load} />}
            {tab === 'money' && <Money g={g} act={act} quit={quit} />}
          </div>
        </section>
        <aside className="panel padded diary">
          <h2>Diary</h2>
          <ol>
            {g.log.slice(0, 9).map((l, i) => (
              <li key={g.log.length + '-' + (g.log.length - i) + l.week + l.text} className={l.kind}>
                <small>Week {((l.week - 1) % 52) + 1}</small>
                {l.text}
              </li>
            ))}
          </ol>
        </aside>
      </div>
      {g.waiting && (
        <Desktop
          key={g.waiting.kind + (g.waiting.id || '') + g.week}
          g={g}
          act={act}
          save={save}
          quit={quit}
          resume={() => run(true)}
        />
      )}
    </main>
  )
}
const trend = (g, i) => {
  const old = g.history.at(-5)
  return old ? Math.round((g.history.at(-1)[i] / Math.max(1, old[i]) - 1) * 100) : 0
}
function Vital({ label, value, note, warn, meter, trend }) {
  return (
    <div className={'panel vital' + (warn ? ' warn' : '')}>
      <small>{label}</small>
      <strong>
        {value}
        {trend ? (
          <em className={trend > 0 ? 'mint' : 'red'}>{(trend > 0 ? '+' : '−') + Math.abs(trend)}%</em>
        ) : null}
      </strong>
      {meter !== undefined && <Bar value={meter} max={100} />}
      <span>{note}</span>
    </div>
  )
}
// The office grows with the team. Each person is a small figure in the color of their job.
const shades = {
  engineer: '#7fd2ff',
  designer: '#ffa3c7',
  marketer: '#ffca79',
  support: '#70dcc1',
  operations: '#c3a6ff',
}
const skins = ['#f2c9a5', '#c98f62', '#8a5a3c', '#e8b48a', '#5f3d2a']
function Office({ g, running }) {
  const still = useCalm()
  const n = g.team.length
  const size = sim.stage(g)
  const perRow = n <= 5 ? n : Math.ceil(n / 2)
  const season = Math.floor((((g.week - 1) % 52) / 52) * 4)
  const sky = ['#33456b', '#3a5a72', '#5a4a6a', '#3b3a5c'][season]
  return (
    <div
      className={'office' + (running && !still ? ' busy' : '')}
      role="img"
      aria-label={`${['A kitchen table', 'A small office', 'A whole floor'][size]} with ${n} people`}
    >
      <svg viewBox="0 0 640 210" preserveAspectRatio="xMidYMax meet">
        <rect x="-600" width="1840" height="210" fill="var(--inside)" />
        <rect x="-600" y="168" width="1840" height="42" fill="var(--soft)" />
        {Array.from({ length: size + 1 }, (_, i) => {
          const x = 320 + (i - size / 2) * 200 - 62
          return (
            <g key={i}>
              <rect x={x} y="18" width="124" height="66" rx="6" fill={sky} />
              <circle cx={x + 92 - season * 18} cy="40" r="9" fill="#ffe2a3" opacity=".85" />
              <path
                d={`M${x} 84v-14l16-12 14 9 18-20 22 22 16-10 20 14 18-6v17z`}
                fill="#1b2136"
                opacity=".55"
              />
              <path d={`M${x + 62} 18v66M${x} 51h124`} stroke="var(--panel)" strokeWidth="4" />
            </g>
          )
        })}
        {size === 0 ? (
          <g>
            <rect
              x="24"
              y="92"
              width="58"
              height="76"
              rx="5"
              fill="var(--panel)"
              stroke="var(--line)"
              strokeWidth="2"
            />
            <path
              d="M24 122h58M74 102v11M74 130v14"
              stroke="var(--dim)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g>
            <rect x="30" y="140" width="22" height="28" rx="4" fill="#b8795b" />
            <path
              className="plant"
              d="M41 142q-20-10-16-34q14 6 16 30q-2-30 14-40q8 22-13 42z"
              fill="#4fae84"
            />
          </g>
        )}
        <g>
          <rect
            x="566"
            y="96"
            width="50"
            height="40"
            rx="5"
            fill="var(--panel)"
            stroke="var(--line)"
            strokeWidth="2"
          />
          <path
            d={
              (g.history.length ? 'M' : 'M572 130') +
              g.history
                .slice(-9)
                .map(
                  ([, u], i, all) =>
                    `${i ? 'L' : ''}${572 + i * 5} ${130 - Math.min(28, (u / Math.max(...all.map((h) => h[1]), 1)) * 26)}`,
                )
                .join(' ')
            }
            stroke="var(--mint)"
            strokeWidth="2.5"
            fill="none"
            strokeLinejoin="round"
          />
        </g>
        {g.team.map((p, i) => {
          const back = n > 5 && i < n - perRow
          const inRow = back ? n - perRow : Math.min(perRow, n)
          const col = back ? i : i - (n > 5 ? n - perRow : 0)
          const gap = Math.min(118, 470 / inRow)
          const x = 320 + (col - (inRow - 1) / 2) * gap
          const y = back ? 132 : 172
          const k = back ? 0.8 : 1
          return (
            <g key={p.id} transform={`translate(${x} ${y}) scale(${k})`}>
              <g className="person" style={{ animationDelay: ((i * 137) % 900) + 'ms' }}>
                <path d="M-19 0v-14q0-16 19-16t19 16v14z" fill={shades[p.role]} />
                <circle cy="-41" r="13" fill={skins[p.id % 5]} />
                <path
                  d={
                    p.id % 2
                      ? 'M-13-42a13 13 0 0 1 26 0q-6-7-13-6t-13 6z'
                      : 'M-14-36q-2-20 14-20t14 20q-3-10-8-11-10 3-20 11z'
                  }
                  fill={['#2b2233', '#6b4226', '#d9a441', '#1d1d28', '#a34d3a'][(p.id * 3) % 5]}
                />
                {g.morale > 55 ? (
                  <path
                    d="M-5-37q5 5 10 0"
                    stroke="#3a2a30"
                    strokeWidth="1.8"
                    fill="none"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M-5-34q5-4 10 0"
                    stroke="#3a2a30"
                    strokeWidth="1.8"
                    fill="none"
                    strokeLinecap="round"
                  />
                )}
              </g>
              <rect x="-42" y="-4" width="84" height="8" rx="3" fill="#a57b5b" />
              <path d="M-34 4v24M34 4v24" stroke="#7d5a41" strokeWidth="5" />
              <path d="M8-20h26l4 16H4z" fill="var(--panel)" stroke="var(--dim)" strokeWidth="2" />
              <circle className="screen" cx="21" cy="-12" r="2.6" fill={shades[p.role]} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
function Release({ g, act }) {
  const speed = sim.power(g).build
  if (g.release) {
    const r = g.release
    const left = Math.max(0, Math.ceil((r.size - r.done) / Math.max(0.1, speed)))
    return (
      <>
        <h2>{r.name}</h2>
        <Bar value={Math.min(100, (r.done / r.size) * 100)} max={100} />
        <p>
          {left
            ? `About ${left} more ${left === 1 ? 'week' : 'weeks'} at this speed.`
            : 'Ready. Press Run to decide.'}
        </p>
        <p className="muted">
          Planned as {r.plan} points of work
          {r.size > r.plan * 1.12 && r.done > r.plan * 0.5
            ? `, but it looks more like ${Math.round(r.size)}`
            : ''}
          . Your team does {speed.toFixed(1)} a week.
        </p>
      </>
    )
  }
  return (
    <>
      <h2>What comes next?</h2>
      <Ideas g={g} act={act} />
    </>
  )
}
function Ideas({ g, act }) {
  const speed = sim.power(g).build
  return (
    <div className="optionList">
      {g.offers.map((name) => {
        const i = sim.ideaByName[name]
        return (
          <button key={name} className="optionRow" onClick={() => act(sim.plan, name)}>
            <strong>{name}</strong>
            <small>
              About {Math.max(1, Math.ceil(i.size / Math.max(0.1, speed)))} weeks ·{' '}
              {i.gain < 10 ? 'small' : i.gain < 18 ? 'medium' : 'large'} gain ·{' '}
              {i.risk < 0.16 ? 'low' : i.risk < 0.31 ? 'medium' : 'high'} risk
            </small>
          </button>
        )
      })}
    </div>
  )
}
const Skill = ({ n }) => (
  <span className="skill" role="img" aria-label={['', 'Junior', 'Experienced', 'Senior'][Math.round(n)]}>
    {[1, 2, 3].map((i) => (
      <i key={i} className={i <= n ? 'on' : ''} />
    ))}
  </span>
)
function Team({ g, act }) {
  const [sure, setSure] = useState(null)
  return (
    <>
      <h2>Your team</h2>
      {g.team.map((p) => (
        <div className="row between personRow" key={p.id}>
          <span className="dot" style={{ background: shades[p.role] }} />
          <span className="grow">
            <strong>{p.name}</strong>
            <small>
              {sim.roles[p.role].name}
              {p.weeks < 3 && p.name !== 'You' && g.week > 3 ? ' · still learning' : ''}
            </small>
          </span>
          <Skill n={p.skill} />
          <small className="pay">{money(p.salary)}/wk</small>
          {p.name !== 'You' &&
            (sure === p.id ? (
              <button className="btn small danger" onClick={() => (act(sim.letGo, p.id), setSure(null))}>
                Pay {money(p.salary * 4)}
              </button>
            ) : (
              <button
                className="icon"
                aria-label={'Let ' + p.name + ' go'}
                title="Let go"
                onClick={() => setSure(p.id)}
              >
                <Minus size={16} />
              </button>
            ))}
        </div>
      ))}
      <h3>Applicants</h3>
      {g.team.length >= 10 && <p className="muted">The office is full.</p>}
      {g.pool.map((p) => (
        <div className="row between personRow" key={p.id}>
          <span className="dot" style={{ background: shades[p.role] }} />
          <span className="grow">
            <strong>{p.name}</strong>
            <small>{sim.roles[p.role].name}</small>
          </span>
          <Skill n={p.skill} />
          <small className="pay">{money(p.salary)}/wk</small>
          <button
            className="btn small"
            aria-label={'Hire ' + p.name}
            disabled={g.team.length >= 10}
            onClick={() => act(sim.hire, p.id)}
          >
            <Plus size={15} /> Hire
          </button>
        </div>
      ))}
      <p className="muted">
        New applicants arrive every four weeks. Each person costs their pay plus $90 a week for a desk and
        tools.
      </p>
    </>
  )
}
function Focus({ g, act, load }) {
  const total = Object.values(g.focus).reduce((a, b) => a + b, 0) || 1
  return (
    <>
      <h2>Where does the time go?</h2>
      {Object.entries(sim.focusNames).map(([k, [label, text]]) => (
        <div className="focusRow" key={k}>
          <span>
            <strong>{label}</strong>
            <small>
              {k === 'support' && load > 130 ? 'Customers are waiting. This needs more.' : text}
            </small>
          </span>
          <span className="stepper row">
            <button
              className="icon"
              aria-label={'Less ' + label}
              disabled={g.focus[k] <= 0}
              onClick={() => act(sim.setFocus, k, g.focus[k] - 1)}
            >
              <Minus size={16} />
            </button>
            <b>{Math.round((g.focus[k] / total) * 100)}%</b>
            <button
              className="icon"
              aria-label={'More ' + label}
              disabled={g.focus[k] >= 6}
              onClick={() => act(sim.setFocus, k, g.focus[k] + 1)}
            >
              <Plus size={16} />
            </button>
          </span>
        </div>
      ))}
      <p className="muted">People are best at their own job. An engineer who sells is still an engineer.</p>
    </>
  )
}
function Money({ g, act, quit }) {
  const [sure, setSure] = useState(false)
  const costs = sim.weeklyCosts(g),
    income = sim.weeklyIncome(g)
  const pay = g.team.reduce((s, p) => s + p.salary, 0)
  return (
    <>
      <h2>Each week</h2>
      <dl className="sums">
        <dt>Income</dt>
        <dd className="mint">{money(income)}</dd>
        <dt>Pay</dt>
        <dd>{money(-pay)}</dd>
        <dt>Office, tools and hosting</dt>
        <dd>{money(pay - costs)}</dd>
        <dt>
          <b>What’s left</b>
        </dt>
        <dd className={income < costs ? 'red' : 'mint'}>
          <b>{money(income - costs)}</b>
        </dd>
      </dl>
      <Lines g={g} />
      <h3>Price</h3>
      <div className="pills" role="group" aria-label="Price">
        {sim.priceNames.map((label, i) => (
          <button key={label} aria-pressed={g.price === i} onClick={() => act(sim.setPrice, i)}>
            {label}
          </button>
        ))}
      </div>
      <p className="muted">A higher price earns more from each customer. Fewer sign up, and more leave.</p>
      <button className="subtle" onClick={() => (sure ? quit() : setSure(true))}>
        {sure ? 'Close this company for good? Press again.' : 'Start a new company'}
      </button>
    </>
  )
}
function Lines({ g }) {
  if (g.history.length < 3) return null
  const cash = g.history.map((h) => h[0])
  const low = Math.min(0, ...cash),
    high = Math.max(...cash, 1)
  const y = (n) => 64 - ((n - low) / (high - low)) * 58
  const x = (i) => (i / (cash.length - 1)) * 300
  return (
    <figure className="cashLine">
      <svg
        viewBox="0 0 300 70"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Cash over ${cash.length} weeks, now ${money(cash.at(-1))}`}
      >
        <path d={`M0 ${y(0)}H300`} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
        <path
          d={'M' + cash.map((n, i) => x(i).toFixed(1) + ' ' + y(n).toFixed(1)).join('L')}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      </svg>
      <figcaption>
        <span>Cash, {cash.length} weeks</span>
        <span>
          {short(cash[0])} → {short(cash.at(-1))}
        </span>
      </figcaption>
    </figure>
  )
}
const effectNames = {
  cash: 'Cash',
  users: 'Customers',
  morale: 'Morale',
  energy: 'Energy',
  quality: 'Quality',
  debt: 'Old mess',
  rep: 'Reputation',
  progress: 'Release',
}
const Effects = ({ effects }) => (
  <ul className="effects">
    {Object.entries(effects)
      .filter(([k, n]) => effectNames[k] && n)
      .map(([k, n]) => (
        <li key={k} className={(k === 'debt' ? n < 0 : n > 0) ? 'up' : 'down'}>
          {effectNames[k]} {n > 0 ? '+' : '−'}
          {k === 'cash' ? money(Math.abs(n)) : Math.abs(n) + (['users', 'progress'].includes(k) ? '%' : '')}
        </li>
      ))}
  </ul>
)
// Everything that needs a decision stops the clock and appears here.
function Desktop({ g, act, save, quit, resume }) {
  const { waiting: w } = g
  const box = useRef()
  useEffect(() => {
    const el = box.current
    el.showModal()
    el.querySelector('h2')?.focus()
    const stay = (e) => e.preventDefault()
    el.addEventListener('cancel', stay)
    if (w.kind === 'event') tone('tick')
    if (w.kind === 'shipped') tone(w.trouble ? 'bad' : 'win')
    if (w.kind === 'shipped' && !w.trouble) celebrate(el, 20)
    return () => el.close()
  }, [])
  const go = () => {
    act(sim.carryOn)
    resume()
  }
  const event = w.id && eventById[w.id]
  let body
  if (w.kind === 'event')
    body = (
      <>
        <small className="accent">
          {areas[event.area]} · {event.who.replace('A teammate', w.who)}
        </small>
        <h2 tabIndex={-1}>{event.title}</h2>
        <p>{event.text.replaceAll('{name}', w.who)}</p>
        <div className="optionList">
          {w.order.map((i) => (
            <button
              key={i}
              className="optionRow"
              onClick={() => {
                act(sim.decide, i)
                markDay()
                tone(event.options[i].grade === 2 ? 'good' : event.options[i].grade ? 'tick' : 'bad')
              }}
            >
              {event.options[i].label.replaceAll('{name}', w.who)}
            </button>
          ))}
        </div>
      </>
    )
  else if (w.kind === 'outcome') {
    const { grade } = event.options[w.index]
    const best = event.options.find((o) => o.grade === 2)
    body = (
      <>
        <small className={['red', 'gold', 'mint'][grade]}>
          {['That hurt', 'It works, at a price', 'Good call'][grade]}
        </small>
        <h2 tabIndex={-1}>{event.title}</h2>
        <p>{w.text}</p>
        <Effects effects={w.effects} />
        <div className="principle">
          <strong>{event.principle}</strong>
          {grade < 2 && <p>Often works better: “{best.label.replaceAll('{name}', 'them')}”</p>}
          <a href={href(lessonById[event.lesson])} className="row accent">
            <BookOpen size={16} /> {lessonById[event.lesson].title}
          </a>
        </div>
        <button className="btn primary" onClick={go}>
          Continue <ArrowRight />
        </button>
      </>
    )
  } else if (w.kind === 'news')
    body = (
      <>
        <small className="gold">Because of “{event.title}”</small>
        <h2 tabIndex={-1}>Something comes back</h2>
        <p>{w.text}</p>
        <Effects effects={w.effects} />
        <button className="btn primary" onClick={go}>
          Continue <ArrowRight />
        </button>
      </>
    )
  else if (w.kind === 'goal')
    body = (
      <>
        <small className="accent">Next 13 weeks</small>
        <h2 tabIndex={-1}>Choose one goal</h2>
        <p>One goal makes a hundred small decisions easier. Reach it, and people trust the next one.</p>
        <div className="optionList">
          {sim.goals.map((x) => (
            <button key={x.id} className="optionRow" onClick={() => act(sim.setGoal, x.id)}>
              <strong>{x.name}</strong>
              <small>{x.text}</small>
            </button>
          ))}
        </div>
      </>
    )
  else if (w.kind === 'goalDone')
    body = (
      <>
        <small className={w.met ? 'mint' : 'gold'}>{w.met ? 'Goal reached' : 'Goal missed'}</small>
        <h2 tabIndex={-1}>{sim.goals.find((x) => x.id === w.id).text}</h2>
        <p>
          {w.met
            ? 'You wrote it down and you did it. The team notices.'
            : 'A missed goal is information. Was it too big, or did other things get the time?'}
        </p>
        <button className="btn primary" onClick={() => act(sim.carryOn)}>
          Next <ArrowRight />
        </button>
      </>
    )
  else if (w.kind === 'plan')
    body = (
      <>
        <small className="accent">Planning</small>
        <h2 tabIndex={-1}>What do you build next?</h2>
        <p>Estimates are guesses. Risky work often takes longer than planned.</p>
        <Ideas g={g} act={act} />
      </>
    )
  else if (w.kind === 'ready')
    body = (
      <>
        <small className="accent">Release</small>
        <h2 tabIndex={-1}>“{g.release.name}” is finished</h2>
        <p>
          {g.release.tested
            ? 'You tested it for a week and fixed what you found.'
            : 'Nobody outside the team has tried it yet.'}
        </p>
        <div className="optionList">
          <button className="optionRow" onClick={() => act(sim.ship, 'ship')}>
            <strong>Ship it</strong>
            <small>
              {g.release.tested ? 'You know what you’re shipping' : 'Fast, with a chance of trouble'}
            </small>
          </button>
          {g.release.tested < 2 && (
            <button className="optionRow" onClick={() => (act(sim.ship, 'test'), resume())}>
              <strong>Test it for a week with ten customers</strong>
              <small>Slower and safer</small>
            </button>
          )}
        </div>
      </>
    )
  else if (w.kind === 'shipped')
    body = (
      <>
        <small className={w.trouble ? 'red' : 'mint'}>
          {w.trouble ? 'Trouble after the release' : 'It’s live!'}
        </small>
        <h2 tabIndex={-1}>{w.name}</h2>
        <p>
          {w.trouble
            ? w.tested
              ? 'A bug slipped through even though you tested. Old mess in the code makes that more likely.'
              : 'A bug hit customers on the first day. A week of testing often catches that.'
            : 'Customers like it, and new ones are signing up.'}
        </p>
        <p className="muted">
          It took {w.weeks} weeks
          {w.over > 12 ? `, because the work was ${w.over}% larger than planned` : ''}.
        </p>
        <button className="btn primary" onClick={() => act(sim.carryOn)}>
          Plan the next one <ArrowRight />
        </button>
      </>
    )
  else if (w.kind === 'loan')
    body = (
      <>
        <small className="red">The account is empty</small>
        <h2 tabIndex={-1}>{g.loans === 1 ? 'An investor helps you out' : 'One last chance'}</h2>
        <p>
          You get {g.loans === 1 ? '$60,000' : '$40,000'}, and your reputation suffers. You spend{' '}
          {money(sim.weeklyCosts(g))} a week and earn {money(sim.weeklyIncome(g))}.
        </p>
        <p className="muted">
          Look at Team and Money before you go on. Hire when the runway is longer than 14 weeks, not when
          the work feels like a lot.
        </p>
        <button className="btn primary" onClick={() => act(sim.carryOn)}>
          Look at the numbers <ArrowRight />
        </button>
      </>
    )
  else body = <Year g={g} act={act} save={save} quit={quit} />
  return (
    <dialog ref={box} className={'deskDialog ' + w.kind} aria-label={event?.title || 'Your decision'}>
      <section>{body}</section>
    </dialog>
  )
}
function Year({ g, act, save, quit }) {
  const card = useMemo(() => sim.reportCard(g), [])
  useEffect(() => {
    // Count each finished year once, even if this page is opened again.
    const id = 'year-' + g.seed + '-' + g.week
    if (extras.company.seen.includes(id)) return
    keep('company', {
      best: Math.max(extras.company.best, card.total),
      finished: extras.company.finished + (card.broke ? 0 : 1),
      seen: [...extras.company.seen, id],
    })
    markDay()
    if (!card.broke) tone('win')
  }, [])
  return (
    <>
      <small className="accent">
        {card.broke ? 'The end of ' + g.name : 'Year ' + (sim.yearOf(g) - 1) + ' at ' + g.name}
      </small>
      <h2 tabIndex={-1}>{card.broke ? 'The money is gone' : 'Your report card'}</h2>
      <div className="row reportTop">
        <span className="gradeMark">{card.grade}</span>
        <p>
          {card.broke
            ? `You made it to week ${g.week}. Most companies fail at some point, and you now know why this one did.`
            : `${Math.round(g.users).toLocaleString('en-US')} customers, ${g.team.length} people, ${short(g.cash)} in the bank.`}{' '}
          {card.good} of {card.all} decisions were strong.
        </p>
      </div>
      <div className="scores">
        {card.scores.map((s) => (
          <div key={s.area}>
            <span className="row between">
              <strong>{s.name}</strong>
              <b>{s.score}</b>
            </span>
            <Bar value={s.score} max={100} />
          </div>
        ))}
      </div>
      {card.lessons.length > 0 && (
        <div className="principle">
          <strong>Worth ten minutes each</strong>
          {card.lessons.map((id) => (
            <a key={id} href={href(lessonById[id])} className="row accent">
              <BookOpen size={16} /> {lessonById[id].title}
            </a>
          ))}
        </div>
      )}
      <div className="row wrapButtons">
        {!card.broke && (
          <button className="btn primary" onClick={() => act(sim.nextYear)}>
            Start the next year <ArrowRight />
          </button>
        )}
        <button className={'btn' + (card.broke ? ' primary' : '')} onClick={quit}>
          New company
        </button>
        <a className="btn" href="#play">
          Done for now
        </a>
      </div>
    </>
  )
}
