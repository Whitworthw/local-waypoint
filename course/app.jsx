import { createRoot } from 'react-dom/client'
import { oneDarkHighlightStyle } from '@codemirror/theme-one-dark'
import { StyleModule } from 'style-mod'
import { useEffect, useState, useRef, useSyncExternalStore } from 'react'
import {
  BookOpen,
  Bookmark,
  ChartNoAxesColumn,
  CodeXml,
  Sparkles,
  Settings,
  Sun,
  Moon,
  Search,
  Flame,
  ChevronRight,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Layers,
  Play,
  Check,
  Flag,
  Timer,
  FileText,
  Braces,
  Map,
  Route,
  MessageSquare,
  Upload,
  Download,
  Zap,
  CircleCheck,
} from 'lucide-react'
import {
  fresh,
  notify,
  units,
  paths,
  selectPath,
  byUnit,
  lessons,
  passes,
  countUnit,
  change,
  records,
  duration,
  durationText,
  stats,
  subscribe,
  snapshot,
  labURL,
  problem,
  day,
  backup,
  restore,
  report,
} from './progress'
import { Tile, Modal, Pin, LessonLink, Medal, Bar, num, href } from './shared'
import { search, shortcut } from './search.js'
import { Lesson, Tutor } from './study'
import { TutorSetup } from './tutor-setup'

