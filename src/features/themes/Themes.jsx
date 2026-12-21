import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { PageHeader } from '../../components/Shell'
import { Card, Note, Segmented, SectionTitle, Toggle } from '../../components/ui'
import { usePrefs } from '../../store/StoreProvider'
import { PALETTES, getPalette } from '../../theme/palettes'
import { buildTheme } from '../../theme/buildTheme'
import { resolveThemeId, useSystemDark } from '../../theme/applyTheme'

const FILTERS = [
  { value: 'all', label: 'Tous' },
  { value: 'light', label: 'Clairs' },
  { value: 'dark', label: 'Sombres' },
]
const DEFAULT_NIGHT = 'foret'

// Aperçu miniature de l'app dans les couleurs du thème (panneau, carte, bouton, accent).
function Preview({ t }) {
  return (
    <span aria-hidden className="block p-3" style={{ background: t.canvas }}>
      <span className="flex gap-2">
        <span className="flex h-16 flex-[1.4] flex-col justify-end gap-1.5 rounded-lg p-2.5" style={{ background: t.panel }}>
          <span className="block h-1.5 w-3/4 rounded-full" style={{ background: t.panelInk }} />
          <span className="block h-1.5 w-1/2 rounded-full" style={{ background: t.panelMuted }} />
        </span>
        <span
          className="flex h-16 flex-1 flex-col justify-between rounded-lg border p-2.5"
          style={{ background: t.card, borderColor: t.line }}
        >
          <span className="block h-1.5 w-4/5 rounded-full" style={{ background: t.ink }} />
          <span className="flex items-center gap-1.5">
            <span className="block h-4 flex-1 rounded" style={{ background: t.accent }} />
            <span className="block size-4 rounded-full" style={{ background: t.accent2 }} />
          </span>
        </span>
      </span>
    </span>
  )
}

function ThemeCard({ palette, active, onPick }) {
  const t = useMemo(() => buildTheme(palette), [palette])
  return (
    <button
      type="button"
      onClick={() => onPick(palette.id)}
      aria-pressed={active}
      className={`group block w-full overflow-hidden rounded-card border bg-card text-left transition-[border-color,box-shadow] ${
        active ? 'border-accent-ink shadow-[0_0_0_2px_var(--accent-ink)]' : 'border-line hover:border-line-strong'
      }`}
    >
      <Preview t={t} />
      <span className="flex items-center justify-between gap-2 px-3 py-2.5">
        <span className="min-w-0">
          <span className="block truncate text-[0.9375rem] font-medium">{palette.name}</span>
          <span className="block text-sm text-muted">{palette.mode === 'dark' ? 'Sombre' : 'Clair'}</span>
        </span>
        {active && (
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
            <Check size={14} strokeWidth={3} aria-hidden />
          </span>
        )}
      </span>
    </button>
  )
}

function NightTheme({ prefs, setPrefs }) {
  const dark = PALETTES.filter((p) => p.mode === 'dark')
  const on = Boolean(prefs.nightTheme)
  return (
    <Card className="p-5 big:p-6">
      <Toggle
        checked={on}
        onChange={(v) => setPrefs({ nightTheme: v ? DEFAULT_NIGHT : null })}
        label="Thème de nuit"
        description="Quand ton appareil passe en mode sombre, l'app prend le thème sombre choisi ici."
      />
      {on && (
        <div role="radiogroup" aria-label="Thème de nuit" className="mt-4 flex flex-wrap gap-2">
          {dark.map((p) => {
            const checked = prefs.nightTheme === p.id
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setPrefs({ nightTheme: p.id })}
                className={`inline-flex min-h-9 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 text-sm font-medium transition-colors ${
                  checked ? 'border-transparent bg-ink text-canvas' : 'border-line bg-card hover:border-line-strong'
                }`}
              >
                <span aria-hidden className="flex">
                  <span className="size-5 rounded-full border border-black/10" style={{ background: p.canvas }} />
                  <span className="-ml-2 size-5 rounded-full border border-black/10" style={{ background: p.accent }} />
                </span>
                {p.name}
              </button>
            )
          })}
        </div>
      )}
    </Card>
  )
}

export default function Themes() {
  const [prefs, setPrefs] = usePrefs()
  const systemDark = useSystemDark()
  const [filter, setFilter] = useState('all')
  const shown = resolveThemeId(prefs, systemDark)
  const nightActive = systemDark && prefs.nightTheme && shown !== prefs.theme
  const list = PALETTES.filter((p) => filter === 'all' || p.mode === filter)

  return (
    <>
      <PageHeader
        lead="Tes"
        em="couleurs"
        meta={`${PALETTES.length} thèmes. Ton choix s'applique tout de suite, et sur tous tes appareils une fois connecté.`}
      />
      {nightActive && (
        <div className="mb-5">
          <Note>
            Ton appareil est en mode sombre : le thème de nuit « {getPalette(prefs.nightTheme).name} » s'affiche. Le
            thème choisi ci-dessous reviendra en journée.
          </Note>
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>Thème principal</SectionTitle>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} label="Afficher" size="sm" />
      </div>
      <ul className="grid grid-cols-2 gap-3 big:grid-cols-3 big:gap-4 desktop:grid-cols-4 tablet:landscape:grid-cols-4">
        {list.map((p) => (
          <li key={p.id}>
            <ThemeCard palette={p} active={prefs.theme === p.id} onPick={(id) => setPrefs({ theme: id })} />
          </li>
        ))}
      </ul>
      <div className="mt-10 max-w-2xl">
        <SectionTitle className="mb-3">La nuit</SectionTitle>
        <NightTheme prefs={prefs} setPrefs={setPrefs} />
      </div>
    </>
  )
}
