import { applyChanges, mergeByUpdatedAt, pendingLocal, recordSync, syncSince } from './sync.js'

const withoutKey = (obj, key) => {
  const { [key]: _gone, ...rest } = obj || {}
  return rest
}

// Synchronise une collection à la connexion, puis suit ses changements en temps réel.
// - La première fois (ou une fois par mois) : tout relire et fusionner avec le local.
// - Sinon : ne demander que ce qui a changé depuis la dernière synchro de cet appareil.
// Dans les deux cas, ce qui a changé ici hors connexion (`outbox`) part au cloud.
//
// `api` : fonctions de cloudCore.js. `store` : { get, commit } sur l'état local
// { data, cursors, outbox }. Renvoie la fonction qui arrête le suivi.
export async function syncCollection({ api, uid, col, store, onError, cancelled = () => false, now = Date.now }) {
  const startedAt = now()
  const since = syncSince(store.get().cursors, uid, col, startedAt)
  const full = since == null
  const waiting = Object.keys(store.get().outbox?.[col] || {})
  const cloud = full
    ? await api.fetchCollection(uid, col)
    : { docs: waiting.length ? await api.fetchDocs(uid, col, waiting) : {}, unstamped: [] }
  if (cancelled()) return undefined

  // Le local est relu après l'attente : il peut avoir changé entre-temps.
  const current = store.get()
  const local = pendingLocal(current.data[col] || {}, current.outbox?.[col], { all: full })
  const { merged, toPush } = mergeByUpdatedAt(local, cloud.docs)
  // Envois sans attendre : Firestore les garde en file, même sans réseau.
  toPush.forEach((id) => api.writeDoc(uid, col, id, local[id]).catch(onError))
  const unstamped = cloud.unstamped.filter((id) => !toPush.includes(id))
  if (unstamped.length) api.stampDocs(uid, col, unstamped).catch(onError)

  store.commit((s) => {
    let docs = merged
    if (!full) {
      docs = { ...s.data[col] }
      for (const id of Object.keys(local)) {
        if (merged[id]) docs[id] = merged[id]
        else delete docs[id]
      }
    }
    // Une relecture faite hors ligne (depuis le cache) ne compte pas comme complète.
    const cursors =
      full && cloud.fromServer
        ? recordSync(s.cursors, uid, col, { since: cloud.since ?? 0, full: true, now: startedAt })
        : s.cursors
    return { ...s, data: { ...s.data, [col]: docs }, cursors, outbox: withoutKey(s.outbox, col) }
  })

  const from = full ? (cloud.since ?? 0) : since
  return api.watchChanges(
    uid,
    col,
    from,
    (changes, latest) =>
      store.commit((s) => ({
        ...s,
        data: { ...s.data, [col]: applyChanges(s.data[col] || {}, changes) },
        cursors: latest == null ? s.cursors : recordSync(s.cursors, uid, col, { since: latest, now: now() }),
      })),
    onError,
  )
}
