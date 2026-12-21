import { addDoc, collection, deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { clean } from './cloud'
import { urlBase64ToUint8Array } from './push'

// Abonnement Web Push de cet appareil, rangé dans users/{uid}/devices/{id}.
// La fonction Firebase « notificationsOnWrite » recalcule alors le planning du compte.

export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /^Mac/.test(navigator.platform))
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
export const isPushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const permission = () => (typeof Notification === 'undefined' ? 'default' : Notification.permission)

async function registration() {
  return navigator.serviceWorker.ready
}

export async function currentSubscription() {
  if (!isPushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return reg ? reg.pushManager.getSubscription() : null
}

// Identifiant stable de l'abonnement (empreinte de son adresse).
async function deviceId(subscription) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(subscription.endpoint))
  return [...new Uint8Array(bytes)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// À appeler directement depuis un toucher : iOS refuse la demande sinon.
export async function enablePush(uid, label) {
  const answer = await Notification.requestPermission()
  if (answer !== 'granted') return answer
  const publicKey = (await getDoc(doc(db, 'public', 'push'))).data()?.publicKey
  if (!publicKey) throw new Error('Le service de notifications n’est pas encore en place : les fonctions Firebase ne sont pas déployées.')
  const reg = await registration()
  const subscription =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }))
  await setDoc(
    doc(db, 'users', uid, 'devices', await deviceId(subscription)),
    clean({ subscription: subscription.toJSON(), label, updatedAt: Date.now() }),
  )
  return 'granted'
}

export async function disablePush(uid) {
  const subscription = await currentSubscription()
  if (!subscription) return
  const id = await deviceId(subscription)
  await subscription.unsubscribe()
  await deleteDoc(doc(db, 'users', uid, 'devices', id))
}

// Demande d'essai : la fonction Firebase envoie une notification à tous tes appareils.
export const requestTestPush = (uid) => addDoc(collection(db, 'users', uid, 'pushTests'), { at: Date.now() })
