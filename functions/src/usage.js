import { addDaysKey, zonedParts, zonedToEpoch } from './time.js'

// Garde-fou de consommation : une fois par heure, la fonction compare ce qui a été consommé
// aux quotas gratuits. À 50 % elle prévient, à 90 % elle se met en pause jusqu'à la remise à zéro.
// Les quotas gratuits se remettent à zéro à minuit, heure du Pacifique (9 h à Paris).

export const WARN_AT = 0.5
export const PAUSE_AT = 0.9
const QUOTA_ZONE = 'America/Los_Angeles'
const USER_ZONE = 'Europe/Paris'

export const QUOTAS = [
  { id: 'firestoreReads', label: 'Lectures Firestore', metric: 'firestore.googleapis.com/document/read_count', period: 'day', free: 50_000 },
  { id: 'firestoreWrites', label: 'Écritures Firestore', metric: 'firestore.googleapis.com/document/write_count', period: 'day', free: 20_000 },
  { id: 'firestoreDeletes', label: 'Suppressions Firestore', metric: 'firestore.googleapis.com/document/delete_count', period: 'day', free: 20_000 },
  { id: 'functionCalls', label: 'Appels des fonctions', metric: 'run.googleapis.com/request_count', period: 'month', free: 2_000_000 },
  // Les fonctions tournent avec 1 processeur : secondes facturées = secondes de processeur.
  {
    id: 'functionCpu',
    label: 'Temps de calcul des fonctions',
    metric: 'run.googleapis.com/container/billable_instance_time',
    period: 'month',
    free: 180_000,
    unit: 'secondes',
  },
]

export function periodBounds(period, now) {
  const today = zonedParts(now, QUOTA_ZONE).date
  if (period === 'day') {
    return {
      start: zonedToEpoch(today, '00:00', QUOTA_ZONE),
      end: zonedToEpoch(addDaysKey(today, 1), '00:00', QUOTA_ZONE),
      key: `day:${today}`,
    }
  }
  const [y, m] = today.split('-').map(Number)
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
  return {
    start: zonedToEpoch(`${today.slice(0, 7)}-01`, '00:00', QUOTA_ZONE),
    end: zonedToEpoch(next, '00:00', QUOTA_ZONE),
    key: `month:${today.slice(0, 7)}`,
  }
}

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const until = new Intl.DateTimeFormat('fr-FR', {
  timeZone: USER_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})
const TITLE = 'Consommation Firebase'

export function evaluateUsage(values, now, previous = {}) {
  const state = {
    warned: { ...previous.warned },
    paused: { ...previous.paused },
    pausedUntil: previous.pausedUntil && previous.pausedUntil > now ? previous.pausedUntil : null,
    errorDay: previous.errorDay || null,
  }
  const notices = []

  for (const q of QUOTAS) {
    const value = values[q.id]
    if (!Number.isFinite(value)) continue
    const ratio = value / q.free
    const { key, end } = periodBounds(q.period, now)
    const amount = `${number.format(value)}${q.unit ? ` ${q.unit}` : ''} ${q.period === 'day' ? "aujourd'hui" : 'ce mois-ci'}`
    const share = `soit ${Math.floor(ratio * 100)} % du gratuit`

    if (ratio >= PAUSE_AT && state.paused[q.id] !== key) {
      state.paused[q.id] = key
      state.pausedUntil = Math.max(state.pausedUntil || 0, end)
      notices.push({
        level: 'pause',
        title: TITLE,
        body: `${q.label} : ${amount}, ${share}. Notifications en pause jusqu’au ${until.format(new Date(end))}.`,
      })
    } else if (ratio >= WARN_AT && state.warned[q.id] !== key && state.paused[q.id] !== key) {
      state.warned[q.id] = key
      notices.push({
        level: 'warn',
        title: TITLE,
        body: `${q.label} : ${amount}, ${share} (${number.format(q.free)} par ${q.period === 'day' ? 'jour' : 'mois'}).`,
      })
    }
  }
  return { notices, state }
}

// La consommation n'a pas pu être lue : on prévient, une fois par jour au plus.
export function usageErrorNotice(reason, now, previous = {}) {
  const { key } = periodBounds('day', now)
  if (previous.errorDay === key) return { notice: null, state: previous }
  return {
    notice: {
      level: 'error',
      title: TITLE,
      body: `Je n’arrive pas à lire la consommation Firebase (${reason}). Le garde-fou ne fonctionne pas.`,
    },
    state: { ...previous, errorDay: key },
  }
}
