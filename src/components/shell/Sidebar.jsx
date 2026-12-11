import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { Ring } from '../ui.jsx'
import { overall, currentStep, stepDone, courseStats, isDone } from '../../lib/progress.js'
import { streak, today } from '../../lib/store.js'
import { applyTheme } from './ThemeToggle.jsx'
import { reduce } from '../../lib/motion.js'
import { LiquidButton } from '../liquid/Liquid.jsx'
import { useAccount } from '../../lib/cloud.js'
import { Avatar } from '../../views/Account.jsx'

const COURSE_ICON = { linux: 'terminal', networks: 'network', docker: 'container', 'buddy-demo': 'group' }
const COURSE_DOT = { linux: 'lime', networks: 'sky', docker: 'violet', 'buddy-demo': 'amber', postgresql: 'sky', qgis: 'lime', postgis: 'violet', 'data-modelling': 'amber', dashboards: 'rose', geoserver: 'lime', 'maps-apps-admin': 'sky', 'office-apps': 'amber', field: 'lime', review: 'sky', print: 'violet', handover: 'amber', 'practice-case': 'gold' }
export const STEP_ICON = ['server', 'database', 'map', 'globe', 'dashboard', 'tablet', 'trophy']

/** Step state: done | current | todo | locked (start date in the future, or final step before its date). */
export function stepState(s, cur, st, courses) {
  if (stepDone(s, st, courses)) return 'done'
  if (s.id === cur.id) return 'current'
  if (s.start > today() && s.n > cur.n) return 'locked'
  return 'todo'
}

export function StepNode({ state, n, size = 28 }) {
  return <span className={'snode ' + state} style={{ width: size, height: size }} aria-hidden>
    {state === 'done' ? <Icon name="check" size={size * 0.6} /> : state === 'locked' ? <Icon name="lock" size={size * 0.55} accent="none" /> : <b>{n}</b>}
    {state === 'current' && <i className="snode-halo" />}
  </span>
}

/** Stagger children in: blur → sharp, like the reference panel. */
function useStagger(ref, deps) {
  useLayoutEffect(() => {
    const el = ref.current; if (!el || reduce()) return
    const kids = [...el.children].slice(0, 24)
    const tw = gsap.fromTo(kids, { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, stagger: 0.03, ease: 'back.out(1.5)', clearProps: 'filter,transform,opacity' })
    return () => tw.kill()
  }, deps)
}

function Switch({ on }) { return <span className={'sw' + (on ? ' on' : '')} aria-hidden><i /></span> }

