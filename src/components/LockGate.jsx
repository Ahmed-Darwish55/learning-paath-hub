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
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { sfx, soundOn, setSound } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'

gsap.registerPlugin(MotionPathPlugin)

/* The brass key that flies from the button into the keyhole. Drawn standing up, tip down (the bit hangs on the right),
   so "into the keyhole" is a straight push down, and "turn" is a spin around its own upright axis (rotateY). */
const KEY_W = 30, KEY_H = 78, KEY_TIP = 76 / 104 * KEY_H  // tip of the blade, in px from the top of the drawing
function BrassKey({ ghost }) {
  const g = ghost ? 'lkKeyG' : 'lkKeyM'
  return <svg className={'lk-key' + (ghost ? ' ghost' : '')} viewBox="0 0 40 104" width={KEY_W} height={KEY_H} aria-hidden="true">
    {!ghost && <defs>
      <linearGradient id="lkKeyM" x1="0" x2="1"><stop offset="0" stopColor="#5a3f16" /><stop offset=".22" stopColor="#a5813f" /><stop offset=".46" stopColor="#f6e2ad" /><stop offset=".6" stopColor="#d2ae6a" /><stop offset=".85" stopColor="#8a6630" /><stop offset="1" stopColor="#4a3414" /></linearGradient>
      <radialGradient id="lkKeyBow" cx=".36" cy=".3" r=".85"><stop offset="0" stopColor="#fff1c8" /><stop offset=".35" stopColor="#e2c07c" /><stop offset=".75" stopColor="#9b7a3f" /><stop offset="1" stopColor="#5a4019" /></radialGradient>
    </defs>}
    {/* bow: a ring with a cut-out, engraved inner line */}
    <path d="M20 3a17 17 0 1 0 0.01 0Z M20 13a7 7 0 1 1-0.01 0Z" fillRule="evenodd" fill={ghost ? '#f0d79a' : 'url(#lkKeyBow)'} />
    {!ghost && <circle cx="20" cy="20" r="12.2" fill="none" stroke="#5a4019" strokeOpacity=".45" strokeWidth="1" />}
    {/* collar + blade + bit */}
    <rect x="12.5" y="35" width="15" height="6" rx="2.4" fill={ghost ? '#f0d79a' : `url(#${g})`} />
    <path d="M16.6 40 H23.4 V97 Q23.4 101 20 102 Q16.6 101 16.6 97 Z" fill={ghost ? '#f0d79a' : `url(#${g})`} />
    <path d="M23 70 H31 V75.5 H27.5 V79.5 H32 V86 H27 V90 H31 V95.5 H23 Z" fill={ghost ? '#f0d79a' : `url(#${g})`} />
    {!ghost && <path d="M19 43 V97" stroke="#fff6d8" strokeOpacity=".55" strokeWidth="1.1" strokeLinecap="round" />}
    {!ghost && <path d="M9 14 a13 13 0 0 1 9 -7" fill="none" stroke="#fffbe8" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />}
  </svg>
}

const COMMON = /^(password|passw0rd|123456|1234567|12345678|123456789|qwerty|111111|abc123|admin|letmein|welcome|iloveyou)/i
export function strength(pw) {
  if (!pw) return { lvl: 0, key: 'empty' }
  if (COMMON.test(pw) || /^(.)\1+$/.test(pw)) return { lvl: 1, key: 'common' }
  if (pw.length >= 15) return { lvl: 3, key: 'strong' }
  if (pw.length >= 10 && /[a-z؀-ۿ]/i.test(pw) && (/\d/.test(pw) || /\s|[^\w]/.test(pw))) return { lvl: 2, key: 'ok' }
  return { lvl: 1, key: 'short', need: Math.max(1, 10 - pw.length) }
}

