/* Liquid — "Smoked Optical Glass" micro-interactions (reference reel: 9 smoked glass micro-interactions).
 * Shared language: frosted theme-glass pills with a 1px light rim + inner top highlight; a completed action
 * fills the pill with a liquid colour sweep (caustic front), snaps to "✓ label" with a soft overshoot and
 * sheds 2–4 droplets; springs are outBack/elastic; everything respects Reduce Motion.
 * Components: LiquidButton (press / hold / copy / link), LiquidToggle (solar/lunar), LiquidSearch (live bud chip),
 *             LiquidStepper (3-chamber), LiquidSlide (slide to confirm), ShareBloom (satellite buttons), droplets(). */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Icon } from '../../icons/index.jsx'
import { useT } from '../../lib/i18n.jsx'
import { reduce } from '../../lib/motion.js'

export async function copyText(text) {
  text = String(text ?? '').replace(/[\u2066-\u2069]/g, '') // never copy the invisible bidi marks into a terminal
  try { await navigator.clipboard.writeText(text); return true } catch {
    try { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok } catch { return false }
  }
}

const rtl = () => typeof document !== 'undefined' && document.dir === 'rtl'
const COLORS = { ok: '#22c37a', lime: '#c6f24d', danger: '#ff4d6d', info: '#4da3ff', violet: '#8b7dff', amber: '#f1a33a', gold: '#e3c64a', rose: '#ff3d8a' }

/** Shed 2–4 droplets from the top-end corner of `el`. */
export function droplets(el, color = COLORS.ok, n = 3) {
  if (!el || reduce()) return
  const r = el.getBoundingClientRect()
  const end = rtl() ? r.left + 10 : r.right - 10
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i')
    d.className = 'lq-drop'
    const s = 4 + Math.random() * 5
    Object.assign(d.style, { left: end + 'px', top: r.top + 6 + 'px', width: s + 'px', height: s + 'px', background: color })
    document.body.appendChild(d)
    const dx = (rtl() ? -1 : 1) * (6 + Math.random() * 26), dy = -(18 + Math.random() * 30)
    gsap.timeline({ onComplete: () => d.remove() })
      .fromTo(d, { x: 0, y: 0, scale: 0.4, opacity: 0.95 }, { x: dx, y: dy, scale: 1, duration: 0.36 + Math.random() * 0.15, ease: 'power2.out' })
      .to(d, { y: dy + 26, opacity: 0, scale: 0.6, duration: 0.42, ease: 'power2.in' }, '>-0.05')
  }
}

/** Liquid fill sweep on a pill: tweens --p 0→1 on `fill` then settles. Returns a timeline. */
function sweep(pill, fill, { duration = 0.5, color } = {}) {
  const tl = gsap.timeline()
  if (reduce()) { gsap.set(fill, { '--p': 1 }); return tl }
  tl.fromTo(fill, { '--p': 0 }, { '--p': 1, duration, ease: 'power2.inOut' }, 0)
    .fromTo(pill, { scaleX: 1 }, { scaleX: 1.02, scaleY: 0.97, duration: duration * 0.6, ease: 'power1.inOut' }, 0)
    .to(pill, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1, 0.55)' }, duration * 0.6)
  return tl
}

/* ────────────────────────────────────────── LiquidButton
 * mode: 'press' (default) | 'copy' | 'link'   hold: ms to hold before it completes (hold-to-delete)
 * done: controlled done-state (optional)  revert: ms after completion to return to idle (0 = stay) */
