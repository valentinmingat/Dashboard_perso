import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from 'recharts'
import { useCollection } from '../../store/StoreProvider'
import { formatWeekday, lastDays, toKey } from '../../lib/dates'

const hasText = (e) => Boolean(e?.text?.trim())

function streak(entries) {
  let n = 0
  let day = toKey()
  // La série continue si aujourd'hui n'est pas encore écrit.
  if (!hasText(entries[day])) day = lastDays(2)[0]
  while (hasText(entries[day])) {
    n++
    day = lastDays(2, day)[0]
  }
  return n
}

export default function JournalCard() {
  const entries = useCollection('journal')
  const days = lastDays(14)
  const chart = days.map((d) => ({ d, words: entries[d]?.text?.trim().split(/\s+/).filter(Boolean).length || 0 }))
  const written7 = days.slice(-7).filter((d) => hasText(entries[d])).length
  const today = hasText(entries[toKey()])

  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-3xl font-bold leading-none">{streak(entries)}</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">jour(s) d'affilée</p>
        </div>
        <p className="text-right text-xs text-slate-600 dark:text-slate-400">
          {written7}/7 cette semaine
          <br />
          {today ? "Écrit aujourd'hui ✓" : "Pas encore écrit aujourd'hui"}
        </p>
      </div>
      <div className="h-20 text-slate-600 dark:text-slate-400" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="d"
              tickFormatter={formatWeekday}
              tickLine={false}
              axisLine={false}
              interval={0}
              tick={{ fontSize: 10, fill: 'currentColor' }}
              height={20}
            />
            <Bar dataKey="words" radius={[3, 3, 0, 0]} minPointSize={2}>
              {chart.map((p) => (
                <Cell key={p.d} className={p.words ? 'fill-indigo-500' : 'fill-slate-300 dark:fill-slate-700'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
