import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './ui'

// Fenêtre de saisie : feuille qui monte du bas sur téléphone, fenêtre centrée ailleurs.
export function Dialog({ open, onClose, title, children, footer, wide = false }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (open && dialog && !dialog.open) dialog.showModal()
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className={`mx-0 mt-auto mb-0 flex max-h-[92dvh] w-full max-w-none animate-sheet flex-col overflow-hidden rounded-t-panel bg-card p-0 text-ink shadow-2xl big:m-auto big:max-h-[85dvh] big:rounded-panel ${
        wide ? 'big:max-w-2xl' : 'big:max-w-lg'
      }`}
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line py-3 pr-3 pl-5">
        <h2 className="flex-1 font-serif text-2xl font-medium">{title}</h2>
        <IconButton label="Fermer" onClick={onClose}>
          <X size={20} aria-hidden />
        </IconButton>
      </header>
      {/* Base flex « auto » (pas flex-1) : Safari écraserait sinon le contenu à la hauteur de ses marges. */}
      <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
      {footer && (
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {footer}
        </footer>
      )}
    </dialog>
  )
}

// Écran plein (recette, éditeur) : couvre toute l'app, sur tous les formats. Échap appelle `onEscape`.
export function FullScreen({ label, onEscape, children }) {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])
  useEffect(() => {
    if (!onEscape) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) onEscape()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onEscape])
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-40 animate-sheet overflow-y-auto overscroll-contain bg-canvas"
    >
      {children}
    </div>
  )
}
