import { useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { navigate } from '../../app/router'
import { useShortcuts } from '../../app/hooks'
import { Chip, EmptyState, Button, Kbd } from '../../components/ui'
import { groupByLetter, normalize, suggest } from '../../lib/search'
import { CATEGORIES, categoryOf, totalTime } from './categories'

// Recherche dans les noms, puis dans les ingrédients.
function filterRecipes(recipes, query, category) {
  const inCategory = category === 'all' ? recipes : recipes.filter((r) => r.category === category)
  const q = normalize(query)
  if (!q) return inCategory
  const byName = new Set(suggest(query, inCategory, Infinity).map((r) => r.id))
  return inCategory.filter((r) => byName.has(r.id) || normalize((r.ingredients || []).join(' ')).includes(q))
}

export default function RecipeList({ recipes }) {
  const { form } = useFormFactor()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const searchRef = useRef(null)
  const phone = form === 'phone'

  useShortcuts(
    {
      '/': () => searchRef.current?.focus(),
      n: () => navigate('cuisine/nouvelle'),
    },
    form === 'desktop',
  )

  const filtered = useMemo(() => filterRecipes(recipes, query, category), [recipes, query, category])
  const groups = useMemo(() => groupByLetter(filtered), [filtered])
  const showIndex = phone && !query && groups.length > 4
  const counts = useMemo(() => {
    const c = { all: recipes.length }
    for (const r of recipes) c[r.category] = (c[r.category] || 0) + 1
    return c
  }, [recipes])

  if (!recipes.length) {
    return (
      <EmptyState
        title="Ton carnet de recettes est vide"
        action={<Button onClick={() => navigate('cuisine/nouvelle')}>Ajouter une recette</Button>}
      >
        Ajoute tes recettes une à une : elles seront classées par ordre alphabétique et proposées quand tu prépares les
        repas de la semaine.
      </EmptyState>
    )
  }

  const open = (r) => navigate(`cuisine/recette/${r.id}`)

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative block min-w-0 flex-1 big:max-w-md">
          <span className="sr-only">Chercher une recette</span>
          <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={phone ? 'Recette ou ingrédient' : 'Chercher une recette ou un ingrédient'}
            className="min-h-11 w-full rounded-control border border-line-strong/60 bg-card pr-10 pl-10 text-base placeholder:text-muted focus:border-accent-ink focus:outline-none desktop:min-h-10 desktop:text-[0.9375rem]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center text-muted"
            >
              <X size={16} aria-hidden />
            </button>
          ) : (
            <span className="absolute top-1/2 right-3 -translate-y-1/2">
              <Kbd>/</Kbd>
            </span>
          )}
        </label>
      </div>
      <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 big:mx-0 big:flex-wrap big:px-0">
        {[{ id: 'all', label: 'Toutes' }, ...CATEGORIES].map((c) => (
          <Chip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
            {c.label}
            <span className="tabular-nums opacity-75">{counts[c.id] || 0}</span>
          </Chip>
        ))}
      </div>

      {!filtered.length ? (
        <p className="py-10 text-center text-muted">
          Aucune recette ne correspond{query ? ` à « ${query} »` : ''}.
        </p>
      ) : (
        <div className={showIndex ? 'flex gap-1' : ''}>
          <div className="min-w-0 flex-1 columns-1 gap-10 big:columns-2 desktop:columns-3">
            {groups.map(({ letter, items }) => (
              <section key={letter} id={`lettre-${letter}`} className="mb-7 break-inside-avoid scroll-mt-4">
                <h3 className="mb-1 font-serif text-[2rem] leading-none text-accent-ink italic phone:sticky phone:top-0 phone:z-10 phone:bg-canvas phone:py-1">
                  {letter}
                </h3>
                <ul>
                  {items.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => open(r)}
                        className="flex w-full items-baseline justify-between gap-3 border-b border-line/70 py-2.5 text-left transition-colors hover:text-accent-ink"
                      >
                        <span className="min-w-0">
                          <span className="block font-medium">{r.name}</span>
                          {category === 'all' && <span className="block text-sm text-muted">{categoryOf(r.category).one}</span>}
                        </span>
                        {totalTime(r) && <span className="shrink-0 text-sm text-muted tabular-nums">{totalTime(r)}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {/* Téléphone : index alphabétique le long de la liste (il suit le défilement). */}
          {showIndex && (
            <nav
              aria-label="Index alphabétique"
              className="sticky top-[max(0.75rem,env(safe-area-inset-top))] -mr-2 flex shrink-0 flex-col self-start py-1"
            >
              {groups.map(({ letter }) => (
                <a
                  key={letter}
                  href={`#lettre-${letter}`}
                  aria-label={`Lettre ${letter}`}
                  onClick={(e) => {
                    e.preventDefault()
                    document.getElementById(`lettre-${letter}`)?.scrollIntoView({ block: 'start' })
                  }}
                  className="grid h-6 w-7 place-items-center text-xs font-bold text-accent-ink"
                >
                  {letter}
                </a>
              ))}
            </nav>
          )}
        </div>
      )}
    </div>
  )
}
