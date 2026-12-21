import { beforeEach, describe, expect, test } from 'vitest'
import { handleUserWrite, rebuildUser, runTick } from './tick.js'

// Fausse base en mémoire, avec le même contrat que l'adaptateur Firestore.
function fakeRepo(seed = {}) {
  const db = {
    users: structuredClone(seed.users || {}),
    schedules: {},
    usage: seed.usage || {},
    reads: 0,
  }
  const user = (uid) => (db.users[uid] ||= { events: [], reminders: [], prefs: {}, devices: [], pushTests: [] })
  return {
    db,
    prefs: async (uid) => (db.reads++, user(uid).prefs),
    events: async (uid, from, to) => user(uid).events.filter((e) => e.date >= from && e.date <= to),
    reminders: async (uid, from, to) =>
      user(uid).reminders.filter((r) => r.kind === 'daily' || (r.kind === 'once' && r.date >= from && r.date <= to)),
    devices: async (uid) => user(uid).devices,
    allDevices: async () => Object.entries(db.users).flatMap(([uid, u]) => u.devices.map((d) => ({ uid, ...d }))),
    removeDevice: async (uid, id) => {
      user(uid).devices = user(uid).devices.filter((d) => d.id !== id)
    },
    deleteTest: async (uid, id) => {
      user(uid).pushTests = user(uid).pushTests.filter((t) => t.id !== id)
    },
    schedule: async (uid) => db.schedules[uid] || null,
    saveSchedule: async (uid, s) => {
      db.schedules[uid] = { ...db.schedules[uid], ...s }
    },
    deleteSchedule: async (uid) => {
      delete db.schedules[uid]
    },
    dueSchedules: async (now) =>
      Object.entries(db.schedules)
        .filter(([, s]) => s.next <= now)
        .map(([uid, s]) => ({ uid, ...s })),
    usageState: async () => db.usage,
    saveUsageState: async (s) => {
      db.usage = s
    },
  }
}

function fakePush({ gone = [] } = {}) {
  const sent = []
  return {
    sent,
    send: async (subscription, payload) => {
      if (gone.includes(subscription.endpoint)) throw Object.assign(new Error('Gone'), { statusCode: 410 })
      sent.push({ endpoint: subscription.endpoint, ...payload })
    },
  }
}

const at = (s) => Date.parse(s)
const UID = 'valentin'
const seed = () => ({
  users: {
    [UID]: {
      prefs: {},
      events: [{ id: 'e1', title: "Point d'équipe", date: '2026-12-21', allDay: false, start: '09:30', end: '10:30' }],
      reminders: [{ id: 'r1', title: 'Appeler le garage', kind: 'once', date: '2026-12-21', time: '14:00' }],
      devices: [
        { id: 'iphone', subscription: { endpoint: 'https://push/iphone' } },
        { id: 'mac', subscription: { endpoint: 'https://push/mac' } },
      ],
      pushTests: [],
    },
  },
})

describe('rebuildUser', () => {
  test('sans appareil abonné, pas de planning (et rien à lire)', async () => {
    const repo = fakeRepo({ users: { [UID]: { ...seed().users[UID], devices: [] } } })
    await repo.saveSchedule(UID, { items: [], next: 0 })
    await rebuildUser(repo, UID, at('2026-12-21T08:00:00Z'))
    expect(repo.db.schedules[UID]).toBeUndefined()
    expect(repo.db.reads).toBe(0)
  })

  test('avec un appareil : planning enregistré, prochain réveil à la prochaine notification', async () => {
    const repo = fakeRepo(seed())
    await rebuildUser(repo, UID, at('2026-12-21T08:00:00Z'))
    const s = repo.db.schedules[UID]
    expect(s.items.map((i) => i.tag)).toEqual(['event-e1-2026-12-21', 'reminder-r1-2026-12-21'])
    expect(new Date(s.next).toISOString()).toBe('2026-12-21T08:20:00.000Z')
    expect(s.sentUpTo).toBe(at('2026-12-21T08:00:00Z'))
  })

  test('un recalcul garde la trace de ce qui a déjà été envoyé', async () => {
    const repo = fakeRepo(seed())
    await repo.saveSchedule(UID, { sentUpTo: at('2026-12-21T08:20:30Z') })
    await rebuildUser(repo, UID, at('2026-12-21T08:25:00Z'))
    expect(new Date(repo.db.schedules[UID].next).toISOString()).toBe('2026-12-21T13:00:00.000Z')
  })
})

