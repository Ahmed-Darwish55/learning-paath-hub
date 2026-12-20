/* «المبنى» look — the chrome (approved mock-up «ابنِ مسارك», 18–20 Dec):
 *  - a top row that scrolls with the page (never fixed over content): the brand, the Dynamic Island and the tools;
 *  - the Dynamic Island: the lesson you are on with its progress ring; it grows in place into a player panel
 *    (continue, what comes next, today's minutes) with the same morph as every menu (JellyPopover);
 *  - the ornament rail (visionOS): a vertical glass rail floating beside the page on desktop, a tab bar on phones.
 *    The selected item is the ivory pill. Same destinations as before: home, path (the sidebar as a panel),
 *    courses, tools (the same ToolsFab panel), report, and Darwish AI. */
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import ToolsFab from '../ToolsFab.jsx'
import LookSwitch from '../shell/LookSwitch.jsx'
import ProfileMenu from '../shell/ProfileMenu.jsx'
import { ThemeToggle } from '../shell/ThemeToggle.jsx'
import Search from '../crystal/Search.jsx'
import { JellyPopover, useJelly } from '../JellyMenu.jsx'
import { resumeLesson, nextLessons, currentStep } from '../../lib/progress.js'
import { minutesByDay } from '../../lib/charts.js'
import { today } from '../../lib/store.js'
import { cover } from './covers.js'

export function Ring({ v, size = 30, sw = 3, cls = '' }) {
  const r = (size - sw) / 2, c = 2 * Math.PI * r
  return <svg className={'tw-ring ' + cls} viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
    <circle cx={size / 2} cy={size / 2} r={r} className="bg" strokeWidth={sw} fill="none" />
    <circle cx={size / 2} cy={size / 2} r={r} className="fg" strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${Math.max(0.001, v) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
  </svg>
}

function IslandClose() {
  const { close } = useJelly()
  const { p } = useT()
  return <button type="button" className="tw-isx-x" onClick={() => close()} aria-label={p({ ar: 'إغلاق', en: 'Close' })}><Icon name="close" size={16} /></button>
}

function Island({ data, store, mobile }) {
  const { p, t } = useT()
  const st = store.state
  const res = resumeLesson(data, st)
  const mins = minutesByDay(data, st)[today()] || 0
  const next = nextLessons(data, st, 4).filter(x => !res || x.l.id !== res.l.id || x.c.id !== res.c.id).slice(0, 3)
  if (!res) return <span className="tw-island idle"><Icon name="check" size={16} /><span>{p({ ar: 'أنهيت كل الدروس المتاحة', en: 'All lessons done' })}</span></span>
  const href = `#lesson-${res.c.id}-${res.l.id}`
  const v = res.i / Math.max(1, res.n)
  const w = Math.min(380, (typeof innerWidth === 'number' ? innerWidth : 400) - 24)
  return <JellyPopover align="center" side="bottom" width={w} gap={10} label={p({ ar: 'الدرس الحالي', en: 'Current lesson' })} className="tw-isx"
    trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="tw-island" {...props} onClick={toggle}
      aria-label={p({ ar: 'الدرس الحالي: ', en: 'Current lesson: ' }) + p({ ar: res.l.ar, en: res.l.title })}>
      <Ring v={v} size={28} />
      <span className="tw-island-t"><b>{p({ ar: res.l.ar, en: res.l.title })}</b>{!mobile && <small><bdi>{p(res.c.title)}</bdi></small>}</span>
      {!mobile && <span className="tw-island-tm num">{mins} {p({ ar: 'د', en: 'min' })}</span>}
    </button>}>
    <div className="tw-isx-h">
      <span className="tw-isx-art" dangerouslySetInnerHTML={{ __html: cover(res.c.id) }} />
      <span className="tw-isx-tt"><small><bdi>{p(res.c.title)}</bdi></small><b>{p({ ar: res.l.ar, en: res.l.title })}</b></span>
      <IslandClose />
    </div>
    <div className="tw-isx-bar"><span className="tw-bar"><i style={{ width: Math.round(v * 100) + '%' }} /></span>
      <span className="tw-isx-meta"><span>{p({ ar: `الدرس ${res.i + 1} من ${res.n}`, en: `Lesson ${res.i + 1} of ${res.n}` })}</span><span className="num">{p({ ar: `اليوم ${mins} دقيقة`, en: `${mins} min today` })}</span></span></div>
    <a className="tw-btn pri tw-isx-go" href={href}><Icon name="play" size={18} />{res.fresh ? p({ ar: 'ابدأ الدرس', en: 'Start lesson' }) : p({ ar: 'تابع الدرس', en: 'Continue lesson' })}</a>
    {next.length > 0 && <>
      <small className="tw-isx-k">{p({ ar: 'بعده في مسارك', en: 'Up next' })}</small>
      {next.map(({ c, l }) => <a key={c.id + l.id} className="tw-isx-row" href={`#lesson-${c.id}-${l.id}`}>
        <span className="num">{l.si != null ? `${l.si + 1}.${l.li + 1}` : '•'}</span>
        <span className="tw-isx-rt"><b>{p({ ar: l.ar, en: l.title })}</b><small><bdi>{p(c.title)}</bdi>{l.min ? ` · ${l.min} ${t('minutes')}` : ''}</small></span>
      </a>)}
    </>}
  </JellyPopover>
}

