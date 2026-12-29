import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Download,
  Dices,
  Lightbulb,
  Lock,
  Mic,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { day, download, extras, keep, lessonById, markDay, problem } from './progress'
import { Bar, href } from './shared'
import { tone } from './flair'
import { cultures } from './careers-data.js'
import {
  companyThemes,
  examples,
  families,
  familyOfRole,
  fieldById,
  fields,
  marks,
  questionById,
  questions,
  sources,
  themeById,
  themes,
} from './stories-data.js'
import {
  about,
  activeNotes,
  blank,
  clock,
  coverage,
  cue,
  draw,
  enough,
  erased,
  exportText,
  filled,
  findPauses,
  firstSentence,
  followUp,
  hasText,
  isReady,
  lengthNote,
  live,
  matches,
  maxStories,
  maxThemes,
  nameOf,
  newId,
  nextField,
  nextStep,
  notes,
  pauseNote,
  place,
  pool,
  questionFor,
  quietOf,
  results,
  setQuiet,
  spoken,
  storySeconds,
  suggestion,
  themesOf,
  toggleTheme,
} from './stories-engine.js'

// Typing goes here first and is saved a moment later. It lives outside React, because every
// address on this page starts a new component, and the next one must see the latest words.
const unsaved = new Map()
let timer
// An empty new story isn't worth a place in the list. A saved one that was emptied on purpose is.
const worthSaving = (s) => s.gone || hasText(s) || extras.stories.items.some((x) => x.id === s.id)
function flush() {
  clearTimeout(timer)
  const changed = [...unsaved.values()].filter(worthSaving)
  if (!changed.length) return
  for (const s of changed) unsaved.delete(s.id)
  keep('stories', { items: place(extras.stories.items, changed) })
}
const allStories = () => live(place(extras.stories.items, [...unsaved.values()].filter(worthSaving)))
const findStory = (id) => {
  const story = unsaved.get(id) || extras.stories.items.find((s) => s.id === id)
  return story && !story.gone ? story : null
}
function edit(id, patch) {
  unsaved.set(id, { ...findStory(id), ...patch, at: Date.now() })
  clearTimeout(timer)
  timer = setTimeout(flush, 500)
}
addEventListener('pagehide', flush)
document.addEventListener('visibilitychange', () => document.hidden && flush())

let deleted = null // The last deleted story, so that it can come back. Never written anywhere.
let typing = false // Someone who presses Next at a keyboard wants to go on typing.
const filter = { family: null, theme: '' }

export function Stories({ rest }) {
  useEffect(() => flush, [])
  const [view, id, more] = rest
  const own = live(extras.stories.items)
  if (view === 'find' && own.length < maxStories) return <Find theme={themeById[id]} />
  if (view === 'write') return <Write id={id} field={fieldById[more] || fields[0]} />
  if (view === 'story') return <Read id={id} />
  if (view === 'example' && examples.some((e) => e.id === id)) return <Example id={id} />
  if (view === 'themes') return <Themes />
  if (view === 'practice')
    return questionById[id] ? <Ask q={questionById[id]} preset={more} /> : <Practice />
  if (view === 'evening') return <Evening />
  return <Home full={view === 'find'} />
}
const Tabs = ({ here }) => (
  <div className="storiesTabs" role="navigation" aria-label="Story bank">
    {[
      ['', 'Stories'],
      ['themes', 'Themes'],
      ['practice', 'Practice'],
      ['evening', 'Overview'],
    ].map(([id, label]) => (
      <a key={id} href={'#stories' + (id && '/' + id)} aria-current={here === id ? 'page' : undefined}>
        {label}
      </a>
    ))}
  </div>
)
const Back = ({ to = '#stories', children = 'Story bank' }) => (
  <a className="subtle row backLink" href={to}>
    <ArrowLeft size={17} />
    {children}
  </a>
)
const Tags = ({ story }) => (
  <span className="storiesTags">
    {themesOf(story).map((t) => (
      <span key={t}>{themeById[t].name}</span>
    ))}
  </span>
)

