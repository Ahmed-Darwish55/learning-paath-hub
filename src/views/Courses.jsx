/* Courses — the page the sidebar categories open (13 Dec redesign: no course tree in the sidebar any more).
 * Two tabs on one page, one jelly segmented control:
 *   «مقررات المسار» (#courses-path) — one block per week: week node + title + progress, then its courses side by side
 *                                     as a grid of cover cards, with the week's practical task as the last card.
 *   «مقرراتي»       (#courses-mine) — courses imported from Udemy, with the library care card (duplicates / Arabize all).
 * Clicking a card enters the course exactly as before. Cards pop in with a light 3D jelly when the tab changes. */
import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Dur } from '../components/ui.jsx'
import { courseStats, currentStep } from '../lib/progress.js'
import CourseCard from '../components/CourseCard.jsx'
import { Icon } from '../icons/index.jsx'
import LibraryCare from '../components/LibraryCare.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { StepNode, stepState, fmtDay, countWord } from '../components/shell/Sidebar.jsx'
import { reduce } from '../lib/motion.js'
import '../styles/courses.css'
import { Route, isContour } from '../components/contour/Topo.jsx'
import { floor as isoFloor } from '../components/tower/iso.js'
import { floorsOf, initialsOf } from '../components/tower/floors.js'

const minutes = c => (c.sections || []).reduce((a, s) => a + s.lessons.reduce((b, l) => b + (l.min || 0), 0), 0)

export function Card({ c, st }) {
  const { t, p } = useT()
  const s = courseStats(c, st), ready = c.status === 'ready', m = minutes(c)
  const badge = ready ? (s.ratio >= 1 ? <><Icon name="check" size={12} />{p({ ar: 'مكتمل', en: 'Finished' })}</> : s.done > 0 ? p({ ar: 'قيد التعلّم', en: 'In progress' }) : t('ready')) : c.status === 'session' ? t('session') : t('soon')
  return <CourseCard id={c.id} href={'#course-' + c.id} image={c.image} icon={c.icon} title={p(c.title)} soon={!ready}
    sub={[c.instructor, c.provider].filter(Boolean).join(' · ')}
    badge={badge} badgeTone={ready ? (s.ratio >= 1 ? 'ok' : 'lime') : c.status === 'session' ? 'info' : 'gold'}
    corner={c.generated && c.lang !== 'ar' && c.auto ? 'EN' : null}
    meta={<>{c.scope && <span className="chip sm">{p(c.scope)}</span>}{m > 0 && m < 90 ? <Dur min={m} /> : (c.hours || m) ? <span className="ccard-h"><Icon name="clock" size={12} accent="none" /><b className="num">{c.hours || Math.round(m / 6) / 10}</b> {t('hours')}</span> : null}</>}
    ratio={ready ? s.ratio : null} done={s.done} total={s.total} />
}

