import { useEffect, useRef, useState } from 'react'
import { nowTime, toKey } from '../lib/dates'

// Date du jour, mise à jour à minuit et au retour sur l'app.
export function useToday() {
  const [today, setToday] = useState(toKey)
  useEffect(() => {
    const check = () => setToday((prev) => (prev === toKey() ? prev : toKey()))
    const timer = setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

// Heure courante « HH:MM », mise à jour chaque minute et au retour sur l'app.
export function useNowTime() {
  const [time, setTime] = useState(nowTime)
  useEffect(() => {
    const tick = () => setTime(nowTime())
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return time
}

// Raccourcis clavier (ordinateur) : ignorés pendant la saisie ou quand une fenêtre ou un plein écran est ouvert.
export function useShortcuts(map, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return
      const action = map[e.key]
      if (action) {
        e.preventDefault()
        action(e)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [map, enabled])
}

// Balayage horizontal (téléphone) : gauche = suivant, droite = précédent.
export function useSwipe(onNext, onPrev) {
  const start = useRef(null)
  return {
    onTouchStart: (e) => {
      const t = e.touches[0]
      start.current = { x: t.clientX, y: t.clientY }
    },
    onTouchEnd: (e) => {
      if (!start.current) return
      const t = e.changedTouches[0]
      const dx = t.clientX - start.current.x
      const dy = t.clientY - start.current.y
      start.current = null
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) (dx < 0 ? onNext : onPrev)?.()
    },
  }
}
