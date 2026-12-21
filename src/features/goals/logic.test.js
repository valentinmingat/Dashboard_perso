import { describe, expect, test } from 'vitest'
import {
  achievePatch,
  deadlineLabel,
  deadlineShort,
  nextMilestone,
  nextStep,
  nextStepLine,
  progress,
  sortedMilestones,
} from './logic'

const m = (id, date, done = false) => ({ id, title: id, date, done })

describe('progress : les jalons, puis l’objectif lui-même', () => {
  test('part des étapes franchies, l’objectif comptant pour la dernière', () => {
    expect(progress({ milestones: [m('a', null, true), m('b', null, true), m('c'), m('d')] })).toBe(0.4)
  })
  test('tous les jalons franchis : la barre n’est pas pleine tant que l’objectif n’est pas atteint', () => {
    expect(progress({ milestones: [m('a', null, true), m('b', null, true), m('c', null, true)] })).toBe(0.75)
  })
  test('objectif atteint : barre pleine, même avec des jalons restants', () => {
    expect(progress({ achieved: true, milestones: [m('a', null, true), m('b')] })).toBe(1)
  })
  test('sans jalon : 0, ou 1 une fois atteint', () => {
    expect(progress({ milestones: [] })).toBe(0)
    expect(progress({})).toBe(0)
    expect(progress({ achieved: true })).toBe(1)
  })
})

describe('sortedMilestones', () => {
  test('par date, les jalons sans date à la fin dans leur ordre', () => {
    const goal = { milestones: [m('sans-1'), m('mars', '2027-03-01'), m('sans-2'), m('janv', '2027-01-15')] }
    expect(sortedMilestones(goal).map((x) => x.id)).toEqual(['janv', 'mars', 'sans-1', 'sans-2'])
  })
})

describe('nextMilestone', () => {
  test('le premier jalon non atteint dans l’ordre', () => {
    const goal = { milestones: [m('mars', '2027-03-01'), m('janv', '2027-01-15', true), m('fev', '2027-02-01')] }
    expect(nextMilestone(goal).id).toBe('fev')
  })
  test('aucun si tout est atteint', () => {
    expect(nextMilestone({ milestones: [m('a', null, true)] })).toBeNull()
  })
})

describe('nextStep : ce qu’il reste à faire', () => {
  test('le prochain jalon', () => {
    const goal = { title: 'Courir un semi', milestones: [m('5 km', '2027-01-10', true), m('10 km', '2027-02-01')] }
    expect(nextStep(goal)).toEqual({ label: 'Prochain jalon', title: '10 km', date: '2027-02-01' })
  })
  test('après le dernier jalon : l’objectif lui-même, avec son échéance', () => {
    const goal = { title: 'Courir un semi', targetDate: '2027-04-12', milestones: [m('5 km', null, true)] }
    expect(nextStep(goal)).toEqual({ label: 'Prochaine étape', title: 'Courir un semi', date: '2027-04-12' })
  })
  test('sans jalon ni échéance : l’objectif', () => {
    expect(nextStep({ title: 'Lire Proust', milestones: [] })).toEqual({ label: 'Prochaine étape', title: 'Lire Proust', date: null })
  })
  test('objectif atteint : plus rien', () => {
    expect(nextStep({ title: 'Lire Proust', achieved: true, milestones: [m('a')] })).toBeNull()
  })
})

describe('achievePatch : valider ou annuler l’objectif', () => {
  test('valider retient le jour', () => {
    expect(achievePatch({ achieved: false }, '2026-12-21')).toEqual({ achieved: true, achievedOn: '2026-12-21' })
  })
  test('annuler efface le jour (null, Firestore refuse undefined)', () => {
    expect(achievePatch({ achieved: true, achievedOn: '2026-12-20' }, '2026-12-21')).toEqual({ achieved: false, achievedOn: null })
  })
})

describe('deadlineLabel', () => {
  const today = '2026-12-21'
  test('échéance à venir, du jour, dépassée, absente', () => {
    expect(deadlineLabel({ targetDate: '2026-12-31' }, today)).toBe('Pour le 31 décembre 2026, dans 10 jours')
    expect(deadlineLabel({ targetDate: today }, today)).toBe("Échéance aujourd'hui")
    expect(deadlineLabel({ targetDate: '2026-12-20' }, today)).toBe('Échéance dépassée depuis 1 jour')
    expect(deadlineLabel({}, today)).toBe("Pas d'échéance")
  })
  test('objectif atteint : le jour où il l’a été', () => {
    expect(deadlineLabel({ achieved: true, achievedOn: '2026-12-21', targetDate: '2026-12-01' }, today)).toBe(
      'Objectif atteint le 21 décembre 2026',
    )
    expect(deadlineLabel({ achieved: true }, today)).toBe('Objectif atteint')
  })
})

describe('deadlineShort : l’échéance quand sa date est déjà sous le drapeau de la frise', () => {
  const today = '2026-12-21'
  test('les jours qui restent, sans la date', () => {
    expect(deadlineShort({ targetDate: '2027-03-31' }, today)).toBe('Échéance dans 100 jours')
    expect(deadlineShort({ targetDate: '2026-12-22' }, today)).toBe('Échéance demain')
  })
  test('du jour, dépassée, absente ou atteinte : comme la version longue', () => {
    expect(deadlineShort({ targetDate: today }, today)).toBe("Échéance aujourd'hui")
    expect(deadlineShort({ targetDate: '2026-12-18' }, today)).toBe('Échéance dépassée depuis 3 jours')
    expect(deadlineShort({}, today)).toBe("Pas d'échéance")
    expect(deadlineShort({ achieved: true, targetDate: '2027-03-31' }, today)).toBe('Objectif atteint')
  })
})

describe('nextStepLine : la ligne sous la barre de progression', () => {
  const today = '2026-12-21'
  test('prochain jalon, puis l’intitulé de l’objectif, puis le jour où il est atteint', () => {
    const goal = { title: 'Rénover la salle de bain', milestones: [m('Travaux')] }
    expect(nextStepLine(goal, today)).toBe('Prochain jalon : Travaux')
    const allDone = { ...goal, milestones: [m('Travaux', null, true)] }
    expect(nextStepLine(allDone, today)).toBe('Prochaine étape : Rénover la salle de bain')
    expect(nextStepLine({ ...allDone, achieved: true, achievedOn: today }, today)).toBe('Objectif atteint le 21 décembre 2026')
  })
})

