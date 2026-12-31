// Removes caches left by the old Vue CLI / Workbox 4 service worker ("d4-…").
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('d4-')).map((k) => caches.delete(k)))),
  )
})
