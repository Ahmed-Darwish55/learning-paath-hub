import { dayStreak } from '../lib/xp.js'
import { useMemo } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring, Count, copyText, EmptyState } from '../components/ui.jsx'
import { ShareBloom } from '../components/liquid/Liquid.jsx'
import { Icon } from '../icons/index.jsx'
import Chart, { useChartTheme } from '../components/Chart.jsx'
import { sectionsStacked, activityCalendar, quizRadar, minutesPerDay, daysGauge, stepsTimeline, sectionRows, minutesByDay } from '../lib/charts.js'
import { overall, courseStats, daysLeft, currentStep, stepDone, isDone, doneKey, quizAvg, firstQuiz } from '../lib/progress.js'
import { today, streak, daysBetween } from '../lib/store.js'

/* Inline strings that are not in ui.json. Short, one language per line. */
const S = {
  owner: { ar: 'صاحب التقرير', en: 'Owner' },
  path: { ar: 'المسار', en: 'Path' },
  deadline: { ar: 'الموعد النهائي', en: 'Deadline' },
  generated: { ar: 'أُنشئ يوم', en: 'Generated' },
  overall: { ar: 'التقدّم الكلي', en: 'Overall progress' },
  of: { ar: 'من', en: 'of' },
  days: { ar: 'يوم', en: 'days' },
  elapsed: { ar: 'المُنجز من المسار', en: 'of the path elapsed' },
  noQuiz: { ar: 'لا توجد أسئلة بعد', en: 'No quiz yet' },
  sectionsChart: { ar: 'الدروس في كل قسم', en: 'Lessons per section' },
  sectionsHint: { ar: 'المكتمل مقابل المتبقي', en: 'Done versus remaining' },
  radarChart: { ar: 'أفضل نتيجة أسئلة لكل قسم', en: 'Best quiz score per section' },
  radarHint: { ar: 'نسبة مئوية من 100', en: 'Percent out of 100' },
  minutesChart: { ar: 'دقائق المذاكرة يوميًا', en: 'Minutes studied per day' },
  minutesHint: { ar: 'الخط المتقطع هو الهدف: 45 دقيقة', en: 'Dashed line is the target: 45 minutes' },
  gaugeChart: { ar: 'الأيام المتبقية', en: 'Days left' },
  gaugeHint: { ar: 'من بداية المسار حتى الموعد النهائي', en: 'From path start to deadline' },
  calendarChart: { ar: 'نشاطك يوم بيوم', en: 'Daily activity' },
  calendarHint: { ar: 'عدد الدروس التي أنهيتها كل يوم', en: 'Lessons finished each day' },
  timelineChart: { ar: 'خطوات المسار على الوقت', en: 'Path steps on the calendar' },
  timelineHint: { ar: 'الخط الذهبي هو اليوم', en: 'The gold line is today' },
  table: { ar: 'تفاصيل الكورس', en: 'Course details' },
  bestQuiz: { ar: 'أفضل نتيجة أسئلة', en: 'Best quiz' },
  minutesCol: { ar: 'الدقائق', en: 'Minutes' },
  total: { ar: 'الإجمالي', en: 'Total' },
  tasksTitle: { ar: 'حالة مهمة التسليم', en: 'Hand-in task status' },
  export: { ar: 'نسخة نصية للتقرير', en: 'Text version of the report' },
  exportHint: { ar: 'Markdown جاهز. انسخه أو اطبعه.', en: 'Ready Markdown. Copy it or print it.' },
  print: { ar: 'اطبع', en: 'Print' },
  noData: { ar: 'لا يوجد كورس جاهز بعد.', en: 'No course is ready yet.' }
}

