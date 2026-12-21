import { useEffect, useState } from 'react'

// Navigation par ancre : #/cuisine/recette/abc?vue=semaine
// Aucun réglage serveur n'est nécessaire sur GitHub Pages.
function parse() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  const [path = '', query = ''] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  return { path, parts, page: parts[0] || 'accueil', params: Object.fromEntries(new URLSearchParams(query)) }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => setRoute(parse())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function routeUrl(path, params) {
  const entries = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')
  const query = entries.length ? `?${new URLSearchParams(entries)}` : ''
  return `#/${path}${query}`
}

// `depth` compte les pages ouvertes dans l'app : « retour » ne sort jamais de l'app.
export function navigate(path, { replace = false, params } = {}) {
  const url = routeUrl(path, params)
  const depth = history.state?.depth || 0
  if (replace) history.replaceState({ depth }, '', url)
  else history.pushState({ depth: depth + 1 }, '', url)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export function goBack(fallback = '') {
  if ((history.state?.depth || 0) > 0) history.back()
  else navigate(fallback, { replace: true })
}
