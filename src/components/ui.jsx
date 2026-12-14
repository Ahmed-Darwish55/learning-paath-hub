import { useEffect, useRef, useState, useLayoutEffect } from 'react'
import gsap from 'gsap'
import { LiquidButton, copyText as _copyText } from './liquid/Liquid.jsx'
import { ghostMorph } from './JellyMenu.jsx'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'

import { reduce } from '../lib/motion.js'

/** Fades + lifts direct children in sequence when mounted or when `k` changes. */
export function Reveal({ children, k, as: Tag = 'div', className, stagger = 0.06, ...rest }) {
  const ref = useRef()
  useEffect(() => {
    if (!ref.current || reduce()) return
    const ctx = gsap.context(() => {
      gsap.from(ref.current.children, { opacity: 0, y: 14, duration: 0.5, ease: 'power2.out', stagger, clearProps: 'all' })
    }, ref)
    // safety net: if rAF is throttled (hidden tab, iframe), never leave content invisible
    const safe = setTimeout(() => ctx.revert(), 1600)
    return () => { clearTimeout(safe); ctx.revert() }
  }, [k])
  return <Tag ref={ref} className={className} {...rest}>{children}</Tag>
}

/** Animated number counter. */
export function Count({ to, suffix = '' }) {
  const ref = useRef()
  useEffect(() => {
    if (!ref.current) return
    if (reduce()) { ref.current.textContent = to + suffix; return }
    const o = { v: 0 }
    const tw = gsap.to(o, { v: to, duration: 1.1, ease: 'power2.out', onUpdate: () => { if (ref.current) ref.current.textContent = Math.round(o.v) + suffix } })
    return () => tw.kill()
  }, [to, suffix])
  return <b ref={ref}>{to}{suffix}</b>
}

/** Circular progress ring (0..1). */
export function Ring({ value, size = 92, stroke = 9, label }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  const ref = useRef()
  useEffect(() => {
    if (!ref.current) return
    const off = c * (1 - value)
    if (reduce()) { ref.current.style.strokeDashoffset = off; return }
    gsap.fromTo(ref.current, { strokeDashoffset: c }, { strokeDashoffset: off, duration: 1.2, ease: 'power3.out' })
  }, [value, c])
  return (
    <div className="ring" style={{ width: size, height: size, '--rs': size + 'px' }} role="img" aria-label={`${Math.round(value * 100)}%`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-soft)" strokeWidth={stroke} />
        <circle ref={ref} cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c} />
      </svg>
      <b>{label ?? Math.round(value * 100) + '%'}</b>
    </div>
  )
}

export function Bar({ value }) {
  const ref = useRef()
  useEffect(() => {
    if (!ref.current) return
    if (reduce()) { ref.current.style.width = value * 100 + '%'; return }
    gsap.to(ref.current, { width: value * 100 + '%', duration: 0.9, ease: 'power2.out' })
  }, [value])
  return <div className="bar"><i ref={ref} /></div>
}

let toastTimer
export function toast(msg) {
  let el = document.querySelector('.toast')
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el) }
  el.textContent = msg; el.hidden = false
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true }, 1600)
}

export const copyText = _copyText

export function CopyBtn({ text, className = 'cpy', label, size = 'sm' }) {
  const { t } = useT()
  return <LiquidButton size={size} className={className === 'cpy' ? 'cpy-lq' : ''} icon="copy" color="violet" copy={text} label={label || t('copy')} doneLabel={t('copied')} />
}

/** Terminal-style command list. cmds: [{c, ar, en, danger}] */
export function Term({ cmds }) {
  const { p, lang, t } = useT()
  return (
    <div className="term">
      {cmds.map((x, i) => (
        <div className={'term-row' + (x.danger ? ' danger' : '')} key={i} title={x.danger ? t('danger') : undefined}>
          <span className="ps">{x.danger ? '!' : '$'}</span>
          <code>{x.c}</code>
          <CopyBtn text={x.c} />
          <span className="why" dir={lang === 'ar' ? 'rtl' : 'ltr'}># {p({ ar: x.ar, en: x.en })}</span>
        </div>
      ))}
    </div>
  )
}

/** Lesson length: clock icon + number + unit ("6 د" / "6 min"), as one left-to-right-safe chip. */
export function Dur({ min, className = '' }) {
  const { lang } = useT()
  if (!min) return null
  const ar = lang === 'ar'
  return <span className={'dur ' + className} title={ar ? `${min} دقيقة` : `${min} minutes`} aria-label={ar ? `${min} دقيقة` : `${min} minutes`}>
    <Icon name="clock" size={12} accent="none" /><b className="num">{min}</b><small>{ar ? 'د' : 'min'}</small>
  </span>
}

