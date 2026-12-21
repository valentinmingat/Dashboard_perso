// Réseau d'abord : on récupère toujours la dernière version, le cache sert hors ligne.
const CACHE = 'dashboard-perso-v2'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  // On ne met en cache que les fichiers de l'app (pas Firebase ni les autres domaines).
  if (url.origin !== self.location.origin) return
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const fresh = await fetch(e.request)
        if (fresh.ok) cache.put(e.request, fresh.clone())
        return fresh
      } catch {
        return (await cache.match(e.request)) || Response.error()
      }
    }),
  )
})
