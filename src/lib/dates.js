// Identifiants de date au format YYYY-MM-DD, en heure locale.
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

const longFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const shortFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'narrow' })

export const formatLong = (key) => longFmt.format(fromKey(key))
export const formatWeekday = (key) => shortFmt.format(fromKey(key))
