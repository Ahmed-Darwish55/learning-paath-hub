/* Small glass parts shared by the player screens: an inset sheet that rises from the bottom (floats with a margin,
 * like the new iOS sheets), a press "lens" for every glass control, and a ring. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'

/** Glass controls swell a little under the finger and the light follows the pointer (CSS uses --mx/--my). */
export function useLens() {
  useEffect(() => {
    const move = e => {
      const el = e.target.closest?.('.lg-btn,.lg-cap,.lg-tile'); if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%')
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%')
    }
    const down = e => {
      const el = e.target.closest?.('.lg-btn,.lg-cap'); if (!el || reduce()) return
      gsap.to(el, { scale: 1.07, duration: 0.25, ease: 'power3.out', overwrite: 'auto' })
      const up = () => { gsap.to(el, { scale: 1, duration: 0.55, ease: 'elastic.out(1,0.55)', overwrite: 'auto', clearProps: 'transform' }); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
      addEventListener('pointerup', up); addEventListener('pointercancel', up)
    }
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down, { passive: true })
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', down) }
  }, [])
}

/** Inset sheet. open/close animate as one continuous move (no pause between the backdrop and the panel). */
export function Sheet({ open, onClose, title, children, className = '', wide = false }) {
  const [show, setShow] = useState(open)
  const panel = useRef(), dim = useRef()
  useEffect(() => { if (open) setShow(true) }, [open])
  useLayoutEffect(() => {
    if (!show) return
    const p = panel.current, d = dim.current; if (!p) return
    if (open) {
      document.documentElement.classList.add('pl-locked')
      if (reduce()) { gsap.set([p, d], { opacity: 1 }); return }
      gsap.fromTo(d, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' })
      gsap.fromTo(p, { yPercent: 18, y: 40, opacity: 0, scale: 0.94, filter: 'blur(8px)' }, { yPercent: 0, y: 0, opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.62, ease: 'expo.out', clearProps: 'filter,transform' })
      p.querySelector('button,a,input,textarea')?.focus({ preventScroll: true })
    } else {
      document.documentElement.classList.remove('pl-locked')
      if (reduce()) { setShow(false); return }
      gsap.to(d, { opacity: 0, duration: 0.32, ease: 'power2.in' })
      gsap.to(p, { yPercent: 14, y: 30, opacity: 0, scale: 0.95, duration: 0.34, ease: 'power3.in', onComplete: () => setShow(false) })
    }
  }, [open, show])
  useEffect(() => () => document.documentElement.classList.remove('pl-locked'), [])
  useEffect(() => {
    if (!open) return
    const k = e => { if (e.key === 'Escape') onClose?.() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [open])
  if (!show) return null
  return createPortal(<div className={'pl-sheet-wrap' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
    <div ref={dim} className="pl-sheet-dim" onClick={onClose} />
    <section ref={panel} className={'pl-sheet glx ' + className}>
      <i className="pl-grabber" aria-hidden />
      {(title || onClose) && <header className="pl-sheet-h">
        <h2>{title}</h2>
        <button type="button" className="lg-btn sm" onClick={onClose} aria-label="close"><Icon name="close" size={18} accent="none" /></button>
      </header>}
      <div className="pl-sheet-b">{children}</div>
    </section>
  </div>, document.body)
}

export function Ring({ v = 0, size = 44, stroke = 5, children, className = '' }) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r
  return <span className={'pl-ring ' + className} style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="tr" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="fg" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, v)))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
    {children != null && <b>{children}</b>}
  </span>
}

/** Play ⇄ pause as one morphing glyph (two bars that fold into a triangle). */
export function PlayGlyph({ playing, size = 26 }) {
  return <svg className={'pl-pp' + (playing ? ' on' : '')} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <g className="pa"><rect x="6.2" y="4.5" width="4" height="15" rx="1.4" /><rect x="13.8" y="4.5" width="4" height="15" rx="1.4" /></g>
    <g className="pb"><path d="M8 4.9c0-.9 1-1.5 1.8-1l9.6 6.3c.7.5.7 1.5 0 2l-9.6 6.3c-.8.5-1.8-.1-1.8-1z" /></g>
  </svg>
}
