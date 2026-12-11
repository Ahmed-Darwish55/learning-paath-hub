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
        return <a key={c.id} className={'card link course-card' + (c.status === 'ready' ? ' is-ready' : ' is-soon')} href={'#course-' + c.id}>
          <div className="row cc-top"><span className={'pill' + (c.status === 'ready' ? ' ok' : c.status === 'session' ? ' info' : ' gold')}>{c.status === 'ready' ? t('ready') : c.status === 'session' ? t('session') : t('soon')}</span>{step && <small className="muted cc-step">{t('steps')} <span className="num">{step.n}</span></small>}</div>
          <h3>{p(c.title)}</h3>
          <small className="muted cc-meta">{c.provider}{c.hours != null && <> · <span className="num">{c.hours}</span> {t('hours')}</>}</small>
          <p className="muted cc-scope">{p(c.scope)}</p>
          {c.status === 'ready' && <><Bar value={s.ratio} /><span className="muted">{s.done}/{s.total} {t('lessons')}</span></>}
        </a> })}
    </Reveal>
  </div>
}