describe('runTick', () => {
  let repo, push
  beforeEach(async () => {
    repo = fakeRepo(seed())
    push = fakePush()
    await rebuildUser(repo, UID, at('2026-12-21T08:00:00Z'))
  })

  test('envoie la notification due sur chaque appareil, une seule fois', async () => {
    await runTick({ repo, push, now: at('2026-12-21T08:20:10Z') })
    expect(push.sent.map((s) => [s.endpoint, s.title, s.tag])).toEqual([
      ['https://push/iphone', "Point d'équipe", 'event-e1-2026-12-21'],
      ['https://push/mac', "Point d'équipe", 'event-e1-2026-12-21'],
    ])
    await runTick({ repo, push, now: at('2026-12-21T08:21:10Z') })
    expect(push.sent).toHaveLength(2)
    expect(new Date(repo.db.schedules[UID].next).toISOString()).toBe('2026-12-21T13:00:00.000Z')
  })

  test('rien de dû : aucune lecture du compte', async () => {
    const before = repo.db.reads
    await runTick({ repo, push, now: at('2026-12-21T08:10:00Z') })
    expect(push.sent).toEqual([])
    expect(repo.db.reads).toBe(before)
  })

  test('un appareil désabonné (410) est oublié', async () => {
    push = fakePush({ gone: ['https://push/mac'] })
    await runTick({ repo, push, now: at('2026-12-21T08:20:10Z') })
    expect(repo.db.users[UID].devices.map((d) => d.id)).toEqual(['iphone'])
  })

  test('la nuit, le planning est recalculé pour le lendemain', async () => {
    repo.db.users[UID].reminders.push({ id: 'r2', title: 'Vitamines', kind: 'daily', days: [], time: '07:30' })
    await runTick({ repo, push, now: at('2026-12-21T23:01:30Z') })
    expect(repo.db.schedules[UID].items.map((i) => i.tag)).toContain('reminder-r2-2026-12-22')
  })

  test('en pause (garde-fou), rien n’est envoyé', async () => {
    repo.db.usage = { pausedUntil: at('2026-12-22T08:00:00Z') }
    await runTick({ repo, push, now: at('2026-12-21T08:20:10Z') })
    expect(push.sent).toEqual([])
  })
})

describe('garde-fou dans runTick (à la 7e minute de chaque heure)', () => {
  test('à 50 % : avertissement envoyé à tous les appareils, une seule fois', async () => {
    const repo = fakeRepo(seed())
    const push = fakePush()
    const readUsage = async () => ({ firestoreReads: 30_000 })
    await runTick({ repo, push, readUsage, now: at('2026-12-21T11:07:00Z') })
    await runTick({ repo, push, readUsage, now: at('2026-12-21T12:07:00Z') })
    expect(push.sent.map((s) => [s.endpoint, s.title, s.tag])).toEqual([
      ['https://push/iphone', 'Consommation Firebase', 'usage-warn'],
      ['https://push/mac', 'Consommation Firebase', 'usage-warn'],
    ])
  })

  test('hors de la 7e minute, la consommation n’est pas lue', async () => {
    let calls = 0
    await runTick({ repo: fakeRepo(seed()), push: fakePush(), readUsage: async () => (calls++, {}), now: at('2026-12-21T11:08:00Z') })
    expect(calls).toBe(0)
  })

  test('lecture impossible : on prévient', async () => {
    const push = fakePush()
    const readUsage = async () => {
      throw new Error('PERMISSION_DENIED')
    }
    await runTick({ repo: fakeRepo(seed()), push, readUsage, now: at('2026-12-21T11:07:00Z') })
    expect(push.sent[0].body).toContain('PERMISSION_DENIED')
  })
})

describe('handleUserWrite', () => {
  test('modifier un rappel recalcule le planning', async () => {
    const repo = fakeRepo(seed())
    await handleUserWrite({ repo, push: fakePush(), now: at('2026-12-21T08:00:00Z'), uid: UID, col: 'reminders', exists: true })
    expect(repo.db.schedules[UID].items).toHaveLength(2)
  })

  test('une recette ou un repas ne déclenche rien', async () => {
    const repo = fakeRepo(seed())
    await handleUserWrite({ repo, push: fakePush(), now: at('2026-12-21T08:00:00Z'), uid: UID, col: 'meals', exists: true })
    expect(repo.db.schedules[UID]).toBeUndefined()
  })

  test('demande d’essai : notification sur tous les appareils, puis la demande est effacée', async () => {
    const repo = fakeRepo(seed())
    repo.db.users[UID].pushTests.push({ id: 't1' })
    const push = fakePush()
    await handleUserWrite({ repo, push, now: 0, uid: UID, col: 'pushTests', docId: 't1', exists: true })
    expect(push.sent.map((s) => s.title)).toEqual(['Notification d’essai', 'Notification d’essai'])
    expect(repo.db.users[UID].pushTests).toEqual([])
    // L'effacement déclenche lui-même un événement : il ne renvoie rien.
    await handleUserWrite({ repo, push, now: 0, uid: UID, col: 'pushTests', docId: 't1', exists: false })
    expect(push.sent).toHaveLength(2)
  })
})
