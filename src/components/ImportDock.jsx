/* Keeps the Udemy importer alive on every page (signed in only) and shows a small liquid capsule with live
 * progress when you leave the Studio while a course is being imported. Tap it to go back to the live view. */
import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'
import { toast } from './ui.jsx'
import { useImport, bindHost, connectExtension, eta } from '../lib/importer.js'
import { fmtEta } from './studio/AutoImport.jsx'

export default function ImportDock({ store, route }) {
  const { p } = useT()
  const S = useImport()
  const ref = useRef()
  const custom = useRef(store.state.custom); custom.current = store.state.custom
  useEffect(() => {
    bindHost({ save: store.saveCustom, custom: () => custom.current || {}, sfx: () => { sfx.chime(); toast(p({ ar: 'الكورس جاهز في المنصة', en: 'Your course is ready in the hub' })) } })
    connectExtension()
  }, [])
  // a course sent from the Udemy pill: jump to the live view
  const jobId = S.job?.token
  useEffect(() => { if (jobId && route.view !== 'studio' && S.job?.phase === 'connecting') location.hash = '#studio' }, [jobId])

  const j = S.job
  const cid = j && 'u' + j.courseId
  const here = j && (route.course === cid || location.hash.startsWith('#lesson-' + cid + '-') || location.hash.startsWith('#course-' + cid))
  const show = j && route.view !== 'studio' && j.phase !== 'error' && !(j.phase === 'done' && here)
  useLayoutEffect(() => {
    if (!show || !ref.current || reduce()) return
    gsap.fromTo(ref.current, { y: 60, scaleX: 0.4, scaleY: 0.7, opacity: 0, filter: 'blur(8px)' }, { y: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'elastic.out(1, 0.6)', clearProps: 'filter' })
  }, [show])
  if (!show) return null
  const pct = j.total ? j.written / j.total : 0
  const done = j.phase === 'done'
  return  <a ref={ref} href={done ? '#course-' + cid : '#studio'} className={'imp-dock' + (done ? ' done' : '')} style={{ '--p': pct }} role="status">
    <span className="imp-dock-fill" aria-hidden />
    <span className="imp-dock-ic">{done ? <Icon name="check" size={16} /> : <i className="st-spin" />}</span>
    <span className="imp-dock-t"><b dir="auto">{j.title || '…'}</b><small className="num">{done ? p({ ar: 'جاهز · افتحه', en: 'Ready · open it' }) : `${Math.round(pct * 100)}% · ${fmtEta(eta(j), p)}`}</small></span>
  </a>
}
