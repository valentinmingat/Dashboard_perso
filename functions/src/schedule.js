import { addDaysKey, isoWeekdayKey, zonedParts, zonedToEpoch } from './time.js'

// Planning des notifications d'un compte : rappels à leur heure, événements quelques minutes
// avant. Calculé à chaque modification et chaque nuit ; la fonction minute ne lit que lui.

export const DEFAULT_TIME_ZONE = 'Europe/Paris'
export const DEFAULT_NOTIFY = { reminders: true, eventLead: 10 }
// Au-delà de ce retard (panne, redémarrage), une notification n'est plus envoyée.
export const GRACE_MS = 15 * 60 * 1000
const MINUTE = 60 * 1000

// Même règle que dans l'app (src/features/reminders/logic.js).
export function isScheduledOn(r, key) {
  if (r.kind === 'daily') return !r.days?.length || r.days.includes(isoWeekdayKey(key))
  if (r.kind === 'once') return r.date === key
  return false
}

const isDoneOn = (r, key) => (r.kind === 'daily' ? Boolean(r.doneOn?.[key]) : Boolean(r.done))

function leadLabel(minutes) {
  if (minutes === 0) return 'Maintenant'
  if (minutes % 60 === 0) {
    const h = minutes / 60
    return `Dans ${h} heure${h > 1 ? 's' : ''}`
  }
  return `Dans ${minutes} minute${minutes > 1 ? 's' : ''}`
}

// Les éléments supprimés restent dans le cloud sous forme de marque `{ deleted: true }`.
const list = (value) =>
  (Array.isArray(value) ? value : Object.entries(value || {}).map(([id, doc]) => ({ id, ...doc }))).filter(
    (doc) => doc && !doc.deleted,
  )

export function notifySettings(prefs = {}) {
  const notify = { ...DEFAULT_NOTIFY, ...prefs.notify }
  return {
    timeZone: prefs.timeZone || DEFAULT_TIME_ZONE,
    reminders: notify.reminders !== false,
    // null ou false : pas de notification pour les événements.
    eventLead: Number.isFinite(notify.eventLead) && notify.eventLead >= 0 ? notify.eventLead : null,
  }
}

export function buildSchedule({ events, reminders, prefs } = {}, now) {
  const { timeZone, reminders: withReminders, eventLead } = notifySettings(prefs)
  const today = zonedParts(now, timeZone).date
  const items = []
  const add = (item) => {
    if (item.at >= now - GRACE_MS) items.push(item)
  }

  if (eventLead !== null) {
    const last = addDaysKey(today, 2)
    for (const e of list(events)) {
      if (!e?.date || e.allDay || !e.start || e.date < today || e.date > last) continue
      const span = e.end ? `de ${e.start} à ${e.end}` : `à ${e.start}`
      add({
        at: zonedToEpoch(e.date, e.start, timeZone) - eventLead * MINUTE,
        title: e.title,
        body: `${leadLabel(eventLead)}, ${span}`,
        url: `#/agenda?vue=jour&date=${e.date}`,
        tag: `event-${e.id}-${e.date}`,
      })
    }
  }

  if (withReminders) {
    for (const r of list(reminders)) {
      if (!r?.time || (r.kind !== 'once' && r.kind !== 'daily')) continue
      for (const day of [today, addDaysKey(today, 1)]) {
        if (!isScheduledOn(r, day) || isDoneOn(r, day)) continue
        add({
          at: zonedToEpoch(day, r.time, timeZone),
          title: r.title,
          body: `${r.important ? 'Rappel important' : 'Rappel'} à ${r.time}`,
          url: `#/rappels?ouvrir=${r.id}`,
          tag: `reminder-${r.id}-${day}`,
        })
      }
    }
  }

  items.sort((a, b) => a.at - b.at || a.tag.localeCompare(b.tag))
  return { items, timeZone, rebuildAt: zonedToEpoch(addDaysKey(today, 1), '00:01', timeZone) }
}

// À envoyer maintenant : arrivé depuis le dernier passage (`sentUpTo`), et pas trop en retard.
export const dueItems = (schedule, now, sentUpTo) =>
  schedule.items.filter((i) => i.at > sentUpTo && i.at <= now && i.at >= now - GRACE_MS)

// Prochain instant où la fonction minute doit s'occuper de ce compte.
export function nextWake(schedule, sentUpTo) {
  const upcoming = schedule.items.find((i) => i.at > sentUpTo)
  return upcoming ? Math.min(upcoming.at, schedule.rebuildAt) : schedule.rebuildAt
}
