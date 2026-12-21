import { minutesOf } from '../../lib/dates'

// Place les événements à heure fixe d'une journée : les événements qui se chevauchent
// partagent la largeur (`lane` = colonne, `lanes` = nombre de colonnes du groupe).
export function layoutTimed(items) {
  const events = items
    .map((item) => {
      const start = minutesOf(item.time)
      let endMin = item.end ? minutesOf(item.end) : start + 60
      if (endMin <= start) endMin = start + 60
      return { ...item, start, endMin }
    })
    .sort((a, b) => a.start - b.start || b.endMin - a.endMin)

  const out = []
  let group = []
  let laneEnds = []
  let groupEnd = -1

  const flush = () => {
    const lanes = laneEnds.length
    for (const e of group) out.push({ ...e, lanes })
    group = []
    laneEnds = []
    groupEnd = -1
  }

  for (const e of events) {
    if (group.length && e.start >= groupEnd) flush()
    let lane = laneEnds.findIndex((end) => end <= e.start)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(e.endMin)
    } else {
      laneEnds[lane] = e.endMin
    }
    group.push({ ...e, lane })
    groupEnd = Math.max(groupEnd, e.endMin)
  }
  if (group.length) flush()
  return out
}
