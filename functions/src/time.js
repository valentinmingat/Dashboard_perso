// Heures locales sans dépendre du fuseau du serveur (UTC) : tout passe par un fuseau explicite.

const partsFormatters = new Map()
function formatter(timeZone) {
  if (!partsFormatters.has(timeZone)) {
    partsFormatters.set(
      timeZone,
      new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    )
  }
  return partsFormatters.get(timeZone)
}

function fields(epoch, timeZone) {
  const out = {}
  for (const { type, value } of formatter(timeZone).formatToParts(new Date(epoch))) out[type] = value
  return out
}

// Décalage du fuseau à cet instant, en millisecondes (Paris en hiver : +3 600 000).
function offset(epoch, timeZone) {
  const f = fields(epoch, timeZone)
  const asUtc = Date.UTC(+f.year, +f.month - 1, +f.day, +f.hour, +f.minute, +f.second)
  return asUtc - Math.floor(epoch / 1000) * 1000
}

const pad = (n) => String(n).padStart(2, '0')

export function addDaysKey(key, n) {
  const [y, m, d] = key.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}

export function isoWeekdayKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7
}

// « 2026-12-21 » + « 09:30 » à Paris → instant (ms).
export function zonedToEpoch(dateKey, hhmm, timeZone) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const [h, mi] = hhmm.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, h, mi)
  const first = guess - offset(guess, timeZone)
  // Un second passage corrige les jours de changement d'heure.
  return guess - offset(first, timeZone)
}

// Instant → { date: 'AAAA-MM-JJ', time: 'HH:MM', weekday: 1 (lundi) à 7 (dimanche) }.
export function zonedParts(epoch, timeZone) {
  const f = fields(epoch, timeZone)
  const date = `${f.year}-${f.month}-${f.day}`
  return { date, time: `${f.hour}:${f.minute}`, weekday: isoWeekdayKey(date) }
}
