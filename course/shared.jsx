import { useLayoutEffect, useRef } from 'react'
import {
  X,
  Star,
  Flame,
  Flag,
  RotateCcw,
  Zap,
  LayoutGrid,
  Atom,
  Users,
  Rocket,
  Mountain,
  Layers,
  CodeXml,
  AppWindow,
  Boxes,
  Waypoints,
  GitBranch,
  Triangle,
  Network,
  Lock,
  Bookmark,
  Database,
  Columns3,
  ChartNoAxesCombined,
  Cable,
  Shapes,
  GitPullRequest,
  Compass,
  Braces,
  Timer,
  Play,
  Search,
  Sparkles,
  MessageSquare,
  Route,
  Server,
  ShieldCheck,
  Table2,
  Bug,
  Bot,
  DoorOpen,
  HeartHandshake,
  Factory,
  CalendarRange,
  Binary,
  SquareTerminal,
  Type,
  Brain,
  Gamepad2,
  Building2,
  UserRoundSearch,
} from 'lucide-react'
import { passes, records, change } from './progress'
export const num = (i) => String(i + 1).padStart(2, '0')
export const href = (l) => '#learn/' + l.id
// Paths to jobs that don't interview with code. Coding practice steps back there.
export const noCode = (path) => ['hr', 'operations', 'program', 'marketing'].includes(path.id)
export const icons = {
  team: Columns3,
  growth: ChartNoAxesCombined,
  field: Cable,
  studio: Shapes,
  production: GitPullRequest,
  strategy: Compass,
  js: CodeXml,
  layout: LayoutGrid,
  dom: AppWindow,
  data: Database,
  react: Atom,
  systems: Layers,
  workflow: GitBranch,
  vercel: Triangle,
  architecture: Network,
  leadership: Users,
  capstone: Rocket,
  coding: Braces,
  utilities: Timer,
  interfaces: AppWindow,
  browser: Lock,
  design: Network,
  scale: Waypoints,
  library: Layers,
  motion: Play,
  product: ChartNoAxesCombined,
  market: Search,
  models: Sparkles,
  cases: Cable,
  people: Users,
  behavioral: MessageSquare,
  find: UserRoundSearch,
  loop: Route,
  typescript: Type,
  patterns: Binary,
  pyprep: SquareTerminal,
  platform: Server,
  operate: ShieldCheck,
  analysis: Table2,
  backend: Database,
  testing: Bug,
  assistants: Bot,
  onboarding: DoorOpen,
  peopleops: HeartHandshake,
  bizops: Factory,
  program: CalendarRange,
}
export function Tile({ id }) {
  const I = icons[id] || Boxes
  return (
    <span className={'tile ' + id} aria-hidden="true">
      {id === 'js' ? <b>JS</b> : <I size={25} />}
    </span>
  )
}
export function Text({ children }) {
  return String(children)
    .split(/(`[^`]+`)/g)
    .map((s, i) =>
      i % 2 ? (
        <code key={i} translate="no">
          {s.slice(1, -1)}
        </code>
      ) : (
        s
      ),
    )
}
export function Modal({ title, close, children, side = false }) {
  const r = useRef(),
    cb = useRef(close)
  cb.current = close
  // A layout effect closes the dialog while it is still on the page, so the browser
  // can return focus to the control that opened it.
  useLayoutEffect(() => {
    const el = r.current
    el.showModal()
    el.querySelector('[data-autofocus]')?.focus()
    el.oncancel = (e) => {
      e.preventDefault()
      cb.current()
    }
    return () => el.close()
  }, [])
  return (
    // A click next to the dialog closes it. Escape and the Close button do the same.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={r}
      className={side ? 'drawer' : ''}
      onClick={(e) => {
        if (e.target === r.current) close()
      }}
      aria-label={title}
    >
      <section>
        <div className="row between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
export function Pin({ l }) {
  const on = !!records[l.id].saved
  return (
    <button
      className="icon"
      title={on ? 'Remove bookmark' : 'Bookmark lesson'}
      aria-label={on ? 'Remove bookmark' : 'Bookmark lesson'}
      aria-pressed={on}
      onClick={() => change(l.id, { saved: !on })}
    >
      <Bookmark fill={on ? 'currentColor' : 'none'} size={18} />
    </button>
  )
}
export function LessonLink({ l }) {
  return (
    <div className="row linkline">
      <a className="row grow" href={href(l)}>
        <Tile id={l.unit} />
        <span>
          {l.title}
          <small>
            {l.minutes} min ·{' '}
            {passes(l) ? 'Complete' : records[l.id].visited ? 'In progress' : 'Not started'}
          </small>
        </span>
      </a>
      <Pin l={l} />
    </div>
  )
}
const badgeIcons = {
  team: Columns3,
  growth: ChartNoAxesCombined,
  field: Cable,
  studio: Shapes,
  production: GitPullRequest,
  strategy: Compass,
  star: Star,
  fire: Flame,
  flag: Flag,
  redo: RotateCcw,
  bolt: Zap,
  grid: LayoutGrid,
  atom: Atom,
  users: Users,
  rocket: Rocket,
  peak: Mountain,
  coding: Braces,
  design: Network,
  product: ChartNoAxesCombined,
  behavioral: MessageSquare,
  quick: Brain,
  arcade: Gamepad2,
  company: Building2,
}
const colors = [
  ['#ffd977', '#ea9251'],
  ['#ffaf8e', '#f06d79'],
  ['#c4aeff', '#8e69df'],
  ['#74dccd', '#229998'],
  ['#68cdf0', '#466bc4'],
]
export function Medal({ badge: b, index: i }) {
  const I = badgeIcons[b.icon],
    [a, c] = colors[i % 5]
  return (
    <span className={'medal ' + (b.won ? 'won' : '')} style={{ '--a': a, '--c': c }} aria-hidden="true">
      <span>
        <I size={25} fill={i < 2 ? 'currentColor' : 'none'} strokeWidth={2.2} />
      </span>
      {!b.won && (
        <i>
          <Lock size={10} strokeWidth={2.5} />
        </i>
      )}
    </span>
  )
}
export function Bar({ value, max }) {
  return (
    <span
      className="bar"
      role="progressbar"
      aria-label="Progress"
      aria-valuemin="0"
      aria-valuenow={value}
      aria-valuemax={max}
    >
      <span style={{ width: (value / max) * 100 + '%' }} />
    </span>
  )
}
