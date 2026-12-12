import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { JellyPopover, useJelly } from './JellyMenu.jsx'

/* Lesson counter, modelled on the slide counter of Ahmed's deck:
   round prev / next buttons around a pill "03 / 10" with a progress ring. The digits flip like a split-flap.
   Pressing the pill squashes it and it grows into a glass panel (JellyPopover): pick a lesson by number, then "Go". */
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

function Panel({ lessons, index, label, onGo }) {
  const { p } = useT(); const { close } = useJelly()
  const [pick, setPick] = useState(index)
  const n = lessons.length
  const step = (d, e) => {
    setPick(v => (v + d + n) % n); sfx.key()
    if (!reduce() && e) gsap.fromTo(e.currentTarget, { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'elastic.out(1,.4)' })
  }
  const go = () => { close(); if (pick !== index) onGo(pick) }
  const key = e => {
    if (e.key === 'Enter') { e.preventDefault(); go() }
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') step(document.dir === 'rtl' && e.key === 'ArrowRight' ? -1 : 1)
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') step(document.dir === 'rtl' && e.key === 'ArrowLeft' ? 1 : -1)
  }
  const l = lessons[pick]
  return <div className="lc-panel" onKeyDown={key}>
    <div className="lc-row">
      <span className="lc-cap">{p({ ar: 'الدرس', en: 'Lesson' })}</span>
      <div className="lc-step" dir="ltr">
        <button type="button" onClick={e => step(-1, e)} aria-label={p({ ar: 'أقل', en: 'Less' })}>−</button>
        <Flip value={f2(pick + 1)} className="num" />
        <button type="button" onClick={e => step(1, e)} aria-label={p({ ar: 'أكثر', en: 'More' })}>+</button>
      </div>
      <button type="button" className="lc-go" onClick={go}>{p({ ar: 'انتقال', en: 'Go' })}</button>
    </div>
    <i className="lc-hr" />
    <div className="lc-name" aria-live="polite"><small>{label}</small><span key={pick} className="lc-title">{p({ ar: l.ar, en: l.title })}</span></div>
    <div className="lc-dots" dir="ltr" aria-hidden="true">{lessons.map((x, i) => <i key={x.id} className={(i === pick ? 'on' : '') + (i === index ? ' cur' : '')} />)}</div>
  </div>
}

export default function LessonCounter({ lessons, index, label, onGo }) {
  const { p } = useT()
  const n = lessons.length
  const root = useRef(), prev = useRef(index)
  // the pill nudges in the direction you moved
  useEffect(() => {
    const d = index - prev.current; prev.current = index
    const pill = root.current?.querySelector('.lc-pill')
    if (!d || !pill || reduce()) return
    gsap.fromTo(pill, { scaleX: 1.06, scaleY: 0.92 }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.1,.4)', clearProps: 'transform' })
  }, [index])
  const move = (d, e) => {
    const t = index + d
    if (t < 0 || t >= n) { if (!reduce()) gsap.fromTo(root.current, { x: 0 }, { x: d * 6, duration: 0.08, yoyo: true, repeat: 3, ease: 'sine.inOut', clearProps: 'x' }); return }
    sfx.key(); if (!reduce()) gsap.fromTo(e.currentTarget, { scale: 0.8 }, { scale: 1, duration: 0.4, ease: 'elastic.out(1,.4)' })
    onGo(t)
  }
  return <div ref={root} className="lc" role="group" aria-label={label}>
    <button type="button" className="lc-nav prev" onClick={e => move(-1, e)} disabled={index <= 0} aria-label={p({ ar: 'الدرس اللي قبله', en: 'Previous lesson' })}><Icon name="chevron" size={18} accent="none" /></button>
    <JellyPopover align="end" width={320} gap={12} className="lc-pop" label={p({ ar: 'اختار الدرس', en: 'Pick a lesson' })}
      trigger={({ ref, props, toggle, open }) => <button ref={ref} {...props} onClick={toggle} type="button" className={'lc-pill' + (open ? ' open' : '')} title={p({ ar: 'اختار درس بالرقم', en: 'Pick a lesson by number' })}>
        <svg className="lc-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="9" pathLength="1" style={{ strokeDashoffset: 1 - (index + 1) / n }} /></svg>
        <span className="lc-count num" dir="ltr"><Flip value={f2(index + 1)} /><small>/ {f2(n)}</small></span>
        <span className="lc-label">{label}</span>
      </button>}>
      <Panel lessons={lessons} index={index} label={label} onGo={onGo} />
    </JellyPopover>
    <button type="button" className="lc-nav next" onClick={e => move(1, e)} disabled={index >= n - 1} aria-label={p({ ar: 'الدرس اللي بعده', en: 'Next lesson' })}><Icon name="chevron" size={18} accent="none" /></button>
  </div>
}