function Rail({ isActive, ratio, onPath, mobile }) {
  const { t, p } = useT()
  const cur = v => isActive(v) ? 'page' : undefined
  const item = (v, icon, label) => <a href={'#' + v} className={'tw-orn-i' + (isActive(v) ? ' on' : '')} aria-current={cur(v)}><Icon name={icon} size={22} /><span>{label}</span></a>
  return <nav className={'tw-orn tw-glass' + (mobile ? ' phone' : '')} aria-label="primary">
    {item('home', 'home', t('nav.home'))}
    <button type="button" className={'tw-orn-i' + (['path', 'task'].some(isActive) ? ' on' : '')} onClick={e => onPath(e)} aria-label={t('nav.path')}>
      <span className="tw-orn-ring"><Ring v={ratio} size={24} sw={2.6} /><b className="num">{Math.round(ratio * 100)}</b></span><span>{p({ ar: 'المسار', en: 'Path' })}</span>
    </button>
    {item('courses', 'courses', t('nav.courses'))}
    <ToolsFab asTab side={mobile ? 'top' : 'start'} isActive={isActive} />
    {item('report', 'report', t('nav.report'))}
    {!mobile && <>
      <hr />
      <button type="button" className="tw-orn-i ai" onClick={() => window.dispatchEvent(new Event('hub:buddy'))} aria-label="Darwish AI" title="Darwish AI">
        <Icon name="sparkle" size={22} /><span dir="ltr">AI</span>
      </button>
    </>}
  </nav>
}

/** The top row, in the page flow (inside the main column), so it scrolls away and never covers content. */
export function TowerTop({ data, store, mobile }) {
  const { p } = useT()
  const theme = store.state.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  const step = currentStep(data.hub.path, store.state, data.courses)
  return <>
    <div className="tw-top">
      <a href="#home" className="tw-brand" aria-label={p(data.ui.appName)}>
        <span className="tw-mk" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20V9l8-5 8 5v11" /><path d="M4 14h16M9 20v-6M15 20v-6" /></svg></span>
        {!mobile && <span className="tw-brand-t"><b>{p(data.ui.appName)}</b><small>{p({ ar: `الطابق ${step.n} من ${data.hub.path.steps.length}`, en: `Floor ${step.n} of ${data.hub.path.steps.length}` })}</small></span>}
      </a>
      <Island data={data} store={store} mobile={mobile} />
      <div className="tw-cluster">
        {!mobile && <Search data={data} mobile={false} />}
        <LookSwitch store={store} mobile={mobile} />
        {!mobile && <ThemeToggle theme={theme} store={store} className="tw-circle tw-glass" />}
        <ProfileMenu data={data} store={store} />
      </div>
    </div>
  </>
}

/** The room (a drafting grid) and the ornament rail, fixed outside the page column. */
export default function Chrome({ isActive, ratio, onPath, mobile }) {
  return <>
    <div className="tw-grid" aria-hidden="true" />
    <Rail isActive={isActive} ratio={ratio} onPath={onPath} mobile={mobile} />
  </>
}
