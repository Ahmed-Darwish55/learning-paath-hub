/* ==========================================================================
   LockGate — the sign-in card is a padlock (from Ahmed's reference reel #2),
   and its password field behaves like reel #1:
   - each typed letter shows for a beat, then pops into a dot
   - weak / wrong password → the field "breaks": its line tilts and the dots roll off and fall (clinks), then it resets
   - accepted → dots melt into a ✓, "Checking…", the shackle pops up and swings open (latch + chime),
     the lock sinks away and the blurred page behind comes into focus
   Sound: lib/sfx.js (synthesised, can be muted on the card). Motion: GSAP, honours reduce().
   ========================================================================== */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { sfx, soundOn, setSound } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'

const COMMON = /^(password|passw0rd|123456|1234567|12345678|123456789|qwerty|111111|abc123|admin|letmein|welcome|iloveyou)/i
export function strength(pw) {
  if (!pw) return { lvl: 0, key: 'empty' }
  if (COMMON.test(pw) || /^(.)\1+$/.test(pw)) return { lvl: 1, key: 'common' }
  if (pw.length >= 15) return { lvl: 3, key: 'strong' }
  if (pw.length >= 10 && /[a-z؀-ۿ]/i.test(pw) && (/\d/.test(pw) || /\s|[^\w]/.test(pw))) return { lvl: 2, key: 'ok' }
  return { lvl: 1, key: 'short', need: Math.max(1, Math.ceil((15 - pw.length) / 5)) }
}

const HINTS = {
  empty: { ar: '15 حرف أو أكتر. كام كلمة ورا بعض بيشتغلوا كويس.', en: '15+ characters. A few words work well.' },
  short: { ar: n => `ضعيف. زوّد ${n === 1 ? 'كلمة' : n + ' كلمات'} كمان.`, en: n => `Weak. Add ${n} more word${n > 1 ? 's' : ''}.` },
  common: { ar: 'نمط مشهور. الطول أهم من الرموز.', en: 'Common pattern. Length beats symbols.' },
  ok: { ar: 'كويس. كلمة كمان وتبقى قوي.', en: 'Good. One more word for strong.' },
  strong: { ar: 'قوي. الطول بيكسب.', en: 'Strong. Length beats clever.' },
}

