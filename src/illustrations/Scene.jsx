// <Scene> = glass figure + responsive SVG + build-in animation + optional legend/controls row.
import JellySeg from '../components/Seg.jsx'
// Children are illustration primitives positioned in viewBox units (default 640×320).
import { useEffect, useRef } from 'react'
import { sceneBuild, whenVisible } from '../lib/motion.js'
import { Defs } from './primitives.jsx'

export function Scene({ title, desc, viewBox = '0 0 640 320', build = 'draw', children, controls, legend, className = '', minH = 200, k }) {
  const svg = useRef(), fig = useRef()
  useEffect(() => {
    if (build === 'none' || !svg.current) return
    return whenVisible(fig.current, () => sceneBuild(svg.current))
  }, [build, k])
  const [, , vw, vh] = viewBox.split(' ').map(Number)
  return <figure ref={fig} className={'scene glass ' + className} style={{ margin: 0 }}>
    {(title || desc) && <figcaption className="scene-cap"><b>{title}</b>{desc && <span>{desc}</span>}</figcaption>}
    {controls && <div className="scene-controls">{controls}</div>}
    <div className="scene-canvas" style={{ aspectRatio: `${vw} / ${vh}`, minHeight: minH }}>
      <svg ref={svg} viewBox={viewBox} role="img" aria-label={title || 'illustration'} preserveAspectRatio="xMidYMid meet"><Defs />{children}</svg>
    </div>
    {legend && <div className="scene-legend">{legend}</div>}
  </figure>
}

/** Segmented control for scene toggles. items: [{v,label,icon?}] */
export function Seg({ value, onChange, items, ariaLabel, size = 'sm', className }) {
  return <JellySeg value={value} onChange={onChange} ariaLabel={ariaLabel} size={size} className={className} items={items.map(i => ({ id: i.v, label: i.label, icon: i.icon }))} />
}

/** Stepper (prev/next with counter) for multi-step scenes. */
export function Stepper({ step, total, onStep, labels }) {
  return <div className="stepper" role="group">
    <button type="button" className="btn ghost sm" onClick={() => onStep(Math.max(0, step - 1))} disabled={step === 0} aria-label="previous">‹</button>
    <span className="num" dir="ltr">{step + 1} / {total}</span>
    <button type="button" className="btn sm" onClick={() => onStep(Math.min(total - 1, step + 1))} disabled={step === total - 1} aria-label="next">{labels?.next || '›'}</button>
  </div>
}

/** Result/explanation box under a scene (solid well so text is always readable). */
export function Note({ tone = 'info', children }) {
  return <div className={'scene-note well tone-' + tone}>{children}</div>
}
