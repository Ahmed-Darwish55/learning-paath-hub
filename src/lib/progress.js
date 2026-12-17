import { lessonsOf } from './data.js'
import { today, daysBetween } from './store.js'

/** Derived numbers used by several views; pure functions of data + state. */
export function courseStats(course, state) {
  const ls = lessonsOf(course)
  const done = ls.filter(l => isDone(state, course.id, l.id)).length
  return { total: ls.length, done, ratio: ls.length ? done / ls.length : 0 }
}
export const doneKey = (courseId, lessonId) => lessonId + '@' + courseId
export const isDone = (state, courseId, lessonId) => !!state.done[doneKey(courseId, lessonId)]

export function overall(data, state) {
  let total = 0, done = 0
  const imported = new Set((data.hub?.courses || []).filter(c => c.generated).map(c => c.id)) // imported Udemy courses are hidden for now
  Object.values(data.courses).filter(c => !c.generated && !c.extra && !imported.has(c.id)) // extra courses (outside the weekly path) keep their own counts.forEach(c => lessonsOf(c).forEach(l => { total++; if (isDone(state, c.id, l.id)) done++ }))
  return { total, done, ratio: total ? done / total : 0 }
}

export function currentStep(path, state, courses) {
  const t = today()
  const byDate = path.steps.find(s => t >= s.start && t <= s.end)
  const firstOpen = path.steps.find(s => !stepDone(s, state, courses))
  return firstOpen || byDate || path.steps[0]
}
export function stepDone(step, state, courses) {
  const cs = step.courses.map(id => courses[id]).filter(c => c && c.sections?.length)
  return cs.length > 0 && cs.every(c => courseStats(c, state).ratio === 1)
}

export function nextLessons(data, state, n = 4) {
  const out = []
  for (const step of data.hub.path.steps) for (const cid of step.courses) {
    const c = data.courses[cid]; if (!c) continue
    for (const l of lessonsOf(c)) { if (!isDone(state, cid, l.id)) out.push({ c, l }); if (out.length >= n) return out }
  }
  return out
}
export const daysLeft = deadline => Math.max(0, daysBetween(today(), deadline))
export function quizAvg(state) {
  const v = Object.values(state.quiz).filter(q => q.total)
  return v.length ? Math.round((v.reduce((a, q) => a + q.best / q.total, 0) / v.length) * 100) : null
}

/** Where "Continue where you left off" should land: the last opened lesson if it is not done yet,
 *  otherwise the lesson right after it, otherwise the first open lesson on the path. */
export function resumeLesson(data, state) {
  const h = state.last || ''
  for (const c of Object.values(data.courses)) {
    if (!h.startsWith(`#lesson-${c.id}-`)) continue
    const all = lessonsOf(c), i = all.findIndex(l => h === `#lesson-${c.id}-${l.id}`)
    if (i < 0) break
    if (!isDone(state, c.id, all[i].id)) return { c, l: all[i], i, n: all.length, fresh: false }
    const nx = all.slice(i + 1).find(l => !isDone(state, c.id, l.id))
    if (nx) return { c, l: nx, i: all.indexOf(nx), n: all.length, fresh: false }
  }
  const f = nextLessons(data, state, 1)[0]
  if (!f) return null
  const all = lessonsOf(f.c)
  return { ...f, i: all.findIndex(l => l.id === f.l.id), n: all.length, fresh: !h }
}

/** First section quiz the learner has not taken yet (for empty states that point to the next action). */
export function firstQuiz(data, state) {
  for (const step of data.hub.path.steps) for (const cid of step.courses) {
    const c = data.courses[cid]; if (!c) continue
    for (const s of c.sections || []) if (s.quiz?.length && !state.quiz[c.id + '-' + s.id]) return { href: `#quiz-${c.id}-${s.id}`, c, s }
  }
  return null
}
