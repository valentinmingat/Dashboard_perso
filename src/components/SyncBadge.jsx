import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react'
import { useStore } from '../store/StoreProvider'
import { isFirebaseConfigured } from '../lib/firebaseConfig'

const STATES = {
  local: { icon: HardDrive, label: 'Sur cet appareil', cls: 'text-muted' },
  syncing: { icon: RefreshCw, label: 'Synchronisation…', cls: 'text-accent-ink' },
  synced: { icon: Cloud, label: 'Synchronisé', cls: 'text-accent-ink' },
  error: { icon: CloudOff, label: 'Synchro en erreur', cls: 'text-danger' },
}

export default function SyncBadge({ compact = false }) {
  const { sync, user } = useStore()
  const state = STATES[sync.status] || STATES.local
  const Icon = state.icon
  const title =
    sync.error ||
    (!isFirebaseConfigured ? 'Synchronisation non configurée' : user ? state.label : 'Connecte-toi dans les réglages pour synchroniser')
  return (
    <a
      href="#/reglages"
      title={title}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full text-xs font-semibold ${
        compact ? 'size-11 justify-center' : 'px-1'
      } ${state.cls}`}
    >
      <Icon size={15} aria-hidden className={sync.status === 'syncing' ? 'animate-spin' : ''} />
      {compact ? <span className="sr-only">{state.label}</span> : state.label}
    </a>
  )
}
