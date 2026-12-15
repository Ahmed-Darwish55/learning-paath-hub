/* Contour design: topographic contour lines (GIS map look) drawn with marching squares.
 * Pure and memoised: the same seed always draws the same hills, so nothing jumps between renders.
 * Colour comes from `currentColor`; the parent sets it (and its opacity) in contour.css. */
import { memo, useMemo } from 'react'

export function topoPaths(W, H, seed = 1, step = 18, levels = 14) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const bumps = Array.from({ length: 7 }, () => ({ x: rnd() * W, y: rnd() * H, r: (0.18 + rnd() * 0.3) * Math.max(W, H), a: rnd() > 0.3 ? 1 : -0.6 }))
  const f = (x, y) => bumps.reduce((v, b) => v + b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r)), 0) + 0.06 * Math.sin(x / 90 + y / 140) + 0.04 * Math.cos(y / 70 - x / 200)
  const nx = Math.ceil(W / step) + 1, ny = Math.ceil(H / step) + 1
  const g = []; let mn = 1e9, mx = -1e9
  for (let j = 0; j < ny; j++) { g[j] = []; for (let i = 0; i < nx; i++) { const v = f(i * step, j * step); g[j][i] = v; if (v < mn) mn = v; if (v > mx) mx = v } }
  let minor = '', major = ''
  for (let L = 1; L <= levels; L++) {
    const t = mn + (mx - mn) * L / (levels + 1)
    let seg = ''
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], e = g[j + 1][i]
      const pts = [], X = i * step, Y = j * step
      const lerp = (p, q, x0, y0, x1, y1) => { const k = (t - p) / (q - p); return (x0 + (x1 - x0) * k).toFixed(1) + ' ' + (y0 + (y1 - y0) * k).toFixed(1) }
      if ((a > t) !== (b > t)) pts.push(lerp(a, b, X, Y, X + step, Y))
      if ((b > t) !== (c > t)) pts.push(lerp(b, c, X + step, Y, X + step, Y + step))
      if ((c > t) !== (e > t)) pts.push(lerp(c, e, X + step, Y + step, X, Y + step))
      if ((e > t) !== (a > t)) pts.push(lerp(e, a, X, Y + step, X, Y))
      if (pts.length >= 2) seg += 'M' + pts[0] + 'L' + pts[1]
      if (pts.length === 4) seg += 'M' + pts[2] + 'L' + pts[3]
    }
    if (L % 4 === 0) major += seg; else minor += seg
  }
  return { minor, major }
}

const Topo = memo(function Topo({ w = 1200, h = 420, seed = 3, step = 16, levels = 12, className = 'topo' }) {
  const d = useMemo(() => topoPaths(w, h, seed, step, levels), [w, h, seed, step, levels])
  return <svg className={className} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <path d={d.minor} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    <path d={d.major} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
  </svg>
})
export default Topo

/** Is the Contour design on? (html[data-design], set in App.jsx from store.design; default on.) */
export const isContour = () => typeof document !== 'undefined' && document.documentElement.dataset.design !== 'classic'

let cache = {}
/** The same lines as a CSS background (data URI), for every page header without touching each view. */
export function topoBg(color, seed = 11) {
  const k = color + seed
  if (!cache[k]) {
    const d = topoPaths(1400, 520, seed, 18, 12)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 520" preserveAspectRatio="xMidYMid slice"><path d="${d.minor}" fill="none" stroke="${color}" stroke-width="1"/><path d="${d.major}" fill="none" stroke="${color}" stroke-width="1.8"/></svg>`
    cache[k] = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  }
  return cache[k]
}

/** The 7-week route: a dashed trail with one stop per week (done / current / locked). Each stop opens its week. */
export function Route({ steps, states, current, label, name }) {
  const n = steps.length, W = 1000, H = 130
  const rtl = typeof document !== 'undefined' && document.dir === 'rtl'
  const pt = i => { const x0 = 40 + (W - 80) * i / Math.max(1, n - 1), x = rtl ? W - x0 : x0; const y = 78 - Math.sin(i / (n - 1) * Math.PI * 1.6) * 34 - i * 4; return [x, y] }
  const pts = steps.map((_, i) => pt(i))
  const d = pts.map((p, i) => (i ? 'S' + ((pts[i - 1][0] + p[0]) / 2).toFixed(0) + ' ' + p[1].toFixed(0) + ' ' : 'M') + p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join(' ')
  const ci = Math.max(0, steps.findIndex(s => s.id === current))
  return <nav className="ct-route" aria-label={label}>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path className="ct-route-all" d={d} />{ci > 0 && <path className="ct-route-done" d={d} pathLength="1" style={{ '--p': n > 1 ? ci / (n - 1) : 1 }} />}</svg>
    {steps.map((s, i) => <a key={s.id} href={'#week-' + s.n} className={'ct-stop ' + (states[s.id] || 'locked')} style={{ left: (pts[i][0] / W * 100) + '%', top: (pts[i][1] / H * 100) + '%' }} title={s.title?.ar || ''}>
      <i className="num">{s.n}</i>{s.id === current && <span>{label}</span>}{name && <em>{name(s)}</em>}
    </a>)}
  </nav>
}
