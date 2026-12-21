import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react'
import { useStore } from '../store/StoreProvider'
import { isFirebaseConfigured } from '../lib/firebaseConfig'
import { navigate } from '../lib/useHashRoute'

const states = {
  local: { icon: HardDrive, label: 'Local', cls: 'text-slate-600 dark:text-slate-400' },
  syncing: { icon: RefreshCw, label: 'Synchro…', cls: 'text-indigo-700 dark:text-indigo-300' },
  synced: { icon: Cloud, label: 'Synchronisé', cls: 'text-emerald-700 dark:text-emerald-300' },
  error: { icon: CloudOff, label: 'Erreur de synchro', cls: 'text-red-700 dark:text-red-300' },
}

export default function SyncBadge() {
  const { sync } = useStore()
  const s = states[sync.status] || states.local
  const Icon = s.icon
  return (
    <button
      type="button"
      onClick={() => navigate('settings')}
      title={sync.error || (isFirebaseConfigured ? s.label : 'Synchronisation non configurée')}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full bg-slate-100 px-3 text-xs font-medium dark:bg-slate-800 ${s.cls}`}
    >
      <Icon size={14} className={sync.status === 'syncing' ? 'animate-spin' : ''} aria-hidden />
      {s.label}
    </button>
  )
}