function Home({ full }) {
  const [, redraw] = useState(0)
  // Screen readers announce a message only when it appears after the page.
  const [arrived, setArrived] = useState(false)
  useEffect(() => setArrived(true), [])
  const own = allStories()
  const { runs } = extras.stories
  const step = nextStep(own, runs)
  const ready = own.filter(isReady).length
  const undo = () => {
    const back = deleted
    deleted = null
    edit(back.id, back)
    flush()
    redraw((n) => n + 1)
    document.querySelector('main h1')?.focus()
  }
  return (
    <main className="wrap page storiesPage">
      <h1 tabIndex={-1}>Story bank</h1>
      <p className="lead">
        Real moments, ready to tell. Six to eight are enough for most “Tell me about a time…” questions.
      </p>
      <Tabs here="" />
      <div role="status">
        {arrived && full && (
          <p className="panel storiesToast">
            You have {maxStories} stories, and that’s the limit. Delete one to make room.
          </p>
        )}
        {arrived && deleted && (
          <div className="panel row between storiesToast">
            <span>Deleted “{nameOf(deleted)}”.</span>
            <span className="row">
              <button className="btn small" onClick={undo}>
                <Undo2 />
                Undo
              </button>
              <button
                className="icon"
                aria-label="Close this message"
                onClick={() => {
                  deleted = null
                  redraw((n) => n + 1)
                  document.querySelector('main h1')?.focus()
                }}
              >
                <X />
              </button>
            </span>
          </div>
        )}
      </div>
      <section className="panel padded storiesNext">
        <div className="grow">
          <h2>{step.title}</h2>
          <p>{step.text}</p>
        </div>
        <a className="btn primary" href={step.href}>
          {step.label} <ArrowRight />
        </a>
      </section>
      <p className="muted row storiesPrivate">
        <Lock size={15} />
        Your stories stay in this browser and in backups you download.
      </p>
      {own.length > 0 && (
        <section>
          <div className="row between storiesHead">
            <h2>
              {ready} of {enough} ready
            </h2>
            <a className="btn small" href="#stories/find">
              <Plus />
              New story
            </a>
          </div>
          <Bar value={Math.min(ready, enough)} max={enough} />
          <ul className="storiesList">
            {own.map((story) => (
              <li key={story.id}>
                <Card story={story} runs={runs} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="groupTitle">Two examples</h2>
        <p className="muted">Made up, to show the shape. They don’t count as yours.</p>
        <div className="storiesList">
          {examples.map((e) => (
            <a key={e.id} className="panel storiesCard storiesSample" href={'#stories/example/' + e.id}>
              <span className="storiesFlag">Example</span>
              <strong>{e.title}</strong>
              <small>{e.from}</small>
            </a>
          ))}
        </div>
      </section>
      <p className="muted storiesLearn">
        New to this? Start with the lesson{' '}
        <a className="accent" href={href(lessonById['story-bank'])}>
          {lessonById['story-bank'].title}
        </a>
        .
      </p>
    </main>
  )
}
function Card({ story, runs }) {
  const next = nextField(story)
  const told = runs.filter((r) => r.story === story.id).length
  const done = isReady(story)
  return (
    <a
      className="panel storiesCard"
      href={done ? '#stories/story/' + story.id : '#stories/write/' + story.id + '/' + next}
    >
      <strong>{nameOf(story)}</strong>
      <small>
        {done
          ? 'Ready · about ' +
            about(storySeconds(story)) +
            (told ? ' · told ' + (told === 1 ? 'once' : told + ' times') : '')
          : 'Next: ' + fieldById[next].name.toLowerCase()}
      </small>
      <Tags story={story} />
    </a>
  )
}

function Find({ theme }) {
  const [source, setSource] = useState(theme ? '' : 'work')
  const [picked, pick] = useState(null)
  const [title, setTitle] = useState('')
  const field = useRef()
  const place = sources.find((x) => x.id === source)
  const prompts = place
    ? place.prompts.map(([text, tags]) => ({ text, tags }))
    : sources.flatMap((x) =>
        x.prompts
          .filter(([, tags]) => tags.includes(theme.id))
          .map(([text, tags]) => ({ text, tags, from: x.name })),
      )
  const start = (e) => {
    e.preventDefault()
    const story = blank(newId())
    let tags = theme ? [theme.id] : []
    for (const t of picked?.tags || []) if (!tags.includes(t)) tags = toggleTheme({ tags }, t)
    edit(story.id, { ...story, title: title.trim(), tags })
    typing = true
    location.hash = '#stories/write/' + story.id + '/situation'
  }
  return (
    <main className="wrap page slim storiesPage">
      <Back />
      <h1 tabIndex={-1}>Find a moment</h1>
      <p className="lead">
        {theme ? (
          <>
            Looking for: <strong>{theme.name.toLowerCase()}</strong>. {theme.tests}
          </>
        ) : (
          'Small moments work best. Pick a place to look, then the line that reminds you of something.'
        )}
      </p>
      <section className="panel padded flow">
        <h2 id="storiesWhere">Where to look</h2>
        <div className="storiesChips" role="group" aria-labelledby="storiesWhere">
          {sources.map((x) => (
            <button
              key={x.id}
              aria-pressed={source === x.id}
              onClick={() => {
                setSource(theme && source === x.id ? '' : x.id)
                pick(null)
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        {place && <p>{place.note}</p>}
        <div className="choices storiesPrompts" role="group" aria-label="Does one of these ring a bell?">
          {prompts.map((x) => (
            <button
              key={x.text}
              className={picked?.text === x.text ? 'selected' : ''}
              aria-pressed={picked?.text === x.text}
              onClick={() => {
                pick(x)
                field.current.focus()
              }}
            >
              <span className="storiesPromptText">
                {x.text}
                {x.from && <small>{x.from}</small>}
              </span>
            </button>
          ))}
        </div>
        {source === 'gap' && (
          <p className="muted">
            Being asked about the gap itself?{' '}
            <a className="accent" href={href(lessonById['loop-gap'])}>
              {lessonById['loop-gap'].title}
            </a>
          </p>
        )}
      </section>
      <form className="panel padded flow storiesName" onSubmit={start}>
        <label htmlFor="storiesTitle">
          <strong>Got one? Give it a short name</strong>
        </label>
        <input
          id="storiesTitle"
          ref={field}
          maxLength={120}
          autoComplete="off"
          placeholder="For example: The broken ticket printer"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <small>Just for you. You can change it later.</small>
        <button className="btn primary">
          Write it down <ArrowRight />
        </button>
      </form>
    </main>
  )
}

const Missing = () => (
  <main className="wrap page slim storiesPage">
    <h1 tabIndex={-1}>That story isn’t here</h1>
    <p className="lead">It may have been deleted, or it’s saved in another browser.</p>
    <a className="btn primary" href="#stories">
      Open the story bank <ArrowRight />
    </a>
  </main>
)
// Notes wait until the typing stops, so nothing jumps while someone thinks.
function useSettled(story, wait = 900) {
  const [settled, set] = useState(story)
  useEffect(() => {
    const t = setTimeout(() => set(story), wait)
    return () => clearTimeout(t)
  }, [story])
  return settled
}
function Note({ note, story, changed, label }) {
  return (
    <div className="storiesNote">
      <Lightbulb size={18} aria-hidden="true" />
      <div>
        {label && <small>{label}</small>}
        <h3>{note.title}</h3>
        <p>{note.why}</p>
        <p>
          <strong>Try this:</strong> {note.how}
        </p>
        <button
          className="subtle"
          aria-label={'Ignore this note: ' + note.title}
          onClick={(e) => {
            const box = e.currentTarget.closest('.storiesNotes')
            edit(story.id, { tags: setQuiet(story, note.id, true) })
            changed()
            requestAnimationFrame(() => box?.focus())
          }}
        >
          It’s fine as it is
        </button>
      </div>
    </div>
  )
}
function Notes({ story, field, changed }) {
  const settled = useSettled(story)
  const quiet = quietOf(story)
  const here = (list) => (field ? list.filter((n) => n.field === field) : list)
  const all = here(activeNotes({ ...settled, tags: story.tags }))
  // Two at a time. More would feel like a red pen.
  const shown = all.slice(0, 2)
  const hidden = here(notes(settled)).filter((n) => quiet.includes(n.id))
  const started = field ? filled(story, field) : true
  return (
    <section className="storiesNotes" tabIndex={-1} aria-label="Notes on your words">
      <p className="srOnly" role="status">
        {shown.length ? shown.length + (shown.length === 1 ? ' note: ' : ' notes: ') + shown[0].title : ''}
      </p>
      {shown.map((n) => (
        <Note
          key={n.id + n.field}
          {...{ note: n, story, changed }}
          label={!field && n.field !== 'all' ? fieldById[n.field].name : ''}
        />
      ))}
      {all.length > shown.length && (
        <small>{all.length - shown.length} more after these. Take them one at a time.</small>
      )}
      {started && !shown.length && (
        <p className="row storiesFine">
          <Check size={17} />
          Nothing to point out here.
        </p>
      )}
      {hidden.length > 0 && (
        <button
          className="subtle"
          onClick={() => {
            let tags = story.tags
            for (const n of hidden) tags = setQuiet({ tags }, n.id, false)
            edit(story.id, { tags })
            changed()
          }}
        >
          Show {hidden.length === 1 ? '1 ignored note' : hidden.length + ' ignored notes'}
        </button>
      )}
      <small>Simple rules find these notes, not AI. They can be wrong. You know your story.</small>
    </section>
  )
}
function Write({ id, field }) {
  const [, redraw] = useState(0)
  const changed = () => redraw((n) => n + 1)
  const area = useRef()
  const story = findStory(id)
  useEffect(() => {
    if (!typing) return
    typing = false
    if (matchMedia('(pointer: fine)').matches) requestAnimationFrame(() => area.current?.focus())
  }, [])
  if (!story) return <Missing />
  const at = fields.indexOf(field)
  const next = fields[at + 1]
  const seconds = spoken(story[field.id])
  const saved = !unsaved.has(id)
  const to = (f) => '#stories/write/' + id + '/' + f.id
  const earlier = fields.filter((f, i) => i < at && filled(story, f.id))
  return (
    <main className="wrap page storiesPage storiesWrite">
      <Back>{nameOf(story)}</Back>
      <ol className="storiesSteps" aria-label="Parts of the story">
        {fields.map((f) => (
          <li key={f.id}>
            <a
              href={to(f)}
              aria-current={f === field ? 'step' : undefined}
              className={filled(story, f.id) ? 'done' : ''}
            >
              <i aria-hidden="true" />
              {f.name}
              {filled(story, f.id) && <span className="srOnly">, written</span>}
            </a>
          </li>
        ))}
      </ol>
      <div className="storiesDesk">
        <section className="panel padded flow">
          <h1 tabIndex={-1} id="storiesAsk">
            {field.ask}
          </h1>
          <p id="storiesHelp">{field.help}</p>
          <textarea
            ref={area}
            rows={field.id === 'action' ? 9 : 5}
            maxLength={field.max}
            aria-labelledby="storiesAsk"
            aria-describedby="storiesHelp"
            value={story[field.id]}
            onChange={(e) => {
              edit(id, { [field.id]: e.target.value })
              changed()
            }}
          />
          <div className="row between storiesMeter">
            <small>
              {seconds
                ? 'About ' + about(seconds) + ' out loud. Around ' + field.aim + ' is typical.'
                : 'Around ' + field.aim + ' seconds out loud is typical.'}
            </small>
            <small>{!worthSaving(story) ? '' : !saved ? 'Saving…' : problem ? 'Not saved' : 'Saved'}</small>
          </div>
          <div className="row between storiesMove">
            {at > 0 ? (
              <a className="btn" href={to(fields[at - 1])}>
                <ArrowLeft />
                Back
              </a>
            ) : (
              <span />
            )}
            <a
              className="btn primary"
              href={next ? to(next) : '#stories/story/' + id}
              onClick={() => {
                typing = !!next
              }}
            >
              {next ? 'Next: ' + next.name.toLowerCase() : 'See the whole story'} <ArrowRight />
            </a>
          </div>
        </section>
        <aside className="flow">
          {filled(story, field.id) && <Notes {...{ story, changed }} field={field.id} />}
          <section>
            <h2>Stuck? Answer one of these</h2>
            <ul className="plain">
              {field.nudges.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
          {earlier.length > 0 && (
            <details>
              <summary>Your story so far</summary>
              {earlier.map((f) => (
                <p key={f.id}>
                  <strong>{f.name}</strong>
                  <br />
                  {story[f.id]}
                </p>
              ))}
            </details>
          )}
        </aside>
      </div>
    </main>
  )
}
function Read({ id }) {
  const [, redraw] = useState(0)
  const changed = () => redraw((n) => n + 1)
  const story = findStory(id)
  if (!story) return <Missing />
  const { runs } = extras.stories
  const chosen = themesOf(story)
  const next = nextField(story)
  const total = storySeconds(story)
  const remove = () => {
    deleted = { ...story }
    // Leaving this address saves it. Saving here would flash an empty page first.
    unsaved.set(id, erased(story))
    location.hash = '#stories'
  }
  return (
    <main className="wrap page storiesPage">
      <Back />
      <h1 tabIndex={-1}>{nameOf(story)}</h1>
      <p className="lead">
        {total ? 'About ' + about(total) + ' out loud, at a calm pace. ' : ''}
        {isReady(story) ? 'It’s ready to tell.' : 'Rough is fine. Add the next part when you like.'}
      </p>
      <div className="row wrapButtons storiesActions">
        {isReady(story) ? (
          <button
            className="btn primary"
            onClick={() => {
              location.hash = '#stories/practice/' + questionFor(story, runs).id + '/' + id
            }}
          >
            <Clock3 />
            Practice telling it
          </button>
        ) : (
          <a className="btn primary" href={'#stories/write/' + id + '/' + next}>
            Next: {fieldById[next].name.toLowerCase()} <ArrowRight />
          </a>
        )}
        <a className="btn" href="#stories/find">
          <Plus />
          New story
        </a>
      </div>
      <div className="storiesDesk">
        <section className="panel padded storiesText">
          {fields.map((f) => (
            <div key={f.id}>
              <div className="row between">
                <h2>{f.name}</h2>
                <a className="btn small" href={'#stories/write/' + id + '/' + f.id}>
                  <Pencil />
                  {filled(story, f.id) ? 'Edit' : 'Add'}
                  <span className="srOnly"> {f.name.toLowerCase()}</span>
                </a>
              </div>
              <p>{story[f.id].trim() || <span className="muted">Empty for now.</span>}</p>
            </div>
          ))}
        </section>
        <aside className="stack">
          <section className="panel padded flow">
            <h2 id="storiesFits">What is it good for?</h2>
            <p>Choose what it really shows. One story can answer several questions.</p>
            <div className="storiesChips" role="group" aria-labelledby="storiesFits">
              {themes.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={chosen.includes(t.id)}
                  disabled={!chosen.includes(t.id) && chosen.length >= maxThemes}
                  onClick={() => {
                    edit(id, { tags: toggleTheme(story, t.id) })
                    changed()
                  }}
                >
                  {t.name}
                </button>
              ))}
            </div>
            {chosen.length >= maxThemes && <small>Six is the most. Remove one to choose another.</small>}
          </section>
          {isReady(story) && <Notes {...{ story, changed }} />}
          <section className="panel padded flow">
            <label htmlFor="storiesRename">
              <strong>Name</strong>
            </label>
            <input
              id="storiesRename"
              maxLength={120}
              autoComplete="off"
              value={story.title}
              onChange={(e) => {
                edit(id, { title: e.target.value })
                changed()
              }}
            />
            <button className="btn small" onClick={remove}>
              <Trash2 />
              Delete this story
            </button>
          </section>
        </aside>
      </div>
    </main>
  )
}
function Example({ id }) {
  const e = examples.find((x) => x.id === id)
  return (
    <main className="wrap page storiesPage">
      <Back />
      <h1 tabIndex={-1}>
        <span className="storiesFlag">Example</span> {e.title}
      </h1>
      <p className="lead">
        {e.from}. Made up for this app, about {about(storySeconds(e))} out loud.
      </p>
      <div className="storiesDesk">
        <section className="panel padded storiesText">
          {fields.map((f) => (
            <div key={f.id}>
              <h2>{f.name}</h2>
              <p>{e[f.id]}</p>
            </div>
          ))}
        </section>
        <aside className="stack">
          <section className="panel padded">
            <h2>Why it works</h2>
            <ul className="plain">
              {e.works.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </section>
          <section className="panel padded flow">
            <h2>Good for</h2>
            <Tags story={e} />
            <a className="btn primary" href="#stories/find">
              Write your own <ArrowRight />
            </a>
          </section>
        </aside>
      </div>
    </main>
  )
}

function Themes() {
  const own = allStories()
  const list = coverage(own)
  const covered = list.filter((c) => c.covered).length
  const most = own.map((s) => [s, themesOf(s).length]).sort((a, b) => b[1] - a[1])[0]
  return (
    <main className="wrap page storiesPage">
      <h1 tabIndex={-1}>What your stories cover</h1>
      <p className="lead">
        Twelve themes come up again and again. You don’t need twelve stories, because most fit two or three
        themes.
      </p>
      <Tabs here="themes" />
      <p>
        <strong>
          {covered} of {themes.length} covered.
        </strong>{' '}
        {covered === 0
          ? 'The first story usually fills two or three at once.'
          : covered < themes.length
            ? 'Fill the ones that matter for your role first.'
            : 'Every theme has a story.'}
        {most && most[1] > 4 && own.length > 1
          ? ' “' +
            nameOf(most[0]) +
            '” does a lot of the work. Have a second story ready, in case they ask for another.'
          : ''}
      </p>
      <Bar value={covered} max={themes.length} />
      <ul className="storiesThemes">
        {list.map(({ theme, ready, started, covered }) => (
          <li key={theme.id} className={'panel' + (covered ? ' covered' : '')}>
            <h2>
              {covered && <Check size={18} strokeWidth={3} aria-label="Covered" />}
              {theme.name}
            </h2>
            <p>{theme.tests}</p>
            {ready.map((s) => (
              <a key={s.id} className="storiesUse" href={'#stories/story/' + s.id}>
                {nameOf(s)}
              </a>
            ))}
            {started.map((s) => (
              <a
                key={s.id}
                className="storiesUse open"
                href={'#stories/write/' + s.id + '/' + nextField(s)}
              >
                {nameOf(s)} <small>unfinished</small>
              </a>
            ))}
            <div className="row wrapButtons">
              {!covered && !started.length && (
                <a
                  className="btn small"
                  href={'#stories/find/' + theme.id}
                  aria-label={'Find a moment: ' + theme.name}
                >
                  <Plus />
                  Find a moment
                </a>
              )}
              <a className="subtle row" href={href(lessonById[theme.lesson])}>
                Lesson: {lessonById[theme.lesson].title}
              </a>
            </div>
          </li>
        ))}
      </ul>
      {covered > 0 && (
        <section>
          <h2 className="groupTitle">Which story for which question</h2>
          <div className="panel storiesPairs">
            {list
              .filter((c) => c.covered)
              .map(({ theme: t }) => {
                const q = questions.find((x) => !x.roles.length && x.themes[0] === t.id)
                const [best, second] = matches({ themes: [t.id] }, own).filter(isReady)
                return (
                  <div key={t.id}>
                    <span>{q.ask}</span>
                    <strong>
                      {nameOf(best)}
                      {second && <small>or {nameOf(second)}</small>}
                    </strong>
                  </div>
                )
              })}
          </div>
        </section>
      )}
      <section>
        <h2 className="groupTitle">What companies look for</h2>
        <div className="panel storiesPairs">
          {cultures.map(([name, text]) => (
            <div key={name}>
              <span>
                <strong>{name}</strong>
                <br />
                {text}
              </span>
              <span>
                <small>Stories that fit</small>
                {companyThemes[name].map((t) => themeById[t].name).join(', ')}
              </span>
            </div>
          ))}
        </div>
        <p className="muted storiesLearn">
          The matching themes are a suggestion from this app.{' '}
          <a className="accent" href="#careers">
            See roles, rounds and sources
          </a>
        </p>
      </section>
    </main>
  )
}

function Practice() {
  const own = allStories()
  const { runs } = extras.stories
  filter.family ??= familyOfRole[extras.plan.role] || ''
  const [, redraw] = useState(0)
  const set = (patch) => {
    Object.assign(filter, patch)
    redraw((n) => n + 1)
  }
  const list = pool(filter)
  const done = results(runs)
  const tip = suggestion(own, runs)
  const go = () => {
    location.hash = '#stories/practice/' + draw(filter, runs, runs.at(-1)?.question).id
  }
  return (
    <main className="wrap page storiesPage">
      <h1 tabIndex={-1}>Practice out loud</h1>
      <p className="lead">
        One question. Think for 30 seconds, answer in about two minutes. Recording your voice is optional.
      </p>
      <Tabs here="practice" />
      <section className="panel padded flow">
        <div className="storiesPick">
          <label>
            Role
            <select value={filter.family} onChange={(e) => set({ family: e.target.value })}>
              <option value="">Any role</option>
              {families.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Theme
            <select value={filter.theme} onChange={(e) => set({ theme: e.target.value })}>
              <option value="">Any theme</option>
              {themes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn primary" onClick={go}>
            <Dices />
            Draw a question
          </button>
        </div>
        <small role="status">
          {list.length} questions fit.{' '}
          {own.length ? '' : 'You can practice before you’ve written a story, too.'}
        </small>
      </section>
      {tip && (
        <section className="panel padded storiesNext">
          <div className="grow">
            <h2>What’s next</h2>
            <p>{tip.text}</p>
          </div>
          {tip.id && (
            <a className="btn" href={'#stories/practice/' + tip.id}>
              Try it <ArrowRight />
            </a>
          )}
        </section>
      )}
      {done.length > 0 && (
        <section>
          <h2 className="groupTitle">
            Practiced: {done.length} of {questions.length}
          </h2>
          <ul className="panel storiesResults">
            {done.map(({ q, run, times }) => {
              const used = own.find((s) => s.id === run.story)
              return (
                <li key={q.id}>
                  <a href={'#stories/practice/' + q.id}>
                    <span className="grow">
                      {q.ask}
                      <small>
                        {clock(run.seconds)} · {run.marks.length} of {marks.length} checks
                        {times > 1 && ' · ' + times + ' times'}
                        {used && ' · ' + nameOf(used)}
                      </small>
                    </span>
                    <RotateCcw size={17} aria-hidden="true" />
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <details className="storiesAll">
        <summary>Choose from the list instead</summary>
        <ul className="panel storiesResults">
          {list.map((q) => (
            <li key={q.id}>
              <a href={'#stories/practice/' + q.id}>
                <span className="grow">
                  {q.ask}
                  <small>{q.themes.map((t) => themeById[t].name).join(', ')}</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </details>
      <p className="muted storiesLearn">
        For a full set with sample answers, take the{' '}
        <a className="accent" href={href(lessonById['story-round'])}>
          mock round
        </a>
        . Managers can add{' '}
        <a className="accent" href={href(lessonById['people-round'])}>
          managing people
        </a>
        .
      </p>
    </main>
  )
}

// The recording exists only in this component. Leaving the question stops the microphone and
// throws the sound away. Nothing here writes to storage or talks to a server.
const micErrors = {
  NotAllowedError:
    'The microphone is blocked, and that’s fine. The timer works without it. To record later, allow the microphone in your browser’s site settings.',
  NotFoundError: 'No microphone was found. The timer works without one.',
  NotReadableError: 'Another app may be using the microphone. The timer works without it.',
}
const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder === 'function'
const micError = (e) =>
  micErrors[e?.name === 'SecurityError' ? 'NotAllowedError' : e?.name] ||
  'The microphone didn’t start. The timer works without it.'
async function readPauses(blob) {
  try {
    const context = new OfflineAudioContext(1, 1, 16000)
    const sound = await context.decodeAudioData(await blob.arrayBuffer())
    return findPauses(sound.getChannelData(0), sound.sampleRate)
  } catch {
    return { failed: true }
  }
}
function useRecorder() {
  const now = useRef({ alive: true }).current
  const [state, set] = useState('idle') // idle, asking, on
  const [error, setError] = useState('')
  const [clip, setClip] = useState(null)
  const [stream, setStream] = useState(null)
  const free = () => {
    for (const track of now.stream?.getTracks() || []) track.stop()
    now.stream = null
  }
  const discard = () => {
    if (now.url) URL.revokeObjectURL(now.url)
    now.url = null
    if (now.alive) setClip(null)
  }
  const cancel = () => {
    now.ask = null
    setError('')
    if (now.recorder?.state === 'recording') {
      now.recorder.onstop = null
      now.recorder.ondataavailable = null
      now.recorder.stop()
    }
    now.recorder = null
    free()
    discard()
    if (now.alive) {
      set('idle')
      setStream(null)
    }
  }
  useEffect(() => {
    now.alive = true
    const leave = () => cancel()
    addEventListener('pagehide', leave)
    return () => {
      removeEventListener('pagehide', leave)
      now.alive = false
      cancel()
    }
  }, [])
  const start = async () => {
    setError('')
    discard()
    if (!canRecord()) {
      setError('This browser can’t record here. The timer works without it.')
      return false
    }
    set('asking')
    const ask = (now.ask = {})
    try {
      const sound = await navigator.mediaDevices.getUserMedia({ audio: true })
      // The permission question can take a while. The page may be gone by then, or they started without it.
      if (!now.alive || now.ask !== ask) {
        for (const track of sound.getTracks()) track.stop()
        return false
      }
      now.stream = sound
      now.stopping = false
      const type = ['audio/webm;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
      const parts = []
      const recorder = new MediaRecorder(sound, type ? { mimeType: type } : undefined)
      now.recorder = recorder
      recorder.ondataavailable = (e) => e.data.size && parts.push(e.data)
      recorder.onstop = async () => {
        free()
        if (!now.alive || now.recorder !== recorder) return
        now.recorder = null
        set('idle')
        setStream(null)
        if (!parts.length) return setError('Nothing was recorded. Check your microphone and try again.')
        const blob = new Blob(parts, { type: recorder.mimeType || type || '' })
        const url = (now.url = URL.createObjectURL(blob))
        setClip({ url, pauses: undefined })
        if (!now.stopping)
          setError('The microphone was cut off, so the recording ends early. Your time still counts.')
        const pauses = await readPauses(blob)
        if (now.alive && now.url === url) setClip({ url, pauses })
      }
      recorder.start(1000)
      setStream(sound)
      set('on')
      return true
    } catch (e) {
      if (!now.alive || now.ask !== ask) return false
      free()
      now.recorder = null
      set('idle')
      setError(micError(e))
      return false
    }
  }
  const stop = () => {
    now.stopping = true
    if (now.recorder?.state === 'recording') now.recorder.stop()
  }
  return { state, error, clip, stream, start, stop, cancel, discard }
}
// Shows that the microphone hears something, before two minutes are lost to a muted one.
function Level({ stream }) {
  const bar = useRef()
  useEffect(() => {
    let context, id
    try {
      context = new AudioContext()
      const meter = context.createAnalyser()
      meter.fftSize = 1024
      context.createMediaStreamSource(stream).connect(meter)
      const data = new Float32Array(meter.fftSize)
      id = setInterval(() => {
        meter.getFloatTimeDomainData(data)
        const loud = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length)
        if (bar.current) bar.current.style.transform = 'scaleX(' + Math.min(1, loud * 6).toFixed(2) + ')'
      }, 100)
    } catch {}
    return () => {
      clearInterval(id)
      context?.close().catch(() => {})
    }
  }, [stream])
  return (
    <p className="row storiesMic">
      <i aria-hidden="true" />
      Recording
      <span className="storiesLevel" aria-hidden="true">
        <span ref={bar} />
      </span>
    </p>
  )
}
function Player({ url }) {
  const el = useRef()
  // Chrome doesn't write a length into its recordings. Jumping to the end makes it find one.
  const measure = () => {
    const a = el.current
    if (a.duration !== Infinity) return
    a.ondurationchange = () => {
      if (a.duration === Infinity) return
      a.ondurationchange = null
      a.currentTime = 0
    }
    a.currentTime = 1e7
  }
  // eslint-disable-next-line jsx-a11y/media-has-caption -- the learner’s own voice, recorded a moment ago
  return <audio ref={el} controls src={url} onLoadedMetadata={measure} aria-label="Your recording" />
}
function useSeconds(start) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!start) return
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [start])
  return start ? Math.max(0, (Date.now() - start) / 1000) : 0
}
const thinkFor = 30
const answerFor = 120
const longest = 300
const shortest = 5
function Ask({ q, preset }) {
  const own = allStories()
  const { runs } = extras.stories
  const fits = matches(q, own, runs)
  const [stage, setStage] = useState('think')
  const [start, setStart] = useState(() => Date.now())
  const [story, setStory] = useState(() =>
    own.some((s) => s.id === preset) ? preset : fits.find(isReady)?.id || '',
  )
  const [run, setRun] = useState(null)
  const [hint, setHint] = useState('')
  const mic = useRecorder()
  const stopButton = useRef()
  const result = useRef()
  const seconds = useSeconds(stage === 'done' ? 0 : start)
  const chosen = own.find((s) => s.id === story)
  const options = [...new Set([own.find((s) => s.id === preset), ...fits, ...own].filter(Boolean))]
  const begin = () => {
    setHint('')
    setStage('answer')
    setStart(Date.now())
  }
  const record = async () => {
    if (await mic.start()) begin()
  }
  const finish = () => {
    const length = Math.min(longest, Math.round((Date.now() - start) / 1000))
    if (length < shortest) {
      mic.cancel()
      setStage('think')
      setStart(Date.now())
      setHint('That was under five seconds, so it wasn’t counted. Start again when you’re ready.')
      return
    }
    mic.stop()
    const next = { at: Date.now(), question: q.id, story, seconds: length, marks: [] }
    keep('stories', { runs: [...extras.stories.runs, next] })
    markDay()
    tone('good')
    setRun(next)
    setStage('done')
  }
  useEffect(() => {
    if (stage === 'answer') stopButton.current?.focus({ preventScroll: true })
    if (stage === 'done') result.current?.focus({ preventScroll: true })
  }, [stage])
  useEffect(() => {
    if (stage === 'answer' && seconds >= longest) finish()
  })
  // Nobody touches the screen while they talk, and a phone that falls asleep cuts off the microphone.
  useEffect(() => {
    if (stage !== 'answer') return
    const lock = navigator.wakeLock?.request('screen').catch(() => null)
    return () => lock?.then((l) => l?.release())
  }, [stage])
  const check = (id, on) => {
    const next = { ...run, marks: on ? [...run.marks, id] : run.marks.filter((m) => m !== id) }
    setRun(next)
    keep('stories', { runs: extras.stories.runs.map((r) => (r.at === next.at ? next : r)) })
  }
  const again = () => {
    mic.cancel()
    setRun(null)
    setStage('think')
    setStart(Date.now())
  }
  const another = () => {
    filter.family ??= familyOfRole[extras.plan.role] || ''
    location.hash = '#stories/practice/' + draw(filter, extras.stories.runs, q.id).id
  }
  const left = Math.max(0, Math.ceil(thinkFor - seconds))
  return (
    <main className="wrap page slim storiesPage storiesAsk">
      <Back to="#stories/practice">Practice</Back>
      <h1 tabIndex={-1}>{q.ask}</h1>
      <p className="srOnly" role="status">
        {stage === 'think' && !left
          ? 'Thirty seconds are over. Start when you’re ready.'
          : stage === 'answer' && seconds >= answerFor
            ? 'Two minutes. Bring it to an end.'
            : stage === 'answer'
              ? 'Your time is running.'
              : ''}
      </p>
      {stage === 'think' && (
        <section className="panel padded flow">
          <div className="storiesClock">
            <b role="timer">{clock(left)}</b>
            <span>{left ? 'Think. Pick one story.' : 'Ready when you are. Nothing starts by itself.'}</span>
          </div>
          <Track value={Math.min(1, seconds / thinkFor)} />
          {options.length > 0 ? (
            <div className="storiesChips" role="group" aria-label="Story you’ll tell">
              {options.slice(0, 5).map((s) => (
                <button
                  key={s.id}
                  aria-pressed={story === s.id}
                  onClick={() => setStory(story === s.id ? '' : s.id)}
                >
                  {nameOf(s)}
                  {fits.includes(s) && <small> fits</small>}
                </button>
              ))}
            </div>
          ) : (
            <p>No stories written yet? Tell the first real moment that comes to mind.</p>
          )}
          <div className="row wrapButtons">
            <button
              className="btn primary"
              onClick={() => {
                mic.cancel()
                begin()
              }}
            >
              <Clock3 />
              Start answering
            </button>
            <button className="btn" onClick={record} disabled={mic.state === 'asking'}>
              <Mic />
              {mic.state === 'asking' ? 'Waiting for permission…' : 'Record my answer'}
            </button>
          </div>
          <div role="alert">
            {(mic.error || hint) && <p className="storiesAlert">{mic.error || hint}</p>}
          </div>
          <small>
            Your recording stays in this tab. It’s never saved, sent or put in a backup, and it’s gone when
            you leave or start again.
          </small>
        </section>
      )}
      {stage === 'answer' && (
        <section className="panel padded flow">
          <div className="storiesClock">
            <b role="timer">{clock(seconds)}</b>
            <span>{cue(seconds)}</span>
          </div>
          <Track value={Math.min(1, seconds / answerFor)} over={seconds >= answerFor} />
          {mic.stream && <Level stream={mic.stream} />}
          <div role="alert">{mic.error && <p className="storiesAlert">{mic.error}</p>}</div>
          <button className="btn primary storiesStop" ref={stopButton} onClick={finish}>
            <Square fill="currentColor" />
            I’m done
          </button>
          {chosen && (
            <details>
              <summary>Peek at your story</summary>
              {fields.map(
                (f) =>
                  filled(chosen, f.id) && (
                    <p key={f.id}>
                      <strong>{f.name}:</strong> {firstSentence(chosen[f.id])}
                    </p>
                  ),
              )}
            </details>
          )}
        </section>
      )}
      {stage === 'done' && run && (
        <>
          <section className="panel padded flow" ref={result} tabIndex={-1} aria-label="Your answer">
            <div className="storiesClock">
              <b>{clock(run.seconds)}</b>
              <span>{lengthNote(run.seconds)}</span>
            </div>
            {mic.clip && (
              <>
                <Player url={mic.clip.url} />
                <p role="status">
                  {mic.clip.pauses === undefined ? 'Looking for long pauses…' : pauseNote(mic.clip.pauses)}
                </p>
                <small>Measured by loudness only. The app doesn’t know what you said.</small>
                <button className="btn small" onClick={mic.discard}>
                  <Trash2 />
                  Delete the recording
                </button>
              </>
            )}
            {mic.error && <p className="storiesAlert">{mic.error}</p>}
          </section>
          <section className="panel padded">
            <fieldset className="storiesChecks">
              <legend>Check yourself</legend>
              {marks.map(([id, label]) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={run.marks.includes(id)}
                    onChange={(e) => check(id, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <p>
              <strong>A strong answer:</strong> {q.shows}
            </p>
          </section>
          <Follow q={q} />
          <div className="row wrapButtons storiesActions">
            <button className="btn primary" onClick={another}>
              Next question <ArrowRight />
            </button>
            <button className="btn" onClick={again}>
              <RotateCcw />
              Same one again
            </button>
            <a className="btn" href="#stories/practice">
              Stop here
            </a>
          </div>
        </>
      )}
    </main>
  )
}
const Track = ({ value, over }) => (
  <span className={'storiesTrack' + (over ? ' over' : '')} aria-hidden="true">
    <span style={{ transform: 'scaleX(' + value.toFixed(3) + ')' }} />
  </span>
)
function Follow({ q }) {
  const [f, set] = useState(() => followUp(q))
  const [start, setStart] = useState(0)
  const seconds = useSeconds(start)
  return (
    <section className="panel padded flow">
      <h2>They follow up</h2>
      <p className="ask" role="status">
        {f.ask}
      </p>
      <div className="row wrapButtons">
        <button className="btn" onClick={() => setStart(start ? 0 : Date.now())}>
          <Clock3 />
          {start ? clock(seconds) + ' · Stop' : 'Answer in 45 seconds'}
        </button>
        <button
          className="btn"
          onClick={() => {
            setStart(0)
            set(followUp(q, f.id))
          }}
        >
          Another one
        </button>
      </div>
      {seconds >= 45 && <p role="status">That’s 45 seconds. Finish your sentence.</p>}
    </section>
  )
}

function Evening() {
  const own = allStories()
  const ready = own.filter(isReady)
  const list = useMemo(() => coverage(own), [extras.stories])
  const save = () => {
    flush()
    download('stories-' + day(0) + '.txt', exportText(own), 'text/plain;charset=utf-8')
  }
  return (
    <main className="wrap page storiesPage storiesEvening">
      <h1 tabIndex={-1}>The evening before</h1>
      <p className="lead">One page. Read each name, say the first sentence out loud, and leave it there.</p>
      <Tabs here="evening" />
      {!ready.length ? (
        <section className="panel empty">
          <h2>Nothing to show yet</h2>
          <p>Stories appear here once they have a situation, an action and a result.</p>
          <a className="btn primary" href={nextStep(own, []).href}>
            {own.length ? 'Continue your story' : 'Find your first story'} <ArrowRight />
          </a>
        </section>
      ) : (
        <>
          <ol className="panel storiesSheet">
            {ready.map((s) => (
              <li key={s.id}>
                <h2>{nameOf(s)}</h2>
                <Tags story={s} />
                <p>
                  <strong>Start:</strong> {firstSentence(s.situation)}
                </p>
                <p>
                  <strong>End:</strong> {firstSentence(s.result)}
                </p>
                {filled(s, 'lesson') && (
                  <p>
                    <strong>Learned:</strong> {firstSentence(s.lesson)}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <section className="panel padded">
            <h2>If they ask about…</h2>
            <dl className="storiesIndex">
              {list
                .filter((c) => c.covered)
                .map((c) => (
                  <div key={c.theme.id}>
                    <dt>{c.theme.name}</dt>
                    <dd>{nameOf(matches({ themes: [c.theme.id] }, ready)[0])}</dd>
                  </div>
                ))}
            </dl>
            <p>For anything else: “I haven’t had exactly that, but something similar happened when…”</p>
          </section>
          <section className="panel padded">
            <h2>Then you’re done for today</h2>
            <ul className="plain">
              <li>Check the time, the time zone and the link or address.</li>
              <li>Write down two questions that you want to ask them.</li>
              <li>Put water, paper and a pen where you’ll sit.</li>
              <li>Stop here. Rest helps more than another round.</li>
            </ul>
          </section>
        </>
      )}
      {own.length > 0 && (
        <div className="row wrapButtons storiesActions">
          {ready.length > 0 && (
            <button className="btn" onClick={() => print()}>
              <Printer />
              Print this page
            </button>
          )}
          <button className="btn" onClick={save}>
            <Download />
            Download all stories as text
          </button>
        </div>
      )}
    </main>
  )
}
