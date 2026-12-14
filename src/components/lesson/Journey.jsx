import ConceptMap from './ConceptMap.jsx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import RootMap from '../RootMap.jsx'
import { useT } from '../../lib/i18n.jsx'
import { reduce, shake } from '../../lib/motion.js'
import { sfx } from '../../lib/sfx.js'
import { Icon } from '../../icons/index.jsx'
import { Rich } from '../ui.jsx'
import { Blocks } from '../Blocks.jsx'
import Terminal from '../Terminal.jsx'
import { droplets } from '../liquid/Liquid.jsx'
import { openSide, isMobile } from '../../lib/studyMode.js'

const BASE = import.meta.env.BASE_URL || './'

/* ------------------------------------------------------------------ shots
 * Several video frames for one stop: a big frame with its caption, numbered thumbs under it,
 * and prev/next. The new frame slides + unblurs in so the change reads as a step forward. */
function Shots({ shots }) {
  const { p } = useT()
  const [i, setI] = useState(0)
  const fig = useRef()
  const go = n => {
    const k = (n + shots.length) % shots.length
    if (k === i) return
    sfx.ping()
    const dir = k > i ? 1 : -1
    setI(k)
    if (!reduce() && fig.current) gsap.fromTo(fig.current, { x: 24 * dir * (document.dir === 'rtl' ? -1 : 1), opacity: 0, filter: 'blur(6px)' }, { x: 0, opacity: 1, filter: 'blur(0px)', duration: 0.45, ease: 'power3.out' })
  }
  const s = shots[i]
  return <div className="shots">
    <figure className="step-img shot-main" ref={fig}>
      <img src={BASE + s.img} alt={s.cap ? p(s.cap) : ''} loading="lazy" />
      <figcaption><span className="shot-n num">{i + 1}/{shots.length}</span>{s.cap && <Rich text={p(s.cap)} />}</figcaption>
    </figure>
    <div className="shot-nav">
      <button className="ibtn round" onClick={() => go(i - 1)} aria-label={p({ ar: 'السابقة', en: 'Previous' })}><Icon name="chevron" size={16} className="ic-prev" /></button>
      <div className="shot-thumbs">{shots.map((x, k) => <button key={k} className={'shot-th' + (k === i ? ' on' : '')} onClick={() => go(k)} aria-label={String(k + 1)}><img src={BASE + x.img} alt="" loading="lazy" /><b className="num">{k + 1}</b></button>)}</div>
      <button className="ibtn round" onClick={() => go(i + 1)} aria-label={p({ ar: 'التالية', en: 'Next' })}><Icon name="chevron" size={16} className="ic-next" /></button>
    </div>
  </div>
}

/* ------------------------------------------------------------------ jelly collapse
 * Height opens with a soft elastic overshoot and the content blurs in, like the Apple menu:
 * the card "pours" open instead of snapping. Closing is the reverse, quicker. */
export function JellyCollapse({ open, children, className = '' }) {
  const box = useRef(), first = useRef(true)
  const [render, setRender] = useState(open)
  useEffect(() => { if (open) setRender(true) }, [open])
  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    if (first.current) { first.current = false; if (!open) gsap.set(el, { height: 0, opacity: 0 }); return }
    gsap.killTweensOf(el)
    if (reduce()) { gsap.set(el, { height: open ? 'auto' : 0, opacity: open ? 1 : 0 }); if (!open) setRender(false); return }
    if (open) {
      const h = el.scrollHeight
      gsap.fromTo(el, { height: 0, opacity: 0, filter: 'blur(6px)', scaleY: 0.96 },
        { height: h, opacity: 1, filter: 'blur(0px)', scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.78)', transformOrigin: '50% 0%',
          onComplete: () => gsap.set(el, { height: 'auto', clearProps: 'filter,transform' }) })
    } else {
      gsap.to(el, { height: 0, opacity: 0, filter: 'blur(4px)', duration: 0.32, ease: 'power3.in', onComplete: () => setRender(false) })
    }
  }, [open, render])
  return <div ref={box} className={'jcol ' + className} style={{ overflow: 'hidden' }}>{render && children}</div>
}

