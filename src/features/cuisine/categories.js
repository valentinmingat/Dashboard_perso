export const CATEGORIES = [
  { id: 'entree', label: 'Entrées', one: 'Entrée' },
  { id: 'plat', label: 'Plats', one: 'Plat' },
  { id: 'dessert', label: 'Desserts', one: 'Dessert' },
  { id: 'boisson', label: 'Boissons', one: 'Boisson' },
  { id: 'sauce', label: 'Sauces & accompagnements', one: 'Sauce ou accompagnement' },
]

export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[1]

export function totalTime(r) {
  const total = (Number(r.prep) || 0) + (Number(r.cook) || 0)
  return total ? formatMinutes(total) : null
}

export function formatMinutes(min) {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

// Lignes d'une liste (ingrédients, étapes) ; une ligne qui finit par « : » est un sous-titre.
export const isHeading = (line) => /:\s*$/.test(line)
