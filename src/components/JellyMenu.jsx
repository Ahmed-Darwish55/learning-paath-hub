/* JellyMenu — iOS 26 "Liquid Glass" jelly morph menu / popover (React 19 + GSAP 3.13).
 * Research notes (WWDC25 "Meet Liquid Glass" #219, "Build a SwiftUI app with the new design" #323, Apple HIG, dev forums 788935/822541):
 * 1. A menu is not presented "over" its button: the glass "bubble simply pops open to reveal the content", staying where you tapped — button and menu are ONE shape (glassEffectID morph inside one GlassEffectContainer).
 * 2. On touch the control first "lifts"/flexes (gel-like press, light energises from under the finger), then the shape stretches out with a spring and the material gets "thicker" (more opaque, deeper shadow) as it grows; closing re-absorbs it into the control.
 * 3. Nearby glass shapes bridge like liquid while close (shared sampling region → a blur+threshold "goo" bridge is the web analogue), then separate cleanly once apart.
 * 4. Material = lensing/refraction + a specular rim (1px inner top highlight, moving highlight that travels around the silhouette during the transition) + soft scatter; shadow adapts to what is behind.
 * 5. Content materialises slightly after the shape (staggered fade/lift of rows); Reduce Motion disables the elastic properties and just crossfades.
 * 6. Glass cannot sample glass: never nest blur-in-blur; text sits on a solid-enough tint, never on raw blur. */
import { createPortal } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'

const MARGIN = 12
const GAP = 8
const isRTL = () => typeof document !== 'undefined' && (document.dir === 'rtl' || document.documentElement.dir === 'rtl' || getComputedStyle(document.documentElement).direction === 'rtl')
const coarse = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

function radiusOf(el, w, h) {
  const raw = getComputedStyle(el).borderTopLeftRadius || '0px'
  const n = parseFloat(raw) || 0
  const px = raw.includes('%') ? (n / 100) * Math.min(w, h) : n
  return Math.min(px, Math.min(w, h) / 2)
}

/* ---------------------------------------------------------------------------------------------
 * jellyMorph(fromEl, toEl, opts) → gsap.timeline
 * Morphs `toEl` (position:fixed, final box already laid out) out of `fromEl`'s rounded rect.
 *  opts.reverse      false=open, true=close (shrinks back into fromEl, items fade first)
 *  opts.items        NodeList/array of children to stagger in/out
 *  opts.goo          wrapper that carries the SVG goo filter (faded in only while shapes bridge)
 *  opts.gooShape     silhouette inside `goo` that mirrors toEl's box
 *  opts.squash       squash fromEl (scale .94 → 1 back.out) so the two read as one jelly
 *  opts.onProgress   (t 0..1) e.g. to move the specular highlight
 *  opts.clearProps   props cleared from toEl at the end of an open (default 'height')
 * --------------------------------------------------------------------------------------------- */