if (oneDarkHighlightStyle.module) StyleModule.mount(document, oneDarkHighlightStyle.module)
const tabs = [
  ['path', Map, 'Learning path'],
  ['lab', CodeXml, 'Practice'],
  ['progress', ChartNoAxesColumn, 'Progress'],
  ['saved', Bookmark, 'Saved'],
]
function Header({ active, open }) {
  return (
    <header className="top">
      <div className="wrap navbar row">
        <a className="wordmark row" href="#path">
          <img src="/mark.svg" alt="" width="36" height="32" />
          <span className="identity">
            {APP_NAME}
            <small>v{APP_VERSION}</small>
          </span>
        </a>
        <nav className="row" aria-label="Main">
          {tabs.map(([id, I, label]) => (
            <a key={id} href={'#' + id} aria-current={active === id ? 'page' : undefined} className="row">
              <I size={18} />
              {label}
            </a>
          ))}
        </nav>
        <div className="tools row">
          <button
            className="icon"
            onClick={() => open('search')}
            aria-label="Search lessons"
            title={'Search lessons (' + shortcut('K') + ')'}
          >
            <Search />
          </button>
          <button className="btn tutor" onClick={() => open('tutor')}>
            <Sparkles size={17} />
            Ask tutor
          </button>
          <button
            className="icon settings"
            title="Settings & progress"
            aria-label="Settings"
            onClick={() => open('settings')}
          >
            <Settings size={20} />
          </button>
        </div>
      </div>
    </header>
  )
}
function Module({ u, expanded, toggle, next, position }) {
  const n = countUnit(u),
    complete = n === u.lessons.length
  return (
    <section className={'panel unit ' + (expanded ? 'open' : '')}>
      <button className="module row" onClick={toggle} aria-expanded={expanded}>
        <Tile id={u.id} />
        <span className="grow moduleTitle">
          <span className="eyebrow">Module {num(position)}</span>
          <strong>{u.title}</strong>
        </span>
        <span className="right-count row">
          {complete ? <CircleCheck size={18} className="mint" /> : n + ' / ' + u.lessons.length}
          <ChevronDown size={19} />
        </span>
      </button>
      {expanded && (
        <div className="lessonList">
          {u.lessons.map((l) => {
            const done = passes(l),
              current = l === next && !done
            return (
              <a
                key={l.id}
                className={'row lessonRow ' + (current ? 'current ' : '') + (done ? 'passed' : '')}
                href={href(l)}
                aria-current={current ? 'step' : undefined}
              >
                <span className="stepDot">
                  {done ? (
                    <Check size={13} strokeWidth={3} />
                  ) : current ? (
                    <Play size={9} fill="currentColor" />
                  ) : l.final ? (
                    <Flag size={12} />
                  ) : null}
                </span>
                <span className="grow">
                  {l.title}
                  {l.final && <span className="tag">Milestone</span>}
                </span>
                {records[l.id].saved && <Bookmark size={14} className="accent" fill="currentColor" />}
                <span className="minutes">{l.minutes} min</span>
                {current && <ArrowRight size={16} />}
              </a>
            )
          })}
        </div>
      )}
    </section>
  )
}
function Ring({ value, total }) {
  const p = Math.floor((value * 100) / total)
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="44" />
        <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray={p + ' 100'} />
      </svg>
      <b>
        {p}
        <em>%</em>
      </b>
    </div>
  )
}
function Summary({ s, scoped = false }) {
  const info = scoped ? s.path : s,
    total = scoped ? s.path.lessons.length : lessons.length
  return (
    <div className="panel summary">
      <div className="row between">
        <h2>{scoped && s.path.id !== 'all' ? 'Path progress' : 'Your progress'}</h2>
        <a href="#progress" aria-label="View progress details" className="icon">
          <ArrowUpRight size={19} />
        </a>
      </div>
      <div className="row measure">
        <Ring value={info.count} total={total} />
        <div className="grow">
          <div>
            <b>{info.count}</b> / {total} lessons
          </div>
          <div>
            <b>{info.milestones.length}</b> / {scoped ? s.path.modules.length : units.length} milestones
          </div>
        </div>
      </div>
      <div className="levelBlock">
        <div className="row between">
          <strong className="row">
            <Zap size={16} fill="currentColor" />
            Level {s.level}
          </strong>
          <span>{s.xp % 250} / 250 XP</span>
        </div>
        <Bar value={s.xp % 250} max={250} />
      </div>
    </div>
  )
}
function Week({ s }) {
  const now = new Date(),
    offset = -((now.getDay() + 6) % 7)
  return (
    <section className="panel week">
      <div className="row between">
        <h2>This week</h2>
        <span className="streak row">
          <Flame size={16} fill="currentColor" />
          {s.streak} day streak
        </span>
      </div>
      <div className="weekrow">
        {'MTWTFSS'.split('').map((label, i) => {
          const d = day(i + offset),
            done = s.days.has(d)
          return (
            <span
              key={i}
              role="img"
              className={(done ? 'done ' : '') + (i + offset === 0 ? 'today' : '')}
              title={d + (done ? ' · Practiced' : '')}
              aria-label={d + (done ? ' practiced' : ' not practiced')}
            >
              <i>{done ? <Check size={14} strokeWidth={3} /> : null}</i>
              {label}
            </span>
          )
        })}
      </div>
    </section>
  )
}
function Badges({ s, full }) {
  const earned = s.badges.filter((b) => b.won).length
  const list = full ? s.badges : [...s.badges].sort((a, b) => Number(b.won) - Number(a.won)).slice(0, 3)
  return (
    <section className={'panel awards ' + (full ? 'all' : '')} id="badges">
      <div className="row between">
        <h2 tabIndex={-1}>Achievements</h2>
        {full ? (
          <span className="muted">
            {earned} / {s.badges.length} earned
          </span>
        ) : (
          <a href="#progress/awards" className="subtle row">
            See all <ChevronRight size={15} />
          </a>
        )}
      </div>
      <div className="awardlist">
        {list.map((b) => (
          <div title={b.task} key={b.icon}>
            <Medal badge={b} index={s.badges.indexOf(b)} />
            <strong>{b.label}</strong>
            {full && (
              <>
                <small>{b.task}</small>
                <span className={'tag ' + (b.won ? 'mint' : '')}>{b.won ? 'Earned' : 'Locked'}</span>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
function PathPicker({ s, close }) {
  return (
    <Modal title="Choose your path" close={close}>
      <p className="pathIntro">
        Start with a role or take the full course. Switch anytime. Completed lessons and XP carry over.
      </p>
      <div className="pathOptions">
        {paths.map((p) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={p.id === s.path.id}
            onClick={() => {
              selectPath(p.id)
              close()
              // The new path replaces the button that opened this dialog.
              requestAnimationFrame(() => document.querySelector('.pathSwitch')?.focus())
            }}
          >
            <Tile
              id={
                {
                  all: 'strategy',
                  frontend: 'js',
                  systems: 'systems',
                  creative: 'studio',
                  marketing: 'growth',
                  delivery: 'field',
                  management: 'leadership',
                }[p.id]
              }
            />
            <span className="grow">
              <strong>{p.label}</strong>
              <small>{p.goal}</small>
              <small className="completion">
                {p.lessons.filter(passes).length} / {p.lessons.length} lessons ·{' '}
                {durationText(duration(p.lessons))}
              </small>
            </span>
            {p.id === s.path.id ? <CircleCheck className="accent" size={19} /> : <ChevronRight size={18} />}
          </button>
        ))}
      </div>
    </Modal>
  )
}
function Path({ s, open }) {
  const plan = s.path

  const u = byUnit[s.next.unit],
    all = plan.count === plan.lessons.length
  const [expanded, set] = useState(() => [u.id])
  const opened = expanded.length === plan.modules.length
  return (
    <main className="wrap landing">
      <section className="hero">
        <button className="pathSwitch row" aria-haspopup="dialog" onClick={() => open('paths')}>
          <Route size={16} />
          {plan.id === 'all' ? 'Choose a role' : 'Switch path'}
          <ChevronDown size={16} />
        </button>
        <h1 tabIndex={-1}>{plan.title}</h1>
        <div className="meta row">
          <span>
            <Layers />
            {plan.modules.length} modules
          </span>
          <i />
          <span>
            <BookOpen />
            {plan.lessons.length} lessons
          </span>
          <i />
          <span>
            <Clock3 />
            {durationText(duration(plan.lessons))}
          </span>
        </div>
        <div className="row heroActions">
          <a href={all ? '#progress' : href(s.next)} className="btn primary">
            {all ? 'Review progress' : s.last ? 'Continue learning' : 'Start learning'}
            <ArrowRight size={19} />
          </a>
          {s.last && !all && <span className="resumeText">{s.next.title}</span>}
        </div>
      </section>
      <div className="grid">
        <div>
          <div className="row between outlineTitle">
            <h2>{plan.id === 'all' ? 'Course outline' : 'Path outline'}</h2>
            <button className="row subtle" onClick={() => set(opened ? [] : plan.modules.map((u) => u.id))}>
              {opened ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
              {opened ? 'Collapse all' : 'Expand all'}
            </button>
          </div>
          {plan.modules.map((mod, position) => (
            <Module
              key={mod.id}
              u={mod}
              position={position}
              expanded={expanded.includes(mod.id)}
              next={s.next}
              toggle={() =>
                set(
                  expanded.includes(mod.id) ? expanded.filter((k) => k !== mod.id) : [...expanded, mod.id],
                )
              }
            />
          ))}
        </div>
        <aside className="stack">
          <Summary s={s} scoped />
          <Week s={s} />
          <Badges s={s} />
          <a href={labURL('cram')} className="panel shortcut row">
            <Timer />
            <span className="grow">
              <strong>Short on time?</strong>
              <small>Try a 10-minute cram session</small>
            </span>
            <ChevronRight />
          </a>
        </aside>
      </div>
    </main>
  )
}
function Move() {
  const [note, set] = useState(''),
    input = useRef()
  const load = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    try {
      if (file.size > 20000000) throw Error('Use a backup smaller than 20 MB.')
      let data
      try {
        data = JSON.parse(await file.text())
      } catch {
        throw Error('This file isn’t a Waypoint backup. Select the JSON file you saved from this course.')
      }
      if (
        !confirm(
          'Merge this course backup? Passed lessons and attempts are kept. The most recent version of each lesson supplies its drafts, notes and bookmarks.',
        )
      )
        return
      restore(data)
      set(problem || 'Backup merged. Your progress is up to date.')
    } catch (err) {
      set(err.message)
    }
  }
  return (
    <section className="panel padded flow">
      <h2>Keep your progress</h2>
      <p>
        Course work saves in this browser on this site. Before switching devices or clearing browser data,
        download a private backup. It includes your code, answers, notes, tutor conversations, XP and
        activity days.
      </p>
      <div className="row wrapButtons">
        <button className="btn" onClick={backup}>
          <Download />
          Save backup
        </button>
        <button className="btn" onClick={() => input.current.click()}>
          <Upload />
          Load backup
        </button>
        <input type="file" ref={input} hidden onChange={load} accept="application/json,.json" />
      </div>
      <small role="status">{note}</small>
      <p>
        Move your original JavaScript drills, mock interviews and cram sessions separately in{' '}
        <a className="accent" href={labURL('report')}>
          Practice report → Move progress
        </a>
        .
      </p>
      <hr />
      <h3>Share a study report</h3>
      <p>
        Includes attempts, code and conversations from this course and the practice lab. Check for personal
        information before sharing.
      </p>
      <button className="btn" onClick={report}>
        <FileText />
        Download report
      </button>
    </section>
  )
}
function Progress({ s }) {
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Your progress</h1>
      {s.path.id !== 'all' && (
        <p className="progressScope">
          All paths share this progress and XP.{' '}
          <a href="#path" className="accent">
            Back to {s.path.label} →
          </a>
        </p>
      )}
      <div className="grid">
        <div className="stack">
          <section className="panel padded">
            <div className="row between">
              <h2>Milestones</h2>
              <span className="muted">
                {s.milestones.length} of {units.length}
              </span>
            </div>
            {units.map((u) => (
              <a
                className="row linkline"
                key={u.id}
                href={href(u.lessons.find((l) => !passes(l)) || u.lessons.at(-1))}
              >
                <Tile id={u.id} />
                <div className="grow">
                  <strong>{u.milestone}</strong>
                  <small>
                    {u.title} · {countUnit(u)} of {u.lessons.length} lessons
                  </small>
                </div>
                {s.milestones.includes(u) ? <CircleCheck className="mint" /> : <ChevronRight />}
              </a>
            ))}
          </section>
          <Badges s={s} full />
          {s.seen.length > 0 && (
            <section className="panel padded">
              <h2>Recent lessons</h2>
              {s.seen.slice(0, 6).map((l) => (
                <LessonLink key={l.id} l={l} />
              ))}
            </section>
          )}
        </div>
        <aside className="stack">
          <Summary s={s} scoped />
          <Week s={s} />
          <section className="panel padded flow">
            <h2>{s.xp.toLocaleString()} XP earned</h2>
            <div>Lessons · {s.count} × 25 XP</div>
            <div>Modules · {s.milestones.length} × 75 XP</div>
            <div>Practice · {s.wins.size} × 5 XP</div>
            <small>
              Earn points once for each pass and level up every 250 XP. Check an answer or run practice
              tests each day to keep your streak.
            </small>
          </section>
          <Move />
        </aside>
      </div>
    </main>
  )
}
const quick = [
  ['refresher', Timer, '30-minute refresher', 'Predict the output, then write the code.'],
  ['cram', Zap, '10-minute cram', 'Revisit tricky topics from your JavaScript practice.'],
  ['interview', MessageSquare, 'Mock interview', 'Build a search box, a tree or a card list.'],
  ['drills/uiClosures', Braces, 'Closure crash course', 'Ten UI problems, from a counter to undo.'],
  ['practice', Layers, 'Array practice', 'Move, sort and transform items in a list.'],
  ['trace', Route, 'Step through', 'See how data moves, one step at a time.'],
  ['reference', BookOpen, 'Syntax guide', 'Look up a method and its JSDoc.'],
  ['modern', Sparkles, 'New in JavaScript & CSS', 'Try newer features with short examples.'],
  ['report', FileText, 'Practice report', 'Review answers and move practice data.'],
]
function Lab({ s }) {
  const review = s.seen
    .filter((l) => {
      const e = records[l.id].events || []
      return e.some((v) => v.type === 'chat' || (v.type === 'check' && !v.ok) || v.type === 'solution')
    })
    .slice(0, 4)
  return (
    <main className="wrap page">
      <h1 tabIndex={-1}>Practice</h1>
      {review.length > 0 && (
        <section className="panel padded review">
          <h2>Worth revisiting</h2>
          <p>Recent lessons where you asked for help, checked a solution or missed a question.</p>
          {review.map((l) => (
            <LessonLink l={l} key={l.id} />
          ))}
        </section>
      )}
      <h2>JavaScript lab</h2>
      <div className="labGrid">
        {quick.map(([url, I, label, desc]) => (
          <a key={url} href={labURL(url)} className="panel padded">
            <I className="accent" />
            <h3>{label}</h3>
            <small>{desc}</small>
          </a>
        ))}
      </div>
      <h2>10 reps per skill</h2>
      <div className="row wrapButtons">
        {DRILLS.map(([id, label]) => (
          <a key={id} className="btn" href={labURL('drills/' + id)}>
            {label}
            <span className="drillcount">
              {Array.from({ length: 10 }, (_, n) => s.wins.has('d-' + id + '-' + n)).filter(Boolean).length}
              /10
            </span>
          </a>
        ))}
      </div>
    </main>
  )
}
function Saved() {
  const list = lessons.filter((l) => records[l.id].saved || records[l.id].notes)
  return (
    <main className="wrap page slim">
      <h1 tabIndex={-1}>Saved</h1>
      <section className="panel padded">
        <h2>Bookmarks &amp; notes</h2>
        {list.length ? (
          list.map((l) => (
            <div key={l.id}>
              <LessonLink l={l} />
              {records[l.id].notes && <p className="note">{records[l.id].notes}</p>}
            </div>
          ))
        ) : (
          <div className="empty">
            <Bookmark size={32} />
            <h3>Keep a lesson handy</h3>
            <p>Use the bookmark or write a note in any lesson to see it here.</p>
            <a className="btn" href="#path">
              Browse lessons <ArrowRight />
            </a>
          </div>
        )}
      </section>
    </main>
  )
}
function Find({ close, s }) {
  const [query, set] = useState('')
  const matches = query.trim()
    ? search(lessons, query, (l) => byUnit[l.unit].title)
    : [s.next, ...s.seen.filter((l) => l !== s.next).slice(0, 4)]
  return (
    <Modal title="Find a lesson" close={close}>
      <input
        placeholder="Search for Grid, Jira, React, CMS…"
        type="search"
        aria-label="Find a lesson"
        data-autofocus
        value={query}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches.length) {
            location.hash = href(matches[0])
            close()
          }
        }}
      />
      <small role="status">
        {!query.trim()
          ? 'Up next & recent'
          : !matches.length
            ? 'No matches. Try fewer words.'
            : matches.length + (matches.length === 1 ? ' match' : ' matches')}
      </small>
      {matches.map((l) => (
        <a className="row linkline" onClick={close} key={l.id} href={href(l)}>
          <Tile id={l.unit} />
          <div>
            {l.title}
            <small>{byUnit[l.unit].title}</small>
          </div>
        </a>
      ))}
    </Modal>
  )
}
function App() {
  useSyncExternalStore(subscribe, snapshot)
  const [route, setRoute] = useState(location.hash),
    [modal, open] = useState(new URLSearchParams(location.search).get('tutor') === 'ai' ? 'tutor' : null)
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'dark')
  const [focus, setFocus] = useState(false)
  const shown = useRef(route)
  const toggle = () => {
    const t = theme === 'light' ? 'dark' : 'light'
    setTheme(t)
    document.documentElement.dataset.theme = t
    try {
      if (!fresh) localStorage.setItem('js-practice-theme', t)
    } catch {}
  }
  const [part, id] = route.slice(1).split('/'),
    l = part === 'learn' && lessons.find((v) => v.id === id)
  const active = tabs.some((t) => t[0] === part) ? part : 'path',
    s = stats()
  const close = () => open(null)
  useEffect(() => {
    const update = () => {
      if (!document.hidden) notify()
    }
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  useEffect(() => {
    const navigate = () => {
      setRoute(location.hash)
      open(null)
      if (!location.hash.startsWith('#learn/')) setFocus(false)
    }
    const handle = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open('search')
      } else if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setFocus(false)
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', handle)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', handle)
    }
  }, [])
  useEffect(() => {
    document.title = (l ? l.title : tabs.find((t) => t[0] === active)[2]) + ' · ' + APP_NAME
    const awards = route === '#progress/awards' && document.getElementById('badges')
    if (awards) awards.scrollIntoView()
    else window.scrollTo(0, 0)
    // Start keyboard and screen reader users at the new heading. Leave the first load alone.
    if (shown.current !== route) {
      shown.current = route
      const heading = awards ? awards.querySelector('h2') : document.querySelector('main h1')
      heading?.focus({ preventScroll: true })
    }
    if (l) change(l.id, { visited: Date.now() })
  }, [route])
  return (
    <>
      {!focus && <Header {...{ active, open }} />}
      {problem && (
        <div className="warning" role="alert">
          {problem}
        </div>
      )}
      {l ? (
        <Lesson key={l.id} {...{ l, s, focus, setFocus, open, theme }} />
      ) : active === 'progress' ? (
        <Progress s={s} />
      ) : active === 'lab' ? (
        <Lab s={s} />
      ) : active === 'saved' ? (
        <Saved />
      ) : (
        <Path key={s.path.id} s={s} open={open} />
      )}
      {modal === 'paths' && <PathPicker s={s} close={close} />}
      {modal === 'search' && <Find {...{ close, s }} />}
      {modal === 'tutor' && <Tutor id={l?.id || 'general'} close={close} />}
      {modal === 'settings' && (
        <Modal title="Settings" close={close}>
          <p className="version">
            {APP_NAME} · v{APP_VERSION}
          </p>
          <button className="btn" onClick={toggle}>
            {theme === 'dark' ? <Sun /> : <Moon />}Use {theme === 'dark' ? 'light' : 'dark'} mode
          </button>
          <TutorSetup />
          <Move />
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('app')).render(<App />)
