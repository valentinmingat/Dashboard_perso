import { collection, deleteDoc, doc, getDocs, onSnapshot, setDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'

// Toutes les données d'un compte sont rangées sous users/{uid}/{collection}/{id}.
const colRef = (uid, col) => collection(db, 'users', uid, col)
const docRef = (uid, col, id) => doc(db, 'users', uid, col, id)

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

export const writeDoc = (uid, col, id, data) => setDoc(docRef(uid, col, id), clean(data))
export const removeDoc = (uid, col, id) => deleteDoc(docRef(uid, col, id))

export async function fetchCollection(uid, col) {
  const snap = await getDocs(colRef(uid, col))
  const out = {}
  snap.forEach((d) => (out[d.id] = d.data()))
  return out
}

// onSnapshot qui ignore nos propres écritures en attente.
export function watchCollection(uid, col, onData, onError) {
  return onSnapshot(
    colRef(uid, col),
    { includeMetadataChanges: false },
    (snap) => {
      if (snap.metadata.hasPendingWrites) return
      const out = {}
      snap.forEach((d) => (out[d.id] = d.data()))
      onData(out)
    },
    onError,
  )
}

export async function wipeCollection(uid, col) {
  const snap = await getDocs(colRef(uid, col))
  // Lots de 400 pour rester sous la limite de 500 opérations.
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db)
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref))
    await batch.commit()
  }
}

// Fusion local / cloud à la connexion : on garde la version la plus récente (updatedAt).
export function mergeByUpdatedAt(local, cloud) {
  const merged = { ...cloud }
  const toPush = []
  for (const [id, l] of Object.entries(local)) {
    const c = cloud[id]
    if (!c || (l.updatedAt || 0) > (c.updatedAt || 0)) {
      merged[id] = l
      toPush.push(id)
    }
  }
  return { merged, toPush }
}
