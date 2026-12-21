import { useState } from 'react'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { MAIN_NAV, SECONDARY_NAV } from '../app/nav'
import { useFormFactor } from '../app/formFactor'
import SyncBadge from './SyncBadge'

function Wordmark({ compact }) {
  if (compact) {
    return (
      <span className="grid size-11 place-items-center font-serif text-2xl italic" aria-label="Dashboard perso">
        D
      </span>
    )
  }
  return (
    <p className="font-serif text-xl tracking-[0.18em] [font-variant-caps:all-small-caps]">Dashboard perso</p>
  )
}

function NavLink({ item, active, compact }) {
  const Icon = item.icon
  return (
    <a
      href={`#/${item.id}`}
      aria-current={active ? 'page' : undefined}
      title={compact ? item.label : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-control border text-[0.9375rem] font-medium transition-colors ${
        compact ? 'justify-center px-0' : 'px-3.5'
      } ${active ? 'border-transparent bg-panel text-panel-ink' : 'border-line text-ink hover:border-line-strong hover:bg-card'}`}
    >
      <Icon size={19} aria-hidden className="shrink-0" />
      {compact ? <span className="sr-only">{item.label}</span> : item.label}
    </a>
  )
}

function Sidebar({ page, compact, onToggle }) {
  return (
    <aside
      className={`sticky top-0 flex h-dvh shrink-0 flex-col gap-7 border-r border-line pt-[max(1.75rem,env(safe-area-inset-top))] pb-6 ${
        compact ? 'w-[4.75rem] px-3' : 'w-64 px-5'
      }`}
    >
      <div className={compact ? 'flex justify-center' : ''}>
        <Wordmark compact={compact} />
      </div>
      <nav aria-label="Navigation principale">
        <ul className="space-y-2">
          {MAIN_NAV.map((item) => (
            <li key={item.id}>
              <NavLink item={item} active={page === item.id} compact={compact} />
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto space-y-2">
        <ul className="space-y-2">
          {SECONDARY_NAV.map((item) => (
            <li key={item.id}>
              <NavLink item={item} active={page === item.id} compact={compact} />
            </li>
          ))}
        </ul>
        <div className={`flex items-center gap-2 pt-1 ${compact ? 'flex-col' : 'justify-between'}`}>
          <SyncBadge compact={compact} />
          {/* Tablette : le menu se replie en rail d'icônes pour laisser la place au contenu. */}
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={compact ? 'Déplier le menu' : 'Replier le menu'}
              title={compact ? 'Déplier le menu' : 'Replier le menu'}
              className="grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-ink/6 hover:text-ink"
            >
              {compact ? <PanelLeftOpen size={19} aria-hidden /> : <PanelLeftClose size={19} aria-hidden />}
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}

function TabBar({ page }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <ul className="grid grid-cols-5">
        {MAIN_NAV.map(({ id, label, icon: Icon }) => {
          const on = page === id
          return (
            <li key={id}>
              <a
                href={`#/${id}`}
                aria-current={on ? 'page' : undefined}
                className="flex min-h-[3.875rem] flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold"
              >
                <span
                  className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${
                    on ? 'bg-accent-soft text-accent-ink' : 'text-muted'
                  }`}
                >
                  <Icon size={20} aria-hidden />
                </span>
                <span className={on ? 'text-accent-ink' : 'text-muted'}>{label}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

// Rail replié par défaut en portrait, déplié en paysage ; l'utilisateur peut basculer.
function TabletShell({ page, orient, children }) {
  const [openIn, setOpenIn] = useState({ portrait: false, landscape: true })
  const open = openIn[orient]
  return (
    <div className="flex min-h-dvh">
      <Sidebar page={page} compact={!open} onToggle={() => setOpenIn((s) => ({ ...s, [orient]: !open }))} />
      <main className="min-w-0 flex-1 px-6 pt-[max(1.75rem,env(safe-area-inset-top))] pb-10 landscape:px-8">{children}</main>
    </div>
  )
}

export default function Shell({ page, children }) {
  const { form, orient } = useFormFactor()
  if (form === 'phone') {
    return (
      <>
        <main className="min-h-dvh px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
          {children}
        </main>
        <TabBar page={page} />
      </>
    )
  }
  if (form === 'tablet') {
    return (
      <TabletShell page={page} orient={orient}>
        {children}
      </TabletShell>
    )
  }
  return (
    <div className="flex min-h-dvh">
      <Sidebar page={page} />
      <main className="min-w-0 flex-1 px-10 pt-9 pb-12">
        <div className="mx-auto max-w-[88rem]">{children}</div>
      </main>
    </div>
  )
}

// Titre de page en serif, mot clé en italique ; `meta` en dessous, actions à droite.
// `tight` : marge réduite sous l'en-tête (accueil sur ordinateur, qui doit tenir dans l'écran).
export function PageHeader({ lead, em, after = '', meta, actions, tight = false, className = '' }) {
  return (
    <header
      className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${tight ? 'mb-5' : 'mb-6 desktop:mb-8'} ${className}`}
    >
      <div className="min-w-0">
        <h1 className="page-title text-[2.375rem] big:text-5xl desktop:text-[3.5rem]">
          {lead} <em>{em}</em>
          {after}
        </h1>
        {meta && <div className="mt-2 text-[0.9375rem] text-muted">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
