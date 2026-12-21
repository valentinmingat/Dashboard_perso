import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import journal from '.'
import { useCollection, useStore } from '../../store/StoreProvider'
import { addDays, formatLong, toKey } from '../../lib/dates'
import { PageHeader } from '../../components/Layout'
import { Button, Card } from '../../components/ui'

export default function JournalPage() {
  const { put, remove } = useStore()
  const entries = useCollection('journal')
  const [day, setDay] = useState(toKey)
  const saved = entries[day]?.text || ''
  const [draft, setDraft] = useState(saved)
  const timer = useRef(null)
  const today = toKey()

  // Quand on change de jour, ou qu'un autre appareil modifie la note, on recharge le texte.
  const source = `${day}|${saved}`
  const [prevSource, setPrevSource] = useState(source)
  if (source !== prevSource) {
    setPrevSource(source)
    setDraft(saved)
  }

  const onChange = (text) => {
    setDraft(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => put('journal', day, { text }), 600)
  }

  const flush = () => {
    clearTimeout(timer.current)
    if (draft !== saved) put('journal', day, { text: draft })
  }

  return (
    <>
      <PageHeader title={journal.title} icon={journal.icon} accent={journal.accent} />

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" aria-label="Jour précédent" onClick={() => (flush(), setDay(addDays(day, -1)))}>
            <ChevronLeft size={18} aria-hidden />
          </Button>
          <p className="text-center font-medium first-letter:uppercase">
            {day === today ? "Aujourd'hui" : formatLong(day)}
          </p>
          <Button
            variant="secondary"
            aria-label="Jour suivant"
            disabled={day >= today}
            onClick={() => (flush(), setDay(addDays(day, 1)))}
            className="disabled:opacity-40"
          >
            <ChevronRight size={18} aria-hidden />
          </Button>
        </div>

        <textarea
          value={draft}
          onChange={(e) => onChange(e.target.value)}
          onBlur={flush}
          rows={10}
          placeholder="Qu'est-ce qui a compté aujourd'hui ?"
          aria-label="Note du jour"
          className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400"
        />

        {entries[day] && (
          <Button
            variant="secondary"
            onClick={() => {
              if (window.confirm('Supprimer la note de ce jour ?')) {
                clearTimeout(timer.current)
                remove('journal', day)
              }
            }}
          >
            <Trash2 size={16} aria-hidden /> Supprimer cette note
          </Button>
        )}
      </Card>
    </>
  )
}
