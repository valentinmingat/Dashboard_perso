import {
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signOut as fbSignOut,
} from 'firebase/auth'
import { auth } from './firebase'

const EMAIL_KEY = 'dashboard:signin-email'

// Adresse de retour sans paramètres ni ancre : Firebase y ajoute les siens.
const returnUrl = () => `${location.origin}${location.pathname}`

export const getPendingEmail = () => localStorage.getItem(EMAIL_KEY) || ''

export function onAuth(cb) {
  if (!auth) {
    cb(null)
    return () => {}
  }
  return onAuthStateChanged(auth, cb)
}

export async function sendLink(email) {
  await sendSignInLinkToEmail(auth, email, { url: returnUrl(), handleCodeInApp: true })
  localStorage.setItem(EMAIL_KEY, email)
}

// Au chargement : si l'URL est un lien de connexion, on termine la connexion.
export async function completeFromUrl() {
  if (!auth || !isSignInWithEmailLink(auth, location.href)) return false
  const email = getPendingEmail() || window.prompt('Confirme ton adresse e-mail pour terminer la connexion')
  if (!email) return false
  await signInWithEmailLink(auth, email, location.href)
  localStorage.removeItem(EMAIL_KEY)
  history.replaceState(null, '', returnUrl() + location.hash)
  return true
}

// iPhone : la PWA installée ne partage pas le stockage de Safari.
// On colle ici le lien reçu par e-mail pour se connecter dans la PWA.
export async function completeWithPastedLink(email, link) {
  if (!isSignInWithEmailLink(auth, link)) throw new Error("Ce lien n'est pas un lien de connexion valide.")
  await signInWithEmailLink(auth, email, link)
  localStorage.removeItem(EMAIL_KEY)
}

export const signOut = () => fbSignOut(auth)
