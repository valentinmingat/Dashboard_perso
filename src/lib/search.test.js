import { describe, expect, test } from 'vitest'
import { findExact, groupByLetter, normalize, sortByName, suggest } from './search'

const r = (name, id = name) => ({ id, name })

describe('normalize', () => {
  test('ignore accents et majuscules', () => {
    expect(normalize('Crème Brûlée')).toBe('creme brulee')
  })
  test('décompose les ligatures', () => {
    expect(normalize('Bœuf bourguignon')).toBe('boeuf bourguignon')
  })
})

describe('suggest', () => {
  const recipes = [r('Tarte aux pommes'), r('Pommes de terre sautées'), r('Compote de pommes'), r('Crème brûlée')]

  test('trouve une recette sans tenir compte des accents', () => {
    expect(suggest('creme', recipes).map((x) => x.name)).toEqual(['Crème brûlée'])
  })

  test('le début du nom passe avant un mot du nom, puis ordre alphabétique', () => {
    expect(suggest('pom', recipes).map((x) => x.name)).toEqual([
      'Pommes de terre sautées',
      'Compote de pommes',
      'Tarte aux pommes',
    ])
  })

  test('plusieurs mots : chacun doit commencer un mot du nom', () => {
    expect(suggest('tarte pom', recipes).map((x) => x.name)).toEqual(['Tarte aux pommes'])
  })

  test('un morceau au milieu d’un mot est trouvé en dernier', () => {
    expect(suggest('ompo', recipes).map((x) => x.name)).toEqual(['Compote de pommes'])
  })

  test('requête vide : aucune suggestion', () => {
    expect(suggest('  ', recipes)).toEqual([])
  })

  test('limite le nombre de suggestions', () => {
    expect(suggest('e', recipes, 2)).toHaveLength(2)
  })
})

describe('findExact', () => {
  const recipes = [r('Crème brûlée', 'cb')]
  test('reconnaît le nom malgré accents, casse et espaces', () => {
    expect(findExact('  creme BRULEE ', recipes)?.id).toBe('cb')
  })
  test('un nom partiel ne correspond pas', () => {
    expect(findExact('creme', recipes)).toBeUndefined()
  })
})

describe('tri alphabétique', () => {
  const list = [r('Zeste'), r('Œufs mimosa'), r('Éclair'), r('eau citronnée'), r('Ananas rôti')]

  test('sortByName suit l’ordre français sans tenir compte des accents', () => {
    expect(sortByName(list).map((x) => x.name)).toEqual([
      'Ananas rôti', 'eau citronnée', 'Éclair', 'Œufs mimosa', 'Zeste',
    ])
  })

  test('groupByLetter regroupe par initiale sans accent', () => {
    const groups = groupByLetter([...list, r('7 épices')])
    expect(groups.map((g) => [g.letter, g.items.map((x) => x.name)])).toEqual([
      ['A', ['Ananas rôti']],
      ['E', ['eau citronnée', 'Éclair']],
      ['O', ['Œufs mimosa']],
      ['Z', ['Zeste']],
      ['#', ['7 épices']],
    ])
  })
})
