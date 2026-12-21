import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

// Accès Firestore de la synchro, paramétré par la base (l'app, ou l'émulateur pour les essais).
// Toutes les données d'un compte sont rangées sous users/{uid}/{collection}/{id}.

// Firestore refuse `undefined` : on retire ces clés (récursivement).
export function clean(value) {
  if (Array.isArray(value)) return value.map(clean)
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = clean(v)
    return out
  }
  return value
}

// Arrondi à la milliseconde inférieure : le repère fait relire le dernier document vu, jamais en manquer.
const toMillis = (v) => (v && typeof v.toMillis === 'function' ? Math.floor(v.toMillis()) : undefined)

// Document du cloud → données sans `syncedAt` (qui ne sert qu'à la synchro) + `syncedAt` en ms.
function fromCloud(snap) {
  const { syncedAt, ...data } = snap.data()
  return { data, syncedAt: toMillis(syncedAt) }
}

const later = (a, b) => (a == null ? b : b == null ? a : Math.max(a, b))

export function cloudApi(db) {
  const colRef = (uid, col) => collection(db, 'users', uid, col)
  const docRef = (uid, col, id) => doc(db, 'users', uid, col, id)
  // `syncedAt` : heure du serveur, posée à chaque écriture, pour ne relire que ce qui a changé.
  const stamped = (data) => ({ ...clean(data), syncedAt: serverTimestamp() })

  const writeDoc = (uid, col, id, data) => setDoc(docRef(uid, col, id), stamped(data))
  // Une suppression laisse une marque, pour que les autres appareils la voient passer.
  const removeDoc = (uid, col, id, at = Date.now()) => writeDoc(uid, col, id, { deleted: true, updatedAt: at })

  // Toute la collection (marques comprises), le `syncedAt` le plus récent, les documents
  // écrits avant la synchro par changements (sans `syncedAt`), et si la réponse vient du serveur.
  async function fetchCollection(uid, col) {
    const snap = await getDocs(colRef(uid, col))
    const docs = {}
    const unstamped = []
    let since
    snap.forEach((d) => {
      const { data, syncedAt } = fromCloud(d)
      docs[d.id] = data
      if (syncedAt == null) unstamped.push(d.id)
      since = later(since, syncedAt)
    })
    return { docs, since, unstamped, fromServer: !snap.metadata.fromCache }
  }

  // Quelques documents précis (ceux modifiés hors connexion).
  async function fetchDocs(uid, col, ids) {
    const docs = {}
    await Promise.all(
      ids.map(async (id) => {
        // Hors ligne et absent du cache : on ne sait pas, le local sera envoyé tel quel.
        const d = await getDoc(docRef(uid, col, id)).catch(() => null)
        if (d?.exists()) docs[id] = fromCloud(d).data
      }),
    )
    return docs
  }

  // Donne un `syncedAt` aux anciens documents, sans toucher à leur contenu.
  const stampDocs = (uid, col, ids) =>
    Promise.all(ids.map((id) => updateDoc(docRef(uid, col, id), { syncedAt: serverTimestamp() }).catch(() => {})))

  // Changements arrivés après `since` (ms), en temps réel.
  // Nos propres écritures en attente sont ignorées : elles sont déjà dans le local.
  // Les sorties de la requête (`removed`) aussi : une écriture en attente en sort le temps que
  // le serveur fixe son heure ; une vraie suppression arrive, elle, comme une marque.
  function watchChanges(uid, col, since, onChanges, onError) {
    const q = query(colRef(uid, col), where('syncedAt', '>', Timestamp.fromMillis(since)))
    return onSnapshot(
      q,
      (snap) => {
        const changes = []
        let latest
        for (const change of snap.docChanges()) {
          if (change.type === 'removed' || change.doc.metadata.hasPendingWrites) continue
          const { data, syncedAt } = fromCloud(change.doc)
          changes.push({ id: change.doc.id, type: change.type, data })
          latest = later(latest, syncedAt)
        }
        if (changes.length) onChanges(changes, latest)
      },
      onError,
    )
  }

  // Réinitialisation : une marque de suppression sur chaque document encore présent.
  async function wipeCollection(uid, col, at = Date.now()) {
    const snap = await getDocs(colRef(uid, col))
    const alive = snap.docs.filter((d) => !d.data().deleted)
    // Lots de 400 pour rester sous la limite de 500 opérations.
    for (let i = 0; i < alive.length; i += 400) {
      const batch = writeBatch(db)
      alive.slice(i, i + 400).forEach((d) => batch.set(d.ref, stamped({ deleted: true, updatedAt: at })))
      await batch.commit()
    }
  }

  return { writeDoc, removeDoc, fetchCollection, fetchDocs, stampDocs, watchChanges, wipeCollection }
}
