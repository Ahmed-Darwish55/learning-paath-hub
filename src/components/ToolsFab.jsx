/* ToolsFab — every tool of the hub lives behind one round floating button, mid-height on the left edge, magnetic to the pointer.
   The button itself morphs into the panel (JellyPopover, same Apple-style motion as every menu).
   Inside: tools grouped study → practice → track, each a tile with its icon, name and one line on what it does. */
import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { JellyPopover, JellyItem, useJelly } from './JellyMenu.jsx'
import { sfx } from '../lib/sfx.js'
import { TOOL_VIEWS } from './shell/Tabbar.jsx'

export default function ToolsFab({ isActive, asTab = false, side = 'top' }) {
  const { p, t } = useT()
    /* 16 Dec (Ahmed): the box held pages, not tools, and repeated the nav. Now only what you USE while studying.
     Moved out, each still one tap away: path/report (nav), settings/team/tour (account menu), league/badges (home band),
     skills map/certificate (report page), course studio (courses page). Each tile has its own colour (c = a palette token). */
  const groups = [
    { id: 'study', title: p({ ar: 'مذاكرة', en: 'Study' }), items: [
      { v: 'plan', ic: 'calendar', c: 'sky', label: p({ ar: 'الجدول', en: 'Planner' }), d: p({ ar: 'مواعيد المذاكرة والتنبيهات', en: 'Study times and reminders' }) },
      { v: 'notes', ic: 'edit', c: 'gold-hi', label: p({ ar: 'ملاحظاتي', en: 'My notes' }), d: p({ ar: 'كل ما كتبته في الدروس', en: 'Everything you wrote in lessons' }) },
      { v: 'review', ic: 'bulb', c: 'lime', label: p({ ar: 'مراجعة 5 دقائق', en: '5-min review' }), d: p({ ar: 'بطاقات سريعة تثبّت المعلومة', en: 'Quick cards that make it stick' }) },
      { v: 'glossary', ic: 'glossary', c: 'blue-soft', label: p({ ar: 'القاموس', en: 'Glossary' }), d: p({ ar: 'معنى كل مصطلح', en: 'What every term means' }) },
      { v: 'rootfs', ic: 'folder', c: 'green-soft', label: p({ ar: 'مجلدات Linux', en: 'Linux folders' }), d: p({ ar: 'شجرة الـ root وشرح كل مجلد', en: 'The root tree, every folder explained' }) },
      { v: 'room', ic: 'group', c: 'red-soft', label: p({ ar: 'غرف المذاكرة', en: 'Study rooms' }), d: p({ ar: 'ذاكر مع زملائك بمؤقّت واحد', en: 'Study with teammates on one timer' }) },
    ] },
    { id: 'practice', title: p({ ar: 'تطبيق', en: 'Practice' }), items: [
      { v: 'term', ev: 'hub:term', ic: 'terminal', c: 'lime', label: p({ ar: 'الـ Terminal', en: 'Terminal' }), d: p({ ar: 'جرّب أي أمر دون مغادرة الصفحة', en: 'Try any command without leaving the page' }) },
      { v: 'lab', ic: 'shell', c: 'sky', label: p({ ar: 'تمارين Linux', en: 'Linux exercises' }), d: p({ ar: 'تمارين موجّهة خطوة بخطوة', en: 'Guided exercises, step by step' }) },
      { v: 'fix', ic: 'server', c: 'red-soft', label: p({ ar: 'أصلح الخادم', en: 'Fix the server' }), d: p({ ar: 'تذاكر أعطال حقيقية بالأوامر', en: 'Real outage tickets, fixed with commands' }) },
      { v: 'install', ic: 'disk', c: 'blue-soft', label: p({ ar: 'محاكي التثبيت', en: 'Install simulator' }), d: p({ ar: 'ثبّت Ubuntu شاشة بشاشة', en: 'Install Ubuntu screen by screen' }) },
      { v: 'gis', ic: 'map', c: 'green-soft', label: 'GIS Lab', d: p({ ar: 'تمارين SQL و PostGIS', en: 'SQL and PostGIS exercises' }) },
      { v: 'exam', ic: 'trophy', c: 'gold-hi', label: p({ ar: 'الاختبار النهائي', en: 'Final exam' }), d: p({ ar: 'اختبار Ubuntu Server عملي بشهادة', en: 'Hands-on Ubuntu Server exam + certificate' }) },
    ] },
  ]
  /* magnet: when the pointer comes near, the button leans toward it (and its icon a little further), then springs back */
  const fab = useRef(null), isOpen = useRef(false)
  useEffect(() => {
    const el = fab.current
    if (!el || reduce() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const ic = el.querySelector('.ic')
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.5)' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.5)' })
    const ix = gsap.quickTo(ic, 'x', { duration: 0.4, ease: 'power3.out' }), iy = gsap.quickTo(ic, 'y', { duration: 0.4, ease: 'power3.out' })
    let near = false
    const move = e => {
      if (isOpen.current) return
      const r = el.getBoundingClientRect(), tx = gsap.getProperty(el, 'x'), ty = gsap.getProperty(el, 'y')
      const cx = r.left + r.width / 2 - tx, cy = r.top + r.height / 2 - ty   // resting centre
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), R = 130
      if (d < R) { near = true; const k = 0.42 * (1 - d / R * 0.35); x(dx * k); y(dy * k); ix(dx * 0.08); iy(dy * 0.08); el.classList.add('near') }
      else if (near) { near = false; x(0); y(0); ix(0); iy(0); el.classList.remove('near') }
    }
    const leave = () => { near = false; x(0); y(0); ix(0); iy(0); el.classList.remove('near') }
    window.addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', leave)
    return () => { window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave) }
  }, [])
  const onOpen = o => { isOpen.current = o; if (o) { sfx.ping(); gsap.to(fab.current, { x: 0, y: 0, duration: 0.2, overwrite: true }); fab.current?.classList.remove('near') } }
  const here = groups.some(g => g.items.some(x => isActive(x.v)))
  const head = <header className="tf-head"><span className="tf-head-ic"><Icon name="toolbox" size={18} /></span><span className="stack" style={{ gap: 0 }}><b>{t('sb.tools')}</b><small>{p({ ar: 'كل ما تحتاجه في مكان واحد', en: 'Everything you need in one place' })}</small></span><TfClose label={p({ ar: 'أغلق', en: 'Close' })} /></header>
  const sections = <>
    {groups.map(g => <section key={g.id} className={'tf-group g-' + g.id}>
      <h3 className="tf-gt">{g.title}</h3>
      <div className="tf-grid" role="group" aria-label={g.title}>
        {g.items.map(x => x.ev ? <JellyItem key={x.v} as="button" className="tf-tile" title={x.d} onSelect={() => setTimeout(() => window.dispatchEvent(new Event(x.ev)), 380)}>
          <span className="tf-ic" style={{ '--tc': `var(--${x.c})` }}><Icon name={x.ic} size={22} accent="none" /></span>
          <span className="tf-tx"><b>{x.label}</b><small>{x.d}</small></span>
        </JellyItem> : <JellyItem key={x.v} as="a" href={'#' + x.v} title={x.d} className={'tf-tile' + (isActive(x.v) ? ' on' : '')} aria-current={isActive(x.v) ? 'page' : undefined}>
          <span className="tf-ic" style={{ '--tc': `var(--${x.c})` }}><Icon name={x.ic} size={22} accent="none" /></span>
          <span className="tf-tx"><b>{x.label}</b><small>{x.d}</small></span>
        </JellyItem>)}
      </div>
    </section>)}
  </>
  // phone: the tools are a tab of the bottom bar (one place for every way out), the panel rises above it.
  // On phones Darwish AI and the terminal no longer float over the page: they open from the first row of this panel.
  const summon = ev => () => setTimeout(() => window.dispatchEvent(new Event(ev)), 380)
  const assist = <section className="tf-group g-assist">
    <div className="tf-grid tf-assist" role="group" aria-label="Darwish AI · Terminal">
      <JellyItem as="button" className="tf-tile tf-ai" onSelect={summon('hub:buddy')}>
        <span className="tf-ic"><Icon name="sparkle" size={20} accent="none" /></span>
        <span className="tf-tx"><b dir="ltr">Darwish AI</b><small>{p({ ar: 'اسأل عن أي شيء في الدرس', en: 'Ask anything about the lesson' })}</small></span>
      </JellyItem>
    </div>
  </section>
  if (asTab) return <JellyPopover align="center" side={side} width={Math.min(352, (typeof innerWidth === 'number' ? innerWidth : 400) - 24)} gap={12} label={t('sb.tools')} className="tf-panel tf-phone" onOpenChange={o => { isOpen.current = o; if (o) sfx.ping() }}
    trigger={({ ref, props, toggle, open }) => <button ref={ref} type="button" data-tab="tools" className={'tab-tools' + (TOOL_VIEWS.some(isActive) ? ' on' : '') + (open ? ' open' : '')} {...props} onClick={toggle} aria-label={t('sb.tools')}>
      <span className="tab-ic"><Icon name="toolbox" size={22} /></span><span className="tab-t">{p({ ar: 'الأدوات', en: 'Tools' })}</span>
    </button>}>{head}{assist}{sections}</JellyPopover>
  return <JellyPopover align="start" side="start" width={352} gap={14} label={t('sb.tools')} className="tf-panel" onOpenChange={onOpen}
    trigger={({ ref, props, toggle, open }) => <button ref={el => { ref.current = el; fab.current = el }} type="button" title={t('sb.tools')} className={'tf-fab' + (here ? ' here' : '') + (open ? ' open' : '')} {...props} onClick={toggle} aria-label={t('sb.tools')}>
      <Icon name="toolbox" size={24} />
    </button>}>
    {head}{assist}{sections}
  </JellyPopover>
}

/** ✕ in the panel header: closes with the same morph back into the round button. */
function TfClose({ label }) {
  const { close } = useJelly()
  return <button type="button" className="tf-x" aria-label={label} onClick={() => close()}><Icon name="close" size={16} /></button>
}
