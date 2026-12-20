/* Home in the «المبنى» look (mock-up «ابنِ مسارك», 18 Dec; made a real look 20 Dec).
 * The thesis: your 7-week path is a building you raise yourself. Finished weeks are solid floors, the current week
 * is lit and fills up course by course as you start each one, later weeks are blueprints, a crane waits on the next
 * floor. Click a floor (or its tag) to open that week. Around it: continue, days left,
 * points and rank, Darwish AI, the course shelf (each course is an illustrated world), the next study session,
 * minutes per day, the motivation band. Same data and functions as the other homes. */
import { useMemo } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Count, Notice } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Chart, { useChartTheme } from '../components/Chart.jsx'
import { minutesPerDay, minutesByDay } from '../lib/charts.js'
import { overall, daysLeft, currentStep, courseStats, resumeLesson, quizAvg, firstQuiz } from '../lib/progress.js'
import { today, daysBetween } from '../lib/store.js'
import MotivationBand from '../components/motivation/Band.jsx'
import { dayStreak, totalXp, rankOf, todayXp, goalOf } from '../lib/xp.js'
import { building, floor } from '../components/tower/iso.js'
import { floorsOf, initialsOf } from '../components/tower/floors.js'
import { cover } from '../components/tower/covers.js'
import { Ring } from '../components/tower/Chrome.jsx'
import { go } from '../lib/router.js'

const SHORT = [['الأنظمة والشبكات', 'Systems & networks'], ['قواعد البيانات و GIS', 'Databases & GIS'], ['البيانات المكانية', 'Spatial data'], ['خرائط الويب', 'Web maps'], ['الخرائط والتطبيقات', 'Maps & apps'], ['الميدان والتسليم', 'Field & handover'], ['المشروع الختامي', 'Final project']]
export const shortOf = (f, p) => { const x = SHORT[f.n - 1]; return x ? p({ ar: x[0], en: x[1] }) : p(f.s.title) }
const STATE = { done: { ar: 'مبني', en: 'Built' }, current: { ar: 'أنت هنا', en: 'You are here' }, todo: { ar: 'التالي', en: 'Next' }, locked: { ar: 'مخطط', en: 'Blueprint' } }

