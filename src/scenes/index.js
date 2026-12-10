// Scene registry: lesson id → interactive SVG scene component. Loaded lazily per section so the
// first paint stays light. Heroes are per-section decorative scenes; JourneyMap powers the Home page.
import { lazy } from 'react'
const mods = {
  s1: () => import('./s1.jsx'), s2: () => import('./s2.jsx'), s3: () => import('./s3.jsx'), s4: () => import('./s4.jsx'),
}
const cache = {}
/** Returns a lazy component for a lesson id like "l-2-3" (section 2) or null if none exists. */
export function sceneFor(lessonId) {
  const m = /^l-(\d)-/.exec(lessonId); if (!m) return null
  const sec = 's' + m[1]; if (!mods[sec]) return null
  const key = sec + ':' + lessonId
  if (!cache[key]) cache[key] = lazy(() => mods[sec]().then(x => ({ default: x.default[lessonId] || (() => null) })))
  return cache[key]
}
const heroes = {}
export function heroFor(sectionId) {
  const n = { s1: 'HeroS1', s2: 'HeroS2', s3: 'HeroS3', s4: 'HeroS4' }[sectionId]; if (!n) return null
  if (!heroes[n]) heroes[n] = lazy(() => import('./s4.jsx').then(x => ({ default: x[n] })))
  return heroes[n]
}
export const JourneyMap = lazy(() => import('./s4.jsx').then(x => ({ default: x.JourneyMap })))
