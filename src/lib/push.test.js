import { describe, expect, test } from 'vitest'
import { EVENT_LEADS, deviceLabel, notificationState, urlBase64ToUint8Array } from './push'

describe('notificationState : ce que la section Notifications propose', () => {
  const base = { configured: true, supported: true, ios: false, standalone: false, signedIn: true, permission: 'default', subscribed: false }

  test('iPhone ou iPad dans un onglet Safari : il faut passer par l’écran d’accueil', () => {
    expect(notificationState({ ...base, ios: true, supported: false })).toBe('install')
    expect(notificationState({ ...base, ios: true, supported: true, standalone: false })).toBe('install')
  })
  test('app de l’écran d’accueil : on peut activer', () => {
    expect(notificationState({ ...base, ios: true, standalone: true })).toBe('off')
  })
  test('navigateur sans notifications', () => {
    expect(notificationState({ ...base, supported: false })).toBe('unsupported')
  })
  test('sans compte, rien à envoyer', () => {
    expect(notificationState({ ...base, signedIn: false })).toBe('signin')
  })
  test('notifications bloquées dans les réglages', () => {
    expect(notificationState({ ...base, permission: 'denied' })).toBe('denied')
  })
  test('activées sur cet appareil', () => {
    expect(notificationState({ ...base, permission: 'granted', subscribed: true })).toBe('on')
    // Autorisées mais plus abonné (désactivé, ou abonnement perdu) : on propose de réactiver.
    expect(notificationState({ ...base, permission: 'granted', subscribed: false })).toBe('off')
  })
  test('sans Firebase configuré', () => {
    expect(notificationState({ ...base, configured: false })).toBe('unavailable')
  })
})

test('clé publique : base64 « url » → octets', () => {
  expect([...urlBase64ToUint8Array('AQID_-8')]).toEqual([1, 2, 3, 255, 239])
})

test('nom de l’appareil, pour s’y retrouver', () => {
  expect(deviceLabel('phone', 'iPhone')).toBe('iPhone')
  expect(deviceLabel('tablet', 'MacIntel')).toBe('iPad')
  expect(deviceLabel('desktop', 'MacIntel')).toBe('Mac')
  expect(deviceLabel('desktop', 'Win32')).toBe('Ordinateur')
  expect(deviceLabel('phone', 'Linux armv8l')).toBe('Téléphone')
})

test('délais proposés avant un événement', () => {
  expect(EVENT_LEADS.map((o) => o.label)).toEqual(['Pas de notification', 'À l’heure', '5 minutes avant', '10 minutes avant', '30 minutes avant', '1 heure avant'])
})
