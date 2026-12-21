import { useMemo, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { goBack, navigate } from '../../app/router'
import { FullScreen } from '../../components/Dialog'
import { Button, Field, IconButton, Input, Note, Textarea } from '../../components/ui'
import { useStore } from '../../store/StoreProvider'
import { findExact } from '../../lib/search'
import { newId } from '../../lib/ids'
import { CATEGORIES } from './categories'

const toLines = (text) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)

const toNumber = (v) => {
  const n = Number(String(v).replace(',', '.'))
  return v === '' || !Number.isFinite(n) || n <= 0 ? null : Math.round(n)
}

function initialForm(recipe, name) {
  return {
    name: recipe?.name || name || '',
    category: recipe?.category || 'plat',
    servings: recipe?.servings ? String(recipe.servings) : '',
    prep: recipe?.prep ? String(recipe.prep) : '',
    cook: recipe?.cook ? String(recipe.cook) : '',
    ingredients: (recipe?.ingredients || []).join('\n'),
    steps: (recipe?.steps || []).join('\n'),
    notes: recipe?.notes || '',
  }
}

function CategoryPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Catégorie" className="flex flex-wrap gap-2">
      {CATEGORIES.map((c) => {
        const on = c.id === value
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(c.id)}
            className={`min-h-9 rounded-full border px-3.5 text-sm font-medium transition-colors ${
              on ? 'border-transparent bg-ink text-canvas' : 'border-line bg-card hover:border-line-strong'
            }`}
          >
            {c.one}
          </button>
        )
      })}
    </div>
  )
}

// Création et modification d'une recette, en plein écran.
export default function RecipeEditor({ recipe, initialName, recipes }) {
  const { put, remove } = useStore()
  const start = useMemo(() => initialForm(recipe, initialName), [recipe, initialName])
  const [form, setForm] = useState(start)
  const [error, setError] = useState(null)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }))
  const dirty = JSON.stringify(form) !== JSON.stringify(start)

  // Deux recettes ne peuvent pas porter le même nom : les repas s'y relient par le nom.
  const duplicate = form.name.trim() && findExact(form.name, recipes.filter((r) => r.id !== recipe?.id))

  const close = () => {
    if (dirty && !window.confirm('Abandonner les modifications ?')) return
    goBack(recipe ? `cuisine/recette/${recipe.id}` : 'cuisine')
  }

  const save = (e) => {
    e.preventDefault()
    const name = form.name.trim().replace(/\s+/g, ' ')
    if (!name) return setError('Donne un nom à la recette.')
    if (duplicate) return setError(null)
    const id = recipe?.id || newId()
    put('recipes', id, {
      name,
      category: form.category,
      servings: toNumber(form.servings),
      prep: toNumber(form.prep),
      cook: toNumber(form.cook),
      ingredients: toLines(form.ingredients),
      steps: toLines(form.steps),
      notes: form.notes.trim(),
      ...(recipe ? {} : { createdAt: Date.now() }),
    })
    if (recipe) goBack(`cuisine/recette/${id}`)
    else navigate(`cuisine/recette/${id}`, { replace: true })
  }

  const destroy = () => {
    if (!window.confirm(`Supprimer la recette « ${recipe.name} » ? Elle restera écrite dans les repas déjà prévus.`)) return
    remove('recipes', recipe.id)
    navigate('cuisine', { replace: true })
  }

  return (
    <FullScreen label={recipe ? `Modifier ${recipe.name}` : 'Nouvelle recette'} onEscape={close}>
      <form onSubmit={save} noValidate>
        <div className="sticky top-0 z-10 border-b border-line bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2 big:px-6">
            <IconButton label="Annuler" onClick={close}>
              <X size={22} aria-hidden />
            </IconButton>
            <h1 className="min-w-0 flex-1 truncate font-serif text-xl">{recipe ? 'Modifier la recette' : 'Nouvelle recette'}</h1>
            <Button type="submit" size="sm" disabled={Boolean(duplicate)}>
              Enregistrer
            </Button>
          </div>
        </div>

        <div className="mx-auto max-w-3xl space-y-6 px-4 pt-6 pb-24 big:px-6">
          <Field label="Nom">
            <Input
              value={form.name}
              onChange={(e) => {
                set('name')(e)
                setError(null)
              }}
              placeholder="Gratin dauphinois"
              autoFocus={!recipe}
              autoCapitalize="sentences"
              required
            />
          </Field>
          {duplicate && (
            <div className="flex flex-wrap items-center gap-2">
              <Note tone="error">Une recette s'appelle déjà « {duplicate.name} ». Choisis un autre nom.</Note>
              <Button variant="ghost" size="sm" onClick={() => navigate(`cuisine/recette/${duplicate.id}`, { replace: true })}>
                Ouvrir « {duplicate.name} »
              </Button>
            </div>
          )}
          {error && <Note tone="error">{error}</Note>}

          <div>
            <span className="mb-1.5 block text-sm font-medium">Catégorie</span>
            <CategoryPicker value={form.category} onChange={set('category')} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Personnes">
              <Input type="number" inputMode="numeric" min="1" value={form.servings} onChange={set('servings')} />
            </Field>
            <Field label="Préparation" hint="en minutes">
              <Input type="number" inputMode="numeric" min="0" value={form.prep} onChange={set('prep')} />
            </Field>
            <Field label="Cuisson" hint="en minutes">
              <Input type="number" inputMode="numeric" min="0" value={form.cook} onChange={set('cook')} />
            </Field>
          </div>

          <Field label="Ingrédients" hint="Un ingrédient par ligne. Une ligne qui finit par « : » devient un intertitre (Pour la sauce :).">
            <Textarea
              rows={8}
              value={form.ingredients}
              onChange={set('ingredients')}
              placeholder={'1 kg de pommes de terre\n50 cl de crème entière\n1 gousse d’ail'}
            />
          </Field>

          <Field label="Étapes" hint="Une étape par ligne, dans l'ordre. Elles seront numérotées.">
            <Textarea
              rows={8}
              value={form.steps}
              onChange={set('steps')}
              placeholder={'Préchauffer le four à 160 °C.\nÉplucher et émincer les pommes de terre.'}
            />
          </Field>

          <Field label="Notes">
            <Textarea rows={3} value={form.notes} onChange={set('notes')} placeholder="Variantes, astuces, accords…" />
          </Field>

          {recipe && (
            <div className="border-t border-line pt-6">
              <Button variant="danger" onClick={destroy}>
                <Trash2 size={16} aria-hidden /> Supprimer la recette
              </Button>
            </div>
          )}
        </div>
      </form>
    </FullScreen>
  )
}
