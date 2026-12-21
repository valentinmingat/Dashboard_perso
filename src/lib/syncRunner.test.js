import { describe, expect, test } from 'vitest'
import { syncCollection } from './syncRunner'

// Faux cloud en mémoire, qui se comporte comme cloudCore.js : chaque écriture reçoit
// une heure serveur (`syncedAt`), les abonnements reçoivent ce qui change après `since`.
function fakeCloud() {
  let clock = 1_000_000
  const docs = {} // id → { data, syncedAt }
  const watchers = []
  const reads = { count: 0 }
  const tick = () => (clock += 5000)
  const notify = (id) => {
    for (const w of watchers) {
      if (docs[id].syncedAt > w.since) {
        reads.count++
        w.onChanges([{ id, type: 'modified', data: docs[id].data }], docs[id].syncedAt)
      }
    }
  }
  const api = {
    async writeDoc(_uid, _col, id, data) {
      docs[id] = { data: structuredClone(data), syncedAt: tick() }
      notify(id)
    },
    removeDoc: (uid, col, id, at = Date.now()) => api.writeDoc(uid, col, id, { deleted: true, updatedAt: at }),
    async fetchCollection() {
      const out = {}
      const unstamped = []
      let since
      for (const [id, d] of Object.entries(docs)) {
        reads.count++
        out[id] = d.data
        if (d.syncedAt == null) unstamped.push(id)
        else since = Math.max(since ?? d.syncedAt, d.syncedAt)
      }
      return { docs: out, since, unstamped, fromServer: true }
    },
    async fetchDocs(_uid, _col, ids) {
      const out = {}
      for (const id of ids) {
        reads.count++
        if (docs[id]) out[id] = docs[id].data
      }
      return out
    },
    async stampDocs(_uid, _col, ids) {
      for (const id of ids) {
        docs[id].syncedAt = tick()
        notify(id)
      }
    },
    watchChanges(_uid, _col, since, onChanges) {
      const watcher = { since, onChanges }
      const initial = Object.entries(docs).filter(([, d]) => d.syncedAt > since)
      reads.count += Math.max(1, initial.length)
      if (initial.length) {
        onChanges(
          initial.map(([id, d]) => ({ id, type: 'added', data: d.data })),
          Math.max(...initial.map(([, d]) => d.syncedAt)),
        )
      }
      watchers.push(watcher)
      return () => watchers.splice(watchers.indexOf(watcher), 1)
    },
  }
  return { api, docs, reads, legacy: (id, data) => (docs[id] = { data, syncedAt: undefined }), now: () => clock }
}

function device(saved = { data: {}, cursors: null, outbox: {} }) {
  let state = structuredClone(saved)
  return {
    store: { get: () => state, commit: (fn) => (state = fn(state)) },
    get state() {
      return state
    },
  }
}

const run = (cloud, dev, now = cloud.now()) =>
  syncCollection({ api: cloud.api, uid: 'alice', col: 'recipes', store: dev.store, onError: (e) => { throw e }, now: () => now })

