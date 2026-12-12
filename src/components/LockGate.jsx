/* ==========================================================================
   LockGate — the sign-in card is a padlock (from Ahmed's reference reel #2),
   and its password field behaves like reel #1:
   - each typed letter shows for a beat, then pops into a dot
   - weak password → the field's own bottom edge sags under the dots and bounces on every key;
     weak / wrong submit → that edge hinges open, the dots roll down it and fall (clinks), then it swings shut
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
  empty: { ar: '15 حرفًا أو أكثر. عدة كلمات متتالية تعمل جيدًا.', en: '15+ characters. A few words work well.' },
  short: { ar: n => `ضعيفة. أضف ${n === 1 ? 'كلمة' : n + ' كلمات'} أخرى.`, en: n => `Weak. Add ${n} more word${n > 1 ? 's' : ''}.` },
  common: { ar: 'نمط شائع. الطول أهم من الرموز.', en: 'Common pattern. Length beats symbols.' },
  ok: { ar: 'جيدة. كلمة أخرى وتصبح قوية.', en: 'Good. One more word for strong.' },
  strong: { ar: 'قوية. الطول هو الأهم.', en: 'Strong. Length beats clever.' },
}

export default function LockGate({ title, sub, label, submitLabel, needStrong = false, guard, onSubmit, onUnlocked, children, extra }) {
  const { p, lang } = useT()
  const [pw, setPw] = useState('')
  const [ids, setIds] = useState([])          // stable keys for each character (so new ones animate)
  const [raw, setRaw] = useState(-1)          // index of the letter still shown as a letter
  const [phase, setPhase] = useState('idle')  // idle | broken | checking | unlocked
  const [err, setErr] = useState(null)
  const [mute, setMute] = useState(!soundOn())
  const stage = useRef(null), lock = useRef(null), shackle = useRef(null), bar = useRef(null), box = useRef(null), frame = useRef(null), fill = useRef(null), dots = useRef(null), ok = useRef(null), keyh = useRef(null), inp = useRef(null), nid = useRef(0), rawT = useRef(0)
  const geo = useRef({ w: 300, h: 50 }), shape = useRef({ sag: 0, a: 0, ext: 1 })
  const st = strength(pw)
  const hintKey = err ? null : st.key
  const hint = err || (!needStrong ? '' : hintKey === 'short' ? (lang === 'ar' ? HINTS.short.ar(st.need) : HINTS.short.en(st.need)) : p(HINTS[hintKey]))


  /* The field is ONE outline (like the reference): its own bottom edge is the part that sags under weak
     passwords, bounces on each key, and hinges down when it breaks — no separate line inside the box. */
  const draw = () => {
    const { w, h } = geo.current, { sag, a, ext } = shape.current, r = 12
    const L = (w - 2 * r) * ext, ex = r + L * Math.cos(a), ey = h + L * Math.sin(a)
    const mx = (r + ex) / 2, my = (h + ey) / 2
    const d = `M${ex} ${ey} Q${mx} ${my + sag * 2} ${r} ${h} Q0 ${h} 0 ${h - r} V${r} Q0 0 ${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${h - r} Q${w} ${h} ${w - r} ${h}`
    frame.current?.setAttribute('d', d)
    // the well under the text follows the bottom edge while it sags (but not when it hinges open)
    fill.current?.setAttribute('d', `M0 ${r} Q0 0 ${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${h - r} Q${w} ${h} ${w - r} ${h} Q${w / 2} ${h + (a ? 0 : sag * 2)} ${r} ${h} Q0 ${h} 0 ${h - r} Z`)
  }
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => { geo.current = { w: el.offsetWidth, h: el.offsetHeight }; frame.current?.parentNode?.setAttribute('viewBox', `0 0 ${el.offsetWidth} ${el.offsetHeight}`); draw() })
    ro.observe(el); return () => ro.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // weak passwords weigh the edge down (more dots = deeper sag); strong pulls it taut. Every key bounces it.
  const sagFor = (v, lvl) => !v ? 0 : lvl === 1 ? Math.min(9, 2 + v.length * 0.55) : lvl === 2 ? Math.min(3, v.length * 0.15) : 0
  const bounce = (v, kick) => {
    if (phase === 'broken' && shape.current.a) return
    const target = needStrong ? sagFor(v, strength(v).lvl) : 0 // sign-in: no strength meter, the edge only bounces
    if (reduce()) { shape.current.sag = target; draw(); return }
    gsap.killTweensOf(shape.current, 'sag')
    gsap.timeline({ onUpdate: draw })
      .to(shape.current, { sag: target + kick, duration: 0.07, ease: 'power2.out' })
      .to(shape.current, { sag: target, duration: 0.75, ease: 'elastic.out(1.1, 0.32)' })
  }

  const onChange = e => {
    if (phase === 'checking' || phase === 'ok' || phase === 'unlocked') return
    const v = e.target.value
    setErr(null); if (phase === 'broken') setPhase('idle')
    if (v.length > pw.length) { const add = v.length - pw.length; setIds(a => [...a, ...Array.from({ length: add }, () => ++nid.current)]); setRaw(v.length - 1); clearTimeout(rawT.current); rawT.current = setTimeout(() => setRaw(-1), 650); sfx.key(); bounce(v, 4); window.dispatchEvent(new CustomEvent('lk:key', { detail: 1 })) }
    else { setIds(a => a.slice(0, v.length)); setRaw(-1); sfx.back(); bounce(v, -2); window.dispatchEvent(new CustomEvent('lk:key', { detail: -1 })) }
    setPw(v)
  }
  // newest letter pops in
  useLayoutEffect(() => {
    if (reduce() || !dots.current) return
    const last = dots.current.querySelector('.lk-ch:last-of-type')
    if (last && raw >= 0) gsap.fromTo(last, { y: 8, scale: 0.4, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.32, ease: 'back.out(2.4)' })
  }, [ids.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // The padlock is one object hanging from its shackle: grab the shackle and the whole lock (shackle + body)
  // swings and lifts with the pointer, then springs back on release (as in the reference reel).
  const grab = e => {
    if (phase === 'unlocked' || phase === 'checking') return
    const lk = lock.current; if (!lk) return
    e.preventDefault(); sfx.rattle()
    if (reduce()) return
    const x0 = e.clientX, y0 = e.clientY
    gsap.killTweensOf(lk, 'rotation,x,y')
    const rot = gsap.quickTo(lk, 'rotation', { duration: 0.35, ease: 'power3.out' }), mx = gsap.quickTo(lk, 'x', { duration: 0.35, ease: 'power3.out' }), my = gsap.quickTo(lk, 'y', { duration: 0.35, ease: 'power3.out' })
    gsap.set(lk, { transformOrigin: '50% 0%' })
    const damp = (v, max) => max * Math.tanh(v / max)
    const move = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0; rot(damp(-dx * 0.09, 9)); mx(damp(dx * 0.35, 28)); my(damp(dy * 0.4, 30)) }
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up)
      gsap.to(lk, { rotation: 0, x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' }); sfx.rattle()
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
  }

  /* weak / wrong → the field's own bottom edge hinges open at its left corner, the dots drop onto it,
     roll down and fall off the end (clinks + a thud); the edge swings back up and closes the box again.
     The lock body answers the same blow: a small dip that settles with it. */
  const breakField = message => {
    setPhase('broken'); setErr(message || null)
    const ds = [...(dots.current?.querySelectorAll('.lk-ch') || [])]
    const done = () => { setPw(''); setIds([]); setRaw(-1); if (inp.current) inp.current.value = ''; gsap.set(ds, { clearProps: 'all' }); inp.current?.focus() }
    gsap.killTweensOf(shape.current)
    if (reduce() || !ds.length) { shape.current = { sag: 0, a: 0, ext: 1 }; draw(); gsap.fromTo(lock.current, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' }); done(); return }
    const { w, h } = geo.current, A = 11 * Math.PI / 180, t = Math.tan(A), bx = box.current.getBoundingClientRect()
    const tl = gsap.timeline({ onComplete: done })
    // the edge lets go: sag snaps out, then it hinges down and reaches a bit past the box
    tl.to(shape.current, { sag: 0, a: A, ext: 1, duration: 0.3, ease: 'power2.in', onUpdate: draw }, 0)
      .to(lock.current, { y: 5, rotation: 0.8, transformOrigin: '50% 0%', duration: 0.18, ease: 'power2.out' }, 0.22)
      .to(lock.current, { y: 0, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' }, 0.4)
    ds.forEach((d, i) => {
      const r = d.getBoundingClientRect(), x0 = r.left - bx.left + r.width / 2, y0 = r.top - bx.top + r.height / 2
      const onEdge = xx => h + (xx - 12) * t - r.height - 1       // dot centre resting on the hinged edge
      const run = (w - 4) - x0 + i * 2                             // roll to the end of the edge
      const t0 = 0.3 + (ds.length - 1 - i) * 0.025                          // the dots nearest the drop go first
      tl.to(d, { y: onEdge(x0) - y0, duration: 0.16, ease: 'power2.in' }, t0)
        .to(d, { x: run, y: onEdge(x0 + run) - y0, rotation: 260, duration: 0.5 + x0 / w * 0.08, ease: 'power2.in' }, '>')
        .to(d, { x: run + 14 + Math.random() * 16, y: onEdge(x0 + run) - y0 + 90 + Math.random() * 40, opacity: 0, duration: 0.4, ease: 'power2.in', onStart: () => i % 2 === 0 && sfx.clink(i) }, '>-0.02')
    })
    tl.add(() => sfx.thud(), '-=0.3')
      .to(shape.current, { a: 0, ext: 1, duration: 0.75, ease: 'elastic.out(1, 0.45)', onUpdate: draw }, '-=0.2')
  }

  /* accepted → the dots slide together into one dot that becomes a green ✓ ("Checking…"),
     then "Unlocked": the shackle lifts straight out of the body, and the lock fades and blurs away
     while the page behind comes into focus (reference reel #2). */
  const unlock = async () => {
    const ds = [...(dots.current?.querySelectorAll('.lk-ch') || [])]
    const bx = box.current.getBoundingClientRect(), cx = bx.left + bx.width / 2
    setPhase('checking'); sfx.check()
    gsap.to(shape.current, { sag: 0, duration: 0.4, ease: 'power2.out', onUpdate: draw })
    // while the server checks, the dots gather into ONE brass bead that pulses (no ✓ yet: nothing is known)
    let gather = null
    if (!reduce() && ds.length) {
      gather = gsap.timeline()
      gather.to(ds, { x: i => cx - (ds[i].getBoundingClientRect().left + 4.5), duration: 0.45, ease: 'power3.inOut', stagger: { each: 0.018, from: 'end' } })
        .to(ds, { scale: 1.6, duration: 0.15, ease: 'power2.out' }, '-=0.12')
        .to(ds, { opacity: 0, duration: 0.12 }, '>')
        .fromTo(ok.current, { scale: 0.3 }, { scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, '<')
    } else gsap.set(ok.current, { scale: 1 })
    window.dispatchEvent(new CustomEvent('lk:check'))
    const r = await onSubmit?.(pw)
    if (r && !r.ok) {
      gather?.kill(); gsap.killTweensOf(ok.current); gsap.set(ok.current, { scale: 0 }); gsap.set(ds, { clearProps: 'all' })
      window.dispatchEvent(new CustomEvent('lk:break')); breakField(r.error); return
    }
    // only now is it right: the bead turns into a green ✓
    setPhase('ok')
    if (!reduce()) gsap.fromTo(ok.current, { scale: 0.6, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2.6)' })
    window.dispatchEvent(new CustomEvent('lk:open'))
    await new Promise(res => setTimeout(res, reduce() ? 150 : 750))
    setPhase('unlocked')
    const gate = stage.current?.closest('.lkg'), bg = gate?.querySelector('.lkg-bg')
    const tl = gsap.timeline({ onComplete: () => onUnlocked?.(r) })
    if (reduce()) { sfx.latch(); tl.add(() => sfx.chime()).to(lock.current, { opacity: 0, duration: 0.3, delay: 0.5 }); if (bg) tl.to(bg, { opacity: 0, duration: 0.3 }, '<'); return }
    const hole = keyh.current?.querySelector('.lk-hole')
    // 1) the key turns in the plate (click), 2) the bar jumps up out of the body and swings open on its right leg (latch + chime),
    // 3) the body drops a hair as the weight leaves it, 4) the whole lock comes toward you and dissolves while the page behind sharpens
    tl.to(keyh.current, { scale: 1.12, duration: 0.16, ease: 'power2.out' })
      .to(hole, { rotation: 90, svgOrigin: '24 24', duration: 0.38, ease: 'back.out(2.2)' }, '<0.04')
      .add(() => sfx.latch(), '-=0.12')
      .to(keyh.current, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' }, '-=0.1')
      .to(bar.current, { y: -40, duration: 0.42, ease: 'back.out(2.6)' }, '-=0.45')
      .to(lock.current.querySelector('.lk-body'), { y: 6, duration: 0.14, ease: 'power2.out' }, '<')
      .to(lock.current.querySelector('.lk-body'), { y: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, '>')
      .add(() => sfx.chime(), '<-0.1')
      .to(bar.current.querySelector('.lk-swing'), { scaleX: -0.6, svgOrigin: '146 0', duration: 0.6, ease: 'back.out(1.8)' }, '<0.1')
      .to(lock.current, { scale: 1.07, y: -10, opacity: 0, filter: 'blur(10px)', duration: 0.6, ease: 'power2.in' }, '+=0.35')
      .add(() => sfx.whoosh(), '<')
    if (bg) tl.to(bg, { opacity: 0, duration: 0.7, ease: 'power2.inOut' }, '<0.1')
  }

  // the lock drops in on its shackle and swings to rest
  useLayoutEffect(() => {
    if (reduce() || !lock.current) return
    gsap.fromTo(lock.current, { y: -70, rotation: 5, opacity: 0, transformOrigin: '50% 0%' }, { y: 0, rotation: 0, opacity: 1, duration: 1.2, ease: 'elastic.out(1, 0.45)', clearProps: 'transform,opacity' })
  }, [])

  const submit = e => {
    e?.preventDefault()
    if (phase === 'checking' || phase === 'ok' || phase === 'unlocked') return
    if (guard && !guard()) return
    if (!pw) { breakField(p({ ar: 'اكتب كلمة المرور أولًا.', en: 'Type your password first.' })); return }
    if (needStrong && st.lvl < 2) { breakField(); return }
    unlock()
  }

  const titleNow = phase === 'unlocked' ? p({ ar: 'فُتح', en: 'Unlocked' }) : title
  const subNow = phase === 'unlocked' ? p({ ar: 'مرحبًا بعودتك.', en: 'Welcome back.' }) : sub

  return <div ref={stage} className={'lk-stage is-' + phase}>

    <form ref={lock} className="lk" onSubmit={submit} noValidate>
      <svg ref={shackle} className="lk-shackle" viewBox="0 0 180 120" onPointerDown={grab} aria-hidden="true">
        <defs>
          {/* aged brass tube, as in the reference: dark edges, soft centre highlight */}
          <linearGradient id="lkBrass" x1="0" x2="1"><stop offset="0" stopColor="#4a3414" /><stop offset=".18" stopColor="#8a6630" /><stop offset=".42" stopColor="#f0d79a" /><stop offset=".55" stopColor="#c9a565" /><stop offset=".82" stopColor="#7d5f2c" /><stop offset="1" stopColor="#3e2b10" /></linearGradient>
          <linearGradient id="lkCollar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6c784" /><stop offset=".5" stopColor="#a5813f" /><stop offset="1" stopColor="#5a4019" /></linearGradient>
        </defs>
        {/* the bar slides up through the collars when it unlocks; the collars stay on the body */}
        {/* the right leg is the long one: it stays in its collar while the short left leg comes free and the bar turns on it */}
        <g ref={bar}><g className="lk-swing">
        <path d="M34 128 V64 a56 46 0 0 1 112 0 V210" fill="none" stroke="#2a2410" strokeWidth="22" strokeOpacity=".45" transform="translate(0 2)" />
        <path d="M34 128 V64 a56 46 0 0 1 112 0 V210" fill="none" stroke="url(#lkBrass)" strokeWidth="20" />
        <path d="M30 62 a60 50 0 0 1 32 -40" fill="none" stroke="#e8dca3" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        </g></g>
        <rect x="19" y="112" width="30" height="8" rx="4" fill="url(#lkCollar)" />
        <rect x="131" y="112" width="30" height="8" rx="4" fill="url(#lkCollar)" />
      </svg>

      <div className="lk-body">
        <button type="button" className="lk-mute" aria-pressed={!mute} aria-label={p({ ar: 'الصوت', en: 'Sound' })} onClick={() => { setSound(mute); setMute(!mute); if (mute) setTimeout(() => sfx.ping(), 30) }}>
          <Icon name="bell" size={14} />{mute && <i className="lk-mute-x" />}
        </button>
        <span ref={keyh} className="lk-plate" aria-hidden="true">
          <svg viewBox="0 0 48 48"><defs><radialGradient id="lkPlate" cx=".38" cy=".3" r=".8"><stop offset="0" stopColor="#f6e0a6" /><stop offset=".45" stopColor="#c9a565" /><stop offset="1" stopColor="#5a4019" /></radialGradient></defs>
            <circle cx="24" cy="24" r="22" fill="url(#lkPlate)" /><circle cx="24" cy="24" r="21.2" fill="none" stroke="#e8dca3" strokeOpacity=".35" />
            <circle cx="24" cy="24" r="16" fill="none" stroke="#3a3217" strokeOpacity=".35" />
            <g className="lk-hole"><circle cx="24" cy="20" r="5.2" fill="#141a17" /><path d="M21 22.5 L19.6 33 H28.4 L27 22.5 Z" fill="#141a17" /></g>
          </svg>
        </span>
        <div className="lk-h"><b>{titleNow}</b><small>{subNow}</small></div>
        {children}
        <label className={'lk-field' + (needStrong && st.lvl ? ' s' + st.lvl : '')}>
          <span className="lk-lab">{label || p({ ar: 'كلمة المرور', en: 'Password' })}</span>
          <span ref={box} className={'lk-box' + (pw ? ' has' : '')} dir="ltr">
            <span className="lk-lead" aria-hidden="true"><Icon name="key" size={16} /></span>
            <span className="lk-ph" aria-hidden="true">{label || p({ ar: 'كلمة المرور', en: 'Password' })}</span>
            <svg className="lk-frame" aria-hidden="true"><path ref={fill} className="lk-well" /><path ref={frame} className="lk-edge" /></svg>
            <input ref={inp} className="lk-input" type="password" value={pw} onChange={onChange} onFocus={() => { if (guard && !guard()) inp.current?.blur() }} autoComplete={needStrong ? 'new-password' : 'current-password'} aria-describedby="lk-hint" spellCheck={false} />
            <span ref={dots} className={'lk-dots' + (ids.length > 26 ? ' many lots' : ids.length > 15 ? ' many' : '')} aria-hidden="true">
              {ids.map((id, i) => <i key={id} className={'lk-ch' + (i === raw ? ' raw' : '')}>{i === raw ? pw[i] : ''}</i>)}
              <span className="lk-caret" />
            </span>
            <span ref={ok} className={'lk-ok' + (phase === 'checking' ? ' wait' : '')} aria-hidden="true">{phase === 'checking' ? <i className="lk-bead" /> : <Icon name="check" size={16} />}</span>
          </span>
          <span id="lk-hint" className={'lk-hint' + (err || phase === 'broken' ? ' bad' : '')} aria-live="polite">{hint}</span>
        </label>
        {extra}
        <button type="submit" className="lk-go" disabled={phase === 'checking' || phase === 'ok' || phase === 'unlocked'}>
          {phase === 'checking' ? <><span className="lk-spin" />{p({ ar: 'جارٍ التحقق…', en: 'Checking…' })}</>
            : phase === 'unlocked' || phase === 'ok' ? <><Icon name="check" size={16} />{p({ ar: 'تم', en: 'Code accepted' })}</>
            : <><Icon name="key" size={16} />{submitLabel}</>}
        </button>
      </div>
    </form>
  </div>
}
