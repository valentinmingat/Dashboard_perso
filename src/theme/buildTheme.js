import { contrast, ensureContrast, luminance, mix } from './color'
import { DEFAULT_THEME_ID, PALETTES } from './palettes'

const WHITE = '#FFFFFF'
const BLACK = '#000000'

// Couleurs des groupes de l'agenda (ajustées à chaque thème pour rester visibles).
export const GROUP_COLORS = {
  vert: '#2F7D4F',
  bleu: '#2F6DB5',
  ambre: '#B7791F',
  rose: '#C2417A',
  violet: '#7451B8',
  brique: '#B4532A',
  gris: '#6B7280',
}

// Choisit le texte (clair ou foncé) le plus lisible sur un remplissage, puis ajuste
// le remplissage si besoin pour atteindre 4,5:1.
function fillWithText(fill, light, deep) {
  const text = contrast(fill, light) >= contrast(fill, deep) ? light : deep
  const away = text === light ? BLACK : WHITE
  return { fill: ensureContrast(fill, [text], 4.5, away), text }
}

function textOn(bg, candidates) {
  const best = candidates.reduce((a, b) => (contrast(b, bg) > contrast(a, bg) ? b : a))
  const toward = luminance(best) > luminance(bg) ? WHITE : BLACK
  return ensureContrast(best, [bg], 4.5, toward)
}

export function buildTheme(p) {
  const dark = p.mode === 'dark'
  const light = dark ? p.ink : p.card
  const deep = dark ? p.canvas : p.ink
  const card2 = mix(p.ink, p.card, dark ? 0.07 : 0.045)
  const surfaces = [p.canvas, p.card, card2]
  // Fonds au survol (lignes et boutons : jusqu'à 6 % d'encre par-dessus) : le texte doit y rester lisible.
  const readable = [...surfaces, ...surfaces.map((s) => mix(p.ink, s, 0.06))]

  const accent = fillWithText(p.accent, light, deep)
  const accent2 = fillWithText(p.accent2, light, deep)
  const accentSoft = mix(p.accent, p.card, dark ? 0.2 : 0.12)
  // Fond des sélecteurs (onglets segmentés), légèrement plus soutenu que la page.
  const track = mix(p.ink, p.canvas, dark ? 0.08 : 0.06)
  const panelInk = textOn(p.panel, [light, deep])

  const groups = {}
  for (const [key, base] of Object.entries(GROUP_COLORS)) {
    const stroke = ensureContrast(base, [p.card, p.canvas], 3, dark ? WHITE : BLACK)
    groups[key] = { stroke, soft: mix(stroke, p.card, dark ? 0.24 : 0.14) }
  }

  return {
    mode: p.mode,
    canvas: p.canvas,
    card: p.card,
    card2,
    line: mix(p.ink, p.card, dark ? 0.16 : 0.13),
    lineStrong: ensureContrast(mix(p.ink, p.card, 0.4), surfaces, 3, p.ink),
    ink: p.ink,
    track,
    muted: ensureContrast(mix(p.ink, p.card, 0.7), [...readable, track, accentSoft], 4.5, p.ink),
    accent: accent.fill,
    onAccent: accent.text,
    accentSoft,
    accentInk: ensureContrast(p.accent, [...readable, accentSoft], 4.5, p.ink),
    accent2: accent2.fill,
    onAccent2: accent2.text,
    accent2Ink: ensureContrast(p.accent2, readable, 4.5, p.ink),
    panel: p.panel,
    panelInk,
    panelMuted: ensureContrast(mix(panelInk, p.panel, 0.72), [p.panel], 4.5, panelInk),
    panelAccent: ensureContrast(p.accent, [p.panel], 4.5, panelInk),
    panelLine: mix(panelInk, p.panel, 0.22),
    danger: ensureContrast(dark ? '#F0A39A' : '#B3261E', readable, 4.5, p.ink),
    groups,
  }
}

const VAR_NAMES = {
  canvas: '--canvas',
  card: '--card',
  card2: '--card-2',
  track: '--track',
  line: '--line',
  lineStrong: '--line-strong',
  ink: '--ink',
  muted: '--muted',
  accent: '--accent',
  onAccent: '--on-accent',
  accentSoft: '--accent-soft',
  accentInk: '--accent-ink',
  accent2: '--accent-2',
  onAccent2: '--on-accent-2',
  accent2Ink: '--accent-2-ink',
  panel: '--panel',
  panelInk: '--panel-ink',
  panelMuted: '--panel-muted',
  panelAccent: '--panel-accent',
  panelLine: '--panel-line',
  danger: '--danger',
}

// Variables CSS posées sur <html> (utilisées par les classes Tailwind, voir index.css).
export function themeVars(t) {
  const vars = {}
  for (const [key, name] of Object.entries(VAR_NAMES)) vars[name] = t[key]
  for (const [key, g] of Object.entries(t.groups)) {
    vars[`--g-${key}`] = g.stroke
    vars[`--g-${key}-soft`] = g.soft
  }
  return vars
}

// Thème à afficher : thème de nuit si l'appareil est en mode sombre et qu'il est choisi.
export function resolveThemeId(prefs = {}, systemDark = false) {
  const wanted = systemDark && prefs.nightTheme ? prefs.nightTheme : prefs.theme
  return PALETTES.some((p) => p.id === wanted) ? wanted : DEFAULT_THEME_ID
}
