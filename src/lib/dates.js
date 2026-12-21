// Dates au format YYYY-MM-DD, en heure locale. Semaines du lundi au dimanche (ISO 8601).

export function toKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key, n) {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function lastDays(n, end = toKey()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1))
}

// Nombre de jours de `from` à `to` (négatif si `to` est avant), insensible aux changements d'heure.
export function daysBetween(from, to) {
  const utc = (key) => {
    const [y, m, d] = key.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(to) - utc(from)) / 86400000)
}

// Lundi = 1 … dimanche = 7.
export function isoWeekday(key) {
  const day = fromKey(key).getDay()
  return day === 0 ? 7 : day
}

export const startOfWeek = (key) => addDays(key, 1 - isoWeekday(key))

export function weekDays(key) {
  const monday = startOfWeek(key)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

// Numéro de semaine ISO : la semaine qui contient le jeudi appartient à l'année de ce jeudi.
export function isoWeek(key) {
  const thursday = addDays(key, 4 - isoWeekday(key))
  return Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1
}

export function addMonths(key, n) {
  const [y, m, d] = key.split('-').map(Number)
  const target = new Date(y, m - 1 + n, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return toKey(new Date(target.getFullYear(), target.getMonth(), Math.min(d, lastDay)))
}

// Semaines complètes (lundi → dimanche) qui couvrent le mois de `key`.
export function monthGrid(key) {
  const [y, m] = key.split('-').map(Number)
  const first = toKey(new Date(y, m - 1, 1))
  const last = toKey(new Date(y, m, 0))
  const weeks = []
  for (let monday = startOfWeek(first); monday <= last; monday = addDays(monday, 7)) {
    weeks.push({ week: isoWeek(monday), days: weekDays(monday) })
  }
  return weeks
}

export const sameMonth = (a, b) => a.slice(0, 7) === b.slice(0, 7)

const fmt = (options) => new Intl.DateTimeFormat('fr-FR', options)
const longFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const dayMonthFmt = fmt({ day: 'numeric', month: 'long' })
const shortFmt = fmt({ day: 'numeric', month: 'short' })
const fullFmt = fmt({ day: 'numeric', month: 'long', year: 'numeric' })
const monthYearFmt = fmt({ month: 'long', year: 'numeric' })
const weekdayFmt = fmt({ weekday: 'long' })
const weekdayShortFmt = fmt({ weekday: 'short' })

export const formatLong = (key) => longFmt.format(fromKey(key)) // lundi 21 décembre
export const formatDayMonth = (key) => dayMonthFmt.format(fromKey(key)) // 21 décembre
export const formatShort = (key) => shortFmt.format(fromKey(key)) // 21 déc.
export const formatFull = (key) => fullFmt.format(fromKey(key)) // 21 décembre 2026
export const formatMonthYear = (key) => monthYearFmt.format(fromKey(key)) // décembre 2026
export const formatWeekday = (key) => weekdayFmt.format(fromKey(key)) // lundi
export const formatWeekdayShort = (key) => weekdayShortFmt.format(fromKey(key)).replace('.', '') // lun
export const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

// « aujourd'hui », « demain », « jeudi », « 5 janv. », « il y a 6 j »…
export function relativeDay(key, today = toKey()) {
  const diff = daysBetween(today, key)
  if (diff === 0) return "aujourd'hui"
  if (diff === 1) return 'demain'
  if (diff === -1) return 'hier'
  if (diff < 0) return `il y a ${-diff} j`
  if (diff < 7) return formatWeekday(key)
  return formatShort(key)
}

// Libellé de période de semaine : « 21 – 27 déc. » ou « 28 déc. – 3 janv. »
export function formatWeekRange(key) {
  const days = weekDays(key)
  const [a, b] = [days[0], days[6]]
  return sameMonth(a, b) ? `${fromKey(a).getDate()} – ${formatShort(b)}` : `${formatShort(a)} – ${formatShort(b)}`
}

export const minutesOf = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const nowTime = (d = new Date()) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