/* ------------------------------------------------------------------ progress model */
export function journeyState(chapters = [], marks = {}) {
  const done = chapters.map(c => !!marks[c.id])
  const cur = done.indexOf(false)
  return { done, cur: cur < 0 ? chapters.length : cur, count: done.filter(Boolean).length, total: chapters.length, all: chapters.length > 0 && cur < 0 }
}

/* ------------------------------------------------------------------ sticky chapter bar
 * Shows the whole lesson as numbered stops on one line: done = lime ✓, current = glowing ring,
 * locked = dim. A lime "water" fill runs under the stops as the learner advances. */
export function ChapterBar({ chapters, js, onJump }) {
  const { p } = useT()
  const fill = useRef(), first = useRef(true)
  const ratio = js.total ? js.count / js.total : 0
  useLayoutEffect(() => {
    if (!fill.current) return
    if (first.current || reduce()) { gsap.set(fill.current, { scaleX: ratio }); first.current = false; return }
    gsap.to(fill.current, { scaleX: ratio, duration: 0.9, ease: 'elastic.out(1, 0.7)' })
  }, [ratio])
  return <nav className="jbar glass" aria-label={p({ ar: 'محطات الدرس', en: 'Lesson stops' })}>
    <div className="jbar-head">
      <b>{p({ ar: 'محطات الدرس', en: 'Lesson stops' })}</b>
      <span className="chip num">{js.count}/{js.total}</span>
    </div>
    <div className="jbar-track">
      <i className="jbar-rail" aria-hidden><i ref={fill} className="jbar-fill" /></i>
      {chapters.map((c, i) => {
        const st = js.done[i] ? 'done' : i === js.cur ? 'cur' : 'todo'
        return <button key={c.id} type="button" className={'jbar-stop ' + st} onClick={() => onJump(i)} aria-current={st === 'cur' ? 'step' : undefined}>
          <span className="jbar-dot">{st === 'done' ? <Icon name="check" size={13} /> : <span className="num">{i + 1}</span>}</span>
          <span className="jbar-t">{p(c.t)}</span>
        </button>
      })}
    </div>
  </nav>
}

/* ------------------------------------------------------------------ checkpoint
 * quiz: one question, wrong → shake + hint, retry; right → why + "next stop".
 * do:   a try-it task → "I did it" or "show me how" (reveals the solution, still counts as seen). */
