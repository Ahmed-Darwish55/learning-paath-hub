import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'

const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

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

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch {
    try { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok } catch { return false }
  }
}

export function CopyBtn({ text, className = 'cpy' }) {
  const { t } = useT()
  const [ok, setOk] = useState(false)
  return <button className={className} onClick={async () => { if (await copyText(text)) { setOk(true); toast(t('copied')); setTimeout(() => setOk(false), 1200) } }}>{ok ? '✓' : t('copy')}</button>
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

/** Renders text, turning `backtick` spans into inline code chips. */
export function Rich({ text }) {
  if (!text) return null
  const parts = String(text).split(/`([^`]+)`/g)
  return parts.map((s, i) => (i % 2 ? <code className="c" key={i}>{s}</code> : <span key={i}>{s}</span>))
}

export function Callout({ kind = 'info', title, children, icon }) {
  const ic = icon || { info: 'info', ok: 'check-circle', warn: 'bulb', bad: 'warning' }[kind]
  return <div className={'callout ' + kind}><Icon name={ic} size={22} />{title && <b>{title}</b>}<div>{children}</div></div>
}

export function Crumbs({ items }) {
  return <nav className="crumbs" aria-label="breadcrumb">{items.map((x, i) => <span key={i}>{i > 0 && ' / '}{x.href ? <a href={x.href}>{x.label}</a> : x.label}</span>)}</nav>
}
