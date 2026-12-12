import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring, toast } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton, droplets } from '../components/liquid/Liquid.jsx'
import FeatureHero, { useTilt } from '../components/FeatureHero.jsx'
import { DB, EXTENT, query, checkTask, fmt, isGeom } from '../lib/gis.js'
import { reduce } from '../lib/motion.js'
import { loadJSON } from '../lib/data.js'
import Loader from '../components/Loader.jsx'
import { labProgress, LabWin } from './LabView.jsx'

export function useGisLabs() {
  const [labs, setLabs] = useState(null)
  useEffect(() => { loadJSON('gislabs.json').then(d => setLabs(d.labs)).catch(() => setLabs([])) }, [])
  return labs
}

export default function GisView({ store, route }) {
  const labs = useGisLabs()
  if (!labs) return <Loader label="GIS Lab" />
  const lab = route.lab && labs.find(l => l.id === route.lab)
  return lab ? <GisRoom key={lab.id} lab={lab} labs={labs} store={store} /> : <GisList labs={labs} store={store} />
}

/* ------------------------------------------------------------------ the map */
const LAYERS = [
  { id: 'districts', tone: 'violet', ar: 'الأحياء', en: 'Districts' },
  { id: 'roads', tone: 'amber', ar: 'الطرق', en: 'Roads' },
  { id: 'schools', tone: 'sky', ar: 'المدارس', en: 'Schools' },
  { id: 'hospitals', tone: 'rose', ar: 'المستشفيات', en: 'Hospitals' },
]
const DLBL = { Zahra: [130, 235], Nour: [650, 225], Salam: [120, 380], Wadi: [760, 625] } // label spots that stay clear of roads and points
const pts = c => c.map(p => p.join(',')).join(' ')
const mid = g => g.t === 'Point' ? g.c : [g.c.reduce((s, p) => s + p[0], 0) / g.c.length, g.c.reduce((s, p) => s + p[1], 0) / g.c.length]

export function TownMap({ result, layers, mini = false, onProbe }) {
  const svg = useRef()
  const hot = useMemo(() => { const m = {}; for (const r of result?.rows || []) for (const s of r.src) (m[s.table] ||= new Set()).add(s.id); return m }, [result])
  const all = result ? Object.fromEntries(Object.keys(DB).map(t => [t, result.tables.includes(t) && result.rows.length > 0])) : {}
  const extra = useMemo(() => (result?.rows || []).flatMap(r => r.geoms).filter(g => g.t === 'Circle' || (g.t === 'Point' && !Object.values(DB).some(t => t.rows.some(x => x.geom === g)))), [result])
  const isHot = (t, id) => !!hot[t]?.has(id)
  const dim = t => result && result.rows.length > 0 && all[t] && true
  useLayoutEffect(() => {
    if (!result || reduce() || mini) return
    const els = svg.current.querySelectorAll('.gm-hot, .gm-extra')
    if (els.length) gsap.fromTo(els, { scale: 0.6, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.55, ease: 'back.out(2.2)', stagger: 0.04 })
  }, [result, mini])
  const probe = e => {
    if (!onProbe) return
    const r = svg.current.getBoundingClientRect()
    onProbe([Math.round(((e.clientX - r.left) / r.width) * EXTENT.w), Math.round(((e.clientY - r.top) / r.height) * EXTENT.h)])
  }
  const on = id => !layers || layers[id] !== false
  return <svg ref={svg} className={'gm' + (mini ? ' mini' : '')} viewBox={`0 0 ${EXTENT.w} ${EXTENT.h}`} direction="ltr" onPointerMove={probe} onPointerLeave={() => onProbe?.(null)} role="img" aria-label="town map">
    <defs>
      <pattern id="gmGrid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" className="gm-grid" /></pattern>
      <filter id="gmGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    <rect width={EXTENT.w} height={EXTENT.h} rx="18" className="gm-bg" />
    <rect width={EXTENT.w} height={EXTENT.h} rx="18" fill="url(#gmGrid)" />
    {on('districts') && DB.districts.rows.map((d, i) => { const m = mid(d.geom); return <g key={d.id} className={'gm-d d' + (i + 1) + (isHot('districts', d.id) ? ' gm-on' : dim('districts') ? ' gm-dim' : '')}>
      <polygon points={pts(d.geom.c)} />
      {!mini && <text x={DLBL[d.name]?.[0] ?? m[0]} y={DLBL[d.name]?.[1] ?? m[1]} className="gm-dl">{d.name}</text>}
    </g> })}
    {on('roads') && DB.roads.rows.map(r => <g key={r.id} className={'gm-r ' + r.kind + (isHot('roads', r.id) ? ' gm-on' : dim('roads') ? ' gm-dim' : '')}>
      <polyline points={pts(r.geom.c)} className="gm-r-case" /><polyline points={pts(r.geom.c)} className="gm-r-line" />
      {!mini && isHot('roads', r.id) && <text x={mid(r.geom)[0]} y={mid(r.geom)[1] - 14} className="gm-lbl">{r.name}</text>}
    </g>)}
    {extra.map((g, i) => g.t === 'Circle'
      ? <circle key={'x' + i} className="gm-extra gm-buffer" cx={g.c[0]} cy={g.c[1]} r={g.r} />
      : <g key={'x' + i} className="gm-extra gm-probe" transform={`translate(${g.c[0]} ${g.c[1]})`}><circle r="16" /><path d="M-24 0h48M0-24v48" /></g>)}
    {on('schools') && DB.schools.rows.map(s => <g key={s.id} transform={`translate(${s.geom.c[0]} ${s.geom.c[1]})`} className={'gm-p school' + (isHot('schools', s.id) ? ' gm-on' : dim('schools') ? ' gm-dim' : '')}>
      {isHot('schools', s.id) && <circle r="26" className="gm-hot gm-halo" />}
      <circle r={mini ? 13 : 11} className="gm-dot" /><path d="M-5.5 1.5 0-3.5l5.5 5M-3.6 0v4.2h7.2V0" className="gm-glyph" />
      {!mini && <text y="-18" className="gm-lbl">{s.name}</text>}
    </g>)}
    {on('hospitals') && DB.hospitals.rows.map(h => <g key={h.id} transform={`translate(${h.geom.c[0]} ${h.geom.c[1]})`} className={'gm-p hospital' + (isHot('hospitals', h.id) ? ' gm-on' : dim('hospitals') ? ' gm-dim' : '')}>
      {isHot('hospitals', h.id) && <circle r="28" className="gm-hot gm-halo" />}
      <rect x={mini ? -13 : -11} y={mini ? -13 : -11} width={mini ? 26 : 22} height={mini ? 26 : 22} rx="7" className="gm-dot" /><path d="M0-5.5v11M-5.5 0h11" className="gm-glyph" />
      {!mini && <text y="-19" className="gm-lbl">{h.name}</text>}
    </g>)}
    {!mini && <g className="gm-scale" transform={`translate(${EXTENT.w - 140} ${EXTENT.h - 26})`}><path d="M0 0h100M0-5v10M100-5v10" /><text x="50" y="-9">100 m</text></g>}
  </svg>
}

