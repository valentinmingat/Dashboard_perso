// Recherche tolérante (accents, majuscules, ligatures) et tri alphabétique français.

export const normalize = (s = '') =>
  s
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

const words = (s) => s.split(/[\s'’-]+/).filter(Boolean)
const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })

// Suggestions classées : début du nom, puis début d'un mot (tous les mots tapés), puis morceau du nom.
export function suggest(query, items, limit = 6) {
  const q = normalize(query)
  if (!q) return []
  const qWords = words(q)
  return items
    .map((item) => {
      const name = normalize(item.name)
      const nameWords = words(name)
      let score
      if (name.startsWith(q)) score = 0
      else if (qWords.every((w) => nameWords.some((x) => x.startsWith(w)))) score = 1
      else if (name.includes(q)) score = 2
      else return null
      return { item, score }
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score || byName(a.item, b.item))
    .slice(0, limit)
    .map((x) => x.item)
}

export const findExact = (text, items) => {
  const q = normalize(text)
  return items.find((item) => normalize(item.name) === q)
}

export const sortByName = (items) => [...items].sort(byName)

export function groupByLetter(items) {
  const groups = new Map()
  for (const item of sortByName(items)) {
    const first = normalize(item.name)[0]?.toUpperCase() || '#'
    const letter = first >= 'A' && first <= 'Z' ? first : '#'
    if (!groups.has(letter)) groups.set(letter, [])
    groups.get(letter).push(item)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
    .map(([letter, list]) => ({ letter, items: list }))
}
