import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus, X } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { goBack, navigate } from '../../app/router'
import { useToday } from '../../app/hooks'
import { PageHeader } from '../../components/Shell'
import { Button, Card, Check, EmptyState, GroupDot, IconButton, Input, SectionTitle } from '../../components/ui'
import { useList, useStore } from '../../store/StoreProvider'
import { daysBetween, formatFull, formatShort } from '../../lib/dates'
import { newId } from '../../lib/ids'
import { groupOf } from '../agenda/groups'
import { nextMilestone, progress } from './logic'
import { Timeline, VerticalTimeline } from './Timeline'
import GoalDialog from './GoalDialog'

export function deadlineLabel(goal, today) {
  if (!goal.targetDate) return "Pas d'échéance"
  const d = daysBetween(today, goal.targetDate)
  if (d < 0) return `Échéance dépassée depuis ${-d} jour${d < -1 ? 's' : ''}`
  if (d === 0) return "Échéance aujourd'hui"
  return `Pour le ${formatFull(goal.targetDate)}, dans ${d} jour${d > 1 ? 's' : ''}`
}

function useToggleMilestone(goal) {
  const { put } = useStore()
  return (m) =>
    put('goals', goal.id, { milestones: goal.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) })
}

export function ActionList({ goal }) {
  const { put } = useStore()
  const [title, setTitle] = useState('')
  const actions = goal.actions || []
  const save = (list) => put('goals', goal.id, { actions: list })
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold text-muted">Prochaines actions</h3>
      <ul>
        {actions.map((a) => (
          <li key={a.id} className="group flex items-center gap-1">
            <Check
              checked={a.done}
              onChange={() => save(actions.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)))}
              label={`Marquer « ${a.title} » comme fait`}
              className="-ml-2.5"
            />
            <span className={`flex-1 ${a.done ? 'text-muted line-through' : ''}`}>{a.title}</span>
            <IconButton
              label={`Retirer « ${a.title} »`}
              onClick={() => save(actions.filter((x) => x.id !== a.id))}
              className="text-muted desktop:opacity-0 desktop:group-hover:opacity-100 desktop:focus:opacity-100"
            >
              <X size={16} aria-hidden />
            </IconButton>
          </li>
        ))}
      </ul>
      <form
        className="mt-1"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          save([...actions, { id: newId(), title: title.trim(), done: false }])
          setTitle('')
        }}
      >
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ajouter une action" aria-label="Nouvelle action" />
      </form>
    </div>
  )
}

function GoalFacts({ goal }) {
  const next = nextMilestone(goal)
  return (
    <dl className="space-y-3 text-[0.9375rem]">
      {goal.success && (
        <div>
          <dt className="text-sm font-semibold text-muted">La réussite, c'est</dt>
          <dd className="font-serif text-lg leading-snug italic">{goal.success}</dd>
        </div>
      )}
      <div>
        <dt className="text-sm font-semibold text-muted">Prochain jalon</dt>
        <dd>{next ? `${next.title}${next.date ? `, ${formatShort(next.date)}` : ''}` : 'Tous les jalons sont atteints.'}</dd>
      </div>
    </dl>
  )
}

function Percent({ goal }) {
  const ms = goal.milestones || []
  const done = ms.filter((m) => m.done).length
  return (
    <span className="text-sm text-muted tabular-nums">
      {done} jalon{done > 1 ? 's' : ''} sur {ms.length}
    </span>
  )
}