function Checkpoint({ ch, state, onPass }) {
  const { p } = useT()
  const [pick, setPick] = useState(null)
  const [tries, setTries] = useState(0)
  const [sol, setSol] = useState(false)
  const box = useRef()
  const passed = state === 'ok'
  if (ch.check) {
    const q = ch.check, opts = Array.isArray(q.o) ? q.o : p(q.o)
    const right = pick === q.a || passed
    const choose = (k, e) => {
      if (right) return
      setPick(k)
      if (k === q.a) { sfx.chime(); droplets(e.currentTarget); setTimeout(() => onPass('ok'), 900) }
      else { sfx.rattle(); setTries(n => n + 1); shake(box.current) }
    }
    return <div ref={box} className={'jcheck' + (right ? ' ok' : '')}>
      <div className="jcheck-h"><span className="jcheck-ic"><Icon name="quiz" size={18} /></span><b>{p({ ar: 'سؤال سريع قبل أن تتابع', en: 'Quick check before you move on' })}</b></div>
      <p className="jcheck-q"><Rich text={p(q.q)} /></p>
      <div className="jopts">{opts.map((o, k) => {
        const cls = (right && k === q.a) ? ' ok' : (pick === k && k !== q.a) ? ' no' : ''
        return <button key={k} type="button" className={'jopt' + cls} onClick={e => choose(k, e)} disabled={right && k !== q.a}>
          <span className="jopt-k">{String.fromCharCode(65 + k)}</span><span><Rich text={o} /></span>
          {cls === ' ok' && <Icon name="check-circle" size={18} />}
        </button>
      })}</div>
      {pick != null && pick !== q.a && !right && <p className="jwhy no"><Icon name="info" size={16} />{p({ ar: 'ليست هذه. عد واقرأ المحطة مرة أخرى ثم حاول.', en: 'Not that one. Re-read the stop and try again.' })}{tries >= 2 && q.hint && <> <Rich text={p(q.hint)} /></>}</p>}
      {right && q.why && <p className="jwhy ok"><Icon name="check-circle" size={16} /><span><Rich text={p(q.why)} /></span></p>}
    </div>
  }
  if (ch.do) {
    return <div ref={box} className={'jcheck do' + (passed ? ' ok' : '')}>
      <div className="jcheck-h"><span className="jcheck-ic"><Icon name="terminal" size={18} /></span><b>{p({ ar: 'جرّبها بنفسك', en: 'Try it yourself' })}</b></div>
      <p className="jcheck-q"><Rich text={p(ch.do.task || ch.do)} /></p>
      <JellyCollapse open={sol}><div className="jsol">{ch.do.sol && <Blocks items={p(ch.do.sol)} />}{ch.do.cmd && <code className="c block ltr">{ch.do.cmd}</code>}</div></JellyCollapse>
      <div className="row jdo-acts">
        <button type="button" className={'btn sm' + (passed ? ' ok' : ' lime')} onClick={e => { if (!passed) { sfx.chime(); droplets(e.currentTarget) } setTimeout(() => onPass('ok'), passed ? 0 : 700) }}><Icon name="check" size={16} />{passed ? p({ ar: 'نفّذتها', en: 'Done it' }) : p({ ar: 'نفّذتها، تابع', en: 'I did it, continue' })}</button>
        {(ch.do.sol || ch.do.cmd) && !sol && <button type="button" className="btn sm ghost" onClick={() => setSol(true)}><Icon name="bulb" size={16} />{p({ ar: 'اعرض الحل', en: 'Show me how' })}</button>}
      </div>
    </div>
  }
  return <div className="row jdo-acts"><button type="button" className="btn sm lime" onClick={() => onPass('ok')}><Icon name="check" size={16} />{p({ ar: 'فهمت، المحطة التالية', en: 'Got it, next stop' })}</button></div>
}

/* ------------------------------------------------------------------ one chapter ("stop") */
export function Chapter({ ch, i, n, status, open, onToggle, onPass, videoUrl, refEl }) {
  const { p } = useT()
  const play = e => { e.preventDefault(); if (isMobile()) window.open(videoUrl, '_blank', 'noopener'); else openSide(videoUrl) }
  return <section ref={refEl} id={'stop-' + ch.id} className={'jstop card ' + status + (open ? ' open' : '')} data-stop={i}>
    <div className="jstop-h" onClick={e => { if (!e.target.closest('a, button')) onToggle() }}>
      <span className="jstop-n">{status === 'done' ? <Icon name="check" size={16} /> : status === 'locked' ? <Icon name="lock" size={15} /> : <span className="num">{i + 1}</span>}</span>
      <button type="button" className="jstop-t jstop-tbtn" onClick={onToggle} aria-expanded={open}>
        <small className="muted">{p({ ar: `المحطة ${i + 1} من ${n}`, en: `Stop ${i + 1} of ${n}` })}{status === 'locked' && <> · {p({ ar: 'أنهِ ما قبلها أولًا', en: 'finish the one before first' })}</>}</small>
        <b>{p(ch.t)}</b>
      </button>
      {ch.at && <a className="jat chip" href={videoUrl} onClick={play} title={p({ ar: 'شغّل الفيديو من هذه الدقيقة', en: 'Play the video from here' })}><Icon name="play" size={13} /><span className="num ltr">{ch.at}</span></a>}
      <Icon name="chevron" size={18} className="jstop-chev" />
    </div>
    <JellyCollapse open={open}>
      <div className="jstop-body prose">
        {status === 'locked' && <p className="jpeek"><Icon name="info" size={16} />{p({ ar: 'أنت تشاهد محطة لم تصل إليها بعد. يمكنك قراءتها، لكن الأفضل أن تسير بالترتيب.', en: 'You are peeking ahead. Fine to read, but going in order works best.' })}</p>}
        {ch.body && <Blocks items={p(ch.body)} />}
        {!ch.img && !ch.shots?.length && !ch.embed && !ch.sim && <ConceptMap ch={ch} title={p(ch.t)} />}
        {ch.img && <figure className="step-img"><img src={BASE + ch.img} alt={ch.cap ? p(ch.cap) : ''} loading="lazy" />{ch.cap && <figcaption>{p(ch.cap)}</figcaption>}</figure>}
        {ch.shots?.length > 0 && <Shots shots={ch.shots} />}
        {ch.embed === 'rootfs' && <div className="j-embed"><RootMap compact start="etc" /><a className="btn ghost sm" href="#rootfs">{p({ ar: 'افتح الخريطة كاملة مع أسئلة «أين تبحث؟»', en: 'Open the full map with the where-to-look quiz' })}</a></div>}
        {ch.sim && <a className="btn sm lime j-sim" href={'#install-' + ch.sim}><Icon name="play" size={14} />{p({ ar: 'جرّب هذه الشاشة في المحاكي', en: 'Try this screen in the simulator' })}</a>}
        {ch.cmds?.length > 0 && <Terminal cmds={ch.cmds} typing={false} />}
        {ch.tip && <div className="jnote tip"><Icon name="bulb" size={18} /><div><b>{p({ ar: 'نصيحة', en: 'Tip' })}</b><span><Rich text={p(ch.tip)} /></span></div></div>}
        {ch.warn && <div className="jnote warn"><Icon name="warning" size={18} /><div><b>{p({ ar: 'انتبه', en: 'Watch out' })}</b><span><Rich text={p(ch.warn)} /></span></div></div>}
        {ch.work && <div className="jnote work"><Icon name="briefcase" size={18} /><div><b>{p({ ar: 'في العمل', en: 'At work' })}</b><span><Rich text={p(ch.work)} /></span></div></div>}
        <Checkpoint key={ch.id} ch={ch} state={status === 'done' ? 'ok' : null} onPass={onPass} />
      </div>
    </JellyCollapse>
  </section>
}

