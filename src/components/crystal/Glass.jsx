/* Crystal look — the glass itself.
 * Real refraction at the bezel, like iOS 27 Liquid Glass: every element marked `.cr-lg` gets its own SVG filter
 * whose displacement map is drawn for its exact size and corner radius, so the content behind it bends near the
 * edge (the lens) and stays sharp-but-frosted in the middle. Chromium only (backdrop-filter: url()); other
 * browsers keep the CSS frosted glass from crystal.css. Phones keep plain blur (cheaper, and the memory rule:
 * no heavy backdrop work on phone cards). Elements are watched with a ResizeObserver; new ones are picked up by
 * a MutationObserver, so any view can opt in by adding the class. */
import { useEffect } from 'react'

const NS = 'http://www.w3.org/2000/svg'
// what gets real refraction: the chrome, the home widgets, and every top-level card/pane of a page
const SEL = '.cr-lg, .cr-cluster :is(.look-btn, .pm-chip), #main .view > :is(.card, .glass, .glass-2, .glass-strong, .hero-glass, .page-hero), #main .view > * > :is(.card, .ccard)'
const ok = () => {
  const ua = navigator.userAgent
  return /Chrome\//.test(ua) && !/OPR\//.test(ua) && matchMedia('(min-width: 900px)').matches && document.documentElement.dataset.skin === 'crystal'
}

function bezelMap(w, h, r, bez) {
  const s = 0.5, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s))
  const R = Math.min(r, w / 2, h / 2) * s, B = bez * s
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), d = im.data
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + 0.5 - W / 2, py = y + 0.5 - H / 2
    const qx = Math.abs(px) - (W / 2 - R), qy = Math.abs(py) - (H / 2 - R)
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R
    let nx = 0, ny = 0
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l; ny = qy / l } else if (qx > qy) nx = 1; else ny = 1
    nx *= Math.sign(px) || 1; ny *= Math.sign(py) || 1
    const t = Math.max(0, Math.min(1, 1 + sd / B)), m = t * t * (3 - 2 * t) // smooth convex bezel
    const i = (y * W + x) * 4
    d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127; d[i + 2] = 128; d[i + 3] = 255
  }
  ctx.putImageData(im, 0, 0)
  return cv.toDataURL()
}

let defs = null, fid = 0
function lensify(el) {
  if (!ok()) { el.style.backdropFilter = ''; el.classList.remove('cr-lensed'); return }
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight)
  if (w < 8 || h < 8) return
  const key = w + 'x' + h; if (el._crKey === key) return; el._crKey = key
  const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 24, w / 2, h / 2)
  const big = Math.min(w, h) > 120
  const bez = big ? 20 : Math.min(15, h / 2.4), scale = big ? 40 : 28, blur = big ? 8 : 4
  if (!defs) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true')
    svg.style.position = 'absolute'; defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs); document.body.appendChild(svg)
  }
  const id = el._crId || (el._crId = 'crlg' + (++fid))
  let f = document.getElementById(id)
  if (!f) { f = document.createElementNS(NS, 'filter'); f.id = id; defs.appendChild(f) }
  for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v)
  f.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/>
    <feImage href="${bezelMap(w, h, r, bez)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>
    <feDisplacementMap in="b" in2="m" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feColorMatrix in="d" type="saturate" values="1.8"/>`
  el.style.backdropFilter = `url(#${id})`
  el.classList.add('cr-lensed')
}

export default function Glass() {
  useEffect(() => {
    const ro = new ResizeObserver(es => es.forEach(e => lensify(e.target)))
    const seen = new Set()
    const scan = () => {
      // drop what left the page (its filter too), then pick up what arrived
      for (const el of seen) if (!el.isConnected) { seen.delete(el); ro.unobserve(el); if (el._crId) document.getElementById(el._crId)?.remove() }
      document.querySelectorAll(SEL).forEach(el => { if (!seen.has(el)) { seen.add(el); ro.observe(el) } })
    }
    scan()
    let q = 0
    const mo = new MutationObserver(() => { cancelAnimationFrame(q); q = requestAnimationFrame(scan) })
    mo.observe(document.body, { childList: true, subtree: true })
    const re = () => document.querySelectorAll(SEL).forEach(el => { el._crKey = ''; lensify(el) })
    const mq = matchMedia('(min-width: 900px)'); mq.addEventListener('change', re)
    return () => {
      ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', re)
      document.querySelectorAll('.cr-lensed').forEach(el => { el.style.backdropFilter = ''; el.classList.remove('cr-lensed'); el._crKey = '' })
      defs?.parentNode?.remove(); defs = null
    }
  }, [])
  return null
}
