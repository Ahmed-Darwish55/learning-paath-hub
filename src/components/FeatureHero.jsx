import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { ART } from '../illustrations/features.jsx'

/** Light 3D: the element leans towards the pointer (max ~7°) and springs back when it leaves. */
export function useTilt(ref, max = 7) {
  useEffect(() => {
    const el = ref.current; if (!el || reduce() || matchMedia('(pointer: coarse)').matches) return
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' })
    gsap.set(el, { transformPerspective: 900, transformStyle: 'preserve-3d' })
    const move = e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; ry(x * max); rx(-y * max); el.style.setProperty('--mx', (x + 0.5) * 100 + '%'); el.style.setProperty('--my', (y + 0.5) * 100 + '%') }
    const leave = () => { gsap.to(el, { rotationX: 0, rotationY: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' }) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [ref, max])
}

/** Glass hero used by every new feature page: eyebrow, title, lead, actions, and a floating illustration. */
export default function FeatureHero({ art, eyebrow, icon = 'sparkle', title, lead, children, badge }) {
  const card = useRef(), artRef = useRef()
  useTilt(card, 5)
  useEffect(() => {
    const el = artRef.current; if (!el || reduce()) return
    const ctx = gsap.context(() => {
      gsap.from(el.querySelectorAll('svg > g'), { opacity: 0, y: 18, scale: 0.92, transformOrigin: '50% 100%', duration: 0.7, ease: 'back.out(1.6)', stagger: 0.07, clearProps: 'opacity,scale' })
    }, el)
    return () => ctx.revert()
  }, [])
  const Art = ART[art]
  return <section ref={card} className="fx-hero glass">
    <i className="fx-sheen" aria-hidden />
    <div className="fx-txt">
      <span className="eyebrow"><Icon name={icon} size={16} />{eyebrow}{badge && <span className="fx-badge">{badge}</span>}</span>
      <h1 className="h1 display">{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {children && <div className="row fx-actions">{children}</div>}
    </div>
    {Art && <div ref={artRef} className="fx-art-wrap"><Art /></div>}
  </section>
}