const pwShortAr = n => 'ضعيفة. 10 أحرف على الأقل، وفيها رقم أو رمز.'
const HINTS = {
  empty: { ar: '10 أحرف على الأقل، وفيها رقم أو رمز.', en: 'At least 10 characters, with a number or a symbol.' },
  short: { ar: n => pwShortAr(n), en: n => `Too short or missing a number/symbol.` },
  common: { ar: 'نمط شائع. الطول أهم من الرموز.', en: 'Common pattern. Length beats symbols.' },
  ok: { ar: 'جيدة، ويمكنك المتابعة.', en: 'Good, you can go on.' },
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
  const stage = useRef(null), lock = useRef(null), shackle = useRef(null), bar = useRef(null), box = useRef(null), frame = useRef(null), fill = useRef(null), dots = useRef(null), ok = useRef(null), keyh = useRef(null), goKey = useRef(null), fly = useRef(null), inp = useRef(null), nid = useRef(0), rawT = useRef(0)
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
    // only now is it right: the bead turns into a green ✓, and the key on the button wakes up
    setPhase('ok')
    if (!reduce()) gsap.fromTo(ok.current, { scale: 0.6, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2.6)' })
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)))   // the flying key is now in the DOM
    const gate = stage.current?.closest('.lkg'), bg = gate?.querySelector('.lkg-bg')
    const body = lock.current.querySelector('.lk-body'), hole = keyh.current?.querySelector('.lk-hole')
    const finish = () => onUnlocked?.(r)
    if (reduce()) {
      window.dispatchEvent(new CustomEvent('lk:open')); setPhase('unlocked'); sfx.latch()
      const tl = gsap.timeline({ onComplete: finish })
      tl.set(bar.current, { y: -40 }).add(() => sfx.chime()).to([lock.current, fly.current].filter(Boolean), { opacity: 0, duration: 0.3, delay: 0.9 })
      if (bg) tl.to(bg, { opacity: 0, duration: 0.3 }, '<')
      return
    }
    openWithKey({ body, hole, bg, finish })
  }

  /* The key flies home (Ahmed, 13 Dec): the key icon on the button lifts off as a real brass key, swoops up in an arc
     (spinning once in 3D, a faint trail behind it), lands upright above the keyhole, slides in (the blade disappears
     into the plate), turns a quarter in 3D with two clicks, and the shackle jumps up and swings open — and the lock
     STAYS open, key still in it, for a moment before the gate fades away to the page behind. */
  const openWithKey = ({ body, hole, bg, finish }) => {
    const layer = fly.current, key = layer?.querySelector('.lk-key:not(.ghost)'), ghosts = [...(layer?.querySelectorAll('.lk-key.ghost') || [])]
    const glow = layer?.querySelector('.lk-fly-glow'), sparks = [...(layer?.querySelectorAll('.lk-fly-spark') || [])]
    const ic = goKey.current?.getBoundingClientRect(), pl = keyh.current?.getBoundingClientRect()
    if (!key || !ic || !pl) { finish(); return }
    // geometry (viewport px): start = the icon on the button; hole = the keyhole's round top (24,20 in the 48 plate box)
    const sx = ic.left + ic.width / 2 - KEY_W / 2, sy = ic.top + ic.height / 2 - KEY_H / 2
    const hx = pl.left + pl.width / 2, hy = pl.top + pl.height * (20 / 48)
    const ax = hx - KEY_W / 2, ay = hy - KEY_TIP - 26          // hover pose: upright, tip just above the hole
    const push = Math.min(34, KEY_TIP - 40)                    // how much blade goes into the lock
    const side = (document.dir === 'rtl' ? -1 : 1) * Math.min(150, innerWidth * 0.28)
    const path = [{ x: sx, y: sy }, { x: sx + side * 0.55, y: sy - (sy - ay) * 0.35 }, { x: ax + side * 0.7, y: ay - 40 }, { x: ax, y: ay }]
    const all = [key, ...ghosts]
    gsap.set(all, { x: sx, y: sy, scale: 16 / KEY_H * 2.2, rotation: -135, rotationY: 0, transformPerspective: 500, transformOrigin: '50% 50%', opacity: 0 })
    gsap.set(key, { opacity: 1, clipPath: 'inset(-20% -60% 0% -60%)' })
    if (glow) gsap.set(glow, { x: hx, y: hy, xPercent: -50, yPercent: -50, scale: 0.3, opacity: 0 })
    gsap.set(sparks, { x: hx, y: hy, xPercent: -50, yPercent: -50, scale: 0, opacity: 0 })

    gsap.set(layer, { transformOrigin: `${hx}px ${hy}px` })
    const tl = gsap.timeline({ onComplete: finish })
    // 1) the button lets go of its key: a press, the icon slot empties, the key pops up bigger
    tl.to(goKey.current, { scale: 1.35, duration: 0.14, ease: 'power2.out' })
      .set(goKey.current, { opacity: 0 })
      .add(() => sfx.lift())
      .fromTo(lock.current.querySelector('.lk-go'), { y: 0 }, { y: 2, duration: 0.1, ease: 'power2.out', yoyo: true, repeat: 1 }, '<')
      .to(key, { y: sy - 34, scale: 0.85, rotation: -120, duration: 0.3, ease: 'back.out(2)', filter: 'drop-shadow(0px 18px 14px rgba(0,0,0,.45))' }, '<')
    // 2) the swoop up to the lock: one smooth arc, a full 3D spin on the way, ending upright (tip down) above the keyhole
    const flight = { duration: 0.95, ease: 'power2.inOut' }
    tl.addLabel('fly')
      .to(key, { motionPath: { path: path.slice(1).map(p => ({ x: p.x, y: p.y })), curviness: 1.3 }, ...flight }, 'fly')
      .to(key, { rotation: 0, scale: 1.12, rotationY: 360, duration: flight.duration, ease: 'power2.inOut' }, 'fly')
    ghosts.forEach((gk, i) => {
      const d = 0.045 * (i + 1)
      tl.fromTo(gk, { opacity: 0 }, { opacity: 0.32 - i * 0.09, duration: 0.15 }, `fly+=${d}`)
        .to(gk, { motionPath: { path: path.slice(1).map(p => ({ x: p.x, y: p.y })), curviness: 1.3 }, rotation: 0, scale: 1.12, rotationY: 360, ...flight }, `fly+=${d}`)
        .to(gk, { opacity: 0, duration: 0.22 }, `fly+=${flight.duration - 0.2 + d}`)
    })
    // the lock notices: the keyhole plate lights up and leans in as the key arrives
    tl.to(keyh.current, { scale: 1.14, duration: 0.35, ease: 'power2.out' }, `fly+=${flight.duration - 0.3}`)
    if (glow) tl.to(glow, { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out' }, '<')
    tl.to(key, { scale: 1, filter: 'drop-shadow(0px 8px 6px rgba(0,0,0,.5))', duration: 0.25, ease: 'power2.out' }, `fly+=${flight.duration - 0.05}`)
    // 3) in it goes: the blade slides down into the plate (hidden below the hole), the lock takes the push
    const d = { v: 0 }
    tl.addLabel('in', '>')
      .to(key, { y: ay + 26, duration: 0.16, ease: 'power2.in' }, 'in')
      .add(() => sfx.insert(), 'in+=0.1')
      .to(d, { v: push, duration: 0.3, ease: 'power3.in', onUpdate: () => {
        gsap.set(key, { y: ay + 26 + d.v, clipPath: `inset(-20% -60% ${d.v + 2}px -60%)` })
      } }, 'in+=0.14')
      .to(keyh.current, { scale: 1.02, duration: 0.12, ease: 'power2.in' }, '<0.18')
      .to(body, { y: 3, duration: 0.1, ease: 'power2.out' }, '<0.02')
      .to(body, { y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, '>')
      .to(key, { filter: 'drop-shadow(0px 3px 3px rgba(0,0,0,.55))', duration: 0.2 }, '<')
      .to(sparks, { opacity: 1, scale: 1, duration: 0.01 }, '<-0.1')
      .to(sparks, { x: (i) => hx + Math.cos(i / sparks.length * Math.PI * 2) * (34 + (i % 2) * 14), y: (i) => hy + Math.sin(i / sparks.length * Math.PI * 2) * (34 + (i % 2) * 14), opacity: 0, scale: 0.4, duration: 0.55, ease: 'power3.out' }, '<')
    // 4) the turn: a quarter turn in 3D (the bow goes edge-on), the plate's slot turns with it, two clicks
    tl.addLabel('turn', '-=0.35')
      .add(() => sfx.turn(), 'turn')
      .to(key, { rotationY: 360 + 78, duration: 0.42, ease: 'back.out(1.6)' }, 'turn')
      .to(hole, { rotation: 90, svgOrigin: '24 24', duration: 0.42, ease: 'back.out(1.6)' }, 'turn')
      .to(keyh.current, { scale: 1.08, duration: 0.16, ease: 'power2.out' }, 'turn')
      .add(() => { sfx.latch(); window.dispatchEvent(new CustomEvent('lk:open')); setPhase('unlocked') }, 'turn+=0.3')
    // 5) the shackle jumps up out of the body and swings open on its long right leg; the body drops a hair
      .to(bar.current, { y: -40, duration: 0.42, ease: 'back.out(2.6)' }, 'turn+=0.3')
      .to(body, { y: 6, duration: 0.14, ease: 'power2.out' }, '<')
      .to(key, { y: `+=6`, duration: 0.14, ease: 'power2.out' }, '<')
      .to(body, { y: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, '>')
      .to(key, { y: `-=6`, duration: 0.7, ease: 'elastic.out(1, 0.35)' }, '<')
      .add(() => sfx.chime(), '<-0.1')
      .to(bar.current.querySelector('.lk-swing'), { scaleX: -0.6, svgOrigin: '146 0', duration: 0.6, ease: 'back.out(1.8)' }, '<0.1')
      .to(keyh.current, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, '<')
    if (glow) tl.to(glow, { scale: 1.6, opacity: 0, duration: 0.9, ease: 'power2.out' }, '<')
    // 6) it stays open, key in the lock, long enough to be seen — then the lock and key fade together and the page comes back
    tl.to([lock.current, layer], { scale: 1.05, y: -8, opacity: 0, filter: 'blur(10px)', duration: 0.7, ease: 'power2.in' }, '+=1.1')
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
            <input ref={inp} className="lk-input" type="password" aria-label={label || p({ ar: 'كلمة المرور', en: 'Password' })} value={pw} onChange={onChange} onFocus={() => { if (guard && !guard()) inp.current?.blur() }} autoComplete={needStrong ? 'new-password' : 'current-password'} aria-describedby="lk-hint" spellCheck={false} />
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
            : phase === 'unlocked' ? <><span className="lk-go-key gone"><Icon name="key" size={16} /></span>{p({ ar: 'فُتح القفل', en: 'Unlocked' })}</>
            : phase === 'ok' ? <><span ref={goKey} className="lk-go-key"><Icon name="key" size={16} /></span>{p({ ar: 'جارٍ الفتح…', en: 'Opening…' })}</>
            : <><Icon name="key" size={16} />{submitLabel}</>}
        </button>
      </div>
    </form>
    {(phase === 'ok' || phase === 'unlocked') && !reduce() && createPortal(
      <div ref={fly} className="lk-fly" aria-hidden="true">
        <i className="lk-fly-glow" />
        {Array.from({ length: 8 }, (_, i) => <i key={i} className="lk-fly-spark" />)}
        <BrassKey ghost /><BrassKey ghost /><BrassKey ghost />
        <BrassKey />
      </div>, document.body)}
  </div>
}
