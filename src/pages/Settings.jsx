import { useRef, useState } from 'react'
import { Download, LogOut, Mail, Trash2, Upload } from 'lucide-react'
import { useStore } from '../store/StoreProvider'
import { isFirebaseConfigured } from '../lib/firebaseConfig'
import { completeWithPastedLink, getPendingEmail, sendLink, signOut } from '../lib/auth'
import { Button, Input, Note, Section } from '../components/ui'
import SyncBadge from '../components/SyncBadge'

function Account() {
  const { user, sync } = useStore()
  const [email, setEmail] = useState(getPendingEmail)
  const [link, setLink] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const run = (fn) => async (e) => {
    e?.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      setMsg(await fn())
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    } finally {
      setBusy(false)
    }
  }

  if (!isFirebaseConfigured) {
    return (
      <Note>
        La synchronisation n'est pas encore configurée. Tes données restent sur cet appareil.
      </Note>
    )
  }

  if (user === undefined) return <Note>Vérification du compte…</Note>

  if (user) {
    return (
      <>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-slate-600 dark:text-slate-400">Connecté en tant que</p>
            <p className="truncate font-medium">{user.email}</p>
          </div>
          <SyncBadge />
        </div>
        {sync.error && <Note tone="error">Erreur de synchronisation : {sync.error}</Note>}
        <Button variant="secondary" onClick={() => signOut()}>
          <LogOut size={16} aria-hidden /> Se déconnecter
        </Button>
      </>
    )
  }

  return (
    <>
      <p className="text-sm text-slate-700 dark:text-slate-300">
        Connecte-toi pour retrouver tes données sur tous tes appareils. Pas de mot de passe : tu reçois un lien par e-mail.
      </p>
      <form
        className="space-y-2"
        onSubmit={run(async () => {
          await sendLink(email.trim())
          return { tone: 'success', text: `Lien envoyé à ${email.trim()}. Ouvre-le sur cet appareil.` }
        })}
      >
        <Input
          type="email"
          required
          autoComplete="email"
          placeholder="ton@email.fr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Adresse e-mail"
        />
        <Button type="submit" disabled={busy || !email} className="w-full">
          <Mail size={16} aria-hidden /> Recevoir le lien de connexion
        </Button>
      </form>

      <details className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
        <summary className="min-h-9 cursor-pointer py-2 font-medium">App installée sur iPhone ?</summary>
        <p className="mb-2 text-slate-700 dark:text-slate-300">
          Le lien s'ouvre dans Safari, pas dans l'app. Copie le lien depuis l'e-mail (appui long → Copier) et colle-le ici.
        </p>
        <form
          className="space-y-2 pb-2"
          onSubmit={run(async () => {
            await completeWithPastedLink(email.trim(), link.trim())
            return { tone: 'success', text: 'Connexion réussie.' }
          })}
        >
          <Input
            type="url"
            required
            placeholder="Coller le lien de connexion"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            aria-label="Lien de connexion"
          />
          <Button type="submit" variant="secondary" disabled={busy || !email || !link} className="w-full">
            Terminer la connexion
          </Button>
        </form>
      </details>

      {msg && <Note tone={msg.tone}>{msg.text}</Note>}
    </>
  )
}

function Appearance() {
  const { settings, setSetting } = useStore()
  const options = [
    ['system', 'Système'],
    ['light', 'Clair'],
    ['dark', 'Sombre'],
  ]
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="radiogroup" aria-label="Thème">
      {options.map(([value, label]) => {
        const on = settings.theme === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setSetting('theme', value)}
            className={`min-h-10 rounded-lg text-sm font-medium ${
              on
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

function DataTools() {
  const { exportData, importData, resetAll, user } = useStore()
  const fileRef = useRef(null)
  const [msg, setMsg] = useState(null)

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `dashboard-perso-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const doImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const n = await importData(JSON.parse(await file.text()))
      setMsg({ tone: 'success', text: `${n} élément(s) importé(s).` })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  const doReset = async () => {
    const where = user ? 'sur cet appareil ET dans le cloud' : 'sur cet appareil'
    if (!window.confirm(`Effacer toutes tes données ${where} ? Cette action est définitive.`)) return
    try {
      await resetAll()
      setMsg({ tone: 'success', text: 'Toutes les données ont été effacées.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err.message })
    }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={doExport}>
          <Download size={16} aria-hidden /> Exporter
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          <Upload size={16} aria-hidden /> Importer
        </Button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={doImport} />
      <Button variant="danger" onClick={doReset} className="w-full">
        <Trash2 size={16} aria-hidden /> Tout réinitialiser
      </Button>
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}
    </>
  )
}

export default function Settings() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">Réglages</h1>
      <div className="space-y-6">
        <Section title="Compte">
          <Account />
        </Section>
        <Section title="Apparence">
          <Appearance />
        </Section>
        <Section title="Données">
          <DataTools />
        </Section>
        <Section title="Confidentialité">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Tes données sont privées : chaque compte ne voit que les siennes. Le propriétaire du projet Firebase peut
            techniquement les consulter depuis la console (pas de chiffrement de bout en bout). Aucun outil de
            statistiques ni de publicité.
          </p>
        </Section>
      </div>
    </>
  )
}
