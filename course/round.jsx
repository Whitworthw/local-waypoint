import { useEffect, useState } from 'react'
import { Timer, Check } from 'lucide-react'
import { Text } from './shared'
import { readRound } from './workshop.js'

const clock = (s) => Math.floor(Math.abs(s) / 60) + ':' + String(Math.abs(s) % 60).padStart(2, '0')
function Clock({ minutes }) {
  const [end, setEnd] = useState(null)
  const [, tick] = useState(0)
  useEffect(() => {
    if (!end) return
    const timer = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [end])
  const left = end ? Math.round((end - Date.now()) / 1000) : minutes * 60
  return (
    <button
      type="button"
      className="row subtle"
      onClick={() => setEnd(end ? null : Date.now() + minutes * 60000)}
    >
      <Timer size={15} />
      {end ? (left < 0 ? 'Over by ' : '') + clock(left) + ' · Stop' : 'Start ' + minutes + '-minute timer'}
    </button>
  )
}

// A spoken round. The learner answers first, then marks what the answer covered.
export function MockRound({ lesson, round, update }) {
  const answers = readRound(lesson, round)
  const set = (i, patch) => update(answers.map((a, n) => (n === i ? { ...a, ...patch } : a)))
  return (
    <ol className="round">
      {lesson.prompts.map((p, i) => {
        const a = answers[i]
        return (
          <li key={p.ask}>
            <h3>
              <Text>{p.ask}</Text>
            </h3>
            <Clock minutes={p.minutes} />
            <textarea
              rows="3"
              aria-label={'Notes for question ' + (i + 1)}
              placeholder="Answer out loud. Jot down your main points."
              value={a.notes}
              onChange={(e) => set(i, { notes: e.target.value })}
            />
            {a.open ? (
              <fieldset>
                <legend>What did your answer cover?</legend>
                {p.points.map((point, n) => (
                  <label key={point}>
                    <input
                      type="checkbox"
                      checked={a.hits.includes(n)}
                      onChange={(e) =>
                        set(i, {
                          hits: e.target.checked ? [...a.hits, n].sort() : a.hits.filter((h) => h !== n),
                        })
                      }
                    />
                    <span>
                      <Text>{point}</Text>
                    </span>
                  </label>
                ))}
                <details>
                  <summary>Compare with a sample answer</summary>
                  <p>
                    <Text>{p.model}</Text>
                  </p>
                </details>
              </fieldset>
            ) : (
              <button type="button" className="btn small" onClick={() => set(i, { open: true })}>
                <Check />
                I’ve answered. Score it
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}
