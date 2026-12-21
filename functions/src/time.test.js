import { describe, expect, test } from 'vitest'
import { addDaysKey, isoWeekdayKey, zonedParts, zonedToEpoch } from './time.js'

// Le serveur tourne en UTC : tout calcul d'heure passe par un fuseau explicite.
const PARIS = 'Europe/Paris'

describe('zonedToEpoch : heure locale → instant', () => {
  test('hiver à Paris (UTC+1)', () => {
    expect(new Date(zonedToEpoch('2026-12-21', '09:30', PARIS)).toISOString()).toBe('2026-12-21T08:30:00.000Z')
  })
  test('été à Paris (UTC+2)', () => {
    expect(new Date(zonedToEpoch('2026-07-01', '09:30', PARIS)).toISOString()).toBe('2026-07-01T07:30:00.000Z')
  })
  test('jour du passage à l’heure d’été, après le changement', () => {
    expect(new Date(zonedToEpoch('2026-03-29', '03:30', PARIS)).toISOString()).toBe('2026-03-29T01:30:00.000Z')
  })
  test('jour du passage à l’heure d’hiver, après le changement', () => {
    expect(new Date(zonedToEpoch('2026-10-25', '09:00', PARIS)).toISOString()).toBe('2026-10-25T08:00:00.000Z')
  })
  test('minuit en Californie (remise à zéro des quotas Firestore)', () => {
    expect(new Date(zonedToEpoch('2026-12-21', '00:00', 'America/Los_Angeles')).toISOString()).toBe('2026-12-21T08:00:00.000Z')
  })
})

describe('zonedParts : instant → date, heure et jour local', () => {
  test('22 h 30 UTC un dimanche = dimanche 23 h 30 à Paris', () => {
    expect(zonedParts(Date.parse('2026-12-20T22:30:00Z'), PARIS)).toEqual({ date: '2026-12-20', time: '23:30', weekday: 7 })
  })
  test('23 h 30 UTC un dimanche = lundi 00 h 30 à Paris', () => {
    expect(zonedParts(Date.parse('2026-12-20T23:30:00Z'), PARIS)).toEqual({ date: '2026-12-21', time: '00:30', weekday: 1 })
  })
})

describe('dates en texte', () => {
  test('ajouter des jours, y compris en changeant de mois et d’année', () => {
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysKey('2026-03-01', -1)).toBe('2026-02-28')
  })
  test('jour ISO : lundi = 1, dimanche = 7', () => {
    expect(isoWeekdayKey('2026-12-21')).toBe(1)
    expect(isoWeekdayKey('2026-12-27')).toBe(7)
  })
})
