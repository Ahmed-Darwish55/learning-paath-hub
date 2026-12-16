import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring, Bar, Count, toast, EmptyState } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Seg from '../components/Seg.jsx'
import Loader from '../components/Loader.jsx'
import Chart, { useChartTheme } from '../components/Chart.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { JellyPopover, useJelly } from '../components/JellyMenu.jsx'
import { Avatar } from './Account.jsx'
import { MODE, useAccount, account, teamMembers, teamSubmissions, review, setRole, listMessages, sendMessage, markRead } from '../lib/cloud.js'
import { useLive, sendTeam, BOT_IDS } from '../lib/live.js'
import { lessonsOf } from '../lib/data.js'
import { dayStreak, todayXp, weekXp } from '../lib/xp.js'
import { overall, currentStep, courseStats, quizAvg } from '../lib/progress.js'
import { streak, today, daysBetween } from '../lib/store.js'
import { download } from '../lib/notebook.js'
import { reduce } from '../lib/motion.js'
import { weeklyReport } from '../lib/weekly.js'
import { skillsOf, weakest, strongest } from '../lib/skills.js'
import { useSkillLabs, LEVEL } from './SkillsView.jsx'

const HUES = ['sky', 'lime', 'violet', 'amber', 'rose']
const labsDone = st => Object.values(st.lab || {}).reduce((a, l) => a + Object.keys(l.done || {}).length, 0)
const lastActive = st => Object.values(st.done || {}).sort().pop() || null

/** Where should someone be today? Each step's lessons are spread over that step's dates (from hub.json). */
export function expectedRatio(data) {
  const t = today(); let total = 0, due = 0
  for (const st of data.hub.path.steps) {
    const n = (st.courses || []).reduce((a, id) => a + (data.courses[id]?.sections || []).reduce((b, s) => b + s.lessons.length, 0), 0)
    total += n; if (!n) continue
    const span = Math.max(1, daysBetween(st.start, st.end)), gone = daysBetween(st.start, t)
    due += n * Math.min(1, Math.max(0, gone / span))
  }
  return total ? due / total : 0
}
export function memberStats(m, data) {
  const st = { done: {}, quiz: {}, ...m.state }
  const all = overall(data, st), exp = expectedRatio(data)
  const gap = Math.round((all.ratio - exp) * all.total)
  return { ...m, all, gap, status: gap <= -3 ? 'behind' : gap >= 5 ? 'ahead' : 'track', step: currentStep(data.hub.path, st, data.courses), quiz: quizAvg(st), labs: labsDone(st), streak: dayStreak(st), last: lastActive(st), wk: weekXp(st), today: todayXp(st) }
}

export default function TeamView({ data, store, route }) {
  const a = useAccount(); const { p } = useT()
  const [members, setMembers] = useState(null)
  const [subs, setSubs] = useState([])
  const [err, setErr] = useState(null)
  const manager = a.profile?.role === 'manager'
  const reload = () => {
    teamMembers(data, store.state).then(setMembers).catch(e => setErr(String(e.message || e)))
    if (manager) teamSubmissions().then(setSubs)
  }
  useEffect(() => { if (a.user) reload() }, [a.user, a.profile?.role])
  if (!a.user) return <Reveal className="view">
    <FeatureHero art="team" icon="group" eyebrow={p({ ar: 'الفريق', en: 'Team' })} title={p({ ar: 'سجّل الدخول أولًا لرؤية فريقك', en: 'Sign in to see your team' })} lead={p({ ar: 'يرى المدير تقدّم كل فرد والتسليمات، ويرى المتدرّب دفعته.', en: 'Managers see everyone’s progress and hand-ins; learners see their cohort.' })}>
      <LiquidButton color="lime" icon="user" label={p({ ar: 'تسجيل الدخول', en: 'Sign in' })} href="#account" />
    </FeatureHero>
  </Reveal>
  if (err) return <div className="view"><div className="callout bad"><Icon name="warning" size={20} /><div>{err}</div></div></div>
  if (!members) return <Loader label={p({ ar: 'جارٍ جلب الفريق', en: 'Loading team' })} />
  const stats = members.filter(m => m.role !== 'manager').map((m, i) => ({ ...memberStats(m, data), hue: m.hue || HUES[i % HUES.length] }))
  return manager ? <Manager managers={members.filter(m => m.role === 'manager')} data={data} stats={stats} subs={subs} reload={reload} /> : <Cohort data={data} stats={stats} me={a.profile} />
}

