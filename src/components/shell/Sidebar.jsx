import { dayStreak } from '../../lib/xp.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { Ring, Dur } from '../ui.jsx'
import { overall, currentStep, stepDone, courseStats, isDone } from '../../lib/progress.js'
import { streak, today } from '../../lib/store.js'
import { applyTheme } from './ThemeToggle.jsx'
import { reduce } from '../../lib/motion.js'
import { LiquidButton } from '../liquid/Liquid.jsx'
import { useAccount } from '../../lib/cloud.js'
import { Avatar } from '../../views/Account.jsx'
import { lessonNo, parseLessonNo } from '../../lib/data.js'
import { SbCollapse, pushOut, pushIn, revealRows, useRailTip, RailTip } from './sbMotion.jsx'

/** "2.2" for a lesson object inside its course. */
const numOf = (c, l) => { const si = (c.sections || []).findIndex(s => s.lessons.includes(l)); return si < 0 ? '' : lessonNo(si, c.sections[si].lessons.indexOf(l)) }

const COURSE_DOT = { linux: 'lime', networks: 'sky', docker: 'violet', 'buddy-demo': 'amber', postgresql: 'sky', qgis: 'lime', postgis: 'violet', 'data-modelling': 'amber', dashboards: 'rose', geoserver: 'lime', 'maps-apps-admin': 'sky', 'office-apps': 'amber', field: 'lime', review: 'sky', print: 'violet', handover: 'amber', 'practice-case': 'gold', claude: 'amber' }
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