describe('syncCollection', () => {
  test('première synchro : tout est relu, le local part au cloud, les anciens documents reçoivent une heure serveur', async () => {
    const cloud = fakeCloud()
    cloud.legacy('r1', { title: 'Tarte', updatedAt: 1 })
    const dev = device({ data: { recipes: { r2: { title: 'Soupe', updatedAt: 2 } } }, cursors: null, outbox: {} })
    await run(cloud, dev)
    expect(dev.state.data.recipes).toEqual({ r1: { title: 'Tarte', updatedAt: 1 }, r2: { title: 'Soupe', updatedAt: 2 } })
    expect(cloud.docs.r2.data).toEqual({ title: 'Soupe', updatedAt: 2 })
    expect(cloud.docs.r1.syncedAt).toBeGreaterThan(0)
    expect(dev.state.cursors.uid).toBe('alice')
  })

  test('ouverture suivante : seuls les changements sont relus', async () => {
    const cloud = fakeCloud()
    for (let i = 0; i < 50; i++) await cloud.api.writeDoc('alice', 'recipes', `r${i}`, { title: `Recette ${i}`, updatedAt: i })
    const dev = device()
    const stop = await run(cloud, dev)
    stop()
    expect(Object.keys(dev.state.data.recipes)).toHaveLength(50)

    await cloud.api.writeDoc('alice', 'recipes', 'r7', { title: 'Recette 7 modifiée', updatedAt: 100 }) // depuis un autre appareil
    await cloud.api.removeDoc('alice', 'recipes', 'r8', 101)
    cloud.reads.count = 0
    await run(cloud, dev)
    expect(cloud.reads.count).toBeLessThanOrEqual(3)
    expect(dev.state.data.recipes.r7.title).toBe('Recette 7 modifiée')
    expect(dev.state.data.recipes.r8).toBeUndefined()
    expect(Object.keys(dev.state.data.recipes)).toHaveLength(49)
  })

  test('les changements faits hors connexion partent au retour, suppressions comprises', async () => {
    const cloud = fakeCloud()
    await cloud.api.writeDoc('alice', 'recipes', 'a', { title: 'A', updatedAt: 1 })
    await cloud.api.writeDoc('alice', 'recipes', 'b', { title: 'B', updatedAt: 1 })
    const dev = device()
    ;(await run(cloud, dev))()

    // Hors connexion : « a » modifiée, « b » supprimée.
    dev.store.commit((s) => ({
      ...s,
      data: { recipes: { a: { title: 'A modifiée', updatedAt: 5 } } },
      outbox: { recipes: { a: 5, b: 6 } },
    }))
    await run(cloud, dev)
    expect(cloud.docs.a.data).toEqual({ title: 'A modifiée', updatedAt: 5 })
    expect(cloud.docs.b.data).toEqual({ deleted: true, updatedAt: 6 })
    expect(dev.state.outbox.recipes).toBeUndefined()
    expect(dev.state.data.recipes).toEqual({ a: { title: 'A modifiée', updatedAt: 5 } })
  })

  test('hors connexion, une version plus récente ailleurs l’emporte', async () => {
    const cloud = fakeCloud()
    await cloud.api.writeDoc('alice', 'recipes', 'a', { title: 'A', updatedAt: 1 })
    const dev = device()
    ;(await run(cloud, dev))()
    dev.store.commit((s) => ({ ...s, data: { recipes: { a: { title: 'A ici', updatedAt: 5 } } }, outbox: { recipes: { a: 5 } } }))
    await cloud.api.writeDoc('alice', 'recipes', 'a', { title: 'A ailleurs', updatedAt: 9 })
    await run(cloud, dev)
    expect(cloud.docs.a.data.title).toBe('A ailleurs')
    expect(dev.state.data.recipes.a.title).toBe('A ailleurs')
  })

  test('en direct : un changement venu d’un autre appareil arrive et fait avancer le repère', async () => {
    const cloud = fakeCloud()
    const dev = device()
    await run(cloud, dev)
    const before = dev.state.cursors.at.recipes
    await cloud.api.writeDoc('alice', 'recipes', 'n', { title: 'Nouvelle', updatedAt: 3 })
    expect(dev.state.data.recipes.n.title).toBe('Nouvelle')
    expect(dev.state.cursors.at.recipes).toBeGreaterThan(before)
  })

  test('un autre compte : tout est relu', async () => {
    const cloud = fakeCloud()
    await cloud.api.writeDoc('alice', 'recipes', 'a', { title: 'A', updatedAt: 1 })
    const dev = device({ data: {}, cursors: { uid: 'bob', at: { recipes: cloud.now() }, checkedAt: { recipes: cloud.now() } }, outbox: {} })
    await run(cloud, dev)
    expect(dev.state.data.recipes.a.title).toBe('A')
    expect(dev.state.cursors.uid).toBe('alice')
  })
})
