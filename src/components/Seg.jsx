import { useLayoutEffect, useRef, useEffect } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'

/**
 * Seg — jelly segmented control (Apple-style).
 * items: [{ id, label, count?, icon? }]  value: active id  onChange(id)
 * One liquid indicator stretches toward the target, then settles with an elastic bounce.
 */
export default function Seg({ value, onChange, items = [], size = 'md', className = '', ariaLabel }) {
  const track = useRef(), ind = useRef(), prev = useRef(null), first = useRef(true)
  const measure = () => {
    const tr = track.current, a = tr?.querySelector('[data-on="1"]'); if (!tr || !a) return null
    // layout offsets, not getBoundingClientRect: a parent that is still dropping in, swinging or scaling
    // (the padlock, jelly menus) would skew a screen-space measure and leave the pill shifted down
    return { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight }
  }
  useLayoutEffect(() => {
    const el = ind.current, m = measure(); if (!el) return
    if (!m) { gsap.set(el, { opacity: 0 }); return }
    const to = { x: m.x, y: m.y, width: m.w, height: m.h, opacity: 1 }
    if (first.current || reduce() || +getComputedStyle(el).opacity === 0) { gsap.set(el, { ...to, scaleX: 1, scaleY: 1 }); first.current = false; prev.current = m; return }
    const from = prev.current || m; prev.current = m
    const dir = m.x >= from.x ? 1 : -1 // leading edge in screen space
    gsap.killTweensOf(el)
    const tl = gsap.timeline()
    // 1) stretch toward the target from the trailing edge, slight squash
    tl.set(el, { transformOrigin: dir > 0 ? '0% 50%' : '100% 50%' })
      .to(el, { scaleX: 1.14, scaleY: 0.92, duration: 0.13, ease: 'power2.in' }, 0)
    // 2) slide + resize while the stretch relaxes with a bounce
      .to(el, { x: m.x, y: m.y, width: m.w, height: m.h, duration: 0.62, ease: 'elastic.out(1, 0.74)' }, 0.06)
      .to(el, { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.6)' }, 0.16)
    // label pop on the new active item, fade on the old
    const tr = track.current, on = tr.querySelector('[data-on="1"] .seg-l'), offs = tr.querySelectorAll('[data-on="0"] .seg-l')
    if (on) gsap.fromTo(on, { scale: 1 }, { keyframes: [{ scale: 1.07, duration: 0.16, ease: 'power2.out' }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.6)' }], transformOrigin: '50% 50%' })
    if (offs.length) gsap.fromTo(offs, { opacity: 0.55 }, { opacity: 1, duration: 0.4, ease: 'power2.out' })
    return () => tl.kill()
  }, [value, items.length])
  useEffect(() => {
    const tr = track.current; if (!tr || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => { const m = measure(), el = ind.current; if (m && el) gsap.set(el, { x: m.x, y: m.y, width: m.w, height: m.h }) })
    ro.observe(tr); return () => ro.disconnect()
  }, [])
  return <div ref={track} className={'seg2 ' + size + (className ? ' ' + className : '')} role="tablist" aria-label={ariaLabel}>
    <i ref={ind} className="seg-ind" aria-hidden />
    {items.map(it => {
      const on = it.id === value
      return <button key={String(it.id)} type="button" role="tab" aria-selected={on} aria-pressed={on} data-on={on ? '1' : '0'} className={'seg-b' + (on ? ' on' : '')} onClick={() => !on && onChange?.(it.id)}>
        <span className="seg-l">{it.icon && <Icon name={it.icon} size={15} />}<span className="seg-t">{it.label}</span>{it.count != null && <span className="seg-n num">{it.count}</span>}</span>
      </button>
    })}
  </div>
}

/* Global press jelly for any chip/toggle button that is not a Seg (multi-select chips, aria-pressed toggles). */
if (typeof document !== 'undefined' && !window.__segPress) {
  window.__segPress = true
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('button.chip, .chips > button, button[aria-pressed]:not(.seg-b):not(.sw)'); if (!b || reduce()) return
    gsap.killTweensOf(b); gsap.fromTo(b, { scale: 0.93 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.55)', transformOrigin: '50% 50%', clearProps: 'transform' })
  }, { passive: true })
}
