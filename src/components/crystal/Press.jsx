/* Crystal look — interactive glass. Whatever you press reacts like iOS Liquid Glass: it swells a little under the
 * finger with a light glow at the touch point, and on release settles back like gel (a springy squash-and-stretch).
 * Only the individual CSS `scale` property is touched, never `transform`, so GSAP motion on the same element
 * (jelly menus, Seg, LessonCounter, sidebar) composes untouched. Menu triggers that morph into a panel are left
 * alone: they already morph, and a scaled box would skew the rect the morph starts from. */
import { useEffect } from 'react'
import { spring, calm } from './spring.js'

const PRESSABLE = 'button, a[href], [role="tab"], [role="switch"], [role="menuitem"], [role="menuitemcheckbox"], summary, label.lq, .srow, .lrow, .ccard, .cr-press'
const SKIP = '[aria-haspopup], .tf-fab, .pm-chip, .lc-pill, .lq, .lq-puck, .jelly-item, .look-btn, .cr-tabs, input, textarea, select, [contenteditable], .no-jelly'

export default function Press() {
  useEffect(() => {
    let el = null
    const down = e => {
      if (e.button > 0 || calm()) return
      const t = e.target instanceof Element ? e.target.closest(PRESSABLE) : null
      if (!t || t.closest(SKIP) || t.matches(':disabled, [aria-disabled="true"]')) return
      el = t; t._crSp?.stop()
      const r = t.getBoundingClientRect(), a = Math.max(r.width, r.height)
      t.style.setProperty('--cr-px', e.clientX - r.left + 'px'); t.style.setProperty('--cr-py', e.clientY - r.top + 'px')
      t.classList.add('cr-down')
      const to = a < 70 ? 1.12 : a < 200 ? 1.05 : a < 420 ? 1.022 : 1.01
      t._crGive = to - 1
      t._crSp = spring({ from: t._crS || 1, to, k: 520, c: 26, on: x => { t._crS = x; t.style.scale = String(x) } })
    }
    const up = () => {
      const t = el; if (!t) return
      el = null; t._crSp?.stop(); t.classList.remove('cr-down')
      const g = t._crGive || 0.05
      t._crSp = spring({ from: t._crS || 1, to: 1, v: -g * 40, k: 380, c: 11, eps: 0.0004,
        on: x => { t._crS = x; const d = x - 1; t.style.scale = `${1 + d * 1.25} ${1 - d * 0.6}` },
        done: () => { t.style.scale = ''; t._crS = 1 } })
    }
    const move = e => { if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty('--cr-px', e.clientX - r.left + 'px'); el.style.setProperty('--cr-py', e.clientY - r.top + 'px') }
    document.addEventListener('pointerdown', down, { passive: true, capture: true })
    document.addEventListener('pointerup', up, { passive: true, capture: true })
    document.addEventListener('pointercancel', up, { passive: true, capture: true })
    document.addEventListener('pointermove', move, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', down, { capture: true })
      document.removeEventListener('pointerup', up, { capture: true })
      document.removeEventListener('pointercancel', up, { capture: true })
      document.removeEventListener('pointermove', move)
    }
  }, [])
  return null
}
