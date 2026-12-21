import { Fragment, useMemo, useState } from 'react'
import { ChevronRight, Palette, Settings } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { navigate, routeUrl } from '../../app/router'
import { useNowTime, useToday } from '../../app/hooks'
import { PageHeader } from '../../components/Shell'
import { Button, Card, Check, EmptyState, IconButton, Panel, ScrollArea, SectionTitle } from '../../components/ui'
import { useCollection, useList, usePrefs, useStore } from '../../store/StoreProvider'
import { capitalize, formatLong, isoWeek, relativeDay } from '../../lib/dates'
import { isDoneOn, isOverdue, listFor, scheduleLabel, togglePatch } from '../reminders/logic'
import AddReminder from '../reminders/AddReminder'
import ReminderDialog from '../reminders/ReminderDialog'
import { itemsByDay } from '../agenda/items'
import DayList, { ItemMark } from '../agenda/DayList'
import EventDialog from '../agenda/EventDialog'
import { Timeline } from '../goals/Timeline'
import { achievePatch, deadlineLabel, deadlineShort, nextStepLine, progress } from '../goals/logic'
import { resolveDish } from '../cuisine/MealWeek'
import { nearestGoals, nextMeals, upcomingEvents } from './logic'

const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`

function greeting(date = new Date()) {
  const h = date.getHours()
  return h >= 18 || h < 4 ? 'Bonsoir' : 'Bonjour'
}

// Le panneau inversé de l'écran : la journée en cours, en entier.
// `split` : l'agenda et les rappels côte à côte. `fit` (ordinateur) : le panneau tient dans la hauteur
// qui lui reste, et une colonne trop longue défile à l'intérieur au lieu d'allonger la page.
function TodayPanel({ today, items, onOpen, split, fit }) {
  const { put } = useStore()
  const reminders = useList('reminders')
  const [adding, setAdding] = useState(false)
  const list = listFor('today', reminders, today)
  const agenda = (items[today] || []).filter((i) => i.type !== 'reminder')
  const todo = list.filter((r) => !isDoneOn(r, today)).length
  const events = agenda.filter((i) => i.type === 'event').length
  const summary =
    [events && plural(events, 'événement'), todo && `${plural(todo, 'rappel')} à faire`].filter(Boolean).join(', ') ||
    (list.length ? 'Tous les rappels sont faits' : 'Rien de prévu')

  const reminderList = list.length > 0 && (
    <ul>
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
              className={`min-w-0 flex-1 text-left ${split ? 'py-1.5 leading-snug' : 'py-2.5'}`}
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
  )
  const heading = 'flex min-h-8 items-center justify-between gap-2 text-sm font-semibold text-panel-muted'

  return (
    <Panel className={`p-5 big:px-6 ${fit ? 'flex min-h-0 flex-col' : 'big:py-6'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-serif text-[1.875rem] leading-tight font-medium">Aujourd'hui</h2>
        <span className="text-sm text-panel-muted">{summary}</span>
      </div>
      {split ? (
        <div className={`mt-3 grid grid-cols-2 gap-x-7 ${fit ? 'min-h-0 grid-rows-1' : ''}`}>
          <section aria-label="Agenda du jour" className="flex min-h-0 flex-col">
            <h3 className={heading}>Agenda</h3>
            <ScrollArea className="-mx-4">
              <DayList items={agenda} onOpen={onOpen} tone="panel" dense empty="Rien à l'agenda." />
            </ScrollArea>
          </section>
          <section aria-label="Rappels du jour" className="flex min-h-0 flex-col">
            <div className={heading}>
              <h3>Rappels</h3>
              <span className="-mr-2">
                <AddReminder tone="panel" compact onClick={() => setAdding(true)} />
              </span>
            </div>
            {/* Marge intérieure : la case à cocher déborde à gauche, le défilement la rognerait. */}
            <ScrollArea className="-mx-2.5 px-2.5">
              {reminderList || <p className="py-2 text-sm text-panel-muted">Aucun rappel aujourd'hui.</p>}
            </ScrollArea>
          </section>
        </div>
      ) : (
        <>
          {agenda.length > 0 && (
            <div className="-mx-4 mt-3">
              <DayList items={agenda} onOpen={onOpen} tone="panel" />
            </div>
          )}
          {reminderList && (
            <div className={agenda.length ? 'mt-2 border-t border-panel-line pt-2' : 'mt-3'}>{reminderList}</div>
          )}
          <div className="mt-4">
            <AddReminder tone="panel" onClick={() => setAdding(true)} />
          </div>
        </>
      )}
      {adding && <ReminderDialog today={today} onClose={() => setAdding(false)} />}
    </Panel>
  )
}

