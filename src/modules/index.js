import journal from './journal'

// Registre des applications du dashboard.
// Pour en ajouter une : créer src/modules/<id>/index.jsx (même forme que journal) et l'ajouter ici.
export const modules = [journal]

// Collections Firestore utilisées (users/{uid}/<collection>/…), calculées une seule fois.
export const collections = [...new Set(modules.flatMap((m) => m.collections))]

export const findModule = (id) => modules.find((m) => m.id === id)
