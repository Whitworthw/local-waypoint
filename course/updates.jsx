import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, ExternalLink, X } from 'lucide-react'
import {
  backup,
  restore,
  problem,
  stats,
  updated,
  dismissUpdate,
  newer,
  savedCopy,
  putCopyBack,
  removeCopy,
} from './progress'
import { releases } from './releases.js'
import { Modal } from './shared'

const downloads = 'https://github.com/Whitworthw/local-waypoint/releases/latest'
const when = (at) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function Backup() {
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
      if (data?.format === 'vanilla-js-progress-v1')
        throw Error('This file holds practice lab work only. Load it from Practice report → Move progress.')
      if (
        !confirm(
          'Merge this backup? Passed lessons and attempts are kept. The most recent version of each lesson supplies its drafts, notes and bookmarks.',
        )
      )
        return
      const result = restore(data, () =>
        confirm(
          'This backup also has practice lab work: drills, mock interviews and cram sessions. Replace the practice work in this browser with it? Cancel keeps what you have here.',
        ),
      )
      set(
        problem ||
          [
            'Backup merged. Your progress is up to date.',
            result.practice === 'loaded' && 'Practice lab work was loaded too.',
            result.practice === 'kept' && 'Your practice lab work here was kept.',
            result.later &&
              'Work on ' +
                result.later +
                (result.later === 1 ? ' lesson' : ' lessons') +
                ' from a newer version is saved for when you update.',
          ]
            .filter(Boolean)
            .join(' '),
      )
    } catch (err) {
      set(err.message)
    }
  }
  return (
    <>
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
    </>
  )
}

// Shown once after an update, or whenever an older copy opens newer work.
export function UpdateNotice({ open }) {
  const [hidden, hide] = useState(false)
  const stamp = updated()
  if (hidden || (!stamp && !newer)) return null
  const { count, xp } = stats()
  return (
    <div className="wrap">
      <section className="panel notice row" aria-label="Update">
        <p className="grow">
          {stamp ? (
            <>
              <strong>Updated to v{APP_VERSION}.</strong> Your progress is here: {count}{' '}
              {count === 1 ? 'lesson' : 'lessons'} passed and {xp.toLocaleString()} XP.
            </>
          ) : (
            <>
              <strong>This copy is v{APP_VERSION}.</strong> Your progress was last saved by v{newer}. Open
              the newer copy to see every lesson.
            </>
          )}
        </p>
        <button className="btn small" onClick={() => open('updates')}>
          {stamp ? 'See what’s new' : 'About updates'}
        </button>
        <button
          className="icon"
          aria-label="Dismiss"
          onClick={() => {
            if (stamp) dismissUpdate()
            hide(true)
          }}
        >
          <X />
        </button>
      </section>
    </div>
  )
}

export function Updates({ close }) {
  const local = location.protocol === 'file:'
  const copy = savedCopy()
  const [note, set] = useState('')
  const [latest, ...earlier] = releases
  const restoreCopy = () => {
    if (
      !confirm(
        'Go back to the progress saved by v' +
          copy.version +
          '? This replaces everything you did after ' +
          new Date(copy.at).toLocaleString() +
          '. Save a backup first if you want to keep it.',
      )
    )
      return
    try {
      putCopyBack()
      location.reload()
    } catch (e) {
      set(e.message)
    }
  }
  return (
    <Modal title="Updates" close={close}>
      <div className="flow updates">
        <p className="version">
          {APP_NAME} · v{APP_VERSION}
        </p>
        {WEB_EDITION ? (
          <>
            <p>
              The website brings new versions by itself and asks before it switches. Your progress stays in
              this browser. Save a backup now and then, because clearing browser data removes it.
            </p>
            <Backup />
          </>
        ) : (
          <HowToUpdate local={local} />
        )}
        {copy && (
          <>
            <h3>Progress from before the update</h3>
            <p>
              Saved by v{copy.version} · copied {when(copy.at)}
            </p>
            <div className="row wrapButtons">
              <button className="btn" onClick={restoreCopy}>
                <RotateCcw />
                Restore this copy
              </button>
              <button
                className="btn"
                onClick={() => {
                  if (confirm('Delete this copy? Your current progress stays.')) removeCopy()
                }}
              >
                Delete copy
              </button>
            </div>
            <small role="status">{note}</small>
          </>
        )}
        {!copy && window.waypointUpdate?.stamp?.copied === false && (
          <p>
            Your progress was too large to copy during the last update. To go back to it, load the backup
            you saved before updating.
          </p>
        )}
        <h3>What’s new in v{latest.version}</h3>
        <ul>
          {latest.notes.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        {earlier.map((r) => (
          <details key={r.version}>
            <summary>v{r.version}</summary>
            <ul>
              {r.notes.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </Modal>
  )
}

function HowToUpdate({ local }) {
  return (
    <>
      <p>
        Updates are up to you. This app never checks for one by itself.{' '}
        <a className="accent" href={downloads} target="_blank" rel="noreferrer">
          See the latest version <ExternalLink size={13} />
        </a>{' '}
        and compare its number with yours.
      </p>
      <h3>How to update</h3>
      <ol>
        <li>
          Save a backup. It holds the course and the practice lab.
          <Backup />
        </li>
        <li>
          Rename your current folder, for example “Local Waypoint {APP_VERSION}”. Then extract the new ZIP
          next to it.
        </li>
        <li>
          {local ? (
            <>
              Open <strong>Local Waypoint.html</strong> in the new folder with the same browser.
            </>
          ) : (
            <>
              Stop this server with Ctrl+C. Run <code translate="no">node start.cjs</code> in the new folder
              and open the same address.
            </>
          )}
        </li>
        <li>
          Check your lesson count. If it’s at zero, choose <strong>Load backup</strong>.
        </li>
      </ol>
      <p>
        To go back, open the old folder again. Keep it until the new version works for you. Work on lessons
        the old version doesn’t have stays saved for later.
      </p>
    </>
  )
}
