/* Crystal look: everything you press is jelly.
 * Press  = the control squashes under the finger (wider + flatter), springy.
 * Release = it wobbles back like gel (overshoot, counter-squash, settle) and 2–3 tiny glass bubbles pop off
 *           the press point and float away, like the reel's droplets.
 * Only the individual CSS `scale` property is animated (Web Animations), never `transform`, so GSAP-driven
 * motion on the same element (jelly menus, Seg, LessonCounter, sidebar) composes with it untouched.
 * Triggers that morph into a menu are left alone: they are already jelly, and a scaled box would skew
 * the rect the morph starts from. Off in the other looks and under reduced motion. */
import { useEffect } from 'react'

const PRESSABLE = 'button, a[href], [role="tab"], [role="switch"], [role="menuitem"], [role="menuitemcheckbox"], summary, label.lq, .srow, .lrow, .ccard'
const SKIP = '[aria-haspopup], .tf-fab, .pm-chip, .lc-pill, .lq, .lq-puck, .jelly-item, .look-btn, input, textarea, select, [contenteditable], .no-jelly'

const off = () => {
  const h = document.documentElement
  return h.dataset.skin !== 'crystal' || h.dataset.motion === 'less' || matchMedia('(prefers-reduced-motion: reduce)').matches
}
// how far a control gives: small pills a lot, big cards a little
const give = r => { const a = Math.max(r.width, r.height); return a < 60 ? 0.8 : a < 160 ? 0.87 : a < 360 ? 0.93 : 0.975 }

let layer = null
function bubbles(x, y) {
  if (!layer) { layer = document.createElement('div'); layer.className = 'cr-bubbles'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer) }
  const n = 2 + Math.round(Math.random())
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i'), s = 5 + Math.random() * 7
    b.className = 'cr-bub'; b.style.width = b.style.height = s + 'px'
    layer.appendChild(b)
    const dx = (Math.random() * 2 - 1) * 26 + 10, dy = -(26 + Math.random() * 34)
    b.animate([
      { transform: `translate(${x - s / 2}px, ${y - s / 2}px) scale(.2)`, opacity: 0 },
      { transform: `translate(${x - s / 2 + dx * .45}px, ${y - s / 2 + dy * .45}px) scale(1.1)`, opacity: 1, offset: .35 },
      { transform: `translate(${x - s / 2 + dx}px, ${y - s / 2 + dy}px) scale(.9)`, opacity: 0 },
    ], { duration: 700 + Math.random() * 300, delay: i * 50, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => b.remove()
  }
}

export default function Jelly() {
  useEffect(() => {
    let el = null, anim = null, p = 1
    const down = e => {
      if (e.button > 0 || off()) return
      const t = e.target instanceof Element ? e.target.closest(PRESSABLE) : null
      if (!t || t.closest(SKIP) || t.matches(':disabled, [aria-disabled="true"]')) return
      el = t; p = give(t.getBoundingClientRect())
      anim?.cancel()
      // squash: flatter and a touch wider, like pressing a gel pad
      anim = t.animate([{ scale: '1 1' }, { scale: `${1 - (1 - p) * 0.55} ${p}` }], { duration: 140, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' })
    }
    const up = e => {
      const t = el; if (!t) return
      el = null
      const q = 1 - p // wobble back with the same energy it was pressed with
      anim?.cancel()
      anim = t.animate([
        { scale: `${1 - q * 0.55} ${p}` },
        { scale: `${1 + q * 0.5} ${1 - q * 0.45}`, offset: .28 },
        { scale: `${1 - q * 0.28} ${1 + q * 0.3}`, offset: .52 },
        { scale: `${1 + q * 0.1} ${1 - q * 0.1}`, offset: .76 },
        { scale: '1 1' },
      ], { duration: 560, easing: 'ease-out' })
      anim.onfinish = () => { anim = null }
      if (e.type === 'pointerup') bubbles(e.clientX, e.clientY)
    }
    document.addEventListener('pointerdown', down, { passive: true, capture: true })
    document.addEventListener('pointerup', up, { passive: true, capture: true })
    document.addEventListener('pointercancel', up, { passive: true, capture: true })
    return () => {
      document.removeEventListener('pointerdown', down, { capture: true })
      document.removeEventListener('pointerup', up, { capture: true })
      document.removeEventListener('pointercancel', up, { capture: true })
      anim?.cancel(); layer?.remove(); layer = null
    }
  }, [])
  return null
}
