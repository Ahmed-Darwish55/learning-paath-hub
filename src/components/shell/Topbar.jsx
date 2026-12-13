import { useRef } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { reduce } from '../../lib/motion.js'
import { Icon } from '../../icons/index.jsx'
import { Ring, Bar } from '../ui.jsx'
import { lessonsOf } from '../../lib/data.js'
import { isDone, doneKey, courseStats } from '../../lib/progress.js'
import ProfileMenu from './ProfileMenu.jsx'
import { useTrail, goBack, routeInfo } from '../../lib/trail.js'
import { stepOf } from '../lesson/Wayfinding.jsx'

/** Compact floating glass "island" at the top centre: breadcrumb + a context slot (progress / best score). */
export default function Topbar({ data, store, route, onMenu, mobile }) {
  const { t, p, lang } = useT()
  const c = route.course && data.courses[route.course]
  const crumbs = [{ label: t('nav.home'), href: '#home', icon: 'home', title: t('nav.home') }]
  let slot = null
  if (route.view === 'courses') crumbs.push({ label: route.tab === 'mine' ? t('sb.mine') : route.week ? p({ ar: `الأسبوع ${route.week}`, en: `Week ${route.week}` }) : t('nav.courses') })
  if (c) {
    // one breadcrumb for every level (the path step keeps the course tied to the journey): Home › Step › Course › Section › Lesson
    const step = stepOf(data, c.id)
    crumbs.push(step ? { label: p({ ar: `الأسبوع ${step.n}`, en: `Week ${step.n}` }), href: '#week-' + step.n, icon: 'path', title: p(step.title) } : { label: c.generated ? t('sb.mine') : t('nav.courses'), href: c.generated ? '#courses-mine' : '#courses' })
    crumbs.push({ label: p(c.title), href: '#course-' + c.id, icon: 'courses', grow: true })
    const cs = courseStats(c, store.state)
    if (route.view === 'course') slot = <><span className="chip num">{cs.done}/{cs.total}</span><Ring value={cs.ratio} size={28} stroke={4} label="" /></>
    if (route.view === 'lesson') {
      const all = lessonsOf(c), i = all.findIndex(l => l.id === route.lesson), l = all[i]
      if (l) {
        crumbs.push({ label: p({ ar: `القسم ${l.si + 1}`, en: `Section ${l.si + 1}` }), href: `#course-${c.id}~${l.section.id}`, icon: 'folder', title: p(l.section.title) }, { label: p({ ar: `درس ${l.si + 1}.${l.li + 1}`, en: `Lesson ${l.si + 1}.${l.li + 1}` }), icon: 'lesson', title: p({ ar: l.ar, en: l.title }) })
        const done = isDone(store.state, c.id, l.id)
        slot = <>
          <button type="button" className={'island-act' + (done ? ' ok' : '')} onClick={() => store.toggleDone(doneKey(c.id, l.id))} title={done ? t('done') : t('markDone')}><Icon name={done ? 'check-circle' : 'check'} size={16} /><span>{done ? t('done') : t('markDone')}</span></button>
        </>
      }
    }
    if (route.view === 'quiz') { const si = c.sections.findIndex(s => s.id === route.section), sec = c.sections[si]; if (sec) crumbs.push({ label: p({ ar: `القسم ${si + 1}`, en: `Section ${si + 1}` }), href: `#course-${c.id}~${sec.id}`, icon: 'folder', title: p(sec.title) }, { label: t('quiz'), icon: 'quiz' }); const q = store.state.quiz[c.id + '-' + route.section]; if (q) slot = <span className="chip gold num">{t('best')} {q.best}/{q.total}</span> }
  }
  if (['path', 'glossary', 'report', 'settings', 'task', 'notes', 'plan'].includes(route.view)) crumbs.push({ label: t('nav.' + route.view) })
  if (route.view === 'home') { const n = Object.keys(store.state.done || {}).length; slot = <span className="chip num">{n} {t('lessonsDone')}</span> }
  // "you came from": a round back button at the start of the bar, named by the page it returns to
  const prev = useTrail()
  const back = prev && prev !== location.hash ? routeInfo(prev, data, lang) : null
  const dock = useRef(), bump = useRef(), tip = useRef(), hot = useRef(null)
  const ITEM = '.crumb a, .crumb .cur, .island-act, .island-btn, .tb-slot > *'
  const over = e => {
    const it = e.target.closest(ITEM); if (!it || it === hot.current || !dock.current) return
    leave(); hot.current = it
    const d = dock.current.getBoundingClientRect(), r = it.getBoundingClientRect(), cx = r.left + r.width / 2 - d.left
    const label = it.getAttribute('title') || it.querySelector('.ct')?.textContent || it.textContent || ''
    if (tip.current) tip.current.textContent = label.trim()
    if (reduce()) { gsap.set(bump.current, { x: cx, y: 12, opacity: 1 }); gsap.set(tip.current, { x: cx, opacity: 1 }); return }
    gsap.killTweensOf([bump.current, tip.current, it])
    gsap.fromTo(bump.current, { x: cx, y: 0, scale: 0.6, opacity: 0 }, { x: cx, y: 13, scale: 1, opacity: 1, duration: 0.55, ease: 'elastic.out(1, 0.62)' })
    gsap.to(it, { y: 4, scale: 1.08, duration: 0.55, ease: 'elastic.out(1, 0.62)' })
    gsap.fromTo(tip.current, { x: cx, y: -6, opacity: 0, scale: 0.9 }, { x: cx, y: 0, opacity: 1, scale: 1, duration: 0.42, ease: 'back.out(1.8)', delay: 0.08 })
  }
  const leave = () => {
    const it = hot.current; hot.current = null
    if (!bump.current) return
    gsap.killTweensOf([bump.current, tip.current])
    gsap.to(bump.current, { y: 0, scale: 0.6, opacity: 0, duration: 0.28, ease: 'power2.in' })
    gsap.to(tip.current, { opacity: 0, y: -4, duration: 0.16, ease: 'power2.in' })
    if (it) gsap.to(it, { y: 0, scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.55)', clearProps: 'transform' })
  }
  return <header className="island-wrap">
    <div ref={dock} className="island-dock" onPointerOver={over} onPointerLeave={leave}>
    <div className="island-goo" aria-hidden><svg width="0" height="0" style={{ position: 'absolute' }}><defs><filter id="island-goo-f" x="-10%" y="-60%" width="120%" height="220%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" /><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g" /><feComposite in="SourceGraphic" in2="g" operator="atop" /></filter></defs></svg>
      <span style={{ position: 'absolute', inset: 0, filter: 'url(#island-goo-f)' }}><i className="island-sil" /><i ref={bump} className="island-bump" /></span>
    </div>
    <div className="island" role="navigation" aria-label="breadcrumb">
      {mobile && <button type="button" className="island-btn" onClick={onMenu} aria-label="menu"><Icon name="menu" size={18} /></button>}
      {back && <button type="button" className="island-btn island-back" onClick={goBack} title={p({ ar: 'عُد إلى: ', en: 'Back to: ' }) + back.label} aria-label={p({ ar: 'عُد إلى: ', en: 'Back to: ' }) + back.label}><Icon name="chevron" size={16} className="ic-back" /></button>}
      <nav className="crumbs">{crumbs.map((x, i) => {
        const last = i === crumbs.length - 1
        const inner = <>{x.icon && <Icon name={x.icon} size={15} />}<span className="ct">{x.label}</span></>
        return <span key={i} className={'crumb' + (last ? ' last' : '') + (x.grow ? ' grow' : '')}>{i > 0 && <Icon name="chevron" size={12} className="sep" />}{x.href && !last ? <a href={x.href} title={x.title}>{inner}</a> : <span className="cur" title={x.title} aria-current="page">{inner}</span>}</span>
      })}</nav>
      {slot && <><i className="island-div" aria-hidden /><div className="tb-slot">{slot}</div></>}
    </div>
    <span ref={tip} className="island-tip" aria-hidden />
    </div>
    <ProfileMenu data={data} store={store} />
  </header>
}
