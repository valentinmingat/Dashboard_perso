import { Check, Flag } from 'lucide-react'
import { capitalize, formatShort } from '../../lib/dates'
import { nextMilestone, sortedMilestones } from './logic'

const DOT = 'relative z-10 grid size-6 place-items-center rounded-full border-2 transition-colors'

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
      className={`${DOT} ${cls}`}
    >
      <Check size={13} strokeWidth={3} aria-hidden />
    </button>
  )
}

// Dernière étape : l'objectif lui-même, validé d'un toucher sur le drapeau.
function GoalDot({ goal, isNext, onToggle }) {
  const cls = goal.achieved
    ? 'border-accent bg-accent text-on-accent'
    : isNext
      ? 'border-accent-ink bg-panel text-panel-ink ring-4 ring-accent-soft'
      : 'border-panel bg-panel text-panel-ink'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={
        goal.achieved ? `Marquer l’objectif « ${goal.title} » comme non atteint` : `Marquer l’objectif « ${goal.title} » comme atteint`
      }
      aria-pressed={Boolean(goal.achieved)}
      className={`${DOT} ${cls}`}
    >
      <Flag size={13} aria-hidden />
    </button>
  )
}

const goalLabel = (goal) => (goal.achieved ? 'Objectif atteint' : 'Objectif')
// Sous le drapeau : le jour où l'objectif a été atteint, sinon son échéance.
const goalDate = (goal) => (goal.achieved ? goal.achievedOn : goal.targetDate) || null
const NO_MILESTONE = 'Ajoute des jalons pour suivre ta progression.'

// Frise horizontale (tablette, ordinateur) : jalons régulièrement espacés, puis l'objectif.
export function Timeline({ goal, onToggle, onToggleGoal }) {
  const ms = sortedMilestones(goal)
  const next = goal.achieved ? null : nextMilestone(goal)
  const points = [...ms, { id: 'goal', goal: true }]
  const n = points.length
  let lastDone = -1
  ms.forEach((m, i) => {
    if (m.done) lastDone = i
  })
  if (goal.achieved) lastDone = n - 1
  const span = 100 - 100 / n
  const filled = n > 1 && lastDone >= 0 ? (span * lastDone) / (n - 1) : 0

  return (
    <>
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(7.5rem, 1fr))` }}>
          <span aria-hidden className="absolute top-[11px] h-0.5 bg-line" style={{ left: `${50 / n}%`, right: `${50 / n}%` }} />
          <span aria-hidden className="absolute top-[11px] h-0.5 bg-accent" style={{ left: `${50 / n}%`, width: `${filled}%` }} />
          {points.map((m) => {
            const date = m.goal ? goalDate(goal) : m.date
            return (
              <li key={m.id} className="flex flex-col items-center px-2 text-center">
                {m.goal ? (
                  <GoalDot goal={goal} isNext={!goal.achieved && !next} onToggle={onToggleGoal} />
                ) : (
                  <Dot m={m} isNext={m === next} onToggle={onToggle} />
                )}
                <span className={`mt-2 line-clamp-2 text-sm font-medium ${m.done ? 'text-muted' : ''}`}>
                  {m.goal ? goalLabel(goal) : m.title}
                </span>
                {date && <span className="text-xs text-muted">{capitalize(formatShort(date))}</span>}
              </li>
            )
          })}
        </ol>
      </div>
      {!ms.length && <p className="mt-3 text-sm text-muted">{NO_MILESTONE}</p>}
    </>
  )
}

// Frise verticale (téléphone).
export function VerticalTimeline({ goal, onToggle, onToggleGoal }) {
  const ms = sortedMilestones(goal)
  const next = goal.achieved ? null : nextMilestone(goal)
  const date = goalDate(goal)
  return (
    <>
      {!ms.length && <p className="mb-4 text-sm text-muted">{NO_MILESTONE}</p>}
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
        <li className="relative">
          <span className="absolute top-0 -left-[2.55rem]">
            <GoalDot goal={goal} isNext={!goal.achieved && !next} onToggle={onToggleGoal} />
          </span>
          <p className="font-medium">{goalLabel(goal)}</p>
          {date && <p className="text-sm text-muted">{capitalize(formatShort(date))}</p>}
        </li>
      </ol>
    </>
  )
}
