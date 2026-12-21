import { StoreProvider, useStore } from './store/StoreProvider'
import { collections, findModule } from './modules'
import { useHashRoute } from './lib/useHashRoute'
import { useTheme } from './lib/useTheme'
import Layout from './components/Layout'
import Home from './pages/Home'
import Settings from './pages/Settings'

function Shell() {
  const route = useHashRoute()
  const { settings } = useStore()
  useTheme(settings.theme)

  const mod = findModule(route)
  let page = <Home />
  if (route === 'settings') page = <Settings />
  else if (mod) page = <mod.Page />

  return <Layout route={route}>{page}</Layout>
}

export default function App() {
  return (
    <StoreProvider collections={collections}>
      <Shell />
    </StoreProvider>
  )
}
