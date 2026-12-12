import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring, toast } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton, droplets } from '../components/liquid/Liquid.jsx'
import FeatureHero, { useTilt } from '../components/FeatureHero.jsx'
import { makeVM, run, check, complete, prompt } from '../lib/lab.js'
import { reduce } from '../lib/motion.js'
import { loadJSON } from '../lib/data.js'
import Loader from '../components/Loader.jsx'

export function useLabs() {
  const [labs, setLabs] = useState(null)
  useEffect(() => { loadJSON('labs.json').then(d => setLabs(d.labs)).catch(() => setLabs([])) }, [])
  return labs
}
export const labProgress = (lab, state) => { const d = state.lab?.[lab.id]?.done || {}; const n = lab.tasks.filter(t => d[t.id]).length; return { n, total: lab.tasks.length, ratio: n / lab.tasks.length } }

export default function LabView({ data, store, route }) {
  const labs = useLabs()
  if (!labs) return <Loader label="Lab" />
  const lab = route.lab && labs.find(l => l.id === route.lab)
  return lab ? <LabRoom lab={lab} store={store} data={data} labs={labs} /> : <LabList labs={labs} store={store} data={data} />
}

function LabCard({ lab, state, p, t }) {
  const ref = useRef(); useTilt(ref, 8)
  const pr = labProgress(lab, state)
  return <a ref={ref} href={'#lab-' + lab.id} className={'card link lab-card tone-' + lab.tone}>
    <div className="lab-card-top"><span className={'lab-ic tone-' + lab.tone}><Icon name={lab.icon} size={26} /></span><Ring value={pr.ratio} size={54} stroke={5} label={`${pr.n}/${pr.total}`} /></div>
    <h3>{p(lab.title)}</h3>
    <p className="muted">{p(lab.story)}</p>
    <div className="lab-mini" dir="ltr" aria-hidden><span>$</span> {lab.tasks[0].hint.split('\n')[0]}<i className="term-cursor" /></div>
    <span className="row lab-meta"><span className="chip sm"><Icon name="clock" size={13} />{lab.minutes} {p({ ar: 'دقيقة', en: 'min' })}</span><span className="chip sm">{lab.tasks.length} {p({ ar: 'مهام', en: 'tasks' })}</span>{pr.ratio === 1 && <span className="chip sm ok"><Icon name="check" size={13} />{p({ ar: 'منجزة', en: 'Done' })}</span>}</span>
  </a>
}

function LabList({ labs, store, data }) {
  const { p, t } = useT()
  const total = labs.reduce((a, l) => a + l.tasks.length, 0), done = labs.reduce((a, l) => a + labProgress(l, store.state).n, 0)
  const next = labs.find(l => labProgress(l, store.state).ratio < 1) || labs[0]
  return <Reveal className="view">
    <FeatureHero art="lab" icon="terminal" eyebrow={p({ ar: 'Linux Lab', en: 'Linux Lab' })} title={p({ ar: 'جرّب بنفسك، وتتحقّق المنصة تلقائيًا', en: 'Practise for real; the hub checks your work' })}
      lead={p({ ar: 'terminal داخل المتصفح. تُحدَّد كل مهمة كمنجزة بمجرد تنفيذها بشكل صحيح.', en: 'A terminal in your browser. Each task ticks itself the moment you do it right.' })}
      badge={`${done}/${total}`}>
      {next && <LiquidButton color="lime" icon="play" label={p({ ar: 'ابدأ ', en: 'Start ' }) + p(next.title).split(':')[0]} href={'#lab-' + next.id} />}
    </FeatureHero>
    <div className="lab-explain">
      <span><b>{p({ ar: 'ماذا يحدث؟', en: 'How it works' })}</b></span>
      <span><i className="ldot lime" />{p({ ar: 'تكتب الأمر في الـ terminal.', en: 'Type the command in the terminal.' })}</span>
      <span><i className="ldot sky" />{p({ ar: 'تقرأ المنصة حالة الجهاز بعد كل أمر.', en: 'The hub reads the machine after every command.' })}</span>
      <span><i className="ldot violet" />{p({ ar: 'تُحدَّد المهمة كمنجزة تلقائيًا، ويُحفظ التقدم في حسابك.', en: 'The task ticks itself and is saved to your account.' })}</span>
    </div>
    <div className="grid lab-grid">{labs.map(l => <LabCard key={l.id} lab={l} state={store.state} p={p} t={t} />)}</div>
  </Reveal>
}

