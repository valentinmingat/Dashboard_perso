import { addDays, capitalize, formatWeekday } from '../../lib/dates'
import { SLOTS } from '../cuisine/meals'

// Ce que l'écran d'accueil choisit de montrer, bloc par bloc.

// Objectifs : les échéances les plus proches (une échéance dépassée d'abord).
// Un objectif sans échéance, atteint ou archivé n'y figure pas.
export function nearestGoals(goals = [], limit = 2) {
  return goals
    .filter((g) => !g.archived && !g.achieved && g.targetDate)
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate) || (a.createdAt || 0) - (b.createdAt || 0))
    .slice(0, limit)
}

// À venir : les prochains événements qui commencent entre demain et J+7.
// Ce qui a déjà commencé figure dans « Aujourd'hui » ; un événement sur plusieurs jours compte une fois.
export function upcomingEvents(events = {}, today, limit = 3, days = 7) {
  const from = addDays(today, 1)
  const to = addDays(today, days)
  return Object.entries(events || {})
    .filter(([, e]) => e?.date && e.date >= from && e.date <= to)
    .map(([id, e]) => ({
      type: 'event',
      id,
      title: e.title,
      date: e.date,
      time: e.allDay ? null : e.start || null,
      end: e.allDay ? null : e.end || null,
      group: e.group,
      multiDay: Boolean(e.endDate && e.endDate > e.date),
    }))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title, 'fr'),
    )
    .slice(0, limit)
}

// Heure à partir de laquelle un repas est passé : le suivant devient le prochain.
const MEAL_ENDS = { midi: '14:00', soir: '21:00' }

function mealLabel(date, slot, today) {
  const name = slot.label.toLowerCase()
  if (date === today) return `Ce ${name}`
  if (date === addDays(today, 1)) return `Demain ${name}`
  return `${capitalize(formatWeekday(date))} ${name}`
}

// Au menu : les prochains repas dans le temps, prévus ou non (un repas vide invite à le prévoir).
export function nextMeals(meals = {}, today, time, count = 2) {
  const list = []
  for (let date = today; list.length < count; date = addDays(date, 1)) {
    for (const slot of SLOTS) {
      if (list.length === count) break
      if (date === today && time >= (MEAL_ENDS[slot.id] || '24:00')) continue
      list.push({ date, slot: slot.id, label: mealLabel(date, slot, today), dishes: meals?.[date]?.[slot.id] || [] })
    }
  }
  return list
}
