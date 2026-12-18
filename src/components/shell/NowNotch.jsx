/* «النتوء» — a hardware-black notch hanging from the top edge of the screen (desktop only), modelled on the
 * MacBook notch that grows into a live activity. Collapsed it is a 12px sliver whose lime line shows how far the
 * current course is. Hover, focus or a tap opens it in place (clip-path only, so the page never reflows) into a
 * "continue" card: course ring, lesson number and title, time, and a play button that opens the lesson. */
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { resumeLesson, courseStats, daysLeft } from '../../lib/progress.js'
import { lessonNo } from '../../lib/data.js'
import { Icon } from '../../icons/index.jsx'

export default function NowNotch({ data, store, route }) {
  const { p, lang } = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => { setOpen(false) }, [route.view, route.course, route.lesson])
  useEffect(() => {
    if (!open) return
    const off = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = e => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('pointerdown', off); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', esc) }
  }, [open])
  if (route.view === 'lesson' || route.view === 'quiz' || route.view === 'exam') return null
  const r = resumeLesson(data, store.state)
  if (!r) return null
  const st = courseStats(r.c, store.state) || {}
  const pct = st.total ? Math.round((st.done / st.total) * 100) : 0
  const title = lang === 'ar' ? (r.l.ar || r.l.title) : r.l.title
  const course = p(r.c.title)
  const href = `#lesson-${r.c.id}-${r.l.id}`
  const left = data.hub?.path?.deadline ? daysLeft(data.hub.path.deadline) : null
  const R = 17, C = 2 * Math.PI * R
  return <div ref={ref} className={'nn' + (open ? ' open' : '')} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button type="button" className="nn-hit" aria-expanded={open} aria-label={p({ ar: 'تابع من حيث توقفت: ', en: 'Continue: ' }) + title}
      onClick={() => setOpen(o => !o)} onFocus={() => setOpen(true)}>
      <i className="nn-line" style={{ '--nn-p': pct / 100 }} aria-hidden />
    </button>
    <div className="nn-body" aria-hidden={!open}>
      <span className="nn-ring" aria-hidden>
        <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r={R} className="tr" /><circle cx="20" cy="20" r={R} className="fg" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} /></svg>
        <b className="num">{pct}<small>%</small></b>
      </span>
      <span className="nn-txt">
        <span className="nn-eb"><i className="nn-dot" aria-hidden />{p({ ar: 'تابع من حيث توقفت', en: 'Pick up where you left off' })}</span>
        <span className="nn-t"><b className="num">{lessonNo(r.l.si, r.l.li)}</b> <span>{title}</span></span>
        <span className="nn-m">{course}{r.l.min ? <> · <span className="num">{r.l.min}</span> {p({ ar: 'د', en: 'min' })}</> : null}{left != null ? <> · <span className="num">{left}</span> {p({ ar: 'يومًا متبقيًا', en: 'days left' })}</> : null}</span>
      </span>
      <a className="nn-go" href={href} tabIndex={open ? 0 : -1} aria-label={p({ ar: 'افتح الدرس', en: 'Open the lesson' })}><Icon name="play" size={18} /></a>
    </div>
  </div>
}
