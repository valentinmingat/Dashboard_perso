import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { navigate } from '../../app/router'
import { useSwipe, useToday } from '../../app/hooks'
import { Button, Card, IconButton } from '../../components/ui'
import { useCollection, useStore } from '../../store/StoreProvider'
import { addDays, capitalize, formatDayMonth, formatShort, formatWeekRange, formatWeekday, isoWeek, startOfWeek, weekDays } from '../../lib/dates'
import { findExact } from '../../lib/search'
import { SLOTS, addDish } from './meals'
import MealInput from './MealInput'

const isKey = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '')

// Un plat est relié à sa recette par identifiant (le nom suit les renommages),
// ou retrouvé par son nom exact si la recette a été créée après coup.
export function resolveDish(dish, recipes, byId) {
  return (dish.recipeId && byId[dish.recipeId]) || findExact(dish.text, recipes) || null
}

function DishChip({ dish, recipe, onRemove }) {
  const name = recipe ? recipe.name : dish.text
  return (
    <li
      className={`inline-flex max-w-full items-center rounded-full border text-[0.9375rem] ${
        recipe ? 'border-transparent bg-accent-soft text-accent-ink' : 'border-dashed border-line-strong text-ink'
      }`}
    >
      <button
        type="button"
        onClick={() =>
          recipe ? navigate(`cuisine/recette/${recipe.id}`) : navigate('cuisine/nouvelle', { params: { nom: dish.text } })
        }
        title={recipe ? 'Ouvrir la recette' : 'Créer cette recette dans le carnet'}
        className={`min-h-9 min-w-0 truncate pl-3 text-left font-medium ${recipe ? '' : 'italic'}`}
      >
        {name}
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Retirer « ${name} » du repas`}
        className="grid size-9 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100"
      >
        <X size={14} aria-hidden />
      </button>
    </li>
  )
}

function MealCell({ date, slot, dishes, recipes, byId, onChange, compact }) {
  const [adding, setAdding] = useState(false)
  const slotLabel = SLOTS.find((s) => s.id === slot).label.toLowerCase()
  return (
    <div className="min-w-0">
      {dishes.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {dishes.map((d, i) => (
            <DishChip
              key={`${d.recipeId || d.text}-${i}`}
              dish={d}
              recipe={resolveDish(d, recipes, byId)}
              onRemove={() => onChange(dishes.filter((_, j) => j !== i))}
            />
          ))}
        </ul>
      )}
      {adding ? (
        <div className={dishes.length ? 'mt-2' : ''}>
          <MealInput
            autoFocus
            recipes={recipes}
            label={`Plat du ${slotLabel}, ${formatWeekday(date)} ${formatDayMonth(date)}`}
            onAdd={(text) => onChange(addDish(dishes, text, recipes))}
            onDone={() => setAdding(false)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          aria-label={`Ajouter un plat au ${slotLabel}, ${formatWeekday(date)} ${formatDayMonth(date)}`}
          className={`inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm font-medium text-muted hover:text-accent-ink ${
            dishes.length ? 'mt-1 desktop:opacity-0 desktop:group-hover/row:opacity-100 desktop:focus-visible:opacity-100' : ''
          } ${compact ? '-ml-2' : '-ml-1'}`}
        >
          <Plus size={16} aria-hidden /> {dishes.length ? 'Ajouter' : 'Prévoir un plat'}
        </button>
      )}
    </div>
  )
}

function DayLabel({ date, today }) {
  const isToday = date === today
  return (
    <div>
      <p>
        <span className={`font-serif text-xl ${isToday ? 'text-accent-ink italic' : ''}`}>{capitalize(formatWeekday(date))}</span>{' '}
        <span className="text-sm whitespace-nowrap text-muted">{formatShort(date)}</span>
      </p>
      {isToday && <p className="text-sm font-medium text-accent-ink">Aujourd'hui</p>}
    </div>
  )
}

export default function MealWeek({ route, recipes }) {
  const { form } = useFormFactor()
  const today = useToday()
  const meals = useCollection('meals')
  const { put } = useStore()
  const date = isKey(route.params.date) ? route.params.date : today
  const days = weekDays(date)
  const phone = form === 'phone'
  const byId = useMemo(() => Object.fromEntries(recipes.map((r) => [r.id, r])), [recipes])
  const thisWeek = startOfWeek(date) === startOfWeek(today)

  const go = (d) => navigate('cuisine/semaine', { replace: true, params: { date: startOfWeek(d) === startOfWeek(today) ? undefined : d } })
  const swipe = useSwipe(() => go(addDays(date, 7)), () => go(addDays(date, -7)))
  const save = (day, slot) => (list) => put('meals', day, { [slot]: list })
  const planned = days.reduce((n, d) => n + SLOTS.filter((s) => meals[d]?.[s.id]?.length).length, 0)

  const toolbar = (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center">
        <IconButton label="Semaine précédente" onClick={() => go(addDays(date, -7))}>
          <ChevronLeft size={20} aria-hidden />
        </IconButton>
        <IconButton label="Semaine suivante" onClick={() => go(addDays(date, 7))}>
          <ChevronRight size={20} aria-hidden />
        </IconButton>
      </div>
      <div className="min-w-0">
        <p className="font-serif text-[1.375rem] leading-tight">Semaine {isoWeek(date)}</p>
        <p className="text-sm text-muted">
          {formatWeekRange(date)}, {planned ? `${planned} repas sur 14 prévus` : 'aucun repas prévu'}
        </p>
      </div>
      {!thisWeek && (
        <Button variant="secondary" size="sm" onClick={() => go(today)}>
          Cette semaine
        </Button>
      )}
    </div>
  )

  if (phone) {
    return (
      <div {...swipe}>
        {toolbar}
        <ol className="space-y-3">
          {days.map((d) => (
            <li key={d}>
              <Card className={`p-4 ${d === today ? 'border-accent-ink/50' : ''}`}>
                <DayLabel date={d} today={today} />
                <div className="mt-2 space-y-3">
                  {SLOTS.map((s) => (
                    <div key={s.id}>
                      <h3 className="mb-1 text-sm font-semibold text-muted">{s.label}</h3>
                      <MealCell
                        compact
                        date={d}
                        slot={s.id}
                        dishes={meals[d]?.[s.id] || []}
                        recipes={recipes}
                        byId={byId}
                        onChange={save(d, s.id)}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    )
  }

  // Tablette et ordinateur : un tableau, une ligne par jour, midi et soir côte à côte.
  return (
    <div>
      {toolbar}
      <div role="table" aria-label={`Repas de la semaine ${isoWeek(date)}`} className="rounded-card border border-line bg-card">
        <div role="row" className="grid grid-cols-[9.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-6 border-b border-line px-5 py-2.5 text-sm font-semibold text-muted desktop:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)]">
          <span role="columnheader">Jour</span>
          {SLOTS.map((s) => (
            <span key={s.id} role="columnheader">
              {s.label}
            </span>
          ))}
        </div>
        {days.map((d) => (
          <div
            key={d}
            role="row"
            className={`group/row grid grid-cols-[9.5rem_minmax(0,1fr)_minmax(0,1fr)] items-start gap-6 border-b border-line/70 px-5 py-3 last:border-b-0 desktop:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)] ${
              d === today ? 'bg-accent-soft/45' : ''
            }`}
          >
            <div role="rowheader" className="pt-0.5">
              <DayLabel date={d} today={today} />
            </div>
            {SLOTS.map((s) => (
              <div key={s.id} role="cell">
                <MealCell
                  date={d}
                  slot={s.id}
                  dishes={meals[d]?.[s.id] || []}
                  recipes={recipes}
                  byId={byId}
                  onChange={save(d, s.id)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        Les plats en pointillés ne sont pas dans ton carnet : touche-les pour en faire une recette.
      </p>
    </div>
  )
}
