import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'

/* Lesson counter, copied from the slide counter of Ahmed's deck (artifact TGuQ5nYRxZ1KbggYsQ4Rtx, `#cnt`, v97/v180):
   round prev / next buttons around a pill "03 / 10" with a progress ring. The digits flip like a split-flap.
   Ahmed's rule for EVERY menu: the thing you press becomes the menu. Pressing the pill turns the pill itself into
   the panel IN PLACE of the control: the round prev / next buttons shrink away and nothing is left behind (no empty
   slot), the pill grows down and wide over the control's spot with an elastic overshoot, and its own content (ring,
   03 / 10, label) stays as the panel's header while the stepper, title and dots grow in under it. Closing reverses it:
   the body folds away, the shape shrinks back into the pill, the pill pops and the arrows grow back. */
const f2 = n => String(n).padStart(2, '0')

/** A value that flips over (rotateX) whenever it changes. */
function Flip({ value, className = '' }) {
  const el = useRef(), [shown, setShown] = useState(value)
  useLayoutEffect(() => {
    if (value === shown) return
    if (reduce() || !el.current) { setShown(value); return }
    const tl = gsap.timeline()
    tl.to(el.current, { rotationX: 90, duration: 0.1, ease: 'power2.in', transformPerspective: 300 })
      .add(() => setShown(value))
      .fromTo(el.current, { rotationX: -90 }, { rotationX: 0, duration: 0.3, ease: 'back.out(2.4)' })
    return () => { tl.progress(1) }
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return <b ref={el} className={'lc-flip ' + className}>{shown}</b>
}

function Panel({ lessons, index, label, onGo, close, sec }) {
  const { p } = useT()
  const [pick, setPick] = useState(index)
  const n = lessons.length
  const step = (d, e) => {
    setPick(v => (v + d + n) % n); sfx.key()
    if (!reduce() && e) gsap.fromTo(e.currentTarget, { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'elastic.out(1,.4)' })
  }
  const go = () => { close(true); if (pick !== index) setTimeout(() => onGo(pick), reduce() ? 0 : 380) }
  const key = e => {
    if (e.key === 'Escape') { e.preventDefault(); close(true) }
    if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); go() }
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') step(document.dir === 'rtl' && e.key === 'ArrowRight' ? -1 : 1)
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') step(document.dir === 'rtl' && e.key === 'ArrowLeft' ? 1 : -1)
  }
  const l = lessons[pick]
  return <div className="lc-panel" onKeyDown={key}>
    <div className="lc-row">
      <span className="lc-cap">{p({ ar: 'الدرس', en: 'Lesson' })}</span>
      <div className="lc-step" dir="ltr">
        <button type="button" onClick={e => step(-1, e)} aria-label={p({ ar: 'أقل', en: 'Less' })}>−</button>
        <span className="lc-num" dir="ltr">{sec ? <span className="lc-flip lc-sec num">{sec}.</span> : null}<Flip value={sec ? String(pick + 1) : f2(pick + 1)} className="num" /></span>
        <button type="button" onClick={e => step(1, e)} aria-label={p({ ar: 'أكثر', en: 'More' })}>+</button>
      </div>
      <button type="button" className="lc-go" onClick={go}>{p({ ar: 'انتقال', en: 'Go' })}</button>
    </div>
    <i className="lc-hr" />
    <div className="lc-name" aria-live="polite"><small>{label}</small><span key={pick} className="lc-title">{p({ ar: l.ar, en: l.title })}</span></div>
    <div className="lc-dots" dir="ltr" aria-hidden="true">{lessons.map((x, i) => <i key={x.id} className={(i === pick ? 'on' : '') + (i === index ? ' cur' : '')} />)}</div>
  </div>
}

function PillFace({ index, n, label, sec }) {
  return <>
    <svg className="lc-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="9" pathLength="1" style={{ strokeDashoffset: 1 - (index + 1) / n }} /></svg>
    <span className="lc-count num" dir="ltr"><span className="lc-num" dir="ltr">{sec ? <span className="lc-flip lc-sec">{sec}.</span> : null}<Flip value={sec ? String(index + 1) : f2(index + 1)} /></span><small>/ {sec ? n : f2(n)}</small></span>
    <span className="lc-label"><span className="lc-l1">{String(label).split(' · ')[0]}</span>{String(label).includes(' · ') && <span className="lc-l2"> · {String(label).split(' · ').slice(1).join(' · ')}</span>}</span>
  </>
}

