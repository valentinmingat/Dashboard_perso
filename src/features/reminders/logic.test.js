import { describe, expect, test } from 'vitest'
import { isDoneOn, isScheduledOn, listFor, scheduleLabel, togglePatch } from './logic'

const TODAY = '2026-12-21' // lundi

const once = (id, date, extra = {}) => ({ id, title: id, kind: 'once', date, ...extra })
const daily = (id, days = [], extra = {}) => ({ id, title: id, kind: 'daily', days, ...extra })
const someday = (id, extra = {}) => ({ id, title: id, kind: 'someday', ...extra })

describe('isScheduledOn', () => {
  test('quotidien sans jours choisis : tous les jours', () => {
    expect(isScheduledOn(daily('a'), '2026-12-22')).toBe(true)
  })
  test('quotidien avec jours choisis : seulement ces jours', () => {
    const r = daily('a', [1, 3, 5])
    expect(isScheduledOn(r, '2026-12-21')).toBe(true)
    expect(isScheduledOn(r, '2026-12-22')).toBe(false)
  })
  test('ponctuel : seulement à sa date', () => {
    expect(isScheduledOn(once('a', TODAY), TODAY)).toBe(true)
    expect(isScheduledOn(once('a', TODAY), '2026-12-22')).toBe(false)
  })
  test('sans échéance : jamais planifié', () => {
    expect(isScheduledOn(someday('a'), TODAY)).toBe(false)
  })
})

describe('isDoneOn', () => {
  test('quotidien : coché pour un jour précis seulement', () => {
    const r = daily('a', [], { doneOn: { [TODAY]: true } })
    expect(isDoneOn(r, TODAY)).toBe(true)
    expect(isDoneOn(r, '2026-12-22')).toBe(false)
  })
  test('ponctuel : coché une fois pour toutes', () => {
    expect(isDoneOn(once('a', '2026-12-01', { done: true }), TODAY)).toBe(true)
  })
})

describe('listFor', () => {
  const all = [
    once('retard', '2026-12-19'),
    once('ce-matin', TODAY, { time: '09:00' }),
    once('ce-soir', TODAY, { time: '19:00' }),
    once('fait-hier', '2026-12-20', { done: true, doneAt: 2 }),
    once('fait-ce-jour', TODAY, { done: true, doneAt: 3 }),
    once('demain', '2026-12-22', { important: true }),
    once('apres-demain', '2026-12-23'),
    daily('chaque-jour', [], { time: '08:00' }),
    daily('mardi', [2]),
    someday('un-jour'),
    someday('fini', { done: true, doneAt: 1 }),
    someday('important', { important: true }),
  ]
  const ids = (list) => list.map((x) => x.id)

  test("aujourd'hui : en retard, puis du jour par heure, cochés à la fin", () => {
    expect(ids(listFor('today', all, TODAY))).toEqual(['retard', 'chaque-jour', 'ce-matin', 'ce-soir', 'fait-ce-jour'])
  })

  test('importants : ceux qui ne sont pas terminés', () => {
    expect(ids(listFor('important', all, TODAY))).toEqual(['demain', 'important'])
  })

  test('planifiés : ponctuels à venir, par date', () => {
    expect(ids(listFor('planned', all, TODAY))).toEqual(['demain', 'apres-demain'])
  })

  test('quotidiens : tous les récurrents', () => {
    expect(ids(listFor('daily', all, TODAY))).toEqual(['chaque-jour', 'mardi'])
  })

  test('sans échéance : non terminés, importants en tête', () => {
    expect(ids(listFor('someday', all, TODAY))).toEqual(['important', 'un-jour'])
  })

  test('terminés : ponctuels et sans échéance cochés, du plus récent au plus ancien', () => {
    expect(ids(listFor('done', all, TODAY))).toEqual(['fait-ce-jour', 'fait-hier', 'fini'])
  })
})

describe('togglePatch', () => {
  test('quotidien : coche le jour donné', () => {
    expect(togglePatch(daily('a'), TODAY)).toEqual({ doneOn: { [TODAY]: true } })
  })
  test('quotidien : décoche le jour donné', () => {
    expect(togglePatch(daily('a', [], { doneOn: { [TODAY]: true } }), TODAY)).toEqual({ doneOn: {} })
  })
  test('quotidien : oublie les jours de plus de 90 jours', () => {
    const r = daily('a', [], { doneOn: { '2026-01-01': true, '2026-12-01': true } })
    expect(togglePatch(r, TODAY)).toEqual({ doneOn: { '2026-12-01': true, [TODAY]: true } })
  })
  test('ponctuel : coche et date la fin', () => {
    const patch = togglePatch(once('a', TODAY), TODAY)
    expect(patch.done).toBe(true)
    expect(typeof patch.doneAt).toBe('number')
  })
  test('ponctuel : décoche', () => {
    expect(togglePatch(once('a', TODAY, { done: true, doneAt: 5 }), TODAY)).toEqual({ done: false, doneAt: null })
  })
})

describe('scheduleLabel', () => {
  test.each([
    [daily('a'), 'Tous les jours'],
    [daily('a', [1, 2, 3, 4, 5]), 'En semaine'],
    [daily('a', [6, 7]), 'Le week-end'],
    [daily('a', [5, 1, 3]), 'Lun, mer, ven'],
    [daily('a', [], { time: '08:00' }), 'Tous les jours à 08:00'],
    [once('a', TODAY, { time: '09:30' }), "Aujourd'hui à 09:30"],
    [once('a', '2026-12-22'), 'Demain'],
    [someday('a'), 'Sans échéance'],
  ])('%o → %s', (reminder, label) => {
    expect(scheduleLabel(reminder, TODAY)).toBe(label)
  })
})
