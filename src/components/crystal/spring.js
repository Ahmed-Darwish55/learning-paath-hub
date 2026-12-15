/* A small damped spring (Apple-style: interruptible, keeps velocity). Used by the Crystal look for the tab-bar
 * droplet, the press response and the zoom/morph transitions. `on(x, v)` runs every frame until it settles.
 * Under reduced motion (or the "less motion" setting) it jumps straight to the end. */
export const calm = () => {
  const h = document.documentElement
  return h.dataset.motion === 'less' || matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function spring({ from, to, v = 0, k = 300, c = 24, eps = 0.001, on, done }) {
  let x = from, last = performance.now(), id = 0, alive = true
  if (calm()) { on(to, 0); done?.(); return { stop() {} } }
  const f = t => {
    if (!alive) return
    const dt = Math.min(0.034, (t - last) / 1000); last = t
    for (let i = 0; i < 6; i++) { const h = dt / 6, a = -k * (x - to) - c * v; v += a * h; x += v * h }
    on(x, v)
    if (Math.abs(v) < eps * 10 && Math.abs(x - to) < eps) { on(to, 0); alive = false; done?.(); return }
    id = requestAnimationFrame(f)
  }
  id = requestAnimationFrame(f)
  return { stop() { alive = false; cancelAnimationFrame(id) } }
}

export const lerp = (a, b, t) => a + (b - a) * t