export default function Courses({ data, store, route }) {
  const { t, p, lang } = useT()
  const st = store.state, { hub } = data
  const tab = route.tab === 'mine' ? 'mine' : 'path'
  const list = hub.courses.map(c => data.courses[c.id] && { ...c, ...data.courses[c.id] }).filter(Boolean)
  const mine = list.filter(c => c.generated)
  const pathList = list.filter(c => !c.generated)
  const cur = currentStep(hub.path, st, data.courses)
  const weeks = hub.path.steps.map(s => {
    const items = (s.courses || []).map(id => pathList.find(c => c.id === id)).filter(Boolean)
    const ready = items.filter(c => c.sections?.length)
    const tot = ready.reduce((a, c) => a + courseStats(c, st).total, 0), dn = ready.reduce((a, c) => a + courseStats(c, st).done, 0)
    return { s, items, state: stepState(s, cur, st, data.courses), tot, dn }
  })
  const wk = route.week ? weeks.find(w => w.s.n === route.week) : null
  const shown = wk ? [wk] : weeks
  const inWeeks = new Set(weeks.flatMap(w => w.items.map(c => c.id)))
  const loose = pathList.filter(c => !inWeeks.has(c.id))
  const readyN = pathList.filter(c => c.status === 'ready').length

  const root = useRef()
  useLayoutEffect(() => {
    const el = root.current; if (!el || reduce()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.ccard', { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out', stagger: 0.03, clearProps: 'opacity' })
      gsap.fromTo('.cg-bar i', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'power3.out', stagger: 0.07, delay: 0.2, transformOrigin: document.dir === 'rtl' ? '100% 50%' : '0 50%', clearProps: 'transform' })
    }, el)
    const safe = setTimeout(() => ctx.revert(), 2600) // never leave a card invisible if rAF is throttled
    return () => { clearTimeout(safe); ctx.revert() }
  }, [tab])

  const fmtRange = s => `${fmtDay(s.start, lang)} – ${fmtDay(s.end, lang)}`
  // «المبنى» look: every week is a floor of the building, drawn with its real progress
  const tower = typeof document !== 'undefined' && document.documentElement.dataset.skin === 'tower'
  const floors = tower ? floorsOf(data, st) : null
  const me = tower ? initialsOf(p(hub.owner.name)) : null
  const floorArt = n => floors ? isoFloor(floors[n - 1], n - 1, { me, mini: true }) : ''
  return <div className="view cg-view">
    <header className="cg-hero page-hero glass">
      <span className="cg-eyebrow"><i className="dot" />{wk ? (wk.s.label ? p(wk.s.label) : `${t('sb.week')} ${wk.s.n}`) : p(hub.path.title)}</span>
      <h1 className="h1">{tab === 'mine' ? t('sb.mine') : wk ? p(wk.s.title) : p({ ar: 'مقررات المسار', en: 'Path courses' })}</h1>
      <p className="lead">{tab === 'mine'
        ? p({ ar: 'المقررات التي استوردتها من Udemy. اضغط على أي مقرر لتدخل إليه.', en: 'Courses you imported from Udemy. Open any card to start.' })
        : wk ? p({ ar: 'مقررات هذا الأسبوع جنبًا إلى جنب. اضغط على أي مقرر لتدخل إليه وتجد أقسامه ودروسه في الشريط الجانبي.', en: 'This week\'s courses side by side. Open any card to see its sections and lessons in the sidebar.' })
        : p({ ar: 'كل أسبوع في المسار ومقرراته جنبًا إلى جنب. اضغط على أي مقرر لتدخل إليه.', en: 'Every week of the path with its courses side by side. Open any card to start.' })}</p>
      {isContour() && tab === 'path' && <>{<div className="cg-stats ct-hero-chips">
          <span className="chip"><Icon name="courses" size={14} />{p({ ar: 'الجاهز للدراسة:', en: 'Ready to study:' })} <b className="num">{readyN}/{pathList.length}</b></span>
          <span className="chip"><Icon name="calendar" size={14} />{p({ ar: 'الأسبوع الحالي', en: 'This week' })}: <b className="num">{cur.n}</b></span>
          <a className="chip link" href={wk ? '#courses-path' : '#path'}><Icon name="path" size={14} />{wk ? p({ ar: 'كل أسابيع المسار', en: 'All weeks' }) : p({ ar: 'عرض المسار كاملًا', en: 'See the whole path' })}<Icon name="chevron" size={12} className="ic-flip" /></a>
        </div>}</>}
      {isContour() && tab === 'path' && !wk && <Route steps={hub.path.steps} states={Object.fromEntries(shown.map(x => [x.s.id, x.state]))} current={cur.id} label={p({ ar: 'أنت هنا', en: 'You are here' })} name={s => p(s.title).split(' ').slice(-2).join(' ')} />}
      {/* the «مقرراتي» tab is hidden for now (13 Dec); #courses-mine still opens the imported courses */}
      {tower && wk && <span className="tw-hero-floor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: isoFloor(floors[wk.s.n - 1], wk.s.n - 1, { me }) }} />}
    </header>

    <div ref={root} className="cg-body">
      {tab === 'path' ? <>
        {!isContour() && <><div className="cg-stats">
          <span className="chip"><Icon name="courses" size={14} />{p({ ar: 'الجاهز للدراسة:', en: 'Ready to study:' })} <b className="num">{readyN}/{pathList.length}</b></span>
          <span className="chip"><Icon name="calendar" size={14} />{p({ ar: 'الأسبوع الحالي', en: 'This week' })}: <b className="num">{cur.n}</b></span>
          <a className="chip link" href={wk ? '#courses-path' : '#path'}><Icon name="path" size={14} />{wk ? p({ ar: 'كل أسابيع المسار', en: 'All weeks' }) : p({ ar: 'عرض المسار كاملًا', en: 'See the whole path' })}<Icon name="chevron" size={12} className="ic-flip" /></a>
        </div></>}
        {shown.map(({ s, items, state, tot, dn }) => <section key={s.id} className={'cg-week ' + state} id={'week-' + s.n}>
          <div className="cg-week-h">
            {tower ? <span className="tw-wk-floor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: floorArt(s.n) }} /> : <StepNode state={state} n={s.n} size={34} />}
            <div className="cg-week-t">
              <span className="cg-week-k">{s.label ? p(s.label) : `${t('sb.week')} ${s.n}`}{state === 'current' && <em className="cg-here"><i />{t('sb.now')}</em>}{state === 'done' && <em className="cg-ok">{t('sb.finished')}</em>}{state === 'locked' && <em className="cg-lock"><Icon name="lock" size={11} accent="none" />{t('sb.starts')} {fmtDay(s.start, lang)}</em>}</span>
              <h2 className="cg-week-title">{p(s.title)}</h2>
            </div>
            <div className="cg-week-end">
              <small className="muted num">{fmtRange(s)}</small>
              {tot > 0 ? <span className="cg-prog"><span className="cg-bar"><i style={{ '--v': dn / tot }} /></span><small className="num">{dn}/{tot}</small></span>
                : <small className="muted">{countWord(items.length, lang, 'course')}</small>}
            </div>
          </div>
          <div className="ccard-grid cg-grid">
            {items.map(c => <Card key={c.id} c={c} st={st} />)}
            {s.task && <CourseCard id={'task-' + s.id} icon="task" href={'#task-' + s.task} title={t('nav.task')} sub={t('sb.taskSub')} className="cg-task"
              badge={<><Icon name="task" size={12} />{p({ ar: 'تسليم', en: 'Hand-in' })}</>} badgeTone="dark"
              meta={<span className="chip sm">{p({ ar: `مهمة الأسبوع ${s.n}`, en: `Week ${s.n} task` })}</span>} />}
          </div>
        </section>)}
        {!wk && loose.length > 0 && <section className="cg-week"><div className="sec-label"><i className="dot" />{p({ ar: 'مقررات إضافية', en: 'Extra courses' })}</div><div className="ccard-grid cg-grid">{loose.map(c => <Card key={c.id} c={c} st={st} />)}</div></section>}
      </> : <>
        <LibraryCare store={store} />
        {mine.length ? <div className="ccard-grid cg-grid">{mine.map(c => <Card key={c.id} c={c} st={st} />)}</div>
          : <div className="cg-empty card">
            <span className="cg-empty-art" aria-hidden><i /><i /><i /><Icon name="sparkle" size={30} /></span>
            <b>{p({ ar: 'لم تستورد أي مقرر بعد', en: 'No imported courses yet' })}</b>
            <p className="muted">{p({ ar: 'افتح مولّد المقررات، واختر مقررًا من حسابك في Udemy، وسيظهر هنا بطاقةً مثل باقي المقررات.', en: 'Open Course Studio, pick a course from your Udemy account and it appears here as a card.' })}</p>
            <LiquidButton color="lime" icon="sparkle" label={p({ ar: 'افتح مولّد المقررات', en: 'Open Course Studio' })} href="#studio" />
          </div>}
      </>}
    </div>
  </div>
}