/* ======================================================================= manager */
function Manager({ data, stats, subs, reload, managers = [] }) {
  const { p, lang } = useT()
  const tokens = useChartTheme()
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const behind = stats.filter(s => s.status === 'behind'), pending = subs.filter(s => s.status === 'submitted')
  const avg = stats.length ? stats.reduce((a, s) => a + s.all.ratio, 0) / stats.length : 0
  const exp = expectedRatio(data)
  const shown = stats.filter(s => filter === 'all' || (filter === 'behind' ? s.status === 'behind' : s.status !== 'behind'))
  const names = Object.fromEntries(stats.map(s => [s.id, s]))
  const labs = useSkillLabs()
  // live: who is in the hub right now, and on which page (presence from lib/live.js)
  const live = useLive()
  const now = Object.fromEntries(live.people.filter(x => !x.away).map(x => [x.uid, x]))
  const onlineN = stats.filter(s => now[s.id]).length
  const liveOf = s => now[s.id] || null
  const [msgs, setMsgs] = useState([])
  const loadMsgs = () => listMessages().then(r => setMsgs(r.missing ? null : r.rows || []))
  useEffect(() => { loadMsgs(); const f = () => loadMsgs(); addEventListener('hub:msg', f); return () => removeEventListener('hub:msg', f) }, [])
  const sorted = [...shown].sort((a, b) => (liveOf(b) ? 1 : 0) - (liveOf(a) ? 1 : 0))

  const option = useMemo(() => ({
    grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
    legend: { top: 0, textStyle: { color: tokens.text2, fontFamily: tokens.font } },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: v => v + '%' },
    xAxis: { type: 'value', max: 100, axisLabel: { color: tokens.muted, formatter: '{value}%' }, splitLine: { lineStyle: { color: tokens.line } } },
    yAxis: { type: 'category', inverse: true, data: stats.map(s => p(s.name).split(' ')[0]), axisLabel: { color: tokens.text, fontFamily: tokens.font, fontWeight: 600 }, axisLine: { show: false }, axisTick: { show: false } },
    series: [
      { name: p({ ar: 'المتوقع', en: 'Expected' }), type: 'bar', barGap: '-100%', barWidth: 18, data: stats.map(() => Math.round(exp * 100)), itemStyle: { color: tokens.line, borderRadius: 9 }, silent: true },
      { name: p({ ar: 'الفعلي', en: 'Actual' }), type: 'bar', barWidth: 18, itemStyle: { color: tokens.accentFill }, data: stats.map(s => ({ value: Math.round(s.all.ratio * 100), itemStyle: { color: s.status === 'behind' ? tokens.bad : tokens.accentFill, borderRadius: 9 } })), label: { show: true, position: 'insideRight', color: '#fff', fontWeight: 700, formatter: '{c}%' }, animationDuration: 1100, animationEasing: 'elasticOut' }
    ]
  }), [stats, tokens, lang, exp])

  const csv = () => {
    const rows = [['name', 'email', 'done', 'total', 'percent', 'expected', 'gap_lessons', 'step', 'quiz_avg', 'labs_tasks', 'last_active']]
    stats.forEach(s => rows.push([p(s.name), s.email || '', s.all.done, s.all.total, Math.round(s.all.ratio * 100), Math.round(exp * 100), s.gap, s.step.n, s.quiz ?? '', s.labs, s.last || '']))
    download('team-progress.csv', rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv')
  }

  return <Reveal className="view">
    <FeatureHero art="team" icon="group" eyebrow={p({ ar: 'لوحة المدير', en: 'Manager dashboard' })} badge={MODE === 'demo' ? 'Demo' : null}
      title={p({ ar: 'الفريق كله في شاشة واحدة', en: 'Your whole team on one screen' })}
      lead={p({ ar: 'من يسير جيدًا، ومن تأخّر عن الـ deadline، وما الذي ينتظر مراجعتك.', en: 'Who is on track, who is behind the deadline, and what is waiting for your review.' })}>
      <JellyPopover width={460} side="bottom" align="start" label={p({ ar: 'تقرير الأسبوع', en: 'Weekly report' })} className="wr-panel"
        trigger={({ ref, toggle, props }) => <button ref={ref} type="button" className="btn" onClick={toggle} {...props}><Icon name="envelope" size={16} />{p({ ar: 'تقرير الأسبوع', en: 'Weekly report' })}</button>}>
        <WeeklyPanel stats={stats} subs={subs} exp={exp} />
      </JellyPopover>
      <button type="button" className="btn ghost" onClick={csv}><Icon name="download" size={16} />CSV</button>
    </FeatureHero>
    <div className="kpis">
      <Kpi icon="group" tone="sky" label={p({ ar: 'في الفريق', en: 'In the team' })} value={stats.length} sub={p({ ar: `${onlineN} متصل الآن`, en: `${onlineN} online now` })} />
      <Kpi icon="path" tone="lime" label={p({ ar: 'متوسط التقدم', en: 'Average progress' })} value={Math.round(avg * 100)} suffix="%" sub={p({ ar: `المتوقع ${Math.round(exp * 100)}%`, en: `Expected ${Math.round(exp * 100)}%` })} />
      <Kpi icon="warning" tone="rose" label={p({ ar: 'متأخرون', en: 'Behind' })} value={behind.length} />
      <Kpi icon="task" tone="amber" label={p({ ar: 'بانتظار المراجعة', en: 'To review' })} value={pending.length} onClick={() => document.getElementById('team-inbox')?.scrollIntoView({ behavior: 'smooth' })} />
    </div>
    <section className="card">
      <div className="sec-h"><h2 className="h2">{p({ ar: 'التقدم مقارنةً بالمتوقع', en: 'Progress vs expected' })}</h2><span className="muted">{p({ ar: 'الرمادي = حيث يُفترض أن يكونوا اليوم', en: 'Grey = where they should be today' })}</span></div>
      <Chart option={option} height={Math.max(200, stats.length * 52 + 60)} ariaLabel="team progress" />
    </section>
    <section className="card">
      <div className="sec-h"><h2 className="h2">{p({ ar: 'الأعضاء', en: 'Members' })}</h2>
        <Seg value={filter} onChange={setFilter} items={[{ id: 'all', label: p({ ar: 'الكل', en: 'All' }) }, { id: 'behind', label: p({ ar: 'متأخرون', en: 'Behind' }) }, { id: 'ok', label: p({ ar: 'على المسار', en: 'On track' }) }]} /></div>
      {managers.length > 0 && <div className="tm-mgrs"><small className="muted">{p({ ar: 'المديرون', en: 'Managers' })}</small>{managers.map(m => <span key={m.id} className="chip sm gold"><Icon name="shield" size={13} />{p(m.name)}{m.me ? p({ ar: ' (أنت)', en: ' (you)' }) : ''}</span>)}</div>}
      <div className="tm-list">
        {sorted.map(s => <MemberRow key={s.id} s={s} data={data} labs={labs} open={open === s.id} onToggle={() => setOpen(o => (o === s.id ? null : s.id))} canPromote={!s.me} onPromoted={reload} live={liveOf(s)} msgs={msgs} reloadMsgs={loadMsgs} />)}
        {!shown.length && <EmptyState compact icon="group" title={p({ ar: 'لا يوجد أحد ضمن هذا الفلتر', en: 'Nobody in this filter' })} lines={[p({ ar: 'جرّب "الكل".', en: 'Try “All”.' })]} />}
      </div>
    </section>
    <section className="card" id="team-inbox">
      <div className="sec-h"><h2 className="h2">{p({ ar: 'التسليمات', en: 'Hand-ins' })}</h2><span className="chip sm gold">{pending.length} {p({ ar: 'جديد', en: 'new' })}</span></div>
      <div className="tm-inbox">
        {subs.map(s => <SubRow key={s.id} s={s} who={names[s.user_id]} data={data} onDone={reload} />)}
        {!subs.length && <EmptyState compact icon="task" title={p({ ar: 'لم يسلّم أحد بعد', en: 'No hand-ins yet' })} lines={[p({ ar: 'بمجرد أن يسلّم أحد مهمة ستظهر هنا لتراجعها.', en: 'Hand-ins show up here for your review.' })]} />}
      </div>
    </section>
  </Reveal>
}

