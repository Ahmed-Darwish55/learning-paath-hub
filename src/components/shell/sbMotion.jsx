/* Sidebar motion, copied from Ahmed's reference reel (WhatsApp video, 10 Dec) — read at 60 fps, frame by frame.
 * Only motion lives here; the sidebar's look and structure are untouched.
 *
 * What the reel does (frame numbers at 60 fps, 1 frame = 16.7 ms):
 *  RAIL → PANEL (f23–f38, ~250 ms)
 *    - the rail's icons blur and fade out first (f24–f27, ~70 ms)
 *    - the rail and the panel share ONE centre: the glass widens to both sides around it (the page does not move)
 *    - while it widens the content is never empty: it smears into a heavy blur (a frosted slab, f888) and sharpens
 *    - the glass panel widens with NO overshoot: width 60 → 212 px over ~14 frames (230 ms), sine ease-in-out
 *      (slow start, fastest at the middle, soft landing; measured progress .13 @23%, .42 @46%, .80 @69%, .96 @85%)
 *    - the new content is already in place but blurred; it fades in and sharpens from ~100 ms to ~240 ms,
 *      all rows together (no per-row stagger)
 *  PANEL → RAIL (f597–f612, ~250 ms)
 *    - the panel's content blurs + fades out (f598–f603, ~90 ms) while the width already shrinks
 *    - width 212 → 60 px in 13 frames (215 ms), the same sine ease-in-out, no bounce
 *    - the rail icons fade/sharpen in (f605–f612) and the glass rim catches a short glint as it lands (f611–f613)
 *  SUB-VIEW PUSH (Dashboard → Messages, f160–f190)
 *    - old view: blurs, fades and drifts ~20 px toward the start edge (ease-in, ~120 ms)
 *    - new view: comes from ~30 px on the other side, ease-out, ~170 ms; header first, then the rows one by one
 *      about 4–5 frames apart (~70 ms), each fading out of a blur
 *  ACCORDION (Projects ▸ Reels / Carousels / Brand kit, f429–f445)
 *    - rows below slide down 65 px in 16 frames (~260 ms), cubic ease-in-out (.06 @25%, .55 @50%, .92 @75%),
 *      no overshoot; the chevron turns in the same time; the child rows fade in ~2 frames apart
 *  RAIL TOOLTIP (f658–f670)
 *    - one tooltip glides from icon to icon (35 px in ~12 frames, ~200 ms, CSS "ease"), its text blurs while moving
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { reduce } from '../../lib/motion.js'

/** Apple-style light spring (Ahmed: "a light bounce on open and close"): damping 0.72 → ~4 % overshoot,
 * peak at ~62 % of the duration, settled by the end. Used for the glass width in both directions. */
const Z = 0.72, WN = 5.3 / Z, WD = WN * Math.sqrt(1 - Z * Z)
export const springEase = p => p >= 1 ? 1 : 1 - Math.exp(-Z * WN * p) * (Math.cos(WD * p) + (Z / Math.sqrt(1 - Z * Z)) * Math.sin(WD * p))

export const SB = {
  ease: springEase,              // width morph: light spring, ~4 % past the target, then settles
  openW: 0.38, closeW: 0.36,     // width morph durations (peak reached at ~0.23 s, like the reel's arrival)
  outDur: 0.09, outBlur: 8,      // old content blur-out (sub-view push)
  smear: 12, smearOp: 0.7, smearDur: 0.085,  // the reel's frosted slab: content blurred, never gone
  openIn: [0.095, 0.1],          // new content [start, duration] when opening (sharp by f894 ≈ 200 ms)
  closeIn: [0.12, 0.09],         // rail icons [start, duration] when closing
  glintAt: 0.2,
  acc: 0.26, accEase: 'power3.inOut',   // accordion (cubic in-out)
  pushOut: 0.12, pushIn: 0.17, pushStep: 0.07,
}

const px = v => parseFloat(v) || 0
const isRtl = () => document.documentElement.dir === 'rtl' || document.dir === 'rtl'

function glint(el) {
  if (!el) return
  el.classList.remove('sb-land'); void el.offsetWidth; el.classList.add('sb-land')
  setTimeout(() => el.classList.remove('sb-land'), 320)
}

/** Desktop rail ⇄ panel, centre-anchored like the reel: the sidebar's column never changes width (the page does not
 * move); the glass card widens/narrows around its own centre. The content never vanishes: it smears into a heavy blur
 * (the reel's frosted slab, f884–f889), is swapped while smeared, and sharpens again. `commit` switches the React mode. */
