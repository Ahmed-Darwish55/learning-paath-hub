import { Suspense, useEffect, useMemo, useState } from 'react'
import Loader from '../components/Loader.jsx'
import { nextSession, fmtTime, fmtDate, fmtDur, slotsOf } from '../lib/schedule.js'
import { flatAll, dueList } from '../lib/notebook.js'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Count, Ring, Bar, Callout, Notice } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Chart, { useChartTheme } from '../components/Chart.jsx'
import { minutesPerDay, daysGauge } from '../lib/charts.js'
import { overall, nextLessons, daysLeft, currentStep, courseStats, quizAvg, resumeLesson, firstQuiz } from '../lib/progress.js'
import { reduce } from '../lib/motion.js'
import { streak, today, daysBetween } from '../lib/store.js'
import { stepState } from '../components/shell/Sidebar.jsx'
import { JourneyMap } from '../scenes/index.js'
import { go } from '../lib/router.js'
import Topo, { isContour } from '../components/contour/Topo.jsx'
import { Card as CourseTile } from './Courses.jsx'
import CourseCard from '../components/CourseCard.jsx'
import { minutesByDay } from '../lib/charts.js'
import '../styles/courses.css'
import MotivationBand from '../components/motivation/Band.jsx'
import { dayStreak, weekDots, mo } from '../lib/xp.js'
import HomeCrystal from './HomeCrystal.jsx'
import HomeTower from './HomeTower.jsx'

function NextSession({ data, store }) {
  const { p, lang } = useT()
  const plan = store.state.plan
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const nx = plan && slotsOf(plan).length ? nextSession(plan, data.hub.path.deadline) : null
  const due = dueList(flatAll(data, store.state)).length
  if (!nx) return <a className="card link home-next home-next-empty" href="#plan"><span className="pl-way-ic"><Icon name="calendar" size={26} /></span><span className="t"><b>{p({ ar: 'أنشئ جدول مذاكرتك', en: 'Set up your study plan' })}</b><small className="muted">{p({ ar: 'اختر ساعاتك وأيامك، ودع الهاتف يذكّرك.', en: 'Pick your hours and days, and let your phone remind you.' })}</small></span><Icon name="chevron" size={18} className="ic-flip" /></a>
  const ms = Math.max(0, nx.start.getTime() - now), running = nx.start.getTime() <= now
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60
  return <section className="card home-next">
    <span className="pl-way-ic"><Icon name="bell" size={26} /></span>
    <span className="t"><b>{running ? p({ ar: 'جلسة المذاكرة جارية الآن', en: 'Your study session is on now' }) : p({ ar: 'جلسة المذاكرة التالية', en: 'Next study session' })}</b>
      <small className="muted">{fmtDate(nx.start, lang)} · <span className="num" dir="ltr">{fmtTime(nx.start, lang)}</span> · {fmtDur(nx.min, lang)}</small>
      <span className="row" style={{ gap: 6 }}><a className="chip" href="#plan"><Icon name="calendar" size={14} />{p({ ar: 'الجدول', en: 'Plan' })}</a>{due > 0 && <a className="chip bad" href="#notes"><Icon name="edit" size={14} />{due} {p({ ar: 'للمراجعة', en: 'to review' })}</a>}</span></span>
    {!running && <span className="cd" aria-label="countdown">{d > 0 && <span><b className="num">{d}</b><small>{p({ ar: 'يوم', en: 'd' })}</small></span>}<span><b className="num">{String(h).padStart(2, '0')}</b><small>{p({ ar: 'ساعة', en: 'h' })}</small></span><span><b className="num">{String(m).padStart(2, '0')}</b><small>{p({ ar: 'دقيقة', en: 'm' })}</small></span><span><b className="num">{String(sec).padStart(2, '0')}</b><small>{p({ ar: 'ثانية', en: 's' })}</small></span></span>}
  </section>
}

export default function Home(props) {
  // third look «كريستال» (iOS 27 Liquid Glass): the home screen of an iPhone, same data and widgets
  // fourth look «المبنى»: the path as a building you raise floor by floor
  if (props.store.state.design === 'tower') return <HomeTower {...props} NextSession={NextSession} />
  if (props.store.state.design === 'crystal') return <HomeCrystal {...props} NextSession={NextSession} />
  return isContour() ? <HomeContour {...props} /> : <HomeClassic {...props} />
}

/* Contour layout (approved v2 mock-up): same data, same widgets and the same motion (Reveal, Count, resume tilt,
 * NextSession countdown, charts); only the order and the surfaces change. Classic stays below for "go back". */
