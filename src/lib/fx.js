/* fx.js — the motion director (Ahmed, 16 Dec: "every element should arrive with a beautiful, creative
   animation when the page opens, and move when you scroll; GSAP + three.js; nothing traditional").

   How it works, in three layers:
   1. Arrival (GSAP): when a page opens, everything in the first screen assembles itself, ordered by
      where it sits (reading order, from the top-right in Arabic):
        hero   → a glass iris opens from the middle, the title is written on from the reading side
        tiles  → cards in a grid swing in like glass panes on a hinge, in a diagonal wave
        rows   → list rows slide in from the reading side as one ribbon
        blocks → condense out of a blur and unveil downwards
   2. Scroll (GSAP ScrollTrigger): everything below the first screen fades up as you reach it, cards in one
      row one after another. (16 Dec night: Ahmed found the hinge/blur/curtain version ugly; keep it calm.)
   3. Touch (GSAP): cards you can press lean towards the pointer in 3D on desktop.
   Nothing is ever left hidden: arrival tweens clear their styles, and the scroll layer clears them when it lands.
   "Less motion" (Settings or the OS) turns all of it off. */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reduce } from './motion.js'

const SKIP = '[data-fx="off"], .jelly-root, script, style, template, .island-wrap, .tabbar, .ft-peng, .buddy, .bb-root'
const HERO = '.page-hero, .ct-hero, .hero-glass, .rep-head, .course-head, .qz-head, .nb-hero, .pl-hero, .cg-hero, .cr-hero'
const ROW = '.lrow, .row, li, .sb-row, .gl-row, .lb-row, .tl-row'
gsap.registerPlugin(ScrollTrigger)
const vis = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 }

/** Split a page into the pieces that move on their own. */
function blocksOf(root, depth = 0, out = []) {
  for (const el of root.children) {
    if (!(el instanceof HTMLElement) || el.matches(SKIP) || !vis(el)) continue
    const s = getComputedStyle(el)
    if (s.display === 'contents') { blocksOf(el, depth, out); continue }
    if (s.position === 'fixed' || s.position === 'sticky' || s.position === 'absolute') continue
    const kids = [...el.children].filter(k => k instanceof HTMLElement && !k.matches(SKIP) && vis(k) && !['absolute', 'fixed', 'sticky'].includes(getComputedStyle(k).position))
    const cols = s.display.includes('grid') ? s.gridTemplateColumns.split(' ').filter(Boolean).length : 0
    const grid = (cols > 1) || (s.display.includes('flex') && s.flexWrap === 'wrap' && kids.length > 1 && s.flexDirection.startsWith('row'))
    if (grid && kids.length >= 2 && kids.length <= 48 && depth < 4) { kids.forEach(k => out.push({ el: k, kind: 'tile' })); continue }
    const r = el.getBoundingClientRect()
    if (!el.matches(HERO) && depth < 3 && kids.length >= 2 && (r.height > innerHeight * 0.9 || (s.display.includes('flex') && s.flexDirection.startsWith('column') && kids.length >= 3) || (s.display === 'block' && kids.length >= 3))) {
      blocksOf(el, depth + 1, out); continue
    }
    out.push({ el, kind: el.matches(HERO) || (!out.length && depth === 0 && r.top < innerHeight * 0.5) ? 'hero' : el.matches(ROW) ? 'row' : 'block' })
  }
  return out
}

let live = null // { tl, scrollEls }

/** Run the arrival for a page root. Returns a cleanup.
 *  16 Dec night (Ahmed: "laggy, heavy, things run into each other"): nothing moves any more. The page itself
 *  fades in once (AppShell), and blocks below the first screen only fade in (opacity, GPU only) when you reach
 *  them, in one ScrollTrigger.batch. No translate, scale, blur or 3D, so nothing can cross a neighbour mid-flight. */
export function choreograph(root) {
  if (!root || reduce()) return () => {}
  stop()
  const vh = innerHeight
  const below = blocksOf(root).map(b => b.el).filter(el => el.getBoundingClientRect().top > vh * 0.96).slice(0, 80)
  if (!below.length) return () => {}
  gsap.set(below, { opacity: 0 })
  const triggers = ScrollTrigger.batch(below, { start: 'top 96%', once: true,
    onEnter: els => gsap.to(els, { opacity: 1, duration: 0.35, ease: 'power1.out', stagger: 0.04, overwrite: true, clearProps: 'opacity' }) })
  live = { triggers, els: below }
  live.timers = [800, 2400].map(ms => setTimeout(() => ScrollTrigger.refresh(), ms))
  return stop
}

export function stop() {
  if (!live) return
  live.timers?.forEach(clearTimeout)
  live.triggers.forEach(t => t.kill())
  gsap.killTweensOf(live.els); gsap.set(live.els, { clearProps: 'opacity' })
  live = null
}

/** Desktop card tilt was removed (16 Dec night): 3D lean on hover caused jank and pushed cards into their
 *  neighbours. Kept as a no-op so callers stay valid. */
export function enableTilt() {}
