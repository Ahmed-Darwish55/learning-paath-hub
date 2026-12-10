import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { Ring } from '../ui.jsx'
import { overall, currentStep, stepDone, courseStats, isDone } from '../../lib/progress.js'
import { streak, today } from '../../lib/store.js'
import { ThemeToggle, LangToggle } from './ThemeToggle.jsx'

const COURSE_ICON = { linux: 'terminal', networks: 'network', docker: 'container', 'buddy-demo': 'group' }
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

/** Sidebar body — shared by the desktop sidebar and the mobile drawer. */
export function SideContent({ data, store, route, mode = 'full', onToggle, onNav }) {
  const { t, p, lang } = useT()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st)
  const cur = currentStep(hub.path, st, courses)
  const [open, setOpen] = useState(() => ({ [cur.id]: true }))
  const rail = mode === 'rail'
  const theme = document.documentElement.dataset.theme || 'light'
  const curRef = useRef()
  const inCourse = route.course && courses[route.course]
  const stepOfCourse = inCourse ? hub.path.steps.find(s => s.courses?.includes(route.course)) : null
  useEffect(() => { if (stepOfCourse && !open[stepOfCourse.id]) setOpen(o => ({ ...o, [stepOfCourse.id]: true })) }, [route.course])
  useEffect(() => { curRef.current?.scrollIntoView?.({ block: 'nearest' }) }, [route.lesson, route.course])
  const isActive = v => (route.view === v) || (v === 'courses' && ['course', 'lesson', 'quiz'].includes(route.view))
  const NavRow = ({ href, icon, label, on, badge }) => <a href={href} className={'srow nav' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined} onClick={onNav} title={rail ? label : undefined}>
    <span className="sico"><Icon name={icon} /></span>{!rail && <span className="slabel">{label}</span>}{!rail && badge}
  </a>

  return <>
    <div className="sb-brand">
      <a href="#home" className="brand" onClick={onNav}><span className="brand-mark"><Icon name="server" size={20} accent="gold" /></span>{!rail && <b>{t('appName')}</b>}</a>
      {onToggle && <button type="button" className="ibtn sb-collapse" onClick={onToggle} aria-label={rail ? 'expand' : 'collapse'} aria-expanded={!rail}><Icon name="collapse" /></button>}
    </div>

    <a href="#home" className={'sb-ring well' + (rail ? ' rail' : '')} onClick={onNav} title={t('overall')}>
      <Ring value={all.ratio} size={rail ? 44 : 84} stroke={rail ? 5 : 8} />
      {!rail && <span className="sb-ring-txt"><b className="num">{all.done}/{all.total}</b><span>{t('lessonsDone')}</span><span className="chip gold sm"><Icon name="streak" size={14} />{streak(st.done)} {t('streak')}</span></span>}
    </a>

    <nav className="sb-steps" aria-label={t('steps')}>
      {hub.path.steps.map((s, i) => {
        const state = stepState(s, cur, st, courses)
        const isOpen = !rail && !!open[s.id]
        return <div key={s.id} className={'sstep ' + state + (isOpen ? ' open' : '')}>
          {i < hub.path.steps.length - 1 && <i className={'srail ' + (state === 'done' ? 'done' : '')} />}
          <button type="button" className="srow step" onClick={() => rail ? (location.hash = '#path') : setOpen(o => ({ ...o, [s.id]: !o[s.id] }))} aria-expanded={rail ? undefined : isOpen} title={rail ? p(s.title) : undefined}>
            <StepNode state={state} n={s.n} />
            {!rail && <span className="slabel"><span className="st">{p(s.title)}</span><span className="sd num ltr">{s.start.slice(5)} → {s.end.slice(5)}</span></span>}
            {!rail && <Icon name="chevron" size={16} className={'schev' + (isOpen ? ' open' : '')} />}
          </button>
          {isOpen && <div className="scourses">
            {(s.courses || []).map(id => courses[id]).filter(Boolean).map(c => {
              const cs = courseStats(c, st), on = route.course === c.id
              return <div key={c.id}>
                <a href={'#course-' + c.id} className={'srow course' + (on ? ' on' : '')} onClick={onNav} aria-current={on ? 'page' : undefined}>
                  <span className="sico"><Icon name={COURSE_ICON[c.id] || 'courses'} size={20} accent={on ? 'gold' : 'green'} /></span>
                  <span className="slabel"><span className="st">{p(c.title)}</span>{c.status === 'ready' ? <span className="mini-bar"><i style={{ width: cs.ratio * 100 + '%' }} /></span> : <span className="sd">{c.status === 'session' ? t('session') : t('soon')}</span>}</span>
                  {c.status === 'ready' && <span className="sd num">{cs.done}/{cs.total}</span>}
                </a>
                {on && c.sections && <div className="slessons">
                  {c.sections.map(sec => <div key={sec.id} className="ssec">
                    <span className="ssec-h">{p(sec.title)}</span>
                    {sec.lessons.map(l => { const d = isDone(st, c.id, l.id), lc = route.lesson === l.id; return <a key={l.id} ref={lc ? curRef : undefined} href={`#lesson-${c.id}-${l.id}`} className={'srow lesson' + (lc ? ' on' : '') + (d ? ' done' : '')} onClick={onNav} aria-current={lc ? 'page' : undefined}><span className={'lchk' + (d ? ' done' : '')}>{d && <Icon name="check" size={11} />}</span><span className="st">{p({ ar: l.ar, en: l.title })}</span></a> })}
                    {sec.quiz?.length > 0 && <a href={`#quiz-${c.id}-${sec.id}`} className={'srow lesson quiz' + (route.view === 'quiz' && route.section === sec.id ? ' on' : '')} onClick={onNav}><span className="lchk q"><Icon name="quiz" size={12} accent="none" /></span><span className="st">{t('quiz')} · {sec.quiz.length}</span></a>}
                  </div>)}
                </div>}
              </div>
            })}
            {s.task && <a href={'#task-' + s.task} className={'srow course' + (route.view === 'task' ? ' on' : '')} onClick={onNav}><span className="sico"><Icon name="task" size={20} accent={route.view === 'task' ? 'gold' : 'green'} /></span><span className="slabel"><span className="st">{t('nav.task')}</span></span></a>}
          </div>}
        </div>
      })}
    </nav>

    <div className="sb-spacer" />
    {!store.storageOk && !rail && <div className="sb-warn"><Icon name="warning" size={16} />{t('storageOff')}</div>}
    <nav className="sb-bottom" aria-label="more">
      <NavRow href="#path" icon="path" label={t('nav.path')} on={isActive('path')} />
      <NavRow href="#glossary" icon="glossary" label={t('nav.glossary')} on={isActive('glossary')} />
      <NavRow href="#report" icon="report" label={t('nav.report')} on={isActive('report')} />
      <NavRow href="#settings" icon="settings" label={t('nav.settings')} on={isActive('settings')} />
      <div className={'sb-toggles' + (rail ? ' rail' : '')}>
        <LangToggle lang={lang} store={store} className="ibtn pill" />
        <ThemeToggle theme={theme} store={store} className="ibtn pill" />
      </div>
    </nav>
  </>
}

export default function Sidebar(props) {
  return <aside className={'sidebar glass-2 ' + props.mode} aria-label="journey"><SideContent {...props} /></aside>
}
