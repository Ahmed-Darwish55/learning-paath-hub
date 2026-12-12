/* ToolsFab — every tool of the hub lives behind one floating button on the left edge.
   The button itself morphs into the panel (JellyPopover, same Apple-style motion as every menu).
   Inside: tools grouped study → practice → track, each a tile with its icon, name and one line on what it does. */
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { JellyPopover, JellyItem } from './JellyMenu.jsx'
import { useAccount } from '../lib/cloud.js'
import { sfx } from '../lib/sfx.js'

export default function ToolsFab({ isActive }) {
  const { p, t } = useT()
  const acct = useAccount()
  const mgr = acct.profile?.role === 'manager'
  const groups = [
    { id: 'study', title: p({ ar: 'مذاكرة', en: 'Study' }), items: [
      { v: 'plan', ic: 'calendar', label: p({ ar: 'الجدول', en: 'Planner' }), d: p({ ar: 'مواعيد المذاكرة والتنبيهات', en: 'Study times and reminders' }) },
      { v: 'notes', ic: 'edit', label: p({ ar: 'ملاحظاتي', en: 'My notes' }), d: p({ ar: 'كل اللي كتبته في الدروس', en: 'Everything you wrote in lessons' }) },
      { v: 'review', ic: 'bulb', label: p({ ar: 'مراجعة 5 دقايق', en: '5-min review' }), d: p({ ar: 'كروت سريعة تثبّت المعلومة', en: 'Quick cards that make it stick' }) },
      { v: 'glossary', ic: 'glossary', label: p({ ar: 'القاموس', en: 'Glossary' }), d: p({ ar: 'معنى كل مصطلح', en: 'What every term means' }) },
    ] },
    { id: 'practice', title: p({ ar: 'تطبيق', en: 'Practice' }), items: [
      { v: 'lab', ic: 'terminal', label: 'Linux Lab', d: p({ ar: 'جرّب الأوامر على terminal', en: 'Try commands in a terminal' }) },
      { v: 'gis', ic: 'map', label: 'GIS Lab', d: p({ ar: 'تمارين SQL و PostGIS', en: 'SQL and PostGIS exercises' }) },
      { v: 'studio', ic: 'sparkle', label: p({ ar: 'مولّد الكورسات', en: 'Course Studio' }), d: p({ ar: 'حوّل أي كورس لملخص', en: 'Turn any course into a summary' }) },
    ] },
    { id: 'track', title: p({ ar: 'متابعة', en: 'Track' }), items: [
      { v: 'path', ic: 'path', label: p({ ar: 'المسار', en: 'Path' }), d: p({ ar: 'الخطوات السبعة كلها', en: 'All seven steps' }) },
      { v: 'skills', ic: 'dashboard', label: p({ ar: 'خريطة المهارات', en: 'Skills map' }), d: p({ ar: 'إيه اللي اتقنته وإيه لسه', en: 'What you know, what is left' }) },
      { v: 'report', ic: 'report', label: p({ ar: 'التقرير', en: 'Report' }), d: p({ ar: 'تقدّمك بالأرقام', en: 'Your progress in numbers' }) },
      { v: 'team', ic: 'group', label: mgr ? p({ ar: 'لوحة الفريق', en: 'Team dashboard' }) : p({ ar: 'دفعتك', en: 'Cohort' }), d: mgr ? p({ ar: 'تابع الفريق والتسليمات', en: 'Follow the team and hand-ins' }) : p({ ar: 'زمايلك في نفس المسار', en: 'Colleagues on the same path' }) },
      { v: 'cert', ic: 'trophy', label: p({ ar: 'الشهادة', en: 'Certificate' }), d: p({ ar: 'بتتفتح لما تخلّص', en: 'Unlocks when you finish' }) },
    ] },
  ]
  const here = groups.some(g => g.items.some(x => isActive(x.v)))
  return <JellyPopover align="start" side="top" width={372} gap={12} label={t('sb.tools')} className="tf-panel" onOpenChange={o => o && sfx.ping()}
    trigger={({ ref, props, toggle, open }) => <button ref={ref} type="button" className={'tf-fab' + (here ? ' here' : '') + (open ? ' open' : '')} {...props} onClick={toggle} aria-label={t('sb.tools')}>
      <Icon name="toolbox" size={22} /><span className="tf-fab-t">{t('sb.tools')}</span>
    </button>}>
    <header className="tf-head"><span className="tf-head-ic"><Icon name="toolbox" size={18} /></span><span className="stack" style={{ gap: 0 }}><b>{t('sb.tools')}</b><small>{p({ ar: 'كل اللي تحتاجه في مكان واحد', en: 'Everything you need in one place' })}</small></span></header>
    {groups.map(g => <section key={g.id} className={'tf-group g-' + g.id}>
      <h3 className="tf-gt">{g.title}</h3>
      <div className="tf-grid">
        {g.items.map(x => <JellyItem key={x.v} as="a" href={'#' + x.v} className={'tf-tile' + (isActive(x.v) ? ' on' : '')} aria-current={isActive(x.v) ? 'page' : undefined}>
          <span className="tf-ic"><Icon name={x.ic} size={18} /></span>
          <span className="tf-tx"><b>{x.label}</b><small>{x.d}</small></span>
        </JellyItem>)}
      </div>
    </section>)}
  </JellyPopover>
}