/* ---------- one row system for the whole sidebar: tile · title + meta (+ progress) · chevron ---------- */
const FORMS = {
  lesson: { ar: ['درس واحد', 'درسان', 'دروس', 'درسًا', 'درس'], en: ['lesson', 'lessons'] },
  course: { ar: ['مقرر واحد', 'مقرران', 'مقررات', 'مقررًا', 'مقرر'], en: ['course', 'courses'] },
  question: { ar: ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا', 'سؤال'], en: ['question', 'questions'] },
}
/** Arabic number agreement: 1 → درس واحد, 2 → درسان, 3–10 → دروس, 11–99 → درسًا, 100 → درس. */
export function arWord(n, k) {
  const f = FORMS[k].ar, m = n % 100
  if (n === 1) return f[0]; if (n === 2) return f[1]
  if (m >= 3 && m <= 10) return `${n} ${f[2]}`
  if (m >= 11 && m <= 99) return `${n} ${f[3]}`
  return `${n} ${f[4]}`
}
export const countWord = (n, lang, k) => lang === 'ar' ? arWord(n, k) : `${n} ${FORMS[k].en[n === 1 ? 0 : 1]}`
const lessonsText = (cst, lang) => lang === 'ar' ? `${cst.done} من ${arWord(cst.total, 'lesson').replace(/^درس واحد$/, '1 درس').replace(/^درسان$/, '2 درس')}` : `${cst.done} of ${cst.total} lessons`
export const fmtDay = (d, lang) => new Date(d + 'T00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' })
/** Rows of a freshly shown list come in one by one out of a blur (reference reel, see sbMotion.jsx). */
function useStagger(ref, deps) {
  useLayoutEffect(() => { const tw = revealRows(ref.current); return () => tw?.kill() }, deps)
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
  // level changes run as the reel's push: the old view drifts out first, then the new one arrives
  const panelRef = useRef(), prevLevel = useRef(level), levelTo = useRef(level)
  const goLevel = next => {
    if (levelTo.current === next) return
    levelTo.current = next
    pushOut(panelRef.current, next === 'course', () => { if (levelTo.current === next) setLevel(next) })
  }
  useEffect(() => { if (inCourse) { setPanelCourse(inCourse.id); goLevel('course') } else if (!['course', 'lesson', 'quiz'].includes(route.view)) goLevel('journey') }, [route.course, route.view])
  useEffect(() => {
    const el = curRef.current, sb = el?.closest('.sb-scroll, .drawer'); if (!el || !sb) return
    const r = el.getBoundingClientRect(), b = sb.getBoundingClientRect()
    if (r.top < b.top + 80 || r.bottom > b.bottom - 80) sb.scrollTo({ top: sb.scrollTop + (r.top - b.top) - b.height / 2 + r.height / 2, behavior: 'smooth' })
  }, [route.lesson, route.course, level])
  // courses that belong to no week (flag `extra` in hub.json) live in their own category under the path
  const extras = hub.courses.filter(c => c.extra && !c.generated).map(c => courses[c.id]).filter(Boolean)
  useEffect(() => { if (inCourse?.extra && !open.extra) setOpen(o => ({ ...o, extra: true })) }, [route.course])
  const stepOfCourse = inCourse ? hub.path.steps.find(s => s.courses?.includes(route.course)) : null
  useEffect(() => { if (stepOfCourse && !open[stepOfCourse.id]) setOpen(o => ({ ...o, [stepOfCourse.id]: true })) }, [route.course])

  // the new level arrives from the other side (ease-out, no overshoot)
  useLayoutEffect(() => {
    const el = panelRef.current; if (!el) return
    const fwd = prevLevel.current === 'journey' && level === 'course'
    if (prevLevel.current === level && q === '') { prevLevel.current = level; return }
    prevLevel.current = level
    pushIn(el, fwd)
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
    // "2.2" jumps by number: section 2, lesson 2 — the open course first, then the others
    const no = parseLessonNo(s)
    if (no) {
      const order = Object.values(courses).sort((a, b) => (b.id === (panelCourse || route.course)) - (a.id === (panelCourse || route.course)))
      for (const c of order) { const l = c.sections?.[no.s - 1]?.lessons?.[no.l - 1]; if (l) out.push({ c, l, no: `${no.s}.${no.l}` }) }
    }
    for (const c of Object.values(courses)) for (const sec of c.sections || []) for (const l of sec.lessons) {
      if (!out.some(h => h.l === l) && ((l.ar || '').toLowerCase().includes(s) || (l.title || '').toLowerCase().includes(s))) out.push({ c, l })
      if (out.length >= 30) return out
    }
    return out
  }, [q, courses, panelCourse, route.course])

  const pc = panelCourse && courses[panelCourse]
  const pcStats = pc ? courseStats(pc, st) : null
  const nextLesson = pc ? (pc.sections || []).flatMap(sec => sec.lessons.map(l => ({ sec, l }))).find(({ l }) => !isDone(st, pc.id, l.id)) : null

  // one leaf row for every course, in the path tree and in «مقرراتي»
  const Leaf = ({ c }) => {
    const cst = courseStats(c, st), on = route.course === c.id, rd = c.status === 'ready'
    return <a href={'#course-' + c.id} className={'srow leaf' + (on ? ' on' : '')} onClick={e => { onNav?.(e); setPanelCourse(c.id); goLevel('course') }} aria-current={on ? 'page' : undefined}>
      {rd && cst.total > 0 && cst.ratio >= 1 ? <i className="ldot done"><Icon name="check" size={10} /></i> : <i className={'ldot ' + (COURSE_DOT[c.id] || 'lime')} />}
      <span className="slabel"><span className="st">{p(c.title)}</span>{!rd ? <span className="sd">{c.status === 'session' ? t('session') : t('soon')}</span> : c.loading && !cst.total ? <span className="sd">{p({ ar: 'جارٍ التحميل…', en: 'Loading…' })}</span> : null}</span>
      {rd && cst.total > 0 ? <span className="sd num">{cst.done}/{cst.total}</span> : <span />}
    </a>
  }
  const journeyRef = useRef(), courseRef = useRef(), hitsRef = useRef()
  useStagger(journeyRef, [level, q === ''])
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
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={p({ ar: 'ابحث باسم الدرس أو رقمه', en: 'Search by lesson name or no.' })} aria-label={t('sb.search')}
        onKeyDown={e => { if (e.key === 'Enter' && hits?.length) { const h = hits[0]; location.hash = `lesson-${h.c.id}-${h.l.id}`; setQ(''); onNav && onNav() } }} />
      {q ? <button type="button" className="sb-search-x" onClick={() => setQ('')} aria-label="clear"><Icon name="close" size={12} /></button> : <kbd>/</kbd>}
    </label>}
    {rail && <button type="button" className="srow nav" onClick={onToggle} data-tip={t('sb.search')}><span className="sico"><Icon name="search" size={18} /></span></button>}

    <a href="#home" className={'sb-ring' + (rail ? ' rail' : '')} onClick={onNav} data-tip={rail ? t('overall') : undefined}>
      <Ring value={all.ratio} size={rail ? 40 : 52} stroke={rail ? 4 : 5} />
      {!rail && <span className="sb-ring-txt"><b className="num">{all.done}<small>/{all.total}</small></b><span>{p({ ar: 'دروس مكتملة', en: 'lessons done' })} · <Icon name="streak" size={12} /> {p({ ar: `سلسلة الأيام: ${dayStreak(st)}`, en: `${dayStreak(st)} day streak` })}</span></span>}
    </a>

    <div ref={panelRef} className="sb-panel">
      {hits && !rail ? <>
        <span className="sb-sec">{hits.length} · {t('sb.search')}</span>
        <div ref={hitsRef} className="sb-list">
          {hits.length === 0 && <span className="sb-empty">{t('sb.noResults')}</span>}
          {hits.map(({ c, l }) => { const n = numOf(c, l); return <Row key={c.id + l.id} href={`#lesson-${c.id}-${l.id}`} cls="lesson" icon={<i className={'ldot ' + (isDone(st, c.id, l.id) ? 'done' : 'lime')} />} label={<><span className="lno num">{n}</span>{p({ ar: l.ar, en: l.title })}</>} tip={`${n} ${p({ ar: l.ar, en: l.title })}`} sub={p(c.title)} on={route.lesson === l.id} /> })}
        </div>
      </> : level === 'course' && pc && !rail ? <>
        <button type="button" className="sb-back" onClick={() => goLevel('journey')}><span className="sb-back-ic"><Icon name="chevron" size={14} className="back" /></span><span className="slabel"><span className="st" dir="auto">{p(pc.title)}</span><span className="sd">{lessonsText(pcStats, lang)}</span></span></button>
        <div ref={courseRef} className="sb-list">
          {(pc.sections || []).map((sec, si) => <div key={sec.id} className="ssec">
            <span className="sb-sec"><span className="num">{p({ ar: 'القسم', en: 'Section' })} {si + 1}</span> · {p(sec.title)}</span>
            {sec.lessons.map((l, li) => { const d = isDone(st, pc.id, l.id), lc = route.lesson === l.id; return <Row key={l.id} refEl={lc ? curRef : undefined} href={`#lesson-${pc.id}-${l.id}`} cls={'lesson' + (d ? ' done' : '')} icon={d ? <i className="ldot done"><Icon name="check" size={10} /></i> : <i className={'ldot ' + ('lime') + (lc ? ' cur' : '')} />} label={<><span className="lno num">{lessonNo(si, li)}</span><span className="ltx" dir="auto">{p({ ar: l.ar, en: l.title })}</span></>} tip={`${lessonNo(si, li)} ${p({ ar: l.ar, en: l.title })}`} on={lc} end={<Dur min={l.min} className="sd" />} /> })}
            {sec.quiz?.length > 0 && <Row href={`#quiz-${pc.id}-${sec.id}`} cls="lesson quiz" icon={<i className="ldot q"><Icon name="quiz" size={10} accent="none" /></i>} label={t('sb.quiz') + ' · ' + countWord(sec.quiz.length, lang, 'question')} on={route.view === 'quiz' && route.section === sec.id} />}
          </div>)}
        </div>
        {nextLesson ? <LiquidButton color="lime" icon="play" label={t('sb.continue')} href={`#lesson-${pc.id}-${nextLesson.l.id}`} className="sb-cta-lq" onAction={onNav} />
          : <span className="sb-cta done"><Icon name="check" size={16} accent="none" /><span>{t('sb.allDone')}</span></span>}
      </> : <>
        {/* 13 Dec: imported Udemy courses are hidden from the sidebar for now (Ahmed: focus on the path first).
            Their data stays on the device/account; they come back later as one category at the bottom. */}
        {!rail && <span className="sb-sec">{t('sb.journey')}</span>}
        <nav ref={journeyRef} className="sb-steps" aria-label={t('sb.journey')}>
          {hub.path.steps.map(s => {
            const state = stepState(s, cur, st, courses)
            const isOpen = !rail && !!open[s.id]
            const cs = (s.courses || []).map(id => courses[id]).filter(Boolean)
            const hasKids = cs.length > 0 || !!s.task
            const label = s.label ? p(s.label) : `${t('sb.week')} ${s.n}`
            return <div key={s.id} className={'sstep ' + state + (isOpen && hasKids ? ' open' : '')}>
              <button type="button" className={'srow step' + (state === 'current' ? ' cur' : '')} onClick={e => { e.currentTarget.blur(); if (rail) location.hash = '#path'; else if (hasKids) setOpen(o => ({ ...o, [s.id]: !o[s.id] })) }} aria-expanded={rail || !hasKids ? undefined : isOpen} data-tip={rail ? `${label}: ${p(s.title)}` : undefined}>
                <StepNode state={state} n={s.n} size={rail ? 30 : 26} />
                {!rail && <span className="slabel"><span className="st">{p(s.title)}</span></span>}
                {!rail && (state === 'current' ? <i className="pip lime" /> : cs.length > 1 ? <span className="sbadge">{cs.length}</span> : <span />)}
                {!rail && hasKids && <Icon name="chevron" size={14} className={'schev' + (isOpen ? ' open' : '')} />}
              </button>
              {hasKids && !rail && <SbCollapse open={isOpen}><div className="stree">
                {cs.map(c => <Leaf key={c.id} c={c} />)}
                {s.task && <a href={'#task-' + s.task} className={'srow leaf' + (route.view === 'task' ? ' on' : '')} onClick={onNav}><i className="ldot amber" /><span className="slabel"><span className="st">{t('nav.task')}</span><span className="sd">{t('sb.taskSub')}</span></span><span /></a>}
              </div></SbCollapse>}
            </div>
          })}
        </nav>
        {/* courses outside the weekly path (e.g. «Claude خطوة بخطوة»): ONE category at the bottom, styled like a week row */}
        {extras.length > 0 && <div className="sb-steps sb-extra"><div className={'sstep' + (!rail && open.extra ? ' open' : '')}>
          <button type="button" className="srow step" onClick={e => { e.currentTarget.blur(); if (rail) location.hash = '#courses'; else setOpen(o => ({ ...o, extra: !o.extra })) }} aria-expanded={rail ? undefined : !!open.extra} data-tip={rail ? p({ ar: 'مقررات إضافية', en: 'Extra courses' }) : undefined}>
            <span className="snode mine-node" style={{ width: rail ? 30 : 26, height: rail ? 30 : 26 }} aria-hidden><Icon name="sparkle" size={rail ? 16 : 14} accent="none" /></span>
            {!rail && <span className="slabel"><span className="st">{p({ ar: 'مقررات إضافية', en: 'Extra courses' })}</span></span>}
            {!rail && (extras.length > 1 ? <span className="sbadge">{extras.length}</span> : <span />)}
            {!rail && <Icon name="chevron" size={14} className={'schev' + (open.extra ? ' open' : '')} />}
          </button>
          {!rail && <SbCollapse open={!!open.extra}><div className="stree">{extras.map(c => <Leaf key={c.id} c={c} />)}</div></SbCollapse>}
        </div></div>}
      </>}
    </div>

    <div className="sb-spacer" />
    {!store.storageOk && !rail && <div className="sb-warn"><Icon name="warning" size={16} />{t('storageOff')}</div>}
    <div className={'sb-me' + (rail ? ' rail' : '')}>
      <a href="#account" onClick={onNav} className={'sb-me-who' + (isActive('account') ? ' on' : '')} data-tip={rail ? (acct.profile ? acct.profile.name : p({ ar: 'تسجيل الدخول', en: 'Sign in' })) : undefined}>
        {acct.profile ? <Avatar name={acct.profile.name} size={30} /> : <span className="sb-me-av"><Icon name="user" size={16} /></span>}
        {!rail && <span className="sb-me-t"><b>{acct.profile ? acct.profile.name : p({ ar: 'تسجيل الدخول', en: 'Sign in' })}</b><small>{acct.profile ? (acct.profile.role === 'manager' ? p({ ar: 'مدير', en: 'Manager' }) : p({ ar: 'متدرّب', en: 'Learner' })) : p({ ar: 'احفظ تقدّمك', en: 'Save your progress' })}</small></span>}
      </a>
      <span className="sb-me-acts">
        <button type="button" className="sb-mini" onClick={e => applyTheme(theme === 'dark' ? 'light' : 'dark', e.currentTarget, store)} aria-label={t('theme')} title={t('theme')}><Icon name={theme === 'dark' ? 'moon' : 'sun'} size={16} /></button>
        <button type="button" className="sb-mini" onClick={() => { const apply = () => store.set('lang', lang === 'ar' ? 'en' : 'ar'); document.startViewTransition && !reduce() ? document.startViewTransition(apply) : apply() }} aria-label={t('language')} title={t('language')}><b className="sb-mini-t">{lang === 'ar' ? 'EN' : 'د'}</b></button>
        <a href="#settings" onClick={onNav} className={'sb-mini' + (isActive('settings') ? ' on' : '')} aria-label={t('nav.settings')} title={t('nav.settings')}><Icon name="settings" size={16} /></a>
      </span>
    </div>
  </div>
  </>
}

export default function Sidebar(props) {
  const ref = useRef(), tip = useRailTip(ref, props.mode === 'rail')
  return <aside ref={ref} className={'sidebar ' + props.mode} aria-label="journey"><SideContent {...props} />{props.mode === 'rail' && <RailTip tip={tip} />}</aside>
}
