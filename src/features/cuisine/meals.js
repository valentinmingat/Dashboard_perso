import { findExact, normalize } from '../../lib/search'

export const SLOTS = [
  { id: 'midi', label: 'Midi' },
  { id: 'soir', label: 'Soir' },
]

// Ajoute un plat à un repas. Un nom qui correspond à une recette (malgré accents ou majuscules)
// est relié à la recette et prend son nom exact.
export function addDish(slot = [], text, recipes) {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (!clean) return slot
  const recipe = findExact(clean, recipes)
  const dish = recipe ? { text: recipe.name, recipeId: recipe.id } : { text: clean }
  const duplicate = slot.some(
    (d) => (dish.recipeId && d.recipeId === dish.recipeId) || normalize(d.text) === normalize(dish.text),
  )
  return duplicate ? slot : [...slot, dish]
}
