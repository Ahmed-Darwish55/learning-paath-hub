import { useT } from '../lib/i18n.jsx'
import { Suspense } from 'react'
import Loader from '../components/Loader.jsx'
import { Reveal, Ring, Callout, Notice } from '../components/ui.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { Icon } from '../icons/index.jsx'
import { heroFor } from '../scenes/index.js'
import { courseStats, isDone } from '../lib/progress.js'

export default function CourseView({ data, store, route }) {
  const { t, p } = useT()
  const c = data.courses[route.course]
  if (!c) return <p>404</p>
  const st = store.state, s = courseStats(c, st)
  return <div className="view">
    <div className="card course-head" style={{ flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      <Ring value={s.ratio} />
      <div className="stack" style={{ flex: 1, gap: 6 }}>
        <h1 className="h1">{p(c.title)}</h1>
        <div className="row"><span className="pill">{c.provider}</span>{c.instructor && <span className="pill">{c.instructor}</span>}<span className="pill gold">{p(c.scope)}</span>{c.hours != null && <span className="pill">{c.hours} {t('hours')}</span>}</div>
        {c.intro && <p className="lead">{p(c.intro)}</p>}
        {c.url && <div className="row"><LiquidButton size="sm" color="info" icon="external" label={t('openCourse')} href={c.url} target="_blank" revert={900} /></div>}
      </div>
    </div>
    {c.status !== 'ready' && <Notice id={'status-'+c.id} kind={c.status === 'session' ? 'info' : 'warn'} title={c.status === 'session' ? t('session') : t('soon')}>{p(c.scope)}</Notice>}
    {c.sections.map((sec, si) => { const done = sec.lessons.filter(l => isDone(st, c.id, l.id)).length
      const Hero = heroFor(sec.id)
      return <Reveal key={sec.id} className="stack section-block" k={sec.id}>
        {Hero && <Suspense fallback={<Loader height={200} />}><Hero /></Suspense>}
        <div className="sec-h"><div><span className="muted">{t('section')} {si + 1}</span><h2 className="h2">{p(sec.title)}</h2><p className="muted">{p(sec.summary)}</p></div>
          <div className="row"><span className="pill ok">{done}/{sec.lessons.length}</span>{sec.quiz?.length > 0 && <a className="btn sm ghost" href={`#quiz-${c.id}-${sec.id}`}>{t('quiz')} ({sec.quiz.length}){st.quiz[c.id + '-' + sec.id] ? ` · ${st.quiz[c.id + '-' + sec.id].best}/${sec.quiz.length}` : ''}</a>}</div></div>
        {sec.lessons.map((l, li) => <a key={l.id} className={'lrow' + (isDone(st, c.id, l.id) ? ' done' : '')} href={`#lesson-${c.id}-${l.id}`}>
          <span className={'chk' + (isDone(st, c.id, l.id) ? ' on' : '')}>{isDone(st, c.id, l.id) ? <Icon name="check" size={14} /> : li + 1}</span>
          <span className="t"><b>{si + 1}.{li + 1} {p({ ar: l.ar, en: l.title })}</b><small>{l.title}</small></span>
          <span className="row" style={{ gap: 6 }}>{l.bonus && <span className="pill gold">{t('bonus')}</span>}<span className="chip num">{l.min}′</span></span>
        </a>)}
      </Reveal> })}
  </div>
}
