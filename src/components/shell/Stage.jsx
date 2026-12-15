import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reduce } from '../../lib/motion.js'
import Shine from '../crystal/Shine.jsx'
import Lens from '../crystal/Lens.jsx'
import Jelly from '../crystal/Jelly.jsx'

/* Faint line illustrations of the subject (server rack, terminal, network, container, folder tree)
   tiled as one big SVG pattern on a solid background. Strokes are 1px, ~6% opacity (see tokens.css). */
const TILE = 520
const ART = `
<g>
  <!-- server rack -->
  <rect x="34" y="36" width="92" height="118" rx="6"/>
  <line x1="34" y1="66" x2="126" y2="66"/><line x1="34" y1="96" x2="126" y2="96"/><line x1="34" y1="126" x2="126" y2="126"/>
  <circle cx="48" cy="51" r="2.5"/><circle cx="48" cy="81" r="2.5"/><circle cx="48" cy="111" r="2.5"/><circle cx="48" cy="140" r="2.5"/>
  <line x1="62" y1="51" x2="108" y2="51"/><line x1="62" y1="81" x2="108" y2="81"/><line x1="62" y1="111" x2="108" y2="111"/><line x1="62" y1="140" x2="108" y2="140"/>
  <!-- terminal window -->
  <rect x="300" y="44" width="170" height="104" rx="8"/>
  <line x1="300" y1="66" x2="470" y2="66"/>
  <circle cx="314" cy="55" r="3"/><circle cx="326" cy="55" r="3"/><circle cx="338" cy="55" r="3"/>
  <path d="M316 86l10 8-10 8"/><line x1="332" y1="102" x2="372" y2="102"/>
  <line x1="316" y1="120" x2="400" y2="120"/><line x1="316" y1="134" x2="360" y2="134"/>
  <!-- network graph -->
  <circle cx="92" cy="300" r="16"/><circle cx="196" cy="252" r="10"/><circle cx="206" cy="352" r="10"/><circle cx="34" cy="396" r="10"/><circle cx="150" cy="440" r="10"/>
  <line x1="106" y1="292" x2="186" y2="256"/><line x1="105" y1="309" x2="197" y2="347"/><line x1="82" y1="313" x2="42" y2="388"/><line x1="98" y1="316" x2="146" y2="430"/>
  <line x1="196" y1="262" x2="206" y2="342"/>
  <!-- container (docker-ish boxes) -->
  <rect x="330" y="300" width="36" height="28" rx="3"/><rect x="370" y="300" width="36" height="28" rx="3"/><rect x="410" y="300" width="36" height="28" rx="3"/>
  <rect x="350" y="268" width="36" height="28" rx="3"/><rect x="390" y="268" width="36" height="28" rx="3"/>
  <path d="M312 336h150c10 0 18 8 18 18 0 10-8 18-18 18H340c-14 0-28-12-28-36z"/>
  <!-- folder tree -->
  <path d="M300 420h22l6 6h40a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4h-68a4 4 0 0 1-4-4v-36a4 4 0 0 1 4-4z"/>
  <line x1="394" y1="432" x2="394" y2="486"/><line x1="394" y1="446" x2="414" y2="446"/><line x1="394" y1="466" x2="414" y2="466"/><line x1="394" y1="486" x2="414" y2="486"/>
  <rect x="418" y="440" width="34" height="12" rx="2"/><rect x="418" y="460" width="34" height="12" rx="2"/><rect x="418" y="480" width="34" height="12" rx="2"/>
  <!-- cursor prompt -->
  <path d="M212 170l8 6-8 6"/><line x1="226" y1="182" x2="250" y2="182"/>
</g>`

export default function Stage() {
  const ref = useRef()
  useEffect(() => {
    if (reduce() || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.to('.stage-art', { x: 18, y: -14, duration: 60, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    }, ref)
    const vis = () => document.hidden ? ctx.pause?.() : ctx.resume?.()
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); ctx.revert() }
  }, [])
  return <div ref={ref} className="stage" aria-hidden>
    <Shine />
    <Lens />
    <Jelly />
    <svg className="stage-art" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="stage-pat" width={TILE} height={TILE} patternUnits="userSpaceOnUse" dangerouslySetInnerHTML={{ __html: ART }} />
      </defs>
      <rect width="100%" height="100%" fill="url(#stage-pat)" />
    </svg>
    <i className="grain" />
  </div>
}
