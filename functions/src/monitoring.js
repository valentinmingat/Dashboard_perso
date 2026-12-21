import { QUOTAS, periodBounds } from './usage.js'

// Lit la consommation dans Cloud Monitoring (API REST, jeton du compte de service de la fonction).
// Gratuit à cette échelle : le premier million de séries lues par mois est offert.

async function accessToken() {
  const res = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', {
    headers: { 'Metadata-Flavor': 'Google' },
  })
  if (!res.ok) throw new Error(`jeton indisponible (${res.status})`)
  return (await res.json()).access_token
}

const projectId = () => process.env.GCLOUD_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || '{}').projectId

async function total(token, metric, start, end) {
  const params = new URLSearchParams({
    filter: `metric.type = "${metric}"`,
    'interval.startTime': new Date(start).toISOString(),
    'interval.endTime': new Date(end).toISOString(),
    'aggregation.alignmentPeriod': '3600s',
    'aggregation.perSeriesAligner': 'ALIGN_SUM',
    'aggregation.crossSeriesReducer': 'REDUCE_SUM',
  })
  const res = await fetch(`https://monitoring.googleapis.com/v3/projects/${projectId()}/timeSeries?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.error?.status || `HTTP ${res.status}`)
  let sum = 0
  for (const series of body.timeSeries || []) {
    for (const p of series.points || []) sum += Number(p.value.int64Value ?? p.value.doubleValue ?? 0)
  }
  return sum
}

export async function readUsage(now) {
  const token = await accessToken()
  const values = {}
  for (const q of QUOTAS) values[q.id] = await total(token, q.metric, periodBounds(q.period, now).start, now)
  return values
}
