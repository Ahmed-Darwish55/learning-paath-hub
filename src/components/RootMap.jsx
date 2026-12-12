import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { loadJSON } from '../lib/data.js'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'
import { Rich } from './ui.jsx'
import Terminal from './Terminal.jsx'
import Loader from './Loader.jsx'

/* Interactive map of the Linux root folder (what `ls /` shows on Ubuntu 24.04).
   Data: public/data/rootfs.json. Visited folders are remembered in localStorage (learningHub.rootfs). */
const SEEN_KEY = 'learningHub.rootfs'
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {} } catch { return {} } }
const ORDER = ['conf', 'user', 'var', 'prog', 'boot', 'virt', 'spec']
const ALIAS = { lib64: 'lib' }

export default function RootMap({ compact = false, start = 'etc' }) {
  const { p } = useT()
  const [data, setData] = useState(null)
  const [sel, setSel] = useState(start)
  const [seen, setSeen] = useState(readSeen)
  const [merged, setMerged] = useState(false)
  const root = useRef(), panel = useRef()
  useEffect(() => { loadJSON('rootfs.json').then(setData).catch(() => setData({ dirs: [], ls: [], groups: {}, quiz: [] })) }, [])
  const byId = useMemo(() => Object.fromEntries((data?.dirs || []).map(d => [d.id, d])), [data])
  const groups = useMemo(() => ORDER.map(g => ({ g, dirs: (data?.dirs || []).filter(d => d.g === g) })).filter(x => x.dirs.length), [data])
  const cur = byId[sel]

  const pick = (id, scroll) => {
    const real = ALIAS[id] || id
    if (id.endsWith('.usr-is-merged')) { setMerged(true); sfx.ping(); return }
    if (!byId[real]) return
    setMerged(false); setSel(real); sfx.ping()
    setSeen(s => { const n = { ...s, [real]: 1 }; try { localStorage.setItem(SEEN_KEY, JSON.stringify(n)) } catch { /* private mode */ } return n })
    // phones: jump to the explanation under the tree; desktop: only when its top has scrolled out of view
    if (scroll && panel.current) setTimeout(() => {
      const el = panel.current; if (!el) return
      if (matchMedia('(max-width: 899px)').matches || el.getBoundingClientRect().top < 72) el.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' })
    }, 60)
  }

  // tree grows in once
  useEffect(() => {
    if (!data || !root.current || reduce()) return
    const ctx = gsap.context(() => {
      gsap.from('.rf-spine', { scaleY: 0, transformOrigin: '50% 0%', duration: 0.7, ease: 'power2.out' })
      gsap.from('.rf-node', { opacity: 0, x: (i, el) => (getComputedStyle(el).direction === 'rtl' ? 14 : -14), duration: 0.45, stagger: 0.025, ease: 'power2.out', clearProps: 'opacity,transform' })
    }, root)
    return () => ctx.revert()
  }, [data])
  // detail panel: blurred → sharp
  useEffect(() => {
    if (!panel.current || reduce()) return
    const kids = panel.current.querySelectorAll('.rf-sec, .rf-head')
    const tw = gsap.fromTo(kids, { opacity: 0, y: 12, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.42, stagger: 0.05, ease: 'power2.out', clearProps: 'filter,transform,opacity' })
    return () => tw.kill()
  }, [sel, merged])

  if (!data) return <Loader />
  const total = data.dirs.length, done = data.dirs.filter(d => seen[d.id]).length
  const lsTone = n => n.endsWith('.usr-is-merged') ? 'm' : n === 'swap.img' ? 'f' : (byId[ALIAS[n] || n]?.link || n === 'lib64') ? 'l' : 'd'

  return <div className={'rootmap' + (compact ? ' compact' : '')} ref={root}>
    {/* what you actually see */}
    <div className="terminal rf-ls" dir="ltr">
      <div className="term-head"><i style={{ background: '#ff5f57' }} /><i style={{ background: '#febc2e' }} /><i style={{ background: '#28c840' }} /><span>ahmed@testserv: ~</span></div>
      <div className="term-body">
        <div className="rf-cmd"><span className="ps">$</span> <code>ls /</code></div>
        <div className="rf-out">{data.ls.map(n => {
          const id = ALIAS[n] || n
          return <button key={n} type="button" className={'rf-tok t-' + lsTone(n) + (id === sel && !merged ? ' on' : '') + (seen[id] ? ' seen' : '')} onClick={() => pick(n, true)}>{n}</button>
        })}</div>
      </div>
    </div>
    <div className="rf-legend">
      <span><i className="t-d" />{p({ ar: 'فولدر', en: 'folder' })}</span>
      <span><i className="t-l" />{p({ ar: 'اختصار (link)', en: 'link' })}</span>
      <span><i className="t-f" />{p({ ar: 'ملف', en: 'file' })}</span>
      <span className="rf-prog"><b>{done}</b>/{total} {p({ ar: 'شفتهم', en: 'explored' })}<span className="rf-bar"><span style={{ width: (done / total) * 100 + '%' }} /></span></span>
    </div>

    <div className="rf-grid">
      {/* the tree */}
      <nav className="rf-tree card" aria-label={p({ ar: 'شجرة الـ root', en: 'root tree' })}>
        <div className="rf-root"><span className="rf-slash">/</span><span>{p({ ar: 'الـ root: بداية كل حاجة', en: 'root: where everything starts' })}</span></div>
        <div className="rf-branches">
          <span className="rf-spine" aria-hidden="true" />
          {groups.map(({ g, dirs }) => <div key={g} className={'rf-group g-' + g}>
            <div className="rf-glabel"><i />{p(data.groups[g])}</div>
            <ul>{dirs.map(d => <li key={d.id}>
              <button type="button" className={'rf-node' + (d.id === sel && !merged ? ' on' : '') + (seen[d.id] ? ' seen' : '')} onClick={() => pick(d.id, true)} aria-pressed={d.id === sel && !merged}>
                <span className="rf-ic"><Icon name={d.id === 'swap.img' ? 'file' : 'folder'} size={18} /></span>
                <code dir="ltr">{d.path}</code>
                <span className="rf-short">{p(d.short)}</span>
                {seen[d.id] && <Icon name="check" size={14} className="rf-tick" />}
              </button>
            </li>)}</ul>
          </div>)}
        </div>
      </nav>

      {/* details */}
      <article className={'rf-panel card g-' + (merged ? 'spec' : cur?.g)} ref={panel} aria-live="polite">
        {merged ? <>
          <div className="rf-head"><span className="rf-big" dir="ltr">*.usr-is-merged</span><span className="chip">{p(data.groups.spec)}</span></div>
          <div className="rf-sec"><p><Rich text={p(data.merged)} /></p></div>
        </> : cur && <>
          <div className="rf-head">
            <span className="rf-big" dir="ltr">{cur.path}</span>
            <span className="chip">{p(data.groups[cur.g])}</span>
            {cur.link && <span className="rf-link" dir="ltr">{cur.path} → /{cur.link}</span>}
          </div>
          <Sec ic="info" title={p({ ar: 'ده إيه؟', en: 'What is it?' })}><Bul items={p(cur.what)} /></Sec>
          {cur.has?.length > 0 && <Sec ic="folder" title={p({ ar: 'جوّاه إيه؟', en: 'What is inside?' })}>
            <ul className="rf-has">{cur.has.map(h => <li key={h.p}><code dir="ltr">{h.p}</code><span><Rich text={p(h)} /></span></li>)}</ul>
          </Sec>}
          <Sec ic="clock" title={p({ ar: 'امتى تتعامل معاه؟', en: 'When do you use it?' })}><Bul items={p(cur.when)} /></Sec>
          <Sec ic="terminal" title={p({ ar: 'جرّب بنفسك', en: 'Try it' })}>
            <Terminal key={cur.id} typing={false} title={`ahmed@testserv: ${cur.path}`} cmds={cur.try} />
          </Sec>
          {cur.warn && <div className="rf-sec jnote warn"><Icon name="warning" size={18} /><div><b>{p({ ar: 'خلّي بالك', en: 'Careful' })}</b><span><Rich text={p(cur.warn)} /></span></div></div>}
        </>}
      </article>
    </div>
    {!compact && data.quiz?.length > 0 && <WhereQuiz quiz={data.quiz} dirs={data.dirs} onPick={pick} />}
  </div>
}