/* ------------------------------------------------------------------ list */
function GisCard({ lab, state, p }) {
  const ref = useRef(); useTilt(ref, 8)
  const pr = labProgress(lab, state)
  return <a ref={ref} href={'#gis-' + lab.id} className={'card link lab-card tone-' + lab.tone}>
    <div className="lab-card-top"><span className={'lab-ic tone-' + lab.tone}><Icon name="map" size={26} /></span><Ring value={pr.ratio} size={54} stroke={5} label={`${pr.n}/${pr.total}`} /></div>
    <h3>{p(lab.title)}</h3>
    <p className="muted">{p(lab.story)}</p>
    <div className="gis-thumb" aria-hidden><TownMap mini /></div>
    <span className="row lab-meta"><span className="chip sm"><Icon name="clock" size={13} />{lab.minutes} {p({ ar: 'دقيقة', en: 'min' })}</span><span className="chip sm">{lab.tasks.length} {p({ ar: 'مهام', en: 'tasks' })}</span>{pr.ratio === 1 && <span className="chip sm ok"><Icon name="check" size={13} />{p({ ar: 'منجزة', en: 'Done' })}</span>}</span>
  </a>
}

function GisList({ labs, store }) {
  const { p } = useT()
  const total = labs.reduce((a, l) => a + l.tasks.length, 0), done = labs.reduce((a, l) => a + labProgress(l, store.state).n, 0)
  const next = labs.find(l => labProgress(l, store.state).ratio < 1) || labs[0]
  return <Reveal className="view">
    <FeatureHero art="lab" icon="map" eyebrow="GIS Lab" title={p({ ar: 'اسأل الخريطة بـ SQL، وشاهد الإجابة عليها', en: 'Ask the map in SQL and watch it answer' })}
      lead={p({ ar: 'مدينة صغيرة فيها أحياء وطرق ومدارس ومستشفيات. اكتب استعلام PostGIS، فتُضيء النتيجة على الخريطة.', en: 'A small town with districts, roads, schools and hospitals. Write a PostGIS query and the result lights up on the map.' })}
      badge={`${done}/${total}`}>
      {next && <LiquidButton color="lime" icon="play" label={p({ ar: 'ابدأ ', en: 'Start ' }) + p(next.title).split(':')[0]} href={'#gis-' + next.id} />}
    </FeatureHero>
    <div className="lab-explain">
      <span><b>{p({ ar: 'ماذا يحدث؟', en: 'How it works' })}</b></span>
      <span><i className="ldot lime" />{p({ ar: 'تكتب SELECT بدوال ST_.', en: 'Write a SELECT with ST_ functions.' })}</span>
      <span><i className="ldot sky" />{p({ ar: 'تظهر النتيجة في جدول وعلى الخريطة.', en: 'Results show in a table and on the map.' })}</span>
      <span><i className="ldot violet" />{p({ ar: 'تُحدَّد المهمة كمنجزة تلقائيًا عندما تصبح الإجابة صحيحة.', en: 'The task ticks itself when the answer is right.' })}</span>
    </div>
    <div className="grid lab-grid">{labs.map(l => <GisCard key={l.id} lab={l} state={store.state} p={p} />)}</div>
  </Reveal>
}

