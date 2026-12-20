import Tour from '../Tour.jsx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Stage from './Stage.jsx'
import Sidebar, { SideContent } from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import Tabbar from './Tabbar.jsx'
import ToolsFab from '../ToolsFab.jsx'
import FloatTerm from '../FloatTerm.jsx'
import { Icon } from '../../icons/index.jsx'
import { useT } from '../../lib/i18n.jsx'
import { overall } from '../../lib/progress.js'
import { reduce } from '../../lib/motion.js'
import { choreograph, enableTilt } from '../../lib/fx.js'
// Terrain3D (three.js lines behind the pages) is switched off: Ahmed found it noisy on every page (16 Dec).
import { morphSidebar, drawerMorph } from './sbMotion.jsx'
import CrystalChrome from '../crystal/Chrome.jsx'
import TowerChrome, { TowerTop } from '../tower/Chrome.jsx'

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
  // Crystal (iOS 27 look): no sidebar column. The same sidebar opens as a floating glass panel from the
  // side-panel button, the search button or the path tab, on every screen size.
  // «المبنى» works the same way: no sidebar column, its own chrome (top row + ornament rail)
  const tower = store.state.design === 'tower'
  const crystal = store.state.design === 'crystal' || tower
  const mode = mobile || crystal ? 'none' : stored || (wide ? 'full' : 'rail')
  const panel = mobile || crystal
  const [drawer, setDrawer] = useState(false)
  const drawerRef = useRef(), drawerFrom = useRef(null), drawerTl = useRef(null), closing = useRef(false)
  // the drawer opens like the reference reel: a rail-wide strip appears at the drawer's centre and widens into
  // the panel (sine in-out, no overshoot) while the content sharpens; closing runs it back (sbMotion.jsx).
  const openDrawer = e => { drawerFrom.current = e?.currentTarget || null; closing.current = false; setDrawer(true) }
  const closeDrawer = () => {
    const el = drawerRef.current, from = drawerFrom.current
    if (!drawer || closing.current) return
    if (!el || reduce()) { setDrawer(false); return }
    closing.current = true
    drawerTl.current?.kill()
    const scrim = el.parentElement?.querySelector('.scrim')
    // the reel's close: content blurs out, the glass narrows to a strip at its centre, then fades
    drawerTl.current = drawerMorph(el, { reverse: true, scrim, onComplete: () => { closing.current = false; setDrawer(false) } })
  }
  useEffect(() => { if (drawer) closeDrawer() }, [route.view, route.course, route.lesson])
  useEffect(() => {
    const k = e => { if (e.target.closest('input,textarea,[contenteditable]')) return; if (e.key === '[' || e.key === ']') toggleSb(); if (e.key === 'Escape') closeDrawer() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [mode, drawer])
  useLayoutEffect(() => {
    const el = drawerRef.current; if (!drawer || !el) return
    document.body.style.overflow = 'hidden'
    const scrim = el.parentElement?.querySelector('.scrim')
    if (reduce()) { gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, clearProps: 'opacity' }); if (scrim) gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.2 }) }
    else { drawerTl.current?.kill(); drawerTl.current = drawerMorph(el, { scrim }) }
    el.querySelector('.sb-scroll a,.sb-scroll button')?.focus({ preventScroll: true })
    return () => { document.body.style.overflow = ''; drawerTl.current?.kill() }
  }, [drawer])
  const shellRef = useRef(), contentRef = useRef()
  const prevMode = useRef(mode), morph = useRef(null)
  // rail ⇄ panel, copied from the reference reel (see sbMotion.jsx): old content blurs out, the glass changes
  // width with a sine ease-in-out (no overshoot), the new content sharpens in, the rim glints as it lands.
  const toggleSb = () => {
    const next = mode === 'rail' ? 'full' : 'rail', el = shellRef.current
    if (!el || mobile || reduce() || morph.current) { if (!morph.current) store.set('sidebar', next); return }
    morph.current = morphSidebar(el, mode, next, () => store.set('sidebar', next))
    morph.current.tl.eventCallback('onComplete', () => { morph.current?.done?.(); window.dispatchEvent(new Event('sb-settle')); morph.current = null })
  }
  useLayoutEffect(() => {
    const el = shellRef.current; if (!el) return
    // the column keeps the panel's width in both modes (the rail sits centred in it, as in the reel)
    const w = mode === 'none' ? 0 : 300
    if (prevMode.current === mode) { if (!morph.current) el.style.setProperty('--sb', w + 'px'); return }
    prevMode.current = mode
    if (morph.current) { morph.current.enter(); return }
    el.style.setProperty('--sb', w + 'px')
  }, [mode, mobile])
  // (13 Dec) the old JS-measured sliding indicator was removed: it was measured mid-animation and stayed stuck
  // behind the wrong row after leaving a course. The active row now carries its own highlight in CSS.
  // page arrival: every piece of the new page assembles itself (src/lib/fx.js). Layout effect = no flash of the
  // finished page first. A lazily loaded page swaps its placeholder later, so the new child is choreographed too.
  useLayoutEffect(() => {
    const host = contentRef.current; if (!host) return
    let stopFx = choreograph(host.firstElementChild)
    const mo = new MutationObserver(() => { stopFx(); stopFx = choreograph(host.firstElementChild) })
    mo.observe(host, { childList: true })
    const t = setTimeout(() => mo.disconnect(), 2500)
    enableTilt()
    return () => { clearTimeout(t); mo.disconnect() }
  }, [route.view, route.course, route.lesson, route.section, route.task])
  // page enter: a short fade of the new view
  useEffect(() => {
    const el = contentRef.current?.firstElementChild; if (!el || reduce()) return
    const tw = gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'power1.out', clearProps: 'opacity' }) // opacity only: a scaled page repainted every glass blur (lag)
    return () => tw.kill()
  }, [route.view, route.course, route.lesson, route.section, route.task])
  const prog = overall(data, store.state)
  const isActive = v => (route.view === v) || (v === 'courses' && ['course', 'lesson', 'quiz'].includes(route.view))
  return <>
    <Stage />
    <div ref={shellRef} className={'shell ' + mode}>
      {!mobile && !crystal && <Sidebar data={data} store={store} route={route} mode={mode} onToggle={toggleSb} />}
      <div className="main-col">
        {tower && <TowerTop data={data} store={store} mobile={mobile} />}
        {!(crystal && route.view === 'home') && <Topbar data={data} store={store} route={route} mobile={mobile} onMenu={openDrawer} bare={crystal} />}
        <main ref={contentRef} className="content" id="main">{children}</main>
        
      </div>
    </div>
    {!mobile && !crystal && <><div className="edge-dock" aria-hidden="true" /><ToolsFab isActive={isActive} /></>}
    {crystal && !tower && <CrystalChrome data={data} store={store} route={route} isActive={isActive} ratio={prog.ratio} onPath={openDrawer} mobile={mobile} />}
    {tower && <TowerChrome data={data} store={store} route={route} isActive={isActive} ratio={prog.ratio} onPath={openDrawer} mobile={mobile} />}
    <FloatTerm data={data} route={route} hidden={mobile && drawer} store={store} />
    <Tour store={store} route={route} data={data} />
    {mobile && !crystal && <Tabbar isActive={isActive} ratio={prog.ratio} onPath={openDrawer} tools={<ToolsFab asTab isActive={isActive} />} />}
    {panel && drawer && <>
      <div className="scrim" onClick={closeDrawer} />
      <aside ref={drawerRef} className="drawer glass-3" role="dialog" aria-modal="true" aria-label={t('nav.path')}>
        <div className="jelly-seed" aria-hidden="true" />
        <button type="button" className="ibtn round drawer-close" onClick={closeDrawer} aria-label="close"><Icon name="close" /></button>
        <SideContent data={data} store={store} route={route} mode="full" onNav={closeDrawer} />
      </aside>
    </>}
  </>
}
