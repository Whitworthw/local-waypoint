import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Copy, FileUp, Pencil, Undo2 } from 'lucide-react'
import { unzipSync, strFromU8 } from 'fflate'
import { extras, keep, put } from './progress'
import { hasPlan } from './plan-engine.js'
import { checkResume, maxText, replaceLine, wordText } from './resume-engine.js'

const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const levelText = { must: 'Must have', nice: 'Nice to have', mentioned: 'Part of the work' }
const quoted = (list) => '“' + list.slice(0, 3).join('”, “') + '”'

// Reads the text of a .docx here in the page. Only the parts with text are unpacked.
async function openWord(file) {
  if (/\.pdf$/i.test(file.name))
    throw Error('A PDF can’t be opened here. Open it, select everything, copy, and paste it above.')
  if (!/\.docx$/i.test(file.name)) throw Error('Pick a .docx file, or paste the text above.')
  if (file.size > 10000000) throw Error('This file is larger than 10 MB. Paste the text instead.')
  const broken = 'This Word file couldn’t be read. Paste the text instead.'
  let parts
  try {
    parts = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (f) => /^word\/(?:document|header\d*)\.xml$/.test(f.name) && f.originalSize < 20000000,
    })
  } catch {
    throw Error(broken)
  }
  const read = (name) => {
    const doc = new DOMParser().parseFromString(strFromU8(parts[name]), 'application/xml')
    if (doc.querySelector('parsererror')) throw Error(broken)
    return wordText(doc)
  }
  if (!parts['word/document.xml']) throw Error(broken)
  const { text, issues } = read('word/document.xml')
  const head = Object.keys(parts)
    .filter((name) => name.includes('header'))
    .map((name) => read(name).text.trim())
    .find((t) => /@/.test(t))
  if (head)
    issues.unshift(
      'Your contact details are in the page header, which some programs skip. Move them to the top of the page itself.',
    )
  if (!text)
    throw Error('No text was found in this file. If it’s a picture, software can’t read it either.')
  return { text: text.slice(0, maxText), issues }
}

export function Resume() {
  const saved = extras.resume
  const [text, setText] = useState(saved.text)
  const [ad, setAd] = useState(saved.ad || extras.plan.ad)
  const [issues, setIssues] = useState([])
  const [note, setNote] = useState('')
  const [checked, setChecked] = useState(!!saved.text)
  const heading = useRef()
  const moved = useRef(false)
  const file = useRef()
  useEffect(() => {
    if (moved.current) heading.current?.focus()
    moved.current = true
  }, [checked])
  const show = (on) => {
    setNote('')
    setChecked(on)
    window.scrollTo(0, 0)
  }
  const check = (e) => {
    e.preventDefault()
    const { kind, match } = checkResume(text, ad)
    const stop = {
      empty: 'Paste your résumé first.',
      short: 'That’s very short for a résumé. Paste the whole text, from your name to the last line.',
      ad: 'This looks like a job ad. Paste your résumé in the first box and the ad in the second.',
      language: 'This check only reads English. For another language, ask someone who hires in it.',
    }[kind]
    if (stop) {
      setNote(stop)
      return document.getElementById('resumeText')?.focus()
    }
    if (match.kind === 'other') {
      setNote(
        'The second text doesn’t look like a job ad. Paste its tasks and requirements, or leave it empty.',
      )
      return document.getElementById('resumeAd')?.focus()
    }
    keep('resume', { text, ad })
    show(true)
  }
  const load = async (e) => {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    try {
      const word = await openWord(picked)
      setText(word.text)
      setIssues(word.issues)
      setNote('The text is in the box above. Check that nothing is missing, then continue.')
    } catch (err) {
      setNote(err.message)
    }
  }
  if (checked && saved.text)
    return (
      <Result {...{ heading, issues }} back={() => show(false)} gone={() => (setText(''), show(false))} />
    )
  return (
    <main className="wrap page slim">
      <h1 tabIndex={-1} ref={heading}>
        Résumé check
      </h1>
      <p className="lead">
        See what a job ad asks for that a reader can’t find in your résumé, and which lines to sharpen.
      </p>
      <form className="panel padded planForm" onSubmit={check}>
        <label htmlFor="resumeText">Your résumé</label>
        <textarea
          id="resumeText"
          rows={11}
          maxLength={maxText}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the whole text"
          aria-describedby="resumeHelp"
          autoComplete="off"
        />
        <small id="resumeHelp">
          From a PDF, select everything and copy it. The text you get is close to what hiring software
          reads.
        </small>
        <div className="row wrapButtons resumeFile">
          <button type="button" className="btn small" onClick={() => file.current.click()}>
            <FileUp /> Open a Word file
          </button>
          <input
            ref={file}
            type="file"
            hidden
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={load}
          />
        </div>
        <label htmlFor="resumeAd">Job ad (optional)</label>
        <textarea
          id="resumeAd"
          rows={7}
          maxLength={12000}
          value={ad}
          onChange={(e) => setAd(e.target.value)}
          placeholder="Paste the tasks and requirements"
          autoComplete="off"
        />
        <small>
          {!saved.ad &&
            extras.plan.ad &&
            ad === extras.plan.ad &&
            'This is the ad from your interview plan. '}
          Both texts stay in this browser and in backups you save. Nothing is sent anywhere.
        </small>
        <p className="planNote" role="status">
          {note}
        </p>
        <div className="row wrapButtons">
          <button className="btn primary">
            Check my résumé <ArrowRight />
          </button>
        </div>
      </form>
    </main>
  )
}