// Carte complète (tablette, ordinateur).
function GoalCard({ goal, today, onEdit }) {
  const toggle = useToggleMilestone(goal)
  const group = groupOf(goal.group)
  return (
    <Card as="article" className="p-6 desktop:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-[1.75rem] leading-tight font-medium">{goal.title}</h2>
          <p className="mt-1 text-sm text-muted">{deadlineLabel(goal, today)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium">
            <GroupDot color={group.color} /> {group.label}
          </span>
          <Percent goal={goal} />
          <Button variant="secondary" size="sm" onClick={onEdit}>
            <Pencil size={15} aria-hidden /> Modifier
          </Button>
        </div>
      </div>
      <div className="mt-6">
        <Timeline goal={goal} onToggle={toggle} />
      </div>
      <div className="mt-6 grid gap-6 border-t border-line pt-5 big:grid-cols-2">
        <GoalFacts goal={goal} />
        <ActionList goal={goal} />
      </div>
    </Card>
  )
}

// Ligne compacte (téléphone) : ouvre le détail.
function GoalRow({ goal, today }) {
  const pct = Math.round(progress(goal) * 100)
  const next = nextMilestone(goal)
  return (
    <li>
      <button
        type="button"
        onClick={() => navigate(`objectifs/${goal.id}`)}
        className="flex w-full items-center gap-3 rounded-card border border-line bg-card p-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl leading-snug">{goal.title}</span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </span>
          <span className="mt-1.5 block text-sm text-muted">
            {next ? `Prochain jalon : ${next.title}` : deadlineLabel(goal, today)}
          </span>
        </span>
        <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
      </button>
    </li>
  )
}

function GoalDetail({ goal, today, phone, onEdit }) {
  const toggle = useToggleMilestone(goal)
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => goBack('objectifs')} className="-ml-2">
          <ChevronLeft size={18} aria-hidden /> Objectifs
        </Button>
        <Button variant="secondary" size="sm" onClick={onEdit}>
          <Pencil size={15} aria-hidden /> Modifier
        </Button>
      </div>
      {phone ? (
        <article className="space-y-7">
          <header>
            <h1 className="page-title text-[2.25rem]">{goal.title}</h1>
            <p className="mt-2 text-sm text-muted">{deadlineLabel(goal, today)}</p>
            <div className="mt-2">
              <Percent goal={goal} />
            </div>
          </header>
          <GoalFacts goal={goal} />
          <section>
            <SectionTitle className="mb-3">Jalons</SectionTitle>
            <VerticalTimeline goal={goal} onToggle={toggle} />
          </section>
          <ActionList goal={goal} />
        </article>
      ) : (
        <GoalCard goal={goal} today={today} onEdit={onEdit} />
      )}
    </>
  )
}

export default function Goals({ route }) {
  const { form } = useFormFactor()
  const today = useToday()
  const goals = useList('goals')
  const [dialog, setDialog] = useState(null)
  const phone = form === 'phone'
  const byCreation = (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
  const active = goals.filter((g) => !g.archived).sort(byCreation)
  const archived = goals.filter((g) => g.archived).sort(byCreation)
  const detail = route.parts[1] && goals.find((g) => g.id === route.parts[1])

  const dialogEl = dialog && (
    <GoalDialog
      key={dialog.id || 'new'}
      id={dialog.id}
      onClose={() => setDialog(null)}
      onDeleted={() => navigate('objectifs', { replace: true })}
    />
  )

  if (detail) {
    return (
      <>
        <GoalDetail goal={detail} today={today} phone={phone} onEdit={() => setDialog({ id: detail.id })} />
        {dialogEl}
      </>
    )
  }

  return (
    <>
      <PageHeader
        lead="Tes"
        em="objectifs"
        meta="Les grands projets, découpés en jalons."
        actions={
          <Button onClick={() => setDialog({})}>
            <Plus size={18} aria-hidden /> Nouvel objectif
          </Button>
        }
      />
      {active.length === 0 ? (
        <EmptyState
          title="Aucun objectif pour l'instant"
          action={
            <Button onClick={() => setDialog({})}>
              <Plus size={18} aria-hidden /> Fixer un objectif
            </Button>
          }
        >
          Un objectif, une échéance, quelques jalons : tu verras ta progression avancer ici.
        </EmptyState>
      ) : phone ? (
        <ul className="space-y-3">
          {active.map((g) => (
            <GoalRow key={g.id} goal={g} today={today} />
          ))}
        </ul>
      ) : (
        <div className="space-y-5 desktop:max-w-6xl">
          {active.map((g) => (
            <GoalCard key={g.id} goal={g} today={today} onEdit={() => setDialog({ id: g.id })} />
          ))}
        </div>
      )}
      {archived.length > 0 && (
        <details className="mt-8">
          <summary className="min-h-11 py-2 font-medium text-muted">Objectifs archivés ({archived.length})</summary>
          <ul className="mt-2 space-y-2">
            {archived.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-3 rounded-control border border-line px-4 py-2">
                <span>{g.title}</span>
                <Button variant="ghost" size="sm" onClick={() => setDialog({ id: g.id })}>
                  Ouvrir
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {dialogEl}
    </>
  )
}
