import { describe, expect, test } from 'vitest'
import { QUOTAS, evaluateUsage, periodBounds, usageErrorNotice } from './usage.js'

// Lundi 21 décembre 2026, 12 h à Paris (3 h en Californie).
const NOW = Date.parse('2026-12-21T11:00:00Z')
const iso = (t) => new Date(t).toISOString()
const nb = (s) => s.replace(/\u202f|\u00a0/g, ' ')

describe('périodes des quotas gratuits (remise à zéro à minuit, heure du Pacifique)', () => {
  test('jour : de 9 h à 9 h, heure de Paris', () => {
    const { start, end, key } = periodBounds('day', NOW)
    expect([iso(start), iso(end), key]).toEqual(['2026-12-21T08:00:00.000Z', '2026-12-22T08:00:00.000Z', 'day:2026-12-21'])
  })
  test('avant 9 h à Paris, on est encore dans la journée de la veille', () => {
    expect(periodBounds('day', Date.parse('2026-12-21T07:00:00Z')).key).toBe('day:2026-12-20')
  })
  test('mois', () => {
    const { start, end, key } = periodBounds('month', NOW)
    expect([iso(start), iso(end), key]).toEqual(['2026-12-01T08:00:00.000Z', '2027-01-01T08:00:00.000Z', 'month:2026-12'])
  })
})

describe('evaluateUsage', () => {
  const free = Object.fromEntries(QUOTAS.map((q) => [q.id, q.free]))

  test('sous 50 % : rien', () => {
    const { notices, state } = evaluateUsage({ firestoreReads: free.firestoreReads * 0.49 }, NOW, {})
    expect(notices).toEqual([])
    expect(state.pausedUntil).toBeNull()
  })

  test('à 50 % : un avertissement, une seule fois par période', () => {
    const first = evaluateUsage({ firestoreReads: 26300 }, NOW, {})
    expect(first.notices.map((n) => nb(n.body))).toEqual([
      "Lectures Firestore : 26 300 aujourd'hui, soit 52 % du gratuit (50 000 par jour).",
    ])
    expect(first.notices[0].level).toBe('warn')
    expect(evaluateUsage({ firestoreReads: 30000 }, NOW + 3600e3, first.state).notices).toEqual([])
    // Le lendemain, nouvelle période : nouvel avertissement si on dépasse encore.
    expect(evaluateUsage({ firestoreReads: 26000 }, NOW + 86400e3, first.state).notices).toHaveLength(1)
  })

  test('à 90 % : pause jusqu’à la fin de la période, et on le dit', () => {
    const { notices, state } = evaluateUsage({ functionCalls: 1_850_000 }, NOW, {})
    expect(notices).toHaveLength(1)
    expect(notices[0].level).toBe('pause')
    expect(nb(notices[0].body)).toBe(
      'Appels des fonctions : 1 850 000 ce mois-ci, soit 92 % du gratuit. Notifications en pause jusqu’au vendredi 1 janvier à 09:00.',
    )
    expect(iso(state.pausedUntil)).toBe('2027-01-01T08:00:00.000Z')
  })

  test('la pause s’arrête d’elle-même quand la période est passée', () => {
    const paused = evaluateUsage({ firestoreWrites: 19000 }, NOW, {}).state
    expect(iso(paused.pausedUntil)).toBe('2026-12-22T08:00:00.000Z')
    expect(evaluateUsage({ firestoreWrites: 10 }, Date.parse('2026-12-22T08:30:00Z'), paused).state.pausedUntil).toBeNull()
  })

  test('temps de calcul compté en secondes de processeur', () => {
    const { notices } = evaluateUsage({ functionCpu: 95000 }, NOW, {})
    expect(nb(notices[0].body)).toBe(
      'Temps de calcul des fonctions : 95 000 secondes ce mois-ci, soit 52 % du gratuit (180 000 par mois).',
    )
  })
})

test('si la consommation ne peut pas être lue, on prévient une fois par jour', () => {
  const first = usageErrorNotice('PERMISSION_DENIED', NOW, {})
  expect(first.notice.body).toBe(
    'Je n’arrive pas à lire la consommation Firebase (PERMISSION_DENIED). Le garde-fou ne fonctionne pas.',
  )
  expect(usageErrorNotice('PERMISSION_DENIED', NOW + 3600e3, first.state).notice).toBeNull()
})
