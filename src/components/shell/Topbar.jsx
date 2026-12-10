import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { reduce } from '../../lib/motion.js'

const ITEMS = [['home', 'home'], ['path', 'path'], ['courses', 'courses'], ['glossary', 'glossary'], ['report', 'report'], ['settings', 'settings']]

/** Compact floating glass "island" at the top centre: page switcher with a sliding jelly pill. */
export default function Topbar({ route, onMenu, mobile }) {
  const { t } = useT()
  const nav = useRef(), pill = useRef()
  const active = v => route.view === v || (v === 'courses' && ['course', 'lesson', 'quiz', 'task'].includes(route.view))
  const cur = ITEMS.find(([v]) => active(v))?.[0]
  useLayoutEffect(() => {
    const n = nav.current, p = pill.current; if (!n || !p) return
    const a = n.querySelector('a.on'); if (!a) { gsap.set(p, { opacity: 0 }); return }
    const r = a.getBoundingClientRect(), b = n.getBoundingClientRect()
    const to = { x: r.left - b.left, width: r.width, opacity: 1 }
    if (reduce() || +getComputedStyle(p).opacity === 0) gsap.set(p, to)
    else gsap.to(p, { ...to, duration: 0.7, ease: 'elastic.out(1, 0.72)' })
  }, [cur, mobile])
  useEffect(() => {
    const f = () => { const n = nav.current, p = pill.current, a = n?.querySelector('a.on'); if (!a || !p) return; const r = a.getBoundingClientRect(), b = n.getBoundingClientRect(); gsap.set(p, { x: r.left - b.left, width: r.width }) }
    addEventListener('resize', f); return () => removeEventListener('resize', f)
  }, [])
  return <header className="island-wrap">
    <nav ref={nav} className="island" aria-label="primary">
      <i ref={pill} className="island-pill" aria-hidden />
      {mobile && <button type="button" className="island-btn" onClick={onMenu} aria-label="menu"><Icon name="menu" size={18} /></button>}
      {ITEMS.filter(([v]) => !mobile || ['home', 'courses', 'report', 'settings'].includes(v)).map(([v, ic]) => <a key={v} href={'#' + v} className={active(v) ? 'on' : ''} aria-current={active(v) ? 'page' : undefined}><Icon name={ic} size={16} /><span>{t('nav.' + v)}</span></a>)}
    </nav>
  </header>
}