export function morphSidebar(shell, fromMode, toMode, commit) {
  const sb = shell.querySelector('.sidebar'), body = sb?.querySelector('.sb-scroll')
  const cs = getComputedStyle(shell)
  const gap = px(cs.getPropertyValue('--sb-gap')) || 18, colW = px(cs.getPropertyValue('--sidebar-w')) || 300
  const W = { full: colW - gap, rail: (px(cs.getPropertyValue('--sidebar-w-rail')) || 72) - gap }
  const from = W[fromMode], to = W[toMode], opening = toMode === 'full'
  const state = { tl: null, enter: null }
  gsap.killTweensOf(sb)
  if (body) gsap.killTweensOf(body)
  const tl = gsap.timeline()
  state.tl = tl
  // 1. the current content smears into a blur (still visible, like the reel)
  if (body) tl.to(body, { opacity: SB.smearOp, filter: `blur(${SB.smear}px)`, duration: SB.smearDur, ease: 'power1.in' }, 0)
  // 2. the glass widens / narrows around its centre, sine in-out, no overshoot
  tl.fromTo(sb, { '--cw': from + 'px' }, { '--cw': to + 'px', duration: opening ? SB.openW : SB.closeW, ease: SB.ease }, 0)
  // 3. swap the content while it is smeared
  tl.call(commit, null, SB.smearDur)
  // 4. the new content starts smeared and sharpens — called from AppShell's layout effect once React rendered it
  const [inAt, inDur] = opening ? SB.openIn : SB.closeIn
  state.enter = () => {
    const nb = shell.querySelector('.sidebar .sb-scroll'); if (!nb) return
    gsap.set(nb, { opacity: SB.smearOp, filter: `blur(${SB.smear}px)` })
    if (opening) {
      // the panel's content keeps its final layout, centred on the card, and is revealed by the moving edges
      const fit = () => {
        const c = (W.full - (sb?.clientWidth || W.full)) / 2, k = Math.max(0, c), s = isRtl() ? 1 : -1
        nb.style.clipPath = `inset(0 ${k}px 0 ${k}px)`; nb.style.transform = `translateX(${s * c}px)`
      }
      nb.style.width = W.full + 'px'; nb.style.flex = 'none'; fit()
      tl.eventCallback('onUpdate', fit)
      state.done = () => { nb.style.width = ''; nb.style.flex = ''; nb.style.clipPath = ''; nb.style.transform = ''; gsap.set(sb, { clearProps: '--cw' }) }
    } else state.done = () => gsap.set(sb, { clearProps: '--cw' })
    tl.to(nb, { opacity: 1, filter: 'blur(0px)', duration: inDur, ease: 'power1.out', clearProps: 'filter,opacity' }, inAt)
    tl.call(() => glint(sb), null, 0.23)
  }
  return state
}

/** Phone drawer: a rail-wide strip appears at the drawer's centre and widens into the panel (and back). */
export function drawerMorph(el, { reverse = false, scrim, onComplete } = {}) {
  const body = el.querySelector('.sb-scroll'), close = el.querySelector('.drawer-close')
  const r = el.getBoundingClientRect(), stripW = 60, cx = r.left + r.width / 2
  const box = { w: reverse ? r.width : stripW }
  const apply = () => {
    const w = box.w
    gsap.set(el, { left: cx - w / 2, right: 'auto', width: w })
    if (body) body.style.transform = `translateX(${(w - r.width) / 2}px)`
  }
  el.style.overflow = 'hidden'
  if (body) { body.style.width = r.width + 'px'; body.style.flex = 'none' }
  const parts = [body, close].filter(Boolean)
  const done = () => {
    gsap.set(el, { clearProps: 'left,right,width,opacity,transform' }); el.style.overflow = ''
    if (body) { body.style.width = ''; body.style.flex = ''; body.style.transform = '' }
    onComplete?.()
  }
  const tl = gsap.timeline({ onComplete: done })
  if (!reverse) {
    apply()
    if (scrim) tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'sine.out' }, 0)
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.06, ease: 'none' }, 0)
    // the strip is never empty: the panel's content is already inside, smeared (the reel's frosted slab)
    gsap.set(parts, { opacity: SB.smearOp, filter: `blur(${SB.smear}px)` })
    tl.to(box, { w: r.width, duration: SB.openW, ease: SB.ease, onUpdate: apply }, 0.02)
    tl.to(parts, { opacity: 1, filter: 'blur(0px)', duration: SB.openIn[1], ease: 'power1.out', clearProps: 'filter,opacity' }, SB.openIn[0])
    tl.call(() => glint(el), null, 0.23)
  } else {
    tl.to(parts, { opacity: SB.smearOp, filter: `blur(${SB.smear}px)`, duration: SB.smearDur, ease: 'power1.in' }, 0)
    tl.to(box, { w: stripW, duration: SB.closeW, ease: SB.ease, onUpdate: apply }, 0)
    tl.to(el, { opacity: 0, duration: 0.08, ease: 'power1.in' }, 0.24)
    if (scrim) tl.to(scrim, { opacity: 0, duration: 0.24, ease: 'sine.in' }, 0)
  }
  return tl
}

