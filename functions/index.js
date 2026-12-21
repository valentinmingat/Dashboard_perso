import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { setGlobalOptions } from 'firebase-functions/v2'
import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { firestoreRepo } from './src/firestoreRepo.js'
import { readUsage } from './src/monitoring.js'
import { handleUserWrite, runTick } from './src/tick.js'
import { pushSender, vapidKeys } from './src/webPush.js'

// Une seule instance à la fois par fonction : impossible de s'emballer en parallèle.
setGlobalOptions({
  region: 'europe-west1',
  maxInstances: 1,
  concurrency: 10,
  cpu: 1,
  memory: '256MiB',
  timeoutSeconds: 60,
})

initializeApp()
const db = getFirestore()
const repo = firestoreRepo(db)
const push = pushSender(db)

// Chaque minute : envoie les notifications dues ; à la 7e minute de chaque heure, garde-fou.
export const notificationsMinute = onSchedule(
  { schedule: 'every 1 minutes', timeZone: 'Europe/Paris', retryCount: 0 },
  async () => {
    await vapidKeys(db) // crée et publie les clés au premier passage
    await runTick({ repo, push, readUsage, now: Date.now() })
  },
)

// Modification d'un rappel, d'un événement, des préférences ou des appareils : planning recalculé.
// Demande d'essai depuis les réglages : notification immédiate.
export const notificationsOnWrite = onDocumentWritten('users/{uid}/{col}/{docId}', async (event) => {
  const { uid, col, docId } = event.params
  await handleUserWrite({ repo, push, now: Date.now(), uid, col, docId, exists: Boolean(event.data?.after?.exists) })
})
