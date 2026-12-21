import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { isFirebaseConfigured } from '../lib/firebaseConfig'
import { DEFAULT_THEME_ID } from '../theme/palettes'
import { completeFromUrl, onAuth } from '../lib/auth'
import {
  clean,
  fetchCollection,
  mergeByUpdatedAt,
  removeDoc,
  watchCollection,
  wipeCollection,
  writeDoc,
} from '../lib/cloud'

// État local versionné : { version, settings, data: { [collection]: { [id]: doc } } }
const STORAGE_KEY = 'dashboard:v1'
// `settings` reste propre à l'appareil ; les préférences partagées sont dans data.prefs.main.
const emptyState = () => ({ version: 1, settings: {}, data: {} })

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

  const setCollection = useCallback(
    (col, docs) => commit((s) => ({ ...s, data: { ...s.data, [col]: docs } })),
    [commit],
  )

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

  // Réconciliation local ↔ cloud une fois par connexion, puis abonnements temps réel.
  const uid = user?.uid
  useEffect(() => {
    if (!uid) return
    let cancelled = false
    const unsubs = []
    // Lire le local AVANT le premier await, sinon les abonnements l'écrasent.
    const localData = stateRef.current.data

    ;(async () => {
      let firstError = null
      for (const col of collections) {
        // Chaque collection a son propre try : une erreur ne bloque pas les autres.
        try {
          const cloud = await fetchCollection(uid, col)
          const { merged, toPush } = mergeByUpdatedAt(localData[col] || {}, cloud)
          await Promise.all(toPush.map((id) => writeDoc(uid, col, id, merged[id])))
          if (cancelled) return
          setCollection(col, merged)
          unsubs.push(
            watchCollection(uid, col, (docs) => setCollection(col, docs), (e) => reportError(e)),
          )
        } catch (e) {
          firstError ||= e
          console.error(`Synchronisation de « ${col} » impossible`, e)
        }
      }
      if (cancelled) return
      if (firstError) setSync({ uid, status: 'error', error: firstError.message || String(firstError) })
      else setSync({ uid, status: 'synced', error: null })
    })()

    return () => {
      cancelled = true
      unsubs.forEach((u) => u())
    }
  }, [uid, collections, setCollection, reportError])

  // Écriture : local d'abord, cloud en arrière-plan. Fusion avant écriture (setDoc remplace tout).
  const put = useCallback(
    (col, id, patch) => {
      const existing = stateRef.current.data[col]?.[id] || {}
      const next = clean({ ...existing, ...patch, updatedAt: Date.now() })
      commit((s) => ({ ...s, data: { ...s.data, [col]: { ...s.data[col], [id]: next } } }))
      if (uid) writeDoc(uid, col, id, next).catch(reportError)
      return next
    },
    [commit, uid, reportError],
  )

  const remove = useCallback(
    (col, id) => {
      commit((s) => {
        const docs = { ...s.data[col] }
        delete docs[id]
        return { ...s, data: { ...s.data, [col]: docs } }
      })
      if (uid) removeDoc(uid, col, id).catch(reportError)
    },
    [commit, uid, reportError],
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
      commit((s) => ({ ...s, data: nextData }))
      if (uid) await Promise.all(writes.map(([c, i, d]) => writeDoc(uid, c, i, d)))
      return writes.length
    },
    [commit, uid],
  )

  // Réinitialiser : vide le local et toutes les collections cloud du compte.
  const resetAll = useCallback(async () => {
    commit((s) => ({ ...s, data: {} }))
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
