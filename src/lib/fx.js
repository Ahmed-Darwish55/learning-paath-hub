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

/** Run the arrival for a page root. Returns a cleanup. */
export function choreograph(root) {
  if (!root || reduce()) return () => {}
  stop()
  const rtl = document.documentElement.dir === 'rtl'
  const phone = innerWidth < 700
  const vh = innerHeight
  const all = blocksOf(root)
  if (!all.length) return () => {}
  const top0 = Math.min(...all.map(b => b.el.getBoundingClientRect().top))
  const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.7 } })
  const scrollEls = []
  let n = 0
  for (const b of all) {
    const el = b.el, r = el.getBoundingClientRect()
    if (r.top > vh * 0.96) { // below the first screen: it plays when you scroll to it (GSAP ScrollTrigger)
      const col = b.kind === 'tile' ? Math.min(4, Math.round((rtl ? innerWidth - r.right : r.left) / Math.max(120, r.width))) : 0
      const CLEAR = 'transform,opacity,filter,clipPath,transformOrigin,transformPerspective'
      // calm and clean (Ahmed, 16 Dec night: the tilted, blurred panes looked broken mid-flight): each block simply
      // rises 28px and fades in as it is reached; cards in one row follow each other by 70ms, reading side first.
      const st = gsap.timeline({ delay: col * 0.07, defaults: { ease: 'power3.out', duration: phone ? 0.55 : 0.7 },
        scrollTrigger: { trigger: el, start: 'top 94%', once: true }, onComplete: () => gsap.set(el, { clearProps: CLEAR }) })
      st.from(el, { opacity: 0, y: b.kind === 'row' ? 16 : 28 }, 0)
      scrollEls.push({ el, st }); continue
    }
    const side = rtl ? innerWidth - r.right : r.left
    const at = 0.03 + Math.max(0, (r.top - top0) / vh) * 0.3 + (side / innerWidth) * 0.12
    const clear = { clearProps: 'transform,opacity,filter,clipPath,transformOrigin,transformPerspective' }
    if (n++ > 26) continue
    // calm arrival (16 Dec night): no 3D hinge, no blur, no clipping; each piece fades up a little, in reading order
    if (b.kind === 'hero') tl.from(el, { opacity: 0, y: 18, duration: 0.7, ...clear }, at)
    else if (b.kind === 'row') tl.from(el, { opacity: 0, x: rtl ? 20 : -20, duration: 0.6, ...clear }, at * 0.6)
    else tl.from(el, { opacity: 0, y: 24, scale: 0.985, duration: 0.7, ...clear }, at)
  }
  live = { tl, scrollEls }
  // late content (lazy pages, images, charts) moves things: re-measure the scroll starts a few times
  live.timers = [600, 1600, 3200].map(ms => setTimeout(() => ScrollTrigger.refresh(), ms))
  // safety net: if frames are throttled (background tab), never leave anything half-drawn
  const safe = setTimeout(() => { if (live?.tl === tl && tl.progress() < 1) tl.progress(1) }, 3200)
  live.safe = safe
  return stop
}

export function stop() {
  if (!live) return
  clearTimeout(live.safe)
  live.timers?.forEach(clearTimeout)
  for (const { el, st } of live.scrollEls) { st.scrollTrigger?.kill(); st.kill(); gsap.set(el, { clearProps: 'transform,opacity,filter,clipPath,transformOrigin,transformPerspective' }) }
  live.tl.progress(1).kill()
  live = null
}

/** Desktop: pressable cards lean towards the pointer. */
let tiltOn = false
export function enableTilt() {
  if (tiltOn || typeof matchMedia === 'undefined' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
  tiltOn = true
  const SEL = 'a.card, .card.link, button.card, a.ccard, .course-card a, a.cc'
  let cur = null
  const leave = el => { gsap.to(el, { rotationX: 0, rotationY: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.55)', clearProps: 'transform,transformPerspective' }) }
  addEventListener('pointermove', e => {
    if (reduce()) return
    const el = e.target.closest?.(SEL)
    if (cur && cur !== el) { leave(cur); cur = null }
    if (!el || el.closest('.jelly-root, .sidebar, .island-wrap')) return
    const r = el.getBoundingClientRect()
    if (r.width > 900 || r.height > 520) return // big panels stay still
    cur = el
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5
    const k = Math.max(2.5, 7 - r.width / 140)
    gsap.to(el, { rotationY: px * k, rotationX: -py * k, y: -3, transformPerspective: 900, duration: 0.45, ease: 'power3.out', overwrite: 'auto' })
  }, { passive: true })
  document.addEventListener('pointerleave', () => { if (cur) { leave(cur); cur = null } })
}
