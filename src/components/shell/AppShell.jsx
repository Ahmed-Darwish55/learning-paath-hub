import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Stage from './Stage.jsx'
import Sidebar, { SideContent } from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import { Icon } from '../../icons/index.jsx'
import { useT } from '../../lib/i18n.jsx'
import { overall } from '../../lib/progress.js'
import { reduce } from '../../lib/motion.js'

function useMedia(q) {
  const [m, setM] = useState(() => matchMedia(q).matches)
  useEffect(() => { const mq = matchMedia(q), f = e => setM(e.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, [q])
  return m
}

export default function AppShell({ data, store, route, children }) {
  const { t } = useT()
  const mobile = !useMedia('(min-width: 900px)')
  const wide = useMedia('(min-width: 1240px)')
  const stored = store.state.sidebar
  const mode = mobile ? 'none' : stored || (wide ? 'full' : 'rail')
  const [drawer, setDrawer] = useState(false)
  const drawerRef = useRef()
  useEffect(() => { setDrawer(false) }, [route.view, route.course, route.lesson])
  useEffect(() => {
    const k = e => { if (e.target.closest('input,textarea,[contenteditable]')) return; if (e.key === '[' || e.key === ']') store.set('sidebar', mode === 'rail' ? 'full' : 'rail'); if (e.key === 'Escape') setDrawer(false) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [mode])
  useEffect(() => {
    if (!drawer || !drawerRef.current) return
    document.body.style.overflow = 'hidden'
    if (!reduce()) gsap.fromTo(drawerRef.current, { xPercent: document.dir === 'rtl' ? 100 : -100 }, { xPercent: 0, duration: 0.32, ease: 'power3.out' })
    drawerRef.current.querySelector('a,button')?.focus()
    return () => { document.body.style.overflow = '' }
  }, [drawer])
  const shellRef = useRef(), contentRef = useRef()
  const prevMode = useRef(mode)
  // jelly open/close: tween the grid column + a squash/stretch of the panel itself
  useEffect(() => {
    const el = shellRef.current; if (!el) return
    const w = mode === 'full' ? 300 : mode === 'rail' ? 72 : 0
    const from = prevMode.current === 'full' ? 300 : prevMode.current === 'rail' ? 72 : 0
    prevMode.current = mode
    if (reduce() || from === w || mobile) { el.style.setProperty('--sb', w + 'px'); return }
    const sb = el.querySelector('.sidebar')
    gsap.killTweensOf(el); gsap.fromTo(el, { '--sb': from + 'px' }, { '--sb': w + 'px', duration: 0.9, ease: 'elastic.out(1, 0.68)' })
    if (sb) gsap.fromTo(sb, { scaleY: 0.94, scaleX: from > w ? 1.06 : 0.9 }, { scaleY: 1, scaleX: 1, duration: 0.9, ease: 'elastic.out(1, 0.6)', clearProps: 'transform' })
  }, [mode, mobile])
  // sliding gold indicator behind the active sidebar row (jelly move between items)
  useEffect(() => {
    const sb = shellRef.current?.querySelector('.sidebar'); if (!sb || mobile) return
    let ind = sb.querySelector('.sb-ind'); if (!ind) { ind = document.createElement('i'); ind.className = 'sb-ind'; sb.appendChild(ind) }
    const rows = [...sb.querySelectorAll('.srow.on')]; const row = rows[rows.length - 1]
    if (!row) { gsap.to(ind, { opacity: 0, duration: 0.2 }); return }
    const r = row.getBoundingClientRect(), b = sb.getBoundingClientRect()
    const top = r.top - b.top + sb.scrollTop, h = r.height
    const vis = +getComputedStyle(ind).opacity > 0
    if (reduce() || !vis) gsap.set(ind, { top, height: h, opacity: 1 })
    else gsap.to(ind, { top, height: h, opacity: 1, duration: 0.7, ease: 'elastic.out(1, 0.7)' })
  })
  // page enter: jelly pop of the new view
  useEffect(() => {
    const el = contentRef.current?.firstElementChild; if (!el || reduce()) return
    const tw = gsap.fromTo(el, { opacity: 0, scale: 0.97, y: 16, transformOrigin: '50% 0%' }, { opacity: 1, scale: 1, y: 0, duration: 0.75, ease: 'elastic.out(1, 0.8)', clearProps: 'transform,opacity' })
    return () => tw.kill()
  }, [route.view, route.course, route.lesson, route.section, route.task])
  const prog = overall(data, store.state)
  const isActive = v => (route.view === v) || (v === 'courses' && ['course', 'lesson', 'quiz'].includes(route.view))
  return <>
    <Stage />
    <div ref={shellRef} className={'shell ' + mode}>
      {!mobile && <Sidebar data={data} store={store} route={route} mode={mode} onToggle={() => store.set('sidebar', mode === 'rail' ? 'full' : 'rail')} />}
      <div className="main-col">
        <Topbar data={data} store={store} route={route} mobile={mobile} onMenu={() => setDrawer(true)} />
        <main ref={contentRef} className="content" id="main">{children}</main>
        <footer className="foot muted">{t('dataNote')}</footer>
      </div>
    </div>
    {mobile && <nav className="tabbar glass-2" aria-label="primary">
      {[['home', 'home'], ['courses', 'courses'], ['glossary', 'glossary'], ['report', 'report']].map(([v, ic]) => <a key={v} href={'#' + v} className={isActive(v) ? 'on' : ''} aria-current={isActive(v) ? 'page' : undefined}><Icon name={ic} /><span>{t('nav.' + v)}</span></a>)}
      <button type="button" onClick={() => setDrawer(true)} aria-label={t('nav.path')}><span className="tab-ring" style={{ '--v': prog.ratio }}><b className="num">{Math.round(prog.ratio * 100)}</b></span><span>{t('nav.path')}</span></button>
    </nav>}
    {mobile && drawer && <>
      <div className="scrim" onClick={() => setDrawer(false)} />
      <aside ref={drawerRef} className="drawer glass-3" role="dialog" aria-modal="true" aria-label={t('nav.path')}>
        <button type="button" className="ibtn drawer-close" onClick={() => setDrawer(false)} aria-label="close"><Icon name="close" /></button>
        <SideContent data={data} store={store} route={route} mode="full" onNav={() => setDrawer(false)} />
      </aside>
    </>}
  </>
}
