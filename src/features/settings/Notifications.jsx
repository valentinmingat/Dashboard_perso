import { useEffect, useState } from 'react'
import { BellRing, BellOff, Send } from 'lucide-react'
import { useFormFactor } from '../../app/formFactor'
import { Button, Field, Note, Toggle } from '../../components/ui'
import { usePrefs, useStore } from '../../store/StoreProvider'
import { isFirebaseConfigured } from '../../lib/firebaseConfig'
import { DEFAULT_NOTIFY, EVENT_LEADS, deviceLabel, notificationState } from '../../lib/push'
import {
  currentSubscription,
  disablePush,
  enablePush,
  isIOS,
  isPushSupported,
  isStandalone,
  permission,
  requestTestPush,
} from '../../lib/pushClient'

const MESSAGES = {
  unavailable: 'Les notifications passent par Firebase, qui n’est pas configuré sur cette version.',
  install:
    'Sur iPhone et iPad, les notifications ne marchent que depuis l’écran d’accueil. Dans Safari, touche Partager, puis « Sur l’écran d’accueil », et ouvre l’app depuis son icône.',
  unsupported: 'Ce navigateur ne sait pas recevoir de notifications.',
  signin: 'Connecte-toi d’abord (Compte et synchronisation) : c’est ton compte qui envoie les notifications à tes appareils.',
  denied:
    'Les notifications sont bloquées pour cette app. Autorise-les dans les réglages de l’appareil (sur iPhone : Réglages, Notifications, Dashboard), puis reviens ici.',
}

function Preferences() {
  const [prefs, setPrefs] = usePrefs()
  const notify = { ...DEFAULT_NOTIFY, ...prefs.notify }
  const save = (patch) => setPrefs({ notify: { ...notify, ...patch } })
  return (
    <div className="space-y-3 border-t border-line pt-4">
      <Toggle
        checked={notify.reminders}
        onChange={(reminders) => save({ reminders })}
        label="Rappels"
        description="À l’heure prévue, pour ceux qui ont une heure."
      />
      <Field label="Événements" hint="Pour ceux qui ont une heure de début. Réglage commun à tous tes appareils.">
        <select
          value={notify.eventLead ?? ''}
          onChange={(e) => save({ eventLead: e.target.value === '' ? null : Number(e.target.value) })}
          className="min-h-11 w-full rounded-control border border-line-strong/60 bg-card px-3 text-base text-ink focus:border-accent-ink focus:outline-none desktop:min-h-10 desktop:text-[0.9375rem]"
        >
          {EVENT_LEADS.map((o) => (
            <option key={o.label} value={o.value ?? ''}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
    </div>
  )
}

export default function Notifications() {
  const { user } = useStore()
  const [prefs, setPrefs] = usePrefs()
  const { form } = useFormFactor()
  const [subscribed, setSubscribed] = useState(false)
  const [perm, setPerm] = useState(permission)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    let alive = true
    currentSubscription()
      .then((s) => alive && setSubscribed(Boolean(s)))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const state = notificationState({
    configured: isFirebaseConfigured,
    supported: isPushSupported(),
    ios: isIOS(),
    standalone: isStandalone(),
    signedIn: Boolean(user),
    permission: perm,
    subscribed,
  })

  const run = (fn) => async () => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg({ tone: 'error', text: e.message || String(e) })
    } finally {
      setBusy(false)
    }
  }

  const enable = run(async () => {
    const answer = await enablePush(user.uid, deviceLabel(form, navigator.platform))
    setPerm(answer)
    if (answer !== 'granted') return
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (timeZone && timeZone !== prefs.timeZone) setPrefs({ timeZone })
    setSubscribed(true)
    setMsg({ tone: 'success', text: 'Notifications activées sur cet appareil.' })
  })
  const disable = run(async () => {
    await disablePush(user.uid)
    setSubscribed(false)
    setMsg({ tone: 'info', text: 'Cet appareil ne recevra plus de notifications.' })
  })
  const test = run(async () => {
    await requestTestPush(user.uid)
    setMsg({ tone: 'success', text: 'Essai envoyé : la notification arrive dans quelques secondes sur tes appareils.' })
  })

  return (
    <div className="space-y-4">
      {MESSAGES[state] ? (
        <Note>{MESSAGES[state]}</Note>
      ) : state === 'on' ? (
        <>
          <p className="text-[0.9375rem]">Activées sur cet appareil.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={test} disabled={busy}>
              <Send size={16} aria-hidden /> M’envoyer un essai
            </Button>
            <Button variant="ghost" onClick={disable} disabled={busy}>
              <BellOff size={16} aria-hidden /> Désactiver sur cet appareil
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-[0.9375rem]">
            Reçois tes rappels et tes événements comme une notification, même app fermée. Chaque appareil s’active séparément.
          </p>
          <Button onClick={enable} disabled={busy}>
            <BellRing size={16} aria-hidden /> Activer sur cet appareil
          </Button>
        </>
      )}
      {msg && <Note tone={msg.tone}>{msg.text}</Note>}
      {user && state !== 'unavailable' && <Preferences />}
    </div>
  )
}
