/* Study mode on phones.
   - MobileStudyButton: the play button morphs (Apple jelly) into a sheet that explains, with a drawing,
     how to keep the lecture floating with the phone's own Picture-in-Picture, then opens it.
   - StudyDock: an in-page floating "now watching" dock (drop-in with bounce) that stays above the tab bar
     while you read the summary: elapsed time vs lesson length, back to video, mark done. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { JellyPopover, useJelly } from './JellyMenu.jsx'
import { startMobile, endMobile, useMobileSession } from '../lib/studyMode.js'

function PipArt() {
  // phone with the hub on screen and a small video window floating in the corner
  return <svg className="sd-art" viewBox="0 0 220 120" role="img" aria-hidden="true">
    <rect x="70" y="6" width="80" height="108" rx="14" className="sd-phone" />
    <rect x="78" y="18" width="64" height="8" rx="4" className="sd-line" />
    <rect x="78" y="32" width="50" height="6" rx="3" className="sd-line soft" />
    <rect x="78" y="44" width="58" height="6" rx="3" className="sd-line soft" />
    <rect x="78" y="56" width="40" height="6" rx="3" className="sd-line soft" />
    <g className="sd-pip"><rect x="104" y="70" width="40" height="26" rx="6" className="sd-video" /><path d="M120 78 l8 5 -8 5z" className="sd-playic" /></g>
    <path d="M40 40 q12 -16 30 -10" className="sd-arrow" /><circle cx="36" cy="46" r="10" className="sd-dot" /><text x="36" y="50" textAnchor="middle" className="sd-n">1</text>
    <path d="M180 84 q-12 10 -34 2" className="sd-arrow" /><circle cx="186" cy="78" r="10" className="sd-dot" /><text x="186" y="82" textAnchor="middle" className="sd-n">2</text>
  </svg>
}

function SheetBody({ url, lessonKey }) {
  const { p } = useT()
  const { close } = useJelly()
  const steps = [
    { ar: 'افتح الدرس وشغّل الفيديو.', en: 'Open the lecture and play it.' },
    { ar: 'اضغط زر ملء الشاشة.', en: 'Tap full screen.' },
    { ar: 'اسحب لأعلى إلى الـ Home: سيبقى الفيديو عائمًا.', en: 'Swipe up to Home: the video keeps floating.' },
    { ar: 'عد إلى هنا واقرأ الملخص أثناء المشاهدة.', en: 'Come back here and read along.' }
  ]
  return <div className="sd-sheet">
    <PipArt />
    <b className="sd-title">{p({ ar: 'الفيديو والملخص معًا', en: 'Video and summary together' })}</b>
    <ol className="sd-steps">{steps.map((s, i) => <li key={i}><span className="sd-k num">{i + 1}</span><span>{p(s)}</span></li>)}</ol>
    <button type="button" className="btn primary sd-go" onClick={() => { close(); startMobile(url, lessonKey) }}><Icon name="play" size={18} />{p({ ar: 'افتح الدرس على Udemy', en: 'Open the lecture on Udemy' })}</button>
    <small className="muted sd-note">{p({ ar: 'إذا كان تطبيق Udemy مثبّتًا، فسيُفتح الرابط فيه.', en: 'If the Udemy app is installed, the link opens in it.' })}</small>
  </div>
}

export function MobileStudyButton({ url, lessonKey, label }) {
  const { p } = useT()
  return <JellyPopover width={340} align="start" label={p({ ar: 'شغّل الفيديو', en: 'Play video' })}
    trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="btn sd-trigger" {...props} onClick={toggle}><Icon name="play" size={18} />{label}</button>}>
    <SheetBody url={url} lessonKey={lessonKey} />
  </JellyPopover>
}

const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export function StudyDock({ lessonKey, title, minutes, done, onDone }) {
  const { p } = useT()
  const s = useMobileSession()
  const ref = useRef()
  const [now, setNow] = useState(Date.now())
  const show = !!s && s.key === lessonKey
  useEffect(() => { if (!show) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [show])
  useLayoutEffect(() => {
    if (!show || !ref.current || reduce()) return
    gsap.fromTo(ref.current, { y: 70, scaleX: 0.45, scaleY: 0.7, opacity: 0, filter: 'blur(8px)' }, { y: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'elastic.out(1, 0.65)', clearProps: 'transform,filter' })
  }, [show])
  if (!show) return null
  const el = now - s.at, goal = (minutes || 1) * 60000, ratio = Math.min(1, el / goal)
  const hide = after => { if (reduce() || !ref.current) { after(); return } gsap.to(ref.current, { y: 60, scaleX: 0.5, opacity: 0, duration: 0.35, ease: 'back.in(1.6)', onComplete: after }) }
  return <div ref={ref} className="study-dock glass-3" role="status" aria-live="polite">
    <span className="sd-ring" style={{ '--r': ratio }} aria-hidden="true"><Icon name="play" size={14} /></span>
    <span className="sd-txt"><b>{p({ ar: 'تشاهد الآن', en: 'Now watching' })}</b><small className="num" dir="ltr">{mmss(el)} / {minutes}:00</small></span>
    <a className="ibtn round" href={s.url} target="_blank" rel="noopener" aria-label={p({ ar: 'عد إلى الفيديو', en: 'Back to video' })} title={p({ ar: 'عد إلى الفيديو', en: 'Back to video' })}><Icon name="external" size={17} /></a>
    {!done && <button type="button" className="btn sm primary" onClick={() => hide(() => { onDone(); endMobile() })}><Icon name="check" size={15} />{p({ ar: 'أنهيته', en: 'Done' })}</button>}
    <button type="button" className="ibtn round" aria-label={p({ ar: 'أغلق', en: 'Close' })} onClick={() => hide(endMobile)}><Icon name="close" size={16} /></button>
    <span className="sr-only">{title}</span>
  </div>
}
