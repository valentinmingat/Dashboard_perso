import { Plus } from 'lucide-react'
import { formatWeekday, fromKey } from '../../lib/dates'
import DayList from './DayList'

// Semaine sur téléphone : une carte par jour ; aujourd'hui dans le panneau mis en avant.
export function PhoneWeek({ days, today, items, onOpen, onOpenDay, onNew }) {
  return (
    <ol className="space-y-3">
      {days.map((key) => {
        const isToday = key === today
        const list = items[key] || []
        return (
          <li
            key={key}
            className={`overflow-hidden rounded-card ${isToday ? 'bg-panel text-panel-ink' : 'border border-line bg-card'}`}
          >
            <div className="flex items-center gap-2 pr-2">
              <button type="button" onClick={() => onOpenDay(key)} className="flex flex-1 items-baseline gap-3 px-4 pt-3 pb-1 text-left">
                <span className="font-serif text-3xl leading-none tabular-nums">{fromKey(key).getDate()}</span>
                <span className="font-medium capitalize">{formatWeekday(key)}</span>
                {isToday && <span className="text-sm text-panel-muted">aujourd'hui</span>}
              </button>
              <button
                type="button"
                onClick={() => onNew(key)}
                aria-label={`Ajouter le ${formatWeekday(key)} ${fromKey(key).getDate()}`}
                className={`grid size-11 place-items-center rounded-control ${isToday ? 'text-panel-muted' : 'text-muted'}`}
              >
                <Plus size={18} aria-hidden />
              </button>
            </div>
            <DayList
              items={list}
              onOpen={onOpen}
              tone={isToday ? 'panel' : 'default'}
              empty={list.length ? null : 'Rien de prévu'}
            />
            <div className="h-1.5" />
          </li>
        )
      })}
    </ol>
  )
}

export function PhoneDay({ items, onOpen }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-card py-1">
      <DayList items={items} onOpen={onOpen} empty="Rien de prévu ce jour-là." />
    </div>
  )
}
