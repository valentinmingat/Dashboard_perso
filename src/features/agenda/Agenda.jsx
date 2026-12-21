import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { navigate } from '../../app/router'
import { useShortcuts, useSwipe, useToday } from '../../app/hooks'
import { PageHeader } from '../../components/Shell'
import { Button, Check, GroupDot, IconButton, Kbd, Segmented, SectionTitle } from '../../components/ui'
import { useList, useStore } from '../../store/StoreProvider'
import {
  addDays,
  addMonths,
  capitalize,
  formatLong,
  formatMonthYear,
  formatWeekRange,
  isoWeek,
  monthGrid,
  weekDays,
} from '../../lib/dates'
import { isDoneOn, isScheduledOn, togglePatch } from '../reminders/logic'
import { itemsByDay } from './items'
import { GROUPS } from './groups'
import MonthView from './MonthView'
import TimeGrid from './TimeGrid'
import DayList from './DayList'
import EventDialog from './EventDialog'
import { PhoneDay, PhoneWeek } from './PhoneViews'

const VIEWS = [
  { value: 'jour', label: 'Jour' },
  { value: 'semaine', label: 'Semaine' },
  { value: 'mois', label: 'Mois' },
]
const isKey = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '')

function periodTitle(view, date) {
  if (view === 'mois') return { title: capitalize(formatMonthYear(date)), sub: null }
  if (view === 'semaine') return { title: `Semaine ${isoWeek(date)}`, sub: formatWeekRange(date) }
  return { title: capitalize(formatLong(date)), sub: `Semaine ${isoWeek(date)}` }
}

// Rappels prévus un jour donné (quotidiens et ponctuels), cochables.
function DayReminders({ date }) {
  const reminders = useList('reminders')
  const { put } = useStore()
  const list = reminders.filter((r) => isScheduledOn(r, date))
  if (!list.length) return <p className="text-sm text-muted">Aucun rappel ce jour-là.</p>
  return (
    <ul className="-mx-2">
      {list.map((r) => (
        <li key={r.id} className="flex items-center gap-1">
          <Check
            checked={isDoneOn(r, date)}
            onChange={() => put('reminders', r.id, togglePatch(r, date))}
            label={`Marquer « ${r.title} » comme fait`}
          />
          <span className={isDoneOn(r, date) ? 'text-muted line-through' : ''}>{r.title}</span>
          {r.time && <span className="ml-auto pr-2 text-sm text-muted tabular-nums">{r.time}</span>}
        </li>
      ))}
    </ul>
  )
}

