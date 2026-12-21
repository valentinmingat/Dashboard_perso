import { Plus } from 'lucide-react'

// Zone d'ajout : ouvre la fenêtre de création, réglée sur la liste affichée
// (on y choisit la date, l'heure, la récurrence : le rappel se range directement au bon endroit).
// `compact` : simple bouton texte, dans l'en-tête de la colonne des rappels (accueil sur ordinateur).
export default function AddReminder({ onClick, tone = 'page', compact = false }) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-control px-2 text-sm font-medium transition-colors ${
          tone === 'panel' ? 'text-panel-ink hover:bg-panel-ink/12' : 'text-ink hover:bg-ink/6'
        }`}
      >
        <Plus size={16} aria-hidden /> Ajouter un rappel
      </button>
    )
  }
  const look =
    tone === 'panel'
      ? 'border-panel-line text-panel-muted hover:border-panel-ink hover:text-panel-ink'
      : 'border-line-strong bg-card text-muted hover:border-ink hover:text-ink'
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 w-full items-center gap-2 rounded-control border px-3 text-left text-base desktop:min-h-10 desktop:text-[0.9375rem] ${look}`}
    >
      <Plus size={18} aria-hidden /> Ajouter un rappel
    </button>
  )
}
