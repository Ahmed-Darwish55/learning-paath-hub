/* Crystal look: the backdrop is a sheet of dark silk lit from the side (light theme: pale pearl silk).
 * Drawn once per size/theme as a small height field (folds = warped sine ridges), shaded with a soft key
 * light + a warm grazing sheen, then scaled up by CSS. Motion is a slow CSS drift on the canvas only
 * (static under reduced motion). Nothing here touches the app's own animations. */
import { useEffect, useRef } from 'react'

const DARK = { base: [6, 10, 20], mid: [34, 52, 84], hi: [92, 118, 160], warm: [236, 158, 96], vig: 0.62 }
const LIGHT = { base: [176, 186, 200], mid: [214, 221, 231], hi: [246, 248, 252], warm: [255, 226, 196], vig: 0.18 }

function height(x, y) {
  // x, y in 0..1 (y scaled by aspect). Long diagonal folds; a slow warp bends them like draped cloth.
  const w = Math.sin(2.1 * x + 1.3 * y) + 0.6 * Math.sin(3.4 * y - 1.7 * x + 0.5)
  const u1 = 0.8 * x - 0.6 * y, u2 = 0.42 * x + 0.9 * y
  const r = t => Math.sin(t) + 0.28 * Math.sin(2 * t + 1.2) // rounded crest, tighter valley
  let h = 0.7 * r(8.0 * u1 + 1.6 * w)
  h += 0.24 * r(15.0 * u2 + 1.1 * w + 0.8)
  h += 0.5 * Math.exp(-(((x - 0.72) ** 2) / 0.05 + ((y - 0.32) ** 2) / 0.09)) // a raised drape on the right
  return h
}

export function paintSilk(canvas, theme) {
  const P = theme === 'light' ? LIGHT : DARK
  const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d')
  const img = ctx.createImageData(W, H), d = img.data
  const asp = H / W, e = 1 / W
  // light from the upper end of the page, a grazing warm sheen from the right
  const L = norm([-0.45, -0.55, 0.7]), S = norm([0.85, -0.25, 0.32])
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i / W, y = (j / H) * asp
      const hx = (height(x + e, y) - height(x - e, y)) / (2 * e)
      const hy = (height(x, y + e) - height(x, y - e)) / (2 * e)
      const n = norm([-hx * 0.2, -hy * 0.2, 1])
      const dif = Math.max(0, dot(n, L))
      const sh = Math.max(0, dot(n, S))
      const sheen = Math.pow(sh, 5) * 1.1
      const k = Math.pow(dif, 1.6)
      const vx = x - 0.5, vy = j / H - 0.45
      const vig = 1 - P.vig * Math.min(1, (vx * vx + vy * vy) * 1.6)
      const o = (j * W + i) * 4
      for (let c = 0; c < 3; c++) {
        let v = P.base[c] + (P.mid[c] - P.base[c]) * k + (P.hi[c] - P.mid[c]) * Math.pow(dif, 7) * 0.7
        v = v * vig + P.warm[c] * sheen * (theme === "light" ? 0.22 : 0.5)
        d[o + c] = v > 255 ? 255 : v
      }
      d[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }

export default function Silk() {
  const ref = useRef()
  useEffect(() => {
    const h = document.documentElement
    let key = ''
    const draw = () => {
      const cv = ref.current; if (!cv || h.dataset.skin !== 'crystal') return
      const theme = h.dataset.theme === 'light' ? 'light' : 'dark'
      const W = 420, H = Math.max(240, Math.round(420 * innerHeight / Math.max(1, innerWidth)))
      const k = theme + W + 'x' + H; if (k === key) return; key = k
      cv.width = W; cv.height = H
      paintSilk(cv, theme)
    }
    draw()
    const mo = new MutationObserver(draw)
    mo.observe(h, { attributes: true, attributeFilter: ['data-skin', 'data-theme'] })
    let t = 0; const rs = () => { clearTimeout(t); t = setTimeout(draw, 200) }
    addEventListener('resize', rs)
    return () => { mo.disconnect(); removeEventListener('resize', rs); clearTimeout(t) }
  }, [])
  return <canvas ref={ref} className="cr-silk" aria-hidden="true" />
}
