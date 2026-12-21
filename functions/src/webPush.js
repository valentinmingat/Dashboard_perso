import * as webpush from 'web-push'

// Notifications Web Push (iPhone, iPad et Mac compris) avec des clés VAPID propres au projet.
// La paire est créée au premier passage : la clé privée reste dans _server/vapid (inaccessible
// à l'app), la clé publique est publiée dans public/push pour que l'app puisse s'abonner.

const SUBJECT = 'https://valentinmingat.github.io/Dashboard_perso/'
let keys = null

export async function vapidKeys(db) {
  if (keys) return keys
  const ref = db.doc('_server/vapid')
  const snap = await ref.get()
  if (snap.exists) {
    keys = snap.data()
  } else {
    const fresh = webpush.generateVAPIDKeys()
    try {
      await ref.create(fresh)
      keys = fresh
    } catch {
      keys = (await ref.get()).data() // créée entre-temps par une autre instance
    }
  }
  const pub = db.doc('public/push')
  if ((await pub.get()).data()?.publicKey !== keys.publicKey) await pub.set({ publicKey: keys.publicKey })
  return keys
}

export function pushSender(db) {
  return {
    async send(subscription, payload) {
      const { publicKey, privateKey } = await vapidKeys(db)
      await webpush.sendNotification(subscription, JSON.stringify(payload), {
        vapidDetails: { subject: SUBJECT, publicKey, privateKey },
        TTL: 60 * 60, // une notification qui n'a pas pu être remise en une heure est abandonnée
        urgency: 'high',
      })
    },
  }
}
