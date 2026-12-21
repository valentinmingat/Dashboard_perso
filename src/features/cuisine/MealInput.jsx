import { useId, useMemo, useState } from 'react'
import { BookOpen, Plus } from 'lucide-react'
import { findExact, suggest } from '../../lib/search'
import { categoryOf } from './categories'

// Saisie d'un plat avec suggestions tirées du carnet de recettes (liste déroulante accessible).
// Le premier choix est actif d'office : Entrée valide la recette proposée.
export default function MealInput({ recipes, onAdd, onDone, label, autoFocus = false }) {
  const id = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const options = useMemo(() => {
    const q = text.trim()
    if (!q) return []
    const list = suggest(q, recipes, 6).map((r) => ({ key: r.id, recipe: r }))
    if (!findExact(q, recipes)) list.push({ key: 'libre', free: q })
    return list
  }, [text, recipes])

  const expanded = open && options.length > 0
  const current = Math.min(active, options.length - 1)
  const optionId = (i) => `${id}-option-${i}`

  const choose = (option) => {
    onAdd(option.recipe ? option.recipe.name : option.free)
    setText('')
    setActive(0)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive(Math.min(current + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(Math.max(current - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (expanded) choose(options[current])
      else if (!text.trim()) onDone?.()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      if (expanded) setOpen(false)
      else onDone?.()
    }
  }

  return (
    <div className="relative">
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={`${id}-list`}
        aria-activedescendant={expanded ? optionId(current) : undefined}
        autoFocus={autoFocus}
        autoComplete="off"
        autoCapitalize="sentences"
        enterKeyHint="done"
        value={text}
        placeholder="Nom du plat ou d'une recette"
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          if (!text.trim()) onDone?.()
        }}
        onKeyDown={onKeyDown}
        className="min-h-10 w-full rounded-control border border-line-strong/60 bg-card px-3 text-base placeholder:text-muted focus:border-accent-ink focus:outline-none desktop:min-h-9 desktop:text-[0.9375rem]"
      />
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label="Suggestions"
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-control border border-line bg-card py-1 shadow-lg"
      >
        {options.map((o, i) => (
          <li
            key={o.key}
            id={optionId(i)}
            role="option"
            aria-selected={i === current}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(o)}
            onMouseMove={() => i !== current && setActive(i)}
            className={`flex cursor-pointer items-start gap-2.5 px-3 py-2 ${i === current ? 'bg-accent-soft' : ''}`}
          >
            {o.recipe ? (
              <>
                <BookOpen size={16} aria-hidden className="mt-0.5 shrink-0 text-accent-ink" />
                <span className="min-w-0">
                  <span className="block font-medium">{o.recipe.name}</span>
                  <span className="block text-sm text-muted">{categoryOf(o.recipe.category).one}</span>
                </span>
              </>
            ) : (
              <>
                <Plus size={16} aria-hidden className="mt-0.5 shrink-0 text-muted" />
                <span className="min-w-0">
                  <span className="block">Ajouter « {o.free} »</span>
                  <span className="block text-sm text-muted">Plat hors carnet de recettes</span>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
