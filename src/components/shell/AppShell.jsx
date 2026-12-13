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
import { jellyMorph } from '../JellyMenu.jsx'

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
  const drawerRef = useRef(), drawerFrom = useRef(null), drawerTl = useRef(null), closing = useRef(false)
  // the drawer opens exactly like the Apple menu: the pressed button travels as a drop to the drawer's centre,
  // lands as a blob and relaxes into the panel; closing runs it back into the button.
  const openDrawer = e => { drawerFrom.current = e?.currentTarget || null; closing.current = false; setDrawer(true) }
  const closeDrawer = () => {
    const el = drawerRef.current, from = drawerFrom.current
    if (!drawer || closing.current) return
    if (!el || !from || !document.contains(from) || reduce()) { setDrawer(false); return }
    closing.current = true
    drawerTl.current?.kill()
    el.style.overflow = 'hidden'
    const scrim = el.parentElement?.querySelector('.scrim'); if (scrim) gsap.to(scrim, { opacity: 0, duration: 0.3 })
    drawerTl.current = jellyMorph(from, el, { reverse: true, items: el.querySelectorAll('.sb-scroll > *'), onComplete: () => { closing.current = false; setDrawer(false) } })
  }
  useEffect(() => { if (drawer) closeDrawer() }, [route.view, route.course, route.lesson])
  useEffect(() => {
    const k = e => { if (e.target.closest('input,textarea,[contenteditable]')) return; if (e.key === '[' || e.key === ']') store.set('sidebar', mode === 'rail' ? 'full' : 'rail'); if (e.key === 'Escape') closeDrawer() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [mode, drawer])
  useLayoutEffect(() => {
    const el = drawerRef.current; if (!drawer || !el) return
    document.body.style.overflow = 'hidden'
    const from = drawerFrom.current
    const scrim = el.parentElement?.querySelector('.scrim'); if (scrim) gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.35 })
    if (reduce() || !from) { gsap.fromTo(el, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.25, clearProps: 'all' }) }
    else {
      const seed = el.querySelector('.jelly-seed'), tr = from.getBoundingClientRect()
      if (seed) { seed.innerHTML = from.innerHTML; Object.assign(seed.style, { width: tr.width + 'px', height: tr.height + 'px', top: '0px', left: '0px' }) }
      el.style.overflow = 'hidden'
      const r = el.getBoundingClientRect()
      drawerTl.current?.kill()
      drawerTl.current = jellyMorph(from, el, { items: el.querySelectorAll('.sb-scroll > *'), toRect: r, clearProps: 'height,width,top,left', onComplete: () => { el.style.overflow = '' } })
    }
    el.querySelector('.sb-scroll a,.sb-scroll button')?.focus({ preventScroll: true })
    return () => { document.body.style.overflow = ''; drawerTl.current?.kill(); if (from) gsap.set(from, { clearProps: 'visibility,transform' }) }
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
    const sb = el.querySelector('.sidebar'), body = sb?.querySelector('.sb-scroll')
    // reference reel: content blurs out, the panel resizes fast with a light overshoot, new content sharpens in
    gsap.killTweensOf(el)
    const tl = gsap.timeline({ onComplete: () => window.dispatchEvent(new Event('sb-settle')) })
    if (body) tl.fromTo(body, { filter: 'blur(0px)', opacity: 1 }, { filter: 'blur(10px)', opacity: 0.35, duration: 0.14, ease: 'power2.in' }, 0)
    tl.fromTo(el, { '--sb': from + 'px' }, { '--sb': w + 'px', duration: 0.46, ease: 'back.out(1.35)' }, 0.1)
    if (body) {
      tl.to(body, { filter: 'blur(0px)', opacity: 1, duration: 0.36, ease: 'power2.out', clearProps: 'filter,opacity' }, 0.3)
      tl.fromTo([...body.children].slice(0, 16), { opacity: 0, y: 6, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.34, stagger: 0.022, ease: 'power3.out', clearProps: 'filter,transform,opacity' }, 0.26)
    }
  }, [mode, mobile])
  // sliding indicator behind the active sidebar row (jelly move between items); re-measured when the panel settles/resizes
  useEffect(() => {
    const sb = shellRef.current?.querySelector('.sidebar .sb-scroll'); if (!sb || mobile) return
    let ind = sb.querySelector('.sb-ind'); if (!ind) { ind = document.createElement('i'); ind.className = 'sb-ind'; sb.appendChild(ind) }
    let first = true
    const placeInd = () => {
      const rows = [...sb.querySelectorAll('.srow.on')]; const row = rows[rows.length - 1]
      if (!row) { gsap.to(ind, { opacity: 0, duration: 0.2 }); return }
      const r = row.getBoundingClientRect(), b = sb.getBoundingClientRect()
      const top = r.top - b.top + sb.scrollTop, h = r.height, w = r.width, left = r.left - b.left
      const vis = +getComputedStyle(ind).opacity > 0
      const to = { top, height: h, width: w, left, opacity: 1 }
      if (reduce() || !vis || !first) gsap.to(ind, { ...to, duration: first ? 0 : 0.25, ease: 'power2.out', overwrite: true })
      else gsap.to(ind, { ...to, duration: 0.7, ease: 'elastic.out(1, 0.7)', overwrite: true })
      first = false
    }
    placeInd()
    const ro = new ResizeObserver(() => placeInd()); ro.observe(sb)
    window.addEventListener('sb-settle', placeInd)
    return () => { ro.disconnect(); window.removeEventListener('sb-settle', placeInd) }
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
        <Topbar data={data} store={store} route={route} mobile={mobile} onMenu={openDrawer} />
        <main ref={contentRef} className="content" id="main">{children}</main>
        
      </div>
    </div>
    {!mobile && <><div className="edge-dock" aria-hidden="true" /><ToolsFab isActive={isActive} /></>}
    <FloatTerm data={data} route={route} hidden={mobile && drawer} />
    {mobile && <Tabbar isActive={isActive} ratio={prog.ratio} onPath={openDrawer} tools={<ToolsFab asTab isActive={isActive} />} />}
    {mobile && drawer && <>
      <div className="scrim" onClick={closeDrawer} />
      <aside ref={drawerRef} className="drawer glass-3" role="dialog" aria-modal="true" aria-label={t('nav.path')}>
        <div className="jelly-seed" aria-hidden="true" />
        <button type="button" className="ibtn round drawer-close" onClick={closeDrawer} aria-label="close"><Icon name="close" /></button>
        <SideContent data={data} store={store} route={route} mode="full" onNav={closeDrawer} />
      </aside>
    </>}
  </>
}
