import { useState } from 'react'
import { CalendarClock, CircleCheck, Lightbulb, Plus, Repeat, Star, Sun } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { navigate } from '../../app/router'
import { useToday } from '../../app/hooks'
import { PageHeader } from '../../components/Shell'
import { Button, Check, Chip, Input } from '../../components/ui'
import { useList, useStore } from '../../store/StoreProvider'
import { addDays, capitalize, formatLong, relativeDay } from '../../lib/dates'
import { newId } from '../../lib/ids'
import { LISTS, isDoneOn, isOverdue, listFor, scheduleLabel, togglePatch } from './logic'
import ReminderDialog from './ReminderDialog'

const ICONS = { today: Sun, important: Star, planned: CalendarClock, daily: Repeat, someday: Lightbulb, done: CircleCheck }

const EMPTY = {
  today: "Rien pour aujourd'hui.",
  important: 'Aucun rappel important.',
  planned: 'Aucun rappel planifié.',
  daily: 'Aucune habitude pour le moment.',
  someday: 'Rien en attente.',
  done: 'Aucun rappel terminé.',
}

// Valeurs par défaut d'un rappel ajouté rapidement depuis une liste.
function quickDefaults(list, today) {
  switch (list) {
    case 'today':
      return { kind: 'once', date: today }
    case 'planned':
      return { kind: 'once', date: addDays(today, 1) }
    case 'daily':
      return { kind: 'daily', days: [] }
    case 'important':
      return { kind: 'someday', important: true }
    default:
      return { kind: 'someday' }
  }
}

function ReminderRow({ r, today, onOpen }) {
  const { put } = useStore()
  const done = isDoneOn(r, today)
  const late = isOverdue(r, today)
  return (
    <li className="flex items-start gap-1 border-b border-line/70">
      <Check
        checked={done}
        onChange={() => put('reminders', r.id, togglePatch(r, today))}
        label={`Marquer « ${r.title} » comme fait`}
        className="mt-0.5"
      />
      <button type="button" onClick={() => onOpen(r)} className="min-w-0 flex-1 py-2.5 text-left">
        <span className={`block font-medium ${done ? 'text-muted line-through' : ''}`}>{r.title}</span>
        <span className={`block text-sm ${late ? 'text-danger' : 'text-muted'}`}>
          {late ? `En retard, prévu ${relativeDay(r.date, today)}` : scheduleLabel(r, today)}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={Boolean(r.important)}
        aria-label={r.important ? 'Retirer des importants' : 'Marquer comme important'}
        onClick={() => put('reminders', r.id, { important: !r.important })}
        className="grid size-11 shrink-0 place-items-center"
      >
        <Star size={18} aria-hidden className={r.important ? 'fill-accent-2 text-accent-2-ink' : 'text-muted'} />
      </button>
    </li>
  )
}

function QuickAdd({ list, today }) {
  const { put } = useStore()
  const [title, setTitle] = useState('')
  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    put('reminders', newId(), { title: title.trim(), important: false, done: false, createdAt: Date.now(), ...quickDefaults(list, today) })
    setTitle('')
  }
  return (
    <form onSubmit={add} className="flex gap-2">
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ajouter un rappel" aria-label="Nouveau rappel" />
      <Button type="submit" variant="secondary" disabled={!title.trim()} aria-label="Ajouter">
        <Plus size={18} aria-hidden />
      </Button>
    </form>
  )
}

export default function Reminders({ route }) {
  const { form, orient } = useFormFactor()
  const today = useToday()
  const reminders = useList('reminders')
  const { remove } = useStore()
  const list = LISTS.some((l) => l.id === route.params.liste) ? route.params.liste : 'today'
  const [dialog, setDialog] = useState(() => (route.params.ouvrir ? { id: route.params.ouvrir } : null))
  const side = form === 'desktop' || (form === 'tablet' && orient === 'landscape')

  const items = listFor(list, reminders, today)
  const count = (id) => listFor(id, reminders, today).filter((r) => id === 'done' || !isDoneOn(r, today)).length
  const choose = (id) => navigate('rappels', { replace: true, params: { liste: id } })
  const close = () => {
    setDialog(null)
    if (route.params.ouvrir) navigate('rappels', { replace: true, params: { liste: list } })
  }
  const current = LISTS.find((l) => l.id === list)

  const listNav = side ? (
    <nav aria-label="Listes de rappels">
      <ul className="space-y-1.5">
        {LISTS.map((l) => {
          const Icon = ICONS[l.id]
          const on = l.id === list
          const n = count(l.id)
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => choose(l.id)}
                aria-current={on ? 'true' : undefined}
                className={`flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-[0.9375rem] font-medium ${
                  on ? 'bg-panel text-panel-ink' : 'hover:bg-ink/5'
                }`}
              >
                <Icon size={18} aria-hidden />
                <span className="flex-1">{l.label}</span>
                {n > 0 && <span className={`text-sm tabular-nums ${on ? 'text-panel-muted' : 'text-muted'}`}>{n}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  ) : (
    <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 big:mx-0 big:px-0">
      {LISTS.map((l) => {
        const n = count(l.id)
        return (
          <Chip key={l.id} active={l.id === list} onClick={() => choose(l.id)}>
            {l.label}
            {n > 0 && <span className="tabular-nums opacity-75">{n}</span>}
          </Chip>
        )
      })}
    </div>
  )

  const main = (
    <div className="min-w-0">
      {side && (
        <div className="mb-4">
          <h2 className="font-serif text-[1.75rem] font-medium">{current.label}</h2>
          {list === 'today' && <p className="text-sm text-muted">{capitalize(formatLong(today))}</p>}
        </div>
      )}
      {list !== 'done' && <QuickAdd list={list} today={today} />}
      {items.length ? (
        <ul className="mt-2">
          {items.map((r) => (
            <ReminderRow key={r.id} r={r} today={today} onOpen={(x) => setDialog({ id: x.id })} />
          ))}
        </ul>
      ) : (
        <p className="py-8 text-center text-muted">{EMPTY[list]}</p>
      )}
      {list === 'done' && items.length > 0 && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => {
            if (window.confirm(`Effacer les ${items.length} rappels terminés ?`)) items.forEach((r) => remove('reminders', r.id))
          }}
        >
          Effacer les terminés
        </Button>
      )}
    </div>
  )

  return (
    <>
      <PageHeader
        lead="Tes"
        em="rappels"
        actions={
          form !== 'phone' && (
            <Button onClick={() => setDialog({ initial: quickDefaults(list, today) })}>
              <Plus size={18} aria-hidden /> Nouveau rappel
            </Button>
          )
        }
      />
      {side ? (
        <div className="grid grid-cols-[15rem_minmax(0,1fr)] gap-10 desktop:max-w-5xl">
          {listNav}
          {main}
        </div>
      ) : (
        <>
          {listNav}
          {main}
        </>
      )}
      {dialog && (
        <ReminderDialog key={dialog.id || 'new'} id={dialog.id} initial={dialog.initial} today={today} onClose={close} />
      )}
    </>
  )
}
