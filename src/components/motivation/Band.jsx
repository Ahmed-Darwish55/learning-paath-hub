/* Home "motivation band" (approved mock-up, tab الرئيسية):
   row 1 — daily goal ring (tap → pick a goal) + facts (shields, points, rank) | elevation ranks
   row 2 — today's three quests + reward chest | teammates online now + team goal + room/league
   plus a mentor-messages card when the mentor wrote something. */
import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { Count, Bar, toast } from '../ui.jsx'
import { reduce } from '../../lib/motion.js'
import { sfx } from '../../lib/sfx.js'
import { JellyPopover, useJelly } from '../JellyMenu.jsx'
import { Avatar } from '../../views/Account.jsx'
import { totalXp, todayXp, goalOf, GOALS, rankOf, RANKS, questsFor, weekXp, MAX_SHIELDS, mo } from '../../lib/xp.js'
import { today } from '../../lib/store.js'
import { useLive, BOT_IDS } from '../../lib/live.js'
import { teamMembers, useAccount, listMessages, markRead, sendMessage, MODE } from '../../lib/cloud.js'
import { sendTeam } from '../../lib/live.js'
import { resumeLesson } from '../../lib/progress.js'
import Topo from '../contour/Topo.jsx'
import '../../styles/motivation.css'

const nm = (n, p) => (n && typeof n === 'object' ? p(n) : n || '')
const HUES = ['sky', 'amber', 'violet', 'rose', 'lime']