/** Sidebar body — shared by the desktop sidebar and the mobile drawer. */
export function SideContent({ data, store, route, mode = 'full', onToggle, onNav }) {
  const { t, p, lang } = useT()
  const acct = useAccount()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st)
  const cur = currentStep(hub.path, st, courses)
  const [open, setOpen] = useState(() => ({ [cur.id]: true }))
  const [q, setQ] = useState('')
  const rail = mode === 'rail'
  const theme = document.documentElement.dataset.theme || 'light'
  const curRef = useRef()
  const inCourse = route.course && courses[route.course]
  // stack: 'course' level when inside a course (lessons list), else 'journey'
  const [level, setLevel] = useState(inCourse ? 'course' : 'journey')
  const [panelCourse, setPanelCourse] = useState(inCourse?.id)
  useEffect(() => { if (inCourse) { setPanelCourse(inCourse.id); setLevel('course') } else if (!['course', 'lesson', 'quiz'].includes(route.view)) setLevel('journey') }, [route.course, route.view])
  useEffect(() => {
    const el = curRef.current, sb = el?.closest('.sb-scroll, .drawer'); if (!el || !sb) return
    const r = el.getBoundingClientRect(), b = sb.getBoundingClientRect()
    if (r.top < b.top + 80 || r.bottom > b.bottom - 80) sb.scrollTo({ top: sb.scrollTop + (r.top - b.top) - b.height / 2 + r.height / 2, behavior: 'smooth' })
  }, [route.lesson, route.course, level])
  const stepOfCourse = inCourse ? hub.path.steps.find(s => s.courses?.includes(route.course)) : null
  useEffect(() => { if (stepOfCourse && !open[stepOfCourse.id]) setOpen(o => ({ ...o, [stepOfCourse.id]: true })) }, [route.course])

  // panel slide between levels
  const panelRef = useRef(), prevLevel = useRef(level)
  useLayoutEffect(() => {
    const el = panelRef.current; if (!el) return
    const dir = prevLevel.current === 'journey' && level === 'course' ? 1 : -1
    prevLevel.current = level
    if (reduce()) return
    const rtl = document.dir === 'rtl'
    gsap.fromTo(el, { x: (rtl ? -1 : 1) * dir * 28, opacity: 0, filter: 'blur(8px)' }, { x: 0, opacity: 1, filter: 'blur(0px)', duration: 0.5, ease: 'power3.out', clearProps: 'all' })
  }, [level, q !== ''])

  const isActive = v => (route.view === v) || (v === 'courses' && ['course', 'lesson', 'quiz'].includes(route.view))
  const Row = ({ href, onClick, icon, label, sub, on, end, cls = '', tip, refEl, chev }) => {
    const inner = <>
      <span className="sico">{icon}</span>
      {!rail && <span className="slabel"><span className="st">{label}</span>{sub && <span className="sd">{sub}</span>}</span>}
      {!rail && end}
      {!rail && chev}
    </>
    const cn = 'srow ' + cls + (on ? ' on' : '')
    return href ? <a ref={refEl} href={href} className={cn} aria-current={on ? 'page' : undefined} onClick={onNav} data-tip={rail ? (tip || label) : undefined}>{inner}</a>
      : <button ref={refEl} type="button" className={cn} onClick={onClick} data-tip={rail ? (tip || label) : undefined}>{inner}</button>
  }

  // ---- search ----
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return null
    const out = []
    for (const c of Object.values(courses)) for (const sec of c.sections || []) for (const l of sec.lessons) {
      if ((l.ar || '').toLowerCase().includes(s) || (l.title || '').toLowerCase().includes(s)) out.push({ c, l })
      if (out.length >= 30) return out
    }
    return out
  }, [q, courses])

  const pc = panelCourse && courses[panelCourse]
  const pcStats = pc ? courseStats(pc, st) : null
  const nextLesson = pc ? (pc.sections || []).flatMap(sec => sec.lessons.map(l => ({ sec, l }))).find(({ l }) => !isDone(st, pc.id, l.id)) : null

  const journeyRef = useRef(), courseRef = useRef(), hitsRef = useRef()
  useStagger(journeyRef, [level, open, q === ''])
  useStagger(courseRef, [level, panelCourse])
  useStagger(hitsRef, [q])

  return <>
    {onToggle && <button type="button" className="sb-collapse" onClick={onToggle} aria-label={rail ? t('sb.expand') : t('sb.collapse')} aria-expanded={!rail} data-tip={rail ? t('sb.expand') : undefined}><Icon name="chevron" size={14} className={rail ? 'flip' : ''} /></button>}
    <div className="sb-scroll">
    <div className="sb-head">
      <a href="#home" className="brand" onClick={onNav} data-tip={rail ? t('appName') : undefined}>
        <span className="brand-mark"><Icon name="server" size={18} accent="none" /></span>
        {!rail && <span className="brand-txt"><b>{t('appName')}</b><span>{t('sb.subtitle')}</span></span>}
      </a>
    </div>

    {!rail && <label className="sb-search">
      <Icon name="search" size={16} />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('sb.search')} aria-label={t('sb.search')} />
      {q ? <button type="button" className="sb-search-x" onClick={() => setQ('')} aria-label="clear"><Icon name="close" size={12} /></button> : <kbd>/</kbd>}
    </label>}
    {rail && <button type="button" className="srow nav" onClick={onToggle} data-tip={t('sb.search')}><span className="sico"><Icon name="search" size={18} /></span></button>}

    <a href="#home" className={'sb-ring' + (rail ? ' rail' : '')} onClick={onNav} data-tip={rail ? t('overall') : undefined}>
      <Ring value={all.ratio} size={rail ? 40 : 52} stroke={rail ? 4 : 5} />
      {!rail && <span className="sb-ring-txt"><b className="num">{all.done}<small>/{all.total}</small></b><span>{t('lessonsDone')} · <Icon name="streak" size={12} /> {streak(st.done)} {t('streak')}</span></span>}
    </a>

    <div ref={panelRef} className="sb-panel">
      {hits && !rail ? <>
        <span className="sb-sec">{hits.length} · {t('sb.search')}</span>
        <div ref={hitsRef} className="sb-list">
          {hits.length === 0 && <span className="sb-empty">{t('sb.noResults')}</span>}
          {hits.map(({ c, l }) => <Row key={c.id + l.id} href={`#lesson-${c.id}-${l.id}`} cls="lesson" icon={<i className={'ldot ' + (isDone(st, c.id, l.id) ? 'done' : COURSE_DOT[c.id] || 'lime')} />} label={p({ ar: l.ar, en: l.title })} sub={p(c.title)} on={route.lesson === l.id} />)}
        </div>
      </> : level === 'course' && pc && !rail ? <>
        <button type="button" className="sb-back" onClick={() => setLevel('journey')}><span className="sb-back-ic"><Icon name="chevron" size={14} className="back" /></span><span className="slabel"><span className="st">{p(pc.title)}</span><span className="sd">{pcStats.done}/{pcStats.total} {t('lessonsDone')}</span></span></button>
        <div ref={courseRef} className="sb-list">
          {(pc.sections || []).map(sec => <div key={sec.id} className="ssec">
            <span className="sb-sec">{p(sec.title)}</span>
            {sec.lessons.map(l => { const d = isDone(st, pc.id, l.id), lc = route.lesson === l.id; return <Row key={l.id} refEl={lc ? curRef : undefined} href={`#lesson-${pc.id}-${l.id}`} cls={'lesson' + (d ? ' done' : '')} icon={d ? <i className="ldot done"><Icon name="check" size={10} /></i> : <i className={'ldot ' + (COURSE_DOT[pc.id] || 'lime') + (lc ? ' cur' : '')} />} label={p({ ar: l.ar, en: l.title })} on={lc} end={<span className="sd num">{l.min ? l.min + "'" : ''}</span>} /> })}
            {sec.quiz?.length > 0 && <Row href={`#quiz-${pc.id}-${sec.id}`} cls="lesson quiz" icon={<i className="ldot q"><Icon name="quiz" size={10} accent="none" /></i>} label={t('quiz') + ' · ' + sec.quiz.length} on={route.view === 'quiz' && route.section === sec.id} />}
          </div>)}
        </div>
        {nextLesson ? <LiquidButton color="lime" icon="play" label={t('sb.continue')} href={`#lesson-${pc.id}-${nextLesson.l.id}`} className="sb-cta-lq" onAction={onNav} />
          : <span className="sb-cta done"><Icon name="check" size={16} accent="none" /><span>{t('sb.allDone')}</span></span>}
      </> : <>
        {!rail && <span className="sb-sec">{t('sb.journey')}</span>}
        <nav ref={journeyRef} className="sb-steps" aria-label={t('steps')}>
          {hub.path.steps.map((s, i) => {
            const state = stepState(s, cur, st, courses)
            const isOpen = !rail && !!open[s.id]
            const cs = (s.courses || []).map(id => courses[id]).filter(Boolean)
            const hasKids = cs.length > 0 || !!s.task
            return <div key={s.id} className={'sstep ' + state + (isOpen && hasKids ? ' open' : '')}>
              <button type="button" className={'srow step' + (state === 'current' ? ' cur' : '')} onClick={e => { e.currentTarget.blur(); if (rail) location.hash = '#path'; else if (hasKids) setOpen(o => ({ ...o, [s.id]: !o[s.id] })) }} aria-expanded={rail || !hasKids ? undefined : isOpen} data-tip={rail ? p(s.title) : undefined}>
                <StepNode state={state} n={s.n} size={rail ? 30 : 26} />
                {!rail && <span className="slabel"><span className="st">{p(s.title)}</span></span>}
                {!rail && (state === 'current' ? <i className="pip lime" /> : cs.length > 1 ? <span className="sbadge">{cs.length}</span> : null)}
                {!rail && hasKids && <Icon name="chevron" size={14} className={'schev' + (isOpen ? ' open' : '')} />}
              </button>
              {isOpen && hasKids && <div className="stree">
                {cs.map(c => {
                  const cst = courseStats(c, st), on = route.course === c.id
                  return <a key={c.id} href={'#course-' + c.id} className={'srow leaf' + (on ? ' on' : '')} onClick={e => { onNav?.(e); setPanelCourse(c.id); setLevel('course') }} aria-current={on ? 'page' : undefined}>
                    <i className={'ldot ' + (cst.ratio >= 1 ? 'done' : COURSE_DOT[c.id] || 'lime')} />
                    <span className="slabel"><span className="st">{p(c.title)}</span>{c.status !== 'ready' && <span className="sd">{c.status === 'session' ? t('session') : t('soon')}</span>}</span>
                    {c.status === 'ready' && <span className="sd num">{cst.done}/{cst.total}</span>}
                  </a>
                })}
                {s.task && <a href={'#task-' + s.task} className={'srow leaf' + (route.view === 'task' ? ' on' : '')} onClick={onNav}><i className="ldot amber" /><span className="slabel"><span className="st">{t('nav.task')}</span></span></a>}
              </div>}
            </div>
          })}
        </nav>
      </>}
    </div>

    <div className="sb-spacer" />
    {!store.storageOk && !rail && <div className="sb-warn"><Icon name="warning" size={16} />{t('storageOff')}</div>}
    {!rail && <span className="sb-sec">{t('sb.tools')}</span>}
    <nav className="sb-bottom" aria-label="more">
      <Row href="#path" icon={<Icon name="path" size={18} />} label={t('nav.path')} on={isActive('path')} cls="nav" />
      <Row href="#plan" icon={<Icon name="calendar" size={18} />} label={t('nav.plan')} on={isActive('plan')} cls="nav" />
      <Row href="#notes" icon={<Icon name="edit" size={18} />} label={t('nav.notes')} on={isActive('notes')} cls="nav" />
      <Row href="#lab" icon={<Icon name="terminal" size={18} />} label={p({ ar: 'Linux Lab', en: 'Linux Lab' })} on={isActive('lab')} cls="nav" />
      <Row href="#gis" icon={<Icon name="map" size={18} />} label="GIS Lab" on={isActive('gis')} cls="nav" />
      <Row href="#skills" icon={<Icon name="dashboard" size={18} />} label={p({ ar: 'خريطة المهارات', en: 'Skills map' })} on={isActive('skills')} cls="nav" />
      <Row href="#review" icon={<Icon name="bulb" size={18} />} label={p({ ar: 'مراجعة 5 دقايق', en: '5-min review' })} on={isActive('review')} cls="nav" />
      <Row href="#studio" icon={<Icon name="sparkle" size={18} />} label={p({ ar: 'مولّد الكورسات', en: 'Course Studio' })} on={isActive('studio')} cls="nav" />
      <Row href="#team" icon={<Icon name="group" size={18} />} label={acct.profile?.role === 'manager' ? p({ ar: 'لوحة الفريق', en: 'Team dashboard' }) : p({ ar: 'دفعتك', en: 'Cohort' })} on={isActive('team')} cls="nav" />
      <Row href="#cert" icon={<Icon name="trophy" size={18} />} label={p({ ar: 'الشهادة', en: 'Certificate' })} on={isActive('cert')} cls="nav" />
      <Row href="#glossary" icon={<Icon name="glossary" size={18} />} label={t('nav.glossary')} on={isActive('glossary')} cls="nav" />
      <Row href="#report" icon={<Icon name="report" size={18} />} label={t('nav.report')} on={isActive('report')} cls="nav" />
      <Row href="#settings" icon={<Icon name="settings" size={18} />} label={t('nav.settings')} on={isActive('settings')} cls="nav" />
      <i className="sb-div" />
      <Row href="#account" icon={acct.profile ? <Avatar name={acct.profile.name} size={22} /> : <Icon name="user" size={18} />} label={acct.profile ? acct.profile.name : p({ ar: 'دخول / حساب', en: 'Sign in' })} sub={acct.profile ? (acct.profile.role === 'manager' ? p({ ar: 'مدير', en: 'Manager' }) : p({ ar: 'متزامن على كل أجهزتك', en: 'Synced on all devices' })) : null} on={isActive('account')} cls="nav" />
      <Row onClick={e => applyTheme(theme === 'dark' ? 'light' : 'dark', e.currentTarget, store)} icon={<Icon name={theme === 'dark' ? 'moon' : 'sun'} size={18} />} label={t('sb.night')} cls="nav" tip={t('theme')} end={<Switch on={theme === 'dark'} />} />
      <Row onClick={() => { const apply = () => store.set('lang', lang === 'ar' ? 'en' : 'ar'); document.startViewTransition && !reduce() ? document.startViewTransition(apply) : apply() }} icon={<Icon name="lang" size={18} />} label={t('sb.lang')} cls="nav" tip={t('language')} end={<span className="lang-code">{lang === 'ar' ? 'EN' : 'ع'}</span>} />
    </nav>
  </div>
  </>
}

export default function Sidebar(props) {
  return <aside className={'sidebar ' + props.mode} aria-label="journey"><SideContent {...props} /></aside>
}
