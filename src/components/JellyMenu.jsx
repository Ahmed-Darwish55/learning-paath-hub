/* JellyMenu — iOS 26 "Liquid Glass" jelly morph menu / popover (React 19 + GSAP 3.13).
 * Research notes (WWDC25 "Meet Liquid Glass" #219, "Build a SwiftUI app with the new design" #323, Apple HIG, dev forums 788935/822541):
 * 1. A menu is not presented "over" its button: the glass "bubble simply pops open to reveal the content", staying where you tapped — button and menu are ONE shape (glassEffectID morph inside one GlassEffectContainer).
 * 2. On touch the control first "lifts"/flexes (gel-like press, light energises from under the finger), then the shape stretches out with a spring and the material gets "thicker" (more opaque, deeper shadow) as it grows; closing re-absorbs it into the control.
 * 3. Nearby glass shapes bridge like liquid while close (shared sampling region → a blur+threshold "goo" bridge is the web analogue), then separate cleanly once apart.
 * 4. Material = lensing/refraction + a specular rim (1px inner top highlight, moving highlight that travels around the silhouette during the transition) + soft scatter; shadow adapts to what is behind.
 * 5. Content materialises slightly after the shape (staggered fade/lift of rows); Reduce Motion disables the elastic properties and just crossfades.
 * 6. Glass cannot sample glass: never nest blur-in-blur; text sits on a solid-enough tint, never on raw blur. */
import { createPortal } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'

const MARGIN = 12
const GAP = 8
const isRTL = () => typeof document !== 'undefined' && (document.dir === 'rtl' || document.documentElement.dir === 'rtl' || getComputedStyle(document.documentElement).direction === 'rtl')
const coarse = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

function radiusOf(el, w, h) {
  const raw = getComputedStyle(el).borderTopLeftRadius || '0px'
  const n = parseFloat(raw) || 0
  const px = raw.includes('%') ? (n / 100) * Math.min(w, h) : n
  return Math.min(px, Math.min(w, h) / 2)
}

/* ---------------------------------------------------------------------------------------------
 * jellyMorph(fromEl, toEl, opts) → gsap.timeline
 * Morphs `toEl` (position:fixed, final box already laid out) out of `fromEl`'s rounded rect.
 *  opts.reverse      false=open, true=close (shrinks back into fromEl, items fade first)
 *  opts.items        NodeList/array of children to stagger in/out
 *  opts.goo          wrapper that carries the SVG goo filter (faded in only while shapes bridge)
 *  opts.gooShape     silhouette inside `goo` that mirrors toEl's box
 *  opts.squash       squash fromEl (scale .94 → 1 back.out) so the two read as one jelly
 *  opts.onProgress   (t 0..1) e.g. to move the specular highlight
 *  opts.clearProps   props cleared from toEl at the end of an open (default 'height')
 * --------------------------------------------------------------------------------------------- */
