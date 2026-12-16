/* «يُعرض الآن» — the one shared state of the learning player.
 * The lesson that is "playing" lives here (not in a page), so the mini player above the tab bar keeps showing it
 * on every page, and the full player picks up exactly where the learner stopped (lesson, idea, play/pause).
 * Kept in localStorage so a reload (or the next visit) reopens the same idea. */
import { useEffect, useState } from 'react'

const KEY = 'learningHub.player'
const blank = { c: null, l: null, beat: 0, total: 0, playing: false, speed: 1, voice: false, chapter: '', title: '', course: '' }
let s = (() => { try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}'), playing: false } } catch { return { ...blank } } })()
const subs = new Set()
let saveT
export const np = {
  get: () => s,
  set(patch) {
    s = { ...s, ...patch }
    subs.forEach(f => f(s))
    clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode */ } }, 200)
  },
  sub(f) { subs.add(f); return () => subs.delete(f) },
  /** where the mini player sat when it was tapped: the full player grows out of this rectangle */
  from: null,
  /** how many in-app page changes happened (so "minimise" can go back instead of leaving the app) */
  depth: 0,
  collapsing: false,
}
export function useNp() {
  const [v, setV] = useState(s)
  useEffect(() => np.sub(setV), [])
  return v
}

/* ---------- tiny event bus between the mini player and the full player ---------- */
export const npBus = new EventTarget()
export const emit = (type, detail) => npBus.dispatchEvent(new CustomEvent(type, { detail }))
