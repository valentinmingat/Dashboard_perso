import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Dialog } from '../../components/Dialog'
import { Button, Field, GroupDot, Input, Note, Textarea, Toggle } from '../../components/ui'
import { useStore } from '../../store/StoreProvider'
import { addDays } from '../../lib/dates'
import { newId } from '../../lib/ids'
import { GROUPS } from './groups'

// Création / modification d'un événement. `initial` : champs pré-remplis (date, heure…).
export default function EventDialog({ id, initial, onClose }) {
  const { data, put, remove } = useStore()
  const existing = id ? data.events?.[id] : null
  const [f, setF] = useState(() => ({
    title: '',
    date: initial?.date,
    endDate: '',
    // Un événement enregistré sans « allDay » mais avec une heure est à heure fixe (comme dans l'agenda).
    allDay: existing ? !existing.start : true,
    start: '09:00',
    end: '10:00',
    group: 'perso',
    note: '',
    ...existing,
    ...initial,
  }))
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }))
  const badTime = !f.allDay && f.end && f.start && f.end <= f.start
  const canSave = f.title.trim() && f.date && !badTime

  const save = (e) => {
    e.preventDefault()
    if (!canSave) return
    put('events', id || newId(), {
      title: f.title.trim(),
      date: f.date,
      endDate: f.endDate && f.endDate > f.date ? f.endDate : null,
      allDay: f.allDay,
      start: f.allDay ? null : f.start,
      end: f.allDay ? null : f.end || null,
      group: f.group,
      note: f.note.trim(),
    })
    onClose()
  }

  const del = () => {
    if (window.confirm(`Supprimer « ${existing.title} » ?`)) {
      remove('events', id)
      onClose()
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={id ? "Modifier l'événement" : 'Nouvel événement'}
      footer={
        <>
          {id && (
            <Button variant="danger" onClick={del} className="mr-auto">
              <Trash2 size={16} aria-hidden /> Supprimer
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="event-form" disabled={!canSave}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={save} className="space-y-4">
        <Field label="Titre">
          <Input value={f.title} onChange={(e) => set({ title: e.target.value })} autoFocus required placeholder="Dîner chez Léa" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={f.endDate ? 'Du' : 'Date'}>
            <Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} required />
          </Field>
          {f.endDate && (
            <Field label="Au">
              <Input type="date" value={f.endDate} min={f.date} onChange={(e) => set({ endDate: e.target.value })} />
            </Field>
          )}
        </div>
        <Toggle
          checked={Boolean(f.endDate)}
          onChange={(on) => set({ endDate: on ? addDays(f.date, 1) : '' })}
          label="Sur plusieurs jours"
        />
        <Toggle checked={f.allDay} onChange={(allDay) => set({ allDay })} label="Toute la journée" />
        {!f.allDay && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Début">
              <Input type="time" value={f.start || ''} onChange={(e) => set({ start: e.target.value })} required />
            </Field>
            <Field label="Fin">
              <Input type="time" value={f.end || ''} onChange={(e) => set({ end: e.target.value })} />
            </Field>
          </div>
        )}
        {badTime && <Note tone="error">L'heure de fin doit être après l'heure de début.</Note>}
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Groupe</legend>
          <div className="flex flex-wrap gap-2">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={f.group === g.id}
                onClick={() => set({ group: g.id })}
                className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm font-medium ${
                  f.group === g.id ? 'border-ink bg-ink/6' : 'border-line hover:border-line-strong'
                }`}
              >
                <GroupDot color={g.color} /> {g.label}
              </button>
            ))}
          </div>
        </fieldset>
        <Field label="Note">
          <Textarea rows={3} value={f.note} onChange={(e) => set({ note: e.target.value })} placeholder="Adresse, choses à prévoir…" />
        </Field>
      </form>
    </Dialog>
  )
}