/** Teammates + their points this week (cached for a minute; the league page and the home band share it). */
let teamCache = { at: 0, key: '', rows: null }
export function useTeamWeek(data, st) {
  const a = useAccount()
  const [rows, setRows] = useState(teamCache.rows)
  const key = a.user?.id || ''
  useEffect(() => {
    if (!a.user) return
    if (teamCache.rows && teamCache.key === key && Date.now() - teamCache.at < 60e3) { setRows(teamCache.rows); return }
    teamMembers(data, st).then(list => { teamCache = { at: Date.now(), key, rows: list }; setRows(list) }).catch(() => setRows([]))
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => (rows || []).map((m, i) => ({ ...m, state: m.me ? st : m.state || {}, hue: m.hue || (m.me ? 'lime' : HUES[i % HUES.length]), wk: weekXp(m.me ? st : m.state || {}) })), [rows, st])
}
export const teamTarget = n => Math.max(1, n) * 250

export default function MotivationBand({ data, store }) {
  return <>
    <MentorNotes />
    <div className="ct-row mo-row">
      <GoalCard data={data} store={store} />
      <RankCard store={store} />
    </div>
    <div className="ct-row mo-row">
      <QuestCard store={store} />
      <TeamCard data={data} store={store} />
    </div>
  </>
}

/* ---------------------------------------------------------------- goal */
function GoalCard({ data, store }) {
  const { p } = useT()
  const st = store.state
  const goal = goalOf(st), now = todayXp(st), r = Math.min(1, now / goal)
  const res = resumeLesson(data, st)
  const C = 2 * Math.PI * 52
  const arc = useRef()
  useEffect(() => { const el = arc.current; if (!el) return; if (reduce()) { el.style.strokeDashoffset = C * (1 - r); return } gsap.fromTo(el, { strokeDashoffset: C }, { strokeDashoffset: C * (1 - r), duration: 1.4, ease: 'power3.out' }) }, [r]) // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(0, goal - now)
  const sh = mo(st).shield ?? 1
  const xp = totalXp(st), rk = rankOf(xp)
  return <section className="card mo-goal">
    <Topo w={700} h={300} seed={7} />
    <div className="mo-goal-top">
      <JellyPopover width={280} label={p({ ar: 'هدفك اليومي', en: 'Daily goal' })} align="start"
        trigger={({ ref, toggle, props }) => <button ref={ref} type="button" className={'mo-ring-btn' + (r >= 1 ? ' full' : '')} onClick={toggle} {...props} aria-label={p({ ar: 'غيّر هدفك اليومي', en: 'Change your daily goal' })}>
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" className="trk" /><circle ref={arc} cx="60" cy="60" r="52" className="arc" strokeDasharray={C} strokeDashoffset={C} /></svg>
          <span className="mo-c"><Count to={now} /><small>{p({ ar: `من ${goal} نقطة اليوم`, en: `of ${goal} pts today` })}</small></span>
        </button>}>
        <GoalPicker store={store} />
      </JellyPopover>
      <div className="mo-goal-txt">
        <small className="ct-k">{p({ ar: 'هدفك اليومي', en: 'Daily goal' })}</small>
        <h2 className="h2">{r >= 1 ? p({ ar: 'أكملت هدف اليوم. أحسنت!', en: 'Daily goal reached. Well done!' }) : now === 0 ? p({ ar: 'ابدأ يومك بدرس واحد', en: 'Start your day with one lesson' }) : p({ ar: `بقي ${left} نقطة لهدف اليوم`, en: `${left} points to today’s goal` })}</h2>
        <p className="muted">{p({ ar: 'الدرس 10 نقاط، وكل إجابة صحيحة نقطتان، والعلامة الكاملة 10 إضافية.', en: 'A lesson is 10 pts, each right answer 2, a perfect quiz +10.' })}</p>
        {res && r < 1 && <a className="btn mo-cta" href={`#lesson-${res.c.id}-${res.l.id}`}><Icon name="play" size={18} />{p({ ar: 'أكمل الدرس التالي', en: 'Do the next lesson' })}</a>}
      </div>
    </div>
    <div className="mo-facts">
      <span className="mo-fact"><span className="ic shield"><Icon name="shield" size={24} /></span><span><b className="num" dir="ltr">{sh}<small>/{MAX_SHIELDS}</small></b><small>{p({ ar: 'درع يحمي السلسلة', en: 'streak shields' })}</small></span></span>
      <span className="mo-fact"><span className="ic pts"><Icon name="sparkle" size={24} /></span><span><b className="num"><Count to={xp} /></b><small>{p({ ar: 'نقطة كلها', en: 'total points' })}</small></span></span>
      <a className="mo-fact link" href="#badges"><span className="ic peak"><Icon name="flag" size={24} /></span><span><b>{p(rk.cur)}</b><small>{p({ ar: 'رتبتك · الأوسمة', en: 'your rank · badges' })}</small></span></a>
    </div>
  </section>
}
function GoalPicker({ store }) {
  const { p } = useT(); const { close } = useJelly()
  const g = goalOf(store.state)
  const names = { 30: { ar: 'خفيف', en: 'Light' }, 50: { ar: 'منتظم', en: 'Regular' }, 80: { ar: 'جاد', en: 'Serious' }, 120: { ar: 'مكثّف', en: 'Intense' } }
  return <div className="mo-goals" role="radiogroup" aria-label={p({ ar: 'هدفك اليومي', en: 'Daily goal' })}>
    {GOALS.map(v => <button key={v} type="button" role="radio" aria-checked={g === v} className={'mo-goal-opt' + (g === v ? ' on' : '')} onClick={() => { store.setMo({ goal: v }); sfx.ping(); close() }}>
      <b>{p(names[v])}</b><span className="num">{v} {p({ ar: 'نقطة', en: 'pts' })}</span><small>{p({ ar: `≈ ${Math.round(v / 10)} دروس`, en: `≈ ${Math.round(v / 10)} lessons` })}</small></button>)}
  </div>
}

/* ---------------------------------------------------------------- rank */
function RankCard({ store }) {
  const { p } = useT()
  const xp = totalXp(store.state), rk = rankOf(xp)
  return <section className="card mo-rank">
    <small className="ct-k">{p({ ar: 'ارتفاعك على الخريطة', en: 'Your elevation' })}</small>
    <h2 className="h2">{p({ ar: 'رتبتك: ', en: 'Rank: ' })}<span className="mo-acc">{p(rk.cur)}</span></h2>
    <div className="mo-elev" role="img" aria-label={p(rk.cur)}>
      {RANKS.map((r, i) => <span key={r.id} className={i < rk.i ? 'done' : i === rk.i ? 'cur' : ''} style={{ '--h': 30 + i * 17 + '%', '--d': i * 70 + 'ms' }}>
        {i === rk.i && <em>{p({ ar: 'أنت هنا', en: 'You' })}</em>}{p(r)}</span>)}
    </div>
    <div className="mo-elev-k"><span className="num">{xp.toLocaleString('en')} {p({ ar: 'نقطة', en: 'pts' })}</span>{rk.next && <span>{p({ ar: `${rk.next.ar} عند ${rk.next.at.toLocaleString('en')}`, en: `${rk.next.en} at ${rk.next.at.toLocaleString('en')}` })}</span>}</div>
    <Bar value={rk.ratio} />
    <p className="muted mo-note">{p({ ar: 'النقاط أمتار تصعدها نحو قمة المشروع النهائي. كل رتبة تفتح وسامًا.', en: 'Points are metres climbed toward the final-project summit. Each rank unlocks a badge.' })}</p>
  </section>
}

/* ---------------------------------------------------------------- quests + chest */
function QuestCard({ store }) {
  const { p } = useT()
  const st = store.state
  const qs = questsFor(st)
  const all = qs.every(q => q.ok), opened = mo(st).chest === today()
  const [pop, setPop] = useState(null)
  const lid = useRef(), box = useRef()
  const open = () => {
    if (!all || opened) return
    const sh = mo(st).shield ?? 1
    const reward = sh < MAX_SHIELDS ? { shield: sh + 1, txt: p({ ar: '+1 درع للسلسلة', en: '+1 streak shield' }) } : { bonus: 20, txt: p({ ar: '+20 نقطة', en: '+20 points' }) }
    store.setMo(m => ({ chest: today(), ...(reward.shield ? { shield: reward.shield } : { bonus: [...(m.bonus || []), { id: 'chest-' + today(), d: today(), pts: 20, why: 'chest' }] }) }))
    setPop(reward.txt); sfx.latch(); setTimeout(() => sfx.chime(), 280)
    if (!reduce()) { gsap.fromTo(box.current, { rotate: 0 }, { keyframes: [{ rotate: -6 }, { rotate: 6 }, { rotate: -3 }, { rotate: 0 }], duration: 0.5 }); gsap.to(lid.current, { rotate: -38, y: -4, duration: 0.6, delay: 0.35, ease: 'back.out(2.2)', transformOrigin: '12% 100%' }) }
  }
  // midnight countdown
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30e3); return () => clearInterval(t) }, [])
  const mid = new Date(); mid.setHours(24, 0, 0, 0); const ms = mid - now
  return <section className="card mo-quests">
    <div className="sec-h"><h2 className="h2"><Icon name="task" />{p({ ar: 'مهام اليوم', en: 'Today’s quests' })}</h2><span className="chip sm">{p({ ar: 'تتجدد بعد', en: 'New in' })} <span className="num" dir="ltr">{String(Math.floor(ms / 36e5)).padStart(2, '0')}:{String(Math.floor(ms / 6e4) % 60).padStart(2, '0')}</span></span></div>
    <div className="stack" style={{ gap: 10 }}>
      {qs.map(q => <div key={q.id} className={'mo-quest' + (q.ok ? ' ok' : '')}>
        <span className="ic"><Icon name={q.ok ? 'check' : q.ic} size={20} /></span>
        <span className="t"><b>{p(q)}</b><span className="mo-qbar"><i style={{ width: (q.v / q.of) * 100 + '%' }} /></span></span>
        <span className="num muted">{q.v}/{q.of}</span>
      </div>)}
    </div>
    <div className={'mo-chest' + (opened ? ' open' : '') + (all && !opened ? ' ready' : '')}>
      <svg ref={box} viewBox="0 0 64 56" aria-hidden="true"><circle className="glow" cx="32" cy="22" r="22" /><rect x="6" y="24" width="52" height="28" rx="6" className="b" /><rect x="6" y="34" width="52" height="5" className="s" /><g ref={lid} style={opened ? { transform: 'rotate(-38deg) translateY(-4px)', transformOrigin: '12% 100%' } : undefined}><path d="M6 26 Q6 10 32 10 Q58 10 58 26 Z" className="l" /></g><rect x="28" y="30" width="8" height="10" rx="2" className="k" /></svg>
      <span className="t"><b>{p({ ar: 'صندوق المكافأة', en: 'Reward chest' })}</b><small className="muted">{opened ? (pop || p({ ar: 'فتحته اليوم. عُد غدًا لصندوق جديد.', en: 'Opened today. A new one tomorrow.' })) : p({ ar: 'أكمل المهام الثلاث لتفتحه: درع أو 20 نقطة.', en: 'Finish all three to open it: a shield or 20 points.' })}</small></span>
      <button type="button" className={'btn sm' + (all && !opened ? '' : ' ghost')} disabled={!all || opened} onClick={open}>{opened ? p({ ar: 'فُتح', en: 'Opened' }) : p({ ar: 'افتحه', en: 'Open' })}</button>
    </div>
  </section>
}

