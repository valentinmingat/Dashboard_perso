import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bodoni-moda/opsz.css'
import '@fontsource-variable/bodoni-moda/opsz-italic.css'
import '@fontsource-variable/hanken-grotesk/index.css'
import './index.css'
import App from './App'
import { applyFormAttributes } from './app/formFactor'
import { applyTheme, resolveThemeId, systemPrefersDark } from './theme/applyTheme'
import { storedPrefs } from './store/StoreProvider'

// Format et thème posés avant le premier rendu.
applyFormAttributes()
applyTheme(resolveThemeId(storedPrefs(), systemPrefersDark()))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service worker uniquement en production (sinon il gêne le rechargement à chaud).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(console.error)
  })
}
