import { useT } from '../lib/i18n.jsx'
import { Reveal, Callout } from '../components/ui.jsx'
import { currentStep, stepDone, courseStats, daysLeft } from '../lib/progress.js'

export default function PathView({ data, store }) {
  const { t, p, lang } = useT()
  const { hub, courses } = data, path = hub.path
  const cur = currentStep(path, store.state, courses)
  const fmt = d => new Date(d + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' })
  return <Reveal className="view">
    <div className="stack"><h1 className="h1">{p(path.title)}</h1><p className="lead">{p(path.about)}</p>
      <div className="row"><span className="pill gold">{t('deadline')}: {fmt(path.deadline)} · {daysLeft(path.deadline)} {t('daysLeft')}</span><span className="pill">{t('mentor')}: {path.mentor}</span><span className="pill">{t('reviewer')}: {p(path.reviewer)}</span>
        {path.platformUrl && <a className="pill info" href={path.platformUrl} target="_blank" rel="noreferrer">OpenProject ↗</a>}</div></div>
    <div className="tl">
      {path.steps.map(s => { const done = stepDone(s, store.state, courses), now = s.id === cur.id
        return <div key={s.id} className={'tl-item' + (done ? ' done' : now ? ' now' : '')}>
          <div className="tl-dot">{done ? '✓' : s.n}</div>
          <div className="card" style={{ gap: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}><h3>{p(s.title)}</h3><span className="pill ltr">{fmt(s.start)} – {fmt(s.end)}</span></div>
            <p className="muted">{p(s.topics)}</p>
            {s.courses.length > 0 && <div className="chips">{s.courses.map(id => courses[id]).filter(Boolean).map(c => { const st = courseStats(c, store.state); return <a key={c.id} className="pill ok" href={'#course-' + c.id} style={{ textDecoration: 'none' }}>{p(c.title)}{c.status === 'ready' && ` · ${st.done}/${st.total}`}</a> })}</div>}
            {s.task && <a href={'#task-' + s.task}>{t('nav.task')} ›</a>}
            {s.n === path.steps.length && <span className="muted">🔒 {t('locked')}</span>}
          </div>
        </div> })}
      <div className="tl-item"><div className="tl-dot">⏳</div><Callout kind="warn" title={t('buffer')}>{fmt(path.buffer.start)} – {fmt(path.buffer.end)}</Callout></div>
    </div>
  </Reveal>
}