/** `sec` (optional) = section number: the face then reads 2.2 / 9, the hub-wide lesson number (section.lesson). */
export default function LessonCounter({ lessons, index, label, onGo, sec }) {
  const { p } = useT()
  const n = lessons.length
  const root = useRef(), pillRef = useRef(), panel = useRef(), prev = useRef(index), tl = useRef(null)
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false) // the panel stays in the DOM while it closes
  // the pill nudges in the direction you moved
  useEffect(() => {
    const d = index - prev.current; prev.current = index
    if (!d || !pillRef.current || reduce()) return
    gsap.fromTo(pillRef.current, { scaleX: 1.06, scaleY: 0.92 }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.1,.4)', clearProps: 'transform' })
  }, [index])
  const move = (d, e) => {
    const t = index + d
    if (t < 0 || t >= n) { if (!reduce()) gsap.fromTo(root.current, { x: 0 }, { x: d * 6, duration: 0.08, yoyo: true, repeat: 3, ease: 'sine.inOut', clearProps: 'x' }); return }
    sfx.key(); if (!reduce()) gsap.fromTo(e.currentTarget, { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'elastic.out(1,.4)' })
    onGo(t)
  }

  // geometry, all relative to .lc (the panel is absolutely positioned inside it, centred with xPercent/yPercent -50)
  const geo = () => {
    const g = root.current.getBoundingClientRect(), r = pillRef.current.getBoundingClientRect()
    return { pill: { x: r.left - g.left + r.width / 2, y: r.top - g.top + r.height / 2, w: r.width, h: r.height }, gw: g.width, gh: g.height }
  }

  // open: the pill itself leaves its slot and becomes the panel (its face stays as the panel's header)
  useLayoutEffect(() => {
    if (!open || !panel.current) return
    const P = panel.current, head = P.querySelector('.lc-pop-head'), body = P.querySelector('.lc-pop-body'), { pill, gw, gh } = geo()
    tl.current?.kill()
    const PW = Math.max(gw, Math.min(340, window.innerWidth - 24))
    gsap.set(P, { width: PW, height: 'auto', xPercent: -50, yPercent: -50, x: gw / 2, y: 0, visibility: 'hidden' })
    const PH = P.offsetHeight, ty = PH / 2, navs = root.current.querySelectorAll('.lc-nav')
    const focusIn = () => body.querySelector('button')?.focus({ preventScroll: true })
    if (reduce()) { gsap.set(navs, { autoAlpha: 0 }); gsap.set(P, { visibility: 'visible', x: gw / 2, y: ty, width: PW, height: PH, borderRadius: 22 }); gsap.set(body, { opacity: 1 }); focusIn(); return }
    // start = exactly the pill: same box, same radius, same face, sharp (it IS the pill)
    gsap.set(P, { visibility: 'visible', opacity: 1, x: pill.x, y: pill.y, width: pill.w, height: pill.h, borderRadius: pill.h / 2, rotation: 0 })
    gsap.set(head, { height: pill.h })
    gsap.set(body, { opacity: 0, y: -8, filter: 'blur(6px)' })
    gsap.set(P.querySelector('.lc-x'), { scale: 0 })
    sfx.ping()
    tl.current = gsap.timeline({ onComplete: focusIn })
      // lift: a little squash as it lets go of the slot
      .fromTo(P, { scaleX: 1, scaleY: 1 }, { scaleX: 1.06, scaleY: 0.9, duration: 0.12, ease: 'power2.out' }, 0)
      .to(P, { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'elastic.out(1.1,.45)' }, 0.12)
      // the arrows shrink away: the pill takes the whole control's place
      .to(navs, { scale: 0.4, autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0)
      // grow from the pill's spot: top stays on the control's top, tall first, wide a moment later
      .to(P, { y: ty, duration: 0.55, ease: 'elastic.out(1,.78)' }, 0.06)
      .to(P, { height: PH, duration: 0.6, ease: 'elastic.out(1.05,.62)' }, 0.1)
      .to(P, { x: gw / 2, width: PW, duration: 0.62, ease: 'elastic.out(1.05,.6)' }, 0.16)
      .to(P, { borderRadius: 22, duration: 0.35, ease: 'power2.out' }, 0.12)
      .to(body, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.32, ease: 'power2.out' }, 0.3)
      .to(P.querySelector('.lc-x'), { scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, 0.34)
      .set(body, { clearProps: 'filter,transform' })
      .set(P, { scaleX: 1, scaleY: 1 })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const show = () => { if (open) return; setMounted(true); setOpen(true) }
  const close = (focusPill = false) => {
    if (!open) return
    setOpen(false)
    const navs = root.current?.querySelectorAll('.lc-nav') || []
    const arrowsBack = () => reduce() ? gsap.set(navs, { autoAlpha: 1, scale: 1, clearProps: 'all' }) : gsap.fromTo(navs, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'elastic.out(1.1,.45)', clearProps: 'all' })
    const P = panel.current, done = () => { setMounted(false); arrowsBack(); if (focusPill) pillRef.current?.focus({ preventScroll: true }); if (!reduce() && pillRef.current) gsap.fromTo(pillRef.current, { scaleX: 1.06, scaleY: 0.9 }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.1,.36)', clearProps: 'transform' }) }
    if (!P || reduce()) { done(); return }
    const { pill } = geo(), body = P.querySelector('.lc-pop-body')
    tl.current?.kill()
    // reverse: the body folds away, the shape shrinks back into the pill and travels up into its slot
    tl.current = gsap.timeline({ onComplete: done })
      .to(body, { opacity: 0, y: -6, filter: 'blur(6px)', duration: 0.14, ease: 'power1.in' }, 0)
      .to(P.querySelector('.lc-x'), { scale: 0, duration: 0.12, ease: 'power1.in' }, 0)
      .to(P, { x: pill.x, width: pill.w, borderRadius: pill.h / 2, duration: 0.26, ease: 'power2.inOut' }, 0.06)
      .to(P, { height: pill.h, duration: 0.24, ease: 'power3.in' }, 0.08)
      .to(P, { y: pill.y, duration: 0.3, ease: 'power3.inOut' }, 0.12)
      .to(P, { scaleX: 1.06, scaleY: 0.9, duration: 0.08, ease: 'power2.out' }, 0.46)
  }
  // click outside closes
  useEffect(() => {
    if (!open) return
    const off = e => { if (!root.current?.contains(e.target)) close() }
    addEventListener('pointerdown', off, true); return () => removeEventListener('pointerdown', off, true)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={root} className={'lc' + (open ? ' is-open' : '')} role="group" aria-label={label}>
    <button type="button" className="lc-nav prev" onClick={e => move(-1, e)} disabled={index <= 0} aria-label={p({ ar: 'الدرس السابق', en: 'Previous lesson' })}><Icon name="chevron" size={18} accent="none" /></button>
    <button ref={pillRef} type="button" className={'lc-pill' + (mounted ? ' away' : '')} aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? close(true) : show())} title={p({ ar: 'اختر درسًا بالرقم', en: 'Pick a lesson by number' })}>
      <PillFace index={index} n={n} label={label} sec={sec} />
    </button>
    <button type="button" className="lc-nav next" onClick={e => move(1, e)} disabled={index >= n - 1} aria-label={p({ ar: 'الدرس التالي', en: 'Next lesson' })}><Icon name="chevron" size={18} accent="none" /></button>
    {mounted && <div ref={panel} className="lc-pop" role="dialog" aria-label={p({ ar: 'اختر الدرس', en: 'Pick a lesson' })}>
      <button type="button" className="lc-pop-head" aria-expanded="true" onClick={() => close(true)} title={p({ ar: 'أغلق', en: 'Close' })}><PillFace index={index} n={n} label={label} sec={sec} /><i className="lc-x" aria-hidden="true"><Icon name="close" size={14} /></i></button>
      <div className="lc-pop-body"><Panel lessons={lessons} index={index} label={label} onGo={onGo} close={close} sec={sec} /></div>
    </div>}
  </div>
}
