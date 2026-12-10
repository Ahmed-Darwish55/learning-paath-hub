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
  const prog = overall(data, store.state)
  const isActive = v => (route.view === v) || (v === 'courses' && ['course', 'lesson', 'quiz'].includes(route.view))
  return <>
    <Stage />
    <div className={'shell ' + mode}>
      {!mobile && <Sidebar data={data} store={store} route={route} mode={mode} onToggle={() => store.set('sidebar', mode === 'rail' ? 'full' : 'rail')} />}
      <div className="main-col">
        <Topbar data={data} store={store} route={route} mobile={mobile} onMenu={() => setDrawer(true)} />
        <main className="content" id="main">{children}</main>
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
