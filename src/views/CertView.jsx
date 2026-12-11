import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import FeatureHero, { useTilt } from '../components/FeatureHero.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { useAccount, mySubmissions } from '../lib/cloud.js'
import { overall, courseStats } from '../lib/progress.js'
import { reduce } from '../lib/motion.js'
import { useLabs, labProgress } from './LabView.jsx'

/** Certificate: unlocks when every ready course is finished and every task is approved by the manager. */
export default function CertView({ data, store }) {
  const { p, lang } = useT()
  const a = useAccount()
  const labs = useLabs() || []
  const [subs, setSubs] = useState([])
  useEffect(() => { if (a.user) mySubmissions().then(setSubs) }, [a.user])
  const ready = data.hub.courses.map(c => data.courses[c.id]).filter(c => c?.status === 'ready' && c.sections?.length && !c.generated)
  const reqs = [
    ...ready.map(c => { const s = courseStats(c, store.state); return { id: c.id, icon: 'lesson', label: p(c.title), ratio: s.ratio, ok: s.ratio === 1 } }),
    ...labs.map(l => { const r = labProgress(l, store.state); return { id: l.id, icon: 'terminal', label: p(l.title), ratio: r.ratio, ok: r.ratio === 1 } }),
    ...data.tasks.map(t => { const ok = subs.some(s => s.task_id === t.id && s.status === 'approved'); return { id: t.id, icon: 'task', label: p(t.title) + ' · ' + p({ ar: 'اتقبل من المدير', en: 'approved by manager' }), ratio: ok ? 1 : subs.some(s => s.task_id === t.id) ? 0.5 : 0, ok } })
  ]
  const unlocked = reqs.every(r => r.ok)
  const done = reqs.filter(r => r.ok).length
  const name = a.profile?.name || p(data.hub.owner.name)
  const sheet = useRef()
  useTilt(sheet, 6)
  useLayoutEffect(() => {
    const el = sheet.current; if (!el || reduce()) return
    gsap.fromTo(el, { rotationX: 24, y: 40, opacity: 0, scale: 0.9 }, { rotationX: 0, y: 0, opacity: 1, scale: 1, duration: 1, ease: 'elastic.out(1, 0.7)' })
    gsap.fromTo(el.querySelector('.ct-seal'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.9, delay: 0.5, ease: 'back.out(2)' })
  }, [unlocked])
  const date = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  return <Reveal className="view">
    <FeatureHero art="cert" icon="trophy" eyebrow={p({ ar: 'الشهادة', en: 'Certificate' })} badge={`${done}/${reqs.length}`}
      title={unlocked ? p({ ar: 'مبروك! خلّصت المسار', en: 'Congratulations! Path complete' }) : p({ ar: 'شهادتك مستنياك', en: 'Your certificate is waiting' })}
      lead={p({ ar: 'بتتفتح لما تخلّص الكورسات والـ Labs، والمدير يقبل المهام.', en: 'It unlocks when you finish the courses and labs, and your manager approves the tasks.' })}>
      {unlocked && <LiquidButton color="gold" icon="print" label={p({ ar: 'اطبع / PDF', en: 'Print / PDF' })} onAction={() => window.print()} revert={800} />}
    </FeatureHero>
    <div className="ct-wrap">
      <div ref={sheet} className={'ct-sheet' + (unlocked ? '' : ' locked')} aria-label="certificate">
        <div className="ct-border">
          <span className="ct-kicker">{p({ ar: 'شهادة إتمام', en: 'Certificate of completion' })}</span>
          <h2 className="ct-name">{name}</h2>
          <p className="ct-line">{p({ ar: 'أتمّ بنجاح', en: 'has successfully completed' })}</p>
          <h3 className="ct-path">{p(data.hub.path.title)}</h3>
          <div className="ct-meta"><span><small>{p({ ar: 'التاريخ', en: 'Date' })}</small><b>{date}</b></span><span><small>{p({ ar: 'المراجع', en: 'Reviewed by' })}</small><b>{p(data.hub.path.reviewer)}</b></span><span><small>{p({ ar: 'الدروس', en: 'Lessons' })}</small><b className="num">{overall(data, store.state).done}</b></span></div>
          <span className="ct-seal"><Icon name="check" size={34} accent="none" /></span>
        </div>
        {!unlocked && <div className="ct-lock"><Icon name="lock" size={34} /><b>{done}/{reqs.length}</b></div>}
      </div>
    </div>
    <section className="card no-print">
      <h2 className="h2">{p({ ar: 'المطلوب', en: 'Requirements' })}</h2>
      <ul className="ct-reqs">{reqs.map(r => <li key={r.id} className={r.ok ? 'ok' : ''}><Ring value={r.ratio} size={40} stroke={4} label={r.ok ? '✓' : ''} /><Icon name={r.icon} size={18} /><span>{r.label}</span></li>)}</ul>
    </section>
  </Reveal>
}
