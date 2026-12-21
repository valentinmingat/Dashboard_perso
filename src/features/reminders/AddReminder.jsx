import { Plus } from 'lucide-react'

// Zone d'ajout : ouvre la fenêtre de création, réglée sur la liste affichée
// (on y choisit la date, l'heure, la récurrence : le rappel se range directement au bon endroit).
export default function AddReminder({ onClick, tone = 'page' }) {
  const look =
    tone === 'panel'
      ? 'border-panel-line text-panel-muted hover:border-panel-ink hover:text-panel-ink'
      : 'border-line-strong/60 bg-card text-muted hover:border-line-strong hover:text-ink'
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
