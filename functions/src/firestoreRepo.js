import { FieldValue } from 'firebase-admin/firestore'

// Adaptateur Firestore du contrat `repo` utilisé par tick.js.
// Données du compte : users/{uid}/… (règles : lisibles par leur propriétaire seulement).
// Données du serveur : _push/{uid} (planning) et _server/* (clés, garde-fou) : inaccessibles à l'app.

const USAGE_CACHE_MS = 10 * 60 * 1000

export function firestoreRepo(db) {
  const user = (uid) => db.collection('users').doc(uid)
  const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  let usageCache = null // l'état du garde-fou est relu au plus toutes les 10 minutes

  return {
    prefs: async (uid) => (await user(uid).collection('prefs').doc('main').get()).data() || {},
    events: async (uid, from, to) =>
      docs(await user(uid).collection('events').where('date', '>=', from).where('date', '<=', to).get()),
    async reminders(uid, from, to) {
      const col = user(uid).collection('reminders')
      const [daily, dated] = await Promise.all([
        col.where('kind', '==', 'daily').get(),
        col.where('date', '>=', from).where('date', '<=', to).get(),
      ])
      return [...docs(daily), ...docs(dated).filter((r) => r.kind === 'once')]
    },
    devices: async (uid) => docs(await user(uid).collection('devices').get()),
    allDevices: async () =>
      (await db.collectionGroup('devices').get()).docs
        .filter((d) => d.ref.parent.parent?.parent.id === 'users')
        .map((d) => ({ uid: d.ref.parent.parent.id, id: d.id, ...d.data() })),
    removeDevice: (uid, id) => user(uid).collection('devices').doc(id).delete(),
    deleteTest: (uid, id) => user(uid).collection('pushTests').doc(id).delete(),

    schedule: async (uid) => (await db.collection('_push').doc(uid).get()).data() || null,
    saveSchedule: (uid, data) => db.collection('_push').doc(uid).set({ ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true }),
    deleteSchedule: (uid) => db.collection('_push').doc(uid).delete(),
    dueSchedules: async (now) => docs(await db.collection('_push').where('next', '<=', now).limit(100).get()).map(({ id, ...s }) => ({ uid: id, ...s })),

    async usageState() {
      if (!usageCache || Date.now() - usageCache.at > USAGE_CACHE_MS) {
        usageCache = { at: Date.now(), state: (await db.doc('_server/usage').get()).data() || {} }
      }
      return usageCache.state
    },
    async saveUsageState(state) {
      usageCache = { at: Date.now(), state }
      await db.doc('_server/usage').set(state)
    },
  }
}