export function jellyMorph(fromEl, toEl, opts = {}) {
  const { reverse = false, items = [], goo = null, gooShape = null, squash = true, duration = 0.6, ease = 'elastic.out(1, 0.72)',
    closeDuration = 0.26, onProgress, onComplete, clearProps = 'height', fromRect: fr0, toRect: tr0 } = opts
  const tl = gsap.timeline({ paused: true, onComplete, onUpdate: onProgress ? () => onProgress(tl.progress()) : undefined })
  if (!fromEl || !toEl) return tl.play()
  const from = fr0 || fromEl.getBoundingClientRect()
  const to = tr0 || toEl.getBoundingClientRect()
  const startBox = { top: from.top, left: from.left, width: from.width, height: from.height, borderRadius: radiusOf(fromEl, from.width, from.height) }
  const endBox = { top: to.top, left: to.left, width: to.width, height: to.height, borderRadius: radiusOf(toEl, to.width, to.height) }
  const nodes = Array.from(items || [])

  if (reduce()) {
    if (!reverse) tl.fromTo(toEl, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: 'power2.out', clearProps: 'y' })
    else tl.to(toEl, { autoAlpha: 0, y: 4, duration: 0.12, ease: 'power2.in' })
    return tl.play()
  }

  if (!reverse) {
    tl.set(toEl, { autoAlpha: 1, ...startBox }, 0)
    tl.to(toEl, { ...endBox, duration, ease, clearProps }, 0)
    if (gooShape) tl.fromTo(gooShape, startBox, { ...endBox, duration, ease }, 0)
    if (goo) tl.fromTo(goo, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.14, ease: 'power1.in' }, 0.1)
    if (squash) tl.fromTo(fromEl, { scale: 1 }, { scale: 0.94, duration: 0.1, ease: 'power2.out' }, 0).to(fromEl, { scale: 1, duration: 0.36, ease: 'back.out(2)', clearProps: 'scale' }, 0.1)
    if (nodes.length) tl.fromTo(nodes, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.28, stagger: 0.025, ease: 'power2.out', clearProps: 'transform' }, 0.12)
  } else {
    const d = closeDuration
    if (nodes.length) tl.to(nodes, { opacity: 0, y: 4, duration: 0.1, stagger: { each: 0.012, from: 'end' }, ease: 'power1.in' }, 0)
    tl.to(toEl, { ...startBox, duration: d, ease: 'power3.in' }, 0.05)
    if (gooShape) tl.fromTo(gooShape, endBox, { ...startBox, duration: d, ease: 'power3.in' }, 0.05)
    if (goo) tl.fromTo(goo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, 0.05 + d * 0.55).to(goo, { autoAlpha: 0, duration: 0.1 }, 0.05 + d)
    tl.to(toEl, { autoAlpha: 0, duration: 0.08 }, 0.05 + d - 0.02)
    if (squash) tl.fromTo(fromEl, { scale: 0.96 }, { scale: 1, duration: 0.34, ease: 'back.out(2)', clearProps: 'scale' }, 0.05 + d - 0.04)
  }
  return tl.play()
}

/* ------------------------------------------------------------------ placement */
function place(tr, pw, ph, { align, side }) {
  const vw = window.innerWidth, vh = window.innerHeight
  const roomBelow = vh - tr.bottom - MARGIN, roomAbove = tr.top - MARGIN
  let s = side
  if (s === 'bottom' && ph + GAP > roomBelow && roomAbove > roomBelow) s = 'top'
  else if (s === 'top' && ph + GAP > roomAbove && roomBelow > roomAbove) s = 'bottom'
  let top = s === 'bottom' ? tr.bottom + GAP : tr.top - GAP - ph
  const rtl = isRTL()
  const a = rtl ? (align === 'start' ? 'end' : align === 'end' ? 'start' : align) : align
  let left = a === 'start' ? tr.left : a === 'end' ? tr.right - pw : tr.left + tr.width / 2 - pw / 2
  left = Math.max(MARGIN, Math.min(left, vw - MARGIN - pw))
  top = Math.max(MARGIN, Math.min(top, vh - MARGIN - ph))
  return { top, left, side: s }
}

/* ------------------------------------------------------------------ context */
const JellyCtx = createContext({ close: () => {}, open: false })
export const useJelly = () => useContext(JellyCtx)

const ITEM_SEL = '[role^="menuitem"]:not([aria-disabled="true"]):not([disabled])'

