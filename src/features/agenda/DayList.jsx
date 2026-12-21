import { Bell, Flag } from 'lucide-react'
import { groupOf } from './groups'

export function itemSubtitle(item) {
  if (item.type === 'milestone') return `Jalon de « ${item.goalTitle} »`
  if (item.type === 'reminder') return item.done ? 'Rappel fait' : 'Rappel'
  if (item.multiDay) return 'Sur plusieurs jours'
  if (item.end) return `Jusqu'à ${item.end}`
  return null
}

// Pastille de couleur (événement) ou icône (rappel, jalon).
export function ItemMark({ item, className = '' }) {
  if (item.type === 'reminder') return <Bell size={14} aria-hidden className={`shrink-0 ${className}`} />
  if (item.type === 'milestone') return <Flag size={14} aria-hidden className={`shrink-0 ${className}`} />
  return (
    <span
      aria-hidden
      className={`h-4 w-1 shrink-0 rounded-full ${className}`}
      style={{ background: `var(--g-${groupOf(item.group).color})` }}
    />
  )
}

// Liste des éléments d'une journée. `tone="panel"` dans le panneau inversé ; `dense` : lignes resserrées.
export default function DayList({ items = [], onOpen, tone = 'default', empty, dense = false }) {
  if (!items.length) {
    return empty ? <p className={`px-4 py-3 text-sm ${tone === 'panel' ? 'text-panel-muted' : 'text-muted'}`}>{empty}</p> : null
  }
  const muted = tone === 'panel' ? 'text-panel-muted' : 'text-muted'
  return (
    <ul className={`divide-y ${tone === 'panel' ? 'divide-panel-line' : 'divide-line/70'}`}>
      {items.map((item) => {
        const sub = itemSubtitle(item)
        return (
          <li key={`${item.type}-${item.id}`}>
            <button
              type="button"
              onClick={() => onOpen?.(item)}
              className={`flex w-full items-start gap-3 px-4 text-left transition-colors hover:bg-ink/4 ${dense ? 'py-1.5 leading-snug' : 'py-2.5'}`}
            >
              <span className={`w-12 shrink-0 pt-px text-sm tabular-nums ${muted}`}>{item.time || 'Journée'}</span>
              <ItemMark item={item} className={`mt-[0.2rem] ${item.type === 'event' ? '' : muted}`} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-medium ${item.done ? `line-through ${muted}` : ''}`}>{item.title}</span>
                {sub && <span className={`block text-sm ${muted}`}>{sub}</span>}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