export default function LockGate({ title, sub, label, submitLabel, needStrong = false, onSubmit, onUnlocked, children, extra }) {
  const { p, lang } = useT()
  const [pw, setPw] = useState('')
  const [ids, setIds] = useState([])          // stable keys for each character (so new ones animate)
  const [raw, setRaw] = useState(-1)          // index of the letter still shown as a letter
  const [phase, setPhase] = useState('idle')  // idle | broken | checking | unlocked
  const [err, setErr] = useState(null)
  const [mute, setMute] = useState(!soundOn())
  const stage = useRef(null), lock = useRef(null), shackle = useRef(null), box = useRef(null), line = useRef(null), dots = useRef(null), ok = useRef(null), inp = useRef(null), nid = useRef(0), rawT = useRef(0)
  const st = strength(pw)
  const hintKey = err ? null : st.key
  const hint = err || (hintKey === 'short' ? (lang === 'ar' ? HINTS.short.ar(st.need) : HINTS.short.en(st.need)) : p(HINTS[hintKey]))

  const onChange = e => {
    if (phase === 'checking' || phase === 'unlocked') return
    const v = e.target.value
    setErr(null); if (phase === 'broken') setPhase('idle')
    if (v.length > pw.length) { const add = v.length - pw.length; setIds(a => [...a, ...Array.from({ length: add }, () => ++nid.current)]); setRaw(v.length - 1); clearTimeout(rawT.current); rawT.current = setTimeout(() => setRaw(-1), 650); sfx.key() }
    else { setIds(a => a.slice(0, v.length)); setRaw(-1); sfx.back() }
    setPw(v)
  }
  // newest letter pops in
  useLayoutEffect(() => {
    if (reduce() || !dots.current) return
    const last = dots.current.querySelector('.lk-ch:last-of-type')
    if (last && raw >= 0) gsap.fromTo(last, { y: 8, scale: 0.4, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.32, ease: 'back.out(2.4)' })
  }, [ids.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // tilt: the whole padlock leans toward the pointer (light 3D)
  useEffect(() => {
    const el = stage.current, lk = lock.current; if (!el || !lk || reduce()) return
    const rx = gsap.quickTo(lk, 'rotationX', { duration: 0.6, ease: 'power3.out' }), ry = gsap.quickTo(lk, 'rotationY', { duration: 0.6, ease: 'power3.out' })
    const move = e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; ry(x * 10); rx(-y * 8) }
    const leave = () => { rx(0); ry(0) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [])

  const rattle = () => {
    if (phase === 'unlocked' || reduce()) return
    sfx.rattle()
    gsap.fromTo(shackle.current, { rotation: 0 }, { keyframes: [{ rotation: -5, y: -4, duration: 0.07 }, { rotation: 4, y: 0, duration: 0.08 }, { rotation: -2, duration: 0.07 }, { rotation: 0, duration: 0.1 }], transformOrigin: '50% 100%' })
  }

  /* weak / wrong → the field breaks and the dots roll off */
  const breakField = message => {
    setPhase('broken'); setErr(message || null)
    const ds = [...(dots.current?.querySelectorAll('.lk-ch') || [])]
    const done = () => { setPw(''); setIds([]); setRaw(-1); if (inp.current) inp.current.value = ''; gsap.set(ds, { clearProps: 'all' }); inp.current?.focus() }
    if (reduce() || !ds.length) { gsap.fromTo(lock.current, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' }); done(); return }
    const bw = box.current.getBoundingClientRect(), tilt = 7
    const tl = gsap.timeline({ onComplete: done })
    tl.to(line.current, { rotation: tilt, transformOrigin: '0% 50%', duration: 0.28, ease: 'power2.out' }, 0)
    ds.forEach((d, i) => {
      const r = d.getBoundingClientRect(), run = bw.right - r.left + 18 + i * 3
      const drop = Math.tan(tilt * Math.PI / 180) * run
      tl.to(d, { x: run, y: drop, rotation: 220, duration: 0.55 + i * 0.012, ease: 'power2.in' }, 0.18 + i * 0.035)
        .to(d, { y: drop + 150 + Math.random() * 60, x: run + 20 + Math.random() * 30, opacity: 0, duration: 0.5, ease: 'power2.in', onStart: () => i % 2 === 0 && sfx.clink(i) }, '>-0.02')
    })
    tl.add(() => sfx.thud(), '-=0.35')
      .to(line.current, { rotation: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' }, '-=0.15')
  }

  /* accepted → ✓, checking, shackle pops, lock sinks, page comes into focus */
  const unlock = async () => {
    const ds = [...(dots.current?.querySelectorAll('.lk-ch') || [])]
    const bw = box.current.getBoundingClientRect(), cx = bw.left + bw.width / 2
    setPhase('checking'); sfx.check()
    if (!reduce()) {
      gsap.to(ds, { x: i => cx - ds[i].getBoundingClientRect().left - 4, scale: 0.3, opacity: 0, duration: 0.38, ease: 'power3.in', stagger: 0.012 })
      gsap.fromTo(ok.current, { scale: 0, rotation: -40 }, { scale: 1, rotation: 0, duration: 0.5, delay: 0.32, ease: 'back.out(2.6)' })
    }
    const r = await onSubmit?.(pw)
    if (r && !r.ok) { gsap.set(ok.current, { scale: 0 }); gsap.set(ds, { clearProps: 'all' }); breakField(r.error); return }
    await new Promise(res => setTimeout(res, reduce() ? 150 : 650))
    setPhase('unlocked'); sfx.latch()
    const tl = gsap.timeline({ onComplete: () => onUnlocked?.(r) })
    if (reduce()) { tl.add(() => sfx.chime()).to(lock.current, { opacity: 0, duration: 0.3, delay: 0.6 }); return }
    tl.to(shackle.current, { y: -26, duration: 0.22, ease: 'power3.out' })
      .to(shackle.current, { rotation: -24, x: -6, duration: 0.6, ease: 'back.out(2.2)', transformOrigin: '21% 100%' }, '+=0.02')
      .add(() => sfx.chime(), '<')
      .to(stage.current.querySelector('.lk-bg'), { filter: 'blur(0px)', opacity: 1, scale: 1, duration: 0.9, ease: 'power2.out' }, '+=0.35')
      .add(() => sfx.whoosh(), '<')
      .to(lock.current, { y: 60, scale: 0.92, opacity: 0, filter: 'blur(10px)', duration: 0.6, ease: 'power2.in' }, '<')
  }

  const submit = e => {
    e?.preventDefault()
    if (phase === 'checking' || phase === 'unlocked') return
    if (!pw) { breakField(p({ ar: 'اكتب الباسورد الأول.', en: 'Type your password first.' })); return }
    if (needStrong && st.lvl < 2) { breakField(); return }
    unlock()
  }

  const titleNow = phase === 'unlocked' ? p({ ar: 'اتفتح', en: 'Unlocked' }) : title
  const subNow = phase === 'unlocked' ? p({ ar: 'أهلًا بيك تاني.', en: 'Welcome back.' }) : sub

  return <div ref={stage} className={'lk-stage is-' + phase}>
    <div className="lk-bg" aria-hidden="true">
      <div className="lk-bg-num num">32 <small>/ 32</small></div>
      <svg viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 100 L60 96 L80 40 L100 62 L160 70 L220 74 L250 20 L400 24" /><path className="fill" d="M0 100 L60 96 L80 40 L100 62 L160 70 L220 74 L250 20 L400 24 L400 120 L0 120 Z" /></svg>
      <div className="lk-bg-rows">{[0, 1, 2, 3, 4].map(i => <i key={i} />)}</div>
    </div>

    <form ref={lock} className="lk" onSubmit={submit} noValidate>
      <svg ref={shackle} className="lk-shackle" viewBox="0 0 140 120" onPointerDown={rattle} aria-hidden="true">
        <defs>
          {/* aged brass tube, as in the reference: dark edges, soft centre highlight */}
          <linearGradient id="lkBrass" x1="0" x2="1"><stop offset="0" stopColor="#3f371a" /><stop offset=".18" stopColor="#6f6331" /><stop offset=".42" stopColor="#b2a56a" /><stop offset=".55" stopColor="#8d8048" /><stop offset=".82" stopColor="#5e5327" /><stop offset="1" stopColor="#3a3217" /></linearGradient>
          <linearGradient id="lkCollar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9a8d52" /><stop offset=".5" stopColor="#6c6030" /><stop offset="1" stopColor="#3f3719" /></linearGradient>
        </defs>
        <path d="M34 114 V60 a36 36 0 0 1 72 0 V114" fill="none" stroke="#2a2410" strokeWidth="22" strokeOpacity=".45" transform="translate(0 2)" />
        <path d="M34 114 V60 a36 36 0 0 1 72 0 V114" fill="none" stroke="url(#lkBrass)" strokeWidth="20" />
        <path d="M30 58 a40 40 0 0 1 22 -34" fill="none" stroke="#e8dca3" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        <rect x="19" y="112" width="30" height="8" rx="4" fill="url(#lkCollar)" />
        <rect x="91" y="112" width="30" height="8" rx="4" fill="url(#lkCollar)" />
      </svg>

      <div className="lk-body">
        <button type="button" className="lk-mute" aria-pressed={!mute} aria-label={p({ ar: 'الصوت', en: 'Sound' })} onClick={() => { setSound(mute); setMute(!mute); if (mute) setTimeout(() => sfx.ping(), 30) }}>
          <Icon name="bell" size={14} />{mute && <i className="lk-mute-x" />}
        </button>
        <div className="lk-h"><b>{titleNow}</b><small>{subNow}</small></div>
        {children}
        <label className={'lk-field' + (st.lvl ? ' s' + st.lvl : '')}>
          <span className="lk-lab">{label || p({ ar: 'الباسورد', en: 'Password' })}</span>
          <span ref={box} className="lk-box" dir="ltr">
            <input ref={inp} className="lk-input" type="password" value={pw} onChange={onChange} autoComplete={needStrong ? 'new-password' : 'current-password'} aria-describedby="lk-hint" spellCheck={false} />
            <span ref={dots} className="lk-dots" aria-hidden="true">
              {ids.map((id, i) => <i key={id} className={'lk-ch' + (i === raw ? ' raw' : '')}>{i === raw ? pw[i] : ''}</i>)}
              <span className="lk-caret" />
            </span>
            <span ref={ok} className="lk-ok" aria-hidden="true"><Icon name="check" size={16} /></span>
            <i ref={line} className="lk-line" />
          </span>
          <span id="lk-hint" className={'lk-hint' + (err || phase === 'broken' ? ' bad' : '')} aria-live="polite">{hint}</span>
        </label>
        {extra}
        <button type="submit" className="lk-go" disabled={phase === 'checking' || phase === 'unlocked'}>
          {phase === 'checking' ? <><span className="lk-spin" />{p({ ar: 'بنتأكد…', en: 'Checking…' })}</>
            : phase === 'unlocked' ? <><Icon name="check" size={16} />{p({ ar: 'تمام', en: 'Code accepted' })}</>
            : <><Icon name="key" size={16} />{submitLabel}</>}
        </button>
      </div>
    </form>
  </div>
}
