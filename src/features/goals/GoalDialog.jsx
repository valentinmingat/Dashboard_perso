import { useState } from 'react'
import { Archive, Plus, Trash2, X } from 'lucide-react'
import { Dialog } from '../../components/Dialog'
import { Button, Field, GroupDot, IconButton, Input, Textarea } from '../../components/ui'
import { useStore } from '../../store/StoreProvider'
import { newId } from '../../lib/ids'
import { GROUPS } from '../agenda/groups'

export default function GoalDialog({ id, onClose, onDeleted }) {
  const { data, put, remove } = useStore()
  const existing = id ? data.goals?.[id] : null
  const [f, setF] = useState(() => ({
    title: '',
    success: '',
    targetDate: '',
    group: 'perso',
    milestones: [{ id: newId(), title: '', date: '', done: false }],
    ...existing,
  }))
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }))
  const setMilestone = (mid, patch) => set({ milestones: f.milestones.map((m) => (m.id === mid ? { ...m, ...patch } : m)) })

  const save = (e) => {
    e.preventDefault()
    if (!f.title.trim()) return
    put('goals', id || newId(), {
      title: f.title.trim(),
      success: (f.success || '').trim(),
      targetDate: f.targetDate || null,
      group: f.group,
      milestones: f.milestones
        .filter((m) => m.title.trim())
        .map((m) => ({ id: m.id, title: m.title.trim(), date: m.date || null, done: Boolean(m.done) })),
      actions: existing?.actions || [],
      archived: Boolean(existing?.archived),
      ...(id ? {} : { createdAt: Date.now() }),
    })
    onClose()
  }

  const del = () => {
    if (window.confirm(`Supprimer l'objectif « ${existing.title} » et ses jalons ?`)) {
      remove('goals', id)
      onDeleted?.()
      onClose()
    }
  }

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={id ? "Modifier l'objectif" : 'Nouvel objectif'}
      footer={
        <>
          {id && (
            <div className="mr-auto flex gap-2">
              <Button variant="danger" onClick={del}>
                <Trash2 size={16} aria-hidden /> Supprimer
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  put('goals', id, { archived: !existing.archived })
                  onClose()
                }}
              >
                <Archive size={16} aria-hidden /> {existing.archived ? 'Réactiver' : 'Archiver'}
              </Button>
            </div>
          )}
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="goal-form" disabled={!f.title.trim()}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={save} className="space-y-4">
        <Field label="Objectif">
          <Input value={f.title} onChange={(e) => set({ title: e.target.value })} autoFocus required placeholder="Courir un semi-marathon" />
        </Field>
        <Field label="La réussite, c'est…" hint="À quoi tu sauras que c'est atteint.">
          <Textarea rows={2} value={f.success || ''} onChange={(e) => set({ success: e.target.value })} placeholder="Finir les 21 km en moins de 2 h" />
        </Field>
        <div className="grid gap-4 big:grid-cols-2">
          <div>
            <label htmlFor="goal-target" className="mb-1.5 block text-sm font-medium text-ink">
              Échéance
            </label>
            <div className="flex items-center gap-2">
              <Input id="goal-target" type="date" value={f.targetDate || ''} onChange={(e) => set({ targetDate: e.target.value })} />
              {f.targetDate && (
                <Button variant="secondary" onClick={() => set({ targetDate: '' })} aria-label="Retirer l’échéance" className="shrink-0">
                  <X size={16} aria-hidden /> Retirer
                </Button>
              )}
            </div>
            <span className="mt-1 block text-xs text-muted">Facultative</span>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Domaine</legend>
            <div className="flex flex-wrap gap-1.5">
              {GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={f.group === g.id}
                  onClick={() => set({ group: g.id })}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 text-sm font-medium ${
                    f.group === g.id ? 'border-ink bg-ink/6' : 'border-line hover:border-line-strong'
                  }`}
                >
                  <GroupDot color={g.color} /> {g.label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Jalons</legend>
          <ul className="space-y-2">
            {f.milestones.map((m, i) => (
              <li key={m.id} className="flex items-center gap-2">
                <Input
                  value={m.title}
                  onChange={(e) => setMilestone(m.id, { title: e.target.value })}
                  placeholder={`Jalon ${i + 1}`}
                  aria-label={`Jalon ${i + 1}`}
                />
                <Input
                  type="date"
                  value={m.date || ''}
                  onChange={(e) => setMilestone(m.id, { date: e.target.value })}
                  aria-label={`Date du jalon ${i + 1}`}
                  className="w-40 shrink-0 phone:w-36"
                />
                <IconButton label={`Retirer le jalon ${i + 1}`} onClick={() => set({ milestones: f.milestones.filter((x) => x.id !== m.id) })}>
                  <X size={18} aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={() => set({ milestones: [...f.milestones, { id: newId(), title: '', date: '', done: false }] })}
          >
            <Plus size={16} aria-hidden /> Ajouter un jalon
          </Button>
        </fieldset>
      </form>
    </Dialog>
  )
}
