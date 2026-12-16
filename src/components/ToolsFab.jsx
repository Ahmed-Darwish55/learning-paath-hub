/* ToolsFab — every tool of the hub lives behind one round floating button, mid-height on the left edge, magnetic to the pointer.
   The button itself morphs into the panel (JellyPopover, same Apple-style motion as every menu).
   Inside: tools grouped study → practice → track, each a tile with its icon, name and one line on what it does. */
import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { JellyPopover, JellyItem, useJelly } from './JellyMenu.jsx'
import { useAccount } from '../lib/cloud.js'
import { sfx } from '../lib/sfx.js'
import { TOOL_VIEWS } from './shell/Tabbar.jsx'

export default function ToolsFab({ isActive, asTab = false, side = 'top' }) {
  const { p, t } = useT()
  const acct = useAccount()
  const mgr = acct.profile?.role === 'manager'
  const groups = [
    { id: 'study', title: p({ ar: 'مذاكرة', en: 'Study' }), items: [
      { v: 'path', ic: 'path', label: p({ ar: 'المسار', en: 'Path' }), d: p({ ar: 'الخطوات السبع كاملة', en: 'All seven steps' }) },
      { v: 'plan', ic: 'calendar', label: p({ ar: 'الجدول', en: 'Planner' }), d: p({ ar: 'مواعيد المذاكرة والتنبيهات', en: 'Study times and reminders' }) },
      { v: 'notes', ic: 'edit', label: p({ ar: 'ملاحظاتي', en: 'My notes' }), d: p({ ar: 'كل ما كتبته في الدروس', en: 'Everything you wrote in lessons' }) },
      { v: 'review', ic: 'bulb', label: p({ ar: 'مراجعة 5 دقائق', en: '5-min review' }), d: p({ ar: 'بطاقات سريعة تثبّت المعلومة', en: 'Quick cards that make it stick' }) },
      { v: 'rootfs', ic: 'folder', label: p({ ar: 'مجلدات Linux', en: 'Linux folders' }), d: p({ ar: 'شجرة الـ root وشرح كل مجلد', en: 'The root tree, every folder explained' }) },
      { v: 'glossary', ic: 'glossary', label: p({ ar: 'القاموس', en: 'Glossary' }), d: p({ ar: 'معنى كل مصطلح', en: 'What every term means' }) },
    ] },
    { id: 'practice', title: p({ ar: 'تطبيق', en: 'Practice' }), items: [
      { v: 'exam', ic: 'trophy', label: p({ ar: 'الاختبار النهائي', en: 'Final exam' }), d: p({ ar: 'اختبار Ubuntu Server عملي بشهادة', en: 'Hands-on Ubuntu Server exam + certificate' }) },
      { v: 'fix', ic: 'server', label: p({ ar: 'أصلح الخادم', en: 'Fix the server' }), d: p({ ar: 'تذاكر أعطال حقيقية بالأوامر', en: 'Real outage tickets, fixed with commands' }) },
      { v: 'lab', ic: 'terminal', label: 'Linux Lab', d: p({ ar: 'جرّب الأوامر على terminal', en: 'Try commands in a terminal' }) },
      { v: 'install', ic: 'disk', label: p({ ar: 'محاكي التثبيت', en: 'Install simulator' }), d: p({ ar: 'ثبّت Ubuntu شاشة بشاشة', en: 'Install Ubuntu screen by screen' }) },
      { v: 'gis', ic: 'map', label: 'GIS Lab', d: p({ ar: 'تمارين SQL و PostGIS', en: 'SQL and PostGIS exercises' }) },
      { v: 'studio', ic: 'sparkle', label: p({ ar: 'مولّد الكورسات', en: 'Course Studio' }), d: p({ ar: 'حوّل أي كورس إلى ملخص', en: 'Turn any course into a summary' }) },
    ] },
    { id: 'together', title: p({ ar: 'معًا', en: 'Together' }), items: [
      { v: 'room', ic: 'group', label: p({ ar: 'غرف المذاكرة', en: 'Study rooms' }), d: p({ ar: 'ذاكر مع زملائك بمؤقّت واحد', en: 'Study with teammates on one timer' }) },
      { v: 'league', ic: 'trophy', label: p({ ar: 'دوري الأسبوع', en: 'Weekly league' }), d: p({ ar: 'منافسة ودّية وهدف مشترك', en: 'Friendly ranking and a team goal' }) },
      { v: 'badges', ic: 'flag', label: p({ ar: 'الأوسمة', en: 'Badges' }), d: p({ ar: 'رتبتك وكل ما جمعته', en: 'Your rank and everything you earned' }) },
    ] },
    { id: 'track', title: p({ ar: 'متابعة', en: 'Track' }), items: [
      { v: 'skills', ic: 'dashboard', label: p({ ar: 'خريطة المهارات', en: 'Skills map' }), d: p({ ar: 'ما أتقنته وما بقي', en: 'What you know, what is left' }) },
      { v: 'report', ic: 'report', label: p({ ar: 'التقرير', en: 'Report' }), d: p({ ar: 'تقدّمك بالأرقام', en: 'Your progress in numbers' }) },
      { v: 'team', ic: 'group', label: mgr ? p({ ar: 'لوحة الفريق', en: 'Team dashboard' }) : p({ ar: 'دفعتك', en: 'Cohort' }), d: mgr ? p({ ar: 'تابع الفريق والتسليمات', en: 'Follow the team and hand-ins' }) : p({ ar: 'زملاؤك في المسار نفسه', en: 'Colleagues on the same path' }) },
      { v: 'tour', ev: 'hub:tour', ic: 'flag', label: p({ ar: 'جولة تعريفية', en: 'Platform tour' }), d: p({ ar: 'تعرّف على المنصة في دقيقة', en: 'Get to know the platform in a minute' }) },
      { v: 'cert', ic: 'trophy', label: p({ ar: 'الشهادة', en: 'Certificate' }), d: p({ ar: 'تُفتح عند الإنهاء', en: 'Unlocks when you finish' }) },
      { v: 'settings', ic: 'settings', label: p({ ar: 'الإعدادات', en: 'Settings' }), d: p({ ar: 'الألوان واللغة والتنبيهات', en: 'Colours, language and reminders' }) },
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
          <span className="tf-ic"><Icon name={x.ic} size={18} /></span>
          <span className="tf-tx"><b>{x.label}</b><small>{x.d}</small></span>
        </JellyItem> : <JellyItem key={x.v} as="a" href={'#' + x.v} title={x.d} className={'tf-tile' + (isActive(x.v) ? ' on' : '')} aria-current={isActive(x.v) ? 'page' : undefined}>
          <span className="tf-ic"><Icon name={x.ic} size={18} /></span>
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
        <span className="tf-ic"><Icon name="sparkle" size={18} /></span>
        <span className="tf-tx"><b dir="ltr">Darwish AI</b><small>{p({ ar: 'اسأل عن أي شيء في الدرس', en: 'Ask anything about the lesson' })}</small></span>
      </JellyItem>
      <JellyItem as="button" className="tf-tile tf-term" onSelect={summon('hub:term')}>
        <span className="tf-ic"><Icon name="terminal" size={18} /></span>
        <span className="tf-tx"><b>{p({ ar: 'الـ Terminal', en: 'Terminal' })}</b><small>{p({ ar: 'جرّب الأوامر دون مغادرة الدرس', en: 'Try commands without leaving' })}</small></span>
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
