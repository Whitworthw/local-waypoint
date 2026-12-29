import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cog,
  Lock,
  Pause,
  Play,
  ScanSearch,
  Shield,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { extras, keep, lessonById, markDay, put } from './progress'
import { Text, href } from './shared'
import { Code } from './editor'
import { calm, celebrate, tone } from './flair'
import { levelById, levels, sectors } from './arcade-levels.js'
import * as rules from './arcade-engine.js'
import * as field from './arcade-field.js'

export function Arcade({ level: id }) {
  const level = levelById[id]
  return level ? <Game key={id} level={level} /> : <Chart />
}
const Stars = ({ n }) => (
  <span className="stars" role="img" aria-label={n + ' of 3 stars'}>
    {[1, 2, 3].map((i) => (
      <Star key={i} size={14} fill={i <= n ? 'currentColor' : 'none'} />
    ))}
  </span>
)
function SoundButton() {
  const on = extras.comfort.sound
  return (
    <button
      className="icon"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? 'Sound is on' : 'Sound is off'}
      onClick={() => {
        keep('comfort', { sound: !on })
        tone('good')
      }}
    >
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  )
}
function Chart() {
  const { levels: cleared, parts, upgrades } = extras.arcade
  const next = levels.find((l) => !cleared[l.id]) || levels[0]
  const relaxed = extras.arcade.relaxed ?? calm()
  const total = Object.values(cleared).reduce((a, b) => a + b, 0)
  return (
    <main className="wrap page">
      <a className="row subtle backLink" href="#play">
        <ArrowLeft size={16} /> Play
      </a>
      <div className="row between pageTitle">
        <h1 tabIndex={-1}>Comet Coder</h1>
        <span className="row">
          <span className="pill row">
            <Star size={15} fill="currentColor" /> {total} / {levels.length * 3}
          </span>
          <SoundButton />
        </span>
      </div>
      <p className="lead">
        Learn one idea, blast the right answers, build a line of code, then fix the boss’s bug.
      </p>
      <a className="btn primary big" href={'#arcade/' + next.id}>
        {total ? 'Continue' : 'Start'}: {next.title}
        <ArrowRight />
      </a>
      <div className="sectors">
        {sectors.map((s, n) => (
          <section key={s.id} className="panel sector" style={{ '--c': s.color }}>
            <div className="planet" aria-hidden="true">
              {n + 1}
            </div>
            <h2>
              {s.topic}
              <small>{s.name}</small>
            </h2>
            <div className="sectorLevels">
              {levels
                .filter((l) => l.sector === s.id)
                .map((l) => {
                  const open = rules.isOpen(l, cleared, levels)
                  return open ? (
                    <a
                      key={l.id}
                      href={'#arcade/' + l.id}
                      className={'row between' + (l === next ? ' next' : '')}
                    >
                      <span>{l.title}</span>
                      <Stars n={cleared[l.id] || 0} />
                    </a>
                  ) : (
                    <span key={l.id} className="row between locked">
                      <span>{l.title}</span>
                      <Lock size={14} aria-label="Clear the level before it first" />
                    </span>
                  )
                })}
            </div>
          </section>
        ))}
      </div>
      <div className="duo hangar">
        <section className="panel padded">
          <div className="row between">
            <h2>Hangar</h2>
            <span className="pill row">
              <Cog size={15} /> {parts} parts
            </span>
          </div>
          {rules.shop.map((u) => {
            const have = upgrades[u.id] || 0,
              cost = u.costs[have]
            return (
              <div className="row between shopRow" key={u.id}>
                <span>
                  <strong>
                    {u.name} {have > 0 && <span className="mint">{have}/2</span>}
                  </strong>
                  <small>{u.text}</small>
                </span>
                {cost ? (
                  <button
                    className="btn small"
                    disabled={parts < cost}
                    aria-label={`Buy ${u.name} for ${cost} parts`}
                    onClick={(e) => {
                      put('arcade', {
                        ...extras.arcade,
                        parts: extras.arcade.parts - cost,
                        upgrades: { ...upgrades, [u.id]: have + 1 },
                      })
                      tone('good')
                      celebrate(e.currentTarget, 10)
                    }}
                  >
                    {cost} parts
                  </button>
                ) : (
                  <span className="tag mint">Full</span>
                )}
              </div>
            )
          })}
        </section>
        <section className="panel padded">
          <h2>How you play</h2>
          <label className="row between switchRow">
            <span>
              Relaxed mode
              <small>No timer and no moving targets. Pick answers from a list.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={relaxed}
              onChange={(e) => keep('arcade', { relaxed: e.target.checked })}
            />
          </label>
          <p className="muted controls">
            <b>Phone:</b> tap a comet, or drag to fly and tap to shoot.
            <br />
            <b>Keyboard:</b> <kbd>1</kbd>–<kbd>4</kbd> to target, or <kbd>←</kbd> <kbd>→</kbd> and{' '}
            <kbd>Space</kbd>. <kbd>P</kbd> pauses.
          </p>
        </section>
      </div>
    </main>
  )
}
function Game({ level }) {
  const [run, set] = useState(() => rules.start(level, { upgrades: extras.arcade.upgrades }))
  const [paused, pause] = useState(false)
  const [prize, setPrize] = useState(null)
  const [relaxed, setRelaxed] = useState(() => extras.arcade.relaxed ?? calm())
  const box = useRef()
  const live = useRef()
  live.current = { run, paused }
  useEffect(() => {
    document.documentElement.toggleAttribute('data-playing', !prize)
    return () => document.documentElement.removeAttribute('data-playing')
  }, [prize])
  useEffect(() => {
    const hide = () => document.hidden && live.current.run.phase !== 'teach' && pause(true)
    const key = (e) => {
      if (e.key.toLowerCase() === 'p' && !e.metaKey && !e.ctrlKey && !e.target.matches('input'))
        pause((p) => !p)
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('keydown', key)
    }
  }, [])
  // Build finished: let the last hit land, then meet the boss.
  useEffect(() => {
    if (!run.built || run.phase !== 'build') return
    tone('good')
    const timer = setTimeout(() => set(rules.toBoss), 1100)
    return () => clearTimeout(timer)
  }, [run.built])
  useEffect(() => {
    if (run.phase !== 'won' || prize) return
    const before = extras.arcade.levels[level.id] || 0
    const r = rules.result(run, before)
    keep('arcade', {
      levels: { ...extras.arcade.levels, [level.id]: Math.max(before, r.stars) },
      parts: extras.arcade.parts + r.parts,
      best: Math.max(extras.arcade.best, r.points),
      at: Date.now(),
    })
    markDay()
    setPrize({ ...r, before })
    tone('win')
  }, [run.phase])
  useEffect(() => {
    if (prize) {
      celebrate(box.current?.querySelector('.stars'), 34)
      box.current?.querySelector('.btn.primary')?.focus()
    }
  }, [prize])

  const act = (fn) => {
    const next = fn(live.current.run)
    if (next === live.current.run) return next
    live.current = { ...live.current, run: next }
    set(next)
    return next
  }
  const answer = (choice) => {
    const next = act((r) => rules.shoot(r, choice))
    if (next.feedback) tone(next.feedback.ok ? 'hit' : 'bad')
    return next
  }
  const q = run.phase === 'blast' ? rules.question(run) : null
  const done = run.phase === 'won'
  if (prize)
    return (
      <main className="wrap page arcadeEnd" ref={box} style={{ '--c': level.color }}>
        <section className="panel padded">
          <h1 tabIndex={-1}>{level.title}: cleared!</h1>
          <Stars n={prize.stars} />
          <div className="row prize">
            <span>
              <b>{prize.points}</b> points
            </span>
            <span>
              <b>{prize.topCombo}</b> in a row
            </span>
            <span>
              <b>+{prize.parts}</b> parts
            </span>
          </div>
          {prize.stars < 3 && (
            <p className="muted">
              {prize.stars === 2
                ? 'Clear it without a miss for three stars.'
                : 'Fewer misses earn more stars.'}
            </p>
          )}
          {run.missed.length > 0 && (
            <div className="sheet">
              <h2>Worth another look</h2>
              <ul>
                {level.blast
                  .filter((b) => run.missed.includes(b.ask + (b.code || '')))
                  .map((b, i) => (
                    <li key={i}>
                      <b>{b.ask}</b> {b.code && <code translate="no">{b.code}</code>} {b.code && '→ '}
                      <code translate="no">{b.options[0]}</code>
                      <br />
                      <span>{b.why}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
          <div className="row wrapButtons">
            {levels[level.index + 1] && (
              <a className="btn primary" href={'#arcade/' + levels[level.index + 1].id}>
                Next level <ArrowRight />
              </a>
            )}
            <a className="btn" href={href(lessonById[level.lesson])}>
              <BookOpen /> Lesson: {lessonById[level.lesson].title}
            </a>
            <a className="btn" href="#arcade">
              Star map
            </a>
          </div>
        </section>
      </main>
    )
  return (
    <main className="arcade" ref={box} style={{ '--c': level.color }}>
      <h1 className="srOnly" tabIndex={-1}>
        {level.title}
      </h1>
      <div className="hud row">
        <a className="icon" href="#arcade" aria-label="Leave the level">
          <ArrowLeft size={19} />
        </a>
        <span className="shields" role="img" aria-label={run.shields + ' shields'}>
          {Array.from({ length: run.full }, (_, i) => (
            <Shield
              key={i}
              size={18}
              fill={i < run.shields ? 'currentColor' : 'none'}
              className={i < run.shields ? '' : 'lost'}
            />
          ))}
        </span>
        <Steps run={run} />
        <span className="points">{run.points}</span>
        {run.scans > 0 && run.phase === 'blast' && (
          <button
            className="icon"
            aria-label={'Scanner, ' + run.scans + ' left'}
            title="Remove a wrong comet"
            onClick={() => act(rules.scan)}
          >
            <ScanSearch size={18} />
          </button>
        )}
        <button className="icon" aria-label={paused ? 'Resume' : 'Pause'} onClick={() => pause(!paused)}>
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
      </div>
      {run.phase === 'teach' ? (
        <div className="overlay">
          <section className="card1 arrive">
            <small>
              Sector {sectors.findIndex((s) => s.id === level.sector) + 1} · Level {level.id.slice(-1)}
            </small>
            <h2>{level.title}</h2>
            <p>
              <Text>{level.teach}</Text>
            </p>
            <Code content={level.code} mode={level.sector === 'react' ? 'react' : 'js'} />
            <button
              className="btn primary big"
              autoFocus
              onClick={() => {
                tone('tick')
                act(rules.begin)
              }}
            >
              Launch <ArrowRight />
            </button>
          </section>
        </div>
      ) : (
        <>
          <div
            className="mission"
            aria-live="polite"
            key={run.phase + run.boss.step + (q ? run.solved + '-' + run.misses : '')}
          >
            {q && (
              <>
                <p>{q.ask}</p>
                {q.code && <Code content={q.code} mode="react" />}
              </>
            )}
            {run.phase === 'build' && (
              <>
                <p>{level.build.ask}</p>
                <pre className="snippet built" translate="no">
                  {run.placed.map((id) => run.tokens.find((t) => t.id === id).text).join(' ')}
                  {!run.built && <i className="caret" />}
                </pre>
              </>
            )}
            {(run.phase === 'boss' || done) && <p>{level.boss.story}</p>}
          </div>
          {run.phase === 'boss' ? (
            <Boss run={run} act={act} />
          ) : relaxed ? (
            <Calm run={run} answer={answer} act={act} />
          ) : (
            <Sky {...{ run, answer, act, paused }} color={level.color} />
          )}
        </>
      )}
      {run.feedback && !run.down && <Feedback run={run} go={() => act(rules.onward)} />}
      {run.down && (
        <div className="overlay">
          <section className="card1 arrive" role="alertdialog" aria-label="Shields are down">
            <h2>Shields are down</h2>
            {run.feedback && (
              <p>
                <Text>{run.feedback.why}</Text>
              </p>
            )}
            <p className="muted">Repair and go on from right here. You keep everything you solved.</p>
            <button className="btn primary big" autoFocus onClick={() => act(rules.repair)}>
              Repair and go on
            </button>
            <a className="btn" href={href(lessonById[level.lesson])}>
              <BookOpen /> Read the lesson
            </a>
          </section>
        </div>
      )}
      {paused && !run.down && run.phase !== 'teach' && (
        <div className="overlay">
          <section className="card1 arrive" role="dialog" aria-label="Paused">
            <h2>Paused</h2>
            <button className="btn primary big" autoFocus onClick={() => pause(false)}>
              <Play fill="currentColor" /> Resume
            </button>
            <button
              className="btn"
              onClick={() => {
                keep('arcade', { relaxed: !relaxed })
                setRelaxed(!relaxed)
                pause(false)
              }}
            >
              {relaxed ? 'Switch to flying' : 'Switch to relaxed mode'}
            </button>
            <SoundButton />
          </section>
        </div>
      )}
    </main>
  )
}
function Steps({ run }) {
  const at = { blast: run.solved, build: 6, boss: 7, won: 8 }[run.phase] ?? 0
  return (
    <span className="legs grow" role="img" aria-label={`Step ${Math.min(8, at + 1)} of 8`}>
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} className={i < at ? 'on' : i === at ? 'now' : ''} />
      ))}
    </span>
  )
}
function Feedback({ run, go }) {
  const { ok, why, away, right } = run.feedback
  const q = rules.question(run)
  const button = useRef()
  useEffect(() => {
    if (!ok) return button.current?.focus()
    const timer = setTimeout(go, 1150)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className={'verdict ' + (ok ? 'yes' : 'no')} role="status">
      <div className="grow">
        <strong>
          {ok ? (run.combo > 2 ? run.combo + ' in a row!' : 'Hit!') : away ? 'It got away' : 'Not that one'}
        </strong>
        {!ok && <code translate="no">{q.options[q.order[right]]}</code>}
        <p>
          <Text>{why}</Text>
        </p>
      </div>
      {!ok && (
        <button ref={button} className="btn primary" onClick={go}>
          Got it
        </button>
      )}
    </div>
  )
}
function Calm({ run, answer, act }) {
  const q = rules.question(run)
  if (run.phase === 'build') {
    const mark = rules.hinted(run)
    return (
      <div className="calmField">
        {run.tokens.map((t) => (
          <button
            key={t.id}
            className={'comet' + (mark === t.id ? ' mark' : '')}
            disabled={run.placed.includes(t.id) || run.built}
            onClick={() => tone(act((r) => rules.place(r, t.id)).slips > run.slips ? 'bad' : 'hit')}
          >
            {t.text}
          </button>
        ))}
      </div>
    )
  }
  if (!q) return <div className="calmField" />
  return (
    <div className="calmField">
      {q.order.map((n, i) => (
        <button
          key={n}
          className={
            'comet' + (run.feedback && n === 0 ? ' right' : run.feedback?.choice === i ? ' wrong' : '')
          }
          disabled={!!run.feedback}
          onClick={() => answer(i)}
        >
          {q.options[n]}
        </button>
      ))}
    </div>
  )
}
function Boss({ run, act }) {
  const { boss } = run.level
  const line = run.boss.step === 'line'
  const strike = (i) => {
    const before = run
    const next = act((r) => rules.strike(r, i))
    if (next !== before) tone(next.misses > before.misses ? 'bad' : 'hit')
  }
  return (
    <div className="boss">
      <div className="bossFace" aria-hidden="true">
        <svg viewBox="0 0 120 80" className={line ? '' : 'hurt'}>
          <path
            d="M20 50 Q10 20 36 22 Q60 -6 84 22 Q110 20 100 50 Q92 72 60 72 Q28 72 20 50Z"
            fill="var(--c)"
          />
          <circle cx="44" cy="42" r="9" fill="#14151f" />
          <circle cx="76" cy="42" r="9" fill="#14151f" />
          <circle cx="47" cy="39" r="3" fill="#fff" />
          <circle cx="79" cy="39" r="3" fill="#fff" />
          <path
            d="M46 60 L52 55 L58 60 L64 55 L70 60 L76 55"
            stroke="#14151f"
            strokeWidth="3.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M34 24 L22 6 M86 24 L98 6" stroke="var(--c)" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </div>
      <h2>{line ? 'Tap the line with the bug' : 'Choose the fix'}</h2>
      <div className="bossCode">
        {boss.code.map((text, i) => (
          <button
            key={i}
            disabled={!line || run.boss.tried.includes(i)}
            className={!line && i === boss.bug ? 'bad' : ''}
            onClick={() => strike(i)}
          >
            <span aria-hidden="true">{i + 1}</span>
            <code translate="no">{text}</code>
          </button>
        ))}
      </div>
      {!line && (
        <div className="fixes arrive">
          <p>
            <Text>{boss.why}</Text>
          </p>
          {run.boss.fixes.map((n, i) => (
            <button
              key={n}
              className="comet"
              disabled={run.boss.tried.includes(i)}
              onClick={() => strike(i)}
            >
              {boss.fixes[n].trim()}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
// The flying version. React sets it up, and one animation loop moves everything.
function Sky({ run, answer, act, paused, color }) {
  const canvas = useRef(),
    f = useRef(null),
    now = useRef()
  f.current ||= field.createField()
  now.current = { run, paused, answer, act, color }
  const measure = (text) => {
    const ctx = canvas.current.getContext('2d')
    ctx.font = font
    return ctx.measureText(text).width
  }
  const q = run.phase === 'blast' ? rules.question(run) : null
  useEffect(() => {
    const el = canvas.current,
      ctx = el.getContext('2d')
    let id,
      last = performance.now()
    const size = () => {
      const { width, height } = el.getBoundingClientRect()
      const dpr = Math.min(2, devicePixelRatio || 1)
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (width && height) field.resize(f.current, width, height)
    }
    size()
    const watch = new ResizeObserver(size)
    watch.observe(el)
    const css = getComputedStyle(document.documentElement)
    const c = (name) => css.getPropertyValue(name).trim()
    const theme = {
      text: c('--text'),
      panel: c('--panel'),
      star: c('--quiet'),
      good: c('--greenbg'),
      goodLine: c('--mint'),
      flame: '#ffb45c',
    }
    const frame = (t) => {
      id = requestAnimationFrame(frame)
      // A long gap, such as a hidden tab, must not make comets jump.
      const dt = Math.min(0.04, (t - last) / 1000)
      last = t
      const s = f.current,
        { run, paused, answer, act, color } = now.current
      if (!paused && !run.down)
        for (const e of field.step(s, dt)) {
          if (e.type === 'shot') tone('shot')
          if (e.type === 'escaped') answer(null)
          if (e.type === 'hit') {
            const comet = s.comets.find((v) => v.i === e.i)
            if (run.phase === 'blast') {
              const next = answer(e.i)
              if (next.feedback?.ok) {
                for (const v of s.comets) {
                  field.burst(s, v.x, v.y, v === comet ? '#70dcc1' : color, v === comet ? 26 : 8)
                  v.gone = true
                }
              } else comet.hit = 1
              s.shake = 1
              field.freeze(s)
            } else {
              const slips = run.slips
              const next = act((r) => rules.place(r, e.i))
              if (next.slips > slips) {
                comet.hit = 1
                tone('bad')
              } else {
                comet.gone = true
                field.burst(s, comet.x, comet.y, '#70dcc1', 18)
                tone('hit')
              }
            }
          }
        }
      const { feedback } = now.current.run
      field.draw(s, ctx, {
        color,
        theme,
        font,
        still: false,
        mark: rules.hinted(now.current.run),
        right: feedback && !feedback.ok ? feedback.right : undefined,
      })
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      watch.disconnect()
    }
  }, [])
  // A new question, or one that a scan made shorter.
  const key =
    q && !run.feedback ? run.solved + '-' + run.misses + '-' + q.order.length + '-' + run.rescued : null
  const shown = useRef('')
  useEffect(() => {
    if (!key || run.down) return
    const options = q.order.map((n) => q.options[n])
    const same = shown.current === q.ask + q.code
    const high = same ? Math.max(0, ...f.current.comets.map((c) => c.y)) : 0
    // The first comets give extra time to settle in.
    field.launch(f.current, options, run.fallTime * (run.solved === 0 ? 1.25 : 1), measure)
    if (same) for (const c of f.current.comets) c.y += Math.max(0, high - 60)
    shown.current = q.ask + q.code
  }, [key, run.down])
  useEffect(() => {
    if (run.feedback) shown.current = ''
  }, [run.feedback])
  useEffect(() => {
    if (run.phase === 'build') field.scatter(f.current, run.tokens, measure)
  }, [run.phase])
  useEffect(() => {
    const ids = () => f.current.comets.filter((c) => !c.gone).map((c) => c.i)
    const down = (e) => {
      const { run, paused } = now.current
      if (e.metaKey || e.ctrlKey || e.altKey || paused || run.feedback || run.down) return
      if (e.target.closest?.('button, a, input')) return
      const step = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }[e.key]
      if (step) {
        f.current.keys = step
        f.current.target = null
      } else if (e.key === ' ') {
        if (field.fire(f.current)) tone('shot')
      } else if (/^[1-9]$/.test(e.key) && ids()[e.key - 1] !== undefined)
        field.aimAt(f.current, ids()[e.key - 1])
      else return
      e.preventDefault()
    }
    const up = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) f.current.keys = 0
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
  const at = (e) => {
    const r = canvas.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const drag = useRef(null)
  return (
    <div className="sky">
      {/* A picture for screen readers. Keys, buttons and relaxed mode do the same as the pointer. */}
      <canvas
        ref={canvas}
        // eslint-disable-next-line jsx-a11y/no-interactive-element-to-noninteractive-role
        role="img"
        aria-label="Comets with answers. Press a number to target one, or switch to relaxed mode in the pause menu."
        onPointerDown={(e) => {
          if (paused || run.feedback || run.down) return
          const [x, y] = at(e)
          const c = field.cometAt(f.current, x, y)
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x, moved: false }
          if (c) field.aimAt(f.current, c.i)
          else field.steer(f.current, x)
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const [x] = at(e)
          if (Math.abs(x - drag.current.x) > 14) drag.current.moved = true
          if (drag.current.moved) field.steer(f.current, x)
        }}
        onPointerUp={() => {
          // A tap on open space flies there and shoots. A drag only flies.
          if (
            drag.current &&
            f.current.target === null &&
            !paused &&
            !run.feedback &&
            field.fire(f.current)
          )
            tone('shot')
          drag.current = null
        }}
        onPointerCancel={() => (drag.current = null)}
      />
    </div>
  )
}
const font = '600 15px Jet, ui-monospace, monospace'
