/* ==========================================================================
   VaultBg — the world behind the sign-in padlock. Its own identity (midnight ink + brass),
   separate from the green platform inside:
   - a giant vault dial (tick ring, numbers, notched ring, gear) turning slowly, each ring its own way
   - a warm spotlight from above onto the lock, with dust drifting through the beam
   - it LISTENS to the lock: every key clicks the number ring one notch, a wrong password
     jolts it back, and a correct one spins the dial open and the rings fly apart
   Motion: GSAP, honours reduce(). Pointer adds a slight parallax tilt.
   ========================================================================== */
import { useEffect, useMemo, useRef } from 'react'
import { gsap } from 'gsap'
import { reduce } from '../lib/motion.js'

const C = 500
const pol = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] }

function gear(r, teeth, depth) {
  let d = ''
  for (let i = 0; i < teeth; i++) {
    const a = 360 / teeth, s = i * a
    const p1 = pol(r, s), p2 = pol(r + depth, s + a * 0.12), p3 = pol(r + depth, s + a * 0.38), p4 = pol(r, s + a * 0.5)
    d += (i ? 'L' : 'M') + p1.join(' ') + 'L' + p2.join(' ') + 'L' + p3.join(' ') + 'L' + p4.join(' ')
  }
  return d + 'Z'
}