/* ------------------------------------------------------------------ base */
function JellyBase({ trigger, children, align = 'start', side = 'bottom', width = 240, label, onOpenChange, className = '', role = 'menu', roving = true }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const contentRef = useRef(null)
  const gooRef = useRef(null)
  const gooARef = useRef(null)
  const gooBRef = useRef(null)
  const tlRef = useRef(null)
  const viaKeyboard = useRef(false)
  const fid = 'jelly-goo-' + useId().replace(/[^a-zA-Z0-9]/g, '')

  const emit = useCallback(o => { onOpenChange?.(o) }, [onOpenChange])

  const doOpen = useCallback((kb = false) => { viaKeyboard.current = kb; setMounted(true); setOpen(true); emit(true) }, [emit])

  const close = useCallback(() => {
    if (!open) return
    setOpen(false); emit(false)
    const t = triggerRef.current, p = panelRef.current
    if (p && t && p.contains(document.activeElement)) t.focus({ preventScroll: true })
    tlRef.current?.kill()
    if (!p) { setMounted(false); return }
    tlRef.current = jellyMorph(t, p, {
      reverse: true, items: contentRef.current?.children, goo: gooRef.current, gooShape: gooBRef.current,
      onProgress: pr => p.style.setProperty('--hx', String(isRTL() ? 15 + 70 * pr : 85 - 70 * pr)),
      onComplete: () => setMounted(false),
    })
  }, [open, emit])

  const toggle = useCallback(e => { open ? close() : doOpen(e && e.detail === 0 && e.type === 'click') }, [open, close, doOpen])

  /* lay out + run open morph once the portal is in the DOM */
  useLayoutEffect(() => {
    if (!mounted || !open) return
    const t = triggerRef.current, p = panelRef.current, c = contentRef.current
    if (!t || !p) return
    const tr = t.getBoundingClientRect()
    const pw = Math.min(width, window.innerWidth - MARGIN * 2)
    p.style.width = pw + 'px'; p.style.height = ''
    if (c) c.style.width = pw + 'px'
    const ph = p.offsetHeight
    const pos = place(tr, pw, ph, { align, side })
    p.style.top = pos.top + 'px'; p.style.left = pos.left + 'px'
    p.dataset.side = pos.side
    p.style.setProperty('--hx', String(isRTL() ? 85 : 15))
    gsap.set(gooARef.current, { top: tr.top, left: tr.left, width: tr.width, height: tr.height, borderRadius: radiusOf(t, tr.width, tr.height) })
    tlRef.current?.kill()
    tlRef.current = jellyMorph(t, p, {
      items: c?.children, goo: gooRef.current, gooShape: gooBRef.current,
      toRect: { top: pos.top, left: pos.left, width: pw, height: ph },
      onProgress: pr => p.style.setProperty('--hx', String(isRTL() ? 85 - 70 * pr : 15 + 70 * pr)),
    })
    const first = roving ? p.querySelector(ITEM_SEL) : null
    if (viaKeyboard.current && first) first.focus({ preventScroll: true })
    else p.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, open])

  useEffect(() => () => { tlRef.current?.kill() }, [])

  /* outside click, Esc, scroll, resize */
  useEffect(() => {
    if (!open) return
    const onDown = e => { const t = triggerRef.current, p = panelRef.current; if (p?.contains(e.target) || t?.contains(e.target)) return; close() }
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close() } }
    const reposition = () => {
      const t = triggerRef.current, p = panelRef.current
      if (!t || !p || (tlRef.current && tlRef.current.isActive())) return
      const tr = t.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight
      const pos = place(tr, pw, ph, { align, side })
      p.style.top = pos.top + 'px'; p.style.left = pos.left + 'px'; p.dataset.side = pos.side
      gsap.set(gooARef.current, { top: tr.top, left: tr.left })
    }
    const onScroll = e => { if (panelRef.current?.contains(e.target)) return; coarse() ? close() : reposition() }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', reposition)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', reposition)
    }
  }, [open, close, align, side])

  /* roving focus inside the menu */
  const onPanelKey = e => {
    if (e.key === 'Tab') { e.preventDefault(); close(); return }
    if (!roving) return
    const p = panelRef.current; if (!p) return
    const items = Array.from(p.querySelectorAll(ITEM_SEL)); if (!items.length) return
    const i = items.indexOf(document.activeElement)
    const go = n => { e.preventDefault(); items[(n + items.length) % items.length].focus({ preventScroll: true }) }
    switch (e.key) {
      case 'ArrowDown': return go(i + 1)
      case 'ArrowUp': return go(i - 1)
      case 'Home': return go(0)
      case 'End': return go(items.length - 1)
      case ' ': case 'Enter':
        if (i >= 0 && items[i].tagName === 'A') { e.preventDefault(); items[i].click() }
        return
      default: return
    }
  }

  const onTriggerKey = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || ((e.key === 'Enter' || e.key === ' ') && !open && e.currentTarget.tagName !== 'BUTTON')) {
      e.preventDefault(); if (!open) doOpen(true)
    }
  }

  const triggerProps = {
    'aria-haspopup': role === 'menu' ? 'menu' : 'dialog',
    'aria-expanded': open,
    'data-open': open ? 'true' : 'false',
    'data-jelly-trigger': '',
    onKeyDown: onTriggerKey,
  }

  return (
    <JellyCtx.Provider value={{ close, open }}>
      {trigger({ ref: triggerRef, open, toggle, props: triggerProps })}
      {mounted && createPortal(
        <div className="jelly-root">
          <svg className="jelly-goo-svg" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
              <filter id={fid} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" />
                <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="g" />
                <feComposite in="SourceGraphic" in2="g" operator="atop" />
              </filter>
            </defs>
          </svg>
          <div className="jelly-goo" ref={gooRef} style={{ filter: `url(#${fid})`, WebkitFilter: `url(#${fid})` }} aria-hidden="true">
            <i className="jelly-goo-shape" ref={gooARef} />
            <i className="jelly-goo-shape" ref={gooBRef} />
          </div>
          <div
            ref={panelRef}
            className={`jelly-panel ${className}`.trim()}
            role={role}
            aria-label={label}
            aria-modal={role === 'dialog' ? 'false' : undefined}
            tabIndex={-1}
            data-state={open ? 'open' : 'closing'}
            onKeyDown={onPanelKey}
          >
            <div className="jelly-content" ref={contentRef}>{children}</div>
          </div>
        </div>,
        document.body
      )}
    </JellyCtx.Provider>
  )
}

