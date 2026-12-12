import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring, toast } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Seg from '../components/Seg.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import { LiquidButton, droplets } from '../components/liquid/Liquid.jsx'
import { lessonsOf } from '../lib/data.js'
import { isDone } from '../lib/progress.js'
import { today, streak } from '../lib/store.js'
import { addDays, LADDER, download } from '../lib/notebook.js'
import { reduce } from '../lib/motion.js'

/** All cards: every command shown in a lesson + every glossary term. Cards from lessons you finished come first. */
export function buildDeck(data, state, lang) {
  const out = [], seen = new Set()
  for (const c of Object.values(data.courses)) for (const l of lessonsOf(c)) for (const x of l.cmds || []) {
    const id = 'cmd:' + x.c; if (seen.has(id)) continue; seen.add(id)
    out.push({ id, kind: 'cmd', front: x.c, back: lang === 'ar' ? x.ar : x.en, alt: lang === 'ar' ? x.en : x.ar, lesson: `#lesson-${c.id}-${l.id}`, lessonTitle: lang === 'ar' ? l.ar : l.title, done: isDone(state, c.id, l.id) })
  }
  for (const g of data.glossary?.terms || []) {
    const id = 'term:' + g.term; if (seen.has(id)) continue; seen.add(id)
    const l = g.lesson && lessonsOf(data.courses.linux || {}).find(x => x.id === g.lesson)
    out.push({ id, kind: 'term', front: g.term, back: lang === 'ar' ? g.ar : g.en, alt: lang === 'ar' ? g.en : g.ar, lesson: l ? `#lesson-linux-${l.id}` : null, lessonTitle: l ? (lang === 'ar' ? l.ar : l.title) : null, done: l ? isDone(state, 'linux', l.id) : false })
  }
  return out
}
/** Today's session: due cards first, then new cards from finished lessons, then any new card. Max `n`. */
export function todays(deck, srs, n = 12) {
  const t = today()
  const due = deck.filter(c => srs[c.id]?.due && srs[c.id].due <= t)
  const fresh = deck.filter(c => !srs[c.id]).sort((a, b) => (b.done - a.done))
  return [...due, ...fresh].slice(0, n)
}
const dailyDone = srs => Object.values(srs).filter(v => v.seen === today()).length

