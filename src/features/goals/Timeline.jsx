import { Check, Flag } from 'lucide-react'
import { capitalize, formatShort } from '../../lib/dates'
import { nextMilestone, sortedMilestones } from './logic'

function Dot({ m, isNext, onToggle }) {
  const cls = m.done
    ? 'border-accent bg-accent text-on-accent'
    : isNext
      ? 'border-accent-ink bg-card text-transparent ring-4 ring-accent-soft'
      : 'border-line-strong bg-card text-transparent'
  return (
    <button
      type="button"
      onClick={() => onToggle(m)}
      aria-label={m.done ? `Marquer « ${m.title} » comme non atteint` : `Marquer « ${m.title} » comme atteint`}
      aria-pressed={Boolean(m.done)}
      className={`relative z-10 grid size-6 place-items-center rounded-full border-2 transition-colors ${cls}`}
    >
      <Check size={13} strokeWidth={3} aria-hidden />
    </button>
  )
}

// Frise horizontale (tablette, ordinateur) : jalons régulièrement espacés, drapeau final à l'échéance.
export function Timeline({ goal, onToggle }) {
  const ms = sortedMilestones(goal)
  if (!ms.length) return <p className="text-sm text-muted">Ajoute des jalons pour suivre ta progression.</p>
  const next = nextMilestone(goal)
  const points = [...ms, ...(goal.targetDate ? [{ id: 'target', target: true }] : [])]
  const n = points.length
  let lastDone = -1
  ms.forEach((m, i) => {
    if (m.done) lastDone = i
  })
  const span = 100 - 100 / n
  const filled = n > 1 && lastDone >= 0 ? (span * lastDone) / (n - 1) : 0

  return (
    <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(7.5rem, 1fr))` }}>
        <span aria-hidden className="absolute top-[11px] h-0.5 bg-line" style={{ left: `${50 / n}%`, right: `${50 / n}%` }} />
        <span aria-hidden className="absolute top-[11px] h-0.5 bg-accent" style={{ left: `${50 / n}%`, width: `${filled}%` }} />
        {points.map((m) => (
          <li key={m.id} className="flex flex-col items-center px-2 text-center">
            {m.target ? (
              <span className="relative z-10 grid size-6 place-items-center rounded-full bg-panel text-panel-ink" aria-hidden>
                <Flag size={13} />
              </span>
            ) : (
              <Dot m={m} isNext={m === next} onToggle={onToggle} />
            )}
            <span className={`mt-2 line-clamp-2 text-sm font-medium ${m.done ? 'text-muted' : ''}`}>
              {m.target ? 'Objectif' : m.title}
            </span>
            {(m.target ? goal.targetDate : m.date) && (
              <span className="text-xs text-muted">{capitalize(formatShort(m.target ? goal.targetDate : m.date))}</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

// Frise verticale (téléphone).
export function VerticalTimeline({ goal, onToggle }) {
  const ms = sortedMilestones(goal)
  if (!ms.length) return <p className="text-sm text-muted">Ajoute des jalons pour suivre ta progression.</p>
  const next = nextMilestone(goal)
  return (
    <ol className="relative ml-3 space-y-5 border-l-2 border-line pb-1 pl-7">
      {ms.map((m) => (
        <li key={m.id} className="relative">
          <span className="absolute top-0 -left-[2.55rem]">
            <Dot m={m} isNext={m === next} onToggle={onToggle} />
          </span>
          <p className={`font-medium ${m.done ? 'text-muted line-through' : ''}`}>{m.title}</p>
          {m.date && <p className="text-sm text-muted">{capitalize(formatShort(m.date))}</p>}
        </li>
      ))}
      {goal.targetDate && (
        <li className="relative">
          <span className="absolute top-0 -left-[2.55rem] grid size-6 place-items-center rounded-full bg-panel text-panel-ink" aria-hidden>
            <Flag size={13} />
          </span>
          <p className="font-medium">Objectif</p>
          <p className="text-sm text-muted">{capitalize(formatShort(goal.targetDate))}</p>
        </li>
      )}
    </ol>
  )
}
