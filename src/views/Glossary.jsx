import { isContour } from '../components/contour/Topo.jsx'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { CopyBtn } from '../components/ui.jsx'
import Seg from '../components/Seg.jsx'
import { lessonsOf } from '../lib/data.js'
import { reduce } from '../lib/motion.js'
import '../styles/glossary.css'

/* number roll for the results count */
function RollNum({ n }) {
  const ref = useRef(), prev = useRef(n)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (reduce() || prev.current === n) { el.textContent = n; prev.current = n; return }
    const o = { v: prev.current }
    gsap.to(o, { v: n, duration: 0.45, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) } })
    gsap.fromTo(el, { y: 6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)', clearProps: 'transform,opacity' })
    prev.current = n
  }, [n])
  return <b ref={ref} className="num">{n}</b>
}

function GlossSearch({ value, onChange, count, placeholder, countLabel }) {
  const inp = useRef()
  useEffect(() => {
    const k = e => { if (e.key === '/' && !/input|textarea/i.test(document.activeElement?.tagName)) { e.preventDefault(); inp.current?.focus() } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  return <label className="gl-search">
    <Icon name="search" size={18} />
    <input ref={inp} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    <span className="gl-count"><RollNum n={count} /><span>{countLabel}</span></span>
    {value ? <button type="button" className="gl-x" onClick={() => onChange('')} aria-label="clear"><Icon name="close" size={12} /></button> : <kbd>/</kbd>}
  </label>
}

const letterOf = s => { const c = (s || '').trim().replace(/^[-<[]+/, '').charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#' }

export default function Glossary({ data }) {
  const { t, p } = useT()
  const [q, setQ] = useState(''), [tab, setTab] = useState('terms')
  const f = q.trim().toLowerCase()
  const lessonMap = useMemo(() => { const m = {}; const c = data.courses?.linux; if (c) lessonsOf(c).forEach(l => { m[l.id] = l }); return m }, [data])
  const rows = (tab === 'terms' ? data.glossary.terms : data.glossary.commands).filter(x => !f || JSON.stringify(x).toLowerCase().includes(f))
  const groups = useMemo(() => {
    const g = []; let last = null
    rows.slice(0, 200).forEach(x => { const L = letterOf(x.term || x.cmd); if (L !== last) { g.push({ L, items: [] }); last = L } g[g.length - 1].items.push(x) })
    return g
  }, [rows])
  const list = useRef()
  useLayoutEffect(() => {
    const el = list.current; if (!el || reduce()) return
    const items = [...el.querySelectorAll('.gl-item')].slice(0, 40)
    const tw = gsap.fromTo(items, { opacity: 0, y: 10, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, stagger: 0.03, ease: 'power3.out', clearProps: 'filter,transform,opacity' })
    const line = el.querySelector('.gl-line')
    if (line) gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 0.9, ease: 'power3.out', transformOrigin: '50% 0' })
    return () => tw.kill()
  }, [tab, f])
  const ct = isContour()
  const tools = <div className="gl-tools">
      <Seg value={tab} onChange={setTab} items={[{ id: 'terms', label: t('terms'), count: data.glossary.terms.length }, { id: 'commands', label: t('cmdSheet'), count: data.glossary.commands.length }]} />
      <GlossSearch value={q} onChange={setQ} placeholder={t('search')} count={rows.length} countLabel={t('matches')} />
    </div>
  const jump = L => { const el = list.current?.querySelector(`[data-letter="${L}"]`); if (el) el.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' }) }
  return <div className="view gl-view">
    <header className="page-hero glass"><h1 className="h1">{t('nav.glossary')}</h1><p className="lead">{p({ ar: 'معنى كل مصطلح وكل أمر في المسار، مع مثال.', en: 'Every term and command in the path, with an example.' })}</p>{ct && tools}</header>
    {!ct && tools}
    <div className="gl-body">
    {ct && groups.length > 1 && <nav className="ct-gl-index" aria-label={p({ ar: 'الحروف', en: 'Letters' })}>{[...new Set(groups.map(g => g.L))].map(L => <button key={L} type="button" onClick={() => jump(L)}>{L}</button>)}</nav>}
    <div ref={list} className="gl-timeline" key={tab}>
      <i className="gl-line" aria-hidden />
      {rows.length === 0 && <p className="muted gl-empty">{t('noResults')}</p>}
      {groups.map(g => <section key={g.L} className="gl-group" data-letter={g.L}>
        <span className="gl-letter" aria-hidden><span>{g.L}</span></span>
        {g.items.map((x, i) => {
          const L = x.lesson && lessonMap[x.lesson]
          const isCmd = !!x.cmd
          return <article key={i} className={'gl-item' + (x.lesson ? ' linked' : '')}>
            <i className="gl-dot" aria-hidden />
            <div className="gl-card glass-2">
              <div className="gl-head">
                <span className="gl-term" dir="ltr">{isCmd ? x.cmd : x.term}</span>
                {L && <span className="gl-tag"><Icon name="lesson" size={12} />{p(L.section.title)}</span>}
              </div>
              <p className="gl-desc">{p({ ar: x.ar, en: x.en })}</p>
              <div className="gl-foot">
                {isCmd && <code className="gl-code" dir="ltr">{x.cmd}</code>}
                {isCmd && <CopyBtn text={x.cmd} />}
                {x.lesson && <a className="gl-open" href={`#lesson-linux-${x.lesson}`}><Icon name="play" size={13} />{p({ ar: 'افتح الدرس', en: 'Open lesson' })}<Icon name="chevron" size={12} className="gl-chev" /></a>}
              </div>
            </div>
          </article>
        })}
      </section>)}
    </div>
    </div>
  </div>
}
