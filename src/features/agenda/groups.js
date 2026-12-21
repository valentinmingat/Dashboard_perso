// Groupes de l'agenda (fixes pour l'instant ; on en reparlera).
export const GROUPS = [
  { id: 'perso', label: 'Perso', color: 'vert' },
  { id: 'travail', label: 'Travail', color: 'bleu' },
  { id: 'famille', label: 'Famille', color: 'ambre' },
  { id: 'sante', label: 'Santé', color: 'rose' },
  { id: 'loisirs', label: 'Loisirs', color: 'violet' },
  { id: 'admin', label: 'Administratif', color: 'gris' },
]

export const groupOf = (id) => GROUPS.find((g) => g.id === id) || GROUPS[0]
