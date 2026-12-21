import { describe, expect, test } from 'vitest'
import { isScheduledOn as clientIsScheduledOn } from '../../src/features/reminders/logic.js'
import { buildSchedule, dueItems, isScheduledOn, nextWake } from './schedule.js'

// Lundi 21 décembre 2026, 9 h à Paris.
const NOW = Date.parse('2026-12-21T08:00:00Z')
const iso = (t) => new Date(t).toISOString()

const data = {
  events: [
    { id: 'e1', title: "Point d'équipe", date: '2026-12-21', allDay: false, start: '09:30', end: '10:30' },
    { id: 'e2', title: 'Noël en famille', date: '2026-12-21', allDay: true },
    { id: 'e3', title: 'Déjà passé', date: '2026-12-21', allDay: false, start: '08:30', end: '09:00' },
    { id: 'e4', title: 'Course à pied', date: '2026-12-23', allDay: false, start: '07:00', end: null },
    { id: 'e5', title: 'Trop loin', date: '2026-12-24', allDay: false, start: '07:00' },
  ],
  reminders: [
    { id: 'r1', title: 'Appeler le garage', kind: 'once', date: '2026-12-21', time: '14:00' },
    { id: 'r2', title: 'Déjà fait', kind: 'once', date: '2026-12-21', time: '15:00', done: true },
    { id: 'r3', title: 'Prendre les vitamines', kind: 'daily', days: [], time: '07:30' },
    { id: 'r4', title: 'Étirements', kind: 'daily', days: [1, 3, 5], time: '18:00', important: true, doneOn: { '2026-12-21': true } },
    { id: 'r5', title: 'Sans heure', kind: 'once', date: '2026-12-21' },
    { id: 'r6', title: 'Un jour', kind: 'someday' },
    { id: 'r7', title: 'Payer le loyer', kind: 'once', date: '2026-12-22', time: '08:00', important: true },
  ],
  prefs: {},
}

describe('buildSchedule', () => {
  const schedule = buildSchedule(data, NOW)
  const summary = schedule.items.map((i) => [i.title, iso(i.at), i.body])

  test('rappels à l’heure, événements 10 minutes avant ; rien sans heure, ni fait, ni passé, ni trop loin', () => {
    expect(summary).toEqual([
      ["Point d'équipe", '2026-12-21T08:20:00.000Z', 'Dans 10 minutes, de 09:30 à 10:30'],
      ['Appeler le garage', '2026-12-21T13:00:00.000Z', 'Rappel à 14:00'],
      ['Prendre les vitamines', '2026-12-22T06:30:00.000Z', 'Rappel à 07:30'],
      ['Payer le loyer', '2026-12-22T07:00:00.000Z', 'Rappel important à 08:00'],
      ['Course à pied', '2026-12-23T05:50:00.000Z', 'Dans 10 minutes, à 07:00'],
    ])
  })

  test('chaque notification ouvre la bonne page et porte une étiquette unique', () => {
    expect(schedule.items[0]).toMatchObject({ url: '#/agenda?vue=jour&date=2026-12-21', tag: 'event-e1-2026-12-21' })
    expect(schedule.items[2]).toMatchObject({ url: '#/rappels?ouvrir=r3', tag: 'reminder-r3-2026-12-22' })
  })

  test('rien pour ce qui est marqué comme supprimé', () => {
    const deleted = buildSchedule(
      {
        events: data.events.map((e) => ({ ...e, deleted: true })),
        reminders: data.reminders.map((r) => ({ ...r, deleted: true })),
        prefs: {},
      },
      NOW,
    )
    expect(deleted.items).toEqual([])
  })

  test('recalcul prévu la nuit suivante, à 00 h 01', () => {
    expect(iso(schedule.rebuildAt)).toBe('2026-12-21T23:01:00.000Z')
  })

  test('délai réglable, « maintenant » et « 1 heure »', () => {
    const at0 = buildSchedule({ ...data, prefs: { notify: { eventLead: 0 } } }, NOW).items[0]
    expect([iso(at0.at), at0.body]).toEqual(['2026-12-21T08:30:00.000Z', 'Maintenant, de 09:30 à 10:30'])
    const at60 = buildSchedule({ ...data, prefs: { notify: { eventLead: 60 } } }, NOW).items.find((i) => i.tag.startsWith('event-e4'))
    expect(at60.body).toBe('Dans 1 heure, à 07:00')
  })

  test('événements ou rappels désactivés', () => {
    const noEvents = buildSchedule({ ...data, prefs: { notify: { eventLead: null } } }, NOW).items
    expect(noEvents.every((i) => i.tag.startsWith('reminder-'))).toBe(true)
    const noReminders = buildSchedule({ ...data, prefs: { notify: { reminders: false } } }, NOW).items
    expect(noReminders.every((i) => i.tag.startsWith('event-'))).toBe(true)
  })

  test('fuseau de l’utilisateur respecté', () => {
    const ny = buildSchedule({ ...data, prefs: { timeZone: 'America/New_York' } }, NOW)
    expect(iso(ny.items.find((i) => i.tag === 'reminder-r1-2026-12-21').at)).toBe('2026-12-21T19:00:00.000Z')
  })
})

describe('envoi : ce qui est dû, et le prochain réveil', () => {
  const schedule = buildSchedule(data, NOW)

  test('on envoie ce qui est arrivé depuis le dernier passage', () => {
    const due = dueItems(schedule, Date.parse('2026-12-21T08:20:30Z'), Date.parse('2026-12-21T08:19:30Z'))
    expect(due.map((i) => i.tag)).toEqual(['event-e1-2026-12-21'])
  })

  test('rien n’est envoyé deux fois', () => {
    expect(dueItems(schedule, Date.parse('2026-12-21T08:21:30Z'), Date.parse('2026-12-21T08:20:30Z'))).toEqual([])
  })

  test('après une panne, on n’envoie pas ce qui a plus de 15 minutes de retard', () => {
    expect(dueItems(schedule, Date.parse('2026-12-21T08:40:00Z'), Date.parse('2026-12-21T07:00:00Z'))).toEqual([])
  })

  test('prochain réveil : la prochaine notification, ou le recalcul de la nuit', () => {
    expect(iso(nextWake(schedule, Date.parse('2026-12-21T08:20:30Z')))).toBe('2026-12-21T13:00:00.000Z')
    expect(iso(nextWake(schedule, Date.parse('2026-12-21T22:00:00Z')))).toBe('2026-12-21T23:01:00.000Z')
  })
})

test('les rappels quotidiens suivent la même règle que dans l’app', () => {
  const cases = [
    { kind: 'daily', days: [] },
    { kind: 'daily', days: [1, 3, 5] },
    { kind: 'daily', days: [6, 7] },
    { kind: 'once', date: '2026-12-23' },
    { kind: 'someday' },
  ]
  for (const r of cases) {
    for (let d = 21; d <= 27; d++) {
      const key = `2026-12-${d}`
      expect(isScheduledOn(r, key), `${JSON.stringify(r)} le ${key}`).toBe(clientIsScheduledOn(r, key))
    }
  }
})