/* ------------------------------------------------------------------ room */
const SNIPS = ['ST_Within(a.geom, b.geom)', 'ST_Intersects(a.geom, b.geom)', 'ST_DWithin(geom, ST_MakePoint(300, 300), 300)', 'ST_Distance(a.geom, b.geom)', 'ST_Area(geom)', 'ST_Length(geom)', 'ST_Buffer(geom, 200)', 'count(*)', 'GROUP BY', 'ORDER BY', 'LIMIT 1']

function GisRoom({ lab, labs, store }) {
  const { p } = useT()
  const [sql, setSql] = useState(lab.start || 'SELECT * FROM schools')
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(null)
  const [hints, setHints] = useState({})
  const [layers, setLayers] = useState({})
  const [probe, setProbe] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const [runs, setRuns] = useState(0)
  const ta = useRef(), taskRefs = useRef({}), mapCard = useRef(), out = useRef()
  const doneMap = store.state.lab?.[lab.id]?.done || {}
  const n = lab.tasks.filter(t => doneMap[t.id]).length
  const idx = labs.findIndex(l => l.id === lab.id), nextLab = labs[idx + 1]

  const run = () => {
    setRuns(r => r + 1)
    let r
    try { r = query(sql) } catch (e) { setErr(e.message); setRes(null); if (!reduce() && out.current) gsap.fromTo(out.current, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); return }
    setErr(null); setRes(r)
    const newly = lab.tasks.filter(t => !doneMap[t.id] && checkTask(t, r))
    newly.forEach((t, i) => setTimeout(() => {
      store.labDone(lab.id, t.id)
      const el = taskRefs.current[t.id]
      if (el && !reduce()) { gsap.fromTo(el.querySelector('.lab-fill'), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power3.inOut' }); gsap.fromTo(el, { scale: 1 }, { scale: 1.035, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }); droplets(el, 'var(--lime)', 4) }
      toast(p({ ar: 'أحسنت! ', en: 'Nice! ' }) + p(t.title))
    }, i * 350))
    if (newly.length && lab.tasks.every(t => doneMap[t.id] || newly.includes(t))) setTimeout(() => setCelebrate(true), 900 + newly.length * 350)
  }
  const onKey = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run() } }
  const insert = s => {
    const el = ta.current; const a = el.selectionStart ?? sql.length, b = el.selectionEnd ?? sql.length
    const next = sql.slice(0, a) + s + sql.slice(b); setSql(next)
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = a + s.length })
  }
  const reset = () => { store.labReset(lab.id); setRes(null); setErr(null); setCelebrate(false); setSql(lab.start || '') }

  return <div className="view lab-room gis-room">
    <div className="lab-head">
      <a className="chip" href="#gis"><Icon name="chevron" size={14} className="back" />{p({ ar: 'كل الـ GIS Labs', en: 'All GIS labs' })}</a>
      <h1 className="h2">{p(lab.title)}</h1>
      <p className="muted">{p(lab.story)}</p>
    </div>
    <div className="gis-grid">
      <div className="gis-main">
        <div ref={mapCard} className="card gis-map">
          <div className="gis-bar">
            <div className="gis-layers" role="group" aria-label="layers">{LAYERS.map(l => <button key={l.id} type="button" className={'gis-layer tone-' + l.tone + (layers[l.id] === false ? ' off' : '')} aria-pressed={layers[l.id] !== false} onClick={() => setLayers(s => ({ ...s, [l.id]: s[l.id] === false }))}><i />{p(l)}</button>)}</div>
            <span className="gis-xy" dir="ltr">{probe ? `x ${probe[0]} · y ${probe[1]}` : p({ ar: 'حرّك الفأرة لرؤية الإحداثيات', en: 'Hover for coordinates' })}</span>
          </div>
          <TownMap result={res} layers={layers} onProbe={setProbe} />
        </div>
        <div className="card gis-sql">
          <div className="gis-sql-head"><span className="lab-live"><i />SQL</span><span className="muted gis-tip">{p({ ar: 'Ctrl + Enter للتشغيل', en: 'Ctrl + Enter to run' })}</span></div>
          <textarea ref={ta} dir="ltr" className="gis-ta" value={sql} onChange={e => setSql(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={Math.min(9, Math.max(4, sql.split('\n').length + 1))} aria-label="SQL" />
          <div className="gis-snips" dir="ltr">{SNIPS.map(s => <button key={s} type="button" onClick={() => insert(s)}>{s}</button>)}</div>
          <div className="row gis-run"><LiquidButton color="lime" icon="play" label={p({ ar: 'شغّل الاستعلام', en: 'Run query' })} onAction={run} revert={600} doneLabel={p({ ar: 'نُفّذ', en: 'Ran' })} />
            {res && <span className="chip sm ok" dir="ltr">{res.rows.length} rows · {res.ms} ms</span>}</div>
          <div ref={out} className="gis-out" aria-live="polite">
            {err && <div className="gis-err" dir="ltr"><Icon name="alert" size={16} /><span>{err}</span></div>}
            {res && (res.rows.length ? <div className="gis-table-wrap" dir="ltr"><table className="gis-table" key={runs}>
              <thead><tr>{res.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
              <tbody>{res.rows.slice(0, 40).map((r, i) => <tr key={i} style={{ animationDelay: Math.min(i, 12) * 30 + 'ms' }}>{r.values.map((v, j) => <td key={j} className={isGeom(v) ? 'g' : typeof v === 'number' ? 'n' : ''}>{fmt(v)}</td>)}</tr>)}</tbody>
            </table></div> : <p className="muted gis-none">{p({ ar: 'نُفّذ الاستعلام، لكن لا توجد صفوف.', en: 'The query ran, but returned no rows.' })}</p>)}
          </div>
        </div>
      </div>
      <aside className="gis-side">
        <div className="card lab-tasks">
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{p({ ar: 'المهام', en: 'Tasks' })}</b><Ring value={n / lab.tasks.length} size={56} stroke={5} label={`${n}/${lab.tasks.length}`} /></div>
          <ol className="lab-list">
            {lab.tasks.map((t, i) => { const ok = !!doneMap[t.id]; return <li key={t.id} ref={el => (taskRefs.current[t.id] = el)} className={'lab-task' + (ok ? ' ok' : '')}>
              <i className="lab-fill" aria-hidden style={ok ? { transform: 'scaleX(1)' } : undefined} />
              <span className="lab-n">{ok ? <Icon name="check" size={14} /> : i + 1}</span>
              <span className="lab-t"><b>{p(t.title)}</b>
                {hints[t.id] ? <><code className="lab-hint" dir="ltr">{t.hint.split('\n').map((h, j) => <span key={j}>{h}</span>)}</code><button type="button" className="lab-hint-btn" onClick={() => { setSql(t.hint); ta.current?.focus() }}><Icon name="copy" size={13} />{p({ ar: 'ضعه في المحرر', en: 'Put it in the editor' })}</button></>
                  : !ok && <button type="button" className="lab-hint-btn" onClick={() => setHints(h => ({ ...h, [t.id]: true }))}><Icon name="bulb" size={13} />{p({ ar: 'تلميح', en: 'Hint' })}</button>}
              </span>
            </li> })}
          </ol>
          <div className="row lab-foot"><LiquidButton size="sm" color="danger" icon="undo" hold={900} label={p({ ar: 'ابدأ من جديد (اضغط مطوّلًا)', en: 'Start over (hold)' })} doneLabel={p({ ar: 'مُنجزة', en: 'Reset' })} onAction={reset} revert={1400} /></div>
        </div>
        <div className="card gis-schema">
          <b>{p({ ar: 'الجداول', en: 'Tables' })}</b>
          {Object.entries(DB).map(([name, t]) => <button key={name} type="button" className="gis-tbl" dir="ltr" onClick={() => setSql(`SELECT * FROM ${name}`)}>
            <span className="gis-tn">{name}<small>{t.rows.length} rows · {t.geom}</small></span>
            <span className="gis-cols">{t.cols.map(c => <code key={c} className={c === 'geom' ? 'g' : ''}>{c}</code>)}</span>
          </button>)}
          <p className="muted gis-note">{p({ ar: 'الإحداثيات بالمتر. اضغط على جدول لرؤية بياناته.', en: 'Coordinates are in metres. Click a table to see its data.' })}</p>
        </div>
      </aside>
    </div>
    {celebrate && <LabWin lab={lab} p={p} nextLab={nextLab && { ...nextLab, id: nextLab.id }} onClose={() => setCelebrate(false)} gis />}
  </div>
}