const groups = [
  [
    'missing',
    'Not in your résumé',
    'Add one only if it’s true. If you have something close, name that instead.',
  ],
  [
    'listed',
    'Only in a list or a heading',
    'A reader wants to see where you used it. Put it in a line about a real task.',
  ],
  [
    'near',
    'There, in other words',
    'A search for the ad’s word can miss yours. If they mean the same thing, use the ad’s word.',
  ],
  ['shown', 'In your work', 'Expect questions about these. Have one example ready for each.'],
]
function Result({ heading, issues, back, gone }) {
  const { text, ad } = extras.resume
  const r = useMemo(() => checkResume(text, ad), [text, ad])
  const [past, setPast] = useState([])
  const [note, setNote] = useState('')
  const [sure, setSure] = useState(false)
  const lines = useRef()
  const { wants } = r.match
  const has = (state) => wants.filter((w) => w.state === state).length
  const change = (line, next) => {
    setPast([...past, text].slice(-20))
    keep('resume', { text: replaceLine(text, line, next) })
    setNote('Line changed here. Copy it into your own document too.')
    lines.current?.focus()
  }
  const undo = () => {
    keep('resume', { text: past.at(-1) })
    setPast(past.slice(0, -1))
    setNote('Last change undone.')
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied without formatting.')
    } catch {
      setNote('This browser blocked copying. Choose “Change the text” and copy it from there.')
    }
  }
  return (
    <main className="wrap page resumePage">
      <button className="row subtle backLink" onClick={back}>
        <ArrowLeft size={16} /> Change the text
      </button>
      <h1 tabIndex={-1} ref={heading}>
        Your résumé check
      </h1>
      <p className="lead">
        {wants.length ? (
          <>
            <strong>
              {has('shown')} of {wants.length}
            </strong>{' '}
            things the ad asks for show in your work.{' '}
            {has('listed') + has('near') > 0 &&
              has('listed') +
                has('near') +
                (has('listed') + has('near') === 1 ? ' is' : ' are') +
                ' easy to miss. '}
            {has('missing') > 0 && has('missing') + ' can’t be found.'}
          </>
        ) : (
          'Without a job ad, this checks the writing. Add one to see what it asks for.'
        )}
      </p>
      <div className="planColumns">
        <div className="stack">
          {wants.length > 0 && <Wants wants={wants} />}
          {!wants.length && (
            <section className="panel padded">
              <h2>What the ad asks for</h2>
              <p className="muted">
                {ad.trim()
                  ? 'No skill that this app knows was found in the ad. Compare its requirements with your lines yourself.'
                  : 'Paste an ad to compare it with your résumé.'}
              </p>
              <button className="btn" onClick={back}>
                {ad.trim() ? 'Change the ad' : 'Add a job ad'}
              </button>
            </section>
          )}
          {wants.length > 0 && !hasPlan(extras.plan) && (
            <a className="panel padded row shortcut" href="#plan" onClick={() => keep('plan', { ad })}>
              <span className="grow">
                <strong>Prepare for this job</strong>
                <small>Turn the ad into an interview plan with one step a day</small>
              </span>
              <ArrowRight size={18} />
            </a>
          )}
          <a className="panel padded row shortcut" href="#learn/find-ask">
            <span className="grow">
              <strong>Before you apply</strong>
              <small>Find someone who can refer you, in a 7-minute lesson</small>
            </span>
            <ArrowRight size={18} />
          </a>
        </div>
        <div className="stack">
          <section className="panel padded resumeLines">
            <h2 tabIndex={-1} ref={lines}>
              Lines to sharpen
            </h2>
            <p className="muted">
              {r.notes.length
                ? `${count(r.notes.length, 'line')} to look at. Say what you did, how, and what changed.`
                : 'No line stands out as weak. Read it out loud once, because that finds more than any tool.'}
            </p>
            <p className="planNote" role="status">
              {note}
            </p>
            <ul>
              {r.notes.map(({ line, notes }) => (
                <Line key={line.from + line.text} {...{ line, change }} notes={notes.map((n) => n.text)} />
              ))}
            </ul>
            {r.repeats.map((x) => (
              <p key={x.word} className="resumeRepeat">
                {x.times} lines start with “{x.word}”. Vary the verb where another one is more exact.
              </p>
            ))}
            <div className="row wrapButtons">
              <button className="btn small" onClick={copy}>
                <Copy /> Copy the text
              </button>
              {past.length > 0 && (
                <button className="btn small" onClick={undo}>
                  <Undo2 /> Undo
                </button>
              )}
            </div>
          </section>
          {r.items > 0 && (
            <section className="panel padded resumeLines">
              <h2>Numbers</h2>
              <p className="muted">
                {r.counted} of {count(r.items, 'line')} {r.counted === 1 ? 'has' : 'have'} one. Not every
                line needs a number. Add one where you know it: how many, how often, or from what to what.
              </p>
              {r.bare.length > 0 && (
                <ul>
                  {r.bare.slice(0, 4).map((line) => (
                    <Line key={line.from + line.text} {...{ line, change }} notes={[]} />
                  ))}
                </ul>
              )}
            </section>
          )}
          {(r.whole.length > 0 || issues.length > 0) && (
            <section className="panel padded resumeWhole">
              <h2>The document</h2>
              <ul>
                {issues.map((t) => (
                  <li key={t}>{t}</li>
                ))}
                {r.whole.map((w) => (
                  <li key={w.id}>
                    <strong>{w.title}.</strong> {w.note}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Limits />
          <button
            className="subtle planRemove"
            onClick={() => {
              if (!sure) return setSure(true)
              put('resume', {})
              gone()
            }}
          >
            {sure
              ? 'Press again to delete the résumé and the ad from this check'
              : 'Delete this résumé here'}
          </button>
        </div>
      </div>
    </main>
  )
}

function Wants({ wants }) {
  return (
    <section className="panel padded resumeWants">
      <h2>What the ad asks for</h2>
      {groups.map(([state, title, help]) => {
        const list = wants.filter((w) => w.state === state)
        if (!list.length) return null
        return (
          <div key={state} className={'resumeGroup ' + state}>
            <h3>
              {title} <span className="tag">{list.length}</span>
            </h3>
            <p className="muted">{help}</p>
            <ul>
              {list.map((w) => (
                <Want key={w.id} w={w} />
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
function Want({ w }) {
  const { state, either } = w
  return (
    <li>
      <span className="row between">
        <strong>{w.name}</strong>
        <small>{levelText[w.level]}</small>
      </span>
      {state === 'near' ? (
        <small>
          The ad says {quoted(w.ad)}. You write {quoted(w.mine)}.
        </small>
      ) : state === 'missing' ? (
        w.ad.join().toLowerCase() !== w.name.toLowerCase() && <small>The ad says {quoted(w.ad)}.</small>
      ) : (
        <small className="resumeQuote">{w.line}</small>
      )}
      {(state === 'shown' || state === 'listed') && w.other.length > 0 && (
        <small>Also in the ad, but not in your text: {quoted(w.other)}.</small>
      )}
      {either.length > 0 && state === 'missing' && (
        <small>The ad accepts this or {either.join(' or ')}, so one of them can be enough.</small>
      )}
      {state === 'missing' && w.advice && <small>{w.advice}</small>}
      {w.lesson && state !== 'near' && (
        <a className="accent" href={'#learn/' + w.lesson}>
          {state === 'missing' ? 'Learn the basics' : 'Refresh it'}
          <span className="srOnly">: {w.name}</span>
        </a>
      )}
    </li>
  )
}

function Line({ line, notes, change }) {
  const [draft, setDraft] = useState(null)
  const field = useRef()
  const button = useRef()
  const editing = draft !== null
  useEffect(() => {
    if (editing) field.current?.focus()
  }, [editing])
  const cancel = () => {
    setDraft(null)
    requestAnimationFrame(() => button.current?.focus())
  }
  return (
    <li>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (draft.trim() && draft.trim() !== line.text) change(line, draft)
            else cancel()
          }}
        >
          <textarea
            ref={field}
            rows={4}
            value={draft}
            maxLength={1000}
            aria-label="Rewrite this line"
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="row wrapButtons">
            <button className="btn small primary">Save line</button>
            <button type="button" className="btn small" onClick={cancel}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="row resumeLine">
          <p className="grow">{line.text}</p>
          <button
            ref={button}
            className="icon"
            aria-label={'Rewrite: ' + line.text.slice(0, 60)}
            title="Rewrite this line"
            onClick={() => setDraft(line.text)}
          >
            <Pencil />
          </button>
        </div>
      )}
      {notes.map((t) => (
        <small key={t}>{t}</small>
      ))}
    </li>
  )
}

const Source = ({ url, children }) => (
  <a className="accent" href={url} target="_blank" rel="noreferrer">
    {children}
  </a>
)
function Limits() {
  return (
    <details className="panel padded resumeLimits">
      <summary>Why there’s no score</summary>
      <p>
        Companies use different software and different people, so a match score from outside would be made
        up. This page only compares words and points at lines. It can’t judge if they’re true, or if you fit
        the job.
      </p>
      <p>
        In Greenhouse, one common hiring program, automatic rejection works on{' '}
        <Source url="https://support.greenhouse.io/hc/en-us/articles/203105595-Application-Rules-Overview">
          answers to application questions
        </Source>
        , such as a work permit. Answer those with care. Other programs and companies can differ.
      </p>
      <p>
        The advice on lines and length follows public guides from{' '}
        <Source url="https://services.google.com/fh/files/misc/resume-writing-tips-for-veterans-2021.pdf">
          Google
        </Source>
        ,{' '}
        <Source url="https://careerservices.fas.harvard.edu/resources/create-a-strong-resume">
          Harvard
        </Source>{' '}
        and the <Source url="https://careercenter.illinois.edu/howtoresume">University of Illinois</Source>.
        It fits US résumés. A CV for another country or for research follows other rules.
      </p>
    </details>
  )
}