function LabRoom({ lab, store, data, labs }) {
  const { p, lang } = useT()
  const vmRef = useRef(null)
  if (!vmRef.current) vmRef.current = makeVM(lab.setup)
  const vm = vmRef.current
  const [lines, setLines] = useState(() => [{ k: 'sys', text: `Ubuntu 22.04.4 LTS · ${lab.id} · type "help"` }])
  const [cmd, setCmd] = useState('')
  const [hIdx, setHIdx] = useState(-1)
  const [hints, setHints] = useState({})
  const [celebrate, setCelebrate] = useState(false)
  const body = useRef(), input = useRef(), taskRefs = useRef({}), win = useRef()
  const doneMap = store.state.lab?.[lab.id]?.done || {}
  const [live, setLive] = useState(() => Object.fromEntries(lab.tasks.map(t => [t.id, false])))
  const n = lab.tasks.filter(t => doneMap[t.id] || live[t.id]).length
  const course = data.courses[lab.course]
  const sec = course?.sections?.find(s => s.id === lab.section)
  const idx = labs.findIndex(l => l.id === lab.id), nextLab = labs[idx + 1]
  useTilt(win, 2.5)

  useLayoutEffect(() => { body.current && (body.current.scrollTop = body.current.scrollHeight) }, [lines])
  useEffect(() => { input.current?.focus({ preventScroll: true }) }, [])

  const exec = line => {
    const r = run(vm, line)
    setLines(ls => [...(r.clear ? [] : ls), { k: 'in', p: promptStr, text: line }, ...r.out.map(text => ({ k: /^(E:|bash:|.*: (Permission denied|No such file|command not found|Operation not permitted|invalid))/.test(text) ? 'err' : 'out', text }))])
    // evaluate tasks
    const newly = []
    const next = { ...live }
    for (const t of lab.tasks) { const ok = check(vm, t.check); if (ok && !next[t.id]) { next[t.id] = true; if (!doneMap[t.id]) newly.push(t) } }
    setLive(next)
    newly.forEach((t, i) => setTimeout(() => {
      store.labDone(lab.id, t.id)
      const el = taskRefs.current[t.id]
      if (el && !reduce()) { gsap.fromTo(el.querySelector('.lab-fill'), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power3.inOut' }); gsap.fromTo(el, { scale: 1 }, { scale: 1.035, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }); droplets(el, '#c6f24d', 4) }
      toast(p({ ar: 'أحسنت! ', en: 'Nice! ' }) + p(t.title))
    }, i * 350))
    const allDone = lab.tasks.every(t => doneMap[t.id] || next[t.id])
    if (allDone && newly.length) setTimeout(() => setCelebrate(true), 700 + newly.length * 350)
  }
  const promptStr = prompt(vm)
  const onKey = e => {
    if (e.key === 'Enter') { e.preventDefault(); const v = cmd; setCmd(''); setHIdx(-1); exec(v); return }
    if (e.key === 'Tab') { e.preventDefault(); const r = complete(vm, cmd); if (r.hits.length > 1 && r.line === cmd) setLines(ls => [...ls, { k: 'in', p: promptStr, text: cmd }, { k: 'out', text: r.hits.join('  ') }]); setCmd(r.line); return }
    if (e.key === 'ArrowUp') { e.preventDefault(); const h = vm.history; if (!h.length) return; const i = hIdx < 0 ? h.length - 1 : Math.max(0, hIdx - 1); setHIdx(i); setCmd(h[i]); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); const h = vm.history; if (hIdx < 0) return; const i = hIdx + 1; if (i >= h.length) { setHIdx(-1); setCmd('') } else { setHIdx(i); setCmd(h[i]) } return }
    if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]) }
  }
  const resetLab = () => { vmRef.current = makeVM(lab.setup); store.labReset(lab.id); setLive(Object.fromEntries(lab.tasks.map(t => [t.id, false]))); setLines([{ k: 'sys', text: p({ ar: 'جهاز جديد. ابدأ من البداية.', en: 'Fresh machine. Start over.' }) }]); setCelebrate(false) }

  return <div className="view lab-room">
    <div className="lab-head">
      <a className="chip" href="#lab"><Icon name="chevron" size={14} className="back" />{p({ ar: 'كل الـ Labs', en: 'All labs' })}</a>
      <h1 className="h2">{p(lab.title)}</h1>
      <p className="muted">{p(lab.story)}</p>
    </div>
    <div className="lab-grid2">
      <div ref={win} className="lab-term" onClick={() => input.current?.focus({ preventScroll: true })}>
        <div className="term-head"><i style={{ background: '#ff5f57' }} /><i style={{ background: '#febc2e' }} /><i style={{ background: '#28c840' }} /><span dir="ltr">{vm.user}@{vm.host}</span><span className="spacer" /><span className="lab-live"><i />LIVE</span></div>
        <div ref={body} className="lab-body" dir="ltr" role="log" aria-live="polite">
          {lines.map((l, i) => l.k === 'in'
            ? <div key={i} className="lab-ln in"><span className="ps">{l.p}</span> <span>{l.text}</span></div>
            : <div key={i} className={'lab-ln ' + l.k}>{l.text || ' '}</div>)}
          <label className="lab-ln in lab-input"><span className="ps">{promptStr}</span>
            <input ref={input} value={cmd} onChange={e => setCmd(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="terminal input" />
          </label>
        </div>
        <div className="lab-keys" dir="ltr">{['Tab', '↑', '↓', '|', '>', '~', '/', '-', '&&'].map(k => <button key={k} type="button" onClick={e => { e.stopPropagation(); if (k === 'Tab') onKey({ key: 'Tab', preventDefault() {} }); else if (k === '↑') onKey({ key: 'ArrowUp', preventDefault() {} }); else if (k === '↓') onKey({ key: 'ArrowDown', preventDefault() {} }); else setCmd(c => c + (k === '&&' ? ' && ' : k)); input.current?.focus() }}>{k}</button>)}</div>
      </div>
      <aside className="card lab-tasks">
        <div className="row" style={{ justifyContent: 'space-between' }}><b>{p({ ar: 'المهام', en: 'Tasks' })}</b><Ring value={n / lab.tasks.length} size={56} stroke={5} label={`${n}/${lab.tasks.length}`} /></div>
        <ol className="lab-list">
          {lab.tasks.map((t, i) => { const ok = !!(doneMap[t.id] || live[t.id]); return <li key={t.id} ref={el => (taskRefs.current[t.id] = el)} className={'lab-task' + (ok ? ' ok' : '')}>
            <i className="lab-fill" aria-hidden style={ok ? { transform: 'scaleX(1)' } : undefined} />
            <span className="lab-n">{ok ? <Icon name="check" size={14} /> : i + 1}</span>
            <span className="lab-t"><b>{p(t.title)}</b>
              {hints[t.id] ? <code className="lab-hint" dir="ltr">{t.hint.split('\n').map((h, j) => <span key={j}>{h}</span>)}</code>
                : !ok && <button type="button" className="lab-hint-btn" onClick={() => setHints(h => ({ ...h, [t.id]: true }))}><Icon name="bulb" size={13} />{p({ ar: 'تلميح', en: 'Hint' })}</button>}
            </span>
          </li> })}
        </ol>
        <div className="row lab-foot">
          {sec && <a className="chip" href={`#course-${lab.course}`}><Icon name="lesson" size={14} />{p(sec.title)}</a>}
          <LiquidButton size="sm" color="danger" icon="undo" hold={900} label={p({ ar: 'جهاز جديد (اضغط مطوّلًا)', en: 'New machine (hold)' })} doneLabel={p({ ar: 'مُنجزة', en: 'Reset' })} onAction={resetLab} revert={1400} />
        </div>
      </aside>
    </div>
    {celebrate && <LabWin lab={lab} p={p} nextLab={nextLab} onClose={() => setCelebrate(false)} />}
  </div>
}

export function LabWin({ lab, p, nextLab, onClose, gis }) {
  const base = gis ? '#gis' : '#lab'
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current; if (!el || reduce()) return
    const card = el.querySelector('.lab-win-card')
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 })
    gsap.fromTo(card, { scale: 0.4, borderRadius: 80, filter: 'blur(12px)' }, { scale: 1, borderRadius: 28, filter: 'blur(0px)', duration: 0.8, ease: 'elastic.out(1, 0.6)', clearProps: 'filter' })
    el.querySelectorAll('.lab-conf i').forEach((d, i) => gsap.fromTo(d, { x: 0, y: 0, scale: 0 }, { x: (Math.random() - 0.5) * 520, y: -120 - Math.random() * 260, scale: 1, rotation: Math.random() * 360, duration: 1 + Math.random() * 0.6, ease: 'power3.out', delay: i * 0.01 }))
  }, [])
  return <div ref={ref} className="lab-win" role="dialog" aria-label="lab complete" onClick={onClose}>
    <div className="lab-conf" aria-hidden>{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ background: ['var(--lime)', 'var(--sky)', 'var(--violet)', 'var(--amber)', 'var(--gold-hi)'][i % 5] }} />)}</div>
    <div className="lab-win-card glass" onClick={e => e.stopPropagation()}>
      <span className="lab-win-ic"><Icon name="trophy" size={40} /></span>
      <h2 className="h2">{p({ ar: 'أنهيت الـ Lab!', en: 'Lab complete!' })}</h2>
      <p className="muted">{p(lab.title)}</p>
      <div className="row" style={{ justifyContent: 'center' }}>
        {nextLab ? <LiquidButton color="lime" icon="play" label={p({ ar: 'الـ Lab التالي', en: 'Next lab' })} href={base + '-' + nextLab.id} /> : <LiquidButton color="lime" icon="check" label={p({ ar: 'العودة إلى الـ Labs', en: 'Back to labs' })} href={base} />}
        <button type="button" className="btn ghost" onClick={onClose}>{p({ ar: 'تابع التجربة', en: 'Keep exploring' })}</button>
      </div>
    </div>
  </div>
}