function Building({ floors, me, p, lang }) {
  const hr = new Date().getHours()
  const B = useMemo(() => building(floors, { me, hour: hr, tagRoom: 230, label: p({ ar: 'مبنى المسار: طابق لكل أسبوع', en: 'The path building: one floor per week' }) }), [floors, me, hr, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const open = e => { const g = e.target.closest?.('.i-floor'); if (g) go('week-' + g.dataset.n) }
  return <div className="tw-stage" onClick={open}>
    <div className="tw-stage-svg" dangerouslySetInnerHTML={{ __html: B.svg }} />
    {B.tags.map(({ f, px, py }) => <a key={f.n} className={'tw-ftag ' + f.state} href={'#week-' + f.n} style={{ left: px.toFixed(2) + '%', top: py.toFixed(2) + '%' }}
      onMouseEnter={() => document.querySelector(`.tw-iso .i-floor[data-n="${f.n}"]`)?.classList.add('hl')} onMouseLeave={() => document.querySelector(`.tw-iso .i-floor[data-n="${f.n}"]`)?.classList.remove('hl')}>
      <span className="n num">{f.state === 'done' ? <Icon name="check" size={14} /> : f.n}</span>
      <span className="tx"><b>{shortOf(f, p)}</b><small>{f.state === 'current' ? p({ ar: `أنت هنا · ${Math.round(f.ratio * 100)}%`, en: `You are here · ${Math.round(f.ratio * 100)}%` }) : p(STATE[f.state])}</small></span>
    </a>)}
  </div>
}

export default function HomeTower({ data, store, NextSession }) {
  const { t, p, lang } = useT()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st)
  const step = currentStep(hub.path, st, courses)
  const floors = useMemo(() => floorsOf(data, st), [data, st])
  const cur = floors.find(f => f.state === 'current') || floors.find(f => f.s.id === step.id) || floors[0]
  const me = initialsOf(p(hub.owner.name))
  const first = p(hub.owner.name).split(' ')[0]
  const hr = new Date().getHours()
  const hello = hr < 12 ? p({ ar: 'صباح الخير', en: 'Good morning' }) : p({ ar: 'مساء الخير', en: 'Good evening' })
  const left = daysLeft(hub.path.deadline), total = daysBetween(hub.path.start, hub.path.deadline)
  const res = resumeLesson(data, st)
  const sk = dayStreak(st), xp = totalXp(st), rk = rankOf(xp), pts = todayXp(st), goal = goalOf(st)
  const avg = quizAvg(st), fq = firstQuiz(data, st)
  const tokens = useChartTheme()
  const now = today()
  const optMinutes = useMemo(() => minutesPerDay(data, st, { tokens, lang, start: hub.path.start, today: now, target: 45, compact: true }), [data, st, tokens, lang, now])
  const todayMin = minutesByDay(data, st)[now] || 0
  const dateLine = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const shelf = hub.courses.filter(c => !c.generated)
  const dial = total ? Math.max(0, Math.min(1, left / total)) : 0
  return <Reveal className="view tw-home">
    <section className="tw-hero">
      <div className="tw-stagewin tw-glass">
        <header className="tw-hello">
          <p className="tw-eye"><Icon name={hr >= 6 && hr < 18 ? 'sun' : 'moon'} size={16} /><Icon name="streak" size={16} />{p({ ar: `${sk} أيام متتالية`, en: `${sk}-day streak` })} · {dateLine}</p>
          <h1>{hello}{p({ ar: '، ', en: ', ' })}{first}.<br /><span>{p({ ar: 'مبناك يرتفع طابقًا كل أسبوع.', en: 'Your building rises a floor every week.' })}</span></h1>
          <p className="tw-lead">{p({ ar: `أكملتَ ${Math.round(cur.ratio * 100)}% من الطابق ${cur.n}: ${p(cur.s.title)}.`, en: `You have built ${Math.round(cur.ratio * 100)}% of floor ${cur.n}: ${p(cur.s.title)}.` })} {res && p({ ar: `أنهِ «${res.l.ar}» ليرتفع الطابق.`, en: `Finish “${res.l.title}” to raise it.` })}</p>
          <div className="tw-legend" aria-label={p({ ar: 'مفتاح المبنى', en: 'Legend' })}>
            <span><i className="lg-b" />{p({ ar: 'طابق مبني', en: 'Built floor' })}</span>
            <span><i className="lg-n" />{p({ ar: 'أنت هنا', en: 'You are here' })}</span>
            <span><i className="lg-p" />{p({ ar: 'مخطط قادم', en: 'Blueprint' })}</span>
          </div>
        </header>
        <Building floors={floors} me={me} p={p} lang={lang} />
        <ol className="tw-tower" aria-label={p({ ar: 'طوابق المسار', en: 'Path floors' })}>
          {[...floors].reverse().map((f, k) => <li key={f.n}><a className={'tw-tfloor ' + f.state} href={'#week-' + f.n}>
            <span className="tw-tfloor-art" dangerouslySetInnerHTML={{ __html: floor(f, floors.length - 1 - k, { mini: true, me }) }} />
            <span className="tw-tfloor-t"><small>{p({ ar: `الطابق ${f.n}`, en: `Floor ${f.n}` })} · {p(STATE[f.state])}</small><b>{p(f.s.title)}</b></span>
            <span className="tw-tfloor-p num">{f.state === 'locked' ? <Icon name="lock" size={16} /> : Math.round(f.ratio * 100) + '%'}</span>
          </a></li>)}
        </ol>
        <div className="tw-nowp tw-glass">
          <p className="tw-eye"><Icon name="dashboard" size={15} />{p({ ar: `ما بُني في الطابق ${cur.n}`, en: `Built on floor ${cur.n}` })}</p>
          <div className="tw-nowp-g">
            {cur.stats.map(({ c, done, total: tt }) => {
              const v = tt ? done / tt : 0, soon = !tt
              return <a key={c.id} className="tw-np" href={'#course-' + c.id} title={p(c.title)}>
                <span className="tx" dir="auto">{p(c.title)}</span>
                <b className="num">{soon ? (c.status === 'session' ? p({ ar: 'جلسة', en: 'Session' }) : t('soon')) : Math.round(v * 100) + '%'}</b>
                <span className={'tw-bar' + (v >= 1 ? ' ok' : '')}><i style={{ width: Math.round(v * 100) + '%' }} /></span>
              </a>
            })}
          </div>
        </div>
      </div>

      <aside className="tw-side">
        {res && <a className="tw-win tw-glass tw-cont" href={`#lesson-${res.c.id}-${res.l.id}`}>
          <span className="tw-cont-art" dangerouslySetInnerHTML={{ __html: cover(res.c.id) }} />
          <span className="tw-cont-t">
            <small className="tw-eye"><Icon name="play" size={14} />{res.fresh ? p({ ar: 'ابدأ رحلتك', en: 'Start your journey' }) : p({ ar: 'تابع من حيث توقفت', en: 'Continue where you left off' })}</small>
            <b>{p({ ar: res.l.ar, en: res.l.title })}</b>
            <small><bdi>{p(res.c.title)}</bdi> · <bdi>{p({ ar: `الدرس ${res.l.si + 1}.${res.l.li + 1}`, en: `Lesson ${res.l.si + 1}.${res.l.li + 1}` })}</bdi></small>
          </span>
          <span className="tw-bar"><i style={{ width: Math.round(res.i / Math.max(1, res.n) * 100) + '%' }} /></span>
          <span className="tw-cont-meta"><span>{p({ ar: `الدرس ${res.i + 1} من ${res.n}`, en: `Lesson ${res.i + 1} of ${res.n}` })}</span>{res.l.min ? <span>{res.l.min} {t('minutes')}</span> : null}</span>
          <span className="tw-btn pri"><Icon name="play" size={18} />{p({ ar: 'تابع الدرس', en: 'Continue lesson' })}</span>
        </a>}
        <div className="tw-kpis">
          <a className="tw-kpi tw-glass" href="#plan">
            <span className="tw-dial"><Ring v={dial} size={74} sw={6} cls="big" /><b className="num">{left}</b></span>
            <span className="l"><Icon name="calendar" size={15} />{p({ ar: 'يومًا حتى التسليم', en: 'days to hand-over' })}</span>
          </a>
          <a className="tw-kpi tw-glass" href="#badges">
            <span className="v num"><Count to={xp} /><small>{p({ ar: 'م', en: 'm' })}</small></span>
            <span className="l"><Icon name="trophy" size={15} />{p({ ar: `رتبتك «${rk.cur.ar}»`, en: rk.cur.en })}</span>
            <span className="tw-bar ember"><i style={{ width: Math.round(Math.min(1, pts / goal) * 100) + '%' }} /></span>
            <small className="tw-kpi-f num">{p({ ar: `اليوم ${pts} من ${goal}`, en: `Today ${pts} of ${goal}` })}</small>
          </a>
        </div>
        <div className="tw-win tw-glass tw-ask">
          <div className="tw-ask-h"><b dir="ltr">Darwish AI</b><span className="tw-chip"><Icon name="sparkle" size={14} />{p({ ar: 'يعرف درسك الحالي', en: 'Knows your lesson' })}</span></div>
          <button type="button" className="tw-ask-q" onClick={() => window.dispatchEvent(new Event('hub:buddy'))}>
            <Icon name="sparkle" size={18} /><span>{p({ ar: 'اسأل عن أي أمر أو فكرة في درسك…', en: 'Ask about any command or idea…' })}</span><i className="go"><Icon name="chevron" size={16} className="tw-up" /></i>
          </button>
        </div>
      </aside>
    </section>

    <section className="tw-win tw-glass tw-shelfwin">
      <div className="tw-sec-h"><div><h2>{p({ ar: 'رفّ المقررات', en: 'The course shelf' })}</h2><p>{p({ ar: 'كل مقرر عالم مرسوم خاص به. المقررات القادمة تُفتح مع طابقها.', en: 'Every course is its own illustrated world. Upcoming ones open with their floor.' })}</p></div>
        <a className="tw-btn gh sm" href="#courses">{p({ ar: 'كل المقررات', en: 'All courses' })}<Icon name="chevron" size={14} className="ic-flip" /></a></div>
      <div className="tw-shelf">
        {shelf.map(h => {
          const c = courses[h.id], cs = c ? courseStats(c, st) : { done: 0, total: 0 }, v = cs.total ? cs.done / cs.total : 0
          const fl = floors.findIndex(f => f.s.courses?.includes(h.id))
          const chip = h.status === 'ready' ? (v >= 1 ? <span className="tw-chip ok"><Icon name="check" size={13} />{p({ ar: 'مكتمل', en: 'Done' })}</span> : v > 0 ? <span className="tw-chip iv num">{Math.round(v * 100)}%</span> : <span className="tw-chip">{p({ ar: 'لم يبدأ', en: 'Not started' })}</span>)
            : h.status === 'session' ? <span className="tw-chip">{t('session')}</span> : <span className="tw-chip"><Icon name="lock" size={13} />{t('soon')}</span>
          return <a key={h.id} className={'tw-cv' + (h.status === 'ready' ? '' : ' soon')} href={'#course-' + h.id}>
            <span className="tw-cv-art" dangerouslySetInnerHTML={{ __html: cover(h.id) }} />
            <span className="tw-cv-st">{chip}</span>
            <span className="tw-cv-bd"><b dir="auto">{p(c?.title || h.title)}</b>
              <small>{fl >= 0 ? p({ ar: `الطابق ${fl + 1}`, en: `Floor ${fl + 1}` }) : p({ ar: 'مقرر إضافي', en: 'Extra course' })}{cs.total ? p({ ar: ` · ${cs.total} درسًا`, en: ` · ${cs.total} lessons` }) : ''}</small>
              {cs.total > 0 && <span className={'tw-bar' + (v >= 1 ? ' ok' : '')}><i style={{ width: Math.round(v * 100) + '%' }} /></span>}</span>
          </a>
        })}
      </div>
    </section>

    <section className="tw-duo">
      <div className="tw-duo-a">
        {NextSession && <NextSession data={data} store={store} />}
        <div className="tw-stats">
          <a className="tw-stat tw-glass" href="#courses"><b className="num"><Count to={all.done} /><small>/{all.total}</small></b><span>{t('lessonsDone')}</span></a>
          <a className="tw-stat tw-glass" href={avg == null ? (fq?.href || '#courses') : '#report'}><b className="num">{avg == null ? '—' : <><Count to={avg} /><small>%</small></>}</b><span>{t('quizAvg')}</span></a>
          <a className="tw-stat tw-glass" href="#report"><b className="num">{todayMin}<small>{p({ ar: 'د', en: 'min' })}</small></b><span>{p({ ar: 'مذاكرة اليوم', en: 'Studied today' })}</span></a>
        </div>
      </div>
      <section className="tw-win tw-glass tw-chartwin">
        <div className="tw-sec-h"><div><h2>{p({ ar: 'دقائق المذاكرة كل يوم', en: 'Minutes per day' })}</h2><p>{p({ ar: 'الهدف 45 دقيقة يوميًا', en: 'Target: 45 minutes a day' })}</p></div></div>
        <Chart option={optMinutes} height={210} ariaLabel="minutes per day" />
      </section>
    </section>

    <div className="tw-band"><MotivationBand data={data} store={store} /></div>
    <Notice id="noexam" kind="ok" title={t('noExam')}>{p(hub.path.about)}</Notice>
  </Reveal>
}
