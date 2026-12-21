import { addDays, capitalize, isoWeekday, relativeDay } from '../../lib/dates'

// Types : 'once' (une date), 'daily' (tous les jours ou certains jours), 'someday' (sans échéance).

export function isScheduledOn(r, key) {
  if (r.kind === 'daily') return !r.days?.length || r.days.includes(isoWeekday(key))
  if (r.kind === 'once') return r.date === key
  return false
}

export const isDoneOn = (r, key) => (r.kind === 'daily' ? Boolean(r.doneOn?.[key]) : Boolean(r.done))

export const isOverdue = (r, today) => r.kind === 'once' && !r.done && r.date < today

const byTitle = (a, b) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })
const byTime = (a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || byTitle(a, b)
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || byTime(a, b)

export const LISTS = [
  { id: 'today', label: "Aujourd'hui" },
  { id: 'important', label: 'Importants' },
  { id: 'planned', label: 'Planifiés' },
  { id: 'daily', label: 'Quotidiens' },
  { id: 'someday', label: 'Sans échéance' },
  { id: 'done', label: 'Terminés' },
]

export function listFor(list, reminders, today) {
  switch (list) {
    case 'today':
      return reminders
        .filter(
          (r) =>
            (r.kind === 'once' && (r.date === today || isOverdue(r, today))) ||
            (r.kind === 'daily' && isScheduledOn(r, today)),
        )
        .sort((a, b) => {
          const done = Number(isDoneOn(a, today)) - Number(isDoneOn(b, today))
          if (done) return done
          const late = Number(isOverdue(b, today)) - Number(isOverdue(a, today))
          if (late) return late
          return isOverdue(a, today) ? byDate(a, b) : byTime(a, b)
        })
    case 'important': {
      const rank = { once: 0, daily: 1, someday: 2 }
      return reminders
        .filter((r) => r.important && (r.kind === 'daily' || !r.done))
        .sort((a, b) => rank[a.kind] - rank[b.kind] || byDate(a, b))
    }
    case 'planned':
      return reminders.filter((r) => r.kind === 'once' && !r.done && r.date > today).sort(byDate)
    case 'daily':
      return reminders.filter((r) => r.kind === 'daily').sort(byTime)
    case 'someday':
      return reminders
        .filter((r) => r.kind === 'someday' && !r.done)
        .sort((a, b) => Number(Boolean(b.important)) - Number(Boolean(a.important)) || byTitle(a, b))
    case 'done':
      return reminders.filter((r) => r.kind !== 'daily' && r.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0))
    default:
      return []
  }
}

// Champs à écrire pour cocher / décocher un rappel à la date `today`.
export function togglePatch(r, today) {
  if (r.kind === 'daily') {
    const cutoff = addDays(today, -90)
    const doneOn = {}
    for (const [key, value] of Object.entries(r.doneOn || {})) {
      if (value && key >= cutoff && key !== today) doneOn[key] = true
    }
    if (!r.doneOn?.[today]) doneOn[today] = true
    return { doneOn }
  }
  return r.done ? { done: false, doneAt: null } : { done: true, doneAt: Date.now() }
}

const DAY_NAMES = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']

function daysLabel(days = []) {
  const set = [...new Set(days)].sort((a, b) => a - b)
  if (!set.length || set.length === 7) return 'Tous les jours'
  if (set.join() === '1,2,3,4,5') return 'En semaine'
  if (set.join() === '6,7') return 'Le week-end'
  return capitalize(set.map((d) => DAY_NAMES[d - 1]).join(', '))
}

export function scheduleLabel(r, today) {
  const at = r.time ? ` à ${r.time}` : ''
  if (r.kind === 'daily') return daysLabel(r.days) + at
  if (r.kind === 'once') return capitalize(relativeDay(r.date, today)) + at
  return 'Sans échéance'
}
