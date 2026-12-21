import { describe, expect, test } from 'vitest'
import { FULL_SYNC_EVERY, applyChanges, mergeByUpdatedAt, pendingLocal, recordSync, syncSince } from './sync'

const DAY = 86400e3

describe('mergeByUpdatedAt : fusion local / cloud', () => {
  test('la version la plus récente gagne ; ce qui n’existe qu’en local part au cloud', () => {
    const local = { a: { t: 'local', updatedAt: 5 }, b: { t: 'local', updatedAt: 1 }, c: { t: 'local seul', updatedAt: 1 } }
    const cloud = { a: { t: 'cloud', updatedAt: 3 }, b: { t: 'cloud', updatedAt: 2 }, d: { t: 'cloud seul', updatedAt: 1 } }
    const { merged, toPush } = mergeByUpdatedAt(local, cloud)
    expect(merged).toEqual({ a: local.a, b: cloud.b, c: local.c, d: cloud.d })
    expect(toPush.sort()).toEqual(['a', 'c'])
  })

  test('supprimé sur un autre appareil : la copie locale plus ancienne disparaît (pas de résurrection)', () => {
    const { merged, toPush } = mergeByUpdatedAt({ a: { t: 'vieux', updatedAt: 1 } }, { a: { deleted: true, updatedAt: 2 } })
    expect(merged).toEqual({})
    expect(toPush).toEqual([])
  })

  test('modifié ici après la suppression ailleurs : la modification l’emporte', () => {
    const { merged, toPush } = mergeByUpdatedAt({ a: { t: 'neuf', updatedAt: 3 } }, { a: { deleted: true, updatedAt: 2 } })
    expect(merged).toEqual({ a: { t: 'neuf', updatedAt: 3 } })
    expect(toPush).toEqual(['a'])
  })

  test('une marque de suppression seule dans le cloud n’apparaît pas', () => {
    expect(mergeByUpdatedAt({}, { a: { deleted: true, updatedAt: 2 } }).merged).toEqual({})
  })

  test('supprimé ici hors connexion : la suppression part au cloud si elle est plus récente', () => {
    const local = { a: { deleted: true, updatedAt: 5 }, b: { deleted: true, updatedAt: 1 } }
    const cloud = { a: { t: 'A', updatedAt: 3 }, b: { t: 'B modifié ailleurs', updatedAt: 4 } }
    const { merged, toPush } = mergeByUpdatedAt(local, cloud)
    expect(merged).toEqual({ b: cloud.b })
    expect(toPush).toEqual(['a'])
  })
})

describe('pendingLocal : changements faits hors connexion', () => {
  test('ajoute une marque de suppression pour ce qui a disparu, garde le reste tel quel', () => {
    const docs = { a: { t: 'A', updatedAt: 3 } }
    expect(pendingLocal(docs, { a: 3, b: 7 })).toEqual({ a: docs.a, b: { deleted: true, updatedAt: 7 } })
  })
  test('rien en attente', () => {
    expect(pendingLocal({ a: { t: 'A' } }, undefined)).toEqual({})
  })
  test('toute la collection, avec les suppressions en attente', () => {
    expect(pendingLocal({ a: { t: 'A' } }, { b: 2 }, { all: true })).toEqual({ a: { t: 'A' }, b: { deleted: true, updatedAt: 2 } })
  })
})

describe('applyChanges : changements reçus du cloud', () => {
  const docs = { a: { t: 'A' }, b: { t: 'B' } }
  test('ajout et modification', () => {
    expect(applyChanges(docs, [{ id: 'c', type: 'added', data: { t: 'C' } }, { id: 'a', type: 'modified', data: { t: 'A2' } }])).toEqual({
      a: { t: 'A2' },
      b: { t: 'B' },
      c: { t: 'C' },
    })
  })
  test('marque de suppression ou document retiré', () => {
    expect(applyChanges(docs, [{ id: 'a', type: 'modified', data: { deleted: true } }, { id: 'b', type: 'removed' }])).toEqual({})
  })
  test('ne modifie pas l’original', () => {
    applyChanges(docs, [{ id: 'a', type: 'removed' }])
    expect(docs.a).toEqual({ t: 'A' })
  })
})

describe('syncSince : synchronisation complète ou seulement les changements', () => {
  const now = Date.parse('2026-12-21T10:00:00Z')
  const state = recordSync(undefined, 'alice', 'recipes', { since: now - 3600e3, full: true, now: now - 3600e3 })

  test('jamais synchronisé, ou autre compte : tout relire', () => {
    expect(syncSince(undefined, 'alice', 'recipes', now)).toBeNull()
    expect(syncSince(state, 'bob', 'recipes', now)).toBeNull()
    expect(syncSince(state, 'alice', 'events', now)).toBeNull()
  })
  test('déjà synchronisé : seulement ce qui a changé depuis', () => {
    expect(syncSince(state, 'alice', 'recipes', now)).toBe(now - 3600e3)
  })
  test('une relecture complète par mois, par sécurité', () => {
    expect(syncSince(state, 'alice', 'recipes', now - 3600e3 + FULL_SYNC_EVERY + DAY)).toBeNull()
  })
  test('les changements font avancer le repère, jamais reculer', () => {
    const later = recordSync(state, 'alice', 'recipes', { since: now, now })
    expect(syncSince(later, 'alice', 'recipes', now)).toBe(now)
    const older = recordSync(later, 'alice', 'recipes', { since: now - 5 * 3600e3, now })
    expect(syncSince(older, 'alice', 'recipes', now)).toBe(now)
  })
  test('un autre compte repart de zéro', () => {
    const bob = recordSync(state, 'bob', 'recipes', { since: now, full: true, now })
    expect(syncSince(bob, 'alice', 'recipes', now)).toBeNull()
  })
})
