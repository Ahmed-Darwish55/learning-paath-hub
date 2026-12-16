import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { reduce } from '../../lib/motion.js'

const ITEMS = [['home', 'home'], ['courses', 'courses'], ['report', 'report']]
export const TOOL_VIEWS = ['plan', 'notes', 'review', 'rootfs', 'glossary', 'lab', 'fix', 'exam', 'install', 'gis', 'studio', 'skills', 'team', 'cert', 'settings', 'league', 'room', 'badges']
// the tools tab and the path tab never light up together: the path page belongs to the path tab

/** Floating glass tab bar (mobile). The active marker is a lime water drop: on change it lifts off the old tab,
 *  stretches across (goo-connected to the drop it leaves behind) and lands on the new tab with a light bounce. */
export default function Tabbar({ isActive, ratio, onPath, tools }) {
  const { t } = useT()
  const nav = useRef(), dropA = useRef(), dropB = useRef(), last = useRef(null)
  const cur = ITEMS.find(([v]) => isActive(v))?.[0] || (TOOL_VIEWS.some(isActive) ? 'tools' : ['path', 'task'].some(isActive) ? 'path' : null)
  useLayoutEffect(() => {
    const n = nav.current; if (!n) return
    const el = cur && n.querySelector(`[data-tab="${cur}"]`)
    if (!el) { gsap.set([dropA.current, dropB.current], { opacity: 0 }); last.current = null; return }
    const r = el.getBoundingClientRect(), b = n.getBoundingClientRect(), x = r.left + r.width / 2 - b.left
    const A = dropA.current, B = dropB.current, icon = el.querySelector('.tab-ic')
    const prevX = last.current; last.current = x
    gsap.killTweensOf([A, B])
    if (prevX == null || reduce()) { gsap.set(B, { x, y: 0, scale: 1, opacity: 1 }); gsap.set(A, { opacity: 0 }); return }
    const tl = gsap.timeline()
    // the drop left behind: shrinks while the new one pulls away (goo keeps them joined for the first stretch)
    tl.set(A, { x: prevX, y: 0, scale: 1, opacity: 1 }, 0).to(A, { scale: 0, duration: 0.34, ease: 'power2.in' }, 0.04)
    tl.set(B, { x: prevX, y: 0, scale: 0.55, opacity: 1 }, 0)
      .to(B, { y: -16, scaleX: 1.25, scaleY: 0.8, duration: 0.18, ease: 'power2.out' }, 0)
      .to(B, { x, duration: 0.42, ease: 'power3.inOut' }, 0.06)
      .to(B, { y: 0, scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.55)' }, 0.3)
    const icons = [...n.querySelectorAll('.tab-ic')]
    tl.to(icons, { y: 0, scale: 1, duration: 0.3, ease: 'power2.out', clearProps: 'transform' }, 0)
    if (icon) tl.fromTo(icon, { y: 4, scale: 0.9 }, { y: 0, scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' }, 0.34)
  }, [cur])
  return <nav ref={nav} className="tabbar" aria-label="primary">
    <div className="tab-goo" aria-hidden>
      <svg width="0" height="0" style={{ position: 'absolute' }}><defs><filter id="tab-goo-f" x="-20%" y="-60%" width="140%" height="220%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" /><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8" result="g" /><feComposite in="SourceGraphic" in2="g" operator="atop" /></filter></defs></svg>
      <span style={{ position: 'absolute', inset: 0, filter: 'url(#tab-goo-f)' }}><i ref={dropA} className="tab-drop" /><i ref={dropB} className="tab-drop" /></span>
    </div>
    {ITEMS.slice(0, 2).map(([v, ic]) => <Tab key={v} v={v} ic={ic} on={isActive(v)} label={t('nav.' + v)} />)}
    {tools}
    {ITEMS.slice(2).map(([v, ic]) => <Tab key={v} v={v} ic={ic} on={isActive(v)} label={t('nav.' + v)} />)}
    <button type="button" data-tab="path" className={cur === 'path' ? 'on' : ''} onClick={e => onPath(e)} aria-label={t('nav.path')}><span className="tab-ic tab-ring" style={{ '--v': ratio }}><b className="num">{Math.round(ratio * 100)}%</b></span><span className="tab-t">{t('nav.path')}</span></button>
  </nav>
}

function Tab({ v, ic, on, label }) {
  return <a href={'#' + v} data-tab={v} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} aria-label={label}><span className="tab-ic"><Icon name={ic} size={22} /></span><span className="tab-t">{label}</span></a>
}