// Les trois prochains événements des sept jours qui viennent. Ordinateur et tablette : une ligne
// par événement, le jour écrit une seule fois. Téléphone (`grouped`) : sous un intertitre par jour.
function UpcomingCard({ today, events, onOpen, grouped }) {
  const dayLabel = (date) => capitalize(relativeDay(date, today))
  let body
  if (!events.length) {
    body = <p className="px-5 pt-1 pb-3 text-[0.9375rem] text-muted">Rien dans les sept prochains jours.</p>
  } else if (grouped) {
    const days = []
    for (const e of events) {
      if (days.at(-1)?.date !== e.date) days.push({ date: e.date, list: [] })
      days.at(-1).list.push(e)
    }
    body = days.map(({ date, list }) => (
      <section key={date} aria-label={dayLabel(date)}>
        <h3 className="px-5 pt-2 text-sm font-semibold text-muted">{dayLabel(date)}</h3>
        <div className="px-1">
          <DayList items={list} onOpen={onOpen} />
        </div>
      </section>
    ))
  } else {
    body = (
      <ul className="mt-1">
        {events.map((e, i) => {
          const first = i === 0 || events[i - 1].date !== e.date
          return (
            <li key={e.id} className={first && i > 0 ? 'border-t border-line/70' : ''}>
              <button
                type="button"
                onClick={() => onOpen(e)}
                className="grid w-full grid-cols-[5.25rem_3rem_minmax(0,1fr)] items-start gap-x-3 px-5 py-1.5 text-left transition-colors hover:bg-ink/4"
              >
                <span className="pt-px text-sm font-semibold text-muted">
                  {first ? dayLabel(e.date) : <span className="sr-only">{dayLabel(e.date)}</span>}
                </span>
                <span className="pt-px text-sm text-muted tabular-nums">{e.time || 'Journée'}</span>
                <span className="flex min-w-0 items-start gap-2.5">
                  <ItemMark item={e} className="mt-[0.2rem]" />
                  <span className="min-w-0 font-medium">{e.title}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    )
  }
  return (
    <Card className="shrink-0 pt-4 pb-1.5">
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
      {body}
    </Card>
  )
}

// Les deux objectifs dont l'échéance est la plus proche. `compact` (téléphone) : une barre de progression ;
// sinon la frise des jalons, resserrée (`dense`) dans la colonne de droite de l'ordinateur.
function GoalsBlock({ today, compact, dense, fit }) {
  const goals = useList('goals')
  const { put } = useStore()
  const shown = nearestGoals(goals)
  const active = goals.some((g) => !g.archived && !g.achieved)
  const toggle = (goal) => (m) =>
    put('goals', goal.id, { milestones: goal.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) })
  const toggleGoal = (goal) => () => put('goals', goal.id, achievePatch(goal, today))

  let body
  if (!shown.length) {
    body = active ? (
      <EmptyState title="Aucune échéance en vue" action={<Button onClick={() => navigate('objectifs')}>Voir les objectifs</Button>}>
        Donne une échéance à un objectif pour le suivre ici.
      </EmptyState>
    ) : (
      <EmptyState title="Aucun objectif en cours" action={<Button onClick={() => navigate('objectifs')}>Fixer un objectif</Button>}>
        Une échéance et quelques jalons : ta progression s'affichera ici.
      </EmptyState>
    )
  } else if (compact) {
    body = (
      <ul className="space-y-2.5">
        {shown.map((g) => {
          const pct = Math.round(progress(g) * 100)
          return (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => navigate(`objectifs/${g.id}`)}
                className="flex w-full items-center gap-3 rounded-card border border-line bg-card p-4 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-xl leading-snug">{g.title}</span>
                  <span className="block text-sm text-muted">{deadlineLabel(g, today)}</span>
                  <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="mt-1.5 block text-sm">{nextStepLine(g, today)}</span>
                </span>
                <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
              </button>
            </li>
          )
        })}
      </ul>
    )
  } else {
    const cards = shown.map((g) => (
      <Card as="article" key={g.id} className={dense ? 'px-5 py-4' : 'p-5 desktop:p-6'}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <button
            type="button"
            onClick={() => navigate(`objectifs/${g.id}`)}
            className={`text-left font-serif leading-tight font-medium hover:text-accent-ink ${dense ? 'text-xl' : 'text-2xl'}`}
          >
            {g.title}
          </button>
          {/* Resserré : la date de l'échéance est déjà sous le drapeau de la frise. */}
          <span className="text-sm text-muted">{dense ? deadlineShort(g, today) : deadlineLabel(g, today)}</span>
        </div>
        <div className={dense ? 'mt-3' : 'mt-5'}>
          <Timeline goal={g} dense={dense} onToggle={toggle(g)} onToggleGoal={toggleGoal(g)} />
        </div>
      </Card>
    ))
    // Marge intérieure : le défilement éventuel ne rogne ni les bords des cartes ni le contour de focus.
    body = fit ? <ScrollArea className="-m-1 space-y-3 p-1">{cards}</ScrollArea> : <div className="space-y-3">{cards}</div>
  }

  return (
    <section className={fit ? 'flex min-h-0 flex-col' : ''}>
      <SectionTitle
        className="mb-3 shrink-0"
        action={
          shown.length > 0 && (
            <Button variant="ghost" size="sm" className="-mr-2" onClick={() => navigate('objectifs')}>
              Tout voir <ChevronRight size={16} aria-hidden />
            </Button>
          )
        }
      >
        Objectifs
      </SectionTitle>
      {body}
    </section>
  )
}

// Les deux prochains repas, prévus ou non : ce midi et ce soir le matin, puis ce soir et demain midi…
function MenuCard({ today }) {
  const meals = useCollection('meals')
  const recipes = useList('recipes')
  const time = useNowTime()
  const byId = useMemo(() => Object.fromEntries(recipes.map((r) => [r.id, r])), [recipes])
  const next = nextMeals(meals, today, time)
  return (
    <Card className="shrink-0 px-5 py-4">
      <SectionTitle
        action={
          <Button variant="ghost" size="sm" className="-mr-2" onClick={() => navigate('cuisine/semaine')}>
            La semaine <ChevronRight size={16} aria-hidden />
          </Button>
        }
      >
        Au menu
      </SectionTitle>
      <dl className="mt-2 space-y-2">
        {next.map((m) => (
          <div key={`${m.date}-${m.slot}`} className="flex gap-4">
            <dt className="w-24 shrink-0 pt-0.5 text-sm text-muted">{m.label}</dt>
            {/* Les plats à la suite, séparés par des virgules (des liens en ligne : la virgule suit le mot). */}
            <dd className="min-w-0 flex-1 font-serif text-lg leading-snug">
              {m.dishes.length ? (
                m.dishes.map((d, i) => {
                  const recipe = resolveDish(d, recipes, byId)
                  const path = recipe && `cuisine/recette/${recipe.id}`
                  return (
                    <Fragment key={i}>
                      {i > 0 && ', '}
                      {recipe ? (
                        <a
                          href={routeUrl(path)}
                          onClick={(e) => {
                            e.preventDefault()
                            navigate(path)
                          }}
                          className="underline decoration-line-strong underline-offset-4 hover:decoration-accent-ink"
                        >
                          {recipe.name}
                        </a>
                      ) : (
                        <span className="italic">{d.text}</span>
                      )}
                    </Fragment>
                  )
                })
              ) : (
                <span className="block pt-0.5 font-sans text-sm text-muted">Rien de prévu</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

export default function Home() {
  const { form } = useFormFactor()
  const today = useToday()
  const { data } = useStore()
  const [prefs] = usePrefs()
  const [eventId, setEventId] = useState(null)
  const items = useMemo(() => itemsByDay(data, today, today), [data, today])
  const upcoming = useMemo(() => upcomingEvents(data.events, today), [data.events, today])
  const phone = form === 'phone'
  const desktop = form === 'desktop'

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
  const today_ = <TodayPanel today={today} items={items} onOpen={open} split={!phone} fit={desktop} />
  const upcoming_ = <UpcomingCard today={today} events={upcoming} onOpen={open} grouped={phone} />
  const goals = <GoalsBlock today={today} compact={phone} dense={desktop} fit={desktop} />
  const menu = <MenuCard today={today} />

  // Téléphone : les blocs l'un sous l'autre, dans l'ordre de lecture de la journée.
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
          {upcoming_}
        </div>
        <div className="mt-8">{goals}</div>
        <div className="mt-4">{menu}</div>
        {dialog}
      </>
    )
  }

  const meta = (
    <span className="flex flex-wrap gap-x-4">
      <span>{dateLine}</span>
      {addName}
    </span>
  )

  // Tablette : même ordre ; l'agenda et les rappels côte à côte, les frises en pleine largeur.
  if (!desktop) {
    return (
      <>
        <PageHeader lead={title.lead} em={title.em} meta={meta} />
        <div className="space-y-5">
          {today_}
          {upcoming_}
        </div>
        <div className="mt-8 space-y-5">
          {goals}
          {menu}
        </div>
        {dialog}
      </>
    )
  }

  // Ordinateur : tout l'écran sans défiler. La journée au centre, ce qui vient dessous ;
  // les objectifs à droite, le menu dessous. Hauteur : l'écran moins les marges de <main> (Shell :
  // 2,25rem en haut, 3rem en bas), dont la marge du bas est réduite de moitié ici (-mb-6).
  return (
    <div className="-mb-6 flex h-[calc(100dvh-3.75rem)] min-h-[34rem] flex-col">
      <PageHeader lead={title.lead} em={title.em} meta={meta} tight className="shrink-0" />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] grid-rows-1 gap-6">
        <div className="flex min-h-0 flex-col gap-4">
          {today_}
          {upcoming_}
        </div>
        <div className="flex min-h-0 flex-col gap-4">
          {goals}
          {menu}
        </div>
      </div>
      {dialog}
    </div>
  )
}
