import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import { MISSIONS } from '../lib/missions.js'
import { REAL_MISSIONS } from '../lib/realMissions.js'

/** #fix — "Fix the server": real troubleshooting tickets. Darwish breaks one thing on a server, you fix it with
    commands in the terminal, and the platform checks the server itself. */
export default function FixView({ store }) {
  const { p } = useT()
  const best = store.state.fix || {}
  const ALL = [...MISSIONS, ...REAL_MISSIONS]
  const stars = ALL.reduce((a, m) => a + (best[m.id]?.stars || 0), 0)
  const [kind, setKind] = useState(() => localStorage.getItem('learningHub.fxKind') || 'real')
  const pick = k => { setKind(k); try { localStorage.setItem('learningHub.fxKind', k) } catch {} }
  const LIST = kind === 'real' ? REAL_MISSIONS : MISSIONS
  const grid = useRef(null)
  useEffect(() => {
    if (!grid.current || reduce()) return
    gsap.fromTo(grid.current.children, { y: 26, opacity: 0, rotationX: 8, transformPerspective: 900 }, { y: 0, opacity: 1, rotationX: 0, duration: 0.7, stagger: 0.07, ease: 'back.out(1.4)', clearProps: 'transform,opacity' })
  }, [kind])
  const start = id => window.dispatchEvent(new CustomEvent('hub:mission', { detail: id }))
  const LV = { 1: p({ ar: 'مبتدئ', en: 'Starter' }), 2: p({ ar: 'متوسط', en: 'Medium' }), 3: p({ ar: 'متقدم', en: 'Advanced' }) }
  return <div className="view fix-view">
    <FeatureHero art="fix" icon="server" eyebrow={p({ ar: 'مهمات أصلح الخادم', en: 'Fix the server missions' })}
      title={p({ ar: 'Darwish يُعطّل الخادم، وأنت تُصلحه', en: 'Darwish breaks the server, you fix it' })}
      lead={p({ ar: 'تذاكر حقيقية من زملائك. افحص بالأوامر، وأصلح المشكلة، والمنصة تتحقق من الخادم نفسه.', en: 'Real tickets from colleagues. Inspect with commands, fix it, and the platform checks the server itself.' })}
      badge={<span className="fx-total" dir="ltr" title={p({ ar: 'النجوم التي جمعتها', en: 'Stars collected' })}><Icon name="trophy" size={13} />{stars} / {ALL.length * 3}</span>} />

    <ol className="fx-how" aria-label={p({ ar: 'كيف تعمل', en: 'How it works' })}>
      <li><span className="fx-n num">1</span><b>{p({ ar: 'تصلك تذكرة', en: 'A ticket arrives' })}</b><small>{p({ ar: 'زميل يصف ما يراه، لا سبب المشكلة.', en: 'A colleague describes the symptom, not the cause.' })}</small></li>
      <li><span className="fx-n num">2</span><b>{p({ ar: 'تفحص وتُصلح', en: 'Inspect and fix' })}</b><small>{p({ ar: 'Darwish يراقب كل أمر ويلمّح عند الحاجة.', en: 'Darwish watches each command and nudges when needed.' })}</small></li>
      <li><span className="fx-n num">3</span><b>{p({ ar: 'الخادم يشهد لك', en: 'The server proves it' })}</b><small>{p({ ar: 'أي حل صحيح يُقبل، والنجوم على الوقت والتلميحات.', en: 'Any correct fix counts; stars reflect time and hints.' })}</small></li>
    </ol>

    <div className="fx-kind" role="tablist" aria-label={p({ ar: 'نوع الخادم', en: 'Server type' })}>
      {[['real', 'server', { ar: 'على Ubuntu حقيقي', en: 'On real Ubuntu' }, { ar: 'خادم Ubuntu 22.04 كامل يعمل في المتصفح: كل أمر حقيقي، والتثبيت حقيقي.', en: 'A full Ubuntu 22.04 server in your browser: every command and install is real.' }, REAL_MISSIONS],
        ['sim', 'terminal', { ar: 'على الجهاز السريع', en: 'On the quick machine' }, { ar: 'محاكاة فورية تفتح في لحظة، مناسبة للهاتف والبدايات.', en: 'An instant simulation, good for phones and first steps.' }, MISSIONS]].map(([k, ic, t, d, L]) =>
        <button key={k} type="button" role="tab" aria-selected={kind === k} className={'fx-k' + (kind === k ? ' on' : '')} onClick={() => pick(k)}>
          <span className="fx-k-ic"><Icon name={ic} size={20} /></span>
          <span className="fx-k-t"><b>{p(t)}</b><small>{p(d)}</small></span>
          <span className="fx-k-n num" dir="ltr">{L.reduce((a, m) => a + (best[m.id]?.stars || 0), 0)}/{L.length * 3}</span>
        </button>)}
    </div>

    <div className="fx-grid" ref={grid} role="tabpanel">
      {LIST.map(m => { const b = best[m.id]; return <article key={m.id} className={'fx-card card lv-' + m.level + (b ? ' done' : '')}>
        <header className="fx-ch">
          <span className="fx-ic"><Icon name={m.icon} size={22} /></span>
          <span className="fx-lv">{LV[m.level]}</span>
          {m.real && <span className="fx-real" dir="ltr">Ubuntu 22.04</span>}
          <span className="fx-best" role="img" aria-label={p({ ar: `${b?.stars || 0} من 3 نجوم`, en: `${b?.stars || 0} of 3 stars` })}>{[1, 2, 3].map(i => <svg key={i} viewBox="0 0 24 24" className={i <= (b?.stars || 0) ? 'on' : ''} aria-hidden><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>)}</span>
        </header>
        <h3>{p(m.title)}</h3>
        <blockquote>{p(m.ticket).split('`').map((x, i) => i % 2 ? <code key={i} dir="ltr">{x}</code> : x)}<cite>{p(m.from)}</cite></blockquote>
        {m.note && <p className="fx-note"><Icon name="clock" size={13} />{p(m.note)}</p>}
        <footer className="fx-cf">
          <span className="fx-par"><Icon name="clock" size={13} />{p({ ar: 'الوقت المستهدف', en: 'Target' })} <b className="num" dir="ltr">{Math.round(m.par / 60)}:00</b></span>
          {b && <span className="fx-sc"><b className="num">{b.score}</b> {p({ ar: 'نقطة', en: 'pts' })}</span>}
          <button type="button" className="btn primary fx-go" onClick={() => start(m.id)}><Icon name="terminal" size={15} />{b ? p({ ar: 'أعد المحاولة', en: 'Try again' }) : p({ ar: 'ابدأ المهمة', en: 'Start mission' })}</button>
        </footer>
      </article> })}
    </div>
  </div>
}
