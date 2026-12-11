// A small offline cache. There is no build plugin and no hidden magic: the
// app shell is cached on install, then every same-origin asset is cached the
// first time it is fetched. Navigation is network-first so a new deploy is
// picked up, with the cached shell as the offline fallback.
const CACHE = 'homebody-v2'
const SHELL = ['./', './index.html', './favicon.svg', './manifest.webmanifest', './icon-192.png', './icon-512.png']

// The baked 3D demonstrations are enhancement assets: cache every still frame
// at install (small, and the fallback when a moving clip is not cached), then
// cache the heavier WebP clips the first time each one is viewed. Never fail
// the install because one clip is missing.
const CLIPS = [
  'pushup', 'jumpingJack', 'jog', 'shadowBox',
  'squat', 'lunge', 'march', 'highKnees', 'sideBend',
]
const STILLS = CLIPS.flatMap(id => ['light', 'dark'].map(theme => `./anim3d/clips/${id}-still-${theme}.webp`))

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache =>
        Promise.all([
          cache.addAll(SHELL),
          Promise.allSettled(STILLS.map(path => cache.add(path))),
        ]),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

// The first page load fetches the hashed JS, CSS and fonts before this worker
// controls it, so they are not in the runtime cache yet. The page sends those
// same-origin URLs once the worker takes control; cache them so a reload
// works offline even on the very first visit.
self.addEventListener('message', event => {
  const urls = event.data?.type === 'cache-assets' ? event.data.urls : null
  if (!Array.isArray(urls)) return
  const keep = urls.filter(url => {
    try {
      return new URL(url).origin === self.location.origin
    } catch {
      return false
    }
  })
  event.waitUntil(
    caches.open(CACHE).then(cache => Promise.allSettled(keep.map(url => cache.add(url)))),
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put('./index.html', copy))
          return response
        })
        .catch(() => caches.match('./index.html')),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(hit => {
      if (hit) return hit
      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put(request, copy))
        }
        return response
      })
    }),
  )
})
