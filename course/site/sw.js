// Opens the site without a connection. The build fills in the version and the files.
// Only files of this site are kept. Saved work isn't stored here, and nothing is sent.
/* global SITE_FILES */
const cacheName = 'local-waypoint-SITE_VERSION'
const files = SITE_FILES
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(cacheName).then((c) => c.addAll(files.map((f) => new Request(f, { cache: 'reload' })))),
  )
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith('local-waypoint-') && n !== cacheName)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
// The page asks for this after the learner chose “Update now”.
self.addEventListener('message', (e) => {
  if (e.data === 'use-now') self.skipWaiting()
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const name = url.href.split(/[?#]/)[0].slice(self.registration.scope.length) || './'
  if (!files.some((f) => f.split('?')[0] === name)) return
  e.respondWith(
    caches
      .open(cacheName)
      .then((c) => c.match(name === 'index.html' ? './' : name, { ignoreSearch: true }))
      .then((hit) => hit || fetch(e.request)),
  )
})
