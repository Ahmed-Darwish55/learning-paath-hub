import { useEffect, useState } from 'react'
// Hash routes: #home, #course-linux~s2 (course page scrolled to a section), #path, #courses, #course-linux, #lesson-linux-l-2-3, #quiz-linux-s2, #task-step-1, #glossary, #report, #settings
export function parse(h) {
  const r = (h || '').replace(/^#/, '') || 'home'
  let m
  if ((m = r.match(/^lesson-([a-z0-9]+)-(.+)$/))) return { view: 'lesson', course: m[1], lesson: m[2] }
  if ((m = r.match(/^quiz-([a-z0-9]+)-(.+)$/))) return { view: 'quiz', course: m[1], section: m[2] }
  if ((m = r.match(/^course-([a-z0-9-]+?)(?:~(s[0-9a-z-]+))?$/))) return { view: 'course', course: m[1], sec: m[2] }
  if ((m = r.match(/^week-([0-9]+)$/))) return { view: 'courses', tab: 'path', week: +m[1] }
  if ((m = r.match(/^courses-(path|mine)$/))) return { view: 'courses', tab: m[1] }
  if ((m = r.match(/^task-(.+)$/))) return { view: 'task', task: m[1] }
  if ((m = r.match(/^notes-([a-z0-9-]+)$/))) return { view: 'notes', course: m[1] }
  if ((m = r.match(/^lab-(.+)$/))) return { view: 'lab', lab: m[1] }
  if ((m = r.match(/^gis-(.+)$/))) return { view: 'gis', lab: m[1] }
  if ((m = r.match(/^install-([a-z0-9]+)$/))) return { view: 'install', stage: m[1] }
  if ((m = r.match(/^room-([a-z0-9-]+)$/))) return { view: 'room', room: m[1] }
  return { view: r }
}
export function useRoute() {
  const [route, setRoute] = useState(() => parse(location.hash))
  useEffect(() => {
    const on = () => { setRoute(parse(location.hash)); window.scrollTo({ top: 0 }) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return route
}
export const go = h => { location.hash = h }
