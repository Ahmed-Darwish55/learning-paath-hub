/* Floating glass pill while a planned study session is running (Apple-style drop-in with bounce). */
import { useLayoutEffect, useRef, useState, useEffect } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { useReminders } from '../lib/reminders.js'
import { nextLessons } from '../lib/progress.js'
import { Icon } from '../icons/index.jsx'

export default function LivePill({ data, store, route }) {
  const { p, lang } = useT()
  const { live } = useReminders(store.state.plan, data.hub.path.deadline, lang)
  const ref = useRef()
  const [hide, setHide] = useState(null)
  const [, tick] = useState(0)
  useEffect(() => { if (!live) return; const t = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(t) }, [live])
  const show = live && hide !== live.id && route.view !== 'lesson'
  useLayoutEffect(() => {
    if (!show || !ref.current || reduce()) return
    gsap.fromTo(ref.current, { y: 60, scaleX: 0.4, scaleY: 0.7, opacity: 0, filter: 'blur(8px)' }, { y: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'elastic.out(1, 0.6)', clearProps: 'filter' })
  }, [show])
  if (!show) return null
  const left = Math.max(1, Math.round((live.end - Date.now()) / 60000))
  const span = Math.max(1, live.end - live.start), ratio = Math.min(1, Math.max(0, (Date.now() - live.start) / span))
  const nx = nextLessons(data, store.state, 1)[0]
  const close = () => { if (reduce() || !ref.current) { setHide(live.id); return } gsap.to(ref.current, { y: 50, scaleX: 0.5, opacity: 0, duration: 0.35, ease: 'back.in(1.6)', onComplete: () => setHide(live.id) }) }
  const R = 19, C = 2 * Math.PI * R
  return <div ref={ref} className="live-pill" role="status">
    <span className="lp-ring" aria-hidden>
      <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r={R} className="tr" /><circle cx="22" cy="22" r={R} className="fg" strokeDasharray={C} strokeDashoffset={C * ratio} /></svg>
      <b className="num">{left}</b><small>{p({ ar: 'د', en: 'min' })}</small>
    </span>
    <span className="lp-txt">
      <b><i className="pulse" />{p({ ar: 'وقت المذاكرة', en: 'Study time' })}</b>
      <small dir="auto">{nx ? p(nx.l.ar ? { ar: nx.l.ar, en: nx.l.title } : { ar: nx.l.title, en: nx.l.title }) : p({ ar: `متبقٍ ${left} دقيقة`, en: `${left} min left` })}</small>
    </span>
    {nx && <a className="lp-go" href={`#lesson-${nx.c.id}-${nx.l.id}`}><Icon name="play" size={14} />{p({ ar: 'تابع', en: 'Continue' })}</a>}
    <button type="button" className="lp-x" aria-label={p({ ar: 'أغلق', en: 'Close' })} onClick={close}><Icon name="close" size={14} /></button>
  </div>
}
