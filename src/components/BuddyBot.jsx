import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reduce } from '../lib/motion.js'

/**
 * The study buddy's body: a small glossy robot with a lime "projector" lens in its belly.
 * - idle: floats, blinks, antenna pulses
 * - pointer: eyes follow the cursor and the whole bot leans a little (light 3D)
 * - open: eyes squint happily, the lens glows (the panel itself grows out of `.bd-src`, see Buddy.jsx)
 */
export default function BuddyBot({ open }) {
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

  return <span ref={root} className={'bd-bot' + (open ? ' on' : '')} aria-hidden="true">
    <span className="bd-float">
      <span ref={tilt} className="bd-tilt">
        <svg viewBox="0 0 80 100" width="100%" height="100%">
          <defs>
            <linearGradient id="bdShell" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#f1f5f3" /><stop offset="1" stopColor="#cfdad5" /></linearGradient>
            <linearGradient id="bdVisor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#25372f" /><stop offset="1" stopColor="#101b17" /></linearGradient>
            <radialGradient id="bdCore" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#f4ffd0" /><stop offset=".45" className="bd-lime-stop" /><stop offset="1" className="bd-lime-stop" stopOpacity=".15" /></radialGradient>
            <filter id="bdGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {/* antenna */}
          <line x1="40" y1="15" x2="40" y2="7" stroke="#b9c7c1" strokeWidth="2.4" strokeLinecap="round" />
          <circle className="bd-ant" cx="40" cy="6" r="3.6" filter="url(#bdGlow)" />
          {/* arms (behind the body) */}
          <rect className="bd-arm l" x="9" y="56" width="7.5" height="19" rx="3.75" fill="url(#bdShell)" stroke="rgba(20,35,31,.14)" />
          <rect className="bd-arm r" x="63.5" y="56" width="7.5" height="19" rx="3.75" fill="url(#bdShell)" stroke="rgba(20,35,31,.14)" />
          {/* body */}
          <rect x="34" y="46" width="12" height="7" rx="3" fill="#c3d0ca" />
          <rect x="19" y="51" width="42" height="40" rx="20" fill="url(#bdShell)" stroke="rgba(20,35,31,.14)" />
          <path d="M26 60c3-5 8-7 14-7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".9" />
          {/* belly projector lens */}
          <circle cx="40" cy="71" r="11" fill="url(#bdVisor)" />
          <circle cx="40" cy="71" r="11" fill="none" className="bd-ring" strokeWidth="1.4" />
          <circle className="bd-core" cx="40" cy="71" r="5.2" fill="url(#bdCore)" filter="url(#bdGlow)" />
          <circle cx="36.6" cy="67.6" r="1.6" fill="#fff" opacity=".85" />
          {/* head */}
          <rect x="10" y="25" width="5" height="11" rx="2.5" fill="#c3d0ca" />
          <rect x="65" y="25" width="5" height="11" rx="2.5" fill="#c3d0ca" />
          <rect x="13" y="14" width="54" height="34" rx="17" fill="url(#bdShell)" stroke="rgba(20,35,31,.14)" />
          <rect x="19.5" y="20.5" width="41" height="21" rx="10.5" fill="url(#bdVisor)" />
          <path d="M24 24.5h10" stroke="#fff" strokeOpacity=".22" strokeWidth="2" strokeLinecap="round" />
          <g ref={eyes}>
            <g className="bd-eyes" filter="url(#bdGlow)">
              <rect className="bd-eye" x="28.5" y="26.5" width="7" height="9" rx="3.5" />
              <rect className="bd-eye" x="44.5" y="26.5" width="7" height="9" rx="3.5" />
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
