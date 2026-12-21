import { describe, expect, test } from 'vitest'
import { addDish } from './meals'

const recipes = [
  { id: 'cb', name: 'Crème brûlée' },
  { id: 'qa', name: 'Quiche lorraine' },
]

describe('addDish', () => {
  test('un nom de recette tapé approximativement est relié à la recette et prend son vrai nom', () => {
    expect(addDish([], 'creme brulee', recipes)).toEqual([{ text: 'Crème brûlée', recipeId: 'cb' }])
  })

  test('un plat hors carnet est gardé tel quel', () => {
    expect(addDish([], '  Restes de pâtes ', recipes)).toEqual([{ text: 'Restes de pâtes' }])
  })

  test('ajoute à la suite des plats existants', () => {
    const slot = [{ text: 'Quiche lorraine', recipeId: 'qa' }]
    expect(addDish(slot, 'Crème brûlée', recipes)).toHaveLength(2)
  })

  test('ignore un doublon dans le même repas', () => {
    const slot = [{ text: 'Quiche lorraine', recipeId: 'qa' }]
    expect(addDish(slot, 'quiche LORRAINE', recipes)).toBe(slot)
  })

  test('ignore un texte vide', () => {
    expect(addDish([], '   ', recipes)).toEqual([])
  })
})
