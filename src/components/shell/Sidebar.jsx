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
import { JellyCollapse } from '../lesson/Journey.jsx'

/** "2.2" for a lesson object inside its course. */
const numOf = (c, l) => { const si = (c.sections || []).findIndex(s => s.lessons.includes(l)); return si < 0 ? '' : lessonNo(si, c.sections[si].lessons.indexOf(l)) }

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
const countWord = (n, lang, k) => lang === 'ar' ? arWord(n, k) : `${n} ${FORMS[k].en[n === 1 ? 0 : 1]}`
const lessonsText = (cst, lang) => lang === 'ar' ? `${cst.done} من ${arWord(cst.total, 'lesson').replace(/^درس واحد$/, '1 درس').replace(/^درسان$/, '2 درس')}` : `${cst.done} of ${cst.total} lessons`
const fmtDay = (d, lang) => new Date(d + 'T00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' })
const ICON_OF = { linux: 'terminal', networks: 'network', docker: 'container', 'buddy-demo': 'group', postgresql: 'database', qgis: 'map', postgis: 'globe', 'data-modelling': 'database', dashboards: 'dashboard', geoserver: 'globe', 'maps-apps-admin': 'map', 'office-apps': 'file', field: 'tablet', review: 'quiz', print: 'print', handover: 'briefcase', 'practice-case': 'trophy' }

