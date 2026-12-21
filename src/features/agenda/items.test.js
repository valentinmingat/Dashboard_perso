import { describe, expect, test } from 'vitest'
import { describeDay, itemsByDay } from './items'

const data = {
  events: {
    e1: { title: 'Dentiste', date: '2026-12-22', allDay: false, start: '14:00', end: '14:30', group: 'sante' },
    e2: { title: 'Vacances', date: '2026-12-23', endDate: '2026-12-26', allDay: true, group: 'famille' },
    e3: { title: 'Café', date: '2026-12-22', allDay: false, start: '09:00', group: 'perso' },
  },
  reminders: {
    r1: { title: 'Payer le loyer', kind: 'once', date: '2026-12-22', time: '08:00' },
    r2: { title: 'Boire de l’eau', kind: 'daily', days: [] },
    r3: { title: 'Un jour', kind: 'someday' },
  },
  goals: {
    g1: { title: 'Semi-marathon', milestones: [{ id: 'm1', title: 'Courir 10 km', date: '2026-12-22', done: false }] },
    g2: { title: 'Archivé', archived: true, milestones: [{ id: 'm2', title: 'Caché', date: '2026-12-22' }] },
  },
}

describe('itemsByDay', () => {
  const days = itemsByDay(data, '2026-12-21', '2026-12-27')
  const titles = (key) => (days[key] || []).map((x) => x.title)

  test('journée sans rien : liste vide', () => {
    expect(titles('2026-12-21')).toEqual([])
  })

  test('mélange événements, rappels datés et jalons ; sans heure d’abord, puis par heure', () => {
    expect(titles('2026-12-22')).toEqual(['Courir 10 km', 'Payer le loyer', 'Café', 'Dentiste'])
  })

  test('ce qui est déjà fait passe en fin de journée', () => {
    const withDone = {
      ...data,
      reminders: {
        r4: { title: 'Arroser les plantes', kind: 'once', date: '2026-12-22', done: true },
        r5: { title: 'Appeler le garage', kind: 'once', date: '2026-12-22', time: '08:30', done: true },
      },
      goals: { g1: { title: 'Semi', milestones: [{ id: 'm1', title: 'Courir 5 km', date: '2026-12-22', done: true }] } },
    }
    const list = itemsByDay(withDone, '2026-12-22', '2026-12-22')['2026-12-22'].map((x) => x.title)
    expect(list).toEqual(['Café', 'Dentiste', 'Arroser les plantes', 'Courir 5 km', 'Appeler le garage'])
  })

  test('un événement sur plusieurs jours apparaît chaque jour', () => {
    expect(titles('2026-12-24')).toEqual(['Vacances'])
    expect(titles('2026-12-26')).toEqual(['Vacances'])
    expect(titles('2026-12-27')).toEqual([])
  })

  test('ignore les rappels quotidiens, sans échéance et les objectifs archivés', () => {
    const all = Object.values(days).flat().map((x) => x.title)
    expect(all).not.toContain('Boire de l’eau')
    expect(all).not.toContain('Un jour')
    expect(all).not.toContain('Caché')
  })
})

describe('describeDay (nom lu par les lecteurs d’écran dans la vue mois)', () => {
  test('date en toutes lettres, puis le contenu de la journée par type', () => {
    const days = itemsByDay(data, '2026-12-21', '2026-12-27')
    expect(describeDay('2026-12-22', days['2026-12-22'], '2026-12-21')).toBe('Mardi 22 décembre, 2 événements, 1 rappel, 1 jalon')
  })

  test('signale aujourd’hui et une journée vide', () => {
    expect(describeDay('2026-12-21', [], '2026-12-21')).toBe("Lundi 21 décembre, aujourd'hui, rien de prévu")
    expect(describeDay('2026-12-24', undefined, '2026-12-21')).toBe('Jeudi 24 décembre, rien de prévu')
  })
})
