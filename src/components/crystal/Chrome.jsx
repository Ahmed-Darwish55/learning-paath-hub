/* Crystal look (iOS 27 Liquid Glass) — the floating chrome that replaces the sidebar column and the top island:
 *  - a calm wallpaper (dim colour pools in the corners + faint contour lines) for the glass to bend;
 *  - a floating tab bar (top centre on desktop like iPadOS, bottom on phones like iOS) with a liquid droplet you can
 *    drag from tab to tab; it swells while held and settles on the nearest tab with a spring;
 *  - a separate round search button (opens the side panel with its search focused);
 *  - floating round buttons: platform look, side panel (desktop), light/dark, account;
 *  - on phones, a "now learning" accessory above the bar (like iOS's mini player), and the bar shrinks on scroll.
 * Every function is the same as before: the tabs are the old tabs (home, courses, tools, report, path), the tools
 * tab is the same ToolsFab panel, the path tab and the side-panel button open the same sidebar (as a glass panel). */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import ToolsFab from '../ToolsFab.jsx'
import LookSwitch from '../shell/LookSwitch.jsx'
import ProfileMenu from '../shell/ProfileMenu.jsx'
import { ThemeToggle } from '../shell/ThemeToggle.jsx'
import { TOOL_VIEWS } from '../shell/Tabbar.jsx'
import { resumeLesson } from '../../lib/progress.js'
import { spring, lerp } from './spring.js'
import Glass from './Glass.jsx'
import Press from './Press.jsx'
import { zoomTo } from './zoom.js'

function Wall() {
  const paths = useMemo(() => {
    let p = ''
    ;[[1150, 220, 14], [360, 780, 11], [860, 520, 7]].forEach(([cx, cy, n], hi) => {
      for (let k = 1; k <= n; k++) {
        let d = ''
        for (let a = 0; a <= 64; a++) {
          const t = a / 64 * Math.PI * 2, j = 1 + 0.14 * Math.sin(3 * t + k * 0.5 + hi) + 0.08 * Math.sin(5 * t - k * 0.3)
          d += (a ? 'L' : 'M') + (cx + Math.cos(t) * k * 38 * j * 1.25).toFixed(1) + ' ' + (cy + Math.sin(t) * k * 38 * j).toFixed(1)
        }
        p += `<path d="${d}Z" stroke-width="${k % 5 ? 1.2 : 2}"/>`
      }
    })
    return p
  }, [])
  return <div className="cr-wall" aria-hidden="true">
    <i className="cr-pool p1" /><i className="cr-pool p2" /><i className="cr-pool p3" /><i className="cr-pool p4" />
    <svg className="cr-topo" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: paths }} />
  </div>
}

function Tabs({ isActive, ratio, onPath, desktop }) {
  const { t, p } = useT()
  const nav = useRef(), drop = useRef()
  const st = useRef({ x: 0, w: 0, s: 1, sx: null, ss: null, drag: null })
  const cur = ['home', 'courses', 'report'].find(v => isActive(v)) || (TOOL_VIEWS.some(isActive) ? 'tools' : ['path', 'task'].some(isActive) ? 'path' : null)
  const tabs = () => [...(nav.current?.querySelectorAll('[data-tab]') || [])]
  const rectOf = el => { const b = nav.current.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - b.left, w: r.width } }
  const paint = (stretch = 0) => {
    const s = st.current, d = drop.current; if (!d) return
    d.style.width = s.w + 'px'; d.style.transform = `translateX(${s.x}px) scale(${s.s * (1 + stretch)}, ${s.s * (1 - stretch * 0.55)})`
  }
  const glide = (el, v = 0) => {
    if (!el) { drop.current && (drop.current.style.opacity = 0); return }
    drop.current.style.opacity = 1
    const s = st.current, to = rectOf(el), fx = s.x, fw = s.w || to.w
    s.sx?.stop()
    if (!s.w) { s.x = to.x; s.w = to.w; paint(); return }
    s.sx = spring({ from: 0, to: 1, v, k: 330, c: 22, on: (q, vv) => { s.x = lerp(fx, to.x, q); s.w = lerp(fw, to.w, q); paint(Math.min(0.22, Math.abs(vv) * 0.025)) } })
  }
  const lift = on => {
    const s = st.current; drop.current?.classList.toggle('lift', on); s.ss?.stop()
    s.ss = spring({ from: s.s, to: on ? 1.18 : 1, k: 420, c: on ? 20 : 13, on: x => { s.s = x; paint() } })
  }
  useLayoutEffect(() => { glide(cur && nav.current?.querySelector(`[data-tab="${cur}"]`)) }, [cur]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const re = () => { const el = cur && nav.current?.querySelector(`[data-tab="${cur}"]`); if (el) { const r = rectOf(el); st.current.x = r.x; st.current.w = r.w; paint() } }
    addEventListener('resize', re); const id = setTimeout(re, 400)
    return () => { removeEventListener('resize', re); clearTimeout(id) }
  }, [cur]) // eslint-disable-line react-hooks/exhaustive-deps

  // drag the droplet between tabs: it follows the finger, stretches with speed, and the tab under it is opened on release
  const down = e => {
    if (e.button > 0 || e.target.closest('.tf-panel')) return
    const s = st.current, b = nav.current.getBoundingClientRect()
    s.drag = { x0: e.clientX, moved: false, lx: e.clientX, lt: performance.now(), b }
    drop.current.style.opacity = 1
    if (!s.w) { const r = rectOf(tabs()[0]); s.w = r.w }
    lift(true)
  }
  const move = e => {
    const s = st.current, g = s.drag; if (!g) return
    if (!g.moved && Math.abs(e.clientX - g.x0) < 8) return
    if (!g.moved) { g.moved = true; nav.current.setPointerCapture?.(e.pointerId); s.sx?.stop() }
    const now = performance.now(), vel = (e.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = e.clientX; g.lt = now
    s.x = Math.max(0, Math.min(g.b.width - s.w, e.clientX - g.b.left - s.w / 2)); paint(Math.min(0.3, Math.abs(vel) * 0.3))
  }
  const up = () => {
    const s = st.current, g = s.drag; if (!g) return
    s.drag = null; lift(false)
    if (!g.moved) return
    const mid = s.x + s.w / 2
    let best = null, bd = 1e9
    tabs().forEach(el => { const r = rectOf(el), d = Math.abs(r.x + r.w / 2 - mid); if (d < bd) { bd = d; best = el } })
    glide(best)
    // swallow the click the drag would otherwise fire on the tab it started on, then open the one it landed on
    const stop = ev => { ev.stopPropagation(); ev.preventDefault() }
    nav.current.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => nav.current?.removeEventListener('click', stop, { capture: true }), 60)
    setTimeout(() => best?.click(), 70)
  }
  return <nav ref={nav} className="cr-tabs cr-glass cr-lg" aria-label="primary" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <i ref={drop} className="cr-drop" aria-hidden="true" />
    <a href="#home" data-tab="home" className={cur === 'home' ? 'on' : ''} aria-current={cur === 'home' ? 'page' : undefined}><Icon name="home" size={desktop ? 19 : 22} /><span>{t('nav.home')}</span></a>
    <a href="#courses" data-tab="courses" className={cur === 'courses' ? 'on' : ''} aria-current={cur === 'courses' ? 'page' : undefined}><Icon name="courses" size={desktop ? 19 : 22} /><span>{t('nav.courses')}</span></a>
    <ToolsFab asTab side={desktop ? 'bottom' : 'top'} isActive={isActive} />
    <a href="#report" data-tab="report" className={cur === 'report' ? 'on' : ''} aria-current={cur === 'report' ? 'page' : undefined}><Icon name="report" size={desktop ? 19 : 22} /><span>{t('nav.report')}</span></a>
    <button type="button" data-tab="path" className={cur === 'path' ? 'on' : ''} onClick={e => onPath(e)} aria-label={t('nav.path')}>
      <span className="cr-ring" style={{ '--v': ratio }}><b className="num">{Math.round(ratio * 100)}</b></span><span>{p({ ar: 'المسار', en: 'Path' })}</span>
    </button>
  </nav>
}

