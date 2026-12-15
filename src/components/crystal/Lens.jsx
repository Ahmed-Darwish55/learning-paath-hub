/* Crystal look: "pure refraction". On the Home hero a small crystal lens follows the pointer and bends
 * what is under it (Snell-style: magnified in the middle, pulled at the rim), with a bright specular rim.
 * Chromium draws the real refraction (backdrop-filter with an SVG displacement map); other browsers get
 * a clear magnifying glass without the bend. Desktop pointer only, off under reduced motion. */
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const S = 132 // lens size in px

function dispMap() {
  const c = document.createElement('canvas'); c.width = c.height = S
  const x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, R = S / 2
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = (i - R) / R, dy = (j - R) / R, r = Math.min(1, Math.hypot(dx, dy))
    // inside: sample nearer the centre (magnify); towards the rim the bend grows (thick glass edge)
    const k = r < 1 ? -(0.22 + 0.55 * Math.pow(r, 4)) : 0
    const o = (j * S + i) * 4
    d[o] = 128 + dx * k * 127; d[o + 1] = 128 + dy * k * 127; d[o + 2] = 128; d[o + 3] = 255
  }
  x.putImageData(img, 0, 0); return c.toDataURL()
}

export default function Lens() {
  const ref = useRef(), fe = useRef()
  useEffect(() => {
    const h = document.documentElement, el = ref.current
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    fe.current?.setAttribute('href', dispMap())
    let raf = 0, ev = null, on = false
    const show = v => { if (v !== on) { on = v; el.classList.toggle('on', v) } }
    const tick = () => {
      raf = 0; const e = ev; if (!e) return
      const ok = h.dataset.skin === 'crystal' && h.dataset.motion !== 'less' && !matchMedia('(prefers-reduced-motion: reduce)').matches
      const hero = ok && e.target instanceof Element && e.target.closest('.ct-home .ct-hero')
      if (!hero || e.target.closest('a, button, input, .resume')) return show(false)
      el.style.transform = `translate3d(${e.clientX - S / 2}px, ${e.clientY - S / 2}px, 0)`
      show(true)
    }
    const move = e => { ev = e; if (!raf) raf = requestAnimationFrame(tick) }
    document.addEventListener('pointermove', move, { passive: true })
    return () => { document.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])
  if (typeof document === 'undefined') return null
  return createPortal(<>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <filter id="cr-refract" x="0" y="0" width={S} height={S} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage ref={fe} x="0" y="0" width={S} height={S} result="map" preserveAspectRatio="none" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="40" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
    <div ref={ref} className="cr-lens" aria-hidden="true" style={{ width: S, height: S }} />
  </>, document.body)
}
