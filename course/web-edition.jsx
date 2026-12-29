// Only in the edition for a website, see scripts/web.cjs. The offline file never loads this.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { X } from 'lucide-react'

let waiting = null
const listeners = new Set()
const tell = (worker) => {
  waiting = worker
  for (const cb of listeners) cb()
}
// Keeps a copy of the site on this device, so it opens without a connection.
export async function keepOffline() {
  if (!('serviceWorker' in navigator)) return
  try {
    const known = !!navigator.serviceWorker.controller
    const site = await navigator.serviceWorker.register('./sw.js', { scope: './' })
    if (site.waiting && known) tell(site.waiting)
    site.addEventListener('updatefound', () => {
      const next = site.installing
      next?.addEventListener('statechange', () => {
        if (next.state === 'installed' && navigator.serviceWorker.controller) tell(next)
      })
    })
    let asked = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!known || asked) return
      asked = true
      location.reload()
    })
  } catch {
    // Private windows can refuse this. The site still works with a connection.
  }
}

const noteKey = 'waypoint.safari-note'
const inSafari = () =>
  /safari/i.test(navigator.userAgent) &&
  !/chrome|chromium|crios|fxios|edg|opr|android/i.test(navigator.userAgent) &&
  !matchMedia('(display-mode: standalone)').matches &&
  !navigator.standalone
const wasSeen = () => {
  try {
    return !!localStorage.getItem(noteKey)
  } catch {
    return true
  }
}
export function WebNotice() {
  const next = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => waiting,
  )
  const [safari, setSafari] = useState(false)
  useEffect(() => setSafari(inSafari() && !wasSeen()), [])
  if (next)
    return (
      <Notice label="New version">
        <p className="grow">
          <strong>A new version is ready.</strong> Your progress stays.
        </p>
        <button className="btn small" onClick={() => next.postMessage('use-now')}>
          Update now
        </button>
      </Notice>
    )
  if (!safari) return null
  return (
    <Notice label="Keeping your progress">
      <p className="grow">
        <strong>Using Safari?</strong> It can delete your progress after seven days without a visit here.
        Add this page to your Home Screen and practice there, or save a backup often.
      </p>
      <button
        className="icon"
        aria-label="Dismiss"
        onClick={() => {
          setSafari(false)
          try {
            localStorage.setItem(noteKey, '1')
          } catch {}
        }}
      >
        <X />
      </button>
    </Notice>
  )
}
const Notice = ({ label, children }) => (
  <div className="wrap">
    <section className="panel notice row" aria-label={label}>
      {children}
    </section>
  </div>
)