function WeekTile({ state, n }) {
  return <span className={'stile week ' + state} aria-hidden>
    {state === 'done' ? <Icon name="check" size={15} accent="none" /> : state === 'locked' ? <Icon name="lock" size={14} accent="none" /> : <b className="num">{n}</b>}
  </span>
}
function CourseTile({ c, done }) {
  if (c.image) return <span className={'stile cover' + (done ? ' done' : '')} aria-hidden><img src={c.image} alt="" referrerPolicy="no-referrer" />{done && <i><Icon name="check" size={10} accent="none" /></i>}</span>
  return <span className={'stile ' + (done ? 'done' : 'tint ' + (COURSE_DOT[c.id] || 'lime'))} aria-hidden><Icon name={done ? 'check' : ICON_OF[c.id] || 'courses'} size={15} accent="none" /></span>
}
function GroupHead({ title, count, open, onToggle }) {
  return <button type="button" className="sgroup-h" onClick={onToggle} aria-expanded={open}>
    <span className="sgroup-t">{title}</span><span className="sgroup-n num">{count}</span>
    <Icon name="chevron" size={12} className={'sit-chev down' + (open ? ' open' : '')} />
  </button>
}
/** chev: 'down' = expands in place, null = none, default = goes to a page. */
function Item({ href, onClick, tile, title, meta, prog, on, cls = '', expanded, chev = 'go', rail, tip, muted, refEl }) {
  const inner = <>
    {tile}
    {!rail && <span className="sit-txt">
      <span className="sit-t">{title}</span>
      {meta && <span className="sit-m">{meta}</span>}
      {prog != null && <span className="sit-bar" aria-hidden><i style={{ width: `${Math.max(0, Math.min(1, prog)) * 100}%` }} /></span>}
    </span>}
    {!rail && chev && <Icon name="chevron" size={14} className={'sit-chev ' + chev + (expanded ? ' open' : '')} />}
  </>
  const cn = 'sitem ' + cls + (on ? ' on' : '') + (muted ? ' muted' : '') + (rail ? ' rail' : '')
  const tipv = rail ? (tip || (typeof title === 'string' ? title : undefined)) : undefined
  return href ? <a ref={refEl} href={href} className={cn} aria-current={on ? 'page' : undefined} onClick={onClick} data-tip={tipv}>{inner}</a>
    : <button ref={refEl} type="button" className={cn} onClick={onClick} aria-expanded={expanded} data-tip={tipv}>{inner}</button>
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
  const [groups, setGroups] = useState({ path: true, mine: true })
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

  const mineCourses = useMemo(() => hub.courses.filter(c => c.generated).map(c => courses[c.id]).filter(Boolean), [hub.courses, courses])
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
      {!rail && <span className="sb-ring-txt"><b className="num">{all.done}<small>/{all.total}</small></b><span>{p({ ar: 'دروس مكتملة', en: 'lessons done' })} · <Icon name="streak" size={12} /> {p({ ar: `سلسلة الأيام: ${streak(st.done)}`, en: `${streak(st.done)} day streak` })}</span></span>}
    </a>

    <div ref={panelRef} className="sb-panel">
      {hits && !rail ? <>
        <span className="sb-sec">{hits.length} · {t('sb.search')}</span>
        <div ref={hitsRef} className="sb-list">
          {hits.length === 0 && <span className="sb-empty">{t('sb.noResults')}</span>}
          {hits.map(({ c, l }) => { const n = numOf(c, l); return <Row key={c.id + l.id} href={`#lesson-${c.id}-${l.id}`} cls="lesson" icon={<i className={'ldot ' + (isDone(st, c.id, l.id) ? 'done' : COURSE_DOT[c.id] || 'lime')} />} label={<><span className="lno num">{n}</span>{p({ ar: l.ar, en: l.title })}</>} tip={`${n} ${p({ ar: l.ar, en: l.title })}`} sub={p(c.title)} on={route.lesson === l.id} /> })}
        </div>
      </> : level === 'course' && pc && !rail ? <>
        <button type="button" className="sb-back" onClick={() => setLevel('journey')}><span className="sb-back-ic"><Icon name="chevron" size={14} className="back" /></span><span className="slabel"><span className="st" dir="auto">{p(pc.title)}</span><span className="sd">{lessonsText(pcStats, lang)}</span></span></button>
        <div ref={courseRef} className="sb-list">
          {(pc.sections || []).map((sec, si) => <div key={sec.id} className="ssec">
            <span className="sb-sec"><span className="num">{p({ ar: 'القسم', en: 'Section' })} {si + 1}</span> · {p(sec.title)}</span>
            {sec.lessons.map((l, li) => { const d = isDone(st, pc.id, l.id), lc = route.lesson === l.id; return <Row key={l.id} refEl={lc ? curRef : undefined} href={`#lesson-${pc.id}-${l.id}`} cls={'lesson' + (d ? ' done' : '')} icon={d ? <i className="ldot done"><Icon name="check" size={10} /></i> : <i className={'ldot ' + (COURSE_DOT[pc.id] || 'lime') + (lc ? ' cur' : '')} />} label={<><span className="lno num">{lessonNo(si, li)}</span><span className="ltx" dir="auto">{p({ ar: l.ar, en: l.title })}</span></>} tip={`${lessonNo(si, li)} ${p({ ar: l.ar, en: l.title })}`} on={lc} end={<Dur min={l.min} className="sd" />} /> })}
            {sec.quiz?.length > 0 && <Row href={`#quiz-${pc.id}-${sec.id}`} cls="lesson quiz" icon={<i className="ldot q"><Icon name="quiz" size={10} accent="none" /></i>} label={t('sb.quiz') + ' · ' + countWord(sec.quiz.length, lang, 'question')} on={route.view === 'quiz' && route.section === sec.id} />}
          </div>)}
        </div>
        {nextLesson ? <LiquidButton color="lime" icon="play" label={t('sb.continue')} href={`#lesson-${pc.id}-${nextLesson.l.id}`} className="sb-cta-lq" onAction={onNav} />
          : <span className="sb-cta done"><Icon name="check" size={16} accent="none" /><span>{t('sb.allDone')}</span></span>}
      </> : <>
        {!rail && <GroupHead title={t('sb.journey')} count={hub.path.steps.length} open={groups.path} onToggle={() => setGroups(g => ({ ...g, path: !g.path }))} />}
        <JellyCollapse open={rail || groups.path}><nav ref={journeyRef} className="sgroup" aria-label={t('sb.journey')}>
          {hub.path.steps.map(s => {
            const state = stepState(s, cur, st, courses)
            const isOpen = !rail && !!open[s.id]
            const cs = (s.courses || []).map(id => courses[id]).filter(Boolean)
            const hasKids = cs.length > 0 || !!s.task
            const ready = cs.filter(c => c.status === 'ready').map(c => courseStats(c, st))
            const tot = ready.reduce((a, x) => a + x.total, 0), dn = ready.reduce((a, x) => a + x.done, 0)
            const label = s.label ? p(s.label) : `${t('sb.week')} ${s.n}`
            const status = state === 'done' ? t('sb.finished') : state === 'current' ? t('sb.now') : state === 'locked' ? `${t('sb.starts')} ${fmtDay(s.start, lang)}` : countWord(cs.length, lang, 'course')
            return <div key={s.id} className={'sweek ' + state + (isOpen && hasKids ? ' open' : '')}>
              <Item rail={rail} tip={`${label}: ${p(s.title)}`} cls={'lvl1' + (state === 'current' ? ' cur' : '') + (isOpen ? ' expanded' : '')}
                onClick={e => { e.currentTarget.blur(); if (rail) location.hash = '#path'; else if (hasKids) setOpen(o => ({ ...o, [s.id]: !o[s.id] })) }} expanded={hasKids ? isOpen : undefined}
                tile={<WeekTile state={state} n={s.n} />} title={p(s.title)} meta={<><b>{label}</b><i aria-hidden>·</i>{status}</>}
                prog={state !== 'locked' && tot ? dn / tot : null} chev={hasKids ? 'down' : null} />
              {hasKids && !rail && <JellyCollapse open={isOpen}><div className="skids">
                {cs.map(c => {
                  const cst = courseStats(c, st), on = route.course === c.id, rd = c.status === 'ready'
                  return <Item key={c.id} href={'#course-' + c.id} on={on} cls="lvl2" onClick={e => { onNav?.(e); setPanelCourse(c.id); setLevel('course') }}
                    tile={<CourseTile c={c} done={rd && cst.ratio >= 1} />} title={p(c.title)}
                    meta={rd ? lessonsText(cst, lang) : c.status === 'session' ? t('session') : t('soon')} prog={rd ? cst.ratio : null} muted={!rd} />
                })}
                {s.task && <Item href={'#task-' + s.task} on={route.view === 'task'} cls="lvl2" onClick={onNav} tile={<span className="stile task"><Icon name="task" size={15} accent="none" /></span>} title={t('nav.task')} meta={t('sb.taskSub')} />}
              </div></JellyCollapse>}
            </div>
          })}
        </nav></JellyCollapse>
        {mineCourses.length > 0 && <>
          {!rail && <GroupHead title={t('sb.mine')} count={mineCourses.length} open={groups.mine} onToggle={() => setGroups(g => ({ ...g, mine: !g.mine }))} />}
          <JellyCollapse open={rail || groups.mine}><div className="sgroup">{mineCourses.map(c => {
            const cst = courseStats(c, st), on = route.course === c.id
            return <Item key={c.id} rail={rail} href={'#course-' + c.id} on={on} cls="lvl1" tip={p(c.title)} onClick={e => { onNav?.(e); setPanelCourse(c.id); setLevel('course') }}
              tile={<CourseTile c={c} done={cst.total > 0 && cst.ratio >= 1} />} title={p(c.title)}
              meta={c.loading && !cst.total ? p({ ar: 'جارٍ التحميل…', en: 'Loading…' }) : lessonsText(cst, lang)} prog={cst.total ? cst.ratio : null} />
          })}</div></JellyCollapse>
        </>}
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
  return <aside className={'sidebar ' + props.mode} aria-label="journey"><SideContent {...props} /></aside>
}
