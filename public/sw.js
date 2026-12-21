// Réseau d'abord : on récupère toujours la dernière version, le cache sert hors ligne.
const CACHE = 'dashboard-perso-v7'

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

// Notifications envoyées par la fonction Firebase : { title, body, url, tag }.
self.addEventListener('push', (e) => {
  let data = {}
  try {
    data = e.data ? e.data.json() : {}
  } catch {
    data = { body: e.data?.text() }
  }
  e.waitUntil(
    self.registration.showNotification(data.title || 'Dashboard', {
      body: data.body || '',
      tag: data.tag,
      icon: new URL('icons/icon-192.png', self.registration.scope).href,
      data: { url: data.url || '' },
    }),
  )
})

// Toucher une notification ouvre l'app à la bonne page (rappel, journée de l'agenda…).
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const target = new URL(e.notification.data?.url || '', self.registration.scope).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope))
      if (open) {
        await open.focus()
        return open.navigate(target).catch(() => open)
      }
      return self.clients.openWindow(target)
    }),
  )
})
