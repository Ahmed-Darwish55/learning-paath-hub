/* One course card for the whole hub (Courses page, Studio library): the course's own cover image on top
 * (Udemy thumbnail, or a drawn cover when a course has none), badges on the image, title, teacher, length,
 * and progress. Liquid-glass body, light 3D lean towards the pointer, the cover zooms softly on hover. */
import { useRef, useState } from 'react'
import { useTilt } from './FeatureHero.jsx'
import { Icon } from '../icons/index.jsx'
import Topo, { isContour } from './contour/Topo.jsx'
import { cover, hasCover } from './tower/covers.js'

const TONES = ['lime', 'sky', 'violet', 'amber', 'rose', 'teal']
const ICONS = { linux: 'terminal', networks: 'network', docker: 'container', 'buddy-demo': 'group', postgresql: 'database', qgis: 'map', postgis: 'map-pin', 'data-modelling': 'database', dashboards: 'dashboard', geoserver: 'globe', 'maps-apps-admin': 'map', 'office-apps': 'file', field: 'tablet', review: 'quiz', print: 'print', handover: 'briefcase', 'practice-case': 'trophy' }
export const toneOf = id => TONES[hash(id) % TONES.length]
const hash = s => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7)

/** Cover: the real image when there is one, otherwise a drawn cover in the course's own colour. */
export function CourseCover({ id, image, title, icon }) {
  const [bad, setBad] = useState(null)
  // «المبنى» look: the course's own illustrated world, even when it has a Udemy thumbnail (one identity)
  if (typeof document !== 'undefined' && document.documentElement.dataset.skin === 'tower' && hasCover(id)) return <span className="ccv-art tw-ccv" aria-hidden dangerouslySetInnerHTML={{ __html: cover(id) }} />
  if (image && bad !== image) return <img className="ccv-img" src={image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(image)} />
  const h = hash(id || title), tone = TONES[h % TONES.length]
  if (isContour()) return <span className={'ccv-art tone-' + tone} aria-hidden>
    <Topo w={400} h={220} seed={19 + (h % 97)} step={12} levels={9} />
    <span className="ccv-ic"><Icon name={icon || ICONS[id] || 'courses'} size={34} /></span>
  </span>
  return <span className={'ccv-art tone-' + tone} aria-hidden>
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
      <defs><pattern id={'g' + h} width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="currentColor" strokeOpacity=".14" /></pattern></defs>
      <rect width="320" height="180" fill={`url(#g${h})`} />
      <circle cx={60 + (h % 200)} cy="150" r="90" fill="currentColor" opacity=".16" />
      <circle cx={260 - (h % 120)} cy="20" r="60" fill="currentColor" opacity=".12" />
      <path d="M0 140 C 80 110, 140 170, 220 130 S 300 120, 320 100 V180 H0z" fill="currentColor" opacity=".18" />
    </svg>
    <span className="ccv-ic"><Icon name={icon || ICONS[id] || 'courses'} size={34} /></span>
  </span>
}

export default function CourseCard({ id, href, image, icon, title, sub, meta, ratio, done, total, badge, badgeTone = 'ok', corner, soon, children, className = '', onOpen }) {
  const ref = useRef()
  useTilt(ref, 5)
  const Tag = href ? 'a' : 'article'
  return <Tag ref={ref} href={href} onClick={onOpen} className={'ccard' + (soon ? ' soon' : '') + (ratio >= 1 ? ' full' : '') + (className ? ' ' + className : '')}>
    <div className="ccard-cover">
      <CourseCover id={id} image={image} title={title} icon={icon} />
      <span className="ccard-shade" />
      {badge && <span className={'ccard-badge ' + badgeTone}>{badge}</span>}
      {corner && <span className="ccard-corner">{corner}</span>}
      {href && !soon && <span className="ccard-play"><Icon name="play" size={18} /></span>}
      {ratio != null && <span className="ccard-bar" style={{ '--p': Math.min(1, ratio) }}><i /></span>}
    </div>
    <div className="ccard-body">
      <h3 className="ccard-t" dir="auto">{title}</h3>
      {sub && <small className="ccard-sub" dir="auto">{sub}</small>}
      {meta && <div className="ccard-meta">{meta}</div>}
      {ratio != null && total > 0 && <div className="ccard-prog"><b className="num">{Math.round(ratio * 100)}%</b><span className="ct-bar" aria-hidden="true"><i style={{ width: Math.round(Math.min(1, ratio) * 100) + '%' }} /></span><span className="muted num">{done}/{total}</span></div>}
      {children && <div className="ccard-act" onClick={e => e.stopPropagation()}>{children}</div>}
    </div>
  </Tag>
}
