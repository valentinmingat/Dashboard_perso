import { useEffect, useState } from 'react'

// Navigation par ancre (#/settings, #/journal…) : aucun réglage serveur nécessaire sur GitHub Pages.
const read = () => location.hash.replace(/^#\/?/, '') || 'home'

export function useHashRoute() {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const onChange = () => {
      setRoute(read())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export const navigate = (route) => {
  location.hash = route === 'home' ? '/' : `/${route}`
}
