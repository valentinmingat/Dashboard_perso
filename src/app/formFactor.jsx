import { createContext, useContext, useEffect, useState } from 'react'
import { classify } from './classify'

// Trois formats réellement distincts (voir classify.js) : téléphone, tablette, ordinateur.
export const detectFormFactor = () =>
  classify({
    width: window.innerWidth,
    height: window.innerHeight,
    coarse: window.matchMedia('(pointer: coarse)').matches,
    touchPoints: navigator.maxTouchPoints || 0,
    platform: navigator.platform || '',
  })

export function applyFormAttributes(state = detectFormFactor()) {
  document.documentElement.dataset.form = state.form
  document.documentElement.dataset.orient = state.orient
  return state
}

const FormContext = createContext({ form: 'desktop', orient: 'landscape' })

export function FormFactorProvider({ children }) {
  const [state, setState] = useState(detectFormFactor)

  useEffect(() => {
    const update = () =>
      setState((prev) => {
        const next = detectFormFactor()
        return prev.form === next.form && prev.orient === next.orient ? prev : next
      })
    const pointer = window.matchMedia('(pointer: coarse)')
    window.addEventListener('resize', update)
    pointer.addEventListener('change', update)
    return () => {
      window.removeEventListener('resize', update)
      pointer.removeEventListener('change', update)
    }
  }, [])

  useEffect(() => {
    applyFormAttributes(state)
  }, [state])

  return <FormContext.Provider value={state}>{children}</FormContext.Provider>
}

export const useFormFactor = () => useContext(FormContext)
