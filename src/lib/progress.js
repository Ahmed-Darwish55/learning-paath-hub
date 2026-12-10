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
  Object.values(data.courses).forEach(c => lessonsOf(c).forEach(l => { total++; if (isDone(state, c.id, l.id)) done++ }))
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
