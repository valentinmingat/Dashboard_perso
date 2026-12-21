// Objectifs long terme : progression par jalons.

export function progress(goal) {
  const ms = goal.milestones || []
  return ms.length ? ms.filter((m) => m.done).length / ms.length : 0
}

// Par date ; les jalons sans date gardent leur ordre, à la fin.
export function sortedMilestones(goal) {
  return (goal.milestones || [])
    .map((m, i) => ({ m, i }))
    .sort((a, b) => {
      if (a.m.date && b.m.date) return a.m.date.localeCompare(b.m.date) || a.i - b.i
      if (a.m.date) return -1
      if (b.m.date) return 1
      return a.i - b.i
    })
    .map((x) => x.m)
}

export const nextMilestone = (goal) => sortedMilestones(goal).find((m) => !m.done) || null
