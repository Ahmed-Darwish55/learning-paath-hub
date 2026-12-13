import { useT } from '../lib/i18n.jsx'
import { Reveal, Dur } from '../components/ui.jsx'
import { courseStats } from '../lib/progress.js'
import CourseCard from '../components/CourseCard.jsx'
import { Icon } from '../icons/index.jsx'
import LibraryCare from '../components/LibraryCare.jsx'

export default function Courses({ data, store }) {
  const { t, p } = useT()
  const list = data.hub.courses.map(c => data.courses[c.id] && { ...c, ...data.courses[c.id] }).filter(Boolean)
  const steps = data.hub.path.steps, seen = new Set()
  const mine = list.filter(c => c.generated)
  mine.forEach(c => seen.add(c.id))
  const groups = []
  if (mine.length) groups.push({ key: '_mine', label: p({ ar: 'مقرراتي من Udemy', en: 'My Udemy courses' }), items: mine })
  steps.forEach(st => { const items = (st.courses || []).map(id => list.find(c => c.id === id)).filter(c => c && !seen.has(c.id) && seen.add(c.id)); if (items.length) groups.push({ key: st.id, step: st, items }) })
  const rest = list.filter(c => !seen.has(c.id)); if (rest.length) groups.push({ key: '_', items: rest })
  const minutes = c => (c.sections || []).reduce((a, s) => a + s.lessons.reduce((b, l) => b + (l.min || 0), 0), 0)
  return <div className="view">
    <h1 className="h1">{t('nav.courses')}</h1>
    <LibraryCare store={store} />
    {/* grouped: my imported courses first, then one label per path step */}
    {groups.map(g => <section key={g.key} className="cc-group">
      <div className="sec-label"><i className="dot" />{g.step ? <>{p({ ar: 'الخطوة', en: 'Step' })} <span className="num">{g.step.n}</span> · {p(g.step.title)}</> : g.label || t('nav.courses')}</div>
      <Reveal className="ccard-grid">
        {g.items.map(c => {
          const s = courseStats(c, store.state), ready = c.status === 'ready', m = minutes(c)
          const badge = ready ? (s.ratio >= 1 ? <><Icon name="check" size={12} />{p({ ar: 'أنهيته', en: 'Finished' })}</> : s.done > 0 ? p({ ar: 'جارٍ التعلّم', en: 'In progress' }) : t('ready')) : c.status === 'session' ? t('session') : t('soon')
          return <CourseCard key={c.id} id={c.id} href={'#course-' + c.id} image={c.image} title={p(c.title)} soon={!ready}
            sub={[c.instructor, c.provider].filter(Boolean).join(' · ')}
            badge={badge} badgeTone={ready ? (s.ratio >= 1 ? 'ok' : 'lime') : c.status === 'session' ? 'info' : 'gold'}
            corner={c.generated && c.lang !== 'ar' && c.auto ? 'EN' : null}
            meta={<>{c.scope && <span className="chip sm">{p(c.scope)}</span>}{m > 0 && m < 90 ? <Dur min={m} /> : (c.hours || m) ? <span className="ccard-h"><Icon name="clock" size={12} accent="none" /><b className="num">{c.hours || Math.round(m / 6) / 10}</b> {t('hours')}</span> : null}</>}
            ratio={ready ? s.ratio : null} done={s.done} total={s.total} />
        })}
      </Reveal>
    </section>)}
  </div>
}
