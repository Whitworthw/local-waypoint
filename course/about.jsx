import { useState } from 'react'
import { Backup } from './updates'
import { erase } from './progress'
import { readOn } from './careers-data.js'

export const repo = 'https://github.com/Whitworthw/local-waypoint'
const Out = ({ to, children }) => (
  <a className="accent" href={to} target="_blank" rel="noreferrer">
    {children}
  </a>
)
const longDate = (d) =>
  new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

export function About() {
  const local = location.protocol === 'file:'
  const tutor = document.documentElement.hasAttribute('data-gateway')
  return (
    <main className="wrap page slim aboutPage">
      <h1 tabIndex={-1}>About and privacy</h1>
      <p className="lead">
        {APP_NAME} v{APP_VERSION} is a free place to practice for a job. No account, no ads and no tracking.
      </p>
      <section className="panel padded flow">
        <h2>Your data stays with you</h2>
        <p>
          Your answers, code, notes, stories, interview plan and résumé are saved in this browser, on this
          device. The app doesn’t send them anywhere, and it sets no cookies. Nobody else can see your
          progress or recover it for you, so save a backup now and then.
        </p>
        <ul>
          {WEB_EDITION && (
            <li>
              <strong>The website.</strong> Like any website, the company that hosts these pages sees your
              IP address when they load. The site adds no analytics.
            </li>
          )}
          {WEB_EDITION && (
            <li>
              <strong>Safari.</strong> It can delete a site’s data after seven days of use without a visit
              there. Adding the site to your Home Screen{' '}
              <Out to="https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/">
                avoids that
              </Out>
              . A backup is the safe choice.
            </li>
          )}
          {local && (
            <li>
              <strong>Other files.</strong> Some browsers, such as Chrome, share storage between all HTML
              files opened from a disk. Don’t open HTML files from people you don’t trust.
            </li>
          )}
          <li>
            <strong>Shared computers.</strong> Anyone who uses this browser profile can open your work.
            Erase it below when you’re done.
          </li>
          <li>
            <strong>Recordings.</strong> Your voice in the story bank is never saved. It’s gone when you
            leave the question.
          </li>
          <li>
            <strong>Backups and reports.</strong> You save these files yourself. A backup holds everything,
            also your résumé. Check a file before you share it.
          </li>
          {!WEB_EDITION && (
            <li>
              <strong>AI tutor.</strong>{' '}
              {tutor
                ? 'It’s on. A question goes to OpenAI with the lesson, your current work and your recent messages in it.'
                : 'It’s off. If you set it up with your own key, a question goes to OpenAI with the lesson, your current work and your recent messages in it.'}{' '}
              Your résumé, plan and stories are never included.
            </li>
          )}
          <li>
            <strong>Links.</strong> Sources open on other websites, with their own rules.
          </li>
        </ul>
      </section>
      <Erase />
      <section className="panel padded flow">
        <h2>What to expect</h2>
        <ul>
          <li>
            This is an independent project. It isn’t connected to, sponsored by or approved by the companies
            it names. Their names and trademarks belong to them.
          </li>
          <li>
            Facts about companies come from public pages, read in {longDate(readOn).replace(/ \d+,/, '')}.
            They change, so check the ad and ask the recruiter.{' '}
            <a className="accent" href="#careers/sources">
              See the sources
            </a>
          </li>
          <li>
            Lessons on pay, hiring, layoffs and employee rights describe common US practice. They’re
            education, and not legal, financial, medical or HR advice. For a real case, ask a professional.
          </li>
          <li>Practice helps, but nothing here promises an interview or a job.</li>
          <li>
            The people and companies in exercises are made up, unless a lesson links a source for a real
            one.
          </li>
          <li>The app is in English. Your browser can translate it, and the exercises keep working.</li>
        </ul>
      </section>
      <section className="panel padded flow" id="problem">
        <h2>Found a mistake?</h2>
        <p>
          <Out to={repo + '/issues'}>Report it on GitHub</Out> with the lesson’s name and what you expected.
          Reports are public, so leave out private details.
        </p>
      </section>
      <section className="panel padded flow">
        <h2>Licenses</h2>
        <p>
          The code is open source under the MIT license. The lessons and questions are under{' '}
          <Out to="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</Out>: share and adapt them
          with credit, but don’t sell them. <Out to={repo}>See the source</Out>
        </p>
        <details>
          <summary>Libraries and fonts from others</summary>
          {/* A long text needs a focus stop, so that arrow keys can scroll it. */}
          <pre className="notices" tabIndex={0} role="region" aria-label="License texts" translate="no">
            {NOTICES}
          </pre>
        </details>
      </section>
    </main>
  )
}

function Erase() {
  const [note, setNote] = useState('')
  const go = () => {
    if (
      !confirm(
        'Erase all your work in this browser? Lessons, code, notes, stories, plans, your résumé and settings are deleted. This can’t be undone.',
      )
    )
      return
    try {
      erase()
      location.replace(location.pathname + '#about')
      location.reload()
    } catch {
      setNote('This browser didn’t allow it. Clear the site data in the browser’s settings instead.')
    }
  }
  return (
    <section className="panel padded flow" id="erase">
      <h2>Take it with you, or erase it</h2>
      <p>One backup file holds everything. Load it in another browser to continue there.</p>
      <Backup />
      <hr />
      <p>
        Erasing removes everything {APP_NAME} saved in this browser, also the copy from your last update.
        Close its other tabs first. Files you downloaded stay.
      </p>
      <button className="btn danger" onClick={go}>
        Erase all my data
      </button>
      <small role="status">{note}</small>
    </section>
  )
}

// Below every page except lessons and games, which use the whole screen.
export const Footer = () => (
  <footer className="wrap siteFoot">
    <span>
      {APP_NAME} v{APP_VERSION}
    </span>
    <nav aria-label="About this app">
      <a href="#about">About and privacy</a>
      <a href="#how">How learning works here</a>
      <a href={repo + '/issues'} target="_blank" rel="noreferrer">
        Report a mistake
      </a>
    </nav>
  </footer>
)
