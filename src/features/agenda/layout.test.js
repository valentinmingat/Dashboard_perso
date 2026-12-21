import { describe, expect, test } from 'vitest'
import { layoutTimed } from './layout'

const ev = (id, time, end = null) => ({ id, time, end })
const lanes = (items) => layoutTimed(items).map((x) => [x.id, x.lane, x.lanes])

describe('layoutTimed', () => {
  test('les événements qui se chevauchent sont placés côte à côte', () => {
    expect(lanes([ev('a', '09:00', '10:00'), ev('b', '09:30', '10:30'), ev('c', '11:00', '12:00')])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 0, 1],
    ])
  })

  test('une colonne libérée est réutilisée dans le même groupe', () => {
    expect(lanes([ev('a', '09:00', '11:00'), ev('b', '09:30', '10:00'), ev('c', '10:15', '10:45')])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 1, 2],
    ])
  })

  test('sans heure de fin, un événement dure une heure', () => {
    expect(layoutTimed([ev('a', '09:00')])[0]).toMatchObject({ start: 540, endMin: 600 })
  })

  test('une fin avant le début est traitée comme une heure', () => {
    expect(layoutTimed([ev('a', '14:00', '13:00')])[0]).toMatchObject({ start: 840, endMin: 900 })
  })
})
