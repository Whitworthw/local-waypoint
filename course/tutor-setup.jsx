import { useState } from 'react'
import { Copy, KeyRound, Check } from 'lucide-react'

export function TutorSetup() {
  const active = document.documentElement.hasAttribute('data-gateway')
  const [note, setNote] = useState('')
  const command = 'node start.cjs --setup'
  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setNote('Copied')
    } catch {
      setNote('Select the command to copy it.')
    }
  }
  return (
    <section className="tutorSetup">
      <h3 className="row">
        <KeyRound size={17} /> {active ? 'Your AI tutor' : 'Optional AI tutor'}
      </h3>
      {active ? (
        <>
          <p>
            GPT-6 Luna uses your OpenAI API credits when you send a question. Your key stays with the local
            server.
          </p>
          <p>
            Stop it with Ctrl+C. Use <code translate="no">node start.cjs --forget</code> to remove a saved
            key.
          </p>
        </>
      ) : (
        <>
          <p>
            All lessons work offline. For AI replies, use your own{' '}
            <a
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noreferrer"
              className="accent"
            >
              OpenAI API key
            </a>
            . API usage is billed separately.
          </p>
          <ol>
            <li>
              Install{' '}
              <a href="https://nodejs.org/en/download" target="_blank" rel="noreferrer" className="accent">
                Node.js
              </a>{' '}
              22.13 or newer.
            </li>
            <li>Open a terminal in the extracted folder and run this command.</li>
          </ol>
          <div className="command row between">
            <code translate="no">{command}</code>
            <button className="icon" onClick={copy} aria-label="Copy setup command">
              {note === 'Copied' ? <Check size={17} /> : <Copy size={17} />}
            </button>
          </div>
          {note && <small role="status">{note}</small>}
          <ol start="3">
            <li>Paste the key at the hidden terminal prompt. Never paste it into a lesson or chat.</li>
            <li>Open the printed address. Keep the terminal open while you study.</li>
          </ol>
          <small>The offline file and local server save progress separately. Use backups to switch.</small>
        </>
      )}
    </section>
  )
}