/* ---------------------------------------------------------------- teammates now */
function TeamCard({ data, store }) {
  const { p } = useT()
  const a = useAccount()
  const live = useLive()
  const team = useTeamWeek(data, store.state)
  const online = live.people.filter(x => x.uid !== live.me?.uid && !x.away)
  const sum = team.reduce((s, m) => s + m.wk, 0), target = teamTarget(team.length)
  const hueOf = uid => team.find(m => m.id === uid)?.hue || (BOT_IDS.includes(uid) ? ['sky', 'amber', 'violet'][BOT_IDS.indexOf(uid)] : 'sky')
  return <section className="card mo-team">
    <Topo w={700} h={300} seed={4} />
    <div className="sec-h"><h2 className="h2"><Icon name="group" />{p({ ar: 'زملاؤك الآن', en: 'Teammates now' })}</h2>{online.length > 0 && <span className="chip sm ok"><i className="mo-dot" />{p({ ar: `${online.length} متصل`, en: `${online.length} online` })}</span>}</div>
    {!a.user ? <p className="muted">{p({ ar: 'سجّل الدخول لترى زملاءك وتذاكر معهم.', en: 'Sign in to see and study with your teammates.' })}</p>
      : <div className="mo-live">
        <span className="mo-faces">{online.slice(0, 5).map(x => <span key={x.uid} className="mo-face on" title={nm(x.name, p)}><Avatar name={nm(x.name, p)} hue={x.hue && x.hue !== 'lime' ? x.hue : hueOf(x.uid)} size={42} /></span>)}{!online.length && <span className="muted">{p({ ar: 'لا أحد متصل الآن. ابدأ أنت وسيتبعك الفريق.', en: 'Nobody online now. Start and the team will follow.' })}</span>}</span>
        {online.length > 0 && <small className="muted mo-live-t">{online.slice(0, 2).map(x => `${nm(x.name, p).split(' ')[0]}: ${nm(x.label, p) || p({ ar: 'يتصفّح المنصة', en: 'browsing' })}`).join(p({ ar: ' · ', en: ' · ' }))}</small>}
      </div>}
    <div className="mo-teamgoal">
      <small className="ct-k">{p({ ar: 'هدف الفريق هذا الأسبوع', en: 'Team goal this week' })}</small>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}><b className="num mo-big" dir="ltr">{sum.toLocaleString('en')} / {target.toLocaleString('en')}</b><small className="muted">{p({ ar: 'نقطة معًا', en: 'points together' })}</small></div>
      <Bar value={Math.min(1, sum / target)} />
    </div>
    <div className="row mo-team-acts">
      <a className="btn" href="#room"><Icon name="group" size={18} />{p({ ar: 'ادخل غرفة المذاكرة', en: 'Enter a study room' })}</a>
      <a className="btn ghost" href="#league"><Icon name="trophy" size={18} />{p({ ar: 'دوري الأسبوع', en: 'Weekly league' })}</a>
    </div>
  </section>
}

