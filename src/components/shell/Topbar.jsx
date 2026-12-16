import { isContour } from '../contour/Topo.jsx'
import { useRef, useLayoutEffect } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { reduce } from '../../lib/motion.js'
import { Icon } from '../../icons/index.jsx'
import { Ring, Bar } from '../ui.jsx'
import { lessonsOf } from '../../lib/data.js'
import { courseStats } from '../../lib/progress.js'
import ProfileMenu from './ProfileMenu.jsx'
import LookSwitch from './LookSwitch.jsx'
import { useTrail, goBack, routeInfo } from '../../lib/trail.js'
import { stepOf } from '../lesson/Wayfinding.jsx'

/** Phones have room for ~16 letters per crumb: keep the product name ("Ubuntu Linux Server") or cut on a word
 *  boundary, never in the middle of a word. */
const shortName = t => {
  const s = String(t || '').replace(/[\u2066-\u2069]/g, '')
  if (s.length <= 18) return t
  const latin = s.match(/[A-Za-z][A-Za-z0-9.+#-]*(?: [A-Za-z0-9.+#-]+)*/)
  if (latin && latin[0].length >= 4) { // keep the last words of the product name that fit: "Ubuntu Linux Server" → "Linux Server"
    const w = latin[0].split(' '); while (w.length > 1 && w.join(' ').length > 13) w.shift()
    if (w.join(' ').length <= 14) return w.join(' ')
  }
  let out = ''
  for (const w of s.split(' ')) { if ((out + ' ' + w).trim().length > 16) break; out = (out + ' ' + w).trim() }
  return (out || s.slice(0, 16)) + '…'
}

/** Compact floating glass "island" at the top centre: breadcrumb + a context slot (progress / best score). */
export default function Topbar({ data, store, route, onMenu, mobile, bare }) {
  const { t, p, lang } = useT()
  const c = route.course && data.courses[route.course]
  const crumbs = [{ label: t('nav.home'), href: '#home', icon: 'home', title: t('nav.home') }]
  let slot = null
  if (route.view === 'courses') crumbs.push({ label: route.tab === 'mine' ? t('sb.mine') : route.week ? p({ ar: `الأسبوع ${route.week}`, en: `Week ${route.week}` }) : t('nav.courses') })
  if (c) {
    // one breadcrumb for every level (the path step keeps the course tied to the journey): Home › Step › Course › Section › Lesson
    const step = stepOf(data, c.id)
    crumbs.push(step ? { label: p({ ar: `الأسبوع ${step.n}`, en: `Week ${step.n}` }), href: '#week-' + step.n, icon: 'path', title: p(step.title) } : { label: c.generated ? t('sb.mine') : t('nav.courses'), href: c.generated ? '#courses-mine' : '#courses' })
    crumbs.push({ label: mobile ? shortName(p(c.title)) : p(c.title), href: '#course-' + c.id, icon: 'courses', grow: true, title: p(c.title) })
    const cs = courseStats(c, store.state)
    if (route.view === 'course') slot = <><span className="chip num">{cs.done}/{cs.total}</span><Ring value={cs.ratio} size={28} stroke={4} label="" /></>
    if (route.view === 'lesson') {
      const all = lessonsOf(c), i = all.findIndex(l => l.id === route.lesson), l = all[i]
      if (l) {
        // the lesson itself is named by the counter right under the bar (prev / N of M / next) and finished from its own
        // header, so the bar stops at the section: no second lesson chip and no second "finish" button.
        crumbs.push({ label: p({ ar: `القسم ${l.si + 1}`, en: `Section ${l.si + 1}` }), href: `#course-${c.id}~${l.section.id}`, icon: 'folder', title: p(l.section.title), linkLast: true })
      }
    }
    if (route.view === 'quiz') { const si = c.sections.findIndex(s => s.id === route.section), sec = c.sections[si]; if (sec) crumbs.push({ label: p({ ar: `القسم ${si + 1}`, en: `Section ${si + 1}` }), href: `#course-${c.id}~${sec.id}`, icon: 'folder', title: p(sec.title) }, { label: t('quiz'), icon: 'quiz' }); const q = store.state.quiz[c.id + '-' + route.section]; if (q) slot = <span className="chip gold num">{t('best')} {q.best}/{q.total}</span> }
  }
  if (['path', 'glossary', 'report', 'settings', 'task', 'notes', 'plan'].includes(route.view)) crumbs.push({ label: t('nav.' + route.view) })
  // tool pages are named in the bar too, like every other page
  const TOOL_NAMES = { fix: { ar: 'أصلح الخادم', en: 'Fix the server' }, exam: { ar: 'الاختبار النهائي', en: 'Final exam' }, lab: 'Linux Lab', gis: 'GIS Lab', install: { ar: 'محاكي التثبيت', en: 'Install simulator' }, rootfs: { ar: 'مجلدات Linux', en: 'Linux folders' }, review: { ar: 'مراجعة 5 دقائق', en: '5-min review' }, skills: { ar: 'خريطة المهارات', en: 'Skills map' }, team: { ar: 'الفريق', en: 'Team' }, studio: { ar: 'مولّد الكورسات', en: 'Course Studio' }, cert: { ar: 'الشهادة', en: 'Certificate' }, account: { ar: 'الحساب', en: 'Account' } }
  if (TOOL_NAMES[route.view]) crumbs.push({ label: typeof TOOL_NAMES[route.view] === 'string' ? TOOL_NAMES[route.view] : p(TOOL_NAMES[route.view]) })
  if (route.view === 'home') { const n = Object.keys(store.state.done || {}).length; slot = <span className="chip num">{n} {t('lessonsDone')}</span> }
  // "you came from": a round back button at the start of the bar, named by the page it returns to
  const prev = useTrail()
  const back = prev && prev !== location.hash ? routeInfo(prev, data, lang) : null
  const dock = useRef(), bump = useRef(), tip = useRef(), hot = useRef(null), navRef = useRef()
  /* No crumb may slide under the look button or the back button (Ahmed: nothing rides on anything).
     When the trail does not fit, the earlier crumbs step aside (home stays one tap away in the tab bar
     and the back button), so the current page keeps its whole name. */
  const crumbKey = crumbs.map(x => x.label).join('|')
  useLayoutEffect(() => {
    const n = navRef.current; if (!n) return
    const over = () => n.scrollWidth > n.clientWidth + 1 || [...n.querySelectorAll('.ct')].some(c => c.offsetWidth && c.scrollWidth > c.clientWidth + 1)
    const fit = () => { n.classList.remove('tight'); if (over()) n.classList.add('tight') }
    fit(); const ro = new ResizeObserver(fit); ro.observe(n); return () => ro.disconnect()
  }, [crumbKey])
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
  const openSearch = () => {
    const go = () => document.querySelector('.sb-search input')?.focus()
    if (document.querySelector('.sb-search input')) return go()
    document.querySelector('.sb-collapse')?.click(); setTimeout(go, 450)
  }
  return <header className="island-wrap">
    <div ref={dock} className="island-dock" onPointerOver={over} onPointerLeave={leave}>
    <div className="island-goo" aria-hidden><svg width="0" height="0" style={{ position: 'absolute' }}><defs><filter id="island-goo-f" x="-10%" y="-60%" width="120%" height="220%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" /><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g" /><feComposite in="SourceGraphic" in2="g" operator="atop" /></filter></defs></svg>
      <span style={{ position: 'absolute', inset: 0, filter: 'url(#island-goo-f)' }}><i className="island-sil" /><i ref={bump} className="island-bump" /></span>
    </div>
    <div className="island" role="navigation" aria-label="breadcrumb">
      {mobile && !bare && <button type="button" className="island-btn" onClick={onMenu} aria-label="menu"><Icon name="menu" size={18} /></button>}
      {back && <button type="button" className="island-btn island-back" onClick={goBack} title={p({ ar: 'عُد إلى: ', en: 'Back to: ' }) + back.label} aria-label={p({ ar: 'عُد إلى: ', en: 'Back to: ' }) + back.label}><Icon name="chevron" size={16} className="ic-back" /></button>}
      <nav ref={navRef} className="crumbs">{crumbs.map((x, i) => {
        const last = i === crumbs.length - 1
        const inner = <>{x.icon && <Icon name={x.icon} size={15} />}<span className="ct">{x.label}</span></>
        return <span key={i} className={'crumb' + (last ? ' last' : '') + (x.grow ? ' grow' : '')}>{i > 0 && <Icon name="chevron" size={12} className="sep" />}{x.href && (!last || x.linkLast) ? <a href={x.href} title={x.title}>{inner}</a> : <span className="cur" title={x.title} aria-current="page">{inner}</span>}</span>
      })}</nav>
      {slot && <><i className="island-div" aria-hidden /><div className="tb-slot">{slot}</div></>}
      {!mobile && !bare && isContour() && <button type="button" className="island-act ct-tb-search" onClick={openSearch} aria-label={p({ ar: 'ابحث في الدروس', en: 'Search lessons' })}><Icon name="search" size={15} /><span>{p({ ar: 'بحث', en: 'Search' })}</span></button>}
      {!bare && <LookSwitch store={store} mobile={mobile} />}
    </div>
    <span ref={tip} className="island-tip" aria-hidden />
    </div>
    {!bare && <ProfileMenu data={data} store={store} />}
  </header>
}
