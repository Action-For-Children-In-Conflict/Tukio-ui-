/* Tukio service worker (no plugins, hand-rolled) */
const VERSION = 'v1'
const STATIC_CACHE = `tukio-static-${VERSION}`
const RUNTIME_CACHE = `tukio-runtime-${VERSION}`

// Pre-cache the app shell; Vite hashed assets are cached at runtime.
const PRECACHE = ['/', '/index.html', '/manifest.webmanifest']

// Requests that must always go to the network (auth/session sensitive).
function isExcluded(url) {
  const p = url.pathname
  return p.startsWith('/api') || p.startsWith('/sanctum') || p.startsWith('/sw.js')
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (isExcluded(url)) return
  if (url.origin !== self.location.origin) return

  // SPA navigation fallback: serve cached index.html for navigations.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(STATIC_CACHE).then((cache) => cache.put('/index.html', copy))
          return response
        })
        .catch(() => caches.match('/index.html'))
    )
    return
  }

  // Static assets: cache-first, cache on miss.
  if (url.pathname.startsWith('/assets') || url.pathname.startsWith('/images')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone()
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy))
            return response
          })
      )
    )
  }
})
