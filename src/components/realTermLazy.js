/* The real Linux terminal (xterm + v86) is heavy: load its code only when the terminal window first shows it.
   Same API as RealTerm.jsx; the helpers are no-ops until the module is here (the terminal is not on screen then). */
import { lazy } from 'react'

let mod = null
const load = () => import('./RealTerm.jsx').then(m => (mod = m))
export const RealTerm = lazy(() => load().then(m => ({ default: m.default })))
export function onCommand(f) {
  let off = null, dead = false
  load().then(m => { if (!dead) off = m.onCommand(f) })
  return () => { dead = true; off?.() }
}
export const refit = () => mod?.refit()
export const typeText = t => mod?.typeText(t)
export const focusTerm = () => mod?.focusTerm()
