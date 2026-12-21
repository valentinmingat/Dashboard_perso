import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { isFirebaseConfigured } from '../lib/firebaseConfig'
import { DEFAULT_THEME_ID } from '../theme/palettes'
import { completeFromUrl, onAuth } from '../lib/auth'
import { clean, cloud, removeDoc, wipeCollection, writeDoc } from '../lib/cloud'
import { mergeByUpdatedAt } from '../lib/sync'
import { syncCollection } from '../lib/syncRunner'

// État local versionné : { version, settings, data: { [collection]: { [id]: doc } }, cursors, outbox }
const STORAGE_KEY = 'dashboard:v1'
// `settings` reste propre à l'appareil ; les préférences partagées sont dans data.prefs.main.
// `cursors` : repère de synchro de l'appareil (voir lib/sync.js).
// `outbox` : { [collection]: { [id]: ms } }, ce qui a changé ici sans connexion, à envoyer au retour.
const emptyState = () => ({ version: 1, settings: {}, data: {}, cursors: null, outbox: {} })

const withoutKey = (obj, key) => {
  const { [key]: _gone, ...rest } = obj || {}
  return rest
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved?.version === 1) {
      // L'ancien réglage de thème (clair / sombre / système) est remplacé par les thèmes.
      const { theme: _oldTheme, ...settings } = saved.settings || {}
      return { ...emptyState(), ...saved, settings }
    }
  } catch {
    // stockage illisible : on repart de zéro
  }
  return emptyState()
}

const StoreContext = createContext(null)

export const DEFAULT_PREFS = { theme: DEFAULT_THEME_ID, nightTheme: null, firstName: '' }

// Lecture directe (avant le premier rendu) des préférences enregistrées sur l'appareil.
export const storedPrefs = () => ({ ...DEFAULT_PREFS, ...loadState().data.prefs?.main })

