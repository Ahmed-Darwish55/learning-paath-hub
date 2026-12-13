import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { Ring } from '../ui.jsx'
import { overall, currentStep, stepDone, isDone, resumeLesson } from '../../lib/progress.js'
import { streak, today } from '../../lib/store.js'
import { applyTheme } from './ThemeToggle.jsx'
import { reduce } from '../../lib/motion.js'
import { useAccount } from '../../lib/cloud.js'
import { Avatar } from '../../views/Account.jsx'
import { lessonNo, parseLessonNo } from '../../lib/data.js'

/** "2.2" for a lesson object inside its course. */
const numOf = (c, l) => { const si = (c.sections || []).findIndex(s => s.lessons.includes(l)); return si < 0 ? '' : lessonNo(si, c.sections[si].lessons.indexOf(l)) }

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
export const fmtDay = (d, lang) => new Date(d + 'T00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' })
/** Stagger children in: blur → sharp, like the reference panel. */
function useStagger(ref, deps) {
  useLayoutEffect(() => {
    const el = ref.current; if (!el || reduce()) return
    const kids = [...el.children].slice(0, 24)
    const tw = gsap.fromTo(kids, { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, stagger: 0.03, ease: 'back.out(1.5)', clearProps: 'filter,transform,opacity' })
    return () => tw.kill()
  }, deps)
}


/** Which category owns the current page: a course/lesson/quiz belongs to «مقرراتي» when it was imported, else to the path courses. */
export function navKey(route, courses) {
  const v = route.view
  if (v === 'home') return 'home'
  if (v === 'path' || v === 'task') return 'path'
  if (v === 'courses') return route.tab === 'mine' ? 'mine' : 'courses'
  if (['course', 'lesson', 'quiz', 'notes'].includes(v) && route.course) return courses[route.course]?.generated ? 'mine' : 'courses'
  if (v === 'report') return 'report'
  return null
}

/** Sidebar body — shared by the desktop sidebar and the mobile drawer.
 *  Main categories only (Ahmed, 13 Dec): no course or week tree here. Each category opens its own page,
 *  where courses sit side by side as a grid of cards. */
