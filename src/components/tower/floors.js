/* The path as floors for the «المبنى» look, from the real progress (same rules as the sidebar journey). */
import { courseStats, currentStep } from '../../lib/progress.js'
import { stepState } from '../shell/Sidebar.jsx'

export function floorsOf(data, st) {
  const { hub, courses } = data
  const cur = currentStep(hub.path, st, courses)
  return hub.path.steps.map(s => {
    const list = (s.courses || []).map(id => courses[id]).filter(Boolean)
    const stats = list.map(c => ({ c, ...courseStats(c, st) }))
    const total = stats.reduce((a, x) => a + x.total, 0), done = stats.reduce((a, x) => a + x.done, 0)
    return {
      s, n: s.n, state: stepState(s, cur, st, courses), stats,
      started: new Set(stats.filter(x => x.done > 0 || (x.total === 0 && x.c.status === 'session')).map(x => x.c.id)),
      ratio: total ? done / total : 0, done, total,
    }
  })
}

export const initialsOf = name => {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!w.length) return '؟'
  return (w[0][0] + (w[1]?.[0] || '')).toUpperCase()
}
