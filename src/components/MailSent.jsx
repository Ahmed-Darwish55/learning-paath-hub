import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { inboxesFor } from '../lib/email.js'

/* "Check your inbox" — shown after sign-up while the confirmation mail is on its way.
   Same matte object as the padlock: the letter flies out, lands in the tray, the badge pops.
   One primary action: open the user's inbox (Gmail / Outlook / … picked from the address). */
const WAIT = 60

export default function MailSent({ email, onBack, onResend }) {
  const { p } = useT()
  const root = useRef(), art = useRef()
  const [left, setLeft] = useState(WAIT)
  const [state, setState] = useState('idle') // idle | sending | sent | error
  const [err, setErr] = useState('')
  const boxes = inboxesFor(email)

  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(n => n - 1), 1000); return () => clearTimeout(t) }, [left])

  useEffect(() => {
    const q = gsap.utils.selector(art)
    if (reduce()) { gsap.set(q('.ms-badge'), { scale: 1 }); return }
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      tl.from(root.current, { opacity: 0, y: 26, scale: 0.94, filter: 'blur(10px)', duration: 0.6, ease: 'back.out(1.5)', clearProps: 'filter' })
        .from(q('.ms-tray'), { y: 18, opacity: 0, duration: 0.4 }, '-=0.3')
        // the letter leaves on a curved path with a dashed trail behind it
        .fromTo(q('.ms-trail'), { strokeDashoffset: 260 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut' }, '-=0.1')
        .fromTo(q('.ms-fly'), { x: -150, y: 34, opacity: 0 }, { keyframes: [{ x: -80, y: -34, opacity: 1, duration: 0.42 }, { x: 0, y: -8, duration: 0.42 }, { y: 0, duration: 0.3, ease: 'back.out(3)' }] }, '<')
        .fromTo(q('.ms-env'), { rotation: -24, scale: 0.55 }, { keyframes: [{ rotation: -10, scale: 0.8, duration: 0.42 }, { rotation: 4, scale: 1.04, duration: 0.42 }, { rotation: 0, scale: 1, duration: 0.3, ease: 'back.out(3)' }] }, '<')
        .add(() => sfx.whoosh(), '<')
        .to(q('.ms-trail'), { opacity: 0, duration: 0.3 })
        .fromTo(q('.ms-tray'), { y: 0 }, { y: 4, duration: 0.1, yoyo: true, repeat: 1 }, '-=0.5')
        .add(() => sfx.thud(), '<')
        .fromTo(q('.ms-badge'), { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(3.2)' }, '-=0.1')
        .add(() => sfx.ping(), '<')
        .fromTo(q('.ms-spark'), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, stagger: 0.06, ease: 'back.out(3)', transformOrigin: '50% 50%' }, '<')
        .from(root.current.querySelectorAll('.ms-in'), { opacity: 0, y: 12, duration: 0.4, stagger: 0.07 }, 0.45)
      // idle: the letter breathes in the tray, the badge keeps nudging
      gsap.to(q('.ms-float'), { y: -5, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.2 })
      gsap.to(q('.ms-badge'), { scale: 1.16, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1, repeatDelay: 1.4, delay: 3 })
      gsap.to(q('.ms-spark'), { opacity: 0.25, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.3, delay: 2.4 })
    }, root)
    return () => ctx.revert()
  }, [])

  const again = async () => {
    if (left > 0 || state === 'sending') return
    setState('sending'); setErr('')
    const r = await onResend?.()
    if (r && !r.ok) { setState('error'); setErr(r.error || ''); return }
    setState('sent'); setLeft(WAIT); sfx.ping()
    if (!reduce()) gsap.fromTo(art.current.querySelector('.ms-fly'), { y: 0 }, { y: -16, duration: 0.22, yoyo: true, repeat: 1, ease: 'power2.out' })
  }

  return <div className="lk-stage ms-stage">
    <div className="lk-bg" aria-hidden="true"><div className="lk-bg-rows">{[0, 1, 2, 3, 4, 5].map(i => <i key={i} />)}</div></div>
    <section ref={root} className="lk-body ms" aria-live="polite">
      <div ref={art} className="ms-art" aria-hidden="true">
        <svg viewBox="0 0 320 150">
          <path className="ms-trail" d="M18 128 C 70 20, 130 10, 160 62" />
          <g className="ms-spark"><path d="M232 30 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" /></g>
          <g className="ms-spark"><path d="M84 44 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /></g>
          <g className="ms-spark"><circle cx="252" cy="76" r="3" /></g>
          <g className="ms-float">
            <g className="ms-fly"><g className="ms-env">
              <rect x="112" y="40" width="96" height="66" rx="10" className="ms-paper" />
              <path d="M116 48 L160 80 L204 48" className="ms-flap" />
              <path d="M116 100 L146 74 M204 100 L174 74" className="ms-fold" />
              <g className="ms-badge"><circle cx="206" cy="42" r="13" /><text x="206" y="47" textAnchor="middle">1</text></g>
            </g></g>
          </g>
          <g className="ms-tray">
            <path d="M84 100 h28 l8 14 h80 l8 -14 h28 v26 a12 12 0 0 1 -12 12 h-128 a12 12 0 0 1 -12 -12z" />
            <path className="ms-tray-hi" d="M90 106 h18" />
          </g>
        </svg>
      </div>

      <div className="lk-h ms-h ms-in"><b>{p({ ar: 'الرسالة في طريقها إلى بريدك', en: 'Your mail is on its way' })}</b><small>{p({ ar: 'الخطوة الأخيرة: أكّد بريدك الإلكتروني كي يُفتح القفل.', en: 'Last step: confirm your email to unlock.' })}</small></div>

      <div className="ms-to ms-in"><Icon name="envelope" size={16} /><bdi dir="ltr">{email}</bdi><button type="button" onClick={onBack}>{p({ ar: 'تغيير', en: 'Change' })}</button></div>

      <ol className="ms-steps ms-in">
        <li><i>1</i><span>{p({ ar: 'افتح بريدك', en: 'Open your inbox' })}</span></li>
        <li><i>2</i><span>{p({ ar: 'اضغط زر التأكيد', en: 'Press the confirm button' })}</span></li>
        <li><i>3</i><span>{p({ ar: 'ستعود إلى هنا والقفل مفتوح', en: 'You land back here, unlocked' })}</span></li>
      </ol>

      <div className="ms-open ms-in">
        {boxes.map((b, i) => <a key={b.id} className={i ? 'ms-alt' : 'lk-go'} href={b.url} target="_blank" rel="noreferrer noopener" onClick={() => sfx.ping()}>
          <span className="ms-dot" style={{ background: b.hue }} /><span>{p({ ar: 'افتح ', en: 'Open ' })}{b.name}</span><Icon name="external" size={15} />
        </a>)}
      </div>

      <div className="ms-foot ms-in">
        <span className="ms-wait"><i /><i /><i />{p({ ar: 'بانتظار تأكيدك', en: 'Waiting for you to confirm' })}</span>
        <button type="button" className="ms-again" disabled={left > 0 || state === 'sending'} onClick={again}>
          {left > 0 ? <><svg className="ms-ring" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" /><circle cx="10" cy="10" r="8" style={{ strokeDashoffset: 50.3 * (1 - left / WAIT) }} /></svg>{state === 'sent' ? p({ ar: 'أُرسلت مرة أخرى', en: 'Sent again' }) : p({ ar: 'أرسلها مرة أخرى', en: 'Resend' })} <span className="num">{left}</span></>
            : state === 'sending' ? p({ ar: 'جارٍ الإرسال…', en: 'Sending…' }) : <><Icon name="reply" size={14} />{p({ ar: 'أرسلها مرة أخرى', en: 'Resend' })}</>}
        </button>
      </div>
      <small className={'ms-note ms-in' + (state === 'error' ? ' bad' : '')}>{state === 'error' ? (err || p({ ar: 'تعذّر الإرسال. حاول بعد قليل.', en: 'Could not send. Try again shortly.' })) : p({ ar: 'لم تجدها؟ تحقّق من مجلد Spam. عنوان الرسالة "Confirm Your Signup".', en: 'Can’t find it? Check Spam. The subject is “Confirm Your Signup”.' })}</small>
    </section>
  </div>
}
