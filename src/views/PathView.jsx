import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { reduce } from '../lib/motion.js'
import { currentStep, stepDone, courseStats, daysLeft } from '../lib/progress.js'
import '../styles/path.css'

/* The path as a progress rail. Same family as the glossary timeline (a line down the side, a dot tied to every card)
   but its own character: a thick two-part rail (solid lime up to where you are, dashed after), big numbered week
   nodes that change with state (done ✓ / you-are-here ring / upcoming), a connector from node to card ending in a bead, and a
   progress bar inside each card. The rail fills on entry and the nodes pop in order. */
export default function PathView({ data, store }) {
  const { t, p, lang } = useT()
  const { hub, courses } = data, path = hub.path
  const cur = currentStep(path, store.state, courses)
  const fmt = d => new Date(d + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' })
  const steps = path.steps.map(s => {
    const cs = s.courses.map(id => courses[id]).filter(Boolean)
    const ready = cs.filter(c => c.sections?.length)
    const tot = ready.reduce((a, c) => a + courseStats(c, store.state).total, 0), dn = ready.reduce((a, c) => a + courseStats(c, store.state).done, 0)
    const done = stepDone(s, store.state, courses)
    return { ...s, cs, done, now: !done && s.id === cur.id, ratio: done ? 1 : tot ? dn / tot : 0, dn, tot }
  })
  const reached = Math.max(0, steps.findIndex(s => s.now)) // index of "you are here" (0 if none)
  const fillTo = steps.every(s => s.done) ? 1 : (reached + 0.5) / (steps.length + 1)
  const left = daysLeft(path.deadline)

  const root = useRef()
  useLayoutEffect(() => {
    const el = root.current; if (!el || reduce()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.pr-fill', { scaleY: 0 }, { scaleY: 1, duration: 1.2, ease: 'power3.inOut', transformOrigin: '50% 0' })
      gsap.from('.pr-node', { scale: 0, duration: 0.5, ease: 'back.out(2.6)', stagger: 0.09, delay: 0.15 })
      gsap.from('.pr-card', { opacity: 0, x: document.dir === 'rtl' ? -18 : 18, filter: 'blur(6px)', duration: 0.55, ease: 'power3.out', stagger: 0.09, delay: 0.2, clearProps: 'filter,transform,opacity' })
      gsap.from('.pr-bar i', { scaleX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, delay: 0.5, transformOrigin: document.dir === 'rtl' ? '100% 50%' : '0 50%' })
    }, el)
    return () => ctx.revert()
  }, [])

  return <div className="view pr-view">
    <header className="pr-hero page-hero glass">
      <h1 className="h1">{p(path.title)}</h1>
      <p className="lead">{p(path.about)}</p>
      <div className="pr-meta">
        <span className="pr-due"><Icon name="flag" size={16} /><span>{t('deadline')}</span><b>{fmt(path.deadline)}</b><em className="num">{left} {t('daysLeft')}</em></span>
        <span className="pill">{t('mentor')}: {path.mentor}</span>
        <span className="pill">{t('reviewer')}: {p(path.reviewer)}</span>
        {path.platformUrl && <a className="pill info" href={path.platformUrl} target="_blank" rel="noreferrer">OpenProject <Icon name="external" size={12} /></a>}
      </div>
    </header>

    <ol ref={root} className="pr-rail" style={{ '--fill': fillTo }}>
      <i className="pr-track" aria-hidden /><i className="pr-fill" aria-hidden />
      {steps.map((s, i) => <li key={s.id} className={'pr-step' + (s.done ? ' done' : s.now ? ' now' : i > reached ? ' next' : '')}>
        <span className="pr-node" aria-hidden>{s.done ? <Icon name="check" size={18} /> : <b className="num">{s.n}</b>}</span>
        <i className="pr-elbow" aria-hidden />
        <article className="pr-card">
          <div className="pr-head">
            <span className="pr-eyebrow">{p({ ar: 'الأسبوع', en: 'Week' })} <b className="num">{s.n}</b>{s.now && <em className="pr-here"><i />{p({ ar: 'أنت هنا', en: 'You are here' })}</em>}{s.done && <em className="pr-ok">{p({ ar: 'منجزة', en: 'Done' })}</em>}</span>
            <span className="pr-date num" dir="ltr"><Icon name="calendar" size={13} />{fmt(s.start)} – {fmt(s.end)}</span>
          </div>
          <h3 className="pr-title">{p(s.title)}</h3>
          <p className="pr-topics">{p(s.topics)}</p>
          {s.tot > 0 && <div className="pr-prog"><span className="pr-bar"><i style={{ '--v': s.ratio }} /></span><small className="num">{s.dn}/{s.tot}</small></div>}
          {(s.cs.length > 0 || s.task) && <div className="pr-foot">
            {s.cs.map(c => { const st = courseStats(c, store.state), ready = c.status === 'ready' || !!c.sections?.length
              return <a key={c.id} className={'pr-course' + (ready ? '' : ' soon')} href={'#course-' + c.id}><Icon name={ready ? 'courses' : 'clock'} size={13} />{p(c.title)}{ready && st.total > 0 && <span className="num">{st.done}/{st.total}</span>}</a> })}
            {s.task && <a className="pr-task" href={'#task-' + s.task}><Icon name="task" size={14} />{t('nav.task')}<Icon name="chevron" size={12} className="pr-chev" /></a>}
          </div>}
          {s.n === path.steps.length && <span className="pr-lock"><Icon name="lock" size={14} />{t('locked')}</span>}
        </article>
      </li>)}
      <li className="pr-step pr-end">
        <span className="pr-node" aria-hidden><Icon name="clock" size={18} /></span>
        <i className="pr-elbow" aria-hidden />
        <article className="pr-card pr-buffer"><span className="pr-eyebrow">{t('buffer')}</span><span className="pr-date num" dir="ltr"><Icon name="calendar" size={13} />{fmt(path.buffer.start)} – {fmt(path.buffer.end)}</span></article>
      </li>
    </ol>
  </div>
}