export function jellyMorph(fromEl, toEl, opts = {}) {
  const { reverse = false, items = [], goo = null, gooShape = null, squash = true, duration = 0.5, ease = 'back.out(1.25)',
    closeDuration = 0.26, onProgress, onComplete, clearProps = 'height', fromRect: fr0, toRect: tr0 } = opts
  const tl = gsap.timeline({ paused: true, onComplete, onUpdate: onProgress ? () => onProgress(tl.progress()) : undefined })
  if (!fromEl || !toEl) return tl.play()
  const from = fr0 || fromEl.getBoundingClientRect()
  const to = tr0 || toEl.getBoundingClientRect()
  const startBox = { top: from.top, left: from.left, width: from.width, height: from.height, borderRadius: radiusOf(fromEl, from.width, from.height) }
  const endBox = { top: to.top, left: to.left, width: to.width, height: to.height, borderRadius: radiusOf(toEl, to.width, to.height) }
  const nodes = Array.from(items || [])

  if (reduce()) {
    if (!reverse) tl.fromTo(toEl, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out', clearProps: 'y' })
    else tl.to(toEl, { autoAlpha: 0, y: 4, duration: 0.12, ease: 'power2.in' })
    return tl.play()
  }

  /* Apple (iOS 26) menu, studied frame by frame from the reference video:
   * OPEN  : the round button itself swells (~1.12×) and goes soft, the blob stretches out of it towards the menu's
   *         final rounded-rect while its content is still a blur; the box overshoots slightly, then the text sharpens.
   * CLOSE : the panel blurs and shrinks back into the button as a drop — a thin goo neck connects the two for the
   *         last part of the travel — and the button pops back to its normal size. */
  /* Apple (iOS 26) menu, read frame by frame (60fps) from APPLE_MENU.mp4:
   *  OPEN  0–330ms  the pressed button swells a little (we start at the release)
   *        350–400  the button itself detaches and TRAVELS as a drop toward the centre of where the menu will be,
   *                 stretched along the direction of travel, its icon blurring away
   *        400–470  it lands as a big round blob at the menu's centre; the items are already inside, blurred
   *        470–620  the blob relaxes into the rounded rect (light overshoot) and the content sharpens
   *  CLOSE the panel blurs, contracts to a round blob at its own centre, travels back as a drop and lands in the
   *        button, which pops back with its icon.
   * One element does all of it: the trigger is hidden while the panel wears its box. */
  const seed = toEl.querySelector('.jelly-seed')
  const c0 = { x: startBox.left + startBox.width / 2, y: startBox.top + startBox.height / 2 }
  const c1 = { x: endBox.left + endBox.width / 2, y: endBox.top + endBox.height / 2 }
  const r0 = Math.max(startBox.width, startBox.height)
  const blob = Math.min(endBox.width, endBox.height) * 0.9 + 24
  const ang = Math.atan2(c1.y - c0.y, c1.x - c0.x) * 180 / Math.PI
  const px = { x: c0.x, y: c0.y, w: startBox.width, h: startBox.height, r: startBox.borderRadius, stretch: 1 }
  const apply = () => gsap.set(toEl, { left: px.x - px.w / 2, top: px.y - px.h / 2, width: px.w, height: px.h, borderRadius: px.r, rotation: px.stretch > 1.001 ? ang : 0, scaleX: px.stretch, scaleY: 1 / Math.sqrt(px.stretch), transformOrigin: '50% 50%' })
  if (!reverse) {
    tl.set(toEl, { autoAlpha: 1, ...startBox, filter: 'blur(0px)', opacity: 1 }, 0)
    tl.set(fromEl, { visibility: 'hidden' }, 0)
    if (seed) tl.set(seed, { opacity: 1, filter: 'blur(0px)', scale: 1 }, 0)
    if (goo) tl.set(goo, { autoAlpha: 0 }, 0)
    const T = 0.3   // travel
    // swell on release, then the drop leaves
    tl.to(px, { w: r0 * 1.12, h: r0 * 1.12, duration: 0.09, ease: 'power2.out', onUpdate: apply }, 0)
    tl.to(px, { x: c1.x, y: c1.y, duration: T, ease: 'power2.inOut', onUpdate: apply }, 0.08)
    tl.to(px, { stretch: 1.28, duration: T * 0.45, ease: 'power2.out', onUpdate: apply }, 0.08)
      .to(px, { stretch: 1, duration: T * 0.6, ease: 'power2.inOut', onUpdate: apply }, 0.08 + T * 0.45)
    tl.to(px, { w: blob, h: blob, r: blob / 2, duration: T, ease: 'power2.in', onUpdate: apply }, 0.1)
    if (seed) tl.to(seed, { opacity: 0, filter: 'blur(6px)', scale: 0.6, duration: 0.16, ease: 'power2.in' }, 0.12)
    tl.fromTo(toEl, { filter: 'blur(0px)' }, { filter: 'blur(7px)', duration: 0.18, ease: 'power1.in' }, 0.1)
    // landed: relax into the rounded rect with a light overshoot, sharpen
    const L = 0.08 + T
    tl.to(px, { w: endBox.width, h: endBox.height, r: endBox.borderRadius, duration: 0.42, ease: 'elastic.out(1, 0.78)', onUpdate: apply }, L)
    tl.to(toEl, { filter: 'blur(0px)', duration: 0.3, ease: 'power2.out' }, L + 0.04)
    tl.add(() => { if (!reverse) gsap.set(toEl, { clearProps: 'transform,filter' }); if (clearProps) gsap.set(toEl, { clearProps }) }, L + 0.46)
    if (nodes.length) tl.fromTo(nodes, { opacity: 0, filter: 'blur(8px)', y: 4 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.3, stagger: 0.025, ease: 'power2.out', clearProps: 'transform,filter' }, L - 0.06)
  } else {
    Object.assign(px, { x: c1.x, y: c1.y, w: endBox.width, h: endBox.height, r: endBox.borderRadius, stretch: 1 })
    if (goo) tl.set(goo, { autoAlpha: 0 }, 0)
    if (nodes.length) tl.to(nodes, { opacity: 0, filter: 'blur(6px)', duration: 0.12, stagger: { each: 0.008, from: 'end' }, ease: 'power1.in' }, 0)
    tl.to(toEl, { filter: 'blur(7px)', duration: 0.2, ease: 'power2.in' }, 0.02)
    // contract to a blob, then travel home as a drop
    tl.to(px, { w: blob, h: blob, r: blob / 2, duration: 0.22, ease: 'power2.in', onUpdate: apply }, 0.04)
    const T = 0.26, S = 0.22
    tl.to(px, { x: c0.x, y: c0.y, duration: T, ease: 'power2.inOut', onUpdate: apply }, S)
    tl.to(px, { stretch: 1.3, duration: T * 0.4, ease: 'power2.out', onUpdate: apply }, S)
      .to(px, { stretch: 1, duration: T * 0.6, ease: 'power2.in', onUpdate: apply }, S + T * 0.4)
    tl.to(px, { w: startBox.width, h: startBox.height, r: startBox.borderRadius, duration: T, ease: 'power2.in', onUpdate: apply }, S + 0.02)
    tl.to(toEl, { filter: 'blur(0px)', duration: 0.16, ease: 'power2.out' }, S + T - 0.12)
    if (seed) tl.fromTo(seed, { opacity: 0, scale: 0.6, filter: 'blur(5px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.14, ease: 'power2.out' }, S + T - 0.1)
    const E = S + T + 0.02
    tl.set(fromEl, { clearProps: 'visibility' }, E)
    tl.set(toEl, { autoAlpha: 0 }, E)
    tl.fromTo(fromEl, { scale: 1.14 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' }, E)
  }
  return tl.play()
}

/* ---------------------------------------------------------------------------------------------
 * ghostMorph(fromEl, toEl, {reverse}) — the same Apple-menu morph for elements that live in normal flow.
 * A fixed glass "ghost" box (plus a goo bridge) travels between the two rects while the real target
 * blurs in (or out); nothing in the layout is touched. Returns a gsap.timeline.
 * --------------------------------------------------------------------------------------------- */
let gooCount = 0
export function ghostMorph(fromEl, toEl, { reverse = false, fromRect, toRect, onComplete } = {}) {
  const a = fromRect || fromEl?.getBoundingClientRect(), b = toRect || toEl?.getBoundingClientRect()
  const tl = gsap.timeline({ onComplete })
  if (!a || !b || reduce()) {
    if (toEl) tl.fromTo(toEl, { opacity: reverse ? 1 : 0 }, { opacity: reverse ? 0 : 1, duration: 0.15, clearProps: 'opacity' })
    return tl
  }
  const ra = fromEl ? radiusOf(fromEl, a.width, a.height) : 12, rb = toEl ? radiusOf(toEl, b.width, b.height) : 22
  const box = r => ({ top: r.top, left: r.left, width: r.width, height: r.height })
  const id = 'morph-goo-' + (++gooCount)
  const wrap = document.createElement('div'); wrap.className = 'morph-goo'
  wrap.innerHTML = `<svg width="0" height="0" style="position:absolute"><defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/><feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></defs></svg><i></i><i></i>`
  wrap.style.filter = `url(#${id})`
  const [ga, gb] = wrap.querySelectorAll('i')
  const ghost = document.createElement('div'); ghost.className = 'morph-ghost'
  document.body.append(wrap, ghost)
  const start = reverse ? b : a, end = reverse ? a : b, rs = reverse ? rb : ra, re = reverse ? ra : rb
  gsap.set(ga, { ...box(start), borderRadius: rs }); gsap.set(gb, { ...box(start), borderRadius: rs })
  gsap.set(ghost, { ...box(start), borderRadius: rs, opacity: 1, filter: 'blur(6px)' })
  const dur = reverse ? 0.34 : 0.46, ease = reverse ? 'power3.in' : 'back.out(1.25)'
  if (!reverse) {
    if (fromEl) tl.fromTo(fromEl, { scale: 1 }, { scale: 1.12, duration: 0.1, ease: 'power2.out' }, 0).to(fromEl, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.55)', clearProps: 'transform' }, 0.16)
    tl.to([ghost, gb], { ...box(end), borderRadius: re, duration: dur, ease }, 0.06)
    tl.to(ghost, { filter: 'blur(0px)', duration: dur * 0.6 }, 0.1)
    tl.fromTo(wrap, { opacity: 1 }, { opacity: 0, duration: 0.16 }, 0.2)
    if (toEl) tl.fromTo(toEl, { opacity: 0, filter: 'blur(8px)', scale: 0.98 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 0.3, ease: 'power2.out', clearProps: 'opacity,filter,transform' }, 0.06 + dur * 0.45)
    tl.to(ghost, { opacity: 0, duration: 0.14 }, 0.06 + dur * 0.7)
  } else {
    if (toEl) tl.to(toEl, { opacity: 0, filter: 'blur(8px)', duration: 0.16, ease: 'power2.in' }, 0)
    tl.to([ghost, gb], { ...box(end), borderRadius: re, duration: dur, ease }, 0.08)
    tl.to(ghost, { filter: 'blur(10px)', duration: dur * 0.8 }, 0.1)
    tl.fromTo(wrap, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.08 + dur * 0.45).to(wrap, { opacity: 0, duration: 0.12 }, 0.08 + dur + 0.02)
    tl.to(ghost, { opacity: 0, duration: 0.1 }, 0.08 + dur - 0.04)
    if (fromEl) tl.fromTo(fromEl, { scale: 1.1 }, { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' }, 0.08 + dur - 0.06)
  }
  tl.add(() => { wrap.remove(); ghost.remove() })
  return tl
}

/* ------------------------------------------------------------------ placement */
/** room inside a panel of outer width pw: its side padding and borders taken off */
function innerW(p, pw) {
  const cs = getComputedStyle(p)
  const cut = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((n, k) => n + (parseFloat(cs[k]) || 0), 0)
  return Math.max(0, pw - cut)
}
/** bottom edge a panel may reach: the top of the phone tab bar when there is one, else the screen's bottom */
function floorY() {
  const h = window.innerHeight
  const n = document.querySelector('.tabbar, .cr-tabs'); if (!n) return h
  const r = n.getBoundingClientRect()
  return r.height > 0 && r.top > h * 0.6 && r.top < h && getComputedStyle(n).visibility !== 'hidden' ? r.top + MARGIN - 4 : h
}
function place(tr, pw, ph, { align, side, gap = GAP }) {
  const vw = window.innerWidth
  const vh = side === 'center' ? window.innerHeight : floorY()
  const rtl0 = isRTL()
  if (side === 'center') { // a bigger panel (notes, lists): it still grows out of its button, and lands in the middle of the screen
    return { top: Math.max(MARGIN, Math.round((vh - ph) / 2)), left: Math.max(MARGIN, Math.round((vw - pw) / 2)), side: 'center' }
  }
  if (side === 'start') { // beside the trigger, bottoms aligned: on its inline-start side, else the other side, else above it
    const roomL = tr.left - MARGIN, roomR = vw - tr.right - MARGIN
    const first = rtl0 ? 'R' : 'L', order = first === 'L' ? ['L', 'R'] : ['R', 'L']
    const hit = order.find(d => pw + gap <= (d === 'L' ? roomL : roomR))
    if (hit) {
      const left = hit === 'R' ? tr.right + gap : tr.left - gap - pw
      const top = Math.max(MARGIN, Math.min(tr.bottom - ph, vh - MARGIN - ph))
      return { top, left, side: 'start' }
    }
    side = 'top'
  }
  const roomBelow = vh - tr.bottom - MARGIN, roomAbove = tr.top - MARGIN
  let s = side
  if (s === 'bottom' && ph + gap > roomBelow && roomAbove > roomBelow) s = 'top'
  else if (s === 'top' && ph + gap > roomAbove && roomBelow > roomAbove) s = 'bottom'
  let top = s === 'bottom' ? tr.bottom + gap : tr.top - gap - ph
  const rtl = isRTL()
  const a = rtl ? (align === 'start' ? 'end' : align === 'end' ? 'start' : align) : align
  let left = a === 'start' ? tr.left : a === 'end' ? tr.right - pw : tr.left + tr.width / 2 - pw / 2
  left = Math.max(MARGIN, Math.min(left, vw - MARGIN - pw))
  top = Math.max(MARGIN, Math.min(top, vh - MARGIN - ph))
  return { top, left, side: s }
}

/* ------------------------------------------------------------------ context */
const JellyCtx = createContext({ close: () => {}, open: false, menu: false })
export const useJelly = () => useContext(JellyCtx)

/* open panels, oldest first: a menu opened from inside another panel (e.g. the model menu inside Darwish AI) is on top,
 * so a tap or Esc inside it must not close the panel underneath */
const openStack = new Set()
let openSeq = 0

const ITEM_SEL = '[role^="menuitem"]:not([aria-disabled="true"]):not([disabled])'

/* ------------------------------------------------------------------ base */
function JellyBase({ trigger, children, align = 'start', side = 'bottom', width = 240, label, onOpenChange, className = '', role = 'menu', roving = true, morphFrom, gap }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const contentRef = useRef(null)
  const gooRef = useRef(null)
  const gooARef = useRef(null)
  const gooBRef = useRef(null)
  const tlRef = useRef(null)
  const viaKeyboard = useRef(false)
  const openedAt = useRef(0) // order among open panels (see openStack)
  const fid = 'jelly-goo-' + useId().replace(/[^a-zA-Z0-9]/g, '')

  /* morphFrom: a selector inside the trigger the panel grows out of (e.g. a robot's belly lens) instead of the whole trigger */
  const srcOf = t => (morphFrom && t?.querySelector(morphFrom)) || t
  const emit = useCallback(o => { onOpenChange?.(o) }, [onOpenChange])

  const doOpen = useCallback((kb = false) => { viaKeyboard.current = kb; openedAt.current = ++openSeq; setMounted(true); setOpen(true); emit(true) }, [emit])

  const close = useCallback(() => {
    if (!open) return
    setOpen(false); emit(false)
    const t = triggerRef.current, p = panelRef.current
    const back = p && t && p.contains(document.activeElement)
    if (back) {
      t.focus({ preventScroll: true })
      // the trigger can be hidden while it morphs back: give focus once more when it is visible again
      setTimeout(() => { if (document.activeElement === document.body || !document.activeElement) t.focus({ preventScroll: true }) }, 520)
    }
    tlRef.current?.kill()
    if (!p) { setMounted(false); return }
    tlRef.current = jellyMorph(srcOf(t), p, {
      reverse: true, items: contentRef.current?.children, goo: gooRef.current, gooShape: gooBRef.current,
      onProgress: pr => p.style.setProperty('--hx', String(isRTL() ? 15 + 70 * pr : 85 - 70 * pr)),
      onComplete: () => setMounted(false),
    })
  }, [open, emit])

  const toggle = useCallback(e => { open ? close() : doOpen(e && e.detail === 0 && e.type === 'click') }, [open, close, doOpen])

  /* lay out + run open morph once the portal is in the DOM */
  useLayoutEffect(() => {
    if (!mounted || !open) return
    const t = triggerRef.current, p = panelRef.current, c = contentRef.current
    if (!t || !p) return
    const tr = t.getBoundingClientRect()
    const pw = Math.min(width, window.innerWidth - MARGIN * 2)
    p.style.width = pw + 'px'; p.style.height = ''
    // the content keeps its final width while the box grows. That width is the room INSIDE the panel (its padding and
    // border taken off): with the panel's outer width the content was 10px too wide and slid under the panel's
    // inline-end edge, so every menu had less space on one side than on the other (in Arabic: tight on the left).
    if (c) c.style.width = innerW(p, pw) + 'px'
    const ph = p.offsetHeight
    const pos = place(tr, pw, ph, { align, side, gap })
    p.style.top = pos.top + 'px'; p.style.left = pos.left + 'px'
    p.dataset.side = pos.side
    p.style.setProperty('--hx', String(isRTL() ? 85 : 15))
    const src = srcOf(t), sr = src.getBoundingClientRect()
    const seed = p.querySelector('.jelly-seed')
    if (seed && src !== t) seed.style.display = 'none'
    else if (seed) {
      seed.innerHTML = t.innerHTML
      const anchorEnd = Math.abs((pos.left + pw) - tr.right) < Math.abs(pos.left - tr.left)
      Object.assign(seed.style, { width: tr.width + 'px', height: tr.height + 'px', top: '0px', left: anchorEnd ? 'auto' : '0px', right: anchorEnd ? '0px' : 'auto' })
    }
    gsap.set(gooARef.current, { top: sr.top, left: sr.left, width: sr.width, height: sr.height, borderRadius: radiusOf(src, sr.width, sr.height) })
    tlRef.current?.kill()
    tlRef.current = jellyMorph(src, p, {
      items: c?.children, goo: gooRef.current, gooShape: gooBRef.current,
      toRect: { top: pos.top, left: pos.left, width: pw, height: ph },
      onProgress: pr => p.style.setProperty('--hx', String(isRTL() ? 85 - 70 * pr : 15 + 70 * pr)),
    })
    const first = roving ? p.querySelector(ITEM_SEL) : null
    const give = () => { if (viaKeyboard.current && first) first.focus({ preventScroll: true }); else p.focus({ preventScroll: true }) }
    give()
    // the panel may still be invisible on the first frame of the morph: make sure focus really landed inside
    setTimeout(() => { if (panelRef.current && !panelRef.current.contains(document.activeElement)) give() }, 420)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, open])

  useEffect(() => () => { tlRef.current?.kill() }, [])

  /* outside click, Esc, scroll, resize */
  useEffect(() => {
    if (!open) return
    const me = openedAt.current; openStack.add(me)
    const onTop = () => Math.max(...openStack) === me
    const onDown = e => { const t = triggerRef.current, p = panelRef.current; if (p?.contains(e.target) || t?.contains(e.target)) return; if (!onTop() && e.target?.closest?.('.jelly-panel')) return; close() }
    const onKey = e => { if (e.key === 'Escape' && onTop()) { e.preventDefault(); close() } }
    const reposition = () => {
      const t = triggerRef.current, p = panelRef.current
      if (!t || !p || (tlRef.current && tlRef.current.isActive())) return
      const tr = t.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight
      const pos = place(tr, pw, ph, { align, side, gap })
      let top = pos.top
      // typing on a phone: keep the panel above the on-screen keyboard (the visual viewport shrinks, the layout one may not)
      const vv = window.visualViewport
      if (vv && p.contains(document.activeElement)) { const vb = vv.offsetTop + vv.height - MARGIN; if (top + ph > vb) top = Math.max(vv.offsetTop + MARGIN, vb - ph) }
      p.style.top = top + 'px'; p.style.left = pos.left + 'px'; p.dataset.side = pos.side
      gsap.set(gooARef.current, { top: tr.top, left: tr.left })
    }
    // the keyboard opening scrolls the page to reveal the focused field: that must not close the panel
    const typing = () => panelRef.current?.contains(document.activeElement)
    const onScroll = e => { if (e.target instanceof Node && panelRef.current?.contains(e.target)) return; if (e.target?.closest?.('.jelly-panel')) return; if (side === 'center') return // a mid-screen panel is not tied to its button's spot: scrolling the page (focus, a tap near the edge) must not close it
       coarse() && !typing() ? close() : reposition() }
    const vv = window.visualViewport
    const onFocus = e => { if (panelRef.current?.contains(e.target)) setTimeout(reposition, 320) }
    vv?.addEventListener('resize', reposition); vv?.addEventListener('scroll', reposition)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', reposition)
    return () => {
      openStack.delete(me)
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', reposition)
      vv?.removeEventListener('resize', reposition); vv?.removeEventListener('scroll', reposition)
      document.removeEventListener('focusin', onFocus)
    }
  }, [open, close, align, side])

  /* roving focus inside the menu */
  const onPanelKey = e => {
    if (e.key === 'Tab') {
      e.preventDefault()
      if (roving) { close(); return }
      // dialogs keep Tab inside the panel (focus trap) until Esc or ✕
      const p = panelRef.current; if (!p) return
      const f = Array.from(p.querySelectorAll('a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])')).filter(x => x.offsetParent !== null || x === document.activeElement)
      if (!f.length) return
      const i = f.indexOf(document.activeElement)
      f[(i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length)].focus({ preventScroll: true })
      return
    }
    if (!roving) return
    const p = panelRef.current; if (!p) return
    const items = Array.from(p.querySelectorAll(ITEM_SEL)); if (!items.length) return
    const i = items.indexOf(document.activeElement)
    const go = n => { e.preventDefault(); items[(n + items.length) % items.length].focus({ preventScroll: true }) }
    switch (e.key) {
      case 'ArrowDown': return go(i + 1)
      case 'ArrowUp': return go(i - 1)
      case 'Home': return go(0)
      case 'End': return go(items.length - 1)
      case ' ': case 'Enter':
        if (i >= 0 && items[i].tagName === 'A') { e.preventDefault(); items[i].click() }
        return
      default: return
    }
  }

  const onTriggerKey = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || ((e.key === 'Enter' || e.key === ' ') && !open && e.currentTarget.tagName !== 'BUTTON')) {
      e.preventDefault(); if (!open) doOpen(true)
    }
  }

  const triggerProps = {
    'aria-haspopup': role === 'menu' ? 'menu' : 'dialog',
    'aria-expanded': open,
    'data-open': open ? 'true' : 'false',
    'data-jelly-trigger': '',
    onKeyDown: onTriggerKey,
  }

  return (
    <JellyCtx.Provider value={{ close, open, menu: role === 'menu' }}>
      {trigger({ ref: triggerRef, open, toggle, props: triggerProps })}
      {mounted && createPortal(
        <div className="jelly-root">
          <svg className="jelly-goo-svg" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
              <filter id={fid} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" />
                <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="g" />
                <feComposite in="SourceGraphic" in2="g" operator="atop" />
              </filter>
            </defs>
          </svg>
          <div className="jelly-goo" ref={gooRef} style={{ filter: `url(#${fid})`, WebkitFilter: `url(#${fid})` }} aria-hidden="true">
            <i className="jelly-goo-shape" ref={gooARef} />
            <i className="jelly-goo-shape" ref={gooBRef} />
          </div>
          <div
            ref={panelRef}
            className={`jelly-panel ${className}`.trim()}
            role={role}
            aria-label={label}
            aria-modal={role === 'dialog' ? 'false' : undefined}
            tabIndex={-1}
            data-state={open ? 'open' : 'closing'}
            onKeyDown={onPanelKey}
          >
            <div className="jelly-seed" aria-hidden="true" />
            <div className="jelly-content" ref={contentRef}>{children}</div>
          </div>
        </div>,
        document.body
      )}
    </JellyCtx.Provider>
  )
}

/* ------------------------------------------------------------------ public components */
export function JellyMenu(props) { return <JellyBase role="menu" roving {...props} /> }
export function JellyPopover({ width = 320, ...props }) { return <JellyBase role="dialog" roving={false} width={width} {...props} /> }
export const JellySheet = JellyPopover

export function JellyItem({ as, icon, tone, checked, shortcut, disabled, onSelect, closeOnSelect = true, children, className = '', href, ...rest }) {
  const { close, menu } = useJelly()
  const Tag = as || (href ? 'a' : 'button')
  // inside a real menu the items rove (menuitem, tabIndex -1); inside a dialog/popover or the phone panel
  // they are ordinary links/buttons so Tab reaches them and screen readers don't expect a menu around them
  const itemRole = menu ? (checked !== undefined ? 'menuitemcheckbox' : 'menuitem') : (checked !== undefined ? 'switch' : undefined)
  const onClick = e => {
    if (disabled) { e.preventDefault(); return }
    onSelect?.(e)
    if (!e.defaultPrevented && closeOnSelect) close()
  }
  return (
    <Tag
      role={itemRole}
      tabIndex={menu ? -1 : undefined}
      type={Tag === 'button' ? 'button' : undefined}
      href={href}
      aria-checked={checked !== undefined ? !!checked : undefined}
      aria-disabled={disabled || undefined}
      disabled={Tag === 'button' ? disabled : undefined}
      data-tone={tone || undefined}
      className={`jelly-item ${className}`.trim()}
      onClick={onClick}
      {...rest}
    >
      {icon ? <span className="jelly-ico"><Icon name={icon} size={18} /></span> : null}
      <span className="jelly-label">{children}</span>
      {shortcut ? <kbd className="jelly-kbd">{shortcut}</kbd> : null}
      {checked ? <span className="jelly-check"><Icon name="check" size={16} /></span> : null}
    </Tag>
  )
}

export function JellyDivider() { return <div className="jelly-divider" role="separator" /> }

export function JellyHeading({ children }) { return <div className="jelly-heading" role="presentation">{children}</div> }
