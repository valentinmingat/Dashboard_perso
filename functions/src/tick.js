import { buildSchedule, dueItems, nextWake, notifySettings } from './schedule.js'
import { evaluateUsage, usageErrorNotice } from './usage.js'
import { addDaysKey, zonedParts } from './time.js'

// Logique des fonctions, sans Firebase : `repo` (données), `push` (envoi) et `readUsage`
// (consommation) sont fournis par index.js, et remplacés par des faux dans les tests.

export const USAGE_MINUTE = 7 // le garde-fou passe à la 7e minute de chaque heure
const GONE = new Set([404, 410]) // abonnement expiré ou révoqué

// Envoie à chaque appareil ; oublie ceux dont l'abonnement n'existe plus.
async function sendToDevices(repo, push, devices, payload) {
  for (const device of devices) {
    try {
      await push.send(device.subscription, payload)
    } catch (e) {
      if (GONE.has(e.statusCode)) await repo.removeDevice(device.uid, device.id)
      else console.error(`Envoi impossible vers ${device.id}`, e.statusCode || '', e.message)
    }
  }
}

const withUid = (uid, devices) => devices.map((d) => ({ uid, ...d }))

// Recalcule le planning d'un compte (après une modification, et chaque nuit).
export async function rebuildUser(repo, uid, now) {
  const devices = await repo.devices(uid)
  if (!devices.length) {
    await repo.deleteSchedule(uid)
    return null
  }
  const prefs = await repo.prefs(uid)
  const today = zonedParts(now, notifySettings(prefs).timeZone).date
  const [events, reminders, previous] = await Promise.all([
    repo.events(uid, today, addDaysKey(today, 2)),
    repo.reminders(uid, today, addDaysKey(today, 1)),
    repo.schedule(uid),
  ])
  const schedule = buildSchedule({ events, reminders, prefs }, now)
  const sentUpTo = previous?.sentUpTo ?? now
  const doc = { ...schedule, sentUpTo, next: nextWake(schedule, sentUpTo) }
  await repo.saveSchedule(uid, doc)
  return doc
}

async function checkUsage({ repo, push, readUsage, now, state }) {
  let notices = []
  let next = state
  try {
    const result = evaluateUsage(await readUsage(now), now, state)
    notices = result.notices
    next = result.state
  } catch (e) {
    const result = usageErrorNotice(e.message || String(e), now, state)
    if (result.notice) notices = [result.notice]
    next = result.state
  }
  if (JSON.stringify(next) !== JSON.stringify(state)) await repo.saveUsageState(next)
  if (notices.length) {
    const devices = await repo.allDevices()
    for (const n of notices) {
      await sendToDevices(repo, push, devices, { title: n.title, body: n.body, url: '#/reglages', tag: `usage-${n.level}` })
    }
  }
  return next
}

// Toutes les minutes.
export async function runTick({ repo, push, readUsage, now }) {
  let usage = (await repo.usageState()) || {}
  if (readUsage && new Date(now).getUTCMinutes() === USAGE_MINUTE) {
    usage = await checkUsage({ repo, push, readUsage, now, state: usage })
  }
  if (usage.pausedUntil && usage.pausedUntil > now) return

  for (const { uid, ...stored } of await repo.dueSchedules(now)) {
    const schedule = stored.rebuildAt <= now ? await rebuildUser(repo, uid, now) : stored
    if (!schedule) continue
    const due = dueItems(schedule, now, schedule.sentUpTo)
    if (due.length) {
      const devices = withUid(uid, await repo.devices(uid))
      for (const item of due) {
        await sendToDevices(repo, push, devices, { title: item.title, body: item.body, url: item.url, tag: item.tag })
      }
    }
    await repo.saveSchedule(uid, { sentUpTo: now, next: nextWake(schedule, now) })
  }
}

const REBUILD_ON = new Set(['events', 'reminders', 'prefs', 'devices'])

// À chaque écriture sous users/{uid}/{col}/{docId}.
export async function handleUserWrite({ repo, push, now, uid, col, docId, exists }) {
  if (REBUILD_ON.has(col)) return rebuildUser(repo, uid, now)
  if (col === 'pushTests' && exists) {
    const devices = withUid(uid, await repo.devices(uid))
    await sendToDevices(repo, push, devices, {
      title: 'Notification d’essai',
      body: 'Les notifications fonctionnent sur cet appareil.',
      url: '#/reglages',
      tag: 'test',
    })
    await repo.deleteTest(uid, docId)
  }
  return null
}
