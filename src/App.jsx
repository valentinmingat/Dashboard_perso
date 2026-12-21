import { useEffect } from 'react'
import { StoreProvider, usePrefs } from './store/StoreProvider'
import { FormFactorProvider } from './app/formFactor'
import { useRoute } from './app/router'
import { useAppliedTheme } from './theme/applyTheme'
import Shell from './components/Shell'
import Home from './features/home/Home'
import Agenda from './features/agenda/Agenda'
import Reminders from './features/reminders/Reminders'
import Goals from './features/goals/Goals'
import Cuisine from './features/cuisine/Cuisine'
import Themes from './features/themes/Themes'
import Settings from './features/settings/Settings'

// Collections Firestore (users/{uid}/<collection>/…) synchronisées par le store.
const COLLECTIONS = ['events', 'reminders', 'goals', 'recipes', 'meals', 'prefs']

const PAGES = {
  accueil: Home,
  agenda: Agenda,
  rappels: Reminders,
  objectifs: Goals,
  cuisine: Cuisine,
  themes: Themes,
  reglages: Settings,
}

function Routed() {
  const route = useRoute()
  const [prefs] = usePrefs()
  useAppliedTheme(prefs)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.page])

  const Page = PAGES[route.page] || Home
  return (
    <Shell page={PAGES[route.page] ? route.page : 'accueil'}>
      <Page route={route} />
    </Shell>
  )
}

export default function App() {
  return (
    <StoreProvider collections={COLLECTIONS}>
      <FormFactorProvider>
        <Routed />
      </FormFactorProvider>
    </StoreProvider>
  )
}
