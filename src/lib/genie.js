/* The macOS "Genie" effect, for any element and any small target (a dock icon).
   How the Mac does it (studied frame by frame):
   1. Bend: the window's edges curve into a funnel. The side nearest the dock collapses toward the icon's size
      first, the far side keeps the window's full size, and the outline between them is an S-curve.
   2. Suck: the whole window then slides along that funnel into the icon, squeezing as it passes the neck.
   The two phases overlap a little; restore (open) is the exact reverse.
   Implementation: the element is copied into thin slices (columns when the icon is to the side, rows when it is
   above/below). Each slice is moved and squeezed on its own every frame, so the picture bends like the Mac.
   `wave` adds a cloth ripple that dies out as the window settles (used when it flies out). */

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const sCurve = f => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(f))

function copyScroll(from, to) {
  const a = from.querySelectorAll('*'), b = to.querySelectorAll('*')
  for (let i = 0; i < a.length && i < b.length; i++) if (a[i].scrollTop || a[i].scrollLeft) { b[i].scrollTop = a[i].scrollTop; b[i].scrollLeft = a[i].scrollLeft }
}

/**
 * @param {HTMLElement} el      the window (laid out at its full size; it can be visibility:hidden)
 * @param {DOMRect} icon        the dock icon rect
 * @param {object} o            { open: bool (icon → window), duration ms, slices, wave px, onDone }
 */
export function genie(el, icon, o = {}) {
  const { open = false, wave = 0, onDone } = o
  const duration = (o.duration || 600) * (window.__genieSlow || 1)  // QA hook: slow it down to inspect frames
  const r = el.getBoundingClientRect()
  const icx = icon.left + icon.width / 2, icy = icon.top + icon.height / 2
  // axis: which side of the window is the icon on?
  const nx = (icx - (r.left + r.width / 2)) / (r.width / 2), ny = (icy - (r.top + r.height / 2)) / (r.height / 2)
  const side = Math.abs(nx) >= Math.abs(ny) ? (nx < 0 ? 'left' : 'right') : (ny < 0 ? 'top' : 'bottom')
  const horiz = side === 'left' || side === 'right'
  const len = horiz ? r.width : r.height           // along the funnel
  const span = horiz ? r.height : r.width          // across the funnel
  const n = o.slices || Math.max(16, Math.min(30, Math.round(len / 24)))
  const sw = len / n

  const layer = document.createElement('div')
  layer.className = 'genie-layer'
  layer.setAttribute('aria-hidden', 'true')
  Object.assign(layer.style, { position: 'fixed', inset: '0', zIndex: '9999', pointerEvents: 'none', overflow: 'hidden' })
  const base = el.cloneNode(true)
  base.removeAttribute('id')
  Object.assign(base.style, { position: 'absolute', left: '0px', top: '0px', width: r.width + 'px', height: r.height + 'px', transform: 'none', visibility: 'visible', opacity: '1', margin: '0', rotate: 'none', scale: 'none', translate: 'none' })
  const slices = []
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div')
    Object.assign(s.style, { position: 'absolute', left: '0', top: '0', overflow: 'hidden', transformOrigin: '0 0', willChange: 'transform', contain: 'strict', backfaceVisibility: 'hidden',
      width: (horiz ? sw + 2 : r.width) + 'px', height: (horiz ? r.height : sw + 2) + 'px' })
    const c = base.cloneNode(true)
    c.style[horiz ? 'left' : 'top'] = -i * sw + 'px'
    s.appendChild(c); layer.appendChild(s); slices.push(s)
  }
  document.body.appendChild(layer)
  slices.forEach(s => copyScroll(el, s.firstChild))

  // geometry along the funnel axis, measured as distance from the icon centre (always positive toward the window)
  const icon0 = horiz ? icx : icy, iconHalf = (horiz ? icon.height : icon.width) / 2 * 0.9
  const iconCross = horiz ? icy : icx
  const win0 = side === 'left' ? r.left : side === 'right' ? r.right : side === 'top' ? r.top : r.bottom
  const dir = side === 'left' || side === 'top' ? 1 : -1  // screen direction from icon toward window
  const near = (win0 - icon0) * dir                        // icon → near edge of the window
  const far = Math.max(0, near) + len                      // icon → far edge
  const cross0 = horiz ? r.top : r.left

  // a rectangle (W×H, origin top-left) → any four corners, as one matrix3d (projective map, like Heckbert's square→quad)
  const quad = (W, H, x0, y0, x1, y1, x2, y2, x3, y3) => {
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
    let g = 0, h = 0
    if (Math.abs(dx3) > 1e-6 || Math.abs(dy3) > 1e-6) {
      const den = dx1 * dy2 - dx2 * dy1 || 1e-6
      g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den
    }
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3
    return `matrix3d(${a / W},${d / W},0,${g / W},${b / H},${e / H},0,${h / H},0,0,1,0,${x0},${y0},0,1)`
  }
  const SW = sw + 2 // slices overlap by 2px so no hairline shows between them

  const frame = s => {
    const bend = easeInOut(clamp01(s / 0.5))
    const suck = easeInOut(clamp01((s - 0.28) / 0.72))
    const shift = suck * far                               // how far the window has slid toward the icon
    const ripple = wave * Math.sin(Math.PI * clamp01(s)) * 1.15
    // the funnel's two edges at a distance d from the icon (each slice is warped to follow them exactly: no steps)
    const edge = (d, u) => {
      const g = 1 - bend * (1 - sCurve(Math.max(0, d) / far)) // 1 = full window size, 0 = icon size
      const w = ripple ? Math.sin(u * Math.PI * 2.2 + s * 9) * ripple : 0
      return [cross0 + (iconCross - iconHalf - cross0) * (1 - g) + w, cross0 + span + (iconCross + iconHalf - cross0 - span) * (1 - g) + w]
    }
    for (let i = 0; i < n; i++) {
      const k = dir > 0 ? i : n - 1 - i                  // slice order counted from the icon side
      const d0 = near + (k + 0.5) * sw - shift             // distance of this slice's centre from the icon
      const el2 = slices[i]
      if (d0 < 0 && suck > 0.02) { el2.style.visibility = 'hidden'; continue }
      el2.style.visibility = 'visible'
      // local start (u=0) and end (u=SW) of the slice along the funnel, as distances from the icon
      const dA = dir > 0 ? d0 - sw / 2 : d0 + sw / 2, dB = dir > 0 ? dA + SW : dA - SW
      const pA = icon0 + dir * dA, pB = icon0 + dir * dB
      const [aA, bA] = edge(dA, i / n), [aB, bB] = edge(dB, (i + 1) / n)
      el2.style.transform = horiz
        ? quad(SW, span, pA, aA, pB, aB, pB, bB, pA, bA)
        : quad(span, SW, aA, pA, bA, pA, bB, pB, aB, pB)
    }
    layer.style.opacity = String(s > 0.9 ? 1 - (s - 0.9) / 0.1 * 0.6 : 1)
  }

  return new Promise(resolve => {
    const t0 = performance.now()
    frame(open ? 1 : 0)
    const tick = now => {
      const p = clamp01((now - t0) / duration)
      frame(open ? 1 - p : p)
      if (p < 1) requestAnimationFrame(tick)
      else { layer.remove(); onDone?.(); resolve() }
    }
    requestAnimationFrame(tick)
  })
}
