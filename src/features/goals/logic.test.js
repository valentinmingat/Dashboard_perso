import { describe, expect, test } from 'vitest'
import { nextMilestone, progress, sortedMilestones } from './logic'

const m = (id, date, done = false) => ({ id, title: id, date, done })

describe('progress', () => {
  test('part des jalons atteints', () => {
    expect(progress({ milestones: [m('a', null, true), m('b', null, true), m('c'), m('d')] })).toBe(0.5)
  })
  test('sans jalon : 0', () => {
    expect(progress({ milestones: [] })).toBe(0)
    expect(progress({})).toBe(0)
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