/* ---------------------------------------------------------------- mentor messages (learner side) */
export function MentorNotes() {
  const { p } = useT()
  const a = useAccount()
  const [rows, setRows] = useState([])
  const [reply, setReply] = useState('')
  const load = () => { if (a.user) listMessages().then(r => setRows(r.rows || [])) }
  useEffect(() => { load(); const f = () => load(); addEventListener('hub:msg', f); return () => removeEventListener('hub:msg', f) }, [a.user?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const mine = a.user?.id
  const inbox = rows.filter(m => m.to_id === mine)
  const unread = inbox.filter(m => !m.read_at)
  const recent = inbox.filter(m => !m.read_at || Date.now() - Date.parse(m.created_at) < 3 * 864e5)
  if (!a.user || a.profile?.role === 'manager' || !recent.length) return null
  const last = recent[recent.length - 1]
  const send = async e => {
    e.preventDefault(); const v = reply.trim(); if (!v) return
    const r = await sendMessage({ to: last.from_id, body: v })
    if (r.ok) { setReply(''); toast(p({ ar: 'أُرسل ردّك', en: 'Reply sent' })); sendTeam({ t: 'msg', to: last.from_id }); load() } else toast(r.error)
  }
  return <section className="card mo-notes">
    <span className="mo-notes-ic"><Icon name="envelope" size={24} />{unread.length > 0 && <i className="num">{unread.length}</i>}</span>
    <div className="t">
      <small className="ct-k">{p({ ar: 'رسالة من المنتور', en: 'From your mentor' })} · {nm(last.from_name, p) || p({ ar: 'المنتور', en: 'Mentor' })}</small>
      {recent.slice(-3).map(m => <p key={m.id} className={'mo-note-msg' + (m.read_at ? '' : ' new')} dir="auto">{m.body}{m.ref && <a className="chip sm" href={m.ref}><Icon name="lesson" size={12} />{p({ ar: 'افتح الدرس', en: 'Open' })}</a>}</p>)}
      <form className="mo-compose" onSubmit={send}><input value={reply} onChange={e => setReply(e.target.value)} placeholder={p({ ar: 'اكتب ردًّا قصيرًا…', en: 'Write a short reply…' })} aria-label={p({ ar: 'رد', en: 'Reply' })} dir="auto" /><button className="btn sm" aria-label={p({ ar: 'إرسال', en: 'Send' })}><Icon name="reply" size={16} /></button></form>
    </div>
    {unread.length > 0 && <button type="button" className="btn sm ghost" onClick={() => { markRead(unread.map(m => m.id)).then(load) }}>{p({ ar: 'تمّ الاطلاع', en: 'Mark read' })}</button>}
  </section>
}
export { MODE }
