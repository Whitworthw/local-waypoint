// Runs in the page head before the course or the lab reads saved work.
// When the app version changes, keep one copy of the work saved by the last version.
// Nothing here uses the network. WP_VERSION is filled in by the build.
;(function () {
  const now = 'WP_VERSION'
  const stampKey = 'waypoint.version'
  const copyKey = 'waypoint.snapshot'
  const mine = (k) => k.startsWith('waypoint.v1.') || /^(js|vanillajs)-[\w-]+-v1$/.test(k)
  // Safari allows about 2.5 million characters in total. Leave most of that for new work.
  const room = 900000
  const compare = (a, b) => {
    const [x, y] = [a, b].map((v) => String(v).split('.').map(Number))
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || 0
  }
  const state = (window.waypointUpdate = { compare, mine, stampKey, copyKey, stamp: null, newer: '' })
  try {
    if (new URLSearchParams(location.search).get('fresh') === '1') return
    let stamp = null
    try {
      stamp = JSON.parse(localStorage.getItem(stampKey))
    } catch {}
    if (!/^\d+\.\d+\.\d+$/.test(stamp?.version)) stamp = null
    state.stamp = stamp
    if (stamp?.version === now) return
    if (stamp && compare(stamp.version, now) > 0) {
      // An older copy of the app was opened. Leave the newer version's notes alone.
      state.newer = stamp.version
      return
    }
    const data = {}
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (mine(k)) data[k] = localStorage.getItem(k)
    }
    const next = { version: now, at: Date.now() }
    if (Object.keys(data).length) {
      // Version 3.0.0 and earlier saved no version.
      next.from = stamp?.version || '3.0.0'
      const copy = JSON.stringify({ version: next.from, at: next.at, data })
      next.copied = copy.length <= room
      if (next.copied)
        try {
          localStorage.setItem(copyKey, copy)
        } catch {
          next.copied = false
        }
      if (!next.copied) localStorage.removeItem(copyKey)
    }
    // Set this first. With full storage the save fails, and this visit still knows its origin.
    state.stamp = next
    localStorage.setItem(stampKey, JSON.stringify(next))
  } catch {}
})()