export default function Chrome({ data, store, route, isActive, ratio, onPath, mobile }) {
  const { p } = useT()
  const theme = store.state.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  const openSearch = e => {
    onPath(e)
    const go = (n = 0) => { const i = document.querySelector('.drawer .sb-search input'); if (i) i.focus(); else if (n < 20) setTimeout(() => go(n + 1), 60) }
    setTimeout(go, 120)
  }
  // phones: the bar shrinks to its current tab while scrolling down, and comes back on the way up (iOS 26/27)
  const [mini, setMini] = useState(false)
  useEffect(() => {
    if (!mobile) { setMini(false); return }
    let last = scrollY
    const f = () => { const y = scrollY; setMini(y > last && y > 140); last = y }
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [mobile])
  useEffect(() => { document.body.classList.toggle('cr-mini', mini); return () => document.body.classList.remove('cr-mini') }, [mini])
  const res = mobile && !['lesson', 'quiz'].includes(route.view) ? resumeLesson(data, store.state) : null
  return <>
    <Wall />
    <Glass />
    <Press />
    <div className="cr-top">
      {!mobile && <a href="#home" className="cr-brand cr-glass cr-lg" aria-label={p(data.ui.appName)}><i className="cr-orb">LH</i><span>{p(data.ui.appName)}</span></a>}
      <div className="cr-cluster">
        <LookSwitch store={store} mobile={mobile} />
        {!mobile && <button type="button" className="cr-circle cr-glass cr-lg" onClick={onPath} aria-label={p({ ar: 'القائمة الجانبية', en: 'Side panel' })} title={p({ ar: 'القائمة الجانبية: المسار والمقررات والبحث', en: 'Side panel: path, courses, search' })}><Icon name="collapse" size={20} /></button>}
        <ThemeToggle theme={theme} store={store} className="cr-circle cr-glass cr-lg" />
        <ProfileMenu data={data} store={store} />
      </div>
    </div>
    <div className={'cr-tabwrap' + (mobile ? ' phone' : ' desk')}>
      <Tabs isActive={isActive} ratio={ratio} onPath={onPath} desktop={!mobile} />
      <button type="button" className="cr-circle cr-search cr-glass cr-lg" onClick={openSearch} aria-label={p({ ar: 'ابحث في الدروس', en: 'Search lessons' })}><Icon name="search" size={22} /></button>
    </div>
    {res && <a className="cr-acc cr-glass" href={`#lesson-${res.c.id}-${res.l.id}`} onClick={e => { e.preventDefault(); zoomTo(e.currentTarget, `#lesson-${res.c.id}-${res.l.id}`) }}>
      <span className="cr-acc-art" aria-hidden="true"><Icon name="terminal" size={20} /></span>
      <span className="cr-acc-t"><b>{p({ ar: res.l.ar, en: res.l.title })}</b><small><bdi>{p({ ar: `الدرس ${res.l.si + 1}.${res.l.li + 1}`, en: `Lesson ${res.l.si + 1}.${res.l.li + 1}` })}</bdi> · <bdi>{p(res.c.title)}</bdi></small></span>
      <span className="cr-acc-play" aria-hidden="true"><Icon name="play" size={20} /></span>
    </a>}
  </>
}
