/* Study planner — pick daily hours, days and time blocks; the hub lays the remaining lessons onto real
 * sessions until the deadline and turns them into alarms on the phone/computer (.ics, Google Calendar)
 * plus in-app/system notifications while the hub is alive. Visual-first: 3D week board, 24h dial, paint-grid. */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { Reveal, Count, toast, Dur } from '../components/ui.jsx'
import Seg from '../components/Seg.jsx'
import { LiquidButton, LiquidStepper, LiquidToggle, droplets } from '../components/liquid/Liquid.jsx'
import { CELLS, DAY_NAMES, PRESETS, defaultPlan, cellsFrom, slotsOf, dailyOf, mins, hhmm, projection, buildICS, googleLink, itemTitle, fmtTime, fmtDate, fmtDur, nextSession } from '../lib/schedule.js'
import { support, permission, askPermission, notify, registerSW } from '../lib/reminders.js'
import { download } from '../lib/notebook.js'
import { pick } from '../lib/i18n.jsx'
import { isContour } from '../components/contour/Topo.jsx'
import { toneOf } from '../components/CourseCard.jsx'

const hubUrl = () => location.href.split('#')[0]

/* ───────────── 24h dial: selected blocks as arcs, live clock hand */
function DayDial({ plan, lang }) {
  const R = 92, C = 120, slots = slotsOf(plan)
  const hand = useRef(), arcs = useRef()
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  const ang = m => (m / 1440) * 360 - 90
  const pt = (m, r = R) => { const a = ang(m) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] }
  const arc = (a, b) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); const large = b - a > 720 ? 1 : 0; return `M${x1} ${y1} A${R} ${R} 0 ${large} 1 ${x2} ${y2}` }
  const nm = now.getHours() * 60 + now.getMinutes()
  useLayoutEffect(() => {
    if (reduce() || !arcs.current) return
    const ps = arcs.current.querySelectorAll('path')
    ps.forEach(p => { const len = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out' }) })
  }, [plan.cells.join()])
  const total = dailyOf(plan)
  return <svg className="dial" viewBox="0 0 240 240" width="240" height="240" role="img" aria-label={lang === 'ar' ? 'ساعات المذاكرة على مدار اليوم' : 'Study hours around the day'}>
    <defs>
      <radialGradient id="dialG" cx="50%" cy="38%" r="70%"><stop offset="0" stopColor="var(--glass-bg-strong)" /><stop offset="1" stopColor="var(--glass-bg)" /></radialGradient>
      <linearGradient id="arcG" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#c6f24d" /><stop offset="1" stopColor="#22c37a" /></linearGradient>
    </defs>
    <circle cx={C} cy={C} r="112" fill="url(#dialG)" stroke="var(--glass-border-out)" />
    <circle cx={C} cy={C} r={R} fill="none" stroke="var(--line-soft)" strokeWidth="16" />
    {/* night band */}
    <path d={arc(0, 360)} fill="none" stroke="var(--info-soft)" strokeWidth="16" />
    <path d={arc(1260, 1439.9)} fill="none" stroke="var(--info-soft)" strokeWidth="16" />
    {Array.from({ length: 24 }, (_, h) => { const [x1, y1] = pt(h * 60, 104), [x2, y2] = pt(h * 60, h % 6 ? 100 : 96); return <line key={h} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--muted)" strokeWidth={h % 6 ? 1 : 2} strokeLinecap="round" /> })}
    {[0, 6, 12, 18].map(h => { const [x, y] = pt(h * 60, 66); return <text key={h} x={x} y={y + 4} textAnchor="middle" className="dial-n">{String(h).padStart(2, '0')}</text> })}
    <g ref={arcs}>{slots.map(s => <path key={s.start} d={arc(mins(s.start), Math.min(1439.9, mins(s.start) + s.min))} fill="none" stroke="url(#arcG)" strokeWidth="16" strokeLinecap="round" />)}</g>
    <g ref={hand} style={{ transformOrigin: '120px 120px', transform: `rotate(${(nm / 1440) * 360}deg)` }}>
      <line x1={C} y1={C} x2={C} y2={C - 80} stroke="var(--rose)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={C} cy={C - 80} r="4" fill="var(--rose)" />
    </g>
    <circle cx={C} cy={C} r="40" fill="var(--glass-bg-strong)" stroke="var(--glass-border-out)" />
    <text x={C} y={C - 2} textAnchor="middle" className="dial-big">{fmtDur(total, lang) || '0'}</text>
    <text x={C} y={C + 16} textAnchor="middle" className="dial-sm">{lang === 'ar' ? 'في اليوم' : 'per day'}</text>
  </svg>
}

/* ───────────── half-hour paint grid */
const BANDS = [
  { id: 'm', icon: 'sun', ar: 'الصباح', en: 'Morning', from: 5, to: 12 },
  { id: 'a', icon: 'briefcase', ar: 'الظهر والعصر', en: 'Afternoon', from: 12, to: 18 },
  { id: 'e', icon: 'moon', ar: 'مساءً', en: 'Evening', from: 18, to: 24 }
]
function TimeGrid({ cells, onChange }) {
  const { p } = useT()
  const sel = useMemo(() => new Set(cells), [cells])
  const paint = useRef(null)
  const apply = (c, el) => {
    const want = paint.current; if (want == null) return
    if (sel.has(c) === want) return
    const next = new Set(sel); want ? next.add(c) : next.delete(c)
    onChange([...next].sort((a, b) => mins(a) - mins(b)))
    if (el && !reduce()) gsap.fromTo(el, { scale: want ? 0.6 : 1.15 }, { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' })
  }
  useEffect(() => { const up = () => { paint.current = null }; addEventListener('pointerup', up); return () => removeEventListener('pointerup', up) }, [])
  return <div className="tgrid" onPointerLeave={() => { /* keep painting state until pointerup */ }}>
    {BANDS.map(b => <div key={b.id} className={'tg-band b-' + b.id}>
      <span className="tg-lbl"><Icon name={b.icon} size={16} />{p({ ar: b.ar, en: b.en })}</span>
      <div className="tg-row" dir="ltr">
        {Array.from({ length: b.to - b.from }, (_, i) => b.from + i).map(h => <div key={h} className="tg-hour">
          <span className="tg-h num">{String(h).padStart(2, '0')}</span>
          <div className="tg-halves">{[0, 30].map(m => { const c = hhmm(h * 60 + m); const on = sel.has(c)
            return <button key={m} type="button" className={'tg-c' + (on ? ' on' : '')} aria-pressed={on} aria-label={c}
              onPointerDown={e => { e.preventDefault(); paint.current = !on; e.currentTarget.releasePointerCapture?.(e.pointerId); apply(c, e.currentTarget) }}
              onPointerEnter={e => apply(c, e.currentTarget)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); paint.current = !on; apply(c, e.currentTarget); paint.current = null } }} />
          })}</div>
        </div>)}
      </div>
    </div>)}
  </div>
}

/* ───────────── Contour week grid (approved v2): 7 days × your hours, one coloured block per course in each session */
function WeekGrid({ assigned, lang, p }) {
  const [mode, setMode] = useState('week')
  const days = useMemo(() => {
    const out = []; const d = new Date(); d.setHours(0, 0, 0, 0)
    for (let i = 0; i < 7; i++) { const x = new Date(d); x.setDate(d.getDate() + i); const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; out.push({ k, d: x, list: assigned.filter(s => s.date === k) }) }
    return out
  }, [assigned])
  const hours = useMemo(() => [...new Set(assigned.filter(s => days.some(d => d.k === s.date)).map(s => s.slot.start.slice(0, 2)))].sort(), [assigned, days])
  const shown = mode === 'day' ? days.slice(0, 1) : days
  const groups = s => { const m = new Map(); s.items.forEach(w => { const g = m.get(w.c.id) || { c: w.c, list: [], min: 0 }; g.list.push(w); g.min += w.cost || 0; m.set(w.c.id, g) }); return [...m.values()] }
  const label = g => { const ls = g.list.filter(w => w.kind === 'lesson'); if (!ls.length) { const w = g.list[0]; return w.part ? `${w.part}/${w.parts}` : '' } const a = ls[0].l, b = ls[ls.length - 1].l; return `${a.si + 1}.${a.li + 1}${ls.length > 1 ? '–' + (b.si + 1) + '.' + (b.li + 1) : ''}` }
  if (!hours.length) return null
  return <section className="card ct-wk">
    <div className="sec-h"><h2 className="h2"><Icon name="calendar" />{p({ ar: 'أسبوعك', en: 'Your week' })}</h2>
      <Seg size="sm" value={mode} onChange={setMode} ariaLabel={p({ ar: 'العرض', en: 'View' })} items={[{ id: 'week', label: p({ ar: 'أسبوع', en: 'Week' }) }, { id: 'day', label: p({ ar: 'يوم', en: 'Day' }) }]} /></div>
    <div className="ct-wk-grid" style={{ '--cols': shown.length }}>
      <span />
      {shown.map((x, i) => <span key={x.k} className={'ct-wk-day' + (i === 0 ? ' today' : '')}><small>{x.d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long' })}</small><b className="num">{x.d.getDate()}</b></span>)}
      {hours.map(h => <Fragment key={h}>
        <span className="ct-wk-h num" dir="ltr">{h}:00</span>
        {shown.map(x => { const ss = x.list.filter(s => s.slot.start.slice(0, 2) === h)
          return <div key={x.k + h} className={'ct-wk-cell' + (x.list.length ? '' : ' off')}>
            {ss.flatMap(s => groups(s).map(g => { const first = g.list.find(w => w.kind === 'lesson')
              const Tag = first ? 'a' : 'span'
              return <Tag key={s.id + g.c.id} className={'ct-wk-b tone-' + toneOf(g.c.id)} href={first ? `#lesson-${g.c.id}-${first.l.id}` : undefined} title={g.list.map(w => itemTitle(w, lang)).join('\n')}>
                <b><bdi>{pick(g.c.title, lang).replace(/^(أساسيات|مقدمة في|Intro to|Introduction to)\s+/i, '').split(' ').slice(0, 2).join(' ')}</bdi></b>
                <span className="num ct-wk-r" dir="ltr">{label(g)}</span>
                <small>{fmtDur(Math.round(g.min), lang)}</small>
              </Tag> }))}
            {!x.list.length && <Icon name="moon" size={14} />}
          </div> })}
      </Fragment>)}
    </div>
  </section>
}

/* ───────────── 3D week board: next 7 days with their sessions */
function WeekBoard({ assigned, lang }) {
  const ref = useRef()
  const days = useMemo(() => {
    const out = []; const d = new Date(); d.setHours(0, 0, 0, 0)
    for (let i = 0; i < 7; i++) { const x = new Date(d); x.setDate(d.getDate() + i); const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; out.push({ k, d: x, list: assigned.filter(s => s.date === k) }) }
    return out
  }, [assigned])
  // zoom the board to the chosen hours (±1h) so blocks are tall enough to read
  const ss = assigned.map(s => mins(s.slot.start)), ee = assigned.map(s => mins(s.slot.start) + s.min)
  const lo = ss.length ? Math.max(0, Math.floor(Math.min(...ss) / 60) * 60 - 60) : 5 * 60
  const hi = ee.length ? Math.min(1440, Math.ceil(Math.max(...ee) / 60) * 60 + 60) : 1440
  useLayoutEffect(() => {
    const el = ref.current; if (!el || reduce()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { rotateX: 48, y: 30, opacity: 0 }, { rotateX: 16, y: 0, opacity: 1, duration: 1.3, ease: 'elastic.out(1, 0.7)' })
      gsap.from('.wb-block', { scaleY: 0, opacity: 0, transformOrigin: '50% 0%', duration: 0.7, ease: 'back.out(2)', stagger: 0.05, delay: 0.35 })
    }, el)
    return () => ctx.revert()
  }, [assigned.length])
  return <div className="wb-stage">
    <div className="wb" ref={ref}>
      {days.map((x, i) => <div key={x.k} className={'wb-col' + (i === 0 ? ' today' : '') + (x.list.length ? '' : ' off')}>
        <div className="wb-day"><b>{x.d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'short' })}</b><span className="num">{x.d.getDate()}</span></div>
        <div className="wb-track" style={{ '--rows': Math.max(1, (hi - lo) / 60) }}>
          {x.list.map(s => { const top = (mins(s.slot.start) - lo) / (hi - lo) * 100, h = Math.max(7, s.min / (hi - lo) * 100)
            const first = s.items[0]
            return <div key={s.id} className="wb-block" style={{ top: top + '%', height: h + '%' }} title={s.items.map(w => itemTitle(w, lang)).join('\n')}>
              <span className="num" dir="ltr">{s.slot.start}</span>
              {first && <small dir="ltr">{first.kind === 'lesson' ? `${first.l.si + 1}.${first.l.li + 1}` : pick(first.c.title, lang).split(' ')[0]}{s.items.length > 1 ? ` +${s.items.length - 1}` : ''}</small>}
            </div> })}
          {!x.list.length && <span className="wb-rest"><Icon name="moon" size={16} /></span>}
        </div>
      </div>)}
    </div>
    <div className="wb-floor" aria-hidden />
  </div>
}

/* ───────────── deadline runway: today → projected finish → deadline */
function Runway({ start, finish, deadline, lang }) {
  const t0 = new Date().setHours(0, 0, 0, 0), t1 = new Date(deadline + 'T00:00:00').getTime()
  const f = finish ? new Date(finish + 'T00:00:00').getTime() : null
  const span = Math.max(1, t1 - t0)
  const fx = f ? Math.min(1.08, (f - t0) / span) : 1.08
  const bar = useRef(), pin = useRef()
  useLayoutEffect(() => {
    if (reduce()) return
    gsap.fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power3.out' })
    gsap.fromTo(pin.current, { y: -26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: 0.7, ease: 'bounce.out' })
  }, [finish])
  const ok = f && f <= t1
  return <div className="runway" dir="ltr">
    <div className="rw-track"><i ref={bar} className={'rw-fill' + (ok ? ' ok' : ' late')} style={{ width: Math.min(100, fx * 100) + '%' }} /></div>
    <span className="rw-mark start"><b>{lang === 'ar' ? 'اليوم' : 'Today'}</b></span>
    <span ref={pin} className={'rw-pin' + (ok ? ' ok' : ' late')} style={{ left: `min(calc(100% - 8px), ${Math.min(100, fx * 100)}%)` }}><Icon name="flag" size={16} accent="none" /><b>{finish ? new Date(finish + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' }) : '—'}</b></span>
    <span className="rw-mark end"><b>{new Date(deadline + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' })}</b><small>{lang === 'ar' ? 'الموعد النهائي' : 'Deadline'}</small></span>
  </div>
}

export default function PlannerView({ data, store }) {
  const { p, t, lang } = useT()
  const plan = store.state.plan || defaultPlan()
  const set = patch => store.setPlan({ ...plan, ...patch })
  const deadline = data.hub.path.deadline
  const pr = useMemo(() => projection(data, store.state, plan), [data, store.state.done, plan])
  const slots = slotsOf(plan)
  const chosen = dailyOf(plan)
  const [perm, setPerm] = useState(permission())
  const sup = support()
  const [installEvt, setInstallEvt] = useState(null)
  const upcoming = pr.sessions.filter(s => s.items.length).slice(0, 6)
  const icsSessions = pr.sessions // every session until the deadline (new courses land in later sessions)
  const nx = nextSession(plan, deadline)

  useEffect(() => { const h = e => { e.preventDefault(); setInstallEvt(e) }; addEventListener('beforeinstallprompt', h); return () => removeEventListener('beforeinstallprompt', h) }, [])
  useEffect(() => { if (!store.state.plan) store.setPlan(plan) }, [])

  const setDaily = v => {
    const target = v * 30
    if (chosen === plan.daily && slots.length) {
      // keep the blocks in sync: grow/shrink the last block
      const last = slots[slots.length - 1]
      const others = plan.cells.filter(c => mins(c) < mins(last.start))
      const need = target - (chosen - last.min)
      set({ daily: target, cells: need > 0 ? [...others, ...cellsFrom(last.start, need)] : others.slice(0, target / 30) })
    } else set({ daily: target })
  }
  const toggleDay = (d, ev) => {
    const days = plan.days.includes(d) ? plan.days.filter(x => x !== d) : [...plan.days, d].sort()
    set({ days })
    if (!reduce()) gsap.fromTo(ev.currentTarget, { scale: 0.8, rotate: plan.days.includes(d) ? 0 : -8 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)' })
  }
  const preset = pz => set({ cells: cellsFrom(pz.from, plan.daily) })
  const enableNotif = async (on, btn) => {
    if (!on) { set({ notify: false }); return }
    let pm = permission()
    if (pm !== 'granted') pm = await askPermission()
    setPerm(pm)
    if (pm === 'granted') { await registerSW(); set({ notify: true }); notify(p({ ar: 'فُعّلت التذكيرات ✓', en: 'Reminders are on ✓' }), p({ ar: 'سأرسل إليك تنبيهًا قبل كل جلسة وفي بدايتها، ما دام الـ Hub مفتوحًا.', en: 'You will get a ping before and at each session while the hub is open.' }), { tag: 'hello' }) }
    else toast(p({ ar: 'رفض المتصفح الإشعارات. فعّلها من إعدادات الموقع.', en: 'Notifications were blocked. Allow them in site settings.' }))
  }
  const dlICS = () => { download('study-plan.ics', buildICS(icsSessions, plan, { lang, url: hubUrl() + '#plan' }), 'text/calendar'); toast(p({ ar: `نُزّل ملف يحتوي على ${icsSessions.length} موعد`, en: `Downloaded ${icsSessions.length} sessions` })) }

  return <Reveal className="view planner">
    <section className="pl-hero glass">
      <div className="stack" style={{ gap: 10 }}>
        <span className="eyebrow"><Icon name="calendar" size={16} />{p({ ar: 'جدول المذاكرة', en: 'Study planner' })}</span>
        <h1 className="h1 display">{p({ ar: 'حدّد وقتك، ويرتّب الـ Hub الباقي', en: 'Pick your time, the hub plans the rest' })}</h1>
        <p className="lead">{p({ ar: 'اختر ساعاتك اليومية، والأيام، والأوقات. سنوزّع الدروس المتبقية على مواعيدك ونضعها تنبيهات على الهاتف والكمبيوتر.', en: 'Choose your daily hours, days and time blocks. Remaining lessons are laid onto your sessions and become alarms on your phone and computer.' })}</p>
        {nx && <div className="pl-next"><span className="pulse" aria-hidden /><span className="dotlist"><b>{p({ ar: 'الجلسة التالية', en: 'Next session' })}</b><span>{fmtDate(nx.start, lang)}</span><span className="num"><bdi>{fmtTime(nx.start, lang)}</bdi></span><span className="num">{fmtDur(nx.min, lang)}</span></span></div>}
      </div>
      <WeekBoard assigned={pr.sessions} lang={lang} />
    </section>

    <div className="grid12">
      <section className="card col-7 pl-step">
        <div className="sec-h"><h2 className="h2"><span className="pl-n">1</span>{p({ ar: 'كم ساعة في اليوم؟', en: 'How many hours a day?' })}</h2>
          <LiquidStepper value={plan.daily / 30} min={1} max={16} label={p({ ar: 'في اليوم', en: 'per day' })} format={v => fmtDur(v * 30, lang)} onChange={setDaily} /></div>
        <div className="sec-h"><h2 className="h2"><span className="pl-n">2</span>{p({ ar: 'أي أيام؟', en: 'Which days?' })}</h2><span className="chip num">{plan.days.length} {p({ ar: 'أيام', en: 'days' })}</span></div>
        <div className="pl-days">{[0, 1, 2, 3, 4, 5, 6].map(d => <button key={d} type="button" className={'pl-day' + (plan.days.includes(d) ? ' on' : '')} aria-pressed={plan.days.includes(d)} onClick={e => toggleDay(d, e)}><b>{DAY_NAMES[lang === 'ar' ? 'arShort' : 'en'][d]}</b><small>{lang === 'ar' ? DAY_NAMES.ar[d] : ''}</small></button>)}</div>
        <div className="sec-h"><h2 className="h2"><span className="pl-n">3</span>{p({ ar: 'أي ساعات؟', en: 'Which hours?' })}</h2>
          <span className={'chip num ' + (chosen === plan.daily ? 'ok' : 'gold')}>{fmtDur(chosen, lang) || '0'} / {fmtDur(plan.daily, lang)}</span></div>
        <p className="muted">{p({ ar: 'اسحب على المربعات لتلوين وقتك. كل مربع = نصف ساعة.', en: 'Drag across the cells to paint your time. Each cell = 30 minutes.' })}</p>
        <div className="row">{PRESETS.map(pz => <button key={pz.id} type="button" className="chip" onClick={() => preset(pz)}><Icon name={pz.icon} size={14} />{p({ ar: pz.ar, en: pz.en })} <span className="num" dir="ltr">{pz.from}</span></button>)}
          <button type="button" className="chip" onClick={() => set({ cells: [] })}><Icon name="undo" size={14} />{p({ ar: 'حذف', en: 'Clear' })}</button></div>
        <TimeGrid cells={plan.cells} onChange={cells => set({ cells })} />
      </section>

      <section className="card col-5 pl-side">
        <DayDial plan={plan} lang={lang} />
        <div className="pl-slots">{slots.length ? slots.map(s => <span key={s.start} className="pl-slot"><Icon name="clock" size={14} /><span className="num" dir="ltr">{s.start} → {hhmm(mins(s.start) + s.min)}</span></span>) : <span className="muted">{p({ ar: 'لم تختر وقتًا بعد', en: 'No time chosen yet' })}</span>}</div>
        {/* reminder + pace as two visual setting tiles (were two plain rows) */}
        <div className="pl-tile">
          <div className="pl-tile-h"><span className="pl-tile-ic"><Icon name="bell" size={20} /></span><span className="t"><b>{p({ ar: 'نبّهني قبلها بـ', en: 'Remind me before' })}</b><small className="muted">{p({ ar: 'تنبيه قبل الجلسة + تنبيه عند بدئها', en: 'One alert before + one at start' })}</small></span></div>
          <div className="pl-lead-vis" aria-hidden="true" style={{ '--k': [5, 10, 15, 30].indexOf(plan.lead) / 3 }}>
            <span className="bell"><Icon name="bell" size={14} /></span><span className="rail"><i /></span><span className="gap num">{fmtDur(plan.lead, lang)}</span><span className="start"><Icon name="play" size={12} /></span>
          </div>
          <Seg size="sm" value={plan.lead} onChange={v => set({ lead: v })} ariaLabel="lead" items={[5, 10, 15, 30].map(v => ({ id: v, label: fmtDur(v, lang) }))} />
        </div>
        <div className="pl-tile">
          <div className="pl-tile-h"><span className="pl-tile-ic"><Icon name="clock" size={20} /></span><span className="t"><b>{p({ ar: 'سرعة المذاكرة', en: 'Study pace' })}</b><small className="muted">{p({ ar: 'فيديو + ملاحظات + تجربة', en: 'Video + notes + practice' })}</small></span></div>
          <div className="pl-pace-vis" style={{ '--pace': plan.pace }}>
            <div className="row1"><span>{p({ ar: 'فيديو', en: 'Video' })}</span><i className="bar v" /><Dur min={1} /></div>
            <div className="row1"><span>{p({ ar: 'مذاكرة', en: 'Study' })}</span><i className="bar s" /><Dur min={plan.pace} /></div>
          </div>
          <Seg size="sm" value={plan.pace} onChange={v => set({ pace: v })} ariaLabel="pace" items={[{ id: 1, label: '1×' }, { id: 1.5, label: '1.5×' }, { id: 2, label: '2×' }]} />
        </div>
      </section>
    </div>

    {isContour() && <WeekGrid assigned={pr.sessions} lang={lang} p={p} />}

    <section className={'card pl-proj ' + (pr.ok ? 'ok' : 'late')}>
      <div className="sec-h"><h2 className="h2"><Icon name="flag" />{p({ ar: 'متى ستنتهي؟', en: 'When will you finish?' })}</h2>
        <span className={'chip ' + (pr.ok ? 'ok' : 'bad')}><Icon name={pr.ok ? 'check-circle' : 'warning'} size={14} />{pr.ok ? p({ ar: 'قبل الموعد النهائي', en: 'Before the deadline' }) : p({ ar: 'الوقت غير كافٍ', en: 'Not enough time' })}</span></div>
      <Runway finish={pr.finish} deadline={deadline} lang={lang} />
      <div className="pl-stats">
        <div><b><Count to={Math.round(pr.need / 60)} /></b><span>{p({ ar: 'ساعة مذاكرة متبقية', en: 'study hours left' })}</span></div>
        <div><b><Count to={Math.round(pr.cap / 60)} /></b><span>{p({ ar: 'ساعة في جدولك حتى الموعد النهائي', en: 'hours scheduled until deadline' })}</span></div>
        <div><b><Count to={pr.studyDays} /></b><span>{p({ ar: 'يوم مذاكرة', en: 'study days' })}</span></div>
        <div><b>{fmtDur(pr.perDayNeeded, lang) || '0'}</b><span>{p({ ar: 'المطلوب يوميًا كي تلحق', en: 'needed per day to make it' })}</span></div>
      </div>
      {!pr.ok && <p className="pl-warn"><Icon name="bulb" size={18} />{p({ ar: `زِد وقتك إلى ${fmtDur(pr.perDayNeeded, lang)} يوميًا، أو أضف أيامًا، أو اجعل السرعة 1×.`, en: `Raise to ${fmtDur(pr.perDayNeeded, lang)} a day, add days, or set pace to 1×.` })}</p>}
    </section>

    <section className="card">
      <div className="sec-h"><h2 className="h2"><Icon name="task" />{p({ ar: 'الجلسات التالية', en: 'Upcoming sessions' })}</h2><span className="chip">{p({ ar: 'الدروس موزّعة تلقائيًا', en: 'Lessons auto-assigned' })}</span></div>
      <ol className="pl-agenda">{upcoming.map((s, i) => <li key={s.id} style={{ '--i': i }}>
        <span className="pl-when"><b>{fmtDate(s.start, lang)}</b><span className="num" dir="ltr">{fmtTime(s.start, lang)} · {fmtDur(s.min, lang)}</span></span>
        <ul>{s.items.map((w, j) => <li key={j}>{w.kind === 'lesson' ? <a href={`#lesson-${w.c.id}-${w.l.id}`}>{itemTitle(w, lang)}</a> : <span>{itemTitle(w, lang)}</span>}<small className="num">{fmtDur(w.cost, lang)}</small></li>)}</ul>
      </li>)}</ol>
      {!upcoming.length && <p className="muted">{p({ ar: 'اختر أيامًا وساعات كي نوزّع الدروس.', en: 'Choose days and hours to lay out the lessons.' })}</p>}
    </section>

    <section className="card pl-remind">
      <div className="sec-h"><h2 className="h2"><Icon name="bell" />{p({ ar: 'دع الهاتف والكمبيوتر يذكّرانك', en: 'Let your phone and computer remind you' })}</h2></div>
      <div className="pl-ways">
        <article className="pl-way best">
          <span className="pl-badge">{p({ ar: 'الأقوى', en: 'Most reliable' })}</span>
          <div className="pl-way-ic"><Icon name="calendar" size={28} /></div>
          <h3>{p({ ar: 'ملف تقويم بالتنبيهات', en: 'Calendar file with alarms' })}</h3>
          <ul className="pl-bul">
            <li><b>{p({ ar: 'متى يرن:', en: 'Rings:' })}</b> {p({ ar: `قبل الجلسة بـ ${plan.lead} دقائق + عند بدئها`, en: `${plan.lead} min before + at start` })}</li>
            <li><b>{p({ ar: 'بداخله:', en: 'Contains:' })}</b> {p({ ar: `${icsSessions.length} جلسة، وفي كل جلسة دروسها مكتوبة`, en: `${icsSessions.length} sessions, each listing its lessons` })}</li>
            <li><b>iPhone / Mac:</b> {p({ ar: 'افتح الملف ← Add All', en: 'Open the file → Add All' })}</li>
            <li><b>Outlook:</b> {p({ ar: 'افتح الملف ← Save & Close', en: 'Open the file → Save & Close' })}</li>
            <li><b>{p({ ar: 'المتصفح مغلق؟', en: 'Browser closed?' })}</b> {p({ ar: 'لا بأس، فالتقويم هو الذي يرن', en: 'Fine, the calendar rings' })}</li>
          </ul>
          <LiquidButton color="lime" icon="download" label={p({ ar: 'نزّل ملف التقويم', en: 'Download calendar file' })} doneLabel={p({ ar: 'نُزّل', en: 'Downloaded' })} revert={1600} disabled={!icsSessions.length} onAction={dlICS} />
        </article>
        <article className="pl-way">
          <div className="pl-way-ic g"><Icon name="globe" size={28} /></div>
          <h3>Google Calendar</h3>
          <ul className="pl-bul">
            <li><b>{p({ ar: 'مناسب لـ:', en: 'Best for:' })}</b> Android + Gmail</li>
            <li><b>{p({ ar: 'كل زر:', en: 'Each button:' })}</b> {p({ ar: 'موعد يتكرر في أيامك حتى الموعد النهائي', en: 'one event repeating on your days until the deadline' })}</li>
            <li><b>{p({ ar: 'التنبيه:', en: 'Alert:' })}</b> {p({ ar: 'يأخذ تنبيه Google الافتراضي، ويمكنك تغييره قبل الحفظ', en: 'uses your Google default alert; change it before saving' })}</li>
          </ul>
          <div className="row">{slots.map(s => { const u = googleLink(s, plan, deadline, { lang, url: hubUrl() + '#plan' }); return u && <a key={s.start} className="btn sm ghost" href={u} target="_blank" rel="noopener"><Icon name="external" size={15} /><span className="num" dir="ltr">{s.start}</span></a> })}</div>
        </article>
        <article className="pl-way">
          <div className="pl-way-ic v"><Icon name="bell" size={28} /></div>
          <h3>{p({ ar: 'إشعارات من الـ Hub', en: 'Hub notifications' })}</h3>
          <ul className="pl-bul">
            <li><b>{p({ ar: 'تعمل:', en: 'Works:' })}</b> {p({ ar: 'ما دام الـ Hub مفتوحًا ولو في تبويب في الخلفية', en: 'while the hub is open, even in a background tab' })}</li>
            <li><b>{p({ ar: 'الحالة:', en: 'Status:' })}</b> {perm === 'granted' ? p({ ar: 'مسموحة ✓', en: 'Allowed ✓' }) : perm === 'denied' ? p({ ar: 'مرفوضة من المتصفح', en: 'Blocked by the browser' }) : perm === 'unsupported' ? p({ ar: 'هذا المتصفح لا يدعمها', en: 'Not supported here' }) : p({ ar: 'لم تُفعَّل بعد', en: 'Not enabled yet' })}</li>
            {sup.framed && <li><b>{p({ ar: 'ملاحظة:', en: 'Note:' })}</b> {p({ ar: 'قد تُمنع الإشعارات داخل صفحة Claude. افتح نسخة GitHub Pages.', en: 'Inside a Claude page notifications may be blocked. Use the GitHub Pages copy.' })}</li>}
            {sup.ios && !sup.standalone && <li><b>iPhone:</b> {p({ ar: 'يجب إضافة الـ Hub إلى الشاشة الرئيسية أولًا', en: 'Add the hub to the Home Screen first' })}</li>}
          </ul>
          <div className="row"><LiquidToggle on={!!plan.notify && perm === 'granted'} labelOff={p({ ar: 'مقفولة', en: 'Off' })} labelOn={p({ ar: 'مفعّلة', en: 'On' })} iconOff="lock" iconOn="check" onChange={enableNotif} />
            <button type="button" className="btn sm ghost" disabled={perm !== 'granted'} onClick={e => { droplets(e.currentTarget, '#3fae86'); notify(p({ ar: 'تجربة تذكير', en: 'Test reminder' }), p({ ar: 'التذكيرات تعمل الآن.', en: 'Reminders work.' }), { tag: 'test' }) }}><Icon name="play" size={15} />{p({ ar: 'جرّب', en: 'Test' })}</button></div>
        </article>
        <article className="pl-way">
          <div className="pl-way-ic a"><Icon name="laptop" size={28} /></div>
          <h3>{p({ ar: 'ثبّت الـ Hub كتطبيق', en: 'Install the hub as an app' })}</h3>
          <ul className="pl-bul">
            <li><b>iPhone:</b> {p({ ar: 'Safari ← زر المشاركة ← Add to Home Screen', en: 'Safari → Share → Add to Home Screen' })}</li>
            <li><b>Android:</b> {p({ ar: 'Chrome ← ⋮ ← Install app', en: 'Chrome → ⋮ → Install app' })}</li>
            <li><b>{p({ ar: 'كمبيوتر:', en: 'Computer:' })}</b> {p({ ar: 'أيقونة التثبيت في شريط العنوان', en: 'install icon in the address bar' })}</li>
            <li><b>{p({ ar: 'الفائدة:', en: 'Why:' })}</b> {p({ ar: 'أيقونة على الشاشة + يعمل دون اتصال + إشعارات على iPhone', en: 'home icon + offline + notifications on iPhone' })}</li>
          </ul>
          {installEvt ? <LiquidButton color="info" icon="download" label={p({ ar: 'ثبّته الآن', en: 'Install now' })} onAction={async () => { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null) }} /> : sup.standalone ? <span className="chip ok"><Icon name="check" size={14} />{p({ ar: 'مثبّت', en: 'Installed' })}</span> : null}
        </article>
      </div>
      <div className="pl-limits">
        <b><Icon name="info" size={18} />{p({ ar: 'الحدود بوضوح', en: 'Honest limits' })}</b>
        <ul className="pl-bul">
          <li><b>{p({ ar: 'المتصفح مغلق تمامًا:', en: 'Browser fully closed:' })}</b> {p({ ar: 'لا يستطيع الموقع نفسه إرسال إشعار. التقويم هو الذي يرن.', en: 'the site itself cannot ping you. The calendar does.' })}</li>
          <li><b>{p({ ar: 'إشعار Push حقيقي:', en: 'Real push:' })}</b> {p({ ar: 'يحتاج إلى سيرفر صغير يرسل في الموعد. الـ Hub جاهز لذلك إن أردنا إضافته.', en: 'needs a small server to send at the right time. The hub is ready for it.' })}</li>
          <li><b>{p({ ar: 'غيّرت الجدول؟', en: 'Changed the plan?' })}</b> {p({ ar: 'نزّل الملف مرة أخرى. إذا غيّرت الساعات، فاحذف المواعيد القديمة من التقويم.', en: 'download again. If the hours changed, delete the old events first.' })}</li>
        </ul>
      </div>
    </section>
  </Reveal>
}
