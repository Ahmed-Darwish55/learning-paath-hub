import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { reduce } from '../../lib/motion.js'
import { sfx } from '../../lib/sfx.js'
import { Icon } from '../../icons/index.jsx'
import { Rich, CopyBtn } from '../ui.jsx'
import { Links } from '../Blocks.jsx'
import { droplets } from '../liquid/Liquid.jsx'
import { JellyCollapse } from './Journey.jsx'

const BASE = import.meta.env.BASE_URL || './'

/** One install step: number, what to do, why, screenshot, command. Slides in sideways like a page turn. */
function WizardStep({ s, i, n, dir }) {
  const { p } = useT()
  const box = useRef()
  useLayoutEffect(() => {
    if (!box.current || reduce()) return
    const rtl = document.documentElement.dir === 'rtl' ? -1 : 1
    gsap.fromTo(box.current, { x: 40 * dir * rtl, opacity: 0, filter: 'blur(6px)' }, { x: 0, opacity: 1, filter: 'blur(0px)', duration: 0.55, ease: 'back.out(1.4)', clearProps: 'all' })
  }, [i])
  return <div ref={box} className="wz-step">
    <div className="wz-step-h"><span className="wz-n num">{i + 1}</span><b><Rich text={p(s.t)} /></b></div>
    {s.d && <ul className="wz-d">{(Array.isArray(p(s.d)) ? p(s.d) : [p(s.d)]).map((x, k) => <li key={k}><Rich text={x} /></li>)}</ul>}
    {s.cmd && <div className="wz-cmd ltr"><code>{s.cmd}</code><CopyBtn text={s.cmd} /></div>}
    {s.img && <figure className="step-img"><a href={BASE + s.img} target="_blank" rel="noreferrer"><img src={BASE + s.img} alt={s.cap ? p(s.cap) : ''} loading="lazy" /></a>{s.cap && <figcaption>{p(s.cap)}</figcaption>}</figure>}
    {s.warn && <p className="jnote warn"><Icon name="warning" size={16} /><span><Rich text={p(s.warn)} /></span></p>}
    <small className="muted num">{p({ ar: `خطوة ${i + 1} من ${n}`, en: `Step ${i + 1} of ${n}` })}</small>
  </div>
}

/** Step-by-step installer for one tool, then an explicit "does it work?" check. */
function Wizard({ tool, st, onStep, onDone }) {
  const { p } = useT()
  const steps = tool.steps || []
  const [i, setI] = useState(Math.min(st?.step || 0, steps.length))
  const [dir, setDir] = useState(1)
  const [fail, setFail] = useState(false)
  const go = k => { setDir(k > i ? 1 : -1); setI(k); onStep(k); sfx.ping() }
  const verifying = i >= steps.length
  return <div className="wz">
    <div className="wz-dots" role="tablist">{steps.map((_, k) => <button key={k} type="button" className={'wz-dot' + (k < i ? ' done' : k === i ? ' cur' : '')} onClick={() => go(k)} aria-label={String(k + 1)} />)}<button type="button" className={'wz-dot verify' + (verifying ? ' cur' : '')} onClick={() => go(steps.length)} aria-label="verify"><Icon name="check" size={10} /></button></div>
    {!verifying && <WizardStep s={steps[i]} i={i} n={steps.length} dir={dir} />}
    {verifying && <div className="wz-step wz-verify">
      <div className="wz-step-h"><span className="wz-n"><Icon name="check" size={16} /></span><b>{p({ ar: 'تأكد أنها تعمل', en: 'Check that it works' })}</b></div>
      {tool.verify && <p><Rich text={p(tool.verify)} /></p>}
      {tool.verifyCmd && <div className="wz-cmd ltr"><code>{tool.verifyCmd}</code><CopyBtn text={tool.verifyCmd} /></div>}
      <JellyCollapse open={fail}><div className="wz-fix">{tool.fix && <><b>{p({ ar: 'جرّب هذه الحلول', en: 'Try these fixes' })}</b><ul>{p(tool.fix).map((x, k) => <li key={k}><Rich text={x} /></li>)}</ul></>}</div></JellyCollapse>
    </div>}
    <div className="wz-acts">
      {i > 0 && <button type="button" className="btn sm ghost" onClick={() => go(i - 1)}><Icon name="chevron" size={16} className="ic-back" />{p({ ar: 'السابقة', en: 'Back' })}</button>}
      <span className="spacer" />
      {!verifying && <button type="button" className="btn sm lime" onClick={() => go(i + 1)}>{p({ ar: 'أنهيت هذه الخطوة', en: 'Done with this step' })}<Icon name="chevron" size={16} className="ic-flip" /></button>}
      {verifying && <>
        {tool.fix && !fail && <button type="button" className="btn sm ghost" onClick={() => setFail(true)}><Icon name="warning" size={16} />{p({ ar: 'لا تعمل', en: "It doesn't work" })}</button>}
        <button type="button" className="btn sm lime" onClick={e => { sfx.chime(); droplets(e.currentTarget); onDone() }}><Icon name="check-circle" size={16} />{p({ ar: 'تعمل، تم', en: 'It works' })}</button>
      </>}
    </div>
  </div>
}