export function StoreProvider({ collections, children }) {
  const [state, setState] = useState(loadState)
  // stateRef reflète toujours le dernier état, y compris entre deux rendus.
  const stateRef = useRef(state)
  const [user, setUser] = useState(isFirebaseConfigured ? undefined : null) // undefined = en cours
  // `sync.uid` indique à quel compte se rapporte l'état de synchro affiché.
  const [sync, setSync] = useState({ uid: null, status: 'local', error: null })

  const commit = useCallback((updater) => {
    const next = updater(stateRef.current)
    stateRef.current = next
    setState(next)
  }, [])

  const reportError = useCallback((e) => {
    console.error(e)
    setSync((s) => ({ ...s, status: 'error', error: e?.message || String(e) }))
  }, [])

  // Sauvegarde locale à chaque changement.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  // Connexion : retour depuis un lien e-mail, puis suivi de l'état du compte.
  useEffect(() => {
    if (!isFirebaseConfigured) return
    completeFromUrl().catch(reportError)
    return onAuth((u) => setUser(u))
  }, [reportError])

  // Synchro à la connexion, collection par collection (voir lib/syncRunner.js) :
  // seuls les changements sont relus, sauf la première fois et une fois par mois.
  const uid = user?.uid
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    const unsubs = []
    const store = { get: () => stateRef.current, commit }

    ;(async () => {
      let firstError = null
      for (const col of collections) {
        // Chaque collection a son propre try : une erreur ne bloque pas les autres.
        try {
          const stop = await syncCollection({ api: cloud, uid, col, store, onError: reportError, cancelled: () => cancelled })
          if (cancelled) stop?.()
          else if (stop) unsubs.push(stop)
        } catch (e) {
          firstError ||= e
          console.error(`Synchronisation de « ${col} » impossible`, e)
        }
        if (cancelled) return
      }
      if (firstError) setSync({ uid, status: 'error', error: firstError.message || String(firstError) })
      else setSync({ uid, status: 'synced', error: null })
    })()

    return () => {
      cancelled = true
      unsubs.forEach((u) => u())
    }
  }, [uid, collections, commit, reportError])

  // Sans compte connecté (ou avant que la connexion soit confirmée), le changement attend dans
  // `outbox` pour partir au cloud à la prochaine synchro.
  const queue = useCallback(
    (s, col, ids) => {
      if (!isFirebaseConfigured || uid) return s.outbox
      const at = Date.now()
      const waiting = { ...s.outbox?.[col] }
      ids.forEach((id) => (waiting[id] = at))
      return { ...s.outbox, [col]: waiting }
    },
    [uid],
  )

  // Écriture : local d'abord, cloud en arrière-plan. Fusion avant écriture (setDoc remplace tout).
  const put = useCallback(
    (col, id, patch) => {
      const existing = stateRef.current.data[col]?.[id] || {}
      const next = clean({ ...existing, ...patch, updatedAt: Date.now() })
      commit((s) => ({
        ...s,
        data: { ...s.data, [col]: { ...s.data[col], [id]: next } },
        outbox: queue(s, col, [id]),
      }))
      if (uid) writeDoc(uid, col, id, next).catch(reportError)
      return next
    },
    [commit, uid, reportError, queue],
  )

  const remove = useCallback(
    (col, id) => {
      commit((s) => ({ ...s, data: { ...s.data, [col]: withoutKey(s.data[col], id) }, outbox: queue(s, col, [id]) }))
      if (uid) removeDoc(uid, col, id).catch(reportError)
    },
    [commit, uid, reportError, queue],
  )

  const setSetting = useCallback(
    (key, value) => commit((s) => ({ ...s, settings: { ...s.settings, [key]: value } })),
    [commit],
  )

  const exportData = useCallback(
    () => ({
      app: 'dashboard-perso',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: stateRef.current.data,
    }),
    [],
  )

  // Import : fusion avec l'existant (le plus récent gagne), puis envoi au cloud de ce qui change.
  const importData = useCallback(
    async (file) => {
      if (file?.app !== 'dashboard-perso' || typeof file.data !== 'object') {
        throw new Error("Ce fichier n'est pas une sauvegarde du Dashboard.")
      }
      const current = stateRef.current.data
      const nextData = { ...current }
      const writes = []
      for (const [col, docs] of Object.entries(file.data)) {
        const { merged, toPush } = mergeByUpdatedAt(docs || {}, current[col] || {})
        nextData[col] = merged
        toPush.forEach((id) => writes.push([col, id, merged[id]]))
      }
      commit((s) => {
        let outbox = s.outbox
        for (const [col, id] of writes) outbox = queue({ ...s, outbox }, col, [id])
        return { ...s, data: nextData, outbox }
      })
      if (uid) await Promise.all(writes.map(([c, i, d]) => writeDoc(uid, c, i, d)))
      return writes.length
    },
    [commit, uid, queue],
  )

  // Réinitialiser : vide le local et, avec un compte, toutes ses collections cloud.
  // Sans compte, seul l'appareil est vidé : la prochaine connexion relira tout le cloud.
  const resetAll = useCallback(async () => {
    commit((s) => ({ ...s, data: {}, outbox: {}, cursors: uid ? s.cursors : null }))
    if (uid) await Promise.all(collections.map((col) => wipeCollection(uid, col)))
  }, [commit, uid, collections])

  // État de synchro affiché : « local » hors connexion, « synchro… » tant que la réconciliation tourne.
  const syncView = useMemo(() => {
    if (!uid) return sync.status === 'error' ? sync : { status: 'local', error: null }
    if (sync.uid !== uid) return { status: 'syncing', error: null }
    return sync
  }, [uid, sync])

  const value = useMemo(
    () => ({
      data: state.data,
      settings: state.settings,
      user,
      sync: syncView,
      put,
      remove,
      setSetting,
      exportData,
      importData,
      resetAll,
    }),
    [state, user, syncView, put, remove, setSetting, exportData, importData, resetAll],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore doit être utilisé dans <StoreProvider>')
  return ctx
}

// Raccourcis : les documents d'une collection (objet par id, ou liste avec l'id).
export const useCollection = (col) => useStore().data[col] || EMPTY

export function useList(col) {
  const docs = useCollection(col)
  return useMemo(() => Object.entries(docs).map(([id, doc]) => ({ ...doc, id })), [docs])
}

// Préférences partagées entre appareils (thème, prénom…).
export function usePrefs() {
  const { data, put } = useStore()
  const stored = data.prefs?.main
  const prefs = useMemo(() => ({ ...DEFAULT_PREFS, ...stored }), [stored])
  const setPrefs = useCallback((patch) => put('prefs', 'main', patch), [put])
  return [prefs, setPrefs]
}

const EMPTY = {}
