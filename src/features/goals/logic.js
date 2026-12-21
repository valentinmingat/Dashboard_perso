import { daysBetween, formatFull } from '../../lib/dates'

// Objectifs long terme : des jalons, puis l'objectif lui-même comme dernière étape.
// `achieved` (et `achievedOn`, le jour) : l'objectif est atteint.

// Part des étapes franchies : les jalons, plus l'objectif, qui compte pour la dernière.
// Tous les jalons franchis, il reste l'objectif : la barre n'est pas pleine.
export function progress(goal) {
  if (goal.achieved) return 1
  const ms = goal.milestones || []
  return ms.filter((m) => m.done).length / (ms.length + 1)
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

// Ce qu'il reste à faire : le prochain jalon, sinon l'objectif lui-même ; rien s'il est atteint.
export function nextStep(goal) {
  if (goal.achieved) return null
  const m = nextMilestone(goal)
  if (m) return { label: 'Prochain jalon', title: m.title, date: m.date || null }
  return { label: 'Prochaine étape', title: goal.title, date: goal.targetDate || null }
}

// Valider l'objectif (en retenant le jour), ou annuler.
export const achievePatch = (goal, today) =>
  goal.achieved ? { achieved: false, achievedOn: null } : { achieved: true, achievedOn: today }

export function deadlineLabel(goal, today) {
  if (goal.achieved) return goal.achievedOn ? `Objectif atteint le ${formatFull(goal.achievedOn)}` : 'Objectif atteint'
  if (!goal.targetDate) return "Pas d'échéance"
  const d = daysBetween(today, goal.targetDate)
  if (d < 0) return `Échéance dépassée depuis ${-d} jour${d < -1 ? 's' : ''}`
  if (d === 0) return "Échéance aujourd'hui"
  return `Pour le ${formatFull(goal.targetDate)}, dans ${d} jour${d > 1 ? 's' : ''}`
}

// Version courte, quand la date figure déjà sous le drapeau de la frise : les jours qui restent.
export function deadlineShort(goal, today) {
  const d = !goal.achieved && goal.targetDate ? daysBetween(today, goal.targetDate) : 0
  if (d === 1) return 'Échéance demain'
  if (d > 1) return `Échéance dans ${d} jours`
  return deadlineLabel(goal, today)
}

// Ligne courte sous la barre de progression : ce qu'il reste à faire, ou le jour de la réussite.
export function nextStepLine(goal, today) {
  const next = nextStep(goal)
  return next ? `${next.label} : ${next.title}` : deadlineLabel(goal, today)
}