export default function VaultBg() {
  const root = useRef(null), rings = useRef({}), tilt = useRef(null)
  const dust = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    x: 30 + ((i * 37) % 40), s: 1 + (i % 3), d: 9 + (i * 7) % 11, delay: -((i * 1.7) % 12), o: 0.25 + ((i * 13) % 50) / 100,
  })), [])

  useEffect(() => {
    const R = rings.current, still = reduce()
    const spins = still ? [] : [
      gsap.to(R.ticks, { rotation: 360, svgOrigin: `${C} ${C}`, duration: 240, ease: 'none', repeat: -1 }),
      gsap.to(R.gear, { rotation: -360, svgOrigin: `${C} ${C}`, duration: 160, ease: 'none', repeat: -1 }),
      gsap.to(R.notch, { rotation: 360, svgOrigin: `${C} ${C}`, duration: 120, ease: 'none', repeat: -1 }),
    ]
    let num = 0
    const turn = (by, dur = 0.5, ease = 'elastic.out(1, 0.5)') => { num += by; gsap.to(R.nums, { rotation: num, svgOrigin: `${C} ${C}`, duration: dur, ease, overwrite: 'auto' }) }
    const onKey = e => { if (!still) turn(e.detail > 0 ? 3.6 : -3.6) }
    const onCheck = () => { if (!still) gsap.to(R.glow, { opacity: 0.9, duration: 0.5, yoyo: true, repeat: 3, ease: 'sine.inOut' }) }
    const onBreak = () => {
      if (still) return
      turn(-num % 360 - 360, 1.2, 'power3.out')
      gsap.fromTo(R.all, { x: -10 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' })
      gsap.fromTo(R.warn, { opacity: 0.6 }, { opacity: 0, duration: 1.1, ease: 'power2.out' })
    }
    const onOpen = () => {
      if (still) { gsap.to(root.current, { opacity: 0.4, duration: 0.6 }); return }
      spins.forEach(t => t.timeScale(12))
      turn(720, 2, 'power3.inOut')
      const tl = gsap.timeline({ delay: 0.9 })
      tl.to(R.glow, { opacity: 1, scale: 1.4, transformOrigin: '50% 50%', duration: 0.8, ease: 'power2.out' })
        .to([R.ticks, R.nums, R.notch, R.gear], { scale: i => 1.25 + i * 0.25, opacity: 0, svgOrigin: `${C} ${C}`, duration: 1.1, ease: 'power3.in', stagger: 0.06 }, '<')
    }
    // slight parallax: the dial leans away from the pointer
    const qx = gsap.quickTo(tilt.current, 'rotationY', { duration: 1.2, ease: 'power3.out' }), qy = gsap.quickTo(tilt.current, 'rotationX', { duration: 1.2, ease: 'power3.out' })
    const move = e => { if (still) return; qx((e.clientX / innerWidth - 0.5) * 10); qy(-(e.clientY / innerHeight - 0.5) * 10) }
    addEventListener('lk:key', onKey); addEventListener('lk:check', onCheck); addEventListener('lk:break', onBreak); addEventListener('lk:open', onOpen); addEventListener('pointermove', move)
    if (!still) gsap.fromTo(R.all, { scale: 0.85, opacity: 0, svgOrigin: `${C} ${C}` }, { scale: 1, opacity: 1, duration: 1.6, ease: 'power3.out' })
    return () => {
      spins.forEach(t => t.kill())
      removeEventListener('lk:key', onKey); removeEventListener('lk:check', onCheck); removeEventListener('lk:break', onBreak); removeEventListener('lk:open', onOpen); removeEventListener('pointermove', move)
    }
  }, [])

  const set = k => el => { rings.current[k] = el }
  return <div ref={root} className="vb" aria-hidden="true">
    <div className="vb-beam" />
    <div className="vb-tilt" ref={tilt}>
      <svg className="vb-dial" viewBox="0 0 1000 1000">
        <defs>
          <radialGradient id="vbGlow"><stop offset="0" style={{ stopColor: 'var(--vb-glow)', stopOpacity: .5 }} /><stop offset=".5" style={{ stopColor: 'var(--vb-glow)', stopOpacity: .1 }} /><stop offset="1" style={{ stopColor: 'var(--vb-glow)', stopOpacity: 0 }} /></radialGradient>
          <radialGradient id="vbWarn"><stop offset="0" stopColor="#ff6b5a" stopOpacity=".5" /><stop offset="1" stopColor="#ff6b5a" stopOpacity="0" /></radialGradient>
          <linearGradient id="vbBrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0d79a" /><stop offset=".5" stopColor="#b48a4a" /><stop offset="1" stopColor="#6b4f27" /></linearGradient>
        </defs>
        <g ref={set('all')}>
          <circle ref={set('glow')} cx={C} cy={C} r="330" fill="url(#vbGlow)" opacity=".45" />
          <circle ref={set('warn')} cx={C} cy={C} r="420" fill="url(#vbWarn)" opacity="0" />
          <g ref={set('ticks')} style={{ stroke: 'var(--vb-tick)' }} strokeLinecap="round">
            <circle cx={C} cy={C} r="482" fill="none" strokeWidth="1.2" opacity=".35" />
            {Array.from({ length: 180 }, (_, i) => { const L = i % 15 === 0 ? 26 : i % 5 === 0 ? 16 : 8, [x1, y1] = pol(470, i * 2), [x2, y2] = pol(470 - L, i * 2); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={i % 15 === 0 ? 2.4 : 1.2} opacity={i % 15 === 0 ? 0.7 : 0.35} /> })}
          </g>
          <g ref={set('nums')} style={{ fill: 'var(--vb-num)' }} fontFamily="var(--mono), monospace" fontSize="22" fontWeight="600" textAnchor="middle">
            <circle cx={C} cy={C} r="408" fill="none" style={{ stroke: 'var(--vb-line)' }} strokeOpacity=".25" strokeWidth="44" />
            {Array.from({ length: 20 }, (_, i) => { const [x, y] = pol(400, i * 18); return <text key={i} x={x} y={y + 8} transform={`rotate(${i * 18} ${x} ${y})`} opacity={i === 0 ? 0.95 : 0.55}>{String(i * 5).padStart(2, '0')}</text> })}
            <path d={`M${C - 9} ${C - 446} L${C + 9} ${C - 446} L${C} ${C - 430} Z`} style={{ fill: 'var(--vb-hi)' }} />
          </g>
          <g ref={set('notch')} fill="none" style={{ stroke: 'var(--vb-line)' }} strokeOpacity=".4">
            <circle cx={C} cy={C} r="330" strokeWidth="2" strokeDasharray="2 14" />
            <circle cx={C} cy={C} r="312" strokeWidth="1" strokeOpacity=".25" />
            {Array.from({ length: 8 }, (_, i) => { const [x1, y1] = pol(300, i * 45), [x2, y2] = pol(150, i * 45); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="1" strokeOpacity=".18" /> })}
          </g>
          <g ref={set('gear')}>
            <path d={gear(232, 48, 16)} fill="none" style={{ stroke: 'var(--vb-line)' }} strokeOpacity=".35" strokeWidth="1.5" />
            <circle cx={C} cy={C} r="150" fill="none" style={{ stroke: 'var(--vb-line)' }} strokeOpacity=".22" strokeWidth="1" strokeDasharray="1 6" />
          </g>
        </g>
      </svg>
    </div>
    <div className="vb-dust">{dust.map((d, i) => <i key={i} style={{ left: d.x + '%', width: d.s * 2, height: d.s * 2, opacity: d.o, animationDuration: d.d + 's', animationDelay: d.delay + 's' }} />)}</div>
    <div className="vb-vignette" />
  </div>
}
