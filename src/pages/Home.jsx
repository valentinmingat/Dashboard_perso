import { ChevronRight, LayoutGrid } from 'lucide-react'
import { modules } from '../modules'
import { navigate } from '../lib/useHashRoute'
import { formatLong, toKey } from '../lib/dates'
import { Card } from '../components/ui'
import SyncBadge from '../components/SyncBadge'

function greeting() {
  const h = new Date().getHours()
  return h < 5 || h >= 18 ? 'Bonsoir' : 'Bonjour'
}

export default function Home() {
  return (
    <>
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600 first-letter:uppercase dark:text-slate-400">{formatLong(toKey())}</p>
          <h1 className="text-2xl font-bold">{greeting()}</h1>
        </div>
        <SyncBadge />
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {modules.map(({ id, title, icon: Icon, accent, Card: Summary }) => (
          <Card
            key={id}
            as="button"
            type="button"
            onClick={() => navigate(id)}
            className="text-left transition-transform active:scale-[0.99]"
          >
            <div className="mb-3 flex items-center gap-2">
              <span className={`grid size-8 place-items-center rounded-lg ${accent}`}>
                <Icon size={18} aria-hidden />
              </span>
              <h2 className="flex-1 font-semibold">{title}</h2>
              <ChevronRight size={18} className="text-slate-500 dark:text-slate-400" aria-hidden />
            </div>
            <Summary />
          </Card>
        ))}

        <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
          <LayoutGrid size={22} aria-hidden />
          Tes autres applications arriveront ici.
        </div>
      </div>
    </>
  )
}
