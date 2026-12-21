import { useEffect, useRef, useState } from 'react'
import { formatWeekdayShort, fromKey, nowTime, minutesOf } from '../../lib/dates'
import { layoutTimed } from './layout'
import { groupOf } from './groups'
import { Chip } from './MonthView'

const pad = (n) => String(n).padStart(2, '0')

function useNowMinutes() {
  const [now, setNow] = useState(() => minutesOf(nowTime()))
  useEffect(() => {
    const timer = setInterval(() => setNow(minutesOf(nowTime())), 60000)
    return () => clearInterval(timer)
  }, [])
  return now
}

// Grille horaire (semaine ou jour) : ligne « Journée », puis heures. Un clic sur un créneau vide
// crée un événement à cette heure.
export default function TimeGrid({ days, today, items, onOpen, onNew, hourHeight = 48 }) {
  const scrollRef = useRef(null)
  const now = useNowMinutes()

  const timed = {}
  const allDay = {}
  let startH = 7
  let endH = 22
  for (const d of days) {
    const list = items[d] || []
    timed[d] = layoutTimed(list.filter((i) => i.type === 'event' && i.time))
    allDay[d] = list.filter((i) => !(i.type === 'event' && i.time))
    for (const e of timed[d]) {
      startH = Math.min(startH, Math.floor(e.start / 60))
      endH = Math.max(endH, Math.ceil(e.endMin / 60))
    }
  }
  endH = Math.min(endH, 24)
  const hours = Array.from({ length: endH - startH }, (_, i) => startH + i)
  const cols = `3.5rem repeat(${days.length}, minmax(0, 1fr))`

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = Math.max(0, (8 - startH) * hourHeight - hourHeight / 3)
  }, [startH, hourHeight])

  return (
    <div className="overflow-hidden rounded-card border border-line bg-card">
      <div className="grid border-b border-line" style={{ gridTemplateColumns: cols }}>
        <div />
        {days.map((d) => (
          <div key={d} className="border-l border-line px-2 py-2 text-center">
            <div className="text-xs font-semibold text-muted capitalize">{formatWeekdayShort(d)}</div>
            <div
              className={`mx-auto mt-0.5 grid size-9 place-items-center rounded-full font-serif text-xl tabular-nums ${
                d === today ? 'bg-accent text-on-accent' : ''
              }`}
            >
              {fromKey(d).getDate()}
            </div>
          </div>
        ))}
      </div>
      <div className="grid border-b border-line" style={{ gridTemplateColumns: cols }}>
        <div className="py-2 pr-2 text-right text-[0.6875rem] font-semibold text-muted">Journée</div>
        {days.map((d) => (
          <div key={d} className="min-h-10 min-w-0 space-y-1 border-l border-line p-1">
            {allDay[d].map((item) => (
              <Chip key={`${item.type}-${item.id}`} item={item} onOpen={onOpen} />
            ))}
          </div>
        ))}
      </div>
      <div ref={scrollRef} className="max-h-[60dvh] overflow-y-auto desktop:max-h-[64dvh]">
        <div className="grid" style={{ gridTemplateColumns: cols, height: hours.length * hourHeight }}>
          <div className="relative">
            {hours.map((h, i) =>
              i === 0 ? null : (
                <span
                  key={h}
                  className="absolute right-2 -translate-y-1/2 text-[0.6875rem] text-muted tabular-nums"
                  style={{ top: i * hourHeight }}
                >
                  {pad(h)}:00
                </span>
              ),
            )}
          </div>
          {days.map((d) => (
            <div
              key={d}
              className="relative cursor-copy border-l border-line"
              style={{
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${hourHeight - 1}px, var(--line) ${hourHeight - 1}px, var(--line) ${hourHeight}px)`,
              }}
              onClick={(e) => {
                const y = e.clientY - e.currentTarget.getBoundingClientRect().top
                onNew(d, `${pad(Math.min(23, startH + Math.floor(y / hourHeight)))}:00`)
              }}
            >
              {timed[d].map((e) => {
                const color = groupOf(e.group).color
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation()
                      onOpen(e)
                    }}
                    className="absolute cursor-pointer overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-xs leading-snug"
                    style={{
                      top: ((e.start - startH * 60) / 60) * hourHeight + 1,
                      height: Math.max(((e.endMin - e.start) / 60) * hourHeight - 2, 22),
                      left: `calc(${(e.lane / e.lanes) * 100}% + 2px)`,
                      width: `calc(${100 / e.lanes}% - 4px)`,
                      borderColor: `var(--g-${color})`,
                      background: `var(--g-${color}-soft)`,
                    }}
                  >
                    <span className="block truncate font-semibold">{e.title}</span>
                    <span className="block tabular-nums">
                      {e.time}
                      {e.end ? ` – ${e.end}` : ''}
                    </span>
                  </button>
                )
              })}
              {d === today && now >= startH * 60 && now <= endH * 60 && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-danger"
                  style={{ top: ((now - startH * 60) / 60) * hourHeight }}
                >
                  <span className="absolute -top-[5px] -left-1 size-2 rounded-full bg-danger" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
