// Study mode: the Udemy lecture opens in a small floating popup window over the hub (signed in with the
// learner's own Udemy account), the hub stays on the other half. Moving to another lesson in the hub
// sends the companion window to that lecture. Udemy does not allow its player to be embedded, so a
// side-by-side window is the closest legitimate "video inside the hub" experience.
import { useEffect, useState } from 'react'

let win = null
const subs = new Set()
const emit = () => subs.forEach(f => f(isOpen()))
export const isOpen = () => !!win && !win.closed
export const isMobile = () => typeof matchMedia !== 'undefined' && (matchMedia('(pointer: coarse)').matches || innerWidth < 900)

/** Open (or retarget) the companion window. Returns 'window' | 'tab'. */
export function openSide(url) {
  if (isMobile()) { window.open(url, '_blank', 'noopener'); return 'tab' }
  if (isOpen()) { try { win.location.href = url; win.focus(); return 'window' } catch { /* fall through */ } }
  // a small video-sized window floating over the hub (bottom corner), not a new tab
  const s = window.screen
  const W = Math.min(720, Math.round((s.availWidth || 1440) * 0.42)), H = Math.round(W * 9 / 16) + 150 // 16:9 player + Udemy's header
  const sx = window.screenX ?? 0, sy = window.screenY ?? 0, ow = window.outerWidth || s.availWidth, oh = window.outerHeight || s.availHeight
  const L = Math.round(document.dir === 'rtl' ? sx + 24 : sx + ow - W - 24)
  const T = Math.round(sy + oh - H - 24)
  win = window.open(url, 'lh-udemy', `popup=yes,width=${W},height=${H},left=${L},top=${T}`)
  if (!win) { window.open(url, '_blank'); return 'tab' }
  emit()
  const t = setInterval(() => { if (!isOpen()) { clearInterval(t); win = null; emit() } }, 1000)
  return 'window'
}
export function follow(url) { if (isOpen() && url) { try { win.location.href = url } catch { /* ignore */ } } }
export function focusSide() { if (isOpen()) win.focus() }
export function closeSide() { if (isOpen()) win.close(); win = null; emit() }

export function useStudyMode() {
  const [open, setOpen] = useState(isOpen())
  useEffect(() => { subs.add(setOpen); return () => subs.delete(setOpen) }, [])
  return open
}
