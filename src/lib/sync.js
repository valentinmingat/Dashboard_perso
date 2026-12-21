// Synchronisation local ↔ cloud, en logique pure (sans Firestore) pour pouvoir la tester.
//
// Chaque document écrit dans le cloud porte `syncedAt`, l'heure du serveur Firebase.
// À l'ouverture, l'app ne demande que les documents dont `syncedAt` est plus récent que
// le dernier vu sur cet appareil. Une suppression devient une marque `{ deleted: true }`
// pour que les autres appareils la voient passer.

// Une relecture complète par mois, par sécurité.
export const FULL_SYNC_EVERY = 30 * 86400e3

// Fusion à la connexion : la version la plus récente (updatedAt) gagne, marques de suppression comprises.
// `merged` ne contient jamais de marque de suppression ; `toPush` liste ce que le local doit envoyer.
export function mergeByUpdatedAt(local, cloud) {
  const merged = {}
  for (const [id, c] of Object.entries(cloud)) if (!c.deleted) merged[id] = c
  const toPush = []
  for (const [id, l] of Object.entries(local)) {
    const c = cloud[id]
    if (c && (l.updatedAt || 0) <= (c.updatedAt || 0)) continue
    toPush.push(id)
    if (l.deleted) delete merged[id]
    else merged[id] = l
  }
  return { merged, toPush }
}

// Ce que le local doit faire valoir à la synchro : les documents modifiés hors connexion
// (ou toute la collection avec `all`), plus une marque pour chaque suppression en attente.
export function pendingLocal(docs, outbox, { all = false } = {}) {
  const out = all ? { ...docs } : {}
  for (const [id, at] of Object.entries(outbox || {})) {
    out[id] = docs[id] || { deleted: true, updatedAt: at }
  }
  return out
}

// Changements reçus du cloud : [{ id, type: 'added' | 'modified' | 'removed', data }].
export function applyChanges(docs, changes) {
  const next = { ...docs }
  for (const { id, type, data } of changes) {
    if (type === 'removed' || data?.deleted) delete next[id]
    else next[id] = data
  }
  return next
}

// Repère de synchro de l'appareil : { uid, at: { [col]: ms }, checkedAt: { [col]: ms } }.
// Renvoie l'heure à partir de laquelle demander les changements, ou null pour tout relire.
// Pas de marge : une réponse de Firestore contient tout ce qui a été écrit avant elle, et le
// repère, arrondi à la milliseconde inférieure, fait relire le dernier document vu plutôt
// que d'en manquer un. Une marge ferait relire tout un lot écrit d'un coup (un import).
export function syncSince(state, uid, col, now) {
  if (!state || state.uid !== uid) return null
  const at = state.at?.[col]
  const checkedAt = state.checkedAt?.[col]
  if (at == null || checkedAt == null || now - checkedAt > FULL_SYNC_EVERY) return null
  return at
}

// Enregistre le repère après une synchro complète (`full`) ou l'arrivée de changements.
export function recordSync(state, uid, col, { since, full = false, now }) {
  const base = state?.uid === uid ? state : { uid, at: {}, checkedAt: {} }
  const previous = base.at?.[col]
  const at = full || previous == null ? since : Math.max(previous, since ?? previous)
  return {
    uid,
    at: { ...base.at, [col]: at },
    checkedAt: full ? { ...base.checkedAt, [col]: now } : { ...base.checkedAt },
  }
}
