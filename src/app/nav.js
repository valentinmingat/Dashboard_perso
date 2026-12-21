import { Bell, CalendarDays, CookingPot, House, Mountain, Palette, Settings } from 'lucide-react'

export const MAIN_NAV = [
  { id: 'accueil', label: 'Accueil', icon: House },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'rappels', label: 'Rappels', icon: Bell },
  { id: 'objectifs', label: 'Objectifs', icon: Mountain },
  { id: 'cuisine', label: 'Cuisine', icon: CookingPot },
]

export const SECONDARY_NAV = [
  { id: 'themes', label: 'Thèmes', icon: Palette },
  { id: 'reglages', label: 'Réglages', icon: Settings },
]
