/* "Session ended" notice on the sign-in screen, shown once after IdleGuard signed the user out.
 * It is NOT an error and NOT a locked account: the session simply closed after a period without activity.
 * Look: midnight-ink capsule with a brass dial whose hand sweeps round and stops (the session's clock ran out),
 * dropped out of a brass bead at the top with an Apple jelly open, closed back into it. */
import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'

/** Stopped clock: brass bezel, 12 ticks, the hand sweeps once and settles on 12 */
function Dial({ hand }) {
  return <svg viewBox="0 0 56 56" className="ino-dial" aria-hidden="true">
    <defs>
      <linearGradient id="ino-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6e2ad" /><stop offset=".55" stopColor="#c9a565" /><stop offset="1" stopColor="#7d5f2c" /></linearGradient>
      <radialGradient id="ino-face" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#24302b" /><stop offset="1" stopColor="#0c1210" /></radialGradient>
    </defs>
    <circle cx="28" cy="28" r="26" fill="url(#ino-brass)" />
    <circle cx="28" cy="28" r="22" fill="url(#ino-face)" />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1="28" y1={i % 3 ? 8.5 : 8} x2="28" y2={i % 3 ? 10.5 : 12} stroke={i ? '#8d7a4c' : '#f0d79a'} strokeWidth={i % 3 ? 1.2 : 2} strokeLinecap="round" transform={`rotate(${i * 30} 28 28)`} />)}
    <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(240,215,154,.18)" strokeDasharray="1 3.6" />
    <g ref={hand} className="ino-hand"><line x1="28" y1="28" x2="28" y2="12.5" stroke="#f0d79a" strokeWidth="2.2" strokeLinecap="round" /><line x1="28" y1="28" x2="28" y2="32" stroke="#c9a565" strokeWidth="2.2" strokeLinecap="round" /></g>
    <circle cx="28" cy="28" r="2.6" fill="#f6e2ad" stroke="#7d5f2c" strokeWidth=".8" />
  </svg>
}

export default function IdleNotice({ info }) {
  const { p, lang } = useT()
  const [open, setOpen] = useState(true)
  const box = useRef(), hand = useRef()
  const min = Math.max(1, Math.round(info?.min || 30))
  const at = info?.at ? new Date(info.at) : null
  const time = at ? at.toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: 'numeric', minute: '2-digit' }) : ''

  useLayoutEffect(() => {
    const el = box.current; if (!el || reduce()) return
    const kids = el.querySelectorAll('.ino-in > *')
    const tl = gsap.timeline({ delay: 0.35 })
    // jelly: a brass bead drops from the top edge, stretches into the capsule, wobbles and settles
    tl.fromTo(el, { y: -70, scaleX: 0.14, scaleY: 0.5, opacity: 0, borderRadius: 999 },
      { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0)
      .to(el, { scaleX: 1, duration: 0.85, ease: 'elastic.out(1, 0.55)' }, 0.22)
      .to(el, { scaleY: 1, duration: 0.95, ease: 'elastic.out(1, 0.45)', clearProps: 'transform,borderRadius' }, 0.28)
      .fromTo(kids, { opacity: 0, y: 6, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, stagger: 0.07, ease: 'power2.out', clearProps: 'filter' }, 0.5)
    if (hand.current) tl.fromTo(hand.current, { rotation: -300, svgOrigin: '28 28' }, { rotation: 0, svgOrigin: '28 28', duration: 1.6, ease: 'power3.out' }, 0.45)
      .to(hand.current, { keyframes: [{ rotation: 6, duration: 0.1 }, { rotation: -3, duration: 0.12 }, { rotation: 0, duration: 0.3, ease: 'elastic.out(1, 0.4)' }], svgOrigin: '28 28' })
    tl.call(() => sfx.ping?.(), null, 0.6)
    return () => tl.kill()
  }, [])

  if (!open) return null
  const close = () => {
    const el = box.current
    if (!el || reduce()) return setOpen(false)
    gsap.timeline({ onComplete: () => setOpen(false) })
      .to(el.querySelectorAll('.ino-in > *'), { opacity: 0, filter: 'blur(6px)', duration: 0.16, ease: 'power2.in' }, 0)
      .to(el, { scaleX: 0.14, scaleY: 0.55, borderRadius: 999, duration: 0.34, ease: 'power3.in' }, 0.08)
      .to(el, { y: -80, opacity: 0, duration: 0.26, ease: 'power2.in' }, 0.3)
  }

  return <section ref={box} className="ino" role="status" aria-labelledby="ino-t">
    <div className="ino-in">
      <Dial hand={hand} />
      <div className="ino-tx">
        <b id="ino-t">{p({ ar: 'انتهت الجلسة', en: 'Session ended' })}</b>
        <span>{p({ ar: `سُجِّل خروجك تلقائيًا بعد ${min} دقيقة دون نشاط، حفاظًا على أمان حسابك.`, en: `You were signed out automatically after ${min} minutes without activity, to keep your account safe.` })}</span>
        <div className="ino-chips">
          <span className="ino-chip ok"><Icon name="check" size={13} />{p({ ar: 'تقدّمك محفوظ', en: 'Progress saved' })}</span>
          {time && <span className="ino-chip"><Icon name="clock" size={13} /><span className="num">{p({ ar: 'الخروج ' + time, en: 'Signed out ' + time })}</span></span>}
        </div>
      </div>
      <button type="button" className="ino-x" onClick={close} aria-label={p({ ar: 'إغلاق التنبيه', en: 'Dismiss' })}><Icon name="close" size={15} /></button>
    </div>
  </section>
}
