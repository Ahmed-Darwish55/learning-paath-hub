import { useT } from '../lib/i18n.jsx'
import { Reveal, Bar } from '../components/ui.jsx'
import { courseStats } from '../lib/progress.js'

export default function Courses({ data, store }) {
  const { t, p } = useT()
  const list = data.hub.courses.map(c => data.courses[c.id])
  return <div className="view">
    <h1 className="h1">{t('nav.courses')}</h1>
    <Reveal className="grid">
      {list.map(c => { const s = courseStats(c, store.state); const step = data.hub.path.steps.find(x => x.id === c.step)
        return <a key={c.id} className="card link" href={'#course-' + c.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}><span className="pill">{c.provider}</span><span className={'pill' + (c.status === 'ready' ? ' ok' : c.status === 'session' ? ' info' : ' gold')}>{c.status === 'ready' ? t('ready') : c.status === 'session' ? t('session') : t('soon')}</span></div>
          <h3>{p(c.title)}</h3>
          <p className="muted">{p(c.scope)}{c.hours != null && ` · ${c.hours} ${t('hours')}`}{step && ` · ${t('steps')} ${step.n}`}</p>
          {c.status === 'ready' && <><Bar value={s.ratio} /><span className="muted">{s.done}/{s.total} {t('lessons')}</span></>}
        </a> })}
    </Reveal>
  </div>
}
