import { Component } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import { backup } from './progress'

// If a page breaks, the rest of the app stays up and the learner can still save their work.
// Give it a key that changes with the page, so moving on clears the error.
export class Safety extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <main className="wrap page slim">
        <section className="panel padded flow" role="alert">
          <h1 tabIndex={-1}>This page stopped working</h1>
          <p>
            Your saved work is still in this browser. Reload the page to continue. If it happens again, save
            a backup and open another page.
          </p>
          <div className="row wrapButtons">
            <button className="btn primary" onClick={() => location.reload()}>
              <RotateCcw />
              Reload
            </button>
            <button className="btn" onClick={backup}>
              <Download />
              Save backup
            </button>
            <a className="btn" href="#path">
              Go to Learn
            </a>
          </div>
          <details>
            <summary>Details for a bug report</summary>
            <pre className="output" translate="no">
              {APP_NAME} v{APP_VERSION} · {location.hash || '#path'}
              {'\n' + String(error?.message || error).slice(0, 600)}
            </pre>
          </details>
        </section>
      </main>
    )
  }
}
