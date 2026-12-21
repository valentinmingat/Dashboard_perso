import { describe, expect, test } from 'vitest'
import {
  addDays,
  addMonths,
  daysBetween,
  isoWeek,
  isoWeekday,
  monthGrid,
  relativeDay,
  startOfWeek,
  weekDays,
} from './dates'

describe('isoWeek (numéro de semaine ISO 8601)', () => {
  test.each([
    ['2026-12-21', 52],
    ['2026-01-01', 1],
    ['2026-12-28', 53],
    ['2027-01-03', 53],
    ['2027-01-04', 1],
    ['2021-01-01', 53],
    ['2024-12-30', 1],
  ])('%s est en semaine %i', (key, week) => {
    expect(isoWeek(key)).toBe(week)
  })
})

describe('semaines (lundi → dimanche)', () => {
  test.each([
    ['2026-12-24', '2026-12-21'],
    ['2026-12-27', '2026-12-21'],
    ['2026-12-21', '2026-12-21'],
  ])('la semaine de %s commence le %s', (key, monday) => {
    expect(startOfWeek(key)).toBe(monday)
  })

  test('weekDays donne les 7 jours du lundi au dimanche', () => {
    expect(weekDays('2026-12-24')).toEqual([
      '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27',
    ])
  })

  test('isoWeekday : lundi = 1, dimanche = 7', () => {
    expect(isoWeekday('2026-12-21')).toBe(1)
    expect(isoWeekday('2026-12-27')).toBe(7)
  })
})

describe('monthGrid', () => {
  const grid = monthGrid('2026-12-15')

  test('décembre 2026 tient sur 5 semaines, de la S49 à la S53', () => {
    expect(grid.map((w) => w.week)).toEqual([49, 50, 51, 52, 53])
  })

  test('la grille commence le lundi avant le 1er et finit le dimanche après le 31', () => {
    expect(grid[0].days[0]).toBe('2026-11-30')
    expect(grid.at(-1).days.at(-1)).toBe('2027-01-03')
  })
})

describe('calculs de dates', () => {
  test('addDays passe les fins de mois et d’année', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  test('addDays traverse le passage à l’heure d’été', () => {
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30')
  })

  test('addMonths garde le jour quand il existe', () => {
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
  })

  test('addMonths ramène au dernier jour du mois si besoin', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
  })

  test('daysBetween compte les jours de la première date à la seconde', () => {
    expect(daysBetween('2026-12-21', '2026-12-24')).toBe(3)
    expect(daysBetween('2026-12-24', '2026-12-21')).toBe(-3)
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })
})

describe('relativeDay', () => {
  const today = '2026-12-21'
  test.each([
    ['2026-12-21', "aujourd'hui"],
    ['2026-12-22', 'demain'],
    ['2026-12-20', 'hier'],
    ['2026-12-24', 'jeudi'],
    ['2027-01-05', '5 janv.'],
    ['2026-12-15', 'il y a 6 j'],
  ])('%s → %s', (key, label) => {
    expect(relativeDay(key, today)).toBe(label)
  })
})