/* ------------------------------------------------------------------ public components */
export function JellyMenu(props) { return <JellyBase role="menu" roving {...props} /> }
export function JellyPopover({ width = 320, ...props }) { return <JellyBase role="dialog" roving={false} width={width} {...props} /> }
export const JellySheet = JellyPopover

export function JellyItem({ as, icon, tone, checked, shortcut, disabled, onSelect, closeOnSelect = true, children, className = '', href, ...rest }) {
  const { close } = useJelly()
  const Tag = as || (href ? 'a' : 'button')
  const onClick = e => {
    if (disabled) { e.preventDefault(); return }
    onSelect?.(e)
    if (!e.defaultPrevented && closeOnSelect) close()
  }
  return (
    <Tag
      role={checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
      tabIndex={-1}
      type={Tag === 'button' ? 'button' : undefined}
      href={href}
      aria-checked={checked !== undefined ? !!checked : undefined}
      aria-disabled={disabled || undefined}
      disabled={Tag === 'button' ? disabled : undefined}
      data-tone={tone || undefined}
      className={`jelly-item ${className}`.trim()}
      onClick={onClick}
      {...rest}
    >
      {icon ? <span className="jelly-ico"><Icon name={icon} size={18} /></span> : null}
      <span className="jelly-label">{children}</span>
      {shortcut ? <kbd className="jelly-kbd">{shortcut}</kbd> : null}
      {checked ? <span className="jelly-check"><Icon name="check" size={16} /></span> : null}
    </Tag>
  )
}

export function JellyDivider() { return <div className="jelly-divider" role="separator" /> }

export function JellyHeading({ children }) { return <div className="jelly-heading" role="presentation">{children}</div> }