/** "Get your tools ready": every tool the lesson needs, each with installed? yes / not yet.
 *  "Not yet" opens the wizard; the answer is remembered for every lesson that uses the same tool. */
export default function ToolSetup({ ids = [], tools = {}, store }) {
  const { p } = useT()
  const list = ids.map(id => ({ id, ...tools[id] })).filter(t => t.name)
  const state = store.state.tools || {}
  const [open, setOpen] = useState(() => list.find(t => state[t.id]?.s === 'no')?.id || null)
  if (!list.length) return null
  const ready = list.filter(t => ['yes', 'skip'].includes(state[t.id]?.s)).length
  const set = (id, s, e) => {
    store.setTool(id, { s, ...(s === 'no' ? {} : { step: 0 }) })
    if (s === 'skip') { sfx.ping(); if (open === id) setOpen(null); return }
    if (s === 'yes') { sfx.check(); if (e) droplets(e.currentTarget); if (open === id) setOpen(null) }
    else { sfx.ping(); setOpen(id) }
  }
  return <section className={'card tools-setup' + (ready === list.length ? ' all' : '')}>
    <div className="sec-h">
      <h2 className="h2"><Icon name="toolbox" />{p({ ar: 'جهّز أدواتك قبل أن تبدأ', en: 'Get your tools ready first' })}</h2>
      <span className={'chip num' + (ready === list.length ? ' ok' : '')}>{ready}/{list.length} {p({ ar: 'جاهز', en: 'ready' })}</span>
    </div>
    <p className="muted">{p({ ar: 'يحتاج هذا الدرس إلى الأدوات التالية. أخبرني هل كل أداة مثبّتة لديك أم لا، وما لم يُثبَّت بعد سنثبّته معًا خطوة بخطوة.', en: 'This lesson needs these tools. Tell me which ones you already have; we install the rest together, one step at a time.' })}</p>
    <ul className="ts-list">{list.map(t => {
      const s = state[t.id]?.s, isOpen = open === t.id
      return <li key={t.id} className={'ts-row' + (s ? ' ' + s : '')}>
        <div className="ts-head">
          <span className="ts-ic">{s === 'yes' ? <Icon name="check" size={20} /> : <Icon name={t.icon || 'download'} size={22} />}</span>
          <span className="ts-t"><b className="ltr-inline">{t.name}</b>{t.optional && <span className="ts-opt">{p({ ar: 'اختياري', en: 'optional' })}</span>}<small className="muted"><Rich text={p(t.what)} /></small></span>
          <span className="ts-q">
            {s !== 'yes' && <small className="muted ts-ask">{p({ ar: 'مثبّتة لديك؟', en: 'Installed?' })}</small>}
            <span className="ts-yn" role="group">
              <button type="button" className={'ts-b yes' + (s === 'yes' ? ' on' : '')} aria-pressed={s === 'yes'} onClick={e => set(t.id, 'yes', e)}><Icon name="check" size={14} />{p({ ar: 'نعم', en: 'Yes' })}</button>
              <button type="button" className={'ts-b no' + (s === 'no' ? ' on' : '')} aria-pressed={s === 'no'} onClick={() => set(t.id, 'no')}>{p({ ar: 'ليس بعد', en: 'Not yet' })}</button>
              {t.optional && <button type="button" className={'ts-b skip' + (s === 'skip' ? ' on' : '')} aria-pressed={s === 'skip'} onClick={() => set(t.id, 'skip')}>{p({ ar: 'لا أحتاجها', en: 'Not needed' })}</button>}
            </span>
          </span>
        </div>
        <JellyCollapse open={isOpen && s === 'no'}>
          <div className="ts-body">
            {t.why && <p className="ts-why"><Icon name="info" size={16} /><span><Rich text={p(t.why)} /></span></p>}
            {t.links?.length > 0 && <Links links={t.links} p={p} />}
            <Wizard tool={t} st={state[t.id]} onStep={k => store.setTool(t.id, { step: k })} onDone={() => set(t.id, 'yes')} />
          </div>
        </JellyCollapse>
        {s === 'no' && !isOpen && <button type="button" className="btn sm ghost ts-resume" onClick={() => setOpen(t.id)}><Icon name="play" size={14} />{p({ ar: `تابع التثبيت من الخطوة ${(state[t.id]?.step || 0) + 1}`, en: `Resume at step ${(state[t.id]?.step || 0) + 1}` })}</button>}
      </li>
    })}</ul>
  </section>
}
