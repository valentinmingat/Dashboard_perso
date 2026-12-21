import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { contrast, luminance, mix } from './color'
import { PALETTES, DEFAULT_THEME_ID } from './palettes'
import { GROUP_COLORS, buildTheme, resolveThemeId, themeVars } from './buildTheme'

describe.each(PALETTES.map((p) => [p.name, p]))('thème « %s »', (_name, palette) => {
  const t = buildTheme(palette)
  const surfaces = [t.canvas, t.card, t.card2]

  test.each([
    ['texte principal', t.ink],
    ['texte secondaire', t.muted],
    ['accent en texte', t.accentInk],
    ['accent secondaire en texte', t.accent2Ink],
    ['alerte', t.danger],
  ])('%s lisible sur les fonds (≥ 4,5:1)', (_label, color) => {
    for (const bg of surfaces) expect(contrast(color, bg)).toBeGreaterThanOrEqual(4.5)
  })

  test('texte secondaire lisible sur les fonds teintés (sélecteurs, fond accent)', () => {
    expect(t.track).toMatch(/^#[0-9A-F]{6}$/)
    expect(contrast(t.muted, t.track)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(t.muted, t.accentSoft)).toBeGreaterThanOrEqual(4.5)
  })

  test('accent en texte lisible sur le fond teinté accent', () => {
    expect(contrast(t.accentInk, t.accentSoft)).toBeGreaterThanOrEqual(4.5)
  })

  test('texte lisible sur les boutons accent', () => {
    expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(t.onAccent2, t.accent2)).toBeGreaterThanOrEqual(4.5)
  })

  test('texte lisible dans le panneau inversé', () => {
    for (const color of [t.panelInk, t.panelMuted, t.panelAccent]) {
      expect(contrast(color, t.panel)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('contours des champs visibles (≥ 3:1)', () => {
    for (const bg of surfaces) expect(contrast(t.lineStrong, bg)).toBeGreaterThanOrEqual(3)
  })

  // Survol des lignes et boutons (hover:bg-ink/4, /5, /6) : le texte doit rester lisible.
  test('texte lisible sur les fonds de survol (≥ 4,5:1)', () => {
    for (const bg of surfaces)
      for (const weight of [0.04, 0.05, 0.06]) {
        const hover = mix(t.ink, bg, weight)
        for (const color of [t.ink, t.muted, t.accentInk, t.accent2Ink, t.danger]) expect(contrast(color, hover)).toBeGreaterThanOrEqual(4.5)
      }
  })

  test('couleurs des groupes visibles sur les cartes (≥ 3:1)', () => {
    for (const key of Object.keys(GROUP_COLORS)) {
      expect(contrast(t.groups[key].stroke, t.card)).toBeGreaterThanOrEqual(3)
    }
  })

  test('texte lisible sur les puces de groupe', () => {
    for (const key of Object.keys(GROUP_COLORS)) {
      expect(contrast(t.ink, t.groups[key].soft)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('le mode annoncé correspond à la clarté réelle du fond', () => {
    if (palette.mode === 'dark') expect(luminance(palette.canvas)).toBeLessThan(0.1)
    else expect(luminance(palette.canvas)).toBeGreaterThan(0.5)
  })
})

describe('collection', () => {
  test('identifiants uniques', () => {
    const ids = PALETTES.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('le thème par défaut existe', () => {
    expect(PALETTES.some((p) => p.id === DEFAULT_THEME_ID)).toBe(true)
  })
})

describe('resolveThemeId', () => {
  const light = PALETTES.find((p) => p.mode === 'light').id
  const dark = PALETTES.find((p) => p.mode === 'dark').id

  test('utilise le thème choisi en mode clair', () => {
    expect(resolveThemeId({ theme: light, nightTheme: dark }, false)).toBe(light)
  })

  test('bascule sur le thème de nuit quand l’appareil est en mode sombre', () => {
    expect(resolveThemeId({ theme: light, nightTheme: dark }, true)).toBe(dark)
  })

  test('reste sur le thème choisi sans thème de nuit', () => {
    expect(resolveThemeId({ theme: light, nightTheme: null }, true)).toBe(light)
  })

  test('retombe sur le thème par défaut si le thème est inconnu', () => {
    expect(resolveThemeId({ theme: 'disparu' }, false)).toBe(DEFAULT_THEME_ID)
  })
})

describe('variables CSS', () => {
  test('chaque variable utilisée par la feuille de style est fournie', () => {
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
    const block = css.match(/@theme inline \{([\s\S]*?)\}/)[1]
    const used = [...block.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1])
    const provided = Object.keys(themeVars(buildTheme(PALETTES[0])))
    expect(used.length).toBeGreaterThan(10)
    for (const name of used) expect(provided).toContain(name)
  })
})
