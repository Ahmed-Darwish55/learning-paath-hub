/* Crystal look — open a page out of the thing you tapped, like an iPhone app opening from its icon.
 * A glass sheet starts on the tapped element's rect (same corner radius, its artwork inside), springs out to the
 * content area, the route changes underneath, then the sheet clears away and the new page is there.
 * `zoomTo(el, hash, { art })` — art = optional element/HTML to show inside while it grows. */
import { spring, lerp, calm } from './spring.js'

export function zoomTo(src, hash, { art } = {}) {
  if (!src || calm() || document.documentElement.dataset.skin !== 'crystal') { location.hash = hash; return }
  const a = src.getBoundingClientRect(), ar = parseFloat(getComputedStyle(src).borderTopLeftRadius) || 24
  const sheet = document.createElement('div')
  sheet.className = 'cr-zoom'; sheet.setAttribute('aria-hidden', 'true')
  if (art) { const c = art.cloneNode(true); c.classList.add('cr-zoom-art'); sheet.appendChild(c) }
  document.body.appendChild(sheet)
  const main = document.getElementById('main')
  const target = () => {
    const m = main?.getBoundingClientRect()
    const mobile = innerWidth < 900
    return mobile ? { x: 0, y: 0, w: innerWidth, h: innerHeight, r: 0 } : { x: (m?.left ?? 16) + 8, y: 84, w: (m?.width ?? innerWidth - 32) - 16, h: innerHeight - 100, r: 40 }
  }
  src.style.visibility = 'hidden'
  let navigated = false
  const set = p => {
    const t = target()
    sheet.style.left = lerp(a.left, t.x, p) + 'px'; sheet.style.top = lerp(a.top, t.y, p) + 'px'
    sheet.style.width = Math.max(20, lerp(a.width, t.w, p)) + 'px'; sheet.style.height = Math.max(20, lerp(a.height, t.h, p)) + 'px'
    sheet.style.borderRadius = lerp(ar, t.r, Math.min(1, p)) + 'px'
    const art = sheet.firstElementChild; if (art) art.style.opacity = String(Math.max(0, 1 - p * 1.4))
    if (!navigated && p > 0.55) { navigated = true; location.hash = hash; window.scrollTo(0, 0) }
  }
  set(0)
  spring({ from: 0, to: 1, k: 230, c: 23, on: set, done: () => {
    if (!navigated) { location.hash = hash; window.scrollTo(0, 0) }
    src.style.visibility = ''
    sheet.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(12px)' }], { duration: 320, easing: 'ease-out', delay: 60, fill: 'forwards' }).onfinish = () => sheet.remove()
  } })
}
