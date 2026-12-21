import { useEffect, useSyncExternalStore } from 'react'
import { buildTheme, resolveThemeId, themeVars } from './buildTheme'
import { getPalette } from './palettes'

const CACHE_KEY = 'dashboard:theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

export function applyTheme(id) {
  const theme = buildTheme(getPalette(id))
  const vars = themeVars(theme)
  const root = document.documentElement
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value)
  root.dataset.mode = theme.mode
  root.dataset.theme = id
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', theme.canvas))
  // Copie pour index.html : le thème est posé avant le premier affichage (pas de flash).
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ vars, mode: theme.mode }))
  } catch {
    // stockage plein ou indisponible : le thème sera simplement recalculé
  }
}

export const systemPrefersDark = () => window.matchMedia(DARK_QUERY).matches

function subscribe(onChange) {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

// L'appareil est-il en mode sombre (suivi en direct) ?
export const useSystemDark = () => useSyncExternalStore(subscribe, systemPrefersDark)

export function useAppliedTheme(prefs) {
  const systemDark = useSystemDark()
  const id = resolveThemeId(prefs, systemDark)
  useEffect(() => applyTheme(id), [id])
  return id
}

export { resolveThemeId }