/** Accordion for the week rows: height with cubic in-out, children fade in two frames apart, no bounce. */
export function SbCollapse({ open, children }) {
  const box = useRef(), first = useRef(true)
  const [render, setRender] = useState(open)
  useEffect(() => { if (open) setRender(true) }, [open])
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    if (first.current) { first.current = false; if (!open) gsap.set(el, { height: 0 }); return }
    gsap.killTweensOf(el)
    const kids = el.firstElementChild ? [...el.firstElementChild.children] : []
    gsap.killTweensOf(kids)
    if (reduce()) { gsap.set(el, { height: open ? 'auto' : 0 }); if (!open) setRender(false); return }
    if (open) {
      const h = el.scrollHeight
      gsap.fromTo(el, { height: el.offsetHeight }, { height: h, duration: SB.acc, ease: SB.accEase, onComplete: () => gsap.set(el, { height: 'auto' }) })
      gsap.fromTo(kids, { opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.13, stagger: 0.035, ease: 'power1.out', delay: 0.09, clearProps: 'filter,opacity' })
    } else {
      gsap.to(kids, { opacity: 0, filter: 'blur(4px)', duration: 0.1, ease: 'power1.in' })
      gsap.fromTo(el, { height: el.offsetHeight }, { height: 0, duration: SB.acc - 0.02, ease: SB.accEase, onComplete: () => { gsap.set(kids, { clearProps: 'filter,opacity' }); setRender(false) } })
    }
  }, [open, render])
  return <div ref={box} className="jcol sb-acc" style={{ overflow: 'hidden' }}>{render && children}</div>
}

/** Sub-view push: the old level drifts out toward the start edge, then the new one arrives from the end side. */
export function pushOut(panel, forward, then) {
  if (!panel || reduce()) { then(); return }
  const s = isRtl() ? -1 : 1
  gsap.killTweensOf(panel)
  gsap.to(panel, { x: -s * (forward ? 20 : -20), opacity: 0, filter: 'blur(6px)', duration: SB.pushOut, ease: 'power2.in', onComplete: then })
}
export function pushIn(panel, forward) {
  if (!panel || reduce()) { if (panel) gsap.set(panel, { clearProps: 'all' }); return }
  const s = isRtl() ? -1 : 1
  gsap.killTweensOf(panel)
  gsap.fromTo(panel, { x: s * (forward ? 30 : -30), opacity: 0, filter: 'blur(8px)' }, { x: 0, opacity: 1, filter: 'blur(0px)', duration: SB.pushIn, ease: 'power2.out', clearProps: 'all' })
}
/** Rows of a freshly shown list: header first, then one by one ~70 ms apart (capped), each out of a blur. */
export function revealRows(list, base = 0.03) {
  if (!list || reduce()) return null
  const kids = [...list.children].slice(0, 24)
  return gsap.fromTo(kids, { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.15, ease: 'power1.out', delay: base, stagger: i => Math.min(i, 5) * SB.pushStep, clearProps: 'filter,opacity' })
}

/** One tooltip for the whole rail that glides from icon to icon (as in the reel), instead of one per icon. */
export function useRailTip(sideRef, rail) {
  const [tip, setTip] = useState(null)
  useEffect(() => {
    const sb = sideRef.current; if (!sb || !rail) { setTip(null); return }
    let hideT
    const over = e => {
      const t = e.target.closest('[data-tip]'); if (!t || !sb.contains(t)) return
      if (gsap.isTweening(sb)) return
      clearTimeout(hideT)
      const a = t.getBoundingClientRect(), b = sb.getBoundingClientRect()
      setTip({ text: t.dataset.tip, y: a.top - b.top + a.height / 2, key: t.dataset.tip })
    }
    const out = e => { if (!e.relatedTarget || !sb.contains(e.relatedTarget) || !e.relatedTarget.closest('[data-tip]')) hideT = setTimeout(() => setTip(null), 60) }
    sb.addEventListener('pointerover', over); sb.addEventListener('pointerout', out)
    const off = () => setTip(null); window.addEventListener('scroll', off, true)
    return () => { sb.removeEventListener('pointerover', over); sb.removeEventListener('pointerout', out); window.removeEventListener('scroll', off, true); clearTimeout(hideT) }
  }, [rail])
  return tip
}
export function RailTip({ tip }) {
  const last = useRef({ y: 0, text: '' })
  if (tip) last.current = tip
  const { y, text } = last.current
  return <span className={'sb-tip' + (tip ? ' on' : '')} style={{ '--ty': y + 'px' }} aria-hidden="true"><span key={text} className="sb-tip-t">{text}</span></span>
}