export default function Report({ data, store }) {
  const { t, p, lang } = useT()
  const tokens = useChartTheme()
  const { hub, courses } = data, st = store.state
  const all = overall(data, st), step = currentStep(hub.path, st, courses)
  const ready = Object.values(courses).filter(c => c.status === 'ready')
  const L = (ar, en) => (lang === 'ar' ? ar : en)
  const now = today()
  const left = daysLeft(hub.path.deadline)
  const totalDays = Math.max(1, daysBetween(hub.path.start, hub.path.deadline))
  const qa = quizAvg(st)
  const fq = firstQuiz(data, st)
  const stk = dayStreak(st)
  const minutes = minutesByDay(data, st)
  const totalMin = Object.values(minutes).reduce((a, b) => a + b, 0)
  const task = data.tasks.find(x => x.id === step.task)
  const main = ready[0]

  /* ---------------- markdown export (unchanged behaviour) ---------------- */
  const lines = []
  lines.push(`# ${L('تقرير تقدّم', 'Progress report')}: ${p(hub.path.title)}`)
  lines.push(`${p(hub.owner.name)} · ${now}`)
  lines.push('')
  lines.push(`- ${L('التقدّم الكلي', 'Overall')}: ${Math.round(all.ratio * 100)}% (${all.done}/${all.total})`)
  lines.push(`- ${L('الخطوة الحالية', 'Current step')}: ${step.n} – ${p(step.title)}`)
  lines.push(`- ${L('الموعد النهائي', 'Deadline')}: ${hub.path.deadline} (${left} ${t('daysLeft')})`)
  lines.push(`- ${L('أيام متتالية', 'Streak')}: ${stk}`)
  ready.forEach(c => {
    const s = courseStats(c, st)
    lines.push('', `## ${p(c.title)} — ${s.done}/${s.total}`)
    c.sections.forEach(sec => {
      const q = st.quiz[c.id + '-' + sec.id]
      lines.push(`### ${p(sec.title)}${q ? ` · ${L('الأسئلة', 'quiz')} ${q.best}/${q.total}` : ''}`)
      sec.lessons.forEach(l => { const k = doneKey(c.id, l.id); lines.push(`- [${isDone(st, c.id, l.id) ? 'x' : ' '}] ${p({ ar: l.ar, en: l.title })}${st.done[k] ? ` (${st.done[k]})` : ''}${st.notes[k] ? `\n  > ${st.notes[k].replace(/\n/g, ' ')}` : ''}`) })
    })
  })
  if (task) { lines.push('', `## ${p(task.title)}`); task.items.forEach(i => lines.push(`- [${st.tasks[i.id] ? 'x' : ' '}] ${p(i.title)}`)) }
  lines.push('', `---`, L('أُنشئ بـ Learning Hub: كل المحتوى في ملفات JSON، ويمكن للفريق كله استخدامه مع كورساته.', 'Made with Learning Hub: all content is JSON, so any team can reuse it with their own courses.'))
  const text = lines.join('\n')

  /* ---------------- chart options (memoised per theme/lang/state) ---------------- */
  const ctx = { tokens, lang }
  const doneIds = hub.path.steps.filter(s => stepDone(s, st, courses)).map(s => s.id)
  const optSections = useMemo(() => (main ? sectionsStacked(main, st, ctx) : null), [main, st, tokens, lang])
  const optRadar = useMemo(() => (main ? quizRadar(main, st, ctx) : null), [main, st, tokens, lang])
  const optMinutes = useMemo(() => minutesPerDay(data, st, { ...ctx, start: hub.path.start, today: now, target: 45 }), [data, st, tokens, lang, now])
  const optGauge = useMemo(() => daysGauge(left, totalDays, ctx), [left, totalDays, tokens, lang])
  const optCalendar = useMemo(() => activityCalendar(st, hub.path.start, hub.path.deadline, ctx), [st, hub, tokens, lang])
  const optSteps = useMemo(() => stepsTimeline(hub.path.steps, now, { ...ctx, doneIds, currentId: step.id }), [hub, now, tokens, lang, doneIds.join(','), step.id])

  const card = { breakInside: 'avoid', pageBreakInside: 'avoid' }
  const Head = ({ title, hint }) => (
    <div className="sec-h"><div className="stack" style={{ gap: 2 }}><h2 className="h2" style={{ fontSize: 'var(--fs-lg)' }}>{title}</h2>{hint && <span className="muted">{hint}</span>}</div></div>
  )

  return <Reveal className="view">
    {/* ---- header ---- */}
    <div className="card rep-head" style={{ ...card, alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      <Ring value={all.ratio} size={104} />
      <div className="stack" style={{ gap: 6, flex: '1 1 240px', minWidth: 0 }}>
        <h1 className="h1" style={{ margin: 0 }}>{t('report')}</h1>
        <p className="muted" style={{ margin: 0 }}>{t('reportHint')}</p>
        <div className="row" style={{ gap: 8, marginTop: 6 }}>
          <span className="chip">{p(S.owner)}: <b>{p(hub.owner.name)}</b></span>
          <span className="chip">{p(S.path)}: <b>{p(hub.path.title)}</b></span>
          <span className="chip gold"><span className="num">{p(S.deadline)}: <b>{hub.path.deadline}</b></span></span>
          <span className="chip"><span className="num">{p(S.generated)}: <b>{now}</b></span></span>
        </div>
        <nav className="row rep-more" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }} aria-label={p({ ar: 'صفحات المتابعة', en: 'Tracking pages' })}>
          <a className="btn sm ghost" href="#skills"><Icon name="dashboard" size={15} />{p({ ar: 'خريطة المهارات', en: 'Skills map' })}</a>
          <a className="btn sm ghost" href="#badges"><Icon name="flag" size={15} />{p({ ar: 'الأوسمة', en: 'Badges' })}</a>
          <a className="btn sm ghost" href="#league"><Icon name="trophy" size={15} />{p({ ar: 'دوري الأسبوع', en: 'Weekly league' })}</a>
          <a className="btn sm ghost" href="#cert"><Icon name="trophy" size={15} />{p({ ar: 'الشهادة', en: 'Certificate' })}</a>
        </nav>
      </div>
      <div className="row noprint report-share" style={{ gap: 8 }}>
        <ShareBloom label={t('share')} closeLabel={t('close')} icon="external" color="info" items={[{ icon: 'copy', label: t('copy'), onSelect: () => copyText(text), done: t('copied') }, { icon: 'print', label: p(S.print), onSelect: () => { window.print(); return false } }]} />
      </div>
    </div>

    {/* ---- KPI row ---- */}
    <div className="grid12 kpis">
      <div className="kpi card col-3" style={card}>
        <span className="l">{t('daysLeft')}</span>
        <span className="v"><Count to={left} /></span>
        <div style={{ height: 6, borderRadius: 999, background: 'var(--line-soft)', overflow: 'hidden' }}>
          <i style={{ display: 'block', height: '100%', width: `${Math.round((1 - left / totalDays) * 100)}%`, background: 'var(--accent)', borderRadius: 999 }} />
        </div>
        <span className="muted num">{Math.round((1 - left / totalDays) * 100)}% {p(S.elapsed)}</span>
      </div>
      <div className="kpi card col-3" style={card}>
        <span className="l">{t('lessonsDone')}</span>
        <span className="v"><Count to={all.done} /><span className="muted" style={{ fontSize: 'var(--fs-md)' }}> / {all.total}</span></span>
        <span className="muted num">{Math.round(all.ratio * 100)}% · {totalMin} {t('minutes')}</span>
      </div>
      <div className="kpi card col-3" style={card}>
        <span className="l">{t('quizAvg')}</span>
        {qa == null
          ? <><span className="kpi-empty-t"><b>{p(S.noQuiz)}</b><small className="muted">{p({ ar: 'حُلّ أول اختبار كي يظهر هنا.', en: 'Take a quiz to fill this in.' })}</small></span>
              <a className="kpi-cta" href={fq?.href || '#courses'}>{p({ ar: 'ابدأ أول اختبار', en: 'Start first quiz' })}<Icon name="chevron" size={14} className="ic-flip" /></a></>
          : <><span className="v"><Count to={qa} suffix="%" /></span><span className="muted">{`${Object.keys(st.quiz).length} ${t('sections')}`}</span></>}
      </div>
      <div className="kpi card col-3" style={card}>
        <span className="l">{t('streak')}</span>
        <span className="v"><Count to={stk} /></span>
        <span className="muted">{p(S.days)}</span>
      </div>
    </div>

    {/* ---- charts grid ---- */}
    <div className="grid12">
      <div className="card col-6" style={card}>
        <Head title={p(S.sectionsChart)} hint={main ? `${p(main.title)} · ${p(S.sectionsHint)}` : p(S.noData)} />
        {optSections && <Chart option={optSections} height={240} ariaLabel={p(S.sectionsChart)} />}
      </div>
      <div className="card col-6" style={card}>
        <Head title={p(S.radarChart)} hint={p(S.radarHint)} />
        {qa == null
          ? <EmptyState icon="quiz" title={p({ ar: 'يمتلئ هذا الرسم من نتائج الاختبارات', en: 'This chart fills from your quiz results' })} lines={[p({ ar: 'لكل قسم اختبار قصير.', en: 'Every section has a short quiz.' }), p({ ar: 'ستظهر نتيجتك هنا في صورة رسم.', en: 'Your score shows up here as a shape.' })]} href={fq?.href} cta={p({ ar: 'ابدأ أول اختبار', en: 'Start first quiz' })} />
          : optRadar && <Chart option={optRadar} height={240} ariaLabel={p(S.radarChart)} />}
      </div>
      <div className="card col-8" style={card}>
        <Head title={p(S.minutesChart)} hint={p(S.minutesHint)} />
        <Chart option={optMinutes} height={240} ariaLabel={p(S.minutesChart)} />
      </div>
      <div className="card col-4" style={card}>
        <Head title={p(S.gaugeChart)} hint={p(S.gaugeHint)} />
        <Chart option={optGauge} height={240} ariaLabel={`${left} / ${totalDays} ${p(S.days)}`} />
      </div>
      <div className="card col-12" style={card}>
        <Head title={p(S.calendarChart)} hint={p(S.calendarHint)} />
        <Chart option={optCalendar} height={200} ariaLabel={p(S.calendarChart)} />
      </div>
      <div className="card col-12" style={card}>
        <Head title={p(S.timelineChart)} hint={p(S.timelineHint)} />
        <Chart option={optSteps} height={Math.max(220, hub.path.steps.length * 34 + 60)} ariaLabel={p(S.timelineChart)} />
      </div>
    </div>

    {/* ---- per-course table ---- */}
    {ready.map(c => {
      const rows = sectionRows(c, st), s = courseStats(c, st)
      const cell = { padding: '10px 12px', borderBottom: '1px solid var(--line-soft)', textAlign: 'start', verticalAlign: 'middle' }
      const th = { ...cell, color: 'var(--muted)', fontSize: 'var(--fs-xs)', fontWeight: 600 }
      const tMin = rows.reduce((a, r) => a + r.min, 0), tMinDone = rows.reduce((a, r) => a + r.minDone, 0)
      return <div className="card" key={c.id} style={card}>
        <Head title={`${p(S.table)}: ${p(c.title)}`} hint={`${s.done} / ${s.total} ${t('lessons')}`} />
        <div className="well rep-table" tabIndex={0} role="region" aria-label={p({ ar: 'الجدول', en: 'Table' })} style={{ overflowX: 'auto', padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-sm)' }}>
            <thead><tr><th style={th}>{t('section')}</th><th style={th}>{t('done')}</th><th style={th}>{p(S.bestQuiz)}</th><th style={th}>{p(S.minutesCol)}</th></tr></thead>
            <tbody>
              {rows.map(r => <tr key={r.sec.id}>
                <td style={cell}>{p(r.sec.title)}</td>
                <td style={cell} className="num"><span className={'pill' + (r.done === r.total && r.total ? ' ok' : '')}>{r.done} / {r.total}</span></td>
                <td style={cell} className="num">{r.quiz == null ? <span className="muted">—</span> : <span className={'pill' + (r.quiz >= 80 ? ' ok' : r.quiz >= 50 ? ' gold' : '')}>{r.quiz}%</span>}</td>
                <td style={cell} className="num">{r.minDone} / {r.min}</td>
              </tr>)}
            </tbody>
            <tfoot><tr>
              <td style={{ ...cell, borderBottom: 0, fontWeight: 700 }}>{p(S.total)}</td>
              <td style={{ ...cell, borderBottom: 0, fontWeight: 700 }} className="num">{s.done} / {s.total}</td>
              <td style={{ ...cell, borderBottom: 0, fontWeight: 700 }} className="num">{qa == null ? '—' : qa + '%'}</td>
              <td style={{ ...cell, borderBottom: 0, fontWeight: 700 }} className="num">{tMinDone} / {tMin}</td>
            </tr></tfoot>
          </table>
        </div>
      </div>
    })}

    {/* ---- task checklist state ---- */}
    {task && <div className="card" style={card}>
      <Head title={p(S.tasksTitle)} hint={`${p(task.title)} · ${task.items.filter(i => st.tasks[i.id]).length} / ${task.items.length}`} />
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {task.items.map(i => <li key={i.id} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <span className={'pill' + (st.tasks[i.id] ? ' ok' : '')} style={{ minWidth: 28, justifyContent: 'center' }}>{st.tasks[i.id] ? '✓' : '○'}</span>
          <span style={{ textDecoration: st.tasks[i.id] ? 'line-through' : 'none', color: st.tasks[i.id] ? 'var(--muted)' : 'var(--text)' }}>{p(i.title)}</span>
        </li>)}
      </ul>
    </div>}

    {/* ---- markdown export ---- */}
    <div className="card" style={card}>
      <div className="sec-h">
        <div className="stack" style={{ gap: 2 }}><h2 className="h2" style={{ fontSize: 'var(--fs-lg)' }}>{p(S.export)}</h2><span className="muted">{p(S.exportHint)}</span></div>
        <div className="row noprint report-share" style={{ gap: 8 }}>
          <ShareBloom label={t('share')} closeLabel={t('close')} icon="external" color="info" items={[{ icon: 'copy', label: t('copy'), onSelect: () => copyText(text), done: t('copied') }, { icon: 'print', label: p(S.print), onSelect: () => { window.print(); return false } }]} />
        </div>
      </div>
      <textarea
        readOnly value={text} aria-label={p(S.export)} rows={Math.min(28, lines.length + 1)}
        className="well"
        style={{ width: '100%', resize: 'vertical', whiteSpace: 'pre-wrap', direction: lang === 'ar' ? 'rtl' : 'ltr', textAlign: 'start', fontFamily: 'var(--font)', fontSize: 'var(--fs-sm)', lineHeight: 1.7, color: 'var(--text)', padding: 14 }}
      />
    </div>
  </Reveal>
}
