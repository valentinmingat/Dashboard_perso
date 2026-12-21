import { useMemo, useState } from 'react'
import { ChevronRight, Palette, Settings } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { navigate } from '../../app/router'
import { useToday } from '../../app/hooks'
import { PageHeader } from '../../components/Shell'
import { Button, Card, Check, EmptyState, IconButton, Panel, SectionTitle } from '../../components/ui'
import { useCollection, useList, usePrefs, useStore } from '../../store/StoreProvider'
import { addDays, capitalize, formatLong, isoWeek, relativeDay } from '../../lib/dates'
import { newId } from '../../lib/ids'
import { isDoneOn, isOverdue, listFor, scheduleLabel, togglePatch } from '../reminders/logic'
import { itemsByDay } from '../agenda/items'
import DayList from '../agenda/DayList'
import EventDialog from '../agenda/EventDialog'
import { Timeline } from '../goals/Timeline'
import { deadlineLabel } from '../goals/Goals'
import { nextMilestone, progress } from '../goals/logic'
import { SLOTS } from '../cuisine/meals'
import { resolveDish } from '../cuisine/MealWeek'

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`

function greeting(date = new Date()) {
  const h = date.getHours()
  return h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour'
}

// Le panneau inversé de l'écran : la journée en cours.
function TodayPanel({ today, items, onOpen }) {
  const { put } = useStore()
  const reminders = useList('reminders')
  const [title, setTitle] = useState('')
  const list = listFor('today', reminders, today)
  const agenda = (items[today] || []).filter((i) => i.type !== 'reminder')
  const todo = list.filter((r) => !isDoneOn(r, today)).length
  const events = agenda.filter((i) => i.type === 'event').length
  const summary =
    [events && plural(events, 'événement'), todo && `${plural(todo, 'rappel')} à faire`].filter(Boolean).join(', ') ||
    (list.length ? 'Tous les rappels sont faits' : 'Rien de prévu')

  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    put('reminders', newId(), { title: title.trim(), kind: 'once', date: today, important: false, done: false, createdAt: Date.now() })
    setTitle('')
  }

  return (
    <Panel className="p-5 big:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-serif text-[1.875rem] leading-tight font-medium">Aujourd'hui</h2>
        <span className="text-sm text-panel-muted">{summary}</span>
      </div>
      {agenda.length > 0 && (
        <div className="-mx-4 mt-3">
          <DayList items={agenda} onOpen={onOpen} tone="panel" />
        </div>
      )}
      {list.length > 0 && (
        <ul className={`${agenda.length ? 'mt-2 border-t border-panel-line pt-2' : 'mt-3'}`}>
          {list.map((r) => {
            const done = isDoneOn(r, today)
            return (
              <li key={r.id} className="flex items-start gap-1">
                <Check
                  tone="panel"
                  checked={done}
                  onChange={() => put('reminders', r.id, togglePatch(r, today))}
                  label={`Marquer « ${r.title} » comme fait`}
                  className="-ml-2.5 desktop:mt-1.5 desktop:-ml-1"
                />
                <button
                  type="button"
                  onClick={() => navigate('rappels', { params: { ouvrir: r.id } })}
                  className="min-w-0 flex-1 py-2.5 text-left"
                >
                  <span className={`block font-medium ${done ? 'text-panel-muted line-through' : ''}`}>{r.title}</span>
                  <span className="block text-sm text-panel-muted">
                    {isOverdue(r, today) ? `En retard, prévu ${relativeDay(r.date, today)}` : scheduleLabel(r, today)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form onSubmit={add} className="mt-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Nouveau rappel pour aujourd'hui"
          placeholder="Ajouter un rappel pour aujourd'hui"
          enterKeyHint="done"
          className="min-h-11 w-full rounded-control border border-panel-line bg-transparent px-3 text-base text-panel-ink placeholder:text-panel-muted focus:border-panel-ink focus:outline-none desktop:min-h-10 desktop:text-[0.9375rem]"
        />
      </form>
    </Panel>
  )
}

function MenuCard({ today }) {
  const meals = useCollection('meals')
  const recipes = useList('recipes')
  const byId = useMemo(() => Object.fromEntries(recipes.map((r) => [r.id, r])), [recipes])
  const day = meals[today] || {}
  const empty = SLOTS.every((s) => !day[s.id]?.length)
  return (
    <Card className="p-5">
      <SectionTitle
        action={
          <Button variant="ghost" size="sm" className="-mr-2" onClick={() => navigate('cuisine/semaine')}>
            La semaine <ChevronRight size={16} aria-hidden />
          </Button>
        }
      >
        Au menu
      </SectionTitle>
      {empty ? (
        <p className="mt-2 text-[0.9375rem] text-muted">Aucun repas prévu aujourd'hui.</p>
      ) : (
        <dl className="mt-2 space-y-2">
          {SLOTS.map((s) => (
            <div key={s.id} className="flex gap-4">
              <dt className="w-12 shrink-0 pt-0.5 text-sm text-muted">{s.label}</dt>
              <dd className="min-w-0 flex-1">
                {day[s.id]?.length ? (
                  <ul>
                    {day[s.id].map((d, i) => {
                      const recipe = resolveDish(d, recipes, byId)
                      return (
                        <li key={i}>
                          {recipe ? (
                            <button
                              type="button"
                              onClick={() => navigate(`cuisine/recette/${recipe.id}`)}
                              className="text-left font-serif text-lg leading-snug underline decoration-line-strong underline-offset-4 hover:decoration-accent-ink"
                            >
                              {recipe.name}
                            </button>
                          ) : (
                            <span className="font-serif text-lg leading-snug italic">{d.text}</span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <span className="text-sm text-muted">Rien de prévu</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  )
}

function UpcomingCard({ today, items, onOpen }) {
  const days = []
  let shown = 0
  let hidden = 0
  for (let i = 1; i <= 7; i++) {
    const key = addDays(today, i)
    const list = items[key] || []
    const room = Math.max(0, 7 - shown)
    if (list.length && room) days.push({ key, list: list.slice(0, room) })
    shown += Math.min(list.length, room)
    hidden += Math.max(0, list.length - room)
  }
  return (
    <Card className="pt-5 pb-2">
      <SectionTitle
        className="px-5"
        action={
          <Button variant="ghost" size="sm" className="-mr-2" onClick={() => navigate('agenda')}>
            Agenda <ChevronRight size={16} aria-hidden />
          </Button>
        }
      >
        À venir
      </SectionTitle>
      {days.length === 0 ? (
        <p className="px-5 pt-2 pb-3 text-[0.9375rem] text-muted">Rien dans les sept prochains jours.</p>
      ) : (
        <div className="mt-1">
          {days.map(({ key, list }) => (
            <section key={key} aria-label={capitalize(relativeDay(key, today))}>
              <h3 className="px-5 pt-3 text-sm font-semibold text-muted">{capitalize(relativeDay(key, today))}</h3>
              <div className="px-1">
                <DayList items={list} onOpen={onOpen} />
              </div>
            </section>
          ))}
          {hidden > 0 && (
            <p className="px-5 py-2 text-sm text-muted">
              Et {hidden} autre{hidden > 1 ? 's' : ''} dans l'agenda.
            </p>
          )}
        </div>
      )}
    </Card>
  )
}

function GoalsSection({ today, compact }) {
  const goals = useList('goals')
  const { put } = useStore()
  const active = goals.filter((g) => !g.archived).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
  const toggle = (goal) => (m) =>
    put('goals', goal.id, { milestones: goal.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) })

  return (
    <section>
      <SectionTitle
        className="mb-3"
        action={
          active.length > 0 && (
            <Button variant="ghost" size="sm" className="-mr-2" onClick={() => navigate('objectifs')}>
              Tout voir <ChevronRight size={16} aria-hidden />
            </Button>
          )
        }
      >
        Objectifs en cours
      </SectionTitle>
      {active.length === 0 ? (
        <EmptyState
          title="Aucun objectif en cours"
          action={<Button onClick={() => navigate('objectifs')}>Fixer un objectif</Button>}
        >
          Une échéance et quelques jalons : ta progression s'affichera ici.
        </EmptyState>
      ) : compact ? (
        <ul className="space-y-2.5">
          {active.map((g) => {
            const pct = Math.round(progress(g) * 100)
            const next = nextMilestone(g)
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => navigate(`objectifs/${g.id}`)}
                  className="flex w-full items-center gap-3 rounded-card border border-line bg-card p-4 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-xl leading-snug">{g.title}</span>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="mt-1.5 block text-sm text-muted">
                      {next ? `Prochain jalon : ${next.title}` : deadlineLabel(g, today)}
                    </span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="space-y-4">
          {active.map((g) => (
            <Card as="article" key={g.id} className="p-5 desktop:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <button
                  type="button"
                  onClick={() => navigate(`objectifs/${g.id}`)}
                  className="text-left font-serif text-2xl leading-tight font-medium hover:text-accent-ink"
                >
                  {g.title}
                </button>
                <span className="text-sm text-muted">{deadlineLabel(g, today)}</span>
              </div>
              <div className="mt-5">
                <Timeline goal={g} onToggle={toggle(g)} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Home() {
  const { form } = useFormFactor()
  const today = useToday()
  const { data } = useStore()
  const [prefs] = usePrefs()
  const [eventId, setEventId] = useState(null)
  const items = useMemo(() => itemsByDay(data, today, addDays(today, 7)), [data, today])
  const phone = form === 'phone'

  const open = (item) => {
    if (item.type === 'event') setEventId(item.id)
    else if (item.type === 'reminder') navigate('rappels', { params: { ouvrir: item.id } })
    else navigate(`objectifs/${item.goalId}`)
  }

  const hello = greeting()
  const name = prefs.firstName?.trim()
  const dateLine = `${capitalize(formatLong(today))}, semaine ${isoWeek(today)}`
  const title = name ? { lead: `${hello},`, em: name } : { lead: '', em: hello }
  const addName = !name && (
    <a href="#/reglages" className="font-medium text-accent-ink underline underline-offset-4">
      Ajouter ton prénom
    </a>
  )

  const dialog = eventId && <EventDialog key={eventId} id={eventId} onClose={() => setEventId(null)} />
  const today_ = <TodayPanel today={today} items={items} onOpen={open} />
  const menu = <MenuCard today={today} />
  const upcoming = <UpcomingCard today={today} items={items} onOpen={open} />

  if (phone) {
    return (
      <>
        <header className="mb-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted">{dateLine}</p>
            <div className="-mr-2 flex">
              <IconButton label="Thèmes" onClick={() => navigate('themes')}>
                <Palette size={20} aria-hidden />
              </IconButton>
              <IconButton label="Réglages" onClick={() => navigate('reglages')}>
                <Settings size={20} aria-hidden />
              </IconButton>
            </div>
          </div>
          <h1 className="page-title text-[2.5rem]">
            {title.lead} <em>{title.em}</em>
          </h1>
          {addName && <p className="mt-1 text-sm">{addName}</p>}
        </header>
        <div className="space-y-4">
          {today_}
          {menu}
          {upcoming}
        </div>
        <div className="mt-8">
          <GoalsSection today={today} compact />
        </div>
        {dialog}
      </>
    )
  }

  const meta = (
    <>
      Nous sommes le {formatLong(today)}, en semaine {isoWeek(today)}.{addName && <> {addName}.</>}
    </>
  )

  // Ordinateur : les objectifs et la semaine à gauche, la journée et le menu à droite.
  if (form === 'desktop') {
    return (
      <>
        <PageHeader lead={title.lead} em={title.em} meta={meta} />
        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(21rem,1fr)] items-start gap-8">
          <div className="space-y-8">
            <GoalsSection today={today} />
            {upcoming}
          </div>
          <div className="space-y-5">
            {today_}
            {menu}
          </div>
        </div>
        {dialog}
      </>
    )
  }

  // Tablette : la journée et le menu côte à côte, les objectifs en pleine largeur (frises lisibles).
  return (
    <>
      <PageHeader lead={title.lead} em={title.em} meta={meta} />
      <div className="grid grid-cols-2 items-start gap-5">
        {today_}
        <div className="space-y-5">
          {menu}
          {upcoming}
        </div>
      </div>
      <div className="mt-8">
        <GoalsSection today={today} />
      </div>
      {dialog}
    </>
  )
}
