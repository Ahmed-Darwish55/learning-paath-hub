/* Learning Hub service worker
 * - makes the hub installable (Home Screen on iPhone, app window on desktop/Android)
 * - offline: network-first for everything same-origin, cached copy when offline
 * - shows study reminders and focuses/opens the hub when a reminder is tapped
 * - `push` handler is ready for a future push server (VAPID); the static hub does not send pushes itself */
const CACHE = 'lh-v2' // bump to drop every older cached copy on the next visit
self.addEventListener('install', e => { self.skipWaiting() })
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // the Ubuntu machine image (hundreds of files, cached forever by the browser): leave it to the HTTP cache
  if (new URL(req.url).pathname.includes('/linux/')) return
  e.respondWith((async () => {
    try {
      // pages are always asked from the network, never from the browser's HTTP cache: an old page points at
      // code files a newer release has removed (404 + black screen)
      const res = await fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }) : req)
      if (res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()) }
      return res
    } catch {
      const hit = await caches.match(req, { ignoreSearch: true })
      if (hit) return hit
      if (req.mode === 'navigate') { const idx = await caches.match('./index.html') || await caches.match('./'); if (idx) return idx }
      throw new Error('offline')
    }
  })())
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || './#plan'
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) { if ('focus' in c) { try { await c.navigate(url) } catch {} return c.focus() } }
    return self.clients.openWindow(url)
  })())
})
self.addEventListener('push', e => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { body: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(d.title || 'Learning Hub', { body: d.body || 'يلا نبدأ المذاكرة', icon: './icons/icon-192.png', badge: './icons/badge-96.png', data: { url: d.url || './#plan' } }))
})
