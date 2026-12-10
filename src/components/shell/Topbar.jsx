import { useEffect, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { Ring, Bar } from '../ui.jsx'
import { lessonsOf } from '../../lib/data.js'
import { isDone, doneKey, courseStats } from '../../lib/progress.js'

/** Slim sticky toolbar: breadcrumbs + context slot computed from the route. */
export default function Topbar({ data, store, route, onMenu, mobile }) {
  const { t, p } = useT()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { const f = () => setScrolled(scrollY > 8); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  const c = route.course && data.courses[route.course]
  const crumbs = [{ label: t('nav.home'), href: '#home' }]
  let slot = null
  if (route.view === 'courses') crumbs.push({ label: t('nav.courses') })
  if (c) {
    crumbs.push({ label: t('nav.courses'), href: '#courses' }, { label: p(c.title), href: '#course-' + c.id })
    const cs = courseStats(c, store.state)
    if (route.view === 'course') slot = <><span className="chip num">{cs.done}/{cs.total}</span><Ring value={cs.ratio} size={30} stroke={4} label="" /></>
    if (route.view === 'lesson') {
      const all = lessonsOf(c), i = all.findIndex(l => l.id === route.lesson), l = all[i]
      if (l) {
        crumbs.push({ label: p(l.section.title) })
        const done = isDone(store.state, c.id, l.id)
        slot = <>
          <span className="tb-prog"><span className="muted num">{t('lesson')} {l.li + 1} / {l.section.lessons.length}</span><Bar value={(i + 1) / all.length} /></span>
          <button type="button" className={'btn sm' + (done ? ' ok' : '')} onClick={() => store.toggleDone(doneKey(c.id, l.id))}><Icon name={done ? 'check-circle' : 'check'} size={18} />{done ? t('done') : t('markDone')}</button>
        </>
      }
    }
    if (route.view === 'quiz') { const sec = c.sections.find(s => s.id === route.section); if (sec) crumbs.push({ label: t('quiz') + ' · ' + p(sec.title) }); const q = store.state.quiz[c.id + '-' + route.section]; if (q) slot = <span className="chip gold num">{t('best')} {q.best}/{q.total}</span> }
  }
  if (['path', 'glossary', 'report', 'settings', 'task'].includes(route.view)) crumbs.push({ label: t('nav.' + route.view) })
  return <header className={'topbar glass-2' + (scrolled ? ' scrolled' : '')}>
    {mobile && <button type="button" className="ibtn" onClick={onMenu} aria-label="menu"><Icon name="menu" /></button>}
    <nav className="crumbs" aria-label="breadcrumb">{crumbs.map((x, i) => <span key={i} className={i === crumbs.length - 1 ? 'last' : ''}>{i > 0 && <Icon name="chevron" size={14} className="sep" />}{x.href && i < crumbs.length - 1 ? <a href={x.href}>{x.label}</a> : <span>{x.label}</span>}</span>)}</nav>
    <span className="spacer" />
    <div className="tb-slot">{slot}</div>
  </header>
}