export function LiquidButton({ children, label, doneLabel, icon, doneIcon = 'check', color = 'ok', hold = 0, onAction, done: doneProp, revert, href, target, copy, size, className = '', disabled, title, ...rest }) {
  const { t } = useT()
  const pill = useRef(), fill = useRef(), holdTl = useRef(), chip = useRef()
  const [done, setDone] = useState(!!doneProp)
  const [busy, setBusy] = useState(false)
  const [chipTxt, setChipTxt] = useState('')
  useEffect(() => { if (doneProp !== undefined) setDone(!!doneProp) }, [doneProp])
  const col = COLORS[color] || color
  const complete = useCallback(async () => {
    if (busy) return
    setBusy(true)
    const el = pill.current
    if (copy != null) {
      const ok = await copyText(typeof copy === 'function' ? copy() : copy)
      if (!ok) { setBusy(false); return }
      // bud a chip out of the pill ("Clipboard ready")
      const short = String(typeof copy === 'function' ? copy() : copy).trim().split('\n')[0].slice(0, 28)
      setChipTxt(short)
    }
    const tl = sweep(el, fill.current, { color: col })
    tl.add(() => { setDone(true); droplets(el, col) }, reduce() ? 0 : 0.42)
    tl.add(() => { onAction?.(); setBusy(false) }, reduce() ? 0 : 0.5)
    const rv = revert ?? (copy != null ? 1600 : 0)
    if (rv) tl.add(() => { setDone(false); setChipTxt(''); gsap.set(fill.current, { '--p': 0 }) }, '+=' + rv / 1000)
    if (href) tl.add(() => { if (target === '_blank') window.open(href, '_blank', 'noopener'); else location.hash = href.replace(/^#/, '') }, reduce() ? 0 : 0.3)
  }, [busy, copy, onAction, revert, href, target, col])
  // chip bud animation
  useLayoutEffect(() => {
    const c = chip.current; if (!c || !chipTxt || reduce()) return
    gsap.fromTo(c, { y: 10, scale: 0.6, opacity: 0, filter: 'blur(6px)' }, { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.55, ease: 'back.out(1.8)', clearProps: 'filter' })
  }, [chipTxt])
  // hold-to-confirm
  const down = e => {
    if (!hold || disabled || done) return
    e.preventDefault()
    holdTl.current?.kill()
    const el = pill.current
    holdTl.current = gsap.timeline({ onComplete: () => { gsap.set(fill.current, { '--p': 1 }); setDone(true); droplets(el, col, 4); onAction?.(); if (revert) setTimeout(() => { setDone(false); gsap.set(fill.current, { '--p': 0 }) }, revert) } })
      .fromTo(fill.current, { '--p': 0 }, { '--p': 1, duration: hold / 1000, ease: 'power1.in' }, 0)
      .fromTo(el, { scale: 1 }, { scale: 0.985, duration: 0.15, ease: 'power2.out' }, 0)
      .to(el, { '--tremor': 1, duration: hold / 1000 }, 0)
  }
  const up = () => {
    if (!hold || !holdTl.current || done) return
    if (holdTl.current.progress() < 1) { holdTl.current.kill(); gsap.to(fill.current, { '--p': 0, duration: 0.3, ease: 'power2.out' }); gsap.to(pill.current, { scale: 1, '--tremor': 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' }) }
    holdTl.current = null
  }
  const press = e => { if (hold) return; if (e.button !== undefined && e.button !== 0) return; gsap.fromTo(pill.current, { scale: 0.96 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' }) }
  const text = done ? (doneLabel || label || children) : (label || children)
  const Tag = 'button'
  return <span className={'lq-wrap' + (size === 'sm' ? ' sm' : '') + (className ? ' ' + className : '')}>
    {chipTxt && <span ref={chip} className="lq-chip" dir="ltr"><i style={{ background: col }} />{t('clipboardReady') === 'clipboardReady' ? 'Clipboard ready' : t('clipboardReady')} · <code>{chipTxt}</code></span>}
    <Tag ref={pill} type="button" className={'lq lq-btn' + (done ? ' done' : '') + (hold ? ' hold' : '')} data-tone={color} style={{ '--c': col }} disabled={disabled} title={title} aria-live="polite"
      onPointerDown={e => { press(e); down(e) }} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
      onClick={e => { if (hold || disabled) return; complete() }} {...rest}>
      <i ref={fill} className="lq-fill" aria-hidden />
      <span className="lq-in">
        {(done ? doneIcon : icon) && <Icon name={done ? doneIcon : icon} size={size === 'sm' ? 15 : 18} accent="none" />}
        <span className="lq-label">{text}</span>
        {hold > 0 && !done && <span className="lq-holdhint" aria-hidden />}
      </span>
    </Tag>
  </span>
}

/* ────────────────────────────────────────── LiquidToggle (solar / lunar) */
const TOGGLE_LAST = new Map() // remembers the last state per toggle so a remount (e.g. the theme wipe re-rendering the app) still animates
export function LiquidToggle({ on, onChange, labelOn, labelOff, iconOn = 'moon', iconOff = 'sun', size = 'md', className = '' }) {
  const root = useRef(), knob = useRef(), first = useRef(true)
  const key = `${labelOff}|${labelOn}|${iconOn}`
  const travel = () => { const r = root.current, k = knob.current; if (!r || !k) return 0; const pad = (r.clientHeight - k.offsetHeight) / 2; return r.clientWidth - k.offsetWidth - pad * 2 }
  useLayoutEffect(() => {
    const k = knob.current; if (!k) return
    const x = (on ? travel() : 0) * (rtl() ? -1 : 1)
    const prev = TOGGLE_LAST.get(key); TOGGLE_LAST.set(key, on)
    const remountedFlip = first.current && prev !== undefined && prev !== on
    if ((first.current && !remountedFlip) || reduce()) { gsap.set(k, { x, scaleX: 1, scaleY: 1 }); first.current = false; return }
    first.current = false
    gsap.killTweensOf(k)
    const tl = gsap.timeline()
    if (remountedFlip) tl.set(k, { x: (prev ? travel() : 0) * (rtl() ? -1 : 1), scaleX: 1.2, scaleY: 0.92 }, 0)
    tl.to(k, { x, duration: 0.55, ease: 'elastic.out(1, 0.72)' }, 0)
      .to(k, { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' }, 0.1)
  }, [on, size])
  // press: the knob stretches toward where it will travel (jelly), released by the change tween
  const press = () => { const k = knob.current; if (!k || reduce()) return; gsap.to(k, { scaleX: 1.25, scaleY: 0.92, transformOrigin: (on ? (rtl() ? '0% 50%' : '100% 50%') : (rtl() ? '100% 50%' : '0% 50%')), duration: 0.16, ease: 'power2.out' }) }
  const release = () => { const k = knob.current; if (!k || reduce()) return; gsap.to(k, { scaleX: 1, scaleY: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' }) }
  const label = on ? labelOn : labelOff
  return <span className={'lq-tg-wrap ' + size + (className ? ' ' + className : '')}>
    <button ref={root} type="button" role="switch" aria-checked={on} aria-label={label} className={'lq-toggle ' + size + (on ? ' on' : '')}
      onPointerDown={press} onPointerCancel={release} onPointerLeave={release} onClick={e => { onChange?.(!on, e.currentTarget) }}>
      <span ref={knob} className="lq-knob"><Icon name={on ? iconOn : iconOff} size={size === 'lg' ? 16 : 14} accent="none" /></span>
    </button>
    {label && <span className="lq-tg-txt" aria-hidden>{label}</span>}
  </span>
}

/* ────────────────────────────────────────── LiquidSearch (live bud chip) */
export function LiquidSearch({ value, onChange, placeholder, count, countLabel, onSubmit, autoFocus, className = '' }) {
  const chip = useRef(), prev = useRef(null)
  const show = value && count != null
  useLayoutEffect(() => {
    const c = chip.current; if (!c) return
    if (show && prev.current === null && !reduce()) gsap.fromTo(c, { y: 14, scale: 0.5, opacity: 0, filter: 'blur(8px)' }, { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.55, ease: 'back.out(2)', clearProps: 'filter' })
    else if (show && prev.current !== count && !reduce()) gsap.fromTo(c, { scale: 1.12 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' })
    prev.current = show ? count : null
  }, [show, count])
  return <label className={'lq lq-search' + (className ? ' ' + className : '')}>
    <Icon name="search" size={18} accent="none" />
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoFocus={autoFocus} onKeyDown={e => e.key === 'Enter' && onSubmit?.()} />
    {value ? <button type="button" className="lq-x" onClick={() => onChange('')} aria-label="clear"><Icon name="close" size={12} accent="none" /></button> : <span className="lq-orb" aria-hidden />}
    {show && <span ref={chip} className={'lq-chip bud' + (count === 0 ? ' zero' : '')}><i />{count} {countLabel}</span>}
  </label>
}

/* ────────────────────────────────────────── LiquidStepper (3 chambers, directional cap kick) */
export function LiquidStepper({ value, min = 1, max, label, onChange, format }) {
  const num = useRef(), root = useRef()
  const dir = useRef(0)
  const go = d => {
    const n = value + d; if (n < min || n > max) { gsap.fromTo(root.current, { x: 0 }, { x: d * 6, duration: 0.08, yoyo: true, repeat: 3, ease: 'sine.inOut', clearProps: 'x' }); return }
    dir.current = d; onChange(n)
    const cap = root.current?.querySelector(d > 0 ? '.lq-cap.plus' : '.lq-cap.minus')
    if (cap && !reduce()) gsap.fromTo(cap, { scale: 1 }, { scale: 1.18, duration: 0.12, ease: 'power2.out', yoyo: true, repeat: 1 })
  }
  useLayoutEffect(() => {
    const el = num.current; if (!el || !dir.current || reduce()) return
    gsap.fromTo(el, { y: dir.current * 14, opacity: 0, filter: 'blur(4px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.4, ease: 'back.out(1.6)', clearProps: 'filter' })
  }, [value])
  const shown = format ? format(value) : value
  return <div ref={root} className="lq lq-stepper" role="group">
    <button type="button" className="lq-cap minus" onClick={() => go(-1)} aria-label="previous" disabled={value <= min}><Icon name="chevron" size={16} accent="none" className="prev" /></button>
    <span className="lq-mid"><span ref={num} className="lq-num num" dir="ltr">{shown}</span>{label && <span className="lq-mid-label">{label}</span>}</span>
    <button type="button" className="lq-cap plus" onClick={() => go(1)} aria-label="next" disabled={value >= max}><Icon name="chevron" size={16} accent="none" className="next" /></button>
  </div>
}

/* ────────────────────────────────────────── LiquidSlide (slide to confirm) */
export function LiquidSlide({ label, releaseLabel, doneLabel, onConfirm, done: doneProp, color = 'ok', icon = 'check' }) {
  const track = useRef(), puck = useRef(), wake = useRef()
  const [done, setDone] = useState(!!doneProp)
  const [armed, setArmed] = useState(false)
  useEffect(() => { setDone(!!doneProp) }, [doneProp])
  const col = COLORS[color] || color
  const drag = useRef(null)
  const span = () => track.current.clientWidth - puck.current.offsetWidth - 8
  const setX = x => { gsap.set(puck.current, { x: (rtl() ? -1 : 1) * x }); gsap.set(wake.current, { '--p': x / span() }) }
  const onDown = e => { if (done) return; drag.current = { x0: e.clientX, cur: 0 }; puck.current.setPointerCapture(e.pointerId); gsap.to(puck.current, { scale: 1.08, duration: 0.2 }) }
  const onMove = e => {
    if (!drag.current) return
    const dx = (e.clientX - drag.current.x0) * (rtl() ? -1 : 1)
    const x = Math.max(0, Math.min(span(), dx)); drag.current.cur = x; setX(x); setArmed(x / span() > 0.82)
  }
  const onUp = () => {
    if (!drag.current) return
    const x = drag.current.cur, ok = x / span() > 0.82; drag.current = null
    gsap.to(puck.current, { scale: 1, duration: 0.3 })
    if (ok) { gsap.to(puck.current, { x: (rtl() ? -1 : 1) * span(), duration: 0.2 }); gsap.to(wake.current, { '--p': 1.2, duration: 0.35, ease: 'power2.out', onComplete: () => { setDone(true); droplets(track.current, col, 4); onConfirm?.() } }) }
    else { gsap.to(puck.current, { x: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)' }); gsap.to(wake.current, { '--p': 0, duration: 0.4, ease: 'power2.out' }); setArmed(false) }
  }
  return <div ref={track} className={'lq lq-slide' + (done ? ' done' : '') + (armed ? ' armed' : '')} data-tone={color} style={{ '--c': col }}>
    <i ref={wake} className="lq-fill" aria-hidden />
    <span className="lq-slide-label">{done ? <><Icon name={icon} size={18} accent="none" />{doneLabel}</> : armed ? releaseLabel : label}</span>
    {!done && <span className="lq-slide-ghost" aria-hidden><i /><i /><i /></span>}
    {!done && <button ref={puck} type="button" className="lq-puck" aria-label={label} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gsap.to(wake.current, { '--p': 1.2, duration: 0.4, onComplete: () => { setDone(true); onConfirm?.() } }) } }}>
      <Icon name="chevron" size={18} accent="none" className="ic-flip" /></button>}
  </div>
}

/* ────────────────────────────────────────── ShareBloom (satellite buttons bud out of a pill) */
export function ShareBloom({ label, closeLabel, icon = 'external', items = [], doneLabel, color = 'info' }) {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const root = useRef(), fill = useRef(), orbs = useRef()
  const fid = 'bloom-' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const col = COLORS[color] || color
  useLayoutEffect(() => {
    const o = orbs.current; if (!o) return
    const kids = [...o.children]
    if (!kids.length) return
    if (reduce()) { gsap.set(kids, { opacity: open ? 1 : 0 }); return }
    if (open) gsap.fromTo(kids, { x: 0, y: 0, scale: 0.2, opacity: 0 }, { x: i => kids[i].dataset.x, y: i => kids[i].dataset.y, scale: 1, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'back.out(1.7)' })
    else gsap.to(kids, { x: 0, y: 0, scale: 0.2, opacity: 0, duration: 0.3, stagger: { each: 0.03, from: 'end' }, ease: 'power3.in' })
  }, [open])
  useEffect(() => {
    if (!open) return
    const h = e => { if (!root.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', h, true); return () => document.removeEventListener('pointerdown', h, true)
  }, [open])
  const pick = async it => {
    setOpen(false)
    const ok = it.onSelect ? await it.onSelect() : true
    if (it.href) { if (it.target === '_blank') window.open(it.href, '_blank', 'noopener'); else location.hash = it.href.replace(/^#/, '') }
    if (ok !== false && (it.done || doneLabel)) {
      const el = root.current.querySelector('.lq-btn')
      sweep(el, fill.current, {}).add(() => { setDone(it.done || doneLabel); droplets(el, col) }, 0.42).add(() => { setDone(false); gsap.set(fill.current, { '--p': 0 }) }, '+=1.6')
    }
  }
  const n = items.length, R = 64
  return <div ref={root} className={'lq-bloom' + (open ? ' open' : '')} data-tone={color} style={{ '--c': col }}>
    <svg width="0" height="0" aria-hidden><defs><filter id={fid}><feGaussianBlur stdDeviation="5" result="b" /><feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 16 -6" result="g" /><feComposite in="SourceGraphic" in2="g" operator="atop" /></filter></defs></svg>
    <div ref={orbs} className="lq-orbs" style={{ filter: open ? undefined : `url(#${fid})` }}>
      {items.map((it, i) => { const a = Math.PI * (0.15 + 0.7 * (n === 1 ? 0.5 : i / (n - 1))); const x = Math.cos(a) * R * (rtl() ? -1 : 1), y = -Math.sin(a) * R; return <button key={i} type="button" className="lq-orb-btn" data-x={x} data-y={y} onClick={() => pick(it)} title={it.label} aria-label={it.label} tabIndex={open ? 0 : -1}><Icon name={it.icon} size={18} accent="none" /><span className="lq-orb-tip">{it.label}</span></button> })}
    </div>
    <button type="button" className={'lq lq-btn' + (done ? ' done' : '')} aria-expanded={open} onClick={() => !done && setOpen(o => !o)}>
      <i ref={fill} className="lq-fill" aria-hidden />
      <span className="lq-in">{done ? <><Icon name="check" size={18} accent="none" /><span className="lq-label">{done}</span></> : <><Icon name={open ? 'close' : icon} size={18} accent="none" /><span className="lq-label">{open ? closeLabel : label}</span></>}</span>
    </button>
  </div>
}
