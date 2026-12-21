import { describe, expect, test } from 'vitest'
import { nearestGoals, nextMeals, upcomingEvents } from './logic'

describe('nearestGoals', () => {
  const goals = [
    { id: 'sans', title: 'Sans échéance', milestones: [] },
    { id: 'loin', title: 'Loin', targetDate: '2027-06-30' },
    { id: 'proche', title: 'Proche', targetDate: '2027-03-31' },
    { id: 'atteint', title: 'Atteint', targetDate: '2027-01-15', achieved: true },
    { id: 'archive', title: 'Archivé', targetDate: '2027-01-10', archived: true },
    { id: 'moyen', title: 'Moyen', targetDate: '2027-04-12' },
  ]
  const ids = (list) => list.map((g) => g.id)

  test('les deux échéances les plus proches ; ni sans échéance, ni atteint, ni archivé', () => {
    expect(ids(nearestGoals(goals))).toEqual(['proche', 'moyen'])
  })

  test('une échéance dépassée passe devant', () => {
    expect(ids(nearestGoals([...goals, { id: 'retard', title: 'En retard', targetDate: '2026-12-01' }]))).toEqual([
      'retard',
      'proche',
    ])
  })

  test('aucun objectif avec échéance : rien', () => {
    expect(nearestGoals([goals[0], goals[3], goals[4]])).toEqual([])
  })
})

describe('upcomingEvents', () => {
  const today = '2026-12-21'
  const events = {
    jour: { title: "Point d'équipe", date: '2026-12-21', start: '09:30', end: '10:30' },
    kine: { title: 'Kiné', date: '2026-12-22', allDay: false, start: '18:00', end: '18:45', group: 'sante' },
    course: { title: 'Course', date: '2026-12-22', start: '07:15', end: '08:00', group: 'loisirs' },
    noel: { title: 'Noël', date: '2026-12-25', allDay: true, group: 'famille' },
    weekend: { title: 'Week-end', date: '2026-12-26', endDate: '2026-12-27', allDay: true },
    loin: { title: 'Dentiste', date: '2026-12-30', start: '10:00' },
    passe: { title: 'Passé', date: '2026-12-18', start: '10:00' },
    encours: { title: 'Vacances', date: '2026-12-20', endDate: '2026-12-24', allDay: true },
  }
  const titles = (list) => list.map((e) => e.title)

  test('les trois prochains, à partir de demain, dans l’ordre', () => {
    expect(titles(upcomingEvents(events, today))).toEqual(['Course', 'Kiné', 'Noël'])
  })

  test('sept jours glissants : ni aujourd’hui, ni ce qui a déjà commencé, ni au-delà', () => {
    expect(titles(upcomingEvents(events, today, 10))).toEqual(['Course', 'Kiné', 'Noël', 'Week-end'])
  })

  test('le septième jour compte, le huitième non', () => {
    const edge = { j7: { title: 'J+7', date: '2026-12-28', allDay: true }, j8: { title: 'J+8', date: '2026-12-29', allDay: true } }
    expect(titles(upcomingEvents(edge, today))).toEqual(['J+7'])
  })

  test('dans une même journée : sans heure d’abord, puis par heure', () => {
    const day = {
      b: { title: 'Soir', date: '2026-12-23', start: '20:00' },
      a: { title: 'Matin', date: '2026-12-23', start: '08:00' },
      c: { title: 'Journée', date: '2026-12-23', allDay: true },
    }
    expect(titles(upcomingEvents(day, today))).toEqual(['Journée', 'Matin', 'Soir'])
  })

  test('de quoi afficher et ouvrir chaque événement', () => {
    const [course] = upcomingEvents(events, today)
    expect(course).toEqual({
      type: 'event',
      id: 'course',
      title: 'Course',
      date: '2026-12-22',
      time: '07:15',
      end: '08:00',
      group: 'loisirs',
      multiDay: false,
    })
    const weekend = upcomingEvents(events, today, 10).at(-1)
    expect(weekend).toMatchObject({ id: 'weekend', time: null, end: null, multiDay: true })
  })

  test('aucun événement : rien', () => {
    expect(upcomingEvents(undefined, today)).toEqual([])
  })
})

describe('nextMeals', () => {
  const today = '2026-12-21'
  const meals = {
    '2026-12-21': { midi: [{ text: 'Lentilles' }], soir: [{ text: 'Potimarron' }, { text: 'Quiche' }] },
    '2026-12-22': { midi: [{ text: 'Restes' }] },
  }
  const labels = (list) => list.map((m) => m.label)

  test('le matin : ce midi et ce soir', () => {
    const list = nextMeals(meals, today, '09:00')
    expect(labels(list)).toEqual(['Ce midi', 'Ce soir'])
    expect(list.map((m) => m.dishes.length)).toEqual([1, 2])
  })

  test('jusqu’à 14 h le déjeuner reste le prochain repas, ensuite ce soir et demain midi', () => {
    expect(labels(nextMeals(meals, today, '13:59'))).toEqual(['Ce midi', 'Ce soir'])
    expect(labels(nextMeals(meals, today, '14:00'))).toEqual(['Ce soir', 'Demain midi'])
  })

  test('à partir de 21 h : demain midi et demain soir, même sans plat prévu', () => {
    const list = nextMeals(meals, today, '21:00')
    expect(labels(list)).toEqual(['Demain midi', 'Demain soir'])
    expect(list[1]).toEqual({ date: '2026-12-22', slot: 'soir', label: 'Demain soir', dishes: [] })
  })

  test('au-delà de demain : le jour de la semaine', () => {
    expect(nextMeals(meals, today, '22:00', 3).at(-1).label).toBe('Mercredi midi')
  })

  test('aucun repas enregistré : les créneaux à venir, vides', () => {
    expect(nextMeals(undefined, today, '09:00').map((m) => m.dishes)).toEqual([[], []])
  })
})
