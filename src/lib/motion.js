// GSAP presets (DESIGN.md §6). Every preset respects prefers-reduced-motion by setting final values instantly.
import gsap from 'gsap'

// "less motion": the OS setting OR the learner's own choice in Settings (html[data-motion="less"])
export const reduce = () => (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'less') || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)

/** Page / section enter: children fade+lift in sequence. Returns a cleanup. */
export function pageEnter(el, { stagger = 0.06, y = 16 } = {}) {
  if (!el || reduce()) return () => {}
  const ctx = gsap.context(() => { gsap.from(el.children, { opacity: 0, y, duration: 0.5, ease: 'power2.out', stagger, clearProps: 'all' }) }, el)
  const safe = setTimeout(() => ctx.revert(), 1600) // never leave content invisible if rAF is throttled
  return () => { clearTimeout(safe); ctx.revert() }
}

export function staggerIn(nodes, { from = 'start', each = 0.05 } = {}) {
  if (!nodes?.length || reduce()) return
  return gsap.from(nodes, { opacity: 0, y: 10, scale: 0.98, duration: 0.4, ease: 'power2.out', stagger: { each, from }, clearProps: 'all' })
}

/** Scene build-in: strokes draw ([data-draw]), faces fade ([data-fill]), tags/LEDs pop ([data-pop]). */
export function sceneBuild(svg) {
  if (!svg) return () => {}
  const draws = svg.querySelectorAll('[data-draw]'), fills = svg.querySelectorAll('[data-fill]'), pops = svg.querySelectorAll('[data-pop]')
  if (reduce()) return () => {}
  const ctx = gsap.context(() => {
    const tl = gsap.timeline()
    draws.forEach((p, i) => {
      let len = 0; try { len = p.getTotalLength() } catch { len = 0 }
      if (!len) return
      tl.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, Math.min(i * 0.06, 0.6))
    })
    if (fills.length) tl.from(fills, { opacity: 0, duration: 0.45, stagger: 0.03 }, 0.35)
    if (pops.length) tl.from(pops, { scale: 0, transformOrigin: '50% 50%', duration: 0.35, ease: 'back.out(1.6)', stagger: 0.04, clearProps: 'transform' }, 0.7)
  }, svg)
  const safe = setTimeout(() => ctx.revert(), 2400)
  return () => { clearTimeout(safe); ctx.revert() }
}

/** Runs `cb` once when `el` is ≥30% visible; returns cleanup. */
export function whenVisible(el, cb, threshold = 0.3) {
  if (!el) return () => {}
  if (typeof IntersectionObserver === 'undefined') { cb(); return () => {} }
  let done = false, cleanup = null
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting && !done) { done = true; cleanup = cb() || null; io.disconnect() } }) }, { threshold })
  io.observe(el)
  return () => { io.disconnect(); if (typeof cleanup === 'function') cleanup() }
}

/** Pauses a GSAP timeline while `el` is off-screen or the tab is hidden. */
export function pauseOffscreen(el, tl) {
  if (!el || !tl) return () => {}
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? tl.play() : tl.pause()), { threshold: 0.05 })
  io.observe(el)
  const vis = () => document.hidden ? tl.pause() : tl.play()
  document.addEventListener('visibilitychange', vis)
  return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
}

/** Moves `node` (circle/g) along `path`. dir: 1 forward, -1 back. Returns the tween. */
export function packetTravel(node, path, { dur = 1.4, dir = 1, loop = true, delay = 0, onArrive } = {}) {
  if (!node || !path) return
  const L = path.getTotalLength()
  const o = { t: 0 }
  const put = () => { const q = path.getPointAtLength(dir > 0 ? o.t * L : (1 - o.t) * L); node.setAttribute('transform', `translate(${q.x} ${q.y})`) }
  if (reduce()) { o.t = 0.5; put(); return }
  put()
  return gsap.to(o, { t: 1, duration: dur, ease: 'sine.inOut', delay, repeat: loop ? -1 : 0, repeatDelay: 0.35, onUpdate: put, onRepeat: onArrive, onComplete: loop ? undefined : onArrive })
}

export function ledBlink(nodes) {
  if (!nodes?.length || reduce()) return
  return gsap.to(nodes, { opacity: 0.25, duration: 0.18, yoyo: true, repeat: -1, stagger: { each: 0.12, repeat: -1, yoyo: true }, ease: 'steps(1)' })
}

export function halo(node) {
  if (!node || reduce()) return
  return gsap.to(node, { scale: 1.35, opacity: 0, transformOrigin: '50% 50%', duration: 1.8, repeat: -1, ease: 'power1.out' })
}

export function shake(el) {
  if (!el || reduce()) return
  return gsap.fromTo(el, { x: -4 }, { x: 4, duration: 0.06, repeat: 5, yoyo: true, clearProps: 'x' })
}

export function countUp(el, to, { suffix = '', dur = 1.1 } = {}) {
  if (!el) return
  if (reduce()) { el.textContent = to + suffix; return }
  const o = { v: 0 }
  return gsap.to(o, { v: to, duration: dur, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) + suffix } })
}

export function spin(node, { dur = 6 } = {}) {
  if (!node || reduce()) return
  return gsap.to(node, { rotation: 360, transformOrigin: '50% 50%', duration: dur, repeat: -1, ease: 'none' })
}
