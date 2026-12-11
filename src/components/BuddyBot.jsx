import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'

/**
 * The study buddy's body: a small glossy robot with a lime "projector" lens in its belly.
 * - idle: floats, blinks, antenna pulses
 * - pointer: eyes follow the cursor and the whole bot leans a little (light 3D)
 * - open: eyes squint happily, the lens glows (the panel itself grows out of `.bd-src`, see Buddy.jsx)
 */
export default function BuddyBot({ open, talking, listening }) {
  const root = useRef(), eyes = useRef(), tilt = useRef()
  useEffect(() => {
    if (reduce() || matchMedia('(pointer: coarse)').matches) return
    const ex = gsap.quickTo(eyes.current, 'x', { duration: 0.35, ease: 'power3.out' })
    const ey = gsap.quickTo(eyes.current, 'y', { duration: 0.35, ease: 'power3.out' })
    const ry = gsap.quickTo(tilt.current, 'rotationY', { duration: 0.6, ease: 'power3.out' })
    const rx = gsap.quickTo(tilt.current, 'rotationX', { duration: 0.6, ease: 'power3.out' })
    const move = e => {
      const r = root.current?.getBoundingClientRect(); if (!r) return
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height * 0.3)) / innerHeight
      ex(gsap.utils.clamp(-3.5, 3.5, dx * 9)); ey(gsap.utils.clamp(-2.5, 2.5, dy * 7))
      ry(gsap.utils.clamp(-18, 18, dx * 40)); rx(gsap.utils.clamp(-12, 12, -dy * 26))
    }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])

  return <span ref={root} className={'bd-bot' + (open ? ' on' : '') + (talking ? ' talk' : '') + (listening ? ' hear' : '')} aria-hidden="true">
    <span className="bd-float">
      <span ref={tilt} className="bd-tilt">
        <svg viewBox="0 0 100 120" width="100%" height="100%">
          <defs>
            {/* glossy ceramic shell: lit from the top-left, cool shade underneath */}
            <radialGradient id="bdShell" cx=".34" cy=".2" r="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#f3f6f9" /><stop offset=".8" stopColor="#cfd8e2" /><stop offset="1" stopColor="#a9b6c4" /></radialGradient>
            <linearGradient id="bdArm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c3cedb" /></linearGradient>
            <linearGradient id="bdVisor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f2c33" /><stop offset="1" stopColor="#0b1216" /></linearGradient>
            <linearGradient id="bdGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <radialGradient id="bdCore" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffffff" /><stop offset=".3" stopColor="#f1ffc4" /><stop offset=".62" className="bd-lime-stop" /><stop offset="1" className="bd-lime-stop" stopOpacity="0" /></radialGradient>
            <radialGradient id="bdEye" cx=".5" cy=".38" r=".7"><stop offset="0" stopColor="#f4ffcf" /><stop offset=".55" className="bd-lime-stop" /></radialGradient>
            <radialGradient id="bdAo" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#14231f" stopOpacity=".38" /><stop offset="1" stopColor="#14231f" stopOpacity="0" /></radialGradient>
            <filter id="bdGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <clipPath id="bdVisorClip"><rect x="21" y="15" width="58" height="35" rx="17.5" /></clipPath>
          </defs>
          {/* floating arms */}
          <g className="bd-arm l"><rect x="3" y="66" width="11" height="27" rx="5.5" fill="url(#bdArm)" stroke="rgba(20,35,31,.16)" strokeWidth=".8" /><rect x="5.4" y="69" width="2.6" height="12" rx="1.3" fill="#fff" opacity=".9" /></g>
          <g className="bd-arm r"><rect x="86" y="66" width="11" height="27" rx="5.5" fill="url(#bdArm)" stroke="rgba(20,35,31,.16)" strokeWidth=".8" /><rect x="88.4" y="69" width="2.6" height="12" rx="1.3" fill="#fff" opacity=".9" /></g>
          {/* body */}
          <ellipse cx="50" cy="86" rx="29" ry="31" fill="url(#bdShell)" stroke="rgba(20,35,31,.18)" strokeWidth=".8" />
          <ellipse cx="50" cy="59" rx="24" ry="7" fill="url(#bdAo)" />
          <path d="M27 78c2-9 8-15 15-18" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".95" />
          {/* belly projector lens */}
          <circle cx="50" cy="87" r="14.5" fill="#dfe6ee" stroke="rgba(20,35,31,.18)" strokeWidth=".8" />
          <circle cx="50" cy="87" r="12.5" fill="url(#bdVisor)" />
          <circle cx="50" cy="87" r="9.2" fill="none" className="bd-ring" strokeWidth="1.1" />
          <circle className="bd-core" cx="50" cy="87" r="7.5" fill="url(#bdCore)" filter="url(#bdGlow)" />
          <path d="M41 82a10.5 10.5 0 0 1 9-5.4" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {/* head */}
          <rect x="13" y="7" width="74" height="51" rx="25.5" fill="url(#bdShell)" stroke="rgba(20,35,31,.18)" strokeWidth=".8" />
          <path d="M24 22c3-6 9-9.5 17-10.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
          <rect x="21" y="15" width="58" height="35" rx="17.5" fill="url(#bdVisor)" stroke="rgba(0,0,0,.35)" strokeWidth=".8" />
          <g clipPath="url(#bdVisorClip)"><path d="M21 15h58v10C62 31 38 31 21 25z" fill="url(#bdGloss)" /></g>
          <g ref={eyes}>
            <g className="bd-eyes" filter="url(#bdGlow)">
              <ellipse className="bd-eye" cx="38.5" cy="33" rx="5.6" ry="7.4" fill="url(#bdEye)" />
              <ellipse className="bd-eye" cx="61.5" cy="33" rx="5.6" ry="7.4" fill="url(#bdEye)" />
            </g>
          </g>
        </svg>
        {/* the panel grows out of this spot (invisible stand-in over the lens) */}
        <i className="bd-src" />
      </span>
    </span>
    <i className="bd-shadow" />
  </span>
}
