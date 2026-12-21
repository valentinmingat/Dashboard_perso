import { addDays } from '../../lib/dates'

// Tout ce qui a une date, rangé par jour entre `from` et `to` :
// événements (y compris sur plusieurs jours), rappels ponctuels et jalons d'objectifs.
export function itemsByDay(data, from, to) {
  const days = {}
  const push = (key, item) => {
    if (key >= from && key <= to) (days[key] ||= []).push(item)
  }

  for (const [id, e] of Object.entries(data.events || {})) {
    if (!e?.date) continue
    const end = e.endDate && e.endDate > e.date ? e.endDate : e.date
    for (let key = e.date < from ? from : e.date; key <= end && key <= to; key = addDays(key, 1)) {
      push(key, {
        type: 'event',
        id,
        title: e.title,
        time: e.allDay ? null : e.start || null,
        end: e.allDay ? null : e.end || null,
        group: e.group,
        multiDay: end !== e.date,
      })
    }
  }

  for (const [id, r] of Object.entries(data.reminders || {})) {
    if (r?.kind === 'once' && r.date) {
      push(r.date, { type: 'reminder', id, title: r.title, time: r.time || null, done: Boolean(r.done), important: Boolean(r.important) })
    }
  }

  for (const [goalId, g] of Object.entries(data.goals || {})) {
    if (!g || g.archived) continue
    for (const m of g.milestones || []) {
      if (m.date) push(m.date, { type: 'milestone', id: m.id, goalId, title: m.title, goalTitle: g.title, time: null, done: Boolean(m.done) })
    }
  }

  for (const list of Object.values(days)) {
    list.sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title, 'fr'))
  }
  return days
}
