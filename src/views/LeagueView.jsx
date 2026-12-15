/* Weekly league (approved mock-up, tab دوري الأسبوع): a friendly ranking of teammates by points earned
   since Sunday, a podium for the top three, and the shared team goal drawn as a mountain everyone climbs. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Bar, Count, EmptyState } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { Avatar } from './Account.jsx'
import { reduce } from '../lib/motion.js'
import { useAccount, MODE } from '../lib/cloud.js'
import { useTeamWeek, teamTarget } from '../components/motivation/Band.jsx'
import { weekStart, addDays, dayXp, weekXp } from '../lib/xp.js'
import { today, daysBetween } from '../lib/store.js'
import { sendTeam, useLive } from '../lib/live.js'
import { sfx } from '../lib/sfx.js'
import { toast } from '../components/ui.jsx'
import Topo from '../components/contour/Topo.jsx'
import '../styles/motivation.css'

export default function LeagueView({ data, store }) {
  const { p } = useT()
  const a = useAccount()
  const live = useLive()
  const team = useTeamWeek(data, store.state)
  const rows = useMemo(() => [...team].filter(m => m.role !== 'manager' || m.me).sort((x, y) => y.wk - x.wk || (x.me ? -1 : 1)), [team])
  const ws = weekStart(), end = new Date(addDays(ws, 7) + 'T00:00:00'), ms = end - Date.now()
  const wkNo = Math.max(1, Math.floor(daysBetween(data.hub.path.start, ws) / 7) + 1)
  const meI = rows.findIndex(m => m.me), me = rows[meI]
  const sum = rows.reduce((s, m) => s + m.wk, 0), target = teamTarget(rows.length)
  const todayRows = rows.map(m => ({ ...m, d: dayXp(m.state, today()) })).filter(m => m.d > 0).sort((x, y) => y.d - x.d)
  const peak = Math.max(1, ...todayRows.map(m => m.d))
  // last week's champion and team goal: rewards are claimed once
  useEffect(() => {
    if (!rows.length) return
    const prev = addDays(ws, -7)
    const last = [...rows].map(m => ({ ...m, w: weekXp(m.state, prev) })).sort((x, y) => y.w - x.w)
    const mo = store.state.mo || {}
    const patch = {}
    if (last[0]?.me && last[0].w > 0 && !(mo.wins || []).includes(prev)) { patch.wins = [...(mo.wins || []), prev]; toast(p({ ar: 'كنت بطل دوري الأسبوع الماضي!', en: 'You won last week’s league!' })) }
    const lastSum = last.reduce((s, m) => s + m.w, 0)
    if (lastSum >= teamTarget(rows.length) && mo.teamGoal !== prev) { patch.teamGoal = prev; if ((mo.shield ?? 1) < 3) patch.shield = (mo.shield ?? 1) + 1 }
    if (Object.keys(patch).length) store.setMo(patch)
  }, [rows.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const pod = useRef()
  useEffect(() => { if (!pod.current || reduce()) return; const ctx = gsap.context(() => { gsap.from('.lg-pod', { scaleY: 0, transformOrigin: '50% 100%', duration: 0.9, ease: 'back.out(1.5)', stagger: { each: 0.15, from: 'center' } }); gsap.from('.lg-pod .av', { y: -30, opacity: 0, duration: 0.6, delay: 0.5, ease: 'back.out(2)', stagger: 0.12 }) }, pod); return () => ctx.revert() }, [rows.length])
  if (!a.user) return <Reveal className="view"><EmptyState icon="trophy" title={p({ ar: 'سجّل الدخول لتدخل دوري الأسبوع', en: 'Sign in to join the weekly league' })} href="#account" cta={p({ ar: 'تسجيل الدخول', en: 'Sign in' })} /></Reveal>
  const online = new Set(live.people.filter(x => !x.away).map(x => x.uid))
  const cheer = m => { sendTeam({ t: 'cheer', to: m.id, text: { ar: 'استمر!', en: 'Keep going!' } }); store.setMo(o => ({ cheers: (o.cheers || 0) + 1 })); sfx.ping(); toast(p({ ar: `شجّعت ${p(m.name).split(' ')[0]}`, en: `You cheered ${p(m.name).split(' ')[0]}` })) }
  const top = [rows[1], rows[0], rows[2]].filter(Boolean)
  return <Reveal className="view lg-view">
    <div className="ct-row mo-row lg-grid">
      <section className="card lg-board">
        <div className="sec-h"><div><small className="ct-k">{p({ ar: `دوري الأسبوع ${wkNo}`, en: `League · week ${wkNo}` })}</small>
          <h1 className="h2">{p({ ar: `ينتهي بعد ${Math.floor(ms / 864e5)} يوم و${Math.floor(ms / 36e5) % 24} ساعة`, en: `Ends in ${Math.floor(ms / 864e5)}d ${Math.floor(ms / 36e5) % 24}h` })}</h1></div>
          {me && <span className="chip ok">{p({ ar: `أنت في المركز ${meI + 1}`, en: `You are #${meI + 1}` })}</span>}</div>
        {rows.length > 1 && <div className="lg-podium" ref={pod}>{top.map(m => { const r = rows.indexOf(m) + 1; return <div key={m.id} className={'lg-pod p' + r + (m.me ? ' me' : '')}><Avatar name={p(m.name)} hue={m.hue} size={46} /><b>{m.me ? p({ ar: 'أنت', en: 'You' }) : p(m.name).split(' ')[0]}</b><span className="num">{m.wk}</span><i className="num">{r}</i></div> })}</div>}
        <div className="lg-zone">{p({ ar: 'منطقة الوسام: المراكز 1 إلى 3', en: 'Badge zone: places 1 to 3' })}</div>
        <ol className="lg-list">
          {rows.map((m, i) => <li key={m.id} className={'lg-row' + (m.me ? ' me' : '') + (i === 2 ? ' cut' : '')} style={{ '--d': i * 60 + 'ms' }}>
            <span className="rk num">{i + 1}</span>
            <span className={'mo-face' + (online.has(m.id) ? ' on' : '')}><Avatar name={p(m.name)} hue={m.hue} size={40} /></span>
            <span className="nm"><b>{m.me ? p({ ar: 'أنت', en: 'You' }) : p(m.name)}</b><small className="muted">{m.me && i > 0 ? p({ ar: `تحتاج ${rows[i - 1].wk - m.wk + 1} نقطة لتتقدّم مركزًا`, en: `${rows[i - 1].wk - m.wk + 1} pts to move up` }) : online.has(m.id) ? p({ ar: 'يذاكر الآن', en: 'Studying now' }) : m.me ? p({ ar: 'في الصدارة. حافظ عليها', en: 'In the lead. Keep it' }) : p({ ar: `${dayXp(m.state, today())} نقطة اليوم`, en: `${dayXp(m.state, today())} pts today` })}</small></span>
            {!m.me && <button type="button" className="btn sm ghost lg-cheer" onClick={() => cheer(m)} aria-label={p({ ar: 'شجّعه', en: 'Cheer' })}><Icon name="sparkle" size={14} />{p({ ar: 'شجّع', en: 'Cheer' })}</button>}
            <b className="xp num">{m.wk}</b>
          </li>)}
        </ol>
        {rows.length <= 1 && <p className="muted">{p({ ar: 'لا يوجد زملاء في فريقك بعد. ادعُهم من لوحة الفريق.', en: 'No teammates yet. Invite them from the team page.' })}</p>}
        <p className="muted mo-note">{p({ ar: 'يبدأ الدوري كل أحد. المنافسة ودّية بين زملاء الفريق فقط، والكل يربح من هدف الفريق.', en: 'A new league starts every Sunday. Friendly, teammates only; everyone wins from the team goal.' })}{MODE === 'demo' ? ' · Demo' : ''}</p>
      </section>
      <section className="card lg-team">
        <Topo w={700} h={500} seed={6} />
        <small className="ct-k">{p({ ar: 'هدف الفريق المشترك', en: 'Shared team goal' })}</small>
        <h2 className="h2">{p({ ar: 'نصعد القمة معًا', en: 'We climb the summit together' })}</h2>
        <Mountain rows={rows} ratio={Math.min(1, sum / target)} />
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}><b className="num mo-big" dir="ltr"><Count to={sum} /> / {target.toLocaleString('en')}</b><small className="muted">{p({ ar: 'إذا وصلنا: درع لكل فرد', en: 'If we make it: a shield each' })}</small></div>
        <Bar value={Math.min(1, sum / target)} />
        <div className="lg-today">
          <b>{p({ ar: 'من ساهم اليوم', en: 'Who added points today' })}</b>
          {todayRows.length ? todayRows.map(m => <div key={m.id} className="lg-tr"><span>{m.me ? p({ ar: 'أنت', en: 'You' }) : p(m.name).split(' ')[0]}</span><span className={'lg-tbar tone-' + m.hue}><i style={{ width: (m.d / peak) * 100 + '%' }} /></span><span className="num">+{m.d}</span></div>)
            : <p className="muted">{p({ ar: 'لم يجمع أحد نقاطًا اليوم بعد. كن الأول.', en: 'No points yet today. Be the first.' })}</p>}
        </div>
      </section>
    </div>
  </Reveal>
}

/** The team goal as a mountain: a dashed trail to the flag, every teammate's face placed by their share of the climb. */
function Mountain({ rows, ratio }) {
  const { p } = useT()
  const path = useRef()
  const [pts, setPts] = useState([])
  useLayoutEffect(() => {
    const el = path.current; if (!el) return
    const L = el.getTotalLength(), max = Math.max(1, ...rows.map(r => r.wk))
    setPts(rows.map((m, i) => { const at = el.getPointAtLength(L * Math.max(0.03, Math.min(0.96, ratio * (0.35 + 0.65 * (m.wk / max))))); return { m, x: at.x + (i % 2 ? 7 : -7), y: at.y + (i % 3) * 3 } }))
  }, [rows, ratio])
  const draw = useRef()
  useEffect(() => { const el = draw.current; if (!el || reduce()) return; const L = el.getTotalLength(); gsap.fromTo(el, { strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDashoffset: L * (1 - ratio), duration: 1.6, ease: 'power3.out' }) }, [ratio])
  const HU = { lime: 'var(--lime)', sky: 'var(--sky, #7cc8ff)', amber: 'var(--amber, #ffb347)', violet: 'var(--violet, #b9a2ff)', rose: 'var(--rose, #ff6b7a)' }
  return <svg className="lg-mount" viewBox="0 0 300 160" role="img" aria-label={p({ ar: 'جبل هدف الفريق', en: 'Team goal mountain' })}>
    <path d="M0 158 L58 104 L92 122 L150 26 L206 98 L242 82 L300 158Z" className="m" />
    <path d="M150 26 L150 6 L168 12 L150 18" className="f" />
    <path ref={path} d="M12 152 Q58 116 92 122 T150 30" className="trail-all" />
    <path ref={draw} d="M12 152 Q58 116 92 122 T150 30" className="trail" />
    {pts.map(({ m, x, y }) => <g key={m.id} transform={`translate(${x} ${y})`} className={m.me ? 'me' : ''}><circle r={m.me ? 12 : 10} fill={HU[m.hue] || HU.sky} /><text y="4" textAnchor="middle">{(p(m.name) || '?').trim().charAt(0)}</text></g>)}
  </svg>
}
