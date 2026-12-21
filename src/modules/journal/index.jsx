import { NotebookPen } from 'lucide-react'
import JournalCard from './JournalCard'
import JournalPage from './JournalPage'

// Module d'exemple : une note par jour, stockée dans users/{uid}/journal/{YYYY-MM-DD}.
// Il sert de modèle pour les futures applications du dashboard.
export default {
  id: 'journal',
  title: 'Journal',
  icon: NotebookPen,
  accent: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  collections: ['journal'],
  Card: JournalCard,
  Page: JournalPage,
}
