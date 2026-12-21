import { Fragment } from 'react'
import { fromKey, monthGrid, sameMonth } from '../../lib/dates'
import { groupOf } from './groups'
import { ItemMark } from './DayList'
import { describeDay } from './items'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

export function Chip({ item, onOpen }) {
  const color = item.type === 'event' ? groupOf(item.group).color : null
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onOpen(item)
      }}
      title={item.time ? `${item.time} ${item.title}` : item.title}
      className={`flex w-full min-w-0 items-center gap-1 rounded-md py-0.5 pr-1 text-left text-xs leading-snug ${
        color ? 'border-l-[3px] pl-1.5' : 'pl-1 text-muted'
      } ${item.done ? 'text-muted line-through' : ''}`}
      style={color ? { borderColor: `var(--g-${color})`, background: `var(--g-${color}-soft)` } : undefined}
    >
      {!color && <ItemMark item={item} />}
      {item.time && <span className="shrink-0 tabular-nums">{item.time}</span>}
      <span className="truncate font-medium">{item.title}</span>
    </button>
  )
}

// Grille du mois avec les numéros de semaine. Ordinateur/tablette : libellés dans les cases ;
// téléphone : pastilles de couleur, détail du jour choisi en dessous.
export default function MonthView({ date, today, selected, items, compact, maxChips = 3, onSelect, onOpen, onNew, onOpenWeek }) {
  const grid = monthGrid(date)
  return (
    <div
      className={`grid ${compact ? 'grid-cols-[1.75rem_repeat(7,minmax(0,1fr))]' : 'grid-cols-[2.75rem_repeat(7,minmax(0,1fr))] overflow-hidden rounded-card border border-line bg-card'}`}
    >
      <div className={`pb-2 text-center text-[0.6875rem] font-semibold text-muted ${compact ? '' : 'border-b border-line pt-2'}`}>
        Sem.
      </div>
      {WEEKDAYS.map((d) => (
        <div key={d} className={`pb-2 text-center text-xs font-semibold text-muted ${compact ? '' : 'border-b border-l border-line pt-2'}`}>
          {d}
        </div>
      ))}
      {grid.map(({ week, days }) => (
        <Fragment key={days[0]}>
          <button
            type="button"
            onClick={() => onOpenWeek(days[0])}
            aria-label={`Voir la semaine ${week}`}
            className={`text-[0.6875rem] font-semibold text-muted tabular-nums hover:text-accent-ink ${
              compact ? 'flex h-12 items-center justify-center' : 'border-b border-line pt-2'
            }`}
          >
            {week}
          </button>
          {days.map((key) => {
            const list = items[key] || []
            const inMonth = sameMonth(key, date)
            const isToday = key === today
            const isSelected = key === selected
            const dayNumber = (
              <span
                className={`grid size-7 place-items-center rounded-full text-sm tabular-nums ${
                  isToday ? 'bg-accent font-semibold text-on-accent' : inMonth ? 'text-ink' : 'text-muted'
                }`}
              >
                {fromKey(key).getDate()}
              </span>
            )
            if (compact) {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelect(key)}
                  aria-label={describeDay(key, list, today)}
                  aria-pressed={isSelected}
                  className={`flex h-12 flex-col items-center justify-start gap-0.5 rounded-control pt-1 ${
                    isSelected ? 'bg-accent-soft' : ''
                  }`}
                >
                  {dayNumber}
                  <span className="flex h-1.5 gap-0.5">
                    {list.slice(0, 3).map((item) => (
                      <span
                        key={`${item.type}-${item.id}`}
                        className="size-1.5 rounded-full"
                        style={{ background: item.type === 'event' ? `var(--g-${groupOf(item.group).color})` : 'var(--muted)' }}
                      />
                    ))}
                  </span>
                </button>
              )
            }
            const hidden = list.length - maxChips
            return (
              <div
                key={key}
                onClick={() => onSelect(key)}
                onDoubleClick={() => onNew(key)}
                className={`flex min-h-28 min-w-0 cursor-pointer flex-col gap-1 border-b border-l border-line p-1.5 desktop:min-h-[7.25rem] ${
                  isSelected ? 'bg-accent-soft/70' : inMonth ? '' : 'bg-ink/3'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelect(key)
                  }}
                  aria-label={describeDay(key, list, today)}
                  className="self-start"
                >
                  {dayNumber}
                </button>
                {list.slice(0, maxChips).map((item) => (
                  <Chip key={`${item.type}-${item.id}`} item={item} onOpen={onOpen} />
                ))}
                {hidden > 0 && <span className="px-1 text-xs font-medium text-muted">+{hidden} autre{hidden > 1 ? 's' : ''}</span>}
              </div>
            )
          })}
        </Fragment>
      ))}
    </div>
  )
}
