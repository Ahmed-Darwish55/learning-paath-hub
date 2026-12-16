/* Study rooms (approved mock-up, tab غرفة المذاكرة).
   #room        → lobby: three rooms, who is inside each one right now
   #room-<id>   → the room: everyone at one table around a shared focus timer, what each is studying,
                  quick cheers that float up, a short chat, and a 1-on-1 quiz duel.
   Realtime via lib/live.js (Supabase Realtime presence + broadcast; simulated teammates in demo mode). */
import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, toast, EmptyState } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { Avatar } from './Account.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { useAccount } from '../lib/cloud.js'
import { useLive, useRoom, ROOMS, setWhere, BOT_IDS } from '../lib/live.js'
import { today } from '../lib/store.js'
import { lessonsOf } from '../lib/data.js'
import { copyText } from '../components/ui.jsx'
import Topo from '../components/contour/Topo.jsx'
import '../styles/motivation.css'

const nm = (n, p) => (n && typeof n === 'object' ? p(n) : n || '')
const HUE = ['sky', 'amber', 'violet', 'rose']
const hueFor = uid => (uid && BOT_IDS.includes(uid) ? HUE[BOT_IDS.indexOf(uid)] : HUE[[...String(uid || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % HUE.length])

export default function RoomView({ data, store, route }) {
  const { p } = useT()
  const a = useAccount()
  if (!a.user) return <Reveal className="view"><EmptyState icon="group" title={p({ ar: 'سجّل الدخول لتذاكر مع زملائك', en: 'Sign in to study with your teammates' })} href="#account" cta={p({ ar: 'تسجيل الدخول', en: 'Sign in' })} /></Reveal>
  const room = ROOMS.find(r => r.id === route.room)
  return room ? <Room key={room.id} room={room} data={data} store={store} /> : <Lobby />
}

/* ---------------------------------------------------------------- lobby */
function Lobby() {
  const { p } = useT()
  const live = useLive()
  useEffect(() => { setWhere({ room: null, label: { ar: 'يختار غرفة مذاكرة', en: 'Choosing a study room' } }) }, [])
  return <Reveal className="view rm-view">
    <section className="card ct-hero rm-hero">
      <Topo w={1200} h={360} seed={9} />
      <div><small className="ct-k">{p({ ar: 'ذاكر مع زملائك', en: 'Study together' })}</small>
        <h1 className="h1 display">{p({ ar: 'غرف المذاكرة', en: 'Study rooms' })}</h1>
        <p className="lead">{p({ ar: 'مؤقّت تركيز واحد للجميع، وترى من حاضر وأي درس يفتحه، وترسل تشجيعًا بضغطة.', en: 'One focus timer for everyone. See who is here and what they study, and cheer with one tap.' })}</p></div>
    </section>
    <div className="rm-lobby">
      {ROOMS.map((r, i) => { const inside = live.people.filter(x => x.room === r.id && !x.away); return <a key={r.id} className="card link rm-door" href={'#room-' + r.id} style={{ '--d': i * 80 + 'ms' }}>
        <span className="rm-door-ic"><Icon name={['clock', 'network', 'quiz'][i]} size={28} /></span>
        <b className="h3">{p(r)}</b><small className="muted">{p({ ar: r.dAr, en: r.dEn })}</small>
        <span className="mo-faces sm">{inside.slice(0, 4).map(x => <span key={x.uid} className="mo-face on"><Avatar name={nm(x.name, p)} hue={hueFor(x.uid)} size={30} /></span>)}<small className="muted">{inside.length ? p({ ar: `${inside.length} بالداخل`, en: `${inside.length} inside` }) : p({ ar: 'فارغة، ادخل أولًا', en: 'Empty, go in first' })}</small></span>
        <span className="btn sm">{p({ ar: 'ادخل', en: 'Enter' })}<Icon name="chevron" size={16} className="ic-flip" /></span>
      </a> })}
    </div>
  </Reveal>
}

/* ---------------------------------------------------------------- the room */
function Room({ room, data, store }) {
  const { p, lang } = useT()
  const live = useLive()
  const st = store.state
  // what I am studying: the last lesson I opened
  const myLabel = useMemo(() => {
    const m = (st.last || '').match(/^#lesson-([a-z0-9]+)-(.+)$/); const c = m && data.courses[m[1]]; const l = c && lessonsOf(c).find(x => x.id === m[2])
    return l ? { ar: 'يذاكر: ' + l.ar, en: 'Studying: ' + l.title } : { ar: 'في الغرفة', en: 'In the room' }
  }, [st.last]) // eslint-disable-line react-hooks/exhaustive-deps
  const { members, feed, floats, timer, duel, api } = useRoom(room.id, { label: myLabel, room: room.id })
  useEffect(() => { setWhere({ room: room.id, label: { ar: 'في ' + room.ar, en: 'In ' + room.en } }); return () => setWhere({ room: null, label: null }) }, [room.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const meId = live.me?.uid
  const others = members.filter(m => m.uid !== meId)
  const seats = [members.find(m => m.uid === meId) || { uid: meId, name: live.me?.name, label: myLabel }, ...others].slice(0, 8)
  // shared timer
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const left = timer ? Math.max(0, timer.start + timer.len * 6e4 - now) : 0
  const running = timer && left > 0
  const doneRef = useRef(null)
  useEffect(() => { // a session that runs to the end while I'm in the room counts for me
    if (!timer || left > 0 || doneRef.current === timer.start) return
    doneRef.current = timer.start
    if (Date.now() - (timer.start + timer.len * 6e4) > 5000) return // ended long before I came in
    store.setMo(m => ({ focus: { ...(m.focus || {}), [today()]: ((m.focus || {})[today()] || 0) + timer.len }, rooms: (m.rooms || 0) + 1, bonus: [...(m.bonus || []), { id: 'focus-' + timer.start, d: today(), pts: 10, why: 'focus' }] }))
    sfx.chime(); toast(p({ ar: `انتهت الجلسة. +10 نقاط و${timer.len} دقيقة تركيز`, en: `Session done. +10 pts and ${timer.len} focus minutes` }))
  }, [left, timer]) // eslint-disable-line react-hooks/exhaustive-deps
  const C = 2 * Math.PI * 52, frac = timer ? left / (timer.len * 6e4) : 1
  // seats around an ellipse
  const pos = i => { const n = Math.max(4, seats.length), a = Math.PI / 2 + (i / n) * Math.PI * 2; return { left: 50 + Math.cos(a) * 38 + '%', top: 50 + Math.sin(a) * 37 + '%' } }
  const table = useRef()
  useEffect(() => { if (!table.current || reduce()) return; const ctx = gsap.context(() => gsap.from('.rm-seat', { opacity: 0, duration: 0.3, ease: 'power1.out', stagger: 0.04, clearProps: 'opacity' }), table); return () => ctx.revert() }, [])
  const [msg, setMsg] = useState('')
  const send = e => { e.preventDefault(); const v = msg.trim(); if (!v || !api) return; api.chat(v); setMsg(''); sfx.key() }
  const feedEnd = useRef()
  useEffect(() => { feedEnd.current?.scrollIntoView({ block: 'nearest' }) }, [feed.length])
  useEffect(() => { if (floats.length) sfx.ping() }, [floats.length])
  const REACTS = [{ ar: 'صفّق', en: 'Clap' }, { ar: 'استمر', en: 'Keep going' }, { ar: 'أحسنت', en: 'Nice' }, { ar: 'ركّز', en: 'Focus' }]
  const invite = async () => { const url = location.href.split('#')[0] + '#room-' + room.id; const ok = await copyText(url); toast(ok !== false ? p({ ar: 'نُسخ رابط الدعوة', en: 'Invite link copied' }) : url) }
  return <Reveal className="view rm-view">
    <div className="rm-grid">
      <section className="card rm-main">
        <div className="sec-h"><div><small className="ct-k"><a href="#room">{p({ ar: 'غرف المذاكرة', en: 'Study rooms' })}</a> · {p(room)}</small>
          <h1 className="h2">{running ? p({ ar: `جلسة تركيز ${timer.len} دقيقة`, en: `${timer.len}-minute focus session` }) : p({ ar: 'ابدأوا جلسة تركيز معًا', en: 'Start a focus session together' })}</h1></div>
          <button type="button" className="btn ghost" onClick={invite}><Icon name="copy" size={16} />{p({ ar: 'انسخ رابط الدعوة', en: 'Copy invite link' })}</button></div>
        <div className="rm-table" ref={table}>
          <Topo w={900} h={640} seed={12} />
          <div className="rm-timer">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" className="trk" /><circle cx="60" cy="60" r="52" className="arc" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} /></svg>
            <span className="mo-c">{running ? <><b className="num" dir="ltr">{String(Math.floor(left / 6e4)).padStart(2, '0')}:{String(Math.floor(left / 1e3) % 60).padStart(2, '0')}</b><small>{p({ ar: 'تركيز معًا', en: 'focus together' })}</small><button type="button" className="rm-stop" onClick={() => api?.stopTimer()}>{p({ ar: 'إيقاف', en: 'Stop' })}</button></>
              : <><small>{p({ ar: 'ابدأ للجميع', en: 'Start for all' })}</small><span className="rm-lens">{[25, 50].map(n => <button key={n} type="button" className="btn sm" onClick={() => { api?.startTimer(n); sfx.latch() }}><span className="num">{n}</span> {p({ ar: 'د', en: 'm' })}</button>)}</span></>}
            </span>
          </div>
          {seats.map((m, i) => <div key={m.uid || i} className={'rm-seat' + (m.uid === meId ? ' me' : '') + (m.status === 'break' ? ' away' : '')} style={pos(i)}>
            {running && m.status !== 'break' && <i className="rm-pulse" aria-hidden="true" />}
            <span className="mo-face on"><Avatar name={nm(m.name, p)} hue={m.uid === meId ? 'lime' : hueFor(m.uid)} size={56} /></span>
            <b>{m.uid === meId ? p({ ar: 'أنت', en: 'You' }) : nm(m.name, p).split(' ')[0]}</b>
            <small className="rm-bub">{m.status === 'break' ? p({ ar: 'استراحة قصيرة', en: 'Short break' }) : nm(m.label, p) || p({ ar: 'في الغرفة', en: 'In the room' })}</small>
          </div>)}
          <div className="rm-floats" aria-live="polite">{floats.map(f => <span key={f.id} style={{ left: f.x + '%' }}><b>{nm(f.name, p).split(' ')[0]}</b> {nm(f.text, p)}</span>)}</div>
        </div>
        <div className="rm-reacts">{REACTS.map(r => <button key={r.en} type="button" className="btn ghost" onClick={() => { api?.react(r); store.setMo(m => ({ cheers: (m.cheers || 0) + 1 })) }}>{p(r)}</button>)}
          <button type="button" className={'btn ghost' + (seats[0]?.status === 'break' ? ' on' : '')} onClick={() => api?.status(seats[0]?.status === 'break' ? 'focus' : 'break')}><Icon name="clock" size={16} />{seats[0]?.status === 'break' ? p({ ar: 'عُدت', en: 'I’m back' }) : p({ ar: 'استراحة', en: 'Break' })}</button></div>
      </section>
      <div className="rm-side">
        <section className="card rm-chat">
          <h2 className="h3">{p({ ar: 'رسائل الغرفة', en: 'Room chat' })}</h2>
          <div className="rm-feed">
            {feed.map(f => f.kind === 'sys' ? <p key={f.id} className="rm-sys">{nm(f.text, p)}</p>
              : <div key={f.id} className={'rm-msg' + (f.mine ? ' mine' : '')}><Avatar name={nm(f.name, p)} hue={f.mine ? 'lime' : hueFor(f.from)} size={30} /><p dir="auto"><small>{f.mine ? p({ ar: 'أنت', en: 'You' }) : nm(f.name, p).split(' ')[0]}</small>{nm(f.text, p)}</p></div>)}
            {!feed.length && <p className="muted">{p({ ar: 'الغرفة هادئة. قل مرحبًا.', en: 'Quiet room. Say hi.' })}</p>}
            <i ref={feedEnd} />
          </div>
          <form className="mo-compose" onSubmit={send}><input value={msg} onChange={e => setMsg(e.target.value)} maxLength={300} placeholder={p({ ar: 'اكتب رسالة قصيرة…', en: 'Write a short message…' })} aria-label={p({ ar: 'رسالة', en: 'Message' })} dir="auto" /><button className="btn sm" aria-label={p({ ar: 'إرسال', en: 'Send' })}><Icon name="reply" size={16} /></button></form>
          <small className="muted">{p({ ar: 'الرسائل هنا لا تُحفظ، تختفي حين تغادر.', en: 'Room messages are not saved; they vanish when you leave.' })}</small>
        </section>
        <Duel data={data} store={store} duel={duel} api={api} others={others} meId={meId} lang={lang} />
      </div>
    </div>
  </Reveal>
}

/* ---------------------------------------------------------------- 1-on-1 duel */
function quizPool(data, st) {
  const out = []
  for (const c of Object.values(data.courses)) for (const s of c.sections || []) (s.quiz || []).forEach((q, i) => out.push({ c: c.id, s: s.id, i, done: Object.keys(st.done || {}).some(k => k.endsWith('@' + c.id)) }))
  const seen = out.filter(x => x.done)
  return seen.length >= 5 ? seen : out
}
const qOf = (data, x) => data.courses[x.c]?.sections.find(s => s.id === x.s)?.quiz?.[x.i]
function Duel({ data, store, duel, api, others, meId }) {
  const { p, isAr } = useT()
  const meName = useLive().me?.name
  const [cur, setCur] = useState(0)
  const [picked, setPicked] = useState(null)
  const scored = useRef(null)
  useEffect(() => { setCur(0); setPicked(null) }, [duel?.id])
  const challenge = m => {
    const pool = quizPool(data, store.state); const qs = []
    while (qs.length < Math.min(5, pool.length)) { const x = pool[Math.floor(Math.random() * pool.length)]; if (!qs.includes(x)) qs.push(x) }
    api?.duel(m.uid, { id: 'd' + Date.now().toString(36), qs, toName: m.name }); sfx.ping()
  }
  if (!duel) return <section className="card rm-duel">
    <h2 className="h3"><Icon name="trophy" size={20} />{p({ ar: 'تحدٍّ ثنائي', en: '1-on-1 duel' })}</h2>
    <p className="muted">{p({ ar: '5 أسئلة من دروسك. من يجب صحيحًا أكثر يفوز بـ 15 نقطة.', en: '5 questions from your lessons. Most right answers wins 15 points.' })}</p>
    <div className="stack" style={{ gap: 8 }}>{others.filter(m => m.status !== 'break').slice(0, 4).map(m => <div key={m.uid} className="rm-vs"><Avatar name={nm(meName, p)} hue="lime" size={34} /><span className="vs">{p({ ar: 'ضد', en: 'vs' })}</span><Avatar name={nm(m.name, p)} hue={hueFor(m.uid)} size={34} /><b>{nm(m.name, p).split(' ')[0]}</b><button type="button" className="btn sm" onClick={() => challenge(m)}>{p({ ar: 'تحدَّه', en: 'Challenge' })}</button></div>)}
      {!others.length && <p className="muted">{p({ ar: 'ادعُ زميلًا إلى الغرفة لتتحدّاه.', en: 'Invite a teammate to duel.' })}</p>}</div>
  </section>
  const rival = duel.from === meId ? duel.to : duel.from
  const rivalName = duel.from === meId ? nm(duel.toName, p) : nm(duel.fromName, p)
  const mine = duel.ans[meId] || {}, theirs = duel.ans[rival] || {}
  const score = o => Object.values(o).filter(Boolean).length
  const n = duel.qs.length, iDone = Object.keys(mine).length >= n, theyDone = Object.keys(theirs).length >= n
  const over = iDone && theyDone
  const iWin = over && score(mine) > score(theirs)
  if (over && scored.current !== duel.id) {
    scored.current = duel.id
    if (iWin) setTimeout(() => { store.setMo(m => ({ duels: (m.duels || 0) + 1, bonus: [...(m.bonus || []), { id: 'duel-' + duel.id, d: today(), pts: 15, why: 'duel' }] })); sfx.chime() }, 0)
  }
  const q = qOf(data, duel.qs[cur] || {})
  const answer = k => { if (picked != null || !q) return; setPicked(k); const ok = k === q.a; api?.answer(duel, cur, ok); ok ? sfx.ping() : sfx.thud(); setTimeout(() => { setPicked(null); setCur(c => c + 1) }, 900) }
  const optLabel = o => (isAr ? ({ True: 'صحيح', False: 'خطأ' }[String(o).trim()] || o) : o)
  return <section className="card rm-duel live">
    <div className="rm-score"><span><b className="num">{score(mine)}</b><small>{p({ ar: 'أنت', en: 'You' })}</small></span><span className="vs">{p({ ar: 'ضد', en: 'vs' })}</span><span><b className="num">{score(theirs)}</b><small>{rivalName.split(' ')[0]}</small></span></div>
    <div className="rm-dots">{duel.qs.map((_, i) => <i key={i} className={(mine[i] === true ? 'ok' : mine[i] === false ? 'no' : '') + (i === cur && !iDone ? ' cur' : '')} />)}</div>
    {duel.state === 'invite' && <><p><b>{rivalName.split(' ')[0]}</b> {p({ ar: 'يتحدّاك في 5 أسئلة.', en: 'challenges you to 5 questions.' })}</p><div className="row"><button type="button" className="btn" onClick={() => api?.accept(duel)}>{p({ ar: 'اقبل التحدي', en: 'Accept' })}</button><button type="button" className="btn ghost" onClick={() => api?.endDuel()}>{p({ ar: 'ليس الآن', en: 'Not now' })}</button></div></>}
    {duel.state === 'sent' && <p className="muted">{p({ ar: `بانتظار ${rivalName.split(' ')[0]} ليقبل…`, en: `Waiting for ${rivalName.split(' ')[0]} to accept…` })}</p>}
    {duel.state === 'live' && !iDone && q && <div className="rm-q"><b dir="auto">{p(q.q)}</b><div className="rm-opts">{q.o.map((o, k) => <button key={k} type="button" className={'btn ghost' + (picked === k ? (k === q.a ? ' ok' : ' no') : picked != null && k === q.a ? ' ok' : '')} onClick={() => answer(k)} dir="auto">{optLabel(p(o))}</button>)}</div></div>}
    {iDone && !over && <p className="muted">{p({ ar: `أنهيت. بانتظار ${rivalName.split(' ')[0]}…`, en: `Done. Waiting for ${rivalName.split(' ')[0]}…` })}</p>}
    {over && <div className="rm-result"><b className="h3">{iWin ? p({ ar: 'فزت! +15 نقطة', en: 'You won! +15 pts' }) : score(mine) === score(theirs) ? p({ ar: 'تعادل. مباراة جيدة', en: 'A draw. Good game' }) : p({ ar: `فاز ${rivalName.split(' ')[0]}. حاول مرة أخرى`, en: `${rivalName.split(' ')[0]} won. Try again` })}</b><button type="button" className="btn sm ghost" onClick={() => api?.endDuel()}>{p({ ar: 'إغلاق', en: 'Close' })}</button></div>}
  </section>
}
