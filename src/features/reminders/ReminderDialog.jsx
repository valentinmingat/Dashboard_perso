import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Dialog } from '../../components/Dialog'
import { Button, ClearableField, Field, Input, Segmented, Textarea, Toggle } from '../../components/ui'
import { useStore } from '../../store/StoreProvider'
import { newId } from '../../lib/ids'

const KINDS = [
  { value: 'once', label: 'Une fois' },
  { value: 'daily', label: 'Récurrent' },
  { value: 'someday', label: 'Sans échéance' },
]
const DAYS = [
  [1, 'L', 'lundi'],
  [2, 'M', 'mardi'],
  [3, 'M', 'mercredi'],
  [4, 'J', 'jeudi'],
  [5, 'V', 'vendredi'],
  [6, 'S', 'samedi'],
  [7, 'D', 'dimanche'],
]

export default function ReminderDialog({ id, initial, today, onClose }) {
  const { data, put, remove } = useStore()
  const existing = id ? data.reminders?.[id] : null
  const [f, setF] = useState(() => ({
    title: '',
    kind: 'once',
    date: today,
    time: '',
    days: [],
    important: false,
    note: '',
    ...existing,
    ...initial,
  }))
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }))
  const canSave = f.title.trim() && (f.kind !== 'once' || f.date)

  const save = (e) => {
    e.preventDefault()
    if (!canSave) return
    put('reminders', id || newId(), {
      title: f.title.trim(),
      kind: f.kind,
      date: f.kind === 'once' ? f.date : null,
      time: f.kind === 'someday' ? null : f.time || null,
      days: f.kind === 'daily' ? [...f.days].sort() : [],
      important: f.important,
      note: (f.note || '').trim(),
      ...(id ? {} : { done: false, createdAt: Date.now() }),
    })
    onClose()
  }

  const del = () => {
    if (window.confirm(`Supprimer le rappel « ${existing.title} » ?`)) {
      remove('reminders', id)
      onClose()
    }
  }

  const timeField = (
    <ClearableField
      id="reminder-time"
      label="Heure"
      hint="Facultative"
      type="time"
      value={f.time}
      onChange={(e) => set({ time: e.target.value })}
      onClear={() => set({ time: '' })}
      clearLabel="Retirer l’heure"
    />
  )

  const toggleDay = (d) => set({ days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d] })

  return (
    <Dialog
      open
      onClose={onClose}
      title={id ? 'Modifier le rappel' : 'Nouveau rappel'}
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
          <Button type="submit" form="reminder-form" disabled={!canSave}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id="reminder-form" onSubmit={save} className="space-y-4">
        <Field label="Rappel">
          <Input value={f.title} onChange={(e) => set({ title: e.target.value })} autoFocus required placeholder="Appeler le garage" />
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Quand</span>
          <Segmented
            label="Quand"
            options={KINDS}
            value={f.kind}
            // Revenir à « Une fois » sans date : aujourd'hui par défaut.
            onChange={(kind) => set({ kind, ...(kind === 'once' && !f.date ? { date: today } : {}) })}
            className="w-full"
          />
        </div>
        {f.kind === 'once' && (
          <>
            {/* Un rappel sans date est « Sans échéance » : retirer la date l'y range. */}
            <ClearableField
              id="reminder-date"
              label="Date"
              type="date"
              value={f.date}
              onChange={(e) => set({ date: e.target.value })}
              onClear={() => set({ kind: 'someday', date: null })}
              clearLabel="Retirer la date"
              required
            />
            {timeField}
          </>
        )}
        {f.kind === 'daily' && (
          <>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Jours</legend>
              <div className="flex gap-1.5">
                {DAYS.map(([d, letter, name]) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={f.days.includes(d)}
                    aria-label={name}
                    onClick={() => toggleDay(d)}
                    className={`grid size-10 place-items-center rounded-full border text-sm font-semibold ${
                      f.days.includes(d) ? 'border-accent bg-accent text-on-accent' : 'border-line text-ink hover:border-line-strong'
                    }`}
                  >
                    {letter}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted">Aucun jour choisi : tous les jours.</p>
            </fieldset>
            {timeField}
          </>
        )}
        <Toggle
          checked={f.important}
          onChange={(important) => set({ important })}
          label="Important"
          description="Apparaît aussi dans la liste des importants."
        />
        <Field label="Note">
          <Textarea rows={3} value={f.note || ''} onChange={(e) => set({ note: e.target.value })} />
        </Field>
      </form>
    </Dialog>
  )
}