function Sec({ ic, title, children }) {
  return <section className="rf-sec"><h4><Icon name={ic} size={16} />{title}</h4>{children}</section>
}
function Bul({ items }) { return <ul className="rf-bul">{items.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul> }

/* "Where would you look?" — a scenario, four folders, pick one. */
function WhereQuiz({ quiz, dirs, onPick }) {
  const { p } = useT()
  const [i, setI] = useState(0)
  const [ans, setAns] = useState(null)
  const [score, setScore] = useState(0)
  const box = useRef()
  const q = quiz[i % quiz.length]
  const opts = useMemo(() => {
    const pool = dirs.map(d => d.id).filter(x => x !== q.a && !['lost+found', 'swap.img', 'cdrom', 'sbin', 'lib'].includes(x))
    const seed = i * 7 + 3, others = []
    for (let k = 0; others.length < 3 && k < pool.length * 3; k++) { const c = pool[(seed + k * 5) % pool.length]; if (!others.includes(c)) others.push(c) }
    const all = [...others]; all.splice(i % 4, 0, q.a); return all
  }, [i])
  const choose = o => {
    if (ans) return
    setAns(o)
    if (o === q.a) { setScore(s => s + 1); sfx.chime() } else { sfx.thud(); if (box.current && !reduce()) gsap.fromTo(box.current, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' }) }
  }
  const next = () => { setAns(null); setI(n => n + 1); if (box.current && !reduce()) gsap.from(box.current.querySelector('.rf-q'), { opacity: 0, y: 10, duration: 0.35 }) }
  return <section className="rf-quiz card" ref={box}>
    <div className="rf-qhead"><Icon name="search" size={18} /><b>{p({ ar: 'تدوّر فين؟', en: 'Where would you look?' })}</b><span className="chip">{score} / {i + (ans ? 1 : 0)}</span></div>
    <p className="rf-q">{p(q.q)}</p>
    <div className="rf-opts">{opts.map(o => <button key={o} type="button" dir="ltr" className={'rf-opt' + (ans ? o === q.a ? ' ok' : o === ans ? ' bad' : ' dim' : '')} onClick={() => choose(o)}>/{o}</button>)}</div>
    {ans && <div className={'rf-why ' + (ans === q.a ? 'ok' : 'bad')}>
      <b>{ans === q.a ? p({ ar: 'صح', en: 'Right' }) : p({ ar: 'لأ، الإجابة', en: 'No, it is' })}</b> {ans !== q.a && <code dir="ltr">/{q.a}</code>}
      <span><Rich text={p(q.why)} /></span>
      <div className="rf-acts">
        <button type="button" className="btn ghost" onClick={() => onPick(q.a, true)}>{p({ ar: 'افتح شرحه', en: 'Open its card' })}</button>
        <button type="button" className="btn" onClick={next}>{p({ ar: 'السؤال اللي بعده', en: 'Next question' })}</button>
      </div>
    </div>}
  </section>
}
