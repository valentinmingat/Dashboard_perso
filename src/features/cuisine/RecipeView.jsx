import { useEffect, useRef, useState } from 'react'
import { Pencil, Sun, X } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { FullScreen } from '../../components/Dialog'
import { Button, IconButton, Panel } from '../../components/ui'
import { categoryOf, formatMinutes, isHeading } from './categories'

// Garde l'écran allumé pendant qu'on cuisine (Safari 16.4+, Chrome).
function useWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const lock = useRef(null)
  const [active, setActive] = useState(false)
  useEffect(() => () => lock.current?.release().catch(() => {}), [])
  const toggle = async () => {
    if (lock.current) {
      await lock.current.release().catch(() => {})
      lock.current = null
      setActive(false)
      return
    }
    try {
      lock.current = await navigator.wakeLock.request('screen')
      setActive(true)
      lock.current.addEventListener('release', () => {
        lock.current = null
        setActive(false)
      })
    } catch {
      setActive(false)
    }
  }
  return { supported, active, toggle }
}

function Facts({ recipe }) {
  const facts = [
    recipe.prep && ['Préparation', formatMinutes(Number(recipe.prep))],
    recipe.cook && ['Cuisson', formatMinutes(Number(recipe.cook))],
    recipe.servings && ['Pour', `${recipe.servings} personne${recipe.servings > 1 ? 's' : ''}`],
  ].filter(Boolean)
  if (!facts.length) return null
  return (
    <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-panel-muted">{label}</dt>
          <dd className="font-serif text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function RecipeView({ recipe, onClose, onEdit }) {
  const { form, orient } = useFormFactor()
  const [struck, setStruck] = useState(() => new Set())
  const [current, setCurrent] = useState(null)
  const wake = useWakeLock()
  const twoColumns = form === 'desktop' || (form === 'tablet' && orient === 'landscape')
  const ingredients = recipe.ingredients || []
  const steps = recipe.steps || []
  // Numéro de chaque étape (les intertitres ne comptent pas).
  const stepNumbers = steps.map((_, i) => steps.slice(0, i + 1).filter((l) => !isHeading(l)).length)

  const toggleStruck = (i) =>
    setStruck((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  return (
    <FullScreen label={recipe.name} onEscape={onClose}>
      <div className="sticky top-0 z-10 border-b border-line bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 big:px-6">
          <IconButton label="Fermer la recette" onClick={onClose}>
            <X size={22} aria-hidden />
          </IconButton>
          <span className="min-w-0 flex-1 truncate font-serif text-lg">{recipe.name}</span>
          {wake.supported && form !== 'desktop' && (
            <Button variant={wake.active ? 'primary' : 'secondary'} size="sm" aria-pressed={wake.active} onClick={wake.toggle}>
              <Sun size={16} aria-hidden /> {form === 'phone' ? 'Écran allumé' : "Garder l'écran allumé"}
            </Button>
          )}
          {form === 'phone' ? (
            <IconButton label="Modifier la recette" onClick={onEdit}>
              <Pencil size={19} aria-hidden />
            </IconButton>
          ) : (
            <Button variant="secondary" size="sm" onClick={onEdit}>
              <Pencil size={15} aria-hidden /> Modifier
            </Button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-20 big:px-6">
        <Panel className="mt-4 px-6 py-8 big:px-10 big:py-11">
          <p className="text-sm font-semibold text-panel-muted">{categoryOf(recipe.category).one}</p>
          <h1 className="mt-1 font-serif text-[2.5rem] leading-[1.05] font-medium big:text-6xl">{recipe.name}</h1>
          <Facts recipe={recipe} />
        </Panel>

        <div className={twoColumns ? 'mt-10 grid grid-cols-[minmax(16rem,1fr)_minmax(0,1.9fr)] gap-12' : 'mt-8 space-y-10'}>
          <section className={twoColumns ? 'sticky top-24 self-start' : ''}>
            <h2 className="font-serif text-[1.75rem] font-medium">Ingrédients</h2>
            {ingredients.length ? (
              <ul className="mt-3">
                {ingredients.map((line, i) =>
                  isHeading(line) ? (
                    <li key={i} className="mt-4 mb-1 text-sm font-semibold text-muted first:mt-0">
                      {line.replace(/:\s*$/, '')}
                    </li>
                  ) : (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => toggleStruck(i)}
                        aria-pressed={struck.has(i)}
                        className={`w-full border-b border-line/70 py-2.5 text-left text-[1.0625rem] leading-snug transition-colors ${
                          struck.has(i) ? 'text-muted line-through' : ''
                        }`}
                      >
                        {line}
                      </button>
                    </li>
                  ),
                )}
              </ul>
            ) : (
              <p className="mt-2 text-muted">Pas d'ingrédients renseignés.</p>
            )}
            {struck.size > 0 && (
              <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => setStruck(new Set())}>
                Tout décocher
              </Button>
            )}
          </section>

          <section>
            <h2 className="font-serif text-[1.75rem] font-medium">Préparation</h2>
            {steps.length ? (
              <ol className="mt-3 space-y-2">
                {steps.map((line, i) => {
                  if (isHeading(line)) {
                    return (
                      <li key={i} className="pt-3 text-sm font-semibold text-muted">
                        {line.replace(/:\s*$/, '')}
                      </li>
                    )
                  }
                  const on = current === i
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => setCurrent(on ? null : i)}
                        aria-current={on ? 'step' : undefined}
                        className={`flex w-full gap-4 rounded-card px-3 py-3 text-left transition-colors ${
                          on ? 'bg-accent-soft' : 'hover:bg-ink/4'
                        }`}
                      >
                        <span className={`w-7 shrink-0 font-serif text-2xl leading-7 ${on ? 'text-accent-ink' : 'text-muted'}`}>
                          {stepNumbers[i]}
                        </span>
                        <span className="text-[1.0625rem] leading-relaxed">{line}</span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="mt-2 text-muted">Pas d'étapes renseignées.</p>
            )}
            {recipe.notes && (
              <aside className="mt-8 border-l-2 border-accent-2 pl-4">
                <h3 className="text-sm font-semibold text-muted">Notes</h3>
                <p className="mt-1 leading-relaxed whitespace-pre-line">{recipe.notes}</p>
              </aside>
            )}
          </section>
        </div>
      </div>
    </FullScreen>
  )
}