function HomeContour({ data, store }) {
  const { t, p, lang } = useT()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st)
  const step = currentStep(hub.path, st, courses)
  const next = nextLessons(data, st, 4)
  const mins = next.reduce((a, x) => a + (x.l.min || 0), 0)
  const avg = quizAvg(st)
  const left = daysLeft(hub.path.deadline), total = daysBetween(hub.path.start, hub.path.deadline)
  const tokens = useChartTheme()
  const now = today()
  const optMinutes = useMemo(() => minutesPerDay(data, st, { tokens, lang, start: hub.path.start, today: now, target: 45 }), [data, st, tokens, lang, now])
  const optGauge = useMemo(() => daysGauge(left, total, { tokens, lang }), [left, total, tokens, lang])
  const states = Object.fromEntries(hub.path.steps.map(s => [s.id, stepState(s, step, st, courses)]))
  const first = p(hub.owner.name).split(' ')[0]
  const hr = new Date().getHours()
  const hello = hr < 12 ? p({ ar: 'صباح الخير', en: 'Good morning' }) : p({ ar: 'مساء الخير', en: 'Good evening' })
  const sk = dayStreak(st)
  const res = resumeLesson(data, st)
  const fq = firstQuiz(data, st)
  const todayMin = minutesByDay(data, st)[now] || 0
  const task = data.tasks?.find(x => x.id === step.task)
  const taskDone = task ? task.items.filter(i => st.tasks[i.id]).length : 0
  const wk = weekDots(st, lang)
  const tilt = e => { if (reduce() || e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; e.currentTarget.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); e.currentTarget.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg') }
  const untilt = e => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg') }
  const weekCourses = step.courses.map(id => courses[id]).filter(Boolean)
  return <Reveal className="view ct-home">
    <section className="hero-glass glass ct-hero">
      <Topo w={1200} h={420} seed={3} />
      <div className="hero-txt">
        <span className="eyebrow"><Icon name="path" size={16} />{p(hub.path.title)}<span className="ct-eb-sub">· {p({ ar: `الأسبوع ${step.n} من ${hub.path.steps.length}`, en: `Week ${step.n} of ${hub.path.steps.length}` })}</span></span>
        <h1 className="h1 display">{hello}{p({ ar: '، ', en: ', ' })}{first}</h1>
        <p className="lead">{p({ ar: 'بقي على الموعد النهائي ', en: '' })}<b className="num">{left}</b>{p({ ar: ' يومًا. أنت في: ', en: ' days to the deadline. You are on: ' })}<b>{p(step.title)}</b></p>
        {res && <a className="resume" href={`#lesson-${res.c.id}-${res.l.id}`} onPointerMove={tilt} onPointerLeave={untilt}>
          <span className="resume-orb" style={{ '--r': res.i / Math.max(1, res.n) }} aria-hidden="true"><Icon name="play" size={24} /></span>
          <span className="resume-t">
            <small className="resume-eyebrow">{res.fresh ? p({ ar: 'ابدأ رحلتك', en: 'Start your journey' }) : p({ ar: 'تابع رحلتك', en: 'Continue your journey' })}</small>
            <b>{p({ ar: res.l.ar, en: res.l.title })}</b>
            <small className="resume-meta"><bdi>{p(res.c.title)}</bdi><i aria-hidden="true">·</i><bdi>{p({ ar: `الدرس ${res.l.si + 1}.${res.l.li + 1}`, en: `Lesson ${res.l.si + 1}.${res.l.li + 1}` })}</bdi><i aria-hidden="true">·</i><bdi>{p({ ar: `${res.i + 1} من ${res.n}`, en: `${res.i + 1} of ${res.n}` })}</bdi><i aria-hidden="true">·</i><bdi>{res.l.min} {t('minutes')}</bdi></small>
          </span>
          <span className="resume-go" aria-hidden="true"><Icon name="chevron" size={20} className="ic-flip" /></span>
          <i className="resume-shine" aria-hidden="true" />
        </a>}
        <a className="hero-link" href={'#task-' + step.task}><Icon name="task" size={16} />{p({ ar: 'مهمة هذه الخطوة', en: "This step's task" })}</a>
      </div>
      <div className="hero-map">
        <Suspense fallback={<Loader height={220} />}>
          <JourneyMap steps={hub.path.steps} states={states} current={step.id} progress={all.ratio} onPick={() => go('path')} />
        </Suspense>
        <span className="ct-here" aria-hidden="true"><i />{p({ ar: 'أنت هنا', en: 'You are here' })}</span>
      </div>
    </section>

    <div className="ct-row ct-row-a">
      <NextSession data={data} store={store} />
      <section className="card ct-streak">
        <span className="t"><small className="ct-k">{t('streak')}</small><span className="ct-v num"><Count to={sk} /><small> {p({ ar: 'أيام', en: 'days' })}</small></span>
          <span className="ct-week" aria-label={t('streak')}>{wk.map(d => <i key={d.k} className={(d.on ? 'on' : '') + (d.shield ? ' sh' : '') + (d.today ? ' td' : '')} title={d.shield ? p({ ar: 'حماه الدرع', en: 'Saved by a shield' }) : d.k}>{d.l}</i>)}</span></span>
        <span className="mo-shields" title={p({ ar: 'دروع تحمي سلسلتك إن غبت يومًا', en: 'Shields protect your streak if you miss a day' })}><Icon name="shield" size={16} /><b className="num">{mo(st).shield ?? 1}</b></span>
        <span className="ct-flame" aria-hidden="true"><Icon name="streak" size={26} /></span>
      </section>
    </div>

    <MotivationBand data={data} store={store} />

    <div className="ct-stats">
      <a className="card ct-stat" href="#courses"><small className="ct-k">{t('lessonsDone')}</small><span className="ct-v num"><Count to={all.done} /><small>/{all.total}</small></span><Bar value={all.ratio} /></a>
      {avg == null
        ? <a className="card ct-stat kpi-empty" href={fq?.href || '#courses'}><small className="ct-k">{t('quizAvg')}</small><span className="ct-v ct-v-sm">{p({ ar: 'لا توجد اختبارات بعد', en: 'No quizzes yet' })}</span><small className="muted">{p({ ar: 'ابدأ أول اختبار', en: 'Start first quiz' })} ‹</small></a>
        : <a className="card ct-stat" href="#report"><small className="ct-k">{t('quizAvg')}</small><span className="ct-v num"><Count to={avg} /><small>%</small></span><Bar value={avg / 100} /></a>}
      <a className="card ct-stat" href="#report"><small className="ct-k">{p({ ar: 'وقت التعلّم اليوم', en: 'Learning time today' })}</small><span className="ct-v num"><Count to={todayMin} /><small> {p({ ar: 'د', en: 'min' })}</small></span><small className="muted">{p({ ar: 'الهدف 45 دقيقة', en: 'Target 45 min' })}</small></a>
      <a className="card ct-stat" href={'#task-' + step.task}><small className="ct-k">{t('nav.task')}</small><span className="ct-v num"><Count to={taskDone} /><small>/{task?.items.length || 0}</small></span><small className="muted">{t('sb.taskSub')}</small></a>
    </div>

    <div className="ct-row ct-row-b">
      <section className="card">
        <div className="sec-h"><h2 className="h2"><Icon name="clock" />{t('today')}</h2><span className="chip gold num">{mins} {t('minutes')}</span></div>
        <div className="stack" style={{ gap: 8 }}>
          {next.map(({ c, l }, i) => <a key={c.id + l.id} className={'lrow' + (i === 0 ? ' ct-cur' : '')} href={`#lesson-${c.id}-${l.id}`}><span className="chk num">{l.si != null ? `${l.si + 1}.${l.li + 1}` : i + 1}</span><span className="t"><b>{p({ ar: l.ar, en: l.title })}</b><small><bdi>{p(c.title)}</bdi> · <bdi>{l.min} {t('minutes')}</bdi></small></span><Icon name="chevron" size={18} className="ic-flip" /></a>)}
          {next.length === 0 && <Callout kind="ok" title={t('done')}>{p({ ar: 'أنهيت كل الدروس المتاحة.', en: 'All available lessons are done.' })}</Callout>}
        </div>
      </section>
      <section className="card ct-gauge"><div className="sec-h"><h2 className="h2"><Icon name="calendar" />{t('daysLeft')}</h2></div><Chart option={optGauge} height={220} ariaLabel="days left" /><small className="muted">{t('deadline')} <span className="num" dir="ltr">{hub.path.deadline}</span></small></section>
    </div>

    <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="report" />{p({ ar: 'دقائق المذاكرة كل يوم', en: 'Minutes studied per day' })}</h2><span className="chip">{p({ ar: 'الهدف 45 دقيقة', en: 'Target 45 min' })}</span></div><Chart option={optMinutes} height={220} ariaLabel="minutes per day" /></section>

    <div className="sec-h ct-sec"><h2 className="h2">{p({ ar: 'مقررات الأسبوع', en: "This week's courses" })}</h2><a className="muted" href="#courses">{p({ ar: 'عرض المسار كاملًا', en: 'See the whole path' })} ‹</a></div>
    <div className="ccard-grid cg-grid">{weekCourses.map(c => <CourseTile key={c.id} c={c} st={st} />)}
      {step.task && <CourseCard id={'task-' + step.id} icon="task" href={'#task-' + step.task} title={t('nav.task')} sub={t('sb.taskSub')} className="cg-task"
        badge={<><Icon name="task" size={12} />{p({ ar: 'تسليم', en: 'Hand-in' })}</>} badgeTone="dark" ratio={task ? taskDone / Math.max(1, task.items.length) : null}
        meta={<span className="chip sm">{p({ ar: `مهمة الأسبوع ${step.n}`, en: `Week ${step.n} task` })}</span>} />}
    </div>
    <Notice id="noexam" kind="ok" title={t('noExam')}>{p(hub.path.about)}</Notice>
  </Reveal>
}

