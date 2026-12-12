/* Generic course illustration for every generated/imported course (no course-specific drawings):
 * the course cover in a tilted glass "player", a path of stops underneath that fills with your progress,
 * and the progress ring floating on the corner. Light 3D: leans towards the pointer. */
import { useRef } from 'react'
import { useTilt } from '../FeatureHero.jsx'
import { Icon } from '../../icons/index.jsx'

export default function CourseArt({ c, ratio = 0 }) {
  const ref = useRef()
  useTilt(ref, 8)
  const stops = 7, on = Math.round(ratio * stops)
  const pts = Array.from({ length: stops }, (_, i) => [6 + (188 * i) / (stops - 1), 20 + (i % 2 ? 9 : -9)])
  const d = pts.reduce((a, [x, y], i) => (i ? a + ` C ${pts[i - 1][0] + 14} ${pts[i - 1][1]}, ${x - 14} ${y}, ${x} ${y}` : `M ${x} ${y}`), '')
  return <div ref={ref} className="cart" aria-hidden style={{ '--p': ratio }}>
    <div className="cart-win">
      <span className="cart-bar"><i /><i /><i /></span>
      <div className="cart-screen">
        {c.image ? <img src={c.image} alt="" referrerPolicy="no-referrer" /> : <span className="cart-ph"><Icon name="sparkle" size={34} /></span>}
        <span className="cart-play"><Icon name="play" size={18} /></span>
      </div>
    </div>
    <svg className="cart-path" viewBox="0 0 200 40" preserveAspectRatio="none">
      <path d={d} className="cart-track" />
      <path d={d} className="cart-done" pathLength="100" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.2" className={i < on ? 'on' : ''} />)}
    </svg>
    <span className="cart-ring"><b className="num">{Math.round(ratio * 100)}<small>%</small></b></span>
  </div>
}
