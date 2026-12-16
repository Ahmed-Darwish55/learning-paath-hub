/* Badges (approved mock-up, tab الأوسمة): every medal, earned or still locked; hover / tap spins it round
   to show its back (when it was earned, or what it takes). Plus the rank climb from foothill to summit. */
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Bar } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { badgesFor, totalXp, rankOf, RANKS, dayStreak, mo } from '../lib/xp.js'
import { overall } from '../lib/progress.js'
import { Medal } from '../components/motivation/Motivation.jsx'
import Topo from '../components/contour/Topo.jsx'
import '../styles/motivation.css'

export default function BadgesView({ data, store }) {
  const { p, lang } = useT()
  const st = store.state
  const all = overall(data, st)
  const list = badgesFor(st, { allDone: all.total > 0 && all.done === all.total })
  const got = list.filter(b => b.ok).length
  const xp = totalXp(st), rk = rankOf(xp)
  const grid = useRef()
  useEffect(() => { if (!grid.current || reduce()) return; const ctx = gsap.context(() => gsap.from('.bd-card', { y: 24, opacity: 0, rotateX: -25, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.05, clearProps: 'all' }), grid); return () => ctx.revert() }, [])
  const fmt = d => new Date(d + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' })
  return <Reveal className="view bd-view">
    <section className="card ct-hero bd-hero">
      <Topo w={1200} h={360} seed={15} />
      <div className="bd-hero-t">
        <small className="ct-k">{p({ ar: 'الأوسمة والرتب', en: 'Badges and ranks' })}</small>
        <h1 className="h1 display">{p({ ar: `جمعت ${got} من ${list.length} وسامًا`, en: `${got} of ${list.length} badges` })}</h1>
        <p className="lead">{p({ ar: `رتبتك ${rk.cur.ar}، وسلسلتك ${dayStreak(st)} يومًا، ومعك ${mo(st).shield ?? 1} درع.`, en: `Rank ${rk.cur.en}, a ${dayStreak(st)}-day streak and ${mo(st).shield ?? 1} shield(s).` })}</p>
        <div className="bd-climb">{RANKS.map((r, i) => <span key={r.id} className={i < rk.i ? 'done' : i === rk.i ? 'cur' : ''}><i />{p(r)}<small className="num">{r.at.toLocaleString('en')}</small></span>)}</div>
        <Bar value={(rk.i + rk.ratio) / (RANKS.length - 1)} />
      </div>
      <div className="bd-hero-m"><Medal tone="lime" size={170} /></div>
    </section>
    <div className="bd-grid" ref={grid}>
      {list.map(b => <Flip key={b.id} b={b} p={p} fmt={fmt} />)}
    </div>
  </Reveal>
}

function Flip({ b, p, fmt }) {
  const [back, setBack] = useState(false)
  const glyph = /week|month/.test(b.id) ? 'flame' : /room|helper|duel/.test(b.id) ? 'shield' : 'peak'
  return <button type="button" className={'card bd-card' + (b.ok ? '' : ' lock') + (back ? ' back' : '')} onClick={() => { setBack(v => !v); sfx.clink() }} aria-pressed={back} aria-label={p({ ar: b.ar, en: b.en })}>
    <span className="bd-inner">
      <span className="bd-face front"><Medal tone={b.tone} size={96} locked={!b.ok} glyph={glyph} />{!b.ok && <span className="bd-lock"><Icon name="lock" size={16} /></span>}<b>{p({ ar: b.ar, en: b.en })}</b><small className="muted">{p({ ar: b.dAr, en: b.dEn })}</small></span>
      <span className="bd-face rear"><Icon name={b.ok ? 'trophy' : 'flag'} size={28} /><b>{b.ok ? p({ ar: 'حصلت عليه', en: 'Earned' }) : p({ ar: 'لم يُفتح بعد', en: 'Not yet' })}</b><small>{b.ok ? (b.at ? fmt(b.at) : p({ ar: 'اليوم', en: 'today' })) : p({ ar: 'المطلوب: ', en: 'Needs: ' }) + p({ ar: b.dAr, en: b.dEn })}</small></span>
    </span>
  </button>
}
