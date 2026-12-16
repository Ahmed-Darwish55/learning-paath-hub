/* Home in the Crystal look (iOS 27 Liquid Glass, approved mock-up 16 Dec): the home screen of an iPhone.
 * Every piece of the Contour home is here, re-cut as glass widgets: continue-learning (now with a live terminal
 * over contour art), today's activity as liquid levels (lessons, points, focus minutes + rank/metres), streak with
 * shields, days left (gauge chart), quiz average, next study session (countdown), Darwish AI, today's lessons,
 * the week's task, the journey map, the minutes-per-day chart, the motivation band, and the path itself as pages
 * of course "app icons", one page per week. Tapping an icon or the continue widget zooms the page open out of it. */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Loader from '../components/Loader.jsx'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Count, Callout, Notice } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Chart, { useChartTheme } from '../components/Chart.jsx'
import { minutesPerDay, daysGauge, minutesByDay, lessonsByDay } from '../lib/charts.js'
import { overall, nextLessons, daysLeft, currentStep, courseStats, quizAvg, resumeLesson, firstQuiz } from '../lib/progress.js'
import { today, daysBetween } from '../lib/store.js'
import { stepState } from '../components/shell/Sidebar.jsx'
import { JourneyMap } from '../scenes/index.js'
import { go } from '../lib/router.js'
import MotivationBand from '../components/motivation/Band.jsx'
import { dayStreak, weekDots, mo, todayXp, goalOf, totalXp, rankOf } from '../lib/xp.js'
import { spring, calm } from '../components/crystal/spring.js'
import { zoomTo } from '../components/crystal/zoom.js'
import { CourseCover } from '../components/CourseCard.jsx'

const ICONS = { linux: 'terminal', networks: 'network', docker: 'container', 'buddy-demo': 'group', postgresql: 'database', qgis: 'map', postgis: 'map', 'data-modelling': 'database', dashboards: 'dashboard', geoserver: 'globe', 'maps-apps-admin': 'map', 'office-apps': 'file', field: 'tablet', review: 'quiz', print: 'print', handover: 'briefcase', 'practice-case': 'trophy' }
const TERM = { linux: [['uname -o', 'GNU/Linux'], ['uname -r', '6.17.0-ubuntu'], ['ls /', 'bin  etc  home  usr  var']], networks: [['ip a', 'inet 10.0.0.12/24'], ['ping -c1 hub', '1 packets received']], docker: [['docker ps', 'CONTAINER ID   IMAGE'], ['docker run hello-world', 'Hello from Docker!']], postgresql: [['psql -c "select 1"', '?column? 1'], ['\\dt', 'public | parcels']] }
const contour = (cx, cy, n, h, s = 17) => {
  let p = ''
  for (let k = 1; k <= n; k++) { let d = ''; for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2, j = 1 + 0.16 * Math.sin(3 * t + k * 0.6 + h) + 0.07 * Math.sin(5 * t - k); d += (a ? 'L' : 'M') + (cx + Math.cos(t) * k * s * j * 1.3).toFixed(1) + ' ' + (cy + Math.sin(t) * k * s * j).toFixed(1) } p += `<path d="${d}Z"/>` }
  return p
}
const ART = contour(300, 90, 9, 0) + contour(60, 260, 7, 1)

/** A terminal that types the lesson's kind of commands, forever, gently. */
function LiveTerm({ cid }) {
  const ref = useRef()
  useEffect(() => {
    const body = ref.current; if (!body) return
    const script = TERM[cid] || TERM.linux
    if (calm()) { body.innerHTML = `<span class="p">$</span> ${script[0][0]}<br><span class="o">${script[0][1]}</span>`; return }
    let li = 0, alive = true, tm = 0
    const run = () => {
      if (!alive) return
      const [cmd, out] = script[li++ % script.length]
      const lines = body.innerHTML.split('<br>').slice(-4).join('<br>')
      body.innerHTML = (lines ? lines + '<br>' : '') + '<span class="p">$</span> <span class="ty"></span>'
      const ty = body.querySelector('.ty'); let i = 0
      const t = () => { if (!alive) return; if (i <= cmd.length) { ty.textContent = cmd.slice(0, i++) + '▍'; tm = setTimeout(t, 85) } else { ty.textContent = cmd; const o = document.createElement('span'); o.className = 'o'; o.textContent = out; body.append(document.createElement('br'), o); tm = setTimeout(run, 1700) } }
      t()
    }
    tm = setTimeout(run, 700)
    return () => { alive = false; clearTimeout(tm) }
  }, [cid])
  return <div className="cr-nt-body" ref={ref} />
}