/* ------------------------------------------------------------------ the whole journey */
export function Journey({ chapters, marks, onMark, onAllDone, urlAt }) {
  const { p } = useT()
  const js = journeyState(chapters, marks)
  const [openSet, setOpenSet] = useState(() => new Set([chapters[js.cur]?.id].filter(Boolean)))
  const refs = useRef({})
  const scrollTo = id => { const el = refs.current[id]; if (!el) return; const y = el.getBoundingClientRect().top + scrollY - 150; scrollTo0(y) }
  const scrollTo0 = y => window.scrollTo({ top: y, behavior: reduce() ? 'auto' : 'smooth' })
  const toggle = id => setOpenSet(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const pass = (i, v) => {
    const c = chapters[i]; onMark(c.id, v)
    const nx = chapters[i + 1]
    setOpenSet(s => { const n = new Set(s); n.delete(c.id); if (nx) n.add(nx.id); return n })
    if (nx) setTimeout(() => scrollTo(nx.id), 420)
    else { onAllDone?.(); setTimeout(() => document.getElementById('next-up')?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' }), 420) }
  }
  const jump = i => { const id = chapters[i].id; setOpenSet(s => new Set(s).add(id)); setTimeout(() => scrollTo(id), 60) }
  useEffect(() => {
    const on = e => { const i = chapters.findIndex(c => c.id === e.detail); if (i >= 0) jump(i) }
    addEventListener('journey:jump', on); return () => removeEventListener('journey:jump', on)
  }, [chapters])
  return <div className="journey">
    <ChapterBar chapters={chapters} js={js} onJump={jump} />
    <div className="jstops">
      {chapters.map((c, i) => {
        const status = js.done[i] ? 'done' : i === js.cur ? 'cur' : 'locked'
        return <Chapter key={c.id} ch={c} i={i} n={chapters.length} status={status} open={openSet.has(c.id)} onToggle={() => toggle(c.id)}
          onPass={v => pass(i, v)} videoUrl={urlAt(c.at)} refEl={el => { refs.current[c.id] = el }} />
      })}
    </div>
    {js.all && <p className="jdone"><Icon name="trophy" size={20} />{p({ ar: 'أنهيت كل محطات الدرس، وحُدّد الدرس كمنجز.', en: 'You finished every stop. The lesson is marked done.' })}</p>}
  </div>
}
