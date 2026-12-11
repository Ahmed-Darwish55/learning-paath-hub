import { useT } from '../lib/i18n.jsx'
import { Reveal, Bar } from '../components/ui.jsx'
import { courseStats } from '../lib/progress.js'

export default function Courses({ data, store }) {
  const { t, p } = useT()
  const list = data.hub.courses.map(c => data.courses[c.id]).filter(Boolean)
  const steps = data.hub.path.steps, seen = new Set()
  const groups = steps.map(st => ({ key: st.id, step: st, items: (st.courses || []).map(id => data.courses[id]).filter(c => c && !seen.has(c.id) && seen.add(c.id)) })).filter(g => g.items.length)
  const rest = list.filter(c => !seen.has(c.id)); if (rest.length) groups.push({ key: '_', items: rest })
  return <div className="view">
    <h1 className="h1">{t('nav.courses')}</h1>
    {/* grouped by path step: a small section label per step, so 16 cards read as 7 clear chapters */}
    {groups.map(g => <section key={g.key} className="cc-group">
      <div className="sec-label"><i className="dot" />{g.step ? <>{p({ ar: 'الخطوة', en: 'Step' })} <span className="num">{g.step.n}</span> · {p(g.step.title)}</> : t('nav.courses')}</div>
      <Reveal className="grid">
        {g.items.map(c => { const s = courseStats(c, store.state)
          return <a key={c.id} className={'card link course-card' + (c.status === 'ready' ? ' is-ready' : ' is-soon')} href={'#course-' + c.id}>
            <div className="row cc-top"><span className={'pill' + (c.status === 'ready' ? ' ok' : c.status === 'session' ? ' info' : ' gold')}>{c.status === 'ready' ? t('ready') : c.status === 'session' ? t('session') : t('soon')}</span><small className="muted cc-meta">{c.provider}{c.hours != null && <> · <span className="num">{c.hours}</span> {t('hours')}</>}</small></div>
            <h3>{p(c.title)}</h3>
            <p className="muted cc-scope">{p(c.scope)}</p>
            {c.status === 'ready' && <div className="cc-prog"><Bar value={s.ratio} /><span className="muted num">{s.done}/{s.total} {t('lessons')}</span></div>}
          </a> })}
      </Reveal>
    </section>)}
  </div>
}
