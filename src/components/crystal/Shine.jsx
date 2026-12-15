/* Crystal look: the light follows the pointer. The glass surface under the pointer gets a soft specular
 * spot and its rim lights up on the near side, like a real crystal pane catching a lamp.
 * Only custom properties (--mx/--my) are written, so no animation or layout of the app is touched.
 * Off on touch screens, under reduced motion, and in the other two looks. */
import { useEffect } from 'react'

const SEL = '.card, .glass, .ccard, .section-block, .sidebar, .lq, .btn, .tabbar, .island-sil, .gl-card'

export default function Shine() {
  useEffect(() => {
    const h = document.documentElement
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let cur = null, raf = 0, ev = null
    const off = el => { el?.style.removeProperty('--mx'); el?.style.removeProperty('--my') }
    const tick = () => {
      raf = 0; const e = ev; if (!e) return
      if (h.dataset.skin !== 'crystal' || h.dataset.motion === 'less') { off(cur); cur = null; return }
      const el = e.target instanceof Element ? e.target.closest(SEL) : null
      if (el !== cur) { off(cur); cur = el }
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px')
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px')
    }
    const move = e => { ev = e; if (!raf) raf = requestAnimationFrame(tick) }
    const leave = () => { off(cur); cur = null }
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); off(cur) }
  }, [])
  return null
}
