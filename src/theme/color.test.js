import { describe, expect, test } from 'vitest'
import { contrast, ensureContrast, mix } from './color'

describe('contrast', () => {
  test('noir sur blanc vaut 21:1', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
  })

  test("une couleur contre elle-même vaut 1:1", () => {
    expect(contrast('#1C542D', '#1C542D')).toBeCloseTo(1, 5)
  })

  test('#777777 sur blanc vaut 4,48:1 (valeur de référence WCAG)', () => {
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
  })

  test("l'ordre des couleurs ne change pas le résultat", () => {
    expect(contrast('#FFFFFF', '#1C542D')).toBeCloseTo(contrast('#1C542D', '#FFFFFF'), 10)
  })
})

describe('mix', () => {
  test('le poids porte sur la première couleur', () => {
    expect(mix('#000000', '#FFFFFF', 0.25)).toBe('#BFBFBF')
  })

  test('accepte les codes courts et les minuscules', () => {
    expect(mix('#fff', '#000000', 1)).toBe('#FFFFFF')
  })
})

describe('ensureContrast', () => {
  test('garde la couleur si le contraste suffit déjà', () => {
    expect(ensureContrast('#1C542D', ['#F4EFE6'], 4.5, '#000000')).toBe('#1C542D')
  })

  test("pousse vers la cible juste assez pour atteindre le ratio", () => {
    const out = ensureContrast('#AAAAAA', ['#FFFFFF'], 4.5, '#000000')
    expect(contrast(out, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
    expect(out).not.toBe('#000000')
  })

  test('respecte toutes les couleurs de fond données', () => {
    const out = ensureContrast('#999999', ['#FFFFFF', '#EEEEEE'], 4.5, '#000000')
    expect(contrast(out, '#EEEEEE')).toBeGreaterThanOrEqual(4.5)
  })
})