// In Arabic text, Latin runs (commands, paths like /etc/kernel, options like -R) are wrapped in <bdi>
// so the bidi algorithm cannot flip their slashes and dots to the wrong side.
const LATIN = /([A-Za-z0-9\/~\\$@|&*=+_.:"'#%?<>()[\]{}-]*[A-Za-z0-9\/~][A-Za-z0-9\/~\\$@|&*=+_.:"'#%?<>()[\]{}-]*(?: +[A-Za-z0-9\/~\\$@|&*=+_.:"'#%?<>()[\]{}-]*[A-Za-z0-9\/~][A-Za-z0-9\/~\\$@|&*=+_.:"'#%?<>()[\]{}-]*)*)/g
function isolate(s) {
  const out = s.split(LATIN)
  return out.flatMap((x, i) => {
    if (!(i % 2)) return [x]
    // sentence punctuation at the end ("… استخدام su.") belongs to the Arabic sentence, not to the command;
    // keep "cd .." and balanced brackets like arr[0] or (~) whole
    let run = x, post = ''
    while (run.length > 1 && /[.,;:!?)\]"']$/.test(run) && !/(^|\s)\.\.$/.test(run)) {
      const ch = run.slice(-1)
      if (ch === ')' && run.split('(').length === run.split(')').length) break
      if (ch === ']' && run.split('[').length === run.split(']').length) break
      if ((ch === '"' || ch === "'") && run.split(ch).length % 2 === 1) break
      post = ch + post; run = run.slice(0, -1)
    }
    return [<bdi key={i} dir="ltr">{run}</bdi>, post]
  })
}
/** Renders text, turning `backtick` spans into inline code chips. */
export function Rich({ text }) {
  if (!text) return null
  const parts = String(text).split(/`([^`]+)`/g)
  const ar = /[\u0600-\u06FF]/.test(text)
  return parts.map((s, i) => (i % 2 ? <code className="c" key={i}>{s}</code> : <span key={i}>{ar || document.documentElement.dir === "rtl" ? isolate(s) : s}</span>))
}

export function Callout({ kind = 'info', title, children, icon }) {
  const ic = icon || { info: 'info', ok: 'check-circle', warn: 'bulb', bad: 'warning' }[kind]
  return <div className={'callout ' + kind}><Icon name={ic} size={22} />{title && <b>{title}</b>}<div>{children}</div></div>
}

export function Crumbs({ items }) {
  return <nav className="crumbs" aria-label="breadcrumb">{items.map((x, i) => <span key={i}>{i > 0 && ' / '}{x.href ? <a href={x.href}>{x.label}</a> : x.label}</span>)}</nav>
}

/**
 * Notice = a Callout that shows up, auto-collapses after `auto` ms into a small icon pinned at the side,
 * and can be re-opened / closed by clicking the icon. Seen-state is remembered per `id` for the session.
 */
export function Notice({ id, kind = 'info', title, children, icon, auto = 6000 }) {
  const key = 'notice.' + id
  const [open, setOpen] = useState(() => { try { return sessionStorage.getItem(key) !== '1' } catch { return true } })
  const box = useRef(), lastRect = useRef(null), pending = useRef(null)
  const ic = icon || { info: 'info', ok: 'check-circle', warn: 'bulb', bad: 'warning' }[kind]
  const collapse = () => { if (box.current) lastRect.current = box.current.getBoundingClientRect(); pending.current = 'close'; setOpen(false); try { sessionStorage.setItem(key, '1') } catch {} }
  const expand = () => { if (box.current) lastRect.current = box.current.getBoundingClientRect(); pending.current = 'open'; setOpen(true) }
  useEffect(() => {
    if (!open || !auto) return
    const h = setTimeout(collapse, auto)
    return () => clearTimeout(h)
  }, [open])
  // Apple-menu morph between the pin and the callout (both directions)
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const from = lastRect.current, act = pending.current; pending.current = null
    if (!act || !from) { if (!reduce()) gsap.fromTo(el, { opacity: 0, scale: 0.96, y: -6 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'back.out(1.6)', clearProps: 'all' }); return }
    const to = el.getBoundingClientRect()
    gsap.set(el, { opacity: 0 })
    ghostMorph(null, el, { fromRect: from, toRect: to })
  }, [open])
  return <div className={'notice ' + kind + (open ? ' open' : ' closed')}>
    {open
      ? <div ref={box} className={'callout ' + kind} role="status"><Icon name={ic} size={22} />{title && <b>{title}</b>}<div>{children}</div>
          <button type="button" className="notice-x" onClick={collapse} aria-label="close"><Icon name="close" size={16} /></button></div>
      : <button ref={box} type="button" className={'notice-pin ' + kind} onClick={expand} title={title} aria-label={title} aria-expanded="false"><Icon name={ic} size={18} /></button>}
  </div>
}

/** Empty state: a small drawing + what is missing + the one action that fills it. Never a bare "—". */
export function EmptyState({ icon = 'info', title, lines = [], href, cta, compact }) {
  return <div className={'empty-state' + (compact ? ' compact' : '')}>
    <span className="es-art" aria-hidden="true"><i /><i /><i /><Icon name={icon} size={compact ? 22 : 28} /></span>
    <b>{title}</b>
    {lines.map((x, i) => <small key={i} className="muted">{x}</small>)}
    {href && cta && <a className="btn sm ghost es-cta" href={href}>{cta}<Icon name="chevron" size={14} className="ic-flip" /></a>}
  </div>
}