/** Three glass tubes that fill with coloured liquid (a jelly overshoot on arrival). */
function Levels({ rows }) {
  const ref = useRef()
  const key = rows.map(r => r.v.toFixed(3)).join()
  useEffect(() => {
    const els = [...(ref.current?.querySelectorAll('.cr-liq') || [])]
    const from = els.map(e => +e.style.getPropertyValue('--p') || 0)
    const sp = spring({ from: 0, to: 1, k: 120, c: 9, on: x => els.forEach((e, i) => e.style.setProperty('--p', Math.max(0, from[i] + (rows[i].v - from[i]) * x))) })
    return () => sp.stop()
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="cr-levels" ref={ref}>
    {rows.map(r => <a key={r.k} className="cr-lv" href={r.href} style={{ '--c1': r.c1, '--c2': r.c2 }}>
      <span className="cr-lv-l">{r.label}</span>
      <span className="cr-tube" role="meter" aria-valuemin={0} aria-valuemax={r.max} aria-valuenow={r.now} aria-label={r.label}><span className="cr-liq"><i /><i /><i /></span></span>
      <b className="num">{r.now}<small>/{r.max}{r.unit ? ' ' + r.unit : ''}</small></b>
    </a>)}
  </div>
}

function AppIcon({ c, st, href, icon, title, sub, badge, locked }) {
  const ref = useRef()
  return <a ref={ref} href={href} className={'cr-app' + (locked ? ' locked' : '')} onClick={e => { e.preventDefault(); zoomTo(ref.current.querySelector('.cr-icon'), href, { art: ref.current.querySelector('.cr-icon-art') }) }}>
    <span className="cr-iconwrap">
      <span className="cr-icon">
        <span className="cr-icon-art"><CourseCover id={c?.id || href} image={c?.image} title={title} icon={icon} /></span>
        <span className="cr-icon-lay"><Icon name={icon} size={30} /></span>
      </span>
      {badge != null && <span className="cr-badge num">{badge}</span>}
      {locked && <span className="cr-lockpin"><Icon name="lock" size={13} /></span>}
    </span>
    <b dir="auto">{title}</b>
    {sub && <small>{sub}</small>}
  </a>
}

function Pages({ data, st, step }) {
  const { t, p } = useT()
  const { hub, courses } = data
  const box = useRef()
  const [at, setAt] = useState(Math.max(0, step.n - 1))
  useEffect(() => { const el = box.current; if (!el) return; el.scrollLeft = (document.dir === 'rtl' ? -1 : 1) * at * el.clientWidth }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = e => setAt(Math.round(Math.abs(e.currentTarget.scrollLeft) / Math.max(1, e.currentTarget.clientWidth)))
  const goPage = i => box.current?.scrollTo({ left: (document.dir === 'rtl' ? -1 : 1) * i * box.current.clientWidth, behavior: calm() ? 'auto' : 'smooth' })
  return <>
    <div className="cr-pages" ref={box} onScroll={onScroll}>
      {hub.path.steps.map(s => {
        const state = stepState(s, step, st, courses)
        const task = data.tasks?.find(x => x.id === s.task)
        return <section key={s.id} className="cr-pg" aria-label={p({ ar: `الأسبوع ${s.n}`, en: `Week ${s.n}` })}>
          <a className={'cr-pg-h cr-glass cr-lg ' + state} href={'#week-' + s.n}>{state === 'locked' && <Icon name="lock" size={13} />}{state === 'done' && <Icon name="check" size={13} />}{p({ ar: `الأسبوع ${s.n}`, en: `Week ${s.n}` })} · {p(s.title)}</a>
          <div className="cr-icons">
            {(s.courses || []).map(id => courses[id]).filter(Boolean).map(c => {
              const cs = courseStats(c, st), ready = c.status === 'ready'
              return <AppIcon key={c.id} c={c} st={st} href={'#course-' + c.id} icon={c.icon && c.icon !== 'people' ? c.icon : ICONS[c.id] || 'courses'} title={p(c.title)}
                sub={ready ? `${cs.done}/${cs.total}` : c.status === 'session' ? t('session') : t('soon')}
                badge={ready && cs.total - cs.done > 0 && state === 'current' ? cs.total - cs.done : null} locked={state === 'locked'} />
            })}
            {task && <AppIcon c={{ id: 'task-' + s.id }} href={'#task-' + s.task} icon="task" title={t('nav.task')} sub={`${task.items.filter(i => st.tasks?.[i.id]).length}/${task.items.length}`} locked={state === 'locked'} />}
          </div>
        </section>
      })}
    </div>
    <div className="cr-pdots-wrap"><div className="cr-pdots cr-glass cr-lg" role="tablist" aria-label={p({ ar: 'أسابيع المسار', en: 'Path weeks' })}>
      {hub.path.steps.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={i === at} className={i === at ? 'on' : ''} onClick={() => goPage(i)} aria-label={p({ ar: `الأسبوع ${s.n}`, en: `Week ${s.n}` })} />)}
    </div></div>
  </>
}

export default function HomeCrystal({ data, store, NextSession }) {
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
  const optMinutes = useMemo(() => minutesPerDay(data, st, { tokens, lang, start: hub.path.start, today: now, target: 45, compact: true }), [data, st, tokens, lang, now])
  const optGauge = useMemo(() => daysGauge(left, total, { tokens, lang }), [left, total, tokens, lang])
  const states = Object.fromEntries(hub.path.steps.map(s => [s.id, stepState(s, step, st, courses)]))
  const first = p(hub.owner.name).split(' ')[0]
  const hr = new Date().getHours()
  const hello = hr < 12 ? p({ ar: 'صباح الخير', en: 'Good morning' }) : p({ ar: 'مساء الخير', en: 'Good evening' })
  const sk = dayStreak(st), wk = weekDots(st, lang)
  const res = resumeLesson(data, st)
  const fq = firstQuiz(data, st)
  const todayMin = minutesByDay(data, st)[now] || 0
  const todayLessons = lessonsByDay(st)[now] || 0
  const goal = goalOf(st), pts = todayXp(st), rk = rankOf(totalXp(st))
  const task = data.tasks?.find(x => x.id === step.task)
  const taskDone = task ? task.items.filter(i => st.tasks[i.id]).length : 0
  const nowRef = useRef()
  const dateLine = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const openResume = e => { e.preventDefault(); zoomTo(nowRef.current, `#lesson-${res.c.id}-${res.l.id}`) }
  return <Reveal className="view cr-home">
    <header className="cr-hello">
      <div className="cr-date">{dateLine} · {p({ ar: `الأسبوع ${step.n} من ${hub.path.steps.length}`, en: `Week ${step.n} of ${hub.path.steps.length}` })} · {p({ ar: `بقي ${left} يومًا`, en: `${left} days left` })}</div>
      <h1 className="cr-title">{hello}{p({ ar: '، ', en: ', ' })}{first}</h1>
      <p className="cr-sub">{p({ ar: 'أنت في: ', en: 'You are on: ' })}<b>{p(step.title)}</b></p>
    </header>

    <section className="cr-widgets">
      {res && <a ref={nowRef} href={`#lesson-${res.c.id}-${res.l.id}`} onClick={openResume} className="cr-w cr-w-now cr-glass cr-lg">
        <span className="cr-nowart">
          <svg className="cr-ncont" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ART }} />
          {TERM[res.c.id] || res.c.id === 'linux'
            ? <span className="cr-nterm" aria-hidden="true"><span className="cr-nt-bar"><i /><i /><i /><span>learner@hub — bash</span></span><LiveTerm cid={res.c.id} /></span>
            : <span className="cr-nicon" aria-hidden="true"><Icon name={ICONS[res.c.id] || 'courses'} size={56} /></span>}
          <span className="cr-ntags"><span>{p({ ar: `القسم ${res.l.si + 1}`, en: `Section ${res.l.si + 1}` })}</span><span>{p({ ar: `الدرس ${res.i + 1} من ${res.n}`, en: `Lesson ${res.i + 1} of ${res.n}` })}</span>{res.l.min ? <span>{res.l.min} {t('minutes')}</span> : null}</span>
          <span className="cr-nmeta">
            <small>{res.fresh ? p({ ar: 'ابدأ رحلتك', en: 'Start your journey' }) : p({ ar: 'تابع من حيث توقفت', en: 'Continue where you left off' })}</small>
            <b>{p({ ar: res.l.ar, en: res.l.title })}</b>
            <small><bdi>{p(res.c.title)}</bdi> · <bdi>{p({ ar: `الدرس ${res.l.si + 1}.${res.l.li + 1}`, en: `Lesson ${res.l.si + 1}.${res.l.li + 1}` })}</bdi></small>
          </span>
        </span>
        <span className="cr-nowfoot">
          <span className="cr-bar" style={{ '--v': res.i / Math.max(1, res.n) }}><i /><small><span>{p({ ar: `${res.i} من ${res.n} درسًا`, en: `${res.i} of ${res.n} lessons` })}</span><span>{Math.round(res.i / Math.max(1, res.n) * 100)}%</span></small></span>
          <span className="cr-cta"><Icon name="play" size={16} />{p({ ar: 'تابع', en: 'Continue' })}</span>
        </span>
      </a>}

      <div className="cr-w cr-w-act cr-glass cr-lg">
        <div className="cr-k">{p({ ar: 'نشاطك اليوم', en: 'Today' })}<a className="cr-alt" href="#badges">⛰ {p({ ar: `رتبتك «${rk.cur.ar}» · ${totalXp(st)} م`, en: `${rk.cur.en} · ${totalXp(st)} m` })}</a></div>
        <Levels rows={[
          { k: 'l', label: p({ ar: 'الدروس', en: 'Lessons' }), now: todayLessons, max: 2, v: Math.min(1, todayLessons / 2), c1: '#ff8fb1', c2: '#ff2d55', href: '#courses' },
          { k: 'p', label: p({ ar: 'النقاط', en: 'Points' }), now: pts, max: goal, v: Math.min(1, pts / goal), c1: '#e4ff8a', c2: '#7fb800', href: '#badges' },
          { k: 'm', label: p({ ar: 'التركيز', en: 'Focus' }), now: todayMin, max: 45, unit: p({ ar: 'د', en: 'min' }), v: Math.min(1, todayMin / 45), c1: '#8fd8ff', c2: '#0a84ff', href: '#report' },
        ]} />
      </div>

      <a className="cr-w cr-w-s cr-glass cr-lg" href="#badges">
        <div className="cr-k"><Icon name="streak" size={15} />{t('streak')}<span className="cr-shield" title={p({ ar: 'دروع تحمي سلسلتك إن غبت يومًا', en: 'Shields protect your streak if you miss a day' })}><Icon name="shield" size={13} />{mo(st).shield ?? 1}</span></div>
        <div className="cr-big num"><Count to={sk} /><small>{p({ ar: 'أيام', en: 'days' })}</small></div>
        <div className="cr-week7">{wk.map(d => <i key={d.k} className={(d.on ? 'on' : '') + (d.shield ? ' sh' : '') + (d.today ? ' td' : '')} title={d.k} />)}</div>
      </a>
      <a className="cr-w cr-w-s cr-w-gauge cr-glass cr-lg" href="#plan">
        <div className="cr-k"><Icon name="calendar" size={15} />{t('daysLeft')}</div>
        <Chart option={optGauge} height={112} ariaLabel="days left" />
        <small className="cr-foot num" dir="ltr">{hub.path.deadline}</small>
      </a>
      {avg == null
        ? <a className="cr-w cr-w-s cr-glass cr-lg" href={fq?.href || '#courses'}><div className="cr-k"><Icon name="quiz" size={15} />{t('quizAvg')}</div><div className="cr-mid">{p({ ar: 'لا توجد اختبارات بعد', en: 'No quizzes yet' })}</div><small className="cr-foot cr-link">{p({ ar: 'ابدأ أول اختبار', en: 'Start first quiz' })} ‹</small></a>
        : <a className="cr-w cr-w-s cr-glass cr-lg" href="#report"><div className="cr-k"><Icon name="quiz" size={15} />{t('quizAvg')}</div><div className="cr-big num"><Count to={avg} /><small>%</small></div><span className="cr-mini-bar" style={{ '--v': avg / 100 }}><i /></span></a>}

      <div className="cr-w cr-w-m cr-w-next">{NextSession && <NextSession data={data} store={store} />}</div>

      <div className="cr-w cr-w-m cr-w-ai cr-glass cr-lg">
        <div className="cr-k"><span className="cr-bot" aria-hidden="true"><i /></span><span dir="ltr">Darwish AI</span></div>
        <p className="cr-ai-q">{p({ ar: 'اسألني عن أي شيء في درسك أو في المنصة.', en: 'Ask me anything about your lesson or the platform.' })}</p>
        <button type="button" className="cr-ask" onClick={() => window.dispatchEvent(new Event('hub:buddy'))}>
          <span>{p({ ar: 'مثلًا: ما الفرق بين cp و mv؟', en: 'e.g. what is the difference between cp and mv?' })}</span>
          <span className="cr-ask-go" aria-hidden="true"><Icon name="chevron" size={18} className="cr-up" /></span>
        </button>
      </div>

      <section className="cr-w cr-w-m cr-w-list cr-glass cr-lg">
        <div className="cr-k"><Icon name="clock" size={15} />{t('today')}<span className="cr-alt">{mins} {t('minutes')}</span></div>
        <div className="cr-rows">
          {next.map(({ c, l }, i) => <a key={c.id + l.id} className={'cr-row' + (i === 0 ? ' cur' : '')} href={`#lesson-${c.id}-${l.id}`}><span className="cr-st num">{l.si != null ? `${l.si + 1}.${l.li + 1}` : i + 1}</span><span className="cr-row-t"><b>{p({ ar: l.ar, en: l.title })}</b><small><bdi>{p(c.title)}</bdi> · <bdi>{l.min} {t('minutes')}</bdi></small></span></a>)}
          {next.length === 0 && <Callout kind="ok" title={t('done')}>{p({ ar: 'أنهيت كل الدروس المتاحة.', en: 'All available lessons are done.' })}</Callout>}
        </div>
      </section>

      <div className="cr-w cr-w-m cr-w-pair">
        <a className="cr-w cr-w-s cr-glass cr-lg" href={'#task-' + step.task}><div className="cr-k"><Icon name="task" size={15} />{t('nav.task')}</div><div className="cr-big num"><Count to={taskDone} /><small>/{task?.items.length || 0}</small></div><small className="cr-foot">{t('sb.taskSub')}</small></a>
        <a className="cr-w cr-w-s cr-glass cr-lg" href="#courses"><div className="cr-k"><Icon name="check" size={15} />{t('lessonsDone')}</div><div className="cr-big num"><Count to={all.done} /><small>/{all.total}</small></div><span className="cr-mini-bar" style={{ '--v': all.ratio }}><i /></span></a>
      </div>

      <section className="cr-w cr-w-wide cr-w-chart cr-glass cr-lg">
        <div className="cr-k"><Icon name="report" size={15} />{p({ ar: 'دقائق المذاكرة كل يوم', en: 'Minutes studied per day' })}<span className="cr-alt">{p({ ar: 'الهدف 45 دقيقة', en: 'Target 45 min' })}</span></div>
        <Chart option={optMinutes} height={200} ariaLabel="minutes per day" />
      </section>
    </section>

    <div className="cr-band"><MotivationBand data={data} store={store} /></div>

    <div className="cr-sec"><h2>{p({ ar: 'مسار التدريب', en: 'Training path' })}</h2><small>{p({ ar: 'اسحب لترى الأسابيع الأخرى', en: 'Swipe to see the other weeks' })}</small></div>
    <Pages data={data} st={st} step={step} />

    <section className="cr-w cr-w-journey cr-glass cr-lg">
      <div className="cr-k"><Icon name="path" size={15} />{p(hub.path.title)}<a className="cr-alt" href="#path">{p({ ar: 'المسار كاملًا', en: 'Whole path' })} ‹</a></div>
      <Suspense fallback={<Loader height={220} />}>
        <JourneyMap steps={hub.path.steps} states={states} current={step.id} progress={all.ratio} onPick={() => go('path')} />
      </Suspense>
    </section>
    <Notice id="noexam" kind="ok" title={t('noExam')}>{p(hub.path.about)}</Notice>
  </Reveal>
}