export default function ReviewView({ data, store }) {
  const { p, lang } = useT()
  const [deckKind, setDeckKind] = useState('all')
  const deck = useMemo(() => buildDeck(data, store.state, lang).filter(c => deckKind === 'all' || c.kind === deckKind), [data, lang, deckKind])
  const srs = store.state.srs || {}
  const [queue, setQueue] = useState(null)
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const [left, setLeft] = useState(300)
  const [score, setScore] = useState({ ok: 0, again: 0 })
  const card = useRef(), timer = useRef()
  const doneToday = dailyDone(srs)
  const days = useMemo(() => { const d = {}; Object.values(srs).forEach(v => { if (v.seen) d['x' + v.seen] = v.seen }); return d }, [srs])
  const rStreak = streak(days)
  const [rmTime, setRmTime] = useState('08:30')

  const start = () => { setQueue(todays(deck, srs)); setI(0); setFlip(false); setLeft(300); setScore({ ok: 0, again: 0 }) }
  useEffect(() => {
    if (!queue) return
    timer.current = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(timer.current)
  }, [queue])
  useLayoutEffect(() => {
    const el = card.current; if (!el || reduce()) return
    gsap.to(el.querySelector('.rc-inner'), { rotationY: flip ? 180 : 0, duration: 0.7, ease: 'back.out(1.4)' })
  }, [flip])
  useLayoutEffect(() => {
    const el = card.current; if (!el || reduce()) return
    gsap.fromTo(el, { y: 40, opacity: 0, rotationX: -18, scale: 0.92 }, { y: 0, opacity: 1, rotationX: 0, scale: 1, duration: 0.6, ease: 'back.out(1.6)' })
    gsap.set(el.querySelector('.rc-inner'), { rotationY: 0 })
  }, [i, queue])

  const cur = queue?.[i]
  const finished = queue && (i >= queue.length || left === 0)
  const answer = knew => {
    if (!cur) return
    const prev = srs[cur.id]
    const n = knew ? Math.min((prev?.n ?? -1) + 1, LADDER.length - 1) : 0
    store.setSrs(cur.id, { n, due: addDays(today(), LADDER[n]), seen: today() })
    setScore(s => ({ ...s, [knew ? 'ok' : 'again']: s[knew ? 'ok' : 'again'] + 1 }))
    const el = card.current
    const go = () => { setFlip(false); setI(x => x + 1) }
    if (el && !reduce()) { if (knew) droplets(el, '#c6f24d', 4); gsap.to(el, { x: (knew ? 1 : -1) * (document.dir === 'rtl' ? -1 : 1) * 380, rotation: knew ? 12 : -12, opacity: 0, duration: 0.42, ease: 'power2.in', onComplete: () => { gsap.set(el, { x: 0, rotation: 0 }); go() } }) } else go()
  }
  useEffect(() => {
    if (!queue || finished) return
    const k = e => { if (e.target.closest('input,textarea')) return; if (e.key === ' ') { e.preventDefault(); setFlip(f => !f) } if (flip && (e.key === 'ArrowRight' || e.key === '1')) answer(true); if (flip && (e.key === 'ArrowLeft' || e.key === '2')) answer(false) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })

  const ics = () => {
    const [h, m] = rmTime.split(':'); const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(+h, +m, 0, 0)
    const f = x => x.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
    const end = new Date(d.getTime() + 5 * 60e3), url = location.href.split('#')[0] + '#review'
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//learning-hub//review//EN', 'BEGIN:VEVENT', `UID:review-${Date.now()}@learning-hub`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(d)}`, `DTEND:${f(end)}`, 'RRULE:FREQ=DAILY', `SUMMARY:${lang === 'ar' ? 'مراجعة 5 دقائق' : '5-minute review'}`, `DESCRIPTION:${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Review', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    download('daily-review.ics', txt, 'text/calendar'); toast(p({ ar: 'افتح الملف ليُضاف إلى التقويم', en: 'Open the file to add it to your calendar' }))
  }

  if (queue && !finished && cur) return <div className="view rv-room">
    <div className="rv-top">
      <button type="button" className="chip" onClick={() => setQueue(null)}><Icon name="close" size={14} />{p({ ar: 'تسجيل الخروج', en: 'Exit' })}</button>
      <div className="rv-prog"><i style={{ width: (i / queue.length) * 100 + '%' }} /></div>
      <span className="chip num"><Icon name="clock" size={14} />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
    </div>
    <div className="rc-stage">
      <div ref={card} className="rc" onClick={() => setFlip(f => !f)} role="button" tabIndex={0} aria-label={p({ ar: 'اقلب البطاقة', en: 'Flip card' })}>
        <div className="rc-inner">
          <div className={'rc-face front kind-' + cur.kind}>
            <span className="chip sm">{cur.kind === 'cmd' ? p({ ar: 'أمر', en: 'Command' }) : p({ ar: 'مصطلح', en: 'Term' })}</span>
            <b className={cur.kind === 'cmd' ? 'rc-cmd' : 'rc-term'} dir="ltr">{cur.front}</b>
            <small className="muted">{cur.kind === 'cmd' ? p({ ar: 'ماذا يفعل هذا الأمر؟', en: 'What does it do?' }) : p({ ar: 'ما معناه؟', en: 'What does it mean?' })}</small>
            <span className="rc-tap"><Icon name="undo" size={14} />{p({ ar: 'اضغط لقلب البطاقة', en: 'Tap to flip' })}</span>
          </div>
          <div className="rc-face back">
            <b className="rc-ans" dir="auto">{cur.back}</b>
            {cur.alt && <small className="muted" dir="auto">{cur.alt}</small>}
            {cur.lesson && <a className="chip sm" href={cur.lesson} onClick={e => e.stopPropagation()}><Icon name="lesson" size={12} />{cur.lessonTitle}</a>}
          </div>
        </div>
      </div>
    </div>
    <div className={'rv-actions' + (flip ? ' on' : '')}>
      <button type="button" className="rv-btn again" disabled={!flip} onClick={() => answer(false)}><Icon name="undo" size={20} />{p({ ar: 'مرة أخرى', en: 'Again' })}<small>{p({ ar: 'غدًا', en: 'tomorrow' })}</small></button>
      <button type="button" className="rv-btn knew" disabled={!flip} onClick={() => answer(true)}><Icon name="check" size={20} />{p({ ar: 'أعرفها', en: 'Knew it' })}<small>{p({ ar: `بعد ${LADDER[Math.min((srs[cur.id]?.n ?? -1) + 1, LADDER.length - 1)]} يوم`, en: `in ${LADDER[Math.min((srs[cur.id]?.n ?? -1) + 1, LADDER.length - 1)]}d` })}</small></button>
    </div>
    <p className="muted rv-keys">{p({ ar: 'Space يقلب · → أعرفها · ← مرة أخرى', en: 'Space flips · → knew · ← again' })}</p>
  </div>

  if (finished) return <Reveal className="view">
    <section className="card rv-done">
      <Ring value={score.ok / Math.max(1, score.ok + score.again)} size={120} stroke={10} />
      <h2 className="h2">{p({ ar: 'أنهيت مراجعة اليوم', en: 'Today’s review is done' })}</h2>
      <p className="muted">{p({ ar: `عرفت ${score.ok} · ستراجع ${score.again} مرة أخرى غدًا`, en: `Knew ${score.ok} · ${score.again} come back tomorrow` })}</p>
      <div className="row" style={{ justifyContent: 'center' }}><LiquidButton color="lime" icon="play" label={p({ ar: 'جولة أخرى', en: 'Another round' })} onAction={start} /><a className="btn ghost" href="#home">{p({ ar: 'الرئيسية', en: 'Home' })}</a></div>
    </section>
  </Reveal>

  const due = todays(deck, srs).length
  return <Reveal className="view">
    <FeatureHero art="review" icon="bulb" eyebrow={p({ ar: 'مراجعة يومية', en: 'Daily review' })} badge={`${rStreak} ${p({ ar: 'يوم', en: 'd' })}`}
      title={p({ ar: '5 دقائق يوميًا، فلا تضيع المعلومة', en: 'Five minutes a day keeps it in your head' })}
      lead={p({ ar: 'بطاقات أوامر ومصطلحات. ما تعرفه يعود إليك بعد أيام أكثر، وما تنساه يعود غدًا.', en: 'Command and term cards. What you know comes back later; what you forget comes back tomorrow.' })}>
      <LiquidButton color="lime" icon="play" label={p({ ar: `ابدأ (${due} بطاقة)`, en: `Start (${due} cards)` })} disabled={!due} onAction={start} />
    </FeatureHero>
    <div className="kpis">
      <div className="card kpi tone-lime"><span className="kpi-ic tone-lime"><Icon name="check-circle" size={22} /></span><span className="kpi-v num">{doneToday}</span><span className="kpi-l">{p({ ar: 'بطاقات اليوم', en: 'Cards today' })}</span></div>
      <div className="card kpi tone-amber"><span className="kpi-ic tone-amber"><Icon name="streak" size={22} /></span><span className="kpi-v num">{rStreak}</span><span className="kpi-l">{p({ ar: 'أيام مراجعة متتالية', en: 'Review streak' })}</span></div>
      <div className="card kpi tone-sky"><span className="kpi-ic tone-sky"><Icon name="glossary" size={22} /></span><span className="kpi-v num">{Object.keys(srs).length}/{deck.length}</span><span className="kpi-l">{p({ ar: 'بطاقات شاهدتها', en: 'Cards seen' })}</span></div>
    </div>
    <section className="card">
      <div className="sec-h"><h2 className="h2">{p({ ar: 'البطاقات', en: 'Deck' })}</h2><Seg value={deckKind} onChange={setDeckKind} items={[{ id: 'all', label: p({ ar: 'الكل', en: 'All' }) }, { id: 'cmd', label: p({ ar: 'أوامر', en: 'Commands' }) }, { id: 'term', label: p({ ar: 'مصطلحات', en: 'Terms' }) }]} /></div>
      <div className="rv-ladder">{LADDER.map((d, k) => { const n = Object.values(srs).filter(v => v.n === k).length; return <span key={d} className="rv-step"><b className="num">{n}</b><small>{p({ ar: `كل ${d} يوم`, en: `every ${d}d` })}</small></span> })}</div>
    </section>
    <section className="card">
      <h2 className="h2">{p({ ar: 'ذكّرني كل يوم', en: 'Remind me daily' })}</h2>
      <p className="muted">{p({ ar: 'نضيف حدثًا يوميًا مدته 5 دقائق إلى تقويمك، ويصل التذكير إلى الهاتف حتى لو كان المتصفح مغلقًا.', en: 'Adds a daily 5-minute event to your calendar, so the reminder reaches your phone even with the browser closed.' })}</p>
      <div className="row"><label className="row" style={{ gap: 8 }}><b>{p({ ar: 'الساعة', en: 'Time' })}</b><input type="time" value={rmTime} onChange={e => setRmTime(e.target.value)} dir="ltr" style={{ width: 130 }} /></label>
        <LiquidButton size="sm" color="info" icon="calendar" label={p({ ar: 'أضف إلى التقويم', en: 'Add to calendar' })} onAction={ics} revert={1400} /></div>
    </section>
  </Reveal>
}
