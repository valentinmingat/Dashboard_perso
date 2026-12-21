import { useRef, useState } from 'react'
import { Download, LogOut, Mail, Trash2, Upload } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { PageHeader } from '../../components/Shell'
import { Button, Card, Field, Input, Note, SectionTitle } from '../../components/ui'
import SyncBadge from '../../components/SyncBadge'
import { usePrefs, useStore } from '../../store/StoreProvider'
import { isFirebaseConfigured } from '../../lib/firebaseConfig'
import Notifications from './Notifications'
import { completeWithPastedLink, getPendingEmail, sendLink, signOut } from '../../lib/auth'

function Section({ title, children }) {
  return (
    <section className="break-inside-avoid">
      <SectionTitle className="mb-3">{title}</SectionTitle>
      <Card className="space-y-4 p-5 big:p-6">{children}</Card>
    </section>
  )
}

function Profile() {
  const [prefs, setPrefs] = usePrefs()
  const [name, setName] = useState(prefs.firstName || '')
  const save = () => {
    const clean = name.trim()
    if (clean !== (prefs.firstName || '')) setPrefs({ firstName: clean })
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
        e.target.querySelector('input')?.blur()
      }}
    >
      <Field label="Prénom" hint="Il s'affiche sur l'accueil, sur tous tes appareils.">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={save}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="done"
          placeholder="Ton prénom"
        />
      </Field>
    </form>
  )
}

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
    return <Note>La synchronisation n'est pas configurée. Tes données restent sur cet appareil.</Note>
  }
  if (user === undefined) return <Note>Vérification du compte…</Note>

  if (user) {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted">Connecté avec</p>
            <p className="truncate font-medium">{user.email}</p>
          </div>
          <SyncBadge />
        </div>
        {sync.error && <Note tone="error">La synchronisation a échoué : {sync.error}</Note>}
        <Button variant="secondary" onClick={() => signOut()}>
          <LogOut size={16} aria-hidden /> Se déconnecter
        </Button>
      </>
    )
  }

  return (
    <>
      <p className="text-[0.9375rem]">
        Connecte-toi pour retrouver tes données sur ton iPhone, ton iPad et ton Mac. Pas de mot de passe : tu reçois un lien
        par e-mail.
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

      <details className="rounded-control border border-line px-3 py-1 text-[0.9375rem]">
        <summary className="min-h-10 cursor-pointer py-2 font-medium">App installée sur l'écran d'accueil de l'iPhone ?</summary>
        <p className="mb-3 text-muted">
          Le lien s'ouvre dans Safari, pas dans l'app. Dans l'e-mail, appuie longuement sur le lien, choisis Copier, puis colle-le
          ici.
        </p>
        <form
          className="space-y-2 pb-3"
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
      setMsg({ tone: 'success', text: n ? `${n} élément${n > 1 ? 's' : ''} importé${n > 1 ? 's' : ''}.` : 'Rien de nouveau dans ce fichier.' })
    } catch (err) {
      setMsg({ tone: 'error', text: err instanceof SyntaxError ? "Ce fichier n'est pas lisible." : err.message })
    }
  }

  const doReset = async () => {
    const where = user ? 'sur cet appareil et dans ton compte' : 'sur cet appareil'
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
      <p className="text-[0.9375rem] text-muted">
        Une sauvegarde contient tes rendez-vous, rappels, objectifs, recettes, repas et préférences.
      </p>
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
        <Trash2 size={16} aria-hidden /> Tout effacer
      </Button>
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}
    </>
  )
}

const FORM_LABELS = { phone: 'téléphone', tablet: 'tablette', desktop: 'ordinateur' }

function About() {
  const { form, orient } = useFormFactor()
  const built = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date(__BUILD_DATE__))
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[0.9375rem]">
      <dt className="text-muted">Version</dt>
      <dd>
        {__APP_VERSION__}, du {built}
      </dd>
      <dt className="text-muted">Affichage</dt>
      <dd>
        Format {FORM_LABELS[form]}, {orient === 'landscape' ? 'en paysage' : 'en portrait'}
      </dd>
    </dl>
  )
}

export default function Settings() {
  return (
    <>
      <PageHeader lead="Tes" em="réglages" />
      <div className="max-w-2xl space-y-8 desktop:max-w-6xl desktop:columns-2 desktop:gap-8 desktop:space-y-0 desktop:[&>*]:mb-8">
        <Section title="Profil">
          <Profile />
        </Section>
        <Section title="Compte et synchronisation">
          <Account />
        </Section>
        <Section title="Notifications">
          <Notifications />
        </Section>
        <Section title="Données">
          <DataTools />
        </Section>
        <Section title="Confidentialité">
          <p className="text-[0.9375rem]">
            Tes données sont rangées sur cet appareil et, une fois connecté, dans ton espace privé Firebase : chaque compte ne
            voit que les siennes. Le propriétaire du projet Firebase peut techniquement les consulter depuis la console, car
            elles ne sont pas chiffrées de bout en bout. Aucun outil de statistiques ni de publicité.
          </p>
        </Section>
        <Section title="À propos">
          <About />
        </Section>
      </div>
    </>
  )
}
