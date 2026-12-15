/* Motivation runtime + the "you did it" moment.
   - MotivationRuntime (mounted once in App): keeps the streak shields up to date, notices new badges,
     shows teammates' cheers, and opens <Celebrate> whenever a lesson or quiz is finished on this device.
   - Celebrate: full-screen moment — contour lines ripple out of a medal, points count up, streak +1,
     confetti, the hub's own chime. Escape / button closes. Respects reduced motion. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { reduce } from '../../lib/motion.js'
import { sfx } from '../../lib/sfx.js'
import { lessonsOf } from '../../lib/data.js'
import { totalXp, dayStreak, activeDays, streakUpkeep, badgesFor, rankOf, RANKS } from '../../lib/xp.js'
import { overall } from '../../lib/progress.js'
import { today } from '../../lib/store.js'
import { onTeam, sendTeam, simulate, useLive } from '../../lib/live.js'
import { toast } from '../ui.jsx'
import '../../styles/motivation.css'

const nameOf = (n, p) => (n && typeof n === 'object' ? p(n) : n || '')

/** Topographic medal: a summit with a flag, contour rings, tinted by tone. Used by the overlay, badges and ranks. */
export function Medal({ tone = 'lime', size = 120, locked = false, glyph = 'peak' }) {
  const id = useMemo(() => 'md' + Math.random().toString(36).slice(2, 7), [])
  return <svg className={'mo-medal tone-' + tone + (locked ? ' locked' : '')} width={size} height={size} viewBox="0 0 150 150" aria-hidden="true">
    <defs><radialGradient id={id} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset=".45" stopColor="currentColor" /><stop offset="1" stopColor="currentColor" stopOpacity=".6" /></radialGradient></defs>
    <path d="M75 6 L135 40 V110 L75 144 L15 110 V40Z" fill="currentColor" opacity=".18" />
    <circle cx="75" cy="75" r="58" fill={`url(#${id})`} />
    <circle cx="75" cy="75" r="47" fill="none" stroke="#0c1a12" strokeOpacity=".22" strokeWidth="2" />
    <path d="M28 96 Q50 74 66 84 T98 70 T124 78" fill="none" stroke="#0c1a12" strokeOpacity=".22" strokeWidth="2" />
    <path d="M38 108 Q60 92 78 100 T118 92" fill="none" stroke="#0c1a12" strokeOpacity=".18" strokeWidth="2" />
    {glyph === 'peak' && <><path d="M46 92 L68 56 L80 72 L93 50 L112 92 Z" fill="#0c1a12" opacity=".85" /><path d="M89 50 V32 l13 5 -13 5" fill="#0c1a12" opacity=".85" /></>}
    {glyph === 'shield' && <path d="M75 42 l26 11 v18 c0 16-11 28-26 34-15-6-26-18-26-34V53z M64 76 l8 8 16-17" fill="none" stroke="#0c1a12" strokeOpacity=".85" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
    {glyph === 'flame' && <path d="M75 38c5 15 22 23 22 44a22 22 0 0 1-44 0c0-9 4-15 8-19 1 6 5 10 8 11-2-14-1-26 6-36z" fill="#0c1a12" opacity=".85" />}
  </svg>
}

/* ======================================================================= runtime */
export function MotivationRuntime({ data, store }) {
  const { p } = useT()
  const st = store.state
  const [win, setWin] = useState(null)
  const live = useLive()
  // 1) streak shields: use for a missed day, earn every 7 days (once a day is enough; also after a sync)
  const lastUpkeep = useRef('')
  useEffect(() => {
    const sig = today() + ':' + Object.keys(st.done || {}).length + ':' + (st.mo?.shield ?? 1) + ':' + (st.mo?.used || []).length
    if (lastUpkeep.current === sig) return
    lastUpkeep.current = sig
    const patch = streakUpkeep(st)
    if (!patch) return
    const { shieldUsed, shieldEarned, ...rest } = patch
    store.setMo(rest)
    if (shieldUsed) toast(p({ ar: `حمى الدرع سلسلتك (${shieldUsed} يوم)`, en: `A shield saved your streak (${shieldUsed} day)` }))
    if (shieldEarned) toast(p({ ar: 'كسبت درعًا جديدًا لسلسلتك', en: 'You earned a new streak shield' }))
  }, [st.done, st.quiz, st.lab, st.fix, st.mo?.shield, st.mo?.used]) // eslint-disable-line react-hooks/exhaustive-deps
  // keep the best streak, so a badge earned once stays earned
  const sk = dayStreak(st)
  useEffect(() => { if (sk > (st.mo?.best || 0)) store.setMo({ best: sk }) }, [sk]) // eslint-disable-line react-hooks/exhaustive-deps
  // 2) badges: stamp the day each one was first earned, celebrate the new ones
  const all = overall(data, st)
  const badges = badgesFor(st, { allDone: all.total > 0 && all.done === all.total })
  const fresh = badges.filter(b => b.ok && !b.at)
  const fid = fresh.map(b => b.id).join(',')
  useEffect(() => {
    if (!fid) return
    const stamp = Object.fromEntries(fresh.map(b => [b.id, today()]))
    store.setMo(m => ({ badges: { ...(m.badges || {}), ...stamp } }))
    // first run on an account that already had progress: stamp quietly, no fireworks for old work
    if (!st.mo?.badges) return
    setWin(w => w || { kind: 'badge', badge: fresh[0], base: baseOf(st) })
  }, [fid]) // eslint-disable-line react-hooks/exhaustive-deps
  // 3) finished something on this device → celebrate
  // points before the finish = the state the store had when the button was pressed (detail.prev)
  const baseOf = s => { const x = totalXp(s); return { xp: x, active: activeDays(s).has(today()), rank: rankOf(x).i } }
  useEffect(() => {
    const on = e => { const d = e.detail || {}; setTimeout(() => setWin(w => ({ ...d, base: baseOf(d.prev || {}), prev: null, newBadge: w?.kind === 'badge' ? w.badge : w?.newBadge || null })), d.kind === 'lesson' ? 650 : 250) }
    addEventListener('hub:win', on); return () => removeEventListener('hub:win', on)
  }, [])
  // 4) teammates: cheers for me, and what others just finished
  const [cheers, setCheers] = useState([])
  useEffect(() => onTeam(e => {
    if (e.t === 'cheer' && e.to === live.me?.uid) { const n = nameOf(e.name, p).split(' ')[0]; setCheers(c => [...c.slice(-2), n]); toast(p({ ar: `${n} يشجّعك: ${nameOf(e.text, p)}`, en: `${n} cheers you on: ${nameOf(e.text, p)}` })); sfx.ping() }
    if (e.t === 'win' && e.from !== live.me?.uid) toast(p({ ar: `${nameOf(e.name, p).split(' ')[0]} أنهى: ${nameOf(e.label, p)}`, en: `${nameOf(e.name, p).split(' ')[0]} finished: ${nameOf(e.label, p)}` }))
    if (e.t === 'msg' && e.to === live.me?.uid) { toast(p({ ar: 'وصلتك رسالة من المنتور', en: 'New message from your mentor' })); dispatchEvent(new Event('hub:msg')) }
  }), [live.me?.uid, p])
  useEffect(() => { if (!win) setCheers([]) }, [win])
  if (!win) return null
  return <Celebrate data={data} store={store} win={win} base={win.base} cheers={cheers} onClose={() => setWin(null)} />
}

/* ======================================================================= overlay */
function Celebrate({ data, store, win, base, cheers, onClose }) {
  const { p, t } = useT()
  const st = store.state
  const root = useRef(), primary = useRef()
  const xp = totalXp(st), gain = Math.max(0, xp - base.xp)
  const sk = dayStreak(st), plusDay = !base.active && activeDays(st).has(today())
  const rk = rankOf(xp), rankUp = rk.i > base.rank
  // what was finished
  const info = useMemo(() => {
    if (win.kind === 'badge') return { title: p({ ar: `وسام جديد: ${win.badge.ar}`, en: `New badge: ${win.badge.en}` }), sub: p({ ar: win.badge.dAr, en: win.badge.dEn }) }
    if (win.kind === 'lesson') {
      const [lid, cid] = String(win.id).split('@'); const c = data.courses[cid]; const all = c ? lessonsOf(c) : []; const i = all.findIndex(l => l.id === lid)
      const l = all[i]; const nx = all.slice(i + 1).find(x => !st.done[x.id + '@' + cid])
      return { title: p({ ar: `أحسنت! أنهيت «${l?.ar || ''}»`, en: `Well done! You finished “${l?.title || ''}”` }), label: l ? { ar: l.ar, en: l.title } : null, next: nx ? `#lesson-${cid}-${nx.id}` : null }
    }
    if (win.kind === 'quiz') {
      const [cid, ...rest] = String(win.id).split('-'); const sid = rest.join('-'); const sec = data.courses[cid]?.sections.find(s => s.id === sid)
      const perfect = win.total && win.score === win.total
      return { title: perfect ? p({ ar: 'علامة كاملة! لا خطأ واحد', en: 'Perfect score! Not a single mistake' }) : p({ ar: `أنهيت الاختبار: ${win.score} من ${win.total}`, en: `Quiz done: ${win.score} of ${win.total}` }), perfect, label: sec ? { ar: 'اختبار: ' + (sec.title?.ar || ''), en: 'Quiz: ' + (sec.title?.en || '') } : null }
    }
    return { title: p({ ar: 'أحسنت!', en: 'Well done!' }) }
  }, [win]) // eslint-disable-line react-hooks/exhaustive-deps
  // tell the team once
  useEffect(() => { if (info.label) sendTeam({ t: 'win', label: info.label }); if (win.kind !== 'badge') simulate({ t: 'cheer', text: { ar: 'أحسنت!', en: 'Nice!' } }, 2400) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // the moment: medal spins in, rings ripple, numbers count, confetti falls
  const numRef = useRef()
  useEffect(() => {
    const el = root.current; if (!el) return
    primary.current?.focus({ preventScroll: true })
    const key = e => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', key)
    if (reduce()) { if (numRef.current) numRef.current.textContent = '+' + gain; sfx.chime(); return () => removeEventListener('keydown', key) }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline()
      tl.fromTo('.mo-scrim', { opacity: 0 }, { opacity: 1, duration: 0.35 })
        .fromTo('.mo-card', { scale: 0.86, y: 30, opacity: 0, filter: 'blur(8px)' }, { scale: 1, y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'back.out(1.6)' }, '<0.05')
        .fromTo('.mo-medal-wrap', { scale: 0, rotate: -150 }, { scale: 1, rotate: 0, duration: 0.9, ease: 'back.out(1.8)', onStart: () => sfx.chime() }, '<0.15')
        .fromTo('.mo-ring', { scale: 0.2, opacity: 0.9 }, { scale: 6, opacity: 0, duration: 2.4, ease: 'power2.out', stagger: 0.16 }, '<0.1')
        .from('.mo-title, .mo-sub', { y: 16, opacity: 0, filter: 'blur(4px)', duration: 0.5, stagger: 0.08, clearProps: 'filter' }, '<0.35')
        .from('.mo-pill', { y: 18, opacity: 0, scale: 0.85, duration: 0.55, ease: 'back.out(1.7)', stagger: 0.09 }, '<0.15')
        .from('.mo-flag', { scale: 0.5, opacity: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.12 }, '>-0.1')
        .from('.mo-acts > *', { y: 12, opacity: 0, duration: 0.4, stagger: 0.07 }, '>-0.2')
      const o = { v: 0 }
      gsap.to(o, { v: gain, duration: 1.1, delay: 0.95, ease: 'power2.out', onUpdate: () => { if (numRef.current) numRef.current.textContent = '+' + Math.round(o.v) }, onComplete: () => gain && sfx.ping() })
      gsap.utils.toArray('.mo-conf i').forEach(c => gsap.fromTo(c, { y: -40, x: 0, rotate: 0, opacity: 1 }, { y: innerHeight * (0.7 + Math.random() * 0.4), x: (Math.random() - 0.5) * 260, rotate: Math.random() * 720, opacity: 0, duration: 2.4 + Math.random() * 1.2, delay: 0.5 + Math.random() * 0.5, ease: 'power1.in' }))
    }, el)
    return () => { ctx.revert(); removeEventListener('keydown', key) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // the count tween starts before the merged state arrives on slow devices: settle on the final number
  useEffect(() => { if (numRef.current && gain) { const t = setTimeout(() => { if (numRef.current) numRef.current.textContent = '+' + gain }, 2300); return () => clearTimeout(t) } }, [gain])
  const tone = win.kind === 'badge' ? win.badge.tone : info.perfect ? 'sky' : 'lime'
  const conf = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ i, l: Math.random() * 100, c: ['lime', 'amber', 'sky', 'violet', 'white'][i % 5], w: 6 + Math.random() * 6 })), [])
  const go = h => { onClose(); if (h) location.hash = h }
  return createPortal(<div ref={root} className="mo-wrap" role="dialog" aria-modal="true" aria-label={info.title}>
    <div className="mo-scrim" onClick={onClose} />
    <div className="mo-conf" aria-hidden="true">{conf.map(c => <i key={c.i} className={'c-' + c.c} style={{ left: c.l + '%', width: c.w, height: c.w * 1.5 }} />)}</div>
    <section className="mo-card">
      <div className="mo-rings" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i} className="mo-ring" />)}</div>
      <div className="mo-medal-wrap"><Medal tone={tone} size={150} glyph={win.kind !== 'badge' ? 'peak' : /week|month/.test(win.badge.id) ? 'flame' : /room|helper|duel/.test(win.badge.id) ? 'shield' : 'peak'} /></div>
      <h2 className="mo-title">{info.title}</h2>
      {info.sub && <p className="mo-sub">{info.sub}</p>}
      {win.kind !== 'badge' && <div className="mo-pills">
        <span className="mo-pill lime"><b className="num" ref={numRef}>+0</b><small>{p({ ar: 'نقطة', en: 'points' })}</small></span>
        <span className="mo-pill amber"><b className="num">{sk}</b><small>{plusDay ? p({ ar: 'يوم متتالٍ · +1 اليوم', en: 'day streak · +1 today' }) : p({ ar: 'يومًا متتاليًا', en: 'day streak' })}</small></span>
        <span className="mo-pill"><b>{p(rk.cur)}</b><small>{rk.next ? p({ ar: `${rk.next.at - xp} نقطة إلى ${rk.next.ar}`, en: `${rk.next.at - xp} pts to ${rk.next.en}` }) : p({ ar: 'وصلت القمة', en: 'You reached the summit' })}</small></span>
      </div>}
      <div className="mo-flags">
        {info.perfect && <span className="mo-flag amber"><Icon name="sparkle" size={16} />{p({ ar: 'علامة كاملة: 10 نقاط إضافية', en: 'Perfect: 10 bonus points' })}</span>}
        {rankUp && <span className="mo-flag lime"><Icon name="flag" size={16} />{p({ ar: `رتبة جديدة: ${RANKS[rk.i].ar}`, en: `New rank: ${RANKS[rk.i].en}` })}</span>}
        {win.newBadge && <span className="mo-flag sky"><Icon name="trophy" size={16} />{p({ ar: `وسام جديد: ${win.newBadge.ar}`, en: `New badge: ${win.newBadge.en}` })}</span>}
        {cheers.map((n, i) => <span key={i} className="mo-flag"><Icon name="group" size={16} />{p({ ar: `${n} صفّق لك`, en: `${n} cheered for you` })}</span>)}
      </div>
      <div className="mo-acts">
        {info.next
          ? <button ref={primary} type="button" className="mo-btn" onClick={() => go(info.next)}><Icon name="play" size={18} />{p({ ar: 'الدرس التالي', en: 'Next lesson' })}</button>
          : <button ref={primary} type="button" className="mo-btn" onClick={onClose}><Icon name="check" size={18} />{p({ ar: 'رائع، تابع', en: 'Great, continue' })}</button>}
        {info.next && <button type="button" className="mo-btn ghost" onClick={onClose}>{p({ ar: 'ابقَ هنا', en: 'Stay here' })}</button>}
        {win.kind === 'badge' && <button type="button" className="mo-btn ghost" onClick={() => go('#badges')}>{p({ ar: 'كل الأوسمة', en: 'All badges' })}</button>}
      </div>
    </section>
  </div>, document.body)
}
