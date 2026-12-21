import { House, Settings } from 'lucide-react'
import { navigate } from '../lib/useHashRoute'

const tabs = [
  { id: 'home', label: 'Accueil', icon: House },
  { id: 'settings', label: 'Réglages', icon: Settings },
]

export default function Layout({ route, children }) {
  const active = route === 'settings' ? 'settings' : 'home'
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <main className="flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">{children}</main>
      <nav
        className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/90"
        aria-label="Navigation principale"
      >
        <ul className="mx-auto flex max-w-2xl">
          {tabs.map(({ id, label, icon: Icon }) => {
            const on = active === id
            return (
              <li key={id} className="flex-1">
                <button
                  type="button"
                  onClick={() => navigate(id)}
                  aria-current={on ? 'page' : undefined}
                  className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                    on ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Icon size={22} aria-hidden />
                  {label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

// En-tête des pages d'un module, avec retour à l'accueil.
export function PageHeader({ title, icon: Icon, accent, right }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      <button
        type="button"
        onClick={() => navigate('home')}
        className="inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-medium text-indigo-700 dark:text-indigo-300"
      >
        ‹ Accueil
      </button>
      <div className="flex flex-1 items-center gap-2">
        {Icon && (
          <span className={`grid size-8 place-items-center rounded-lg ${accent}`}>
            <Icon size={18} aria-hidden />
          </span>
        )}
        <h1 className="text-lg font-semibold">{title}</h1>
      </div>
      {right}
    </header>
  )
}
