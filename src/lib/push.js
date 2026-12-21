// Notifications : logique pure (testée). Les appels au navigateur et à Firebase sont dans pushClient.js.

// Délais proposés avant un événement (null : pas de notification).
export const EVENT_LEADS = [
  { value: null, label: 'Pas de notification' },
  { value: 0, label: 'À l’heure' },
  { value: 5, label: '5 minutes avant' },
  { value: 10, label: '10 minutes avant' },
  { value: 30, label: '30 minutes avant' },
  { value: 60, label: '1 heure avant' },
]
export const DEFAULT_NOTIFY = { reminders: true, eventLead: 10 }

// Ce que la section Notifications doit proposer sur cet appareil.
export function notificationState({ configured, supported, ios, standalone, signedIn, permission, subscribed }) {
  if (!configured) return 'unavailable'
  // Sur iPhone et iPad, seules les apps ajoutées à l'écran d'accueil reçoivent des notifications.
  if (ios && !standalone) return 'install'
  if (!supported) return 'unsupported'
  if (!signedIn) return 'signin'
  if (permission === 'denied') return 'denied'
  return permission === 'granted' && subscribed ? 'on' : 'off'
}

export function urlBase64ToUint8Array(value) {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

export function deviceLabel(form, platform = '') {
  const apple = /^(iPhone|iPad|Mac)/.test(platform)
  if (form === 'phone') return apple ? 'iPhone' : 'Téléphone'
  if (form === 'tablet') return apple ? 'iPad' : 'Tablette'
  return /^Mac/.test(platform) ? 'Mac' : 'Ordinateur'
}