function Kpi({ icon, tone, label, value, suffix = '', sub, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={'card kpi tone-' + tone + (onClick ? ' link' : '')}><span className={'kpi-ic tone-' + tone}><Icon name={icon} size={22} /></span><span className="kpi-v num"><Count to={value} suffix={suffix} /></span><span className="kpi-l">{label}</span>{sub && <small className="muted">{sub}</small>}</Tag>
}

function MemberRow({ s, data, labs, open, onToggle, canPromote, onPromoted, live, msgs, reloadMsgs }) {
  const { p } = useT()
  const unread = (msgs || []).filter(m => m.from_id === s.id && !m.read_at).length
  const [ask, setAsk] = useState(false)
  const promote = async () => {
    if (!ask) { setAsk(true); setTimeout(() => setAsk(false), 4000); return }
    const r = await setRole(s.id, 'manager')
    if (!r.ok) { toast(p({ ar: 'تعذّر تغيير الدور', en: 'Could not change the role' })); setAsk(false); return }
    toast(p({ ar: `أصبح ${p(s.name)} مديرًا`, en: `${p(s.name)} is now a manager` })); onPromoted?.()
  }
  const skills = useMemo(() => (open && labs ? skillsOf(data, s.state, labs.labs, labs.gis) : []), [open, labs, data, s.state])
  const top = strongest(skills), weak = weakest(skills)
  const det = useRef()
  useEffect(() => { if (open && det.current && !reduce()) gsap.fromTo(det.current, { height: 0, opacity: 0, filter: 'blur(6px)' }, { height: 'auto', opacity: 1, filter: 'blur(0px)', duration: 0.55, ease: 'back.out(1.3)', clearProps: 'height,filter' }) }, [open])
  const chip = { behind: ['bad', p({ ar: `متأخر ${-s.gap} درس`, en: `${-s.gap} lessons behind` })], ahead: ['ok', p({ ar: `متقدّم بـ ${s.gap}`, en: `${s.gap} ahead` })], track: ['info', p({ ar: 'في موعده', en: 'On track' })] }[s.status]
  const cs = data.hub.courses.map(c => data.courses[c.id]).filter(c => c?.sections?.length)
  return <div className={'tm-row' + (open ? ' open' : '')}>
    <button type="button" className="tm-main" onClick={onToggle} aria-expanded={open}>
      <span className="tm-who"><span className={'tm-ava mo-face' + (live ? ' on' : '')}><Avatar name={p(s.name)} hue={s.hue} size={42} />{s.me && <i className="tm-me">{p({ ar: 'أنت', en: 'you' })}</i>}</span><span className="stack" style={{ gap: 0 }}><b>{p(s.name)}{unread > 0 && <span className="chip sm gold tm-unread"><Icon name="envelope" size={12} />{unread}</span>}</b>
        {live ? <small className="tm-now"><i className="mo-dot" />{nowLabel(live, data, p)}</small> : <small className="muted">{p({ ar: 'خطوة', en: 'Step' })} {s.step.n} · {p(s.step.title)}{s.last ? ' · ' + p({ ar: 'آخر نشاط ', en: 'last active ' }) + s.last : ''}</small>}</span></span>
      <span className="tm-bar"><Bar value={s.all.ratio} /><small className="num muted">{s.all.done}/{s.all.total}</small></span>
      <span className={'chip sm ' + chip[0]}>{chip[1]}</span>
      <Icon name="chevron" size={16} className={'schev' + (open ? ' open' : '')} />
    </button>
    {open && <div ref={det} className="tm-detail">
      <div className="tm-facts">
        <span><Icon name="quiz" size={16} />{p({ ar: 'الأسئلة', en: 'Quizzes' })}<b className="num">{s.quiz != null ? s.quiz + '%' : p({ ar: 'ليس بعد', en: 'not yet' })}</b></span>
        <span><Icon name="terminal" size={16} />Lab<b className="num">{s.labs}</b></span>
        <span><Icon name="streak" size={16} />{p({ ar: 'أيام متتالية', en: 'Streak' })}<b className="num">{s.streak}</b></span>
        <span><Icon name="clock" size={16} />{p({ ar: 'آخر نشاط', en: 'Last active' })}<b className="num">{s.last || p({ ar: 'ليس بعد', en: 'not yet' })}</b></span>
      </div>
      <MentorBox s={s} data={data} live={live} msgs={msgs} reloadMsgs={reloadMsgs} />
      {skills.length > 0 && <div className="tm-skills">
        <b>{p({ ar: 'خريطة المهارات', en: 'Skills map' })}</b>
        <div className="tm-sk">{skills.map(k => <span key={k.id} className={'tm-sk-i lvl-' + k.level} title={p(LEVEL[k.level])}><small>{p(k.title)}</small><span className="sk-meter sm"><i style={{ '--v': k.score / 100 }} /></span><b className="num">{k.score}%</b></span>)}</div>
        <div className="tm-sk-sum">
          {top && <span className="chip sm ok"><Icon name="trophy" size={13} />{p({ ar: 'قوي في: ', en: 'Strong: ' })}{p(top.title)}</span>}
          {weak && weak !== top && <span className="chip sm bad"><Icon name="flag" size={13} />{p({ ar: 'يحتاج إلى عمل: ', en: 'Needs work: ' })}{p(weak.title)}</span>}
        </div>
      </div>}
      <div className="tm-courses">{cs.map(c => { const r = courseStats(c, { done: {}, ...s.state }); return <span key={c.id}><small>{p(c.title)}</small><Bar value={r.ratio} /></span> })}</div>
      {canPromote && <div className="tm-admin"><small className="muted">{p({ ar: 'يرى المدير الفريق كله ويراجع التسليمات.', en: 'A manager sees the whole team and reviews hand-ins.' })}</small>
        <button type="button" className={'btn sm ' + (ask ? 'gold' : 'ghost')} onClick={promote}><Icon name="shield" size={16} />{ask ? p({ ar: 'هل أنت متأكد؟ اضغط مرة أخرى', en: 'Sure? Press again' }) : p({ ar: 'اجعله مديرًا', en: 'Make manager' })}</button></div>}
    </div>}
  </div>
}

/* ======================================================================= mentor: now, timeline, messages */
const nmx = (n, p) => (n && typeof n === 'object' ? p(n) : n || '')
/** "Reading lesson 2.3 · …", "Quiz · Section 2", "In a study room"… from a presence entry. */
function nowLabel(live, data, p) {
  if (live.label) return nmx(live.label, p)
  const h = live.h || ''
  let m
  if ((m = h.match(/^#lesson-([a-z0-9]+)-(.+)$/))) { const c = data.courses[m[1]]; const l = c && lessonsOf(c).find(x => x.id === m[2]); if (l) return p({ ar: `يقرأ درس ${l.si + 1}.${l.li + 1}: ${l.ar}`, en: `Reading ${l.si + 1}.${l.li + 1}: ${l.title}` }) }
  if ((m = h.match(/^#quiz-([a-z0-9]+)-(.+)$/))) { const s = data.courses[m[1]]?.sections.find(x => x.id === m[2]); return p({ ar: 'يحلّ اختبار: ', en: 'Taking quiz: ' }) + (s ? p(s.title) : '') }
  if (/^#room/.test(h)) return p({ ar: 'في غرفة المذاكرة', en: 'In a study room' })
  if (/^#(lab|fix|gis|install)/.test(h)) return p({ ar: 'يتدرّب في المعمل', en: 'Practising in the lab' })
  return p({ ar: 'يتصفّح المنصة', en: 'Browsing the hub' })
}
/** What the learner did lately, newest first, from their synced progress. */
function timeline(st, data, p) {
  const ev = []
  for (const [k, d] of Object.entries(st.done || {})) { const [lid, cid] = k.split('@'); const l = data.courses[cid] && lessonsOf(data.courses[cid]).find(x => x.id === lid); ev.push({ at: d, ic: 'check', t: p({ ar: 'أنهى «' + (l?.ar || lid) + '»', en: 'Finished “' + (l?.title || lid) + '”' }) }) }
  for (const [k, q] of Object.entries(st.quiz || {})) if (q?.date) { const [cid, ...r] = k.split('-'); const s = data.courses[cid]?.sections.find(x => x.id === r.join('-')); ev.push({ at: q.date, ic: 'quiz', t: p({ ar: `اختبار ${s ? p(s.title) : ''}: ${q.best} من ${q.total}`, en: `Quiz ${s ? p(s.title) : ''}: ${q.best}/${q.total}` }) }) }
  for (const l of Object.values(st.lab || {})) for (const d of Object.values(l?.done || {})) ev.push({ at: d, ic: 'terminal', t: p({ ar: 'أنجز مهمة في المعمل', en: 'Did a lab task' }) })
  if (st.where?.at) ev.push({ at: st.where.at, ic: 'clock', t: p({ ar: 'آخر صفحة فتحها', en: 'Last page opened' }), h: st.where.h })
  return ev.sort((a, b) => (b.at > a.at ? 1 : -1)).slice(0, 6)
}
function MentorBox({ s, data, live, msgs, reloadMsgs }) {
  const { p, lang } = useT()
  const [txt, setTxt] = useState('')
  const [about, setAbout] = useState('')
  const [busy, setBusy] = useState(false)
  const st = s.state || {}
  const tl = timeline(st, data, p)
  const thread = (msgs || []).filter(m => m.to_id === s.id || m.from_id === s.id)
  const unread = thread.filter(m => m.from_id === s.id && !m.read_at)
  useEffect(() => { if (unread.length) markRead(unread.map(m => m.id)).then(reloadMsgs) }, [unread.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // what a comment can be about: the page they are on now, or their last lesson
  const refs = [live?.h, st.last].filter((h, i, a) => h && /^#(lesson|quiz|task)-/.test(h) && a.indexOf(h) === i)
  const when = at => { const d = new Date(at.length > 10 ? at : at + 'T12:00:00'); return d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' }) + (at.length > 10 ? ' · ' + d.toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: 'numeric', minute: '2-digit' }) : '') }
  const send = async body => {
    body = String(body || '').trim(); if (!body || busy) return
    setBusy(true)
    const r = await sendMessage({ to: s.id, body, ref: about || null })
    setBusy(false)
    if (!r.ok) { toast(r.error); return }
    setTxt(''); sendTeam({ t: 'msg', to: s.id }); toast(p({ ar: `أُرسلت إلى ${p(s.name).split(' ')[0]}`, en: `Sent to ${p(s.name).split(' ')[0]}` })); reloadMsgs()
  }
  return <div className="tm-mentor">
    <div className="tm-now-box"><small className="ct-k">{p({ ar: 'الآن', en: 'Right now' })}</small><b>{live ? nowLabel(live, data, p) : p({ ar: 'غير متصل', en: 'Offline' })}</b>
      <span className="row" style={{ gap: 6 }}><span className="chip sm"><Icon name="sparkle" size={12} />{s.today} {p({ ar: 'نقطة اليوم', en: 'pts today' })}</span><span className="chip sm"><Icon name="trophy" size={12} />{s.wk} {p({ ar: 'هذا الأسبوع', en: 'this week' })}</span>{live?.h && <a className="chip sm info" href={live.h}><Icon name="external" size={12} />{p({ ar: 'افتح نفس الصفحة', en: 'Open the same page' })}</a>}</span></div>
    <div className="tm-tl"><small className="ct-k">{p({ ar: 'آخر ما فعل', en: 'Latest activity' })}</small>
      {tl.length ? <ol>{tl.map((e, i) => <li key={i}><Icon name={e.ic} size={14} /><span>{e.t}<small className="muted">{when(e.at)}</small></span></li>)}</ol> : <p className="muted">{p({ ar: 'لا نشاط بعد.', en: 'No activity yet.' })}</p>}</div>
    <div className="tm-msgs"><small className="ct-k">{p({ ar: 'رسائلك وتعليقاتك', en: 'Your messages and comments' })}</small>
      {msgs === null ? <p className="callout warn">{p({ ar: 'الرسائل تحتاج إلى خطوة واحدة في قاعدة البيانات: شغّل الملف supabase/messages.sql في Supabase.', en: 'Messages need one database step: run supabase/messages.sql in Supabase.' })}</p>
        : <div className="tm-thread">{thread.map(m => <div key={m.id} className={'tm-msg' + (m.from_id === s.id ? ' them' : '')}><p dir="auto">{m.body}</p><small className="muted">{m.from_id === s.id ? p(s.name).split(' ')[0] : p({ ar: 'أنت', en: 'You' })} · {when(m.created_at)}{m.ref && <> · <a href={m.ref}>{p({ ar: 'عن درس', en: 'about a lesson' })}</a></>}{m.from_id !== s.id && m.read_at ? ' · ' + p({ ar: 'قُرئت', en: 'read' }) : ''}</small></div>)}
          {!thread.length && <p className="muted">{p({ ar: 'لا رسائل بعد.', en: 'No messages yet.' })}</p>}</div>}
      {msgs !== null && <>
        {refs.length > 0 && <div className="row tm-about"><small className="muted">{p({ ar: 'عن:', en: 'About:' })}</small><button type="button" className={'chip sm' + (!about ? ' ok' : '')} onClick={() => setAbout('')}>{p({ ar: 'رسالة عامة', en: 'General' })}</button>{refs.map(h => <button key={h} type="button" className={'chip sm' + (about === h ? ' ok' : '')} onClick={() => setAbout(h)}>{nowLabel({ h }, data, p).replace(/^(يقرأ |Reading )/, '')}</button>)}</div>}
        <form className="mo-compose" onSubmit={e => { e.preventDefault(); send(txt) }}><input value={txt} onChange={e => setTxt(e.target.value)} placeholder={p({ ar: `اترك رسالة أو تعليقًا لـ${p(s.name).split(' ')[0]}…`, en: `Leave ${p(s.name).split(' ')[0]} a message or comment…` })} aria-label={p({ ar: 'رسالة', en: 'Message' })} dir="auto" maxLength={2000} /><button className="btn sm" disabled={busy} aria-label={p({ ar: 'إرسال', en: 'Send' })}><Icon name="reply" size={16} /></button></form>
        <div className="row tm-quick">{[{ ar: 'أحسنت، استمر!', en: 'Great work, keep going!' }, { ar: 'أين توقفت؟ هل تحتاج إلى مساعدة؟', en: 'Where did you stop? Need help?' }, { ar: 'راجع هذا الدرس مرة أخرى قبل الاختبار.', en: 'Review this lesson again before the quiz.' }].map(q => <button key={q.en} type="button" className="btn sm ghost" onClick={() => send(p(q))}>{p(q)}</button>)}</div>
      </>}
    </div>
  </div>
}

function SubRow({ s, who: w, data, onDone }) {
  const { p } = useT()
  const me = account()
  const who = w || (s.user_id === me.user?.id && me.profile ? { name: me.profile.name, hue: 'lime' } : null)
  const task = data.tasks.find(t => t.id === s.task_id)
  const rubric = task?.rubric || []
  const [scores, setScores] = useState(s.scores || Object.fromEntries(rubric.map(r => [r.id, 0])))
  const [fb, setFb] = useState(s.feedback || '')
  const total = Object.values(scores).reduce((a, b) => a + (+b || 0), 0), max = rubric.length * 3
  const st = { submitted: ['gold', p({ ar: 'جديد', en: 'New' })], changes: ['bad', p({ ar: 'يحتاج إلى تعديل', en: 'Changes requested' })], approved: ['ok', p({ ar: 'مقبول', en: 'Approved' })] }[s.status]
  const save = async (status, close) => { const r = await review(s.id, { status, scores, feedback: fb }); if (r.ok) { toast(status === 'approved' ? p({ ar: 'قُبل ✓', en: 'Approved ✓' }) : p({ ar: 'أُعيد للتعديل', en: 'Sent back' })); close(); onDone() } else toast(r.error) }
  return <div className="tm-sub">
    <Avatar name={who ? p(who.name) : '?'} hue={who?.hue} size={36} />
    <span className="stack" style={{ gap: 0, flex: 1, minWidth: 0 }}><b>{who ? p(who.name) : s.user_id}</b><small className="muted">{task ? p(task.title) : s.task_id} · {new Date(s.submitted_at).toLocaleDateString()}</small></span>
    <span className={'chip sm ' + st[0]}>{st[1]}</span>
    <JellyPopover width={460} label="review" align="end" trigger={({ ref, toggle, props }) => <button ref={ref} type="button" className="btn sm ghost" onClick={toggle} {...props}><Icon name="edit" size={14} />{p({ ar: 'راجع', en: 'Review' })}</button>}>
      <ReviewPanel s={s} who={who} task={task} rubric={rubric} scores={scores} setScores={setScores} fb={fb} setFb={setFb} total={total} max={max} save={save} />
    </JellyPopover>
  </div>
}

function ReviewPanel({ s, who, task, rubric, scores, setScores, fb, setFb, total, max, save }) {
  const { p } = useT()
  const { close } = useJelly()
  return <div className="rv-panel">
    <b className="rv-h">{who ? p(who.name) : ''} · {task ? p(task.title) : ''}</b>
    {s.body?.text && <p className="rv-body" dir="auto">{s.body.text}</p>}
    {s.body?.links?.length > 0 && <div className="row" style={{ gap: 6 }}>{s.body.links.map(l => <a key={l} className="chip sm info" href={l} target="_blank" rel="noreferrer noopener"><Icon name="external" size={12} />{l.replace(/^https?:\/\//, '').slice(0, 32)}</a>)}</div>}
    <div className="rv-rubric">
      {rubric.map(r => <div key={r.id} className="rv-crit"><span className="stack" style={{ gap: 0 }}><b>{p(r.title)}</b><small className="muted">{p(r.desc)}</small></span>
        <span className="rv-dots" role="radiogroup" aria-label={p(r.title)}>{[0, 1, 2, 3].map(v => <button key={v} type="button" role="radio" aria-checked={scores[r.id] === v} className={'rv-dot' + (scores[r.id] >= v && v > 0 ? ' on' : '')} onClick={() => setScores(o => ({ ...o, [r.id]: v }))}>{v}</button>)}</span></div>)}
    </div>
    <div className="row" style={{ justifyContent: 'space-between' }}><b>{p({ ar: 'المجموع', en: 'Total' })}</b><span className={'chip ' + (total >= (task?.pass || max * 0.75) ? 'ok' : 'gold')}><span className="num">{total}/{max}</span></span></div>
    <textarea rows={3} value={fb} onChange={e => setFb(e.target.value)} placeholder={p({ ar: 'ملاحظاتك للمتدرّب…', en: 'Feedback for the learner…' })} dir="auto" />
    <div className="row">
      <LiquidButton size="sm" color="ok" icon="check" label={p({ ar: 'قبول', en: 'Approve' })} onAction={() => save('approved', close)} />
      <LiquidButton size="sm" color="amber" icon="reply" label={p({ ar: 'يحتاج إلى تعديل', en: 'Request changes' })} onAction={() => save('changes', close)} />
    </div>
  </div>
}

/* ======================================================================= cohort (learners) */
function Cohort({ data, stats, me }) {
  const { p } = useT()
  const days = useMemo(() => { const s = new Set(); stats.forEach(m => Object.values(m.state?.done || {}).forEach(d => s.add(d))); return s }, [stats])
  const teamStreak = useMemo(() => { let n = 0; const d = new Date(); const f = x => x.toISOString().slice(0, 10); if (!days.has(f(d))) d.setDate(d.getDate() - 1); while (days.has(f(d))) { n++; d.setDate(d.getDate() - 1) } return n }, [days])
  const todayN = stats.reduce((a, m) => a + Object.values(m.state?.done || {}).filter(d => d === today()).length, 0)
  const sum = stats.reduce((a, m) => a + m.all.done, 0), cap = stats.reduce((a, m) => a + m.all.total, 0)
  const sorted = [...stats].sort((a, b) => p(a.name).localeCompare(p(b.name)))
  const week = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); const k = d.toISOString().slice(0, 10); return { k, n: stats.reduce((a, m) => a + Object.values(m.state?.done || {}).filter(x => x === k).length, 0) } })
  const peak = Math.max(1, ...week.map(w => w.n))
  return <Reveal className="view">
    <FeatureHero art="team" icon="group" eyebrow={p({ ar: 'دفعتك', en: 'Your cohort' })} badge={MODE === 'demo' ? 'Demo' : null}
      title={p({ ar: 'نذاكر معًا', en: 'Learning together' })} lead={p({ ar: 'شاهد إلى أين وصل زملاؤك، وشجّعهم، وتنافسوا وديًّا في دوري الأسبوع.', en: 'See where your teammates are, cheer them on, and compete kindly in the weekly league.' })}><a className="btn" href="#room"><Icon name="group" size={16} />{p({ ar: 'غرف المذاكرة', en: 'Study rooms' })}</a><a className="btn ghost" href="#league"><Icon name="trophy" size={16} />{p({ ar: 'دوري الأسبوع', en: 'Weekly league' })}</a></FeatureHero>
    <div className="kpis">
      <div className="card kpi tone-amber"><span className="kpi-ic tone-amber"><Icon name="streak" size={22} /></span><span className="kpi-v num"><Count to={teamStreak} /></span><span className="kpi-l">{p({ ar: 'أيام الفريق المتتالية', en: 'Team streak (days)' })}</span></div>
      <div className="card kpi tone-lime"><span className="kpi-ic tone-lime"><Icon name="check-circle" size={22} /></span><span className="kpi-v num"><Count to={todayN} /></span><span className="kpi-l">{p({ ar: 'درس أُنجز اليوم', en: 'Lessons done today' })}</span></div>
      <div className="card kpi tone-sky"><span className="kpi-ic tone-sky"><Icon name="path" size={22} /></span><span className="kpi-v num"><Count to={Math.round((sum / Math.max(1, cap)) * 100)} suffix="%" /></span><span className="kpi-l">{p({ ar: 'هدف الفريق كله', en: 'Whole-team goal' })}</span></div>
    </div>
    <section className="card">
      <div className="sec-h"><h2 className="h2">{p({ ar: 'آخر أسبوعين', en: 'Last two weeks' })}</h2><span className="muted">{p({ ar: 'دروس الفريق يوميًا', en: 'Team lessons per day' })}</span></div>
      <div className="co-week" role="img" aria-label="team activity">{week.map(w => <span key={w.k} className={'co-col' + (w.k === today() ? ' today' : '')} title={`${w.k}: ${w.n}`}><i style={{ '--h': w.n / peak }} /><small className="num">{w.k.slice(8)}</small></span>)}</div>
    </section>
    <div className="co-grid">
      {sorted.map(m => <div key={m.id} className={'card co-card' + (m.me ? ' me' : '')}>
        <Ring value={m.all.ratio} size={84} stroke={7} label={<Avatar name={p(m.name)} hue={m.hue} size={54} />} />
        <b>{p(m.name)}{m.me && <span className="chip sm ok" style={{ marginInlineStart: 6 }}>{p({ ar: 'أنت', en: 'you' })}</span>}</b>
        <small className="muted">{p({ ar: 'خطوة', en: 'Step' })} {m.step.n} · {m.all.done} {p({ ar: 'درس', en: 'lessons' })}</small>
        {m.streak > 0 && <span className="chip sm gold"><Icon name="streak" size={12} />{m.streak}</span>}
      </div>)}
    </div>
  </Reveal>
}

/* ======================================================================= weekly report */
function WeeklyPanel({ stats, subs, exp }) {
  const { p, lang } = useT()
  const a = useAccount()
  const rep = useMemo(() => weeklyReport({ rows: stats, subs, exp, lang, team: a.profile?.team || '', pick: p }), [stats, subs, exp, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  const f = rep.facts
  const copy = async () => { try { await navigator.clipboard.writeText(rep.text); toast(p({ ar: 'نُسخ التقرير', en: 'Report copied' })) } catch { toast(p({ ar: 'تعذّر النسخ', en: 'Could not copy' })) } }
  const mail = `mailto:${encodeURIComponent(a.user?.email || '')}?subject=${encodeURIComponent(rep.subject)}&body=${encodeURIComponent(rep.text)}`
  return <div className="wr">
    <div className="wr-head"><span className="wr-ic"><Icon name="envelope" size={20} /></span><span className="stack" style={{ gap: 0 }}><b>{p({ ar: 'تقرير الأسبوع', en: 'Weekly report' })}</b><small className="muted">{p({ ar: 'آخر 7 أيام', en: 'Last 7 days' })}</small></span></div>
    <div className="wr-kpis">
      <span><b className="num">{f.lessons}</b><small>{p({ ar: 'درس أُنجز', en: 'lessons done' })}</small></span>
      <span><b className="num">{f.avg}%</b><small>{p({ ar: 'متوسط التقدم', en: 'avg progress' })}</small></span>
      <span className={f.behind ? 'bad' : ''}><b className="num">{f.behind}</b><small>{p({ ar: 'متأخرون', en: 'behind' })}</small></span>
      <span className={f.pending ? 'warn' : ''}><b className="num">{f.pending}</b><small>{p({ ar: 'بانتظار المراجعة', en: 'to review' })}</small></span>
    </div>
    {f.star && <div className="wr-line ok"><Icon name="trophy" size={16} /><span><b>{p({ ar: 'نجم الأسبوع: ', en: 'Star of the week: ' })}</b>{f.star.name} · {f.star.n} {p({ ar: 'درس', en: 'lessons' })}</span></div>}
    {f.quiet.length > 0 && <div className="wr-line bad"><Icon name="warning" size={16} /><span><b>{p({ ar: 'بلا نشاط: ', en: 'No activity: ' })}</b>{f.quiet.join(p({ ar: '، ', en: ', ' }))}</span></div>}
    <div className="wr-actions">
      <a className="btn" href={mail}><Icon name="envelope" size={16} />{p({ ar: 'افتحه في البريد الإلكتروني', en: 'Open in email' })}</a>
      <button type="button" className="btn ghost" onClick={copy}><Icon name="copy" size={16} />{p({ ar: 'انسخ', en: 'Copy' })}</button>
      <button type="button" className="btn ghost" onClick={() => download('weekly-report.html', rep.html, 'text/html')}><Icon name="download" size={16} />HTML</button>
    </div>
    <p className="muted wr-note">{MODE === 'cloud' ? p({ ar: 'يعمل الإرسال التلقائي كل يوم أحد بعد إضافة مفاتيح البريد الإلكتروني في Vercel.', en: 'Automatic sending every Sunday starts once the email keys are set in Vercel.' }) : p({ ar: 'هذا وضع تجريبي. يعمل الإرسال التلقائي كل يوم أحد مع الحسابات الحقيقية.', en: 'Demo mode. Automatic sending every Sunday works with real accounts.' })}</p>
  </div>
}
