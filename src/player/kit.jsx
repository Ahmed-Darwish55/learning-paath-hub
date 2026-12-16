/* Small glass parts shared by the player screens: its menus (PopSheet: the button itself becomes the panel, the
 * Apple jelly morph, landing mid-screen), a press "lens" for every glass control, and a ring. */
import { useEffect } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { JellyPopover, useJelly } from '../components/JellyMenu.jsx'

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

/** The player's menus follow the platform rule: the button itself becomes the panel (the Apple jelly morph of
 *  JellyMenu.jsx) and the panel lands in the middle of the screen, then shrinks back into the same button.
 *  `children(close)` gets a close function for rows that act and then dismiss. */
function PopBody({ title, children }) {
  const { close } = useJelly()
  return <>
    {title && <header className="pl-sheet-h">
      <h2>{title}</h2>
      <button type="button" className="lg-btn sm" onClick={close} aria-label="close"><Icon name="close" size={18} accent="none" /></button>
    </header>}
    <div className="pl-sheet-b">{typeof children === 'function' ? children(close) : children}</div>
  </>
}
export function PopSheet({ trigger, title, children, width = 440, className = '' }) {
  return <JellyPopover width={width} side="center" align="center" label={typeof title === 'string' ? title : undefined} className={'pl-pop ' + className} trigger={trigger}>
    <PopBody title={title}>{children}</PopBody>
  </JellyPopover>
}