export default function Agenda({ route }) {
  const { form, orient } = useFormFactor()
  const today = useToday()
  const { data } = useStore()
  const view = VIEWS.some((v) => v.value === route.params.vue) ? route.params.vue : form === 'desktop' ? 'mois' : 'semaine'
  const date = isKey(route.params.date) ? route.params.date : today
  const [selected, setSelected] = useState(null)
  const [dialog, setDialog] = useState(null) // { id } ou { initial }
  const phone = form === 'phone'
  const selectedDay = selected && selected.slice(0, 7) === date.slice(0, 7) ? selected : date

  const go = (params, replace = true) => navigate('agenda', { replace, params: { vue: view, date, ...params } })
  const step = (dir) =>
    go({ date: view === 'mois' ? addMonths(date, dir) : addDays(date, dir * (view === 'semaine' ? 7 : 1)) })

  const [from, to] = useMemo(() => {
    if (view === 'mois') {
      const grid = monthGrid(date)
      return [grid[0].days[0], grid.at(-1).days[6]]
    }
    if (view === 'semaine') {
      const days = weekDays(date)
      return [days[0], days[6]]
    }
    return [date, date]
  }, [view, date])
  const items = useMemo(() => itemsByDay(data, from, to), [data, from, to])

  const openItem = (item) => {
    if (item.type === 'event') setDialog({ id: item.id })
    else if (item.type === 'reminder') navigate('rappels', { params: { ouvrir: item.id } })
    else navigate(`objectifs/${item.goalId}`)
  }
  const newEvent = (day, time) =>
    setDialog({
      initial: time
        ? { date: day, allDay: false, start: time, end: `${String(Math.min(23, Number(time.slice(0, 2)) + 1)).padStart(2, '0')}:00` }
        : { date: day },
    })

  useShortcuts(
    {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      t: () => go({ date: today }),
      j: () => go({ vue: 'jour' }),
      s: () => go({ vue: 'semaine' }),
      m: () => go({ vue: 'mois' }),
      n: () => newEvent(view === 'mois' ? selectedDay : date),
    },
    form === 'desktop',
  )
  const swipe = useSwipe(
    () => step(1),
    () => step(-1),
  )

  const { title, sub } = periodTitle(view, date)
  const isCurrent =
    view === 'mois' ? date.slice(0, 7) === today.slice(0, 7) : view === 'semaine' ? weekDays(date).includes(today) : date === today

  const toolbar = (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex items-center gap-1">
        <IconButton label="Période précédente" onClick={() => step(-1)}>
          <ChevronLeft size={20} aria-hidden />
        </IconButton>
        <IconButton label="Période suivante" onClick={() => step(1)}>
          <ChevronRight size={20} aria-hidden />
        </IconButton>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="font-serif text-[1.75rem] leading-tight font-medium big:text-[2rem]">{title}</h2>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </div>
      {!isCurrent && (
        <Button variant="secondary" size="sm" onClick={() => go({ date: today })}>
          Aujourd'hui <Kbd>T</Kbd>
        </Button>
      )}
      <Segmented
        label="Affichage"
        options={VIEWS}
        value={view}
        onChange={(vue) => go({ vue }, false)}
        className={phone ? 'w-full' : ''}
      />
    </div>
  )

  const days = weekDays(date)
  let body
  if (view === 'mois') {
    body = (
      <>
        <MonthView
          date={date}
          today={today}
          selected={selectedDay}
          items={items}
          compact={phone}
          maxChips={form === 'desktop' ? 3 : 2}
          onSelect={setSelected}
          onOpen={openItem}
          onNew={(d) => newEvent(d)}
          onOpenWeek={(d) => go({ vue: 'semaine', date: d }, false)}
        />
        <section className="mt-6">
          <SectionTitle
            action={
              <Button variant="secondary" size="sm" onClick={() => newEvent(selectedDay)}>
                <Plus size={16} aria-hidden /> Ajouter
              </Button>
            }
          >
            {capitalize(selectedDay === today ? `aujourd'hui, ${formatLong(selectedDay)}` : formatLong(selectedDay))}
          </SectionTitle>
          <div className="mt-2 overflow-hidden rounded-card border border-line bg-card py-1">
            <DayList items={items[selectedDay]} onOpen={openItem} empty="Rien de prévu ce jour-là." />
          </div>
        </section>
      </>
    )
  } else if (view === 'semaine') {
    body = phone ? (
      <PhoneWeek
        days={days}
        today={today}
        items={items}
        onOpen={openItem}
        onNew={(d) => newEvent(d)}
        onOpenDay={(d) => go({ vue: 'jour', date: d }, false)}
      />
    ) : (
      <TimeGrid
        days={days}
        today={today}
        items={items}
        onOpen={openItem}
        onNew={newEvent}
        hourHeight={form === 'tablet' ? 52 : 48}
      />
    )
  } else {
    body = phone ? (
      <div className="space-y-6">
        <PhoneDay items={items[date]} onOpen={openItem} />
        <section>
          <SectionTitle>Rappels du jour</SectionTitle>
          <div className="mt-2">
            <DayReminders date={date} />
          </div>
        </section>
      </div>
    ) : (
      <div className={`grid gap-6 ${form === 'desktop' || orient === 'landscape' ? 'grid-cols-[minmax(0,1fr)_18rem]' : ''}`}>
        <TimeGrid days={[date]} today={today} items={items} onOpen={openItem} onNew={newEvent} hourHeight={56} />
        <aside>
          <SectionTitle>Rappels du jour</SectionTitle>
          <div className="mt-2">
            <DayReminders date={date} />
          </div>
        </aside>
      </div>
    )
  }

  return (
    <>
      {!phone && (
        <PageHeader
          lead="Ton"
          em="agenda"
          meta={
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              {GROUPS.map((g) => (
                <span key={g.id} className="inline-flex items-center gap-1.5">
                  <GroupDot color={g.color} /> {g.label}
                </span>
              ))}
            </span>
          }
          actions={
            <Button onClick={() => newEvent(view === 'mois' ? selectedDay : date)}>
              <Plus size={18} aria-hidden /> Nouvel événement <Kbd>N</Kbd>
            </Button>
          }
        />
      )}
      {phone && <PageHeader lead="Ton" em="agenda" className="mb-4" />}
      {toolbar}
      <div {...(phone ? swipe : {})}>{body}</div>
      {phone && (
        <button
          type="button"
          onClick={() => newEvent(view === 'mois' ? selectedDay : date)}
          aria-label="Nouvel événement"
          className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-lg"
        >
          <Plus size={24} aria-hidden />
        </button>
      )}
      {dialog && <EventDialog key={dialog.id || 'new'} id={dialog.id} initial={dialog.initial} onClose={() => setDialog(null)} />}
    </>
  )
}