export function SideContent({ data, store, route, mode = 'full', onToggle, onNav }) {
  const { t, p, lang } = useT()
  const acct = useAccount()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st)
  const cur = currentStep(hub.path, st, courses)
  const [q, setQ] = useState('')
  const rail = mode === 'rail'
  const theme = document.documentElement.dataset.theme || 'light'
  const isActive = v => (route.view === v) || (v === 'courses' && ['course', 'lesson', 'quiz'].includes(route.view))

  // ---- search ----
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return null
    const out = []
    // "2.2" jumps by number: section 2, lesson 2 — the open course first, then the others
    const no = parseLessonNo(s)
    if (no) {
      const order = Object.values(courses).sort((a, b) => (b.id === route.course) - (a.id === route.course))
      for (const c of order) { const l = c.sections?.[no.s - 1]?.lessons?.[no.l - 1]; if (l) out.push({ c, l, no: `${no.s}.${no.l}` }) }
    }
    for (const c of Object.values(courses)) for (const sec of c.sections || []) for (const l of sec.lessons) {
      if (!out.some(h => h.l === l) && ((l.ar || '').toLowerCase().includes(s) || (l.title || '').toLowerCase().includes(s))) out.push({ c, l })
      if (out.length >= 30) return out
    }
    return out
  }, [q, courses, route.course])

  // ---- categories ----
  const pathCourses = useMemo(() => hub.courses.filter(c => !c.generated && courses[c.id]), [hub.courses, courses])
  const mine = useMemo(() => hub.courses.filter(c => c.generated && courses[c.id]), [hub.courses, courses])
  const readyN = pathCourses.filter(c => courses[c.id].status === 'ready').length
  const curState = stepState(cur, cur, st, courses)
  const weekSub = `${cur.label ? p(cur.label) : `${t('sb.week')} ${cur.n}`} · ${curState === 'done' ? t('sb.finished') : t('sb.now')}`
  const res = resumeLesson(data, st)
  const resNo = res ? (res.l.si != null ? lessonNo(res.l.si, res.l.li) : numOf(res.c, res.l)) : ''
  const active = navKey(route, courses)
  const cats = [
    { group: p({ ar: 'التعلّم', en: 'Learn' }) },
    { k: 'home', href: '#home', icon: 'home', label: t('nav.home'), sub: p({ ar: 'ملخص يومك وتقدّمك', en: 'Your day and progress' }) },
    { k: 'path', href: '#path', icon: 'path', label: t('sb.journey'), sub: weekSub, end: <span className="scount num">{cur.n}/{hub.path.steps.length}</span> },
    { k: 'courses', href: '#courses-path', icon: 'courses', label: p({ ar: 'مقررات المسار', en: 'Path courses' }), sub: p({ ar: `الجاهز للدراسة: ${readyN} من ${pathCourses.length}`, en: `${readyN} of ${pathCourses.length} ready` }), end: <span className="scount num">{pathCourses.length}</span> },
    { k: 'mine', href: '#courses-mine', icon: 'sparkle', label: t('sb.mine'), sub: mine.length ? p({ ar: 'مستوردة من Udemy', en: 'Imported from Udemy' }) : p({ ar: 'استورد مقررًا من Udemy', en: 'Import a Udemy course' }), end: <span className="scount num">{mine.length}</span> },
    { group: p({ ar: 'المتابعة', en: 'Track' }) },
    { k: 'report', href: '#report', icon: 'report', label: t('nav.report'), sub: p({ ar: 'تقدّمك بالأرقام', en: 'Your progress in numbers' }) },
  ]
  const navRef = useRef(), hitsRef = useRef()
  useStagger(navRef, [q === '', rail])
  useStagger(hitsRef, [q])
  // jelly pop on the row that just became active (the highlight lives on the row itself, so it can never drift)
  const prevActive = useRef(active)
  useLayoutEffect(() => {
    if (prevActive.current === active) return; prevActive.current = active
    const row = navRef.current?.querySelector('.srow.cat.on'); if (!row || reduce()) return
    gsap.fromTo(row, { scaleX: 0.94, scaleY: 1.06 }, { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' })
  }, [active])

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

    <div className="sb-panel">
      {hits && !rail ? <>
        <span className="sb-sec">{hits.length} · {t('sb.search')}</span>
        <div ref={hitsRef} className="sb-list">
          {hits.length === 0 && <span className="sb-empty">{t('sb.noResults')}</span>}
          {hits.map(({ c, l }) => { const n = numOf(c, l), on = route.lesson === l.id; return <a key={c.id + l.id} href={`#lesson-${c.id}-${l.id}`} className={'srow lesson' + (on ? ' on' : '')} onClick={e => { setQ(''); onNav?.(e) }}>
            <span className="sico"><i className={'ldot ' + (isDone(st, c.id, l.id) ? 'done' : 'lime')} /></span>
            <span className="slabel"><span className="st"><span className="lno num">{n}</span>{p({ ar: l.ar, en: l.title })}</span><span className="sd">{p(c.title)}</span></span>
          </a> })}
        </div>
      </> : <nav ref={navRef} className="sb-cats" aria-label={p({ ar: 'الأقسام الرئيسية', en: 'Main sections' })}>
        {cats.map((c, i) => c.group ? (!rail && <span key={'g' + i} className="sb-sec">{c.group}</span>)
          : <a key={c.k} href={c.href} className={'srow cat' + (active === c.k ? ' on' : '')} aria-current={active === c.k ? 'page' : undefined} onClick={onNav} data-tip={rail ? c.label : undefined}>
            <span className="sico cat-ic"><Icon name={c.icon} size={18} /></span>
            {!rail && <span className="slabel"><span className="st">{c.label}</span><span className="sd">{c.sub}</span></span>}
            {!rail && (c.end || <span />)}
          </a>)}
        {res && !rail && <a href={`#lesson-${res.c.id}-${res.l.id}`} className="sb-resume" onClick={onNav}>
          <span className="sb-resume-ic"><Icon name="play" size={14} accent="none" /></span>
          <span className="slabel"><span className="sd">{res.fresh === false ? p({ ar: 'تابع من حيث توقفت', en: 'Pick up where you left off' }) : p({ ar: 'ابدأ الدرس التالي', en: 'Start the next lesson' })}</span><span className="st" dir="auto"><span className="lno num">{resNo}</span>{p({ ar: res.l.ar, en: res.l.title })}</span></span>
        </a>}
        {res && rail && <a href={`#lesson-${res.c.id}-${res.l.id}`} className="srow cat" data-tip={p({ ar: 'تابع التعلّم', en: 'Continue' })}><span className="sico cat-ic go"><Icon name="play" size={16} accent="none" /></span></a>}
      </nav>}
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
