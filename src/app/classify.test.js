import { describe, expect, test } from 'vitest'
import { classify } from './classify'

const iPadOS = { touchPoints: 5, platform: 'MacIntel' }

describe('classify : format de l’interface', () => {
  test.each([
    ['iPhone en portrait', { width: 390, height: 844, coarse: true, touchPoints: 5, platform: 'iPhone' }, 'phone', 'portrait'],
    ['iPhone en paysage', { width: 844, height: 390, coarse: true, touchPoints: 5, platform: 'iPhone' }, 'phone', 'landscape'],
    ['petit iPhone (320 px)', { width: 320, height: 568, coarse: true, touchPoints: 5, platform: 'iPhone' }, 'phone', 'portrait'],
    ['iPad en portrait', { width: 834, height: 1194, coarse: true, ...iPadOS }, 'tablet', 'portrait'],
    ['iPad en paysage', { width: 1194, height: 834, coarse: true, ...iPadOS }, 'tablet', 'landscape'],
    ['grand iPad en paysage', { width: 1366, height: 1024, coarse: true, ...iPadOS }, 'tablet', 'landscape'],
    ['iPad avec trackpad (pointeur fin)', { width: 1194, height: 834, coarse: false, ...iPadOS }, 'tablet', 'landscape'],
    ['iPad en Split View étroit', { width: 507, height: 1194, coarse: true, ...iPadOS }, 'phone', 'portrait'],
    ['Mac', { width: 1440, height: 900, coarse: false, touchPoints: 0, platform: 'MacIntel' }, 'desktop', 'landscape'],
    ['Mac, fenêtre moyenne', { width: 960, height: 800, coarse: false, touchPoints: 0, platform: 'MacIntel' }, 'tablet', 'landscape'],
    ['Mac, fenêtre étroite', { width: 600, height: 800, coarse: false, touchPoints: 0, platform: 'MacIntel' }, 'phone', 'portrait'],
    ['PC tactile avec souris', { width: 1536, height: 864, coarse: false, touchPoints: 10, platform: 'Win32' }, 'desktop', 'landscape'],
  ])('%s', (_label, input, form, orient) => {
    expect(classify(input)).toEqual({ form, orient })
  })
})