function HomeClassic({ data, store }) {
  const { t, p, lang } = useT()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st)
  const step = currentStep(hub.path, st, courses)
  const next = nextLessons(data, st, 5)
  const mins = next.reduce((a, x) => a + (x.l.min || 0), 0)
  const avg = quizAvg(st)
  const left = daysLeft(hub.path.deadline), total = daysBetween(hub.path.start, hub.path.deadline)
  const tokens = useChartTheme()
  const now = today()
  const optMinutes = useMemo(() => minutesPerDay(data, st, { tokens, lang, start: hub.path.start, today: now, target: 45 }), [data, st, tokens, lang, now])
  const optGauge = useMemo(() => daysGauge(left, total, { tokens, lang }), [left, total, tokens, lang])
  const states = Object.fromEntries(hub.path.steps.map(s => [s.id, stepState(s, step, st, courses)]))
  const first = p(hub.owner.name).split(' ')[0]
  const sk = dayStreak(st)
  const res = resumeLesson(data, st)
  const fq = firstQuiz(data, st)
  // light 3D: the resume button leans toward the pointer
  const tilt = e => { if (reduce() || e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; e.currentTarget.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); e.currentTarget.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg') }
  const untilt = e => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg') }
  return <Reveal className="view">
    <section className="hero-glass glass">
      <div className="hero-txt">
        <span className="eyebrow"><Icon name="path" size={16} />{p(hub.path.title)}</span>
        <h1 className="h1 display">{p({ ar: `مرحبًا ${first}`, en: `Hi ${first}` })}</h1>
        <p className="lead">{p({ ar: `أنت في الخطوة ${step.n} من ${hub.path.steps.length}: `, en: `You are on step ${step.n} of ${hub.path.steps.length}: ` })}<b>{p(step.title)}</b></p>
        {res && <a className="resume" href={`#lesson-${res.c.id}-${res.l.id}`} onPointerMove={tilt} onPointerLeave={untilt}>
          <span className="resume-orb" style={{ '--r': res.i / Math.max(1, res.n) }} aria-hidden="true"><Icon name="play" size={24} /></span>
          <span className="resume-t">
            <small className="resume-eyebrow">{res.fresh ? p({ ar: 'ابدأ رحلتك', en: 'Start your journey' }) : p({ ar: 'تابع من حيث توقفت', en: 'Continue where you left off' })}</small>
            <b>{p({ ar: res.l.ar, en: res.l.title })}</b>
            <small className="resume-meta"><bdi>{p(res.c.title)}</bdi><i aria-hidden="true">·</i><bdi>{p({ ar: `درس ${res.l.si + 1}.${res.l.li + 1}`, en: `Lesson ${res.l.si + 1}.${res.l.li + 1}` })}</bdi><i aria-hidden="true">·</i><bdi>{p({ ar: `${res.i + 1} من ${res.n} في الكورس`, en: `${res.i + 1} of ${res.n} in the course` })}</bdi><i aria-hidden="true">·</i><bdi>{res.l.min} {t('minutes')}</bdi></small>
          </span>
          <span className="resume-go" aria-hidden="true"><Icon name="chevron" size={20} className="ic-flip" /></span>
          <i className="resume-shine" aria-hidden="true" />
        </a>}
        <a className="hero-link" href={'#task-' + step.task}><Icon name="task" size={16} />{p({ ar: 'مهمة هذه الخطوة', en: "This step's task" })}</a>
      </div>
      <div className="hero-map">
        <Suspense fallback={<Loader height={220} />}>
          <JourneyMap steps={hub.path.steps} states={states} current={step.id} progress={all.ratio} onPick={() => go('path')} />
        </Suspense>
      </div>
    </section>

    <div className="sec-label"><i className="dot" />{p({ ar: 'اليوم', en: 'Today' })}</div>
    <NextSession data={data} store={store} />

    <div className="grid12">
      <section className="card col-7">
        <div className="sec-h"><h2 className="h2"><Icon name="clock" />{t('today')}</h2><span className="chip gold num">{mins} {t('minutes')}</span></div>
        <p className="muted">{t('todayHint')}</p>
        <div className="stack" style={{ gap: 8 }}>
          {next.map(({ c, l }, i) => <a key={c.id + l.id} className="lrow" href={`#lesson-${c.id}-${l.id}`}><span className="chk num">{i + 1}</span><span className="t"><b>{p({ ar: l.ar, en: l.title })}</b><small><bdi>{p(c.title)}</bdi> · <bdi>{l.min} {t('minutes')}</bdi></small></span><Icon name="chevron" size={18} className="ic-flip" /></a>)}
          {next.length === 0 && <Callout kind="ok" title={t('done')}>{p({ ar: 'أنهيت كل الدروس المتاحة.', en: 'All available lessons are done.' })}</Callout>}
        </div>
      </section>
      <section className="card col-5">
        <div className="sec-h"><h2 className="h2"><Icon name="flag" />{p(step.title)}</h2><span className="chip num ltr">{step.start.slice(5)} → {step.end.slice(5)}</span></div>
        <p className="muted">{p(step.topics)}</p>
        {step.courses.map(id => courses[id]).filter(Boolean).map(c => { const s = courseStats(c, st); return <a key={c.id} href={'#course-' + c.id} className="course-mini">
          <Ring value={s.ratio} size={44} stroke={5} label={c.status === 'ready' ? undefined : ''} />
          <span className="t"><b>{p(c.title)}</b><small>{c.status === 'ready' ? `${s.done}/${s.total} ${t('lessons')}` : c.status === 'session' ? t('session') : t('soon')}</small></span>
          <Icon name="chevron" size={18} className="ic-flip" /></a> })}
        <Notice id="noexam" kind="ok" title={t('noExam')}>{p(hub.path.about)}</Notice>
      </section>
    </div>

    <div className="sec-label"><i className="dot" />{p({ ar: 'تقدّمك', en: 'Your progress' })}</div>
    <div className="grid12 kpis">
      <div className="kpi glass col-3"><Icon name="calendar" /><span className="v"><Count to={left} /></span><span className="l">{t('daysLeft')} · {t('deadline')} {hub.path.deadline}</span><Bar value={1 - left / total} /></div>
      <div className="kpi glass col-3"><Icon name="check-circle" /><span className="v"><Count to={all.done} /><small className="muted"> / {all.total}</small></span><span className="l">{t('lessonsDone')}</span><Bar value={all.ratio} /></div>
      {avg == null
        ? <a className="kpi glass col-3 kpi-empty" href={fq?.href || '#courses'}><Icon name="quiz" /><span className="kpi-empty-t"><b>{p({ ar: 'لا توجد اختبارات بعد', en: 'No quizzes yet' })}</b><small>{p({ ar: 'حُلّ أول اختبار وسترى متوسطك هنا.', en: 'Take your first quiz to see your average here.' })}</small></span><span className="l">{t('quizAvg')}</span><span className="kpi-cta">{p({ ar: 'ابدأ أول اختبار', en: 'Start first quiz' })}<Icon name="chevron" size={14} className="ic-flip" /></span></a>
        : <div className="kpi glass col-3"><Icon name="quiz" /><span className="v"><Count to={avg} suffix="%" /></span><span className="l">{t('quizAvg')}</span><Bar value={avg / 100} /></div>}
      <div className="kpi glass col-3"><Icon name="streak" accent="gold" /><span className="v"><Count to={sk} /></span><span className="l">{t('streak')}</span><div className="dots-week">{[...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; const on = Object.values(st.done).includes(k); return <i key={i} className={on ? 'on' : ''} title={k} /> })}</div></div>
    </div>

    <div className="grid12">
      <section className="card col-8"><div className="sec-h"><h2 className="h2"><Icon name="report" />{p({ ar: 'دقائق المذاكرة كل يوم', en: 'Minutes studied per day' })}</h2><span className="chip">{p({ ar: 'الهدف 45 دقيقة', en: 'Target 45 min' })}</span></div><Chart option={optMinutes} height={220} ariaLabel="minutes per day" /></section>
      <section className="card col-4"><div className="sec-h"><h2 className="h2"><Icon name="calendar" />{t('daysLeft')}</h2></div><Chart option={optGauge} height={220} ariaLabel="days left" /></section>
    </div>
  </Reveal>
}
