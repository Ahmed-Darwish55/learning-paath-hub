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
import GisClient, { clientDone, clientStars } from './GisClient.jsx'
import { CLIENTS } from '../lib/gisClients.js'

export function useGisLabs() {
  const [labs, setLabs] = useState(null)
  useEffect(() => { loadJSON('gislabs.json').then(d => setLabs(d.labs)).catch(() => setLabs([])) }, [])
  return labs
}

export default function GisView({ store, route }) {
  const labs = useGisLabs()
  if (!labs) return <Loader label="GIS Lab" />
  const cl = route.lab?.startsWith('client-') && CLIENTS.find(c => 'client-' + c.id === route.lab)
  if (cl) return <GisClient key={cl.id} c={cl} store={store} />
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

const ROWS = t => DB[t].rows
const bboxOf = gs => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const g of gs) { const ps = g.t === 'Point' ? [g.c] : g.t === 'Circle' ? [[g.c[0] - g.r, g.c[1] - g.r], [g.c[0] + g.r, g.c[1] + g.r]] : g.c; for (const [x, y] of ps) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) } } return isFinite(a) ? [a, b, c, d] : null }
const FULL = { x: 0, y: 0, w: EXTENT.w, h: EXTENT.h }
const ATTR = { districts: ['population'], schools: ['students'], hospitals: ['beds'], roads: ['kind'] }

/** The town map. `mini` = a still thumbnail. Otherwise it is a live map: wheel / pinch / drag to zoom and pan,
    +/− and "whole town" buttons, it flies to every query result, and hovering a feature shows its row. */
export function TownMap({ result, layers, mini = false, onProbe, onPick }) {
  const { p } = useT()
  const svg = useRef(), wrap = useRef()
  const [vb, setVb] = useState(FULL)
  const vbRef = useRef(FULL); vbRef.current = vb
  const [tip, setTip] = useState(null) // { x, y, table, row }
  const hot = useMemo(() => { const m = {}; for (const r of result?.rows || []) for (const s of r.src) (m[s.table] ||= new Set()).add(s.id); return m }, [result])
  const all = result ? Object.fromEntries(Object.keys(DB).map(t => [t, result.tables.includes(t) && result.rows.length > 0])) : {}
  const extra = useMemo(() => (result?.rows || []).flatMap(r => r.geoms).filter(g => g.t === 'Circle' || (g.t === 'Point' && !Object.values(DB).some(t => t.rows.some(x => x.geom === g)))), [result])
  const isHot = (t, id) => !!hot[t]?.has(id)
  const dim = t => result && result.rows.length > 0 && all[t] && true
  const k = vb.w / EXTENT.w
  const fly = (to, dur = 0.9) => {
    if (reduce()) { setVb(to); return }
    const o = { ...vbRef.current }
    gsap.to(o, { ...to, duration: dur, ease: 'power3.inOut', onUpdate: () => setVb({ ...o }) })
  }
  useLayoutEffect(() => {
    if (!result || reduce() || mini) return
    const els = svg.current.querySelectorAll('.gm-hot, .gm-extra')
    if (els.length) gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power2.out', stagger: 0.04 })
  }, [result, mini])
  // fly to what the query returned (the whole town when it touches most of it)
  useEffect(() => {
    if (mini || !result) return
    const gs = [...Object.entries(hot).flatMap(([t, ids]) => ROWS(t).filter(r => ids.has(r.id) && t !== 'districts').map(r => r.geom)), ...extra]
    const dist = hot.districts ? ROWS('districts').filter(r => hot.districts.has(r.id)).map(r => r.geom) : []
    const bb = bboxOf(gs.length ? gs : dist)
    if (!bb) { fly(FULL); return }
    const pad = 90, ar = EXTENT.w / EXTENT.h
    let w = Math.max(bb[2] - bb[0] + pad * 2, 360), h = Math.max(bb[3] - bb[1] + pad * 2, 360 / ar)
    if (w / h > ar) h = w / ar; else w = h * ar
    if (w >= EXTENT.w * 0.85) { fly(FULL); return }
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2
    fly({ x: Math.min(Math.max(cx - w / 2, 0), EXTENT.w - w), y: Math.min(Math.max(cy - h / 2, 0), EXTENT.h - h), w, h })
  }, [result])
  const toMap = (cx, cy) => { const r = svg.current.getBoundingClientRect(), v = vbRef.current; return [v.x + ((cx - r.left) / r.width) * v.w, v.y + ((cy - r.top) / r.height) * v.h] }
  const zoomAt = (f, cx, cy) => {
    const v = vbRef.current, [mx, my] = toMap(cx, cy)
    const w = Math.min(EXTENT.w, Math.max(160, v.w * f)), h = w * EXTENT.h / EXTENT.w, s = w / v.w
    setVb({ x: Math.min(Math.max(mx - (mx - v.x) * s, 0), EXTENT.w - w), y: Math.min(Math.max(my - (my - v.y) * s, 0), EXTENT.h - h), w, h })
  }
  // wheel zoom needs a non-passive listener
  useEffect(() => {
    const el = svg.current; if (mini || !el) return
    const on = e => { e.preventDefault(); zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY) }
    el.addEventListener('wheel', on, { passive: false }); return () => el.removeEventListener('wheel', on)
  }, [mini])
  const ptrs = useRef(new Map()), drag = useRef(null)
  const down = e => {
    if (mini) return
    svg.current.setPointerCapture?.(e.pointerId); ptrs.current.set(e.pointerId, [e.clientX, e.clientY])
    drag.current = { moved: 0, d0: ptrs.current.size === 2 ? Math.hypot(...[...ptrs.current.values()].reduce((a, b) => [a[0] - b[0], a[1] - b[1]])) : 0 }
  }
  const move = e => {
    if (!mini) { const [x, y] = toMap(e.clientX, e.clientY); onProbe?.([Math.round(x), Math.round(y)]) }
    if (!ptrs.current.has(e.pointerId)) return
    const prev = ptrs.current.get(e.pointerId); ptrs.current.set(e.pointerId, [e.clientX, e.clientY])
    const r = svg.current.getBoundingClientRect(), v = vbRef.current
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (drag.current.d0) zoomAt(drag.current.d0 / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
      drag.current.d0 = d; drag.current.moved += 10; return
    }
    const dx = (e.clientX - prev[0]) * v.w / r.width, dy = (e.clientY - prev[1]) * v.h / r.height
    drag.current.moved += Math.abs(dx) + Math.abs(dy)
    if (v.w < EXTENT.w) setVb({ ...v, x: Math.min(Math.max(v.x - dx, 0), EXTENT.w - v.w), y: Math.min(Math.max(v.y - dy, 0), EXTENT.h - v.h) })
  }
  const up = e => { ptrs.current.delete(e.pointerId) }
  const over = e => {
    if (mini) return
    const g = e.target.closest?.('[data-t]'); if (!g) { setTip(null); return }
    const t = g.dataset.t, row = ROWS(t).find(r => r.id === +g.dataset.id); if (!row) return
    const wr = wrap.current.getBoundingClientRect()
    setTip({ x: e.clientX - wr.left, y: e.clientY - wr.top, table: t, row })
  }
  const pick = e => { const g = e.target.closest?.('[data-t]'); if (g && onPick && (drag.current?.moved || 0) < 6) onPick(g.dataset.t, ROWS(g.dataset.t).find(r => r.id === +g.dataset.id)) }
  const on = id => !layers || layers[id] !== false
  const map = <svg ref={svg} className={'gm' + (mini ? ' mini' : ' live') + (vb.w < EXTENT.w ? ' zoomed' : '')} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} direction="ltr" style={{ '--k': k }}
    onPointerDown={down} onPointerMove={e => { move(e); over(e) }} onPointerUp={up} onPointerCancel={up} onClick={pick} onPointerLeave={() => { onProbe?.(null); setTip(null) }} role="img" aria-label={p({ ar: 'خريطة المدينة', en: 'Town map' })}>
    <defs>
      <pattern id="gmGrid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" className="gm-grid" /></pattern>
      <filter id="gmGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    <rect width={EXTENT.w} height={EXTENT.h} rx="18" className="gm-bg" />
    <rect width={EXTENT.w} height={EXTENT.h} rx="18" fill="url(#gmGrid)" />
    {on('districts') && DB.districts.rows.map((d, i) => { const m = mid(d.geom); return <g key={d.id} data-t="districts" data-id={d.id} className={'gm-d d' + (i + 1) + (isHot('districts', d.id) ? ' gm-on' : dim('districts') ? ' gm-dim' : '')}>
      <polygon points={pts(d.geom.c)} />
      {!mini && <text x={DLBL[d.name]?.[0] ?? m[0]} y={DLBL[d.name]?.[1] ?? m[1]} className="gm-dl">{d.name}</text>}
    </g> })}
    {on('roads') && DB.roads.rows.map(r => <g key={r.id} data-t="roads" data-id={r.id} className={'gm-r ' + r.kind + (isHot('roads', r.id) ? ' gm-on' : dim('roads') ? ' gm-dim' : '')}>
      <polyline points={pts(r.geom.c)} className="gm-r-case" /><polyline points={pts(r.geom.c)} className="gm-r-line" pathLength="1" />
      {!mini && isHot('roads', r.id) && <text x={mid(r.geom)[0]} y={mid(r.geom)[1] - 14} className="gm-lbl">{r.name}</text>}
    </g>)}
    {extra.map((g, i) => g.t === 'Circle'
      ? <g key={'x' + i} className="gm-extra"><circle className="gm-buffer" cx={g.c[0]} cy={g.c[1]} r={g.r} /><circle className="gm-ripple" cx={g.c[0]} cy={g.c[1]} r={g.r} style={{ animationDelay: i * 0.25 + 's' }} /></g>
      : <g key={'x' + i} className="gm-extra gm-probe" transform={`translate(${g.c[0]} ${g.c[1]})`}><g className="gm-sc"><circle r="16" /><path d="M-24 0h48M0-24v48" /></g></g>)}
    {on('schools') && DB.schools.rows.map(s => <g key={s.id} data-t="schools" data-id={s.id} transform={`translate(${s.geom.c[0]} ${s.geom.c[1]})`} className={'gm-p school' + (isHot('schools', s.id) ? ' gm-on' : dim('schools') ? ' gm-dim' : '')}>
      <g className="gm-sc">{isHot('schools', s.id) && <circle r="26" className="gm-hot gm-halo" />}
      <circle r={mini ? 13 : 11} className="gm-dot" /><path d="M-5.5 1.5 0-3.5l5.5 5M-3.6 0v4.2h7.2V0" className="gm-glyph" />
      {!mini && <text y="-18" className="gm-lbl">{s.name}</text>}</g>
    </g>)}
    {on('hospitals') && DB.hospitals.rows.map(h => <g key={h.id} data-t="hospitals" data-id={h.id} transform={`translate(${h.geom.c[0]} ${h.geom.c[1]})`} className={'gm-p hospital' + (isHot('hospitals', h.id) ? ' gm-on' : dim('hospitals') ? ' gm-dim' : '')}>
      <g className="gm-sc">{isHot('hospitals', h.id) && <circle r="28" className="gm-hot gm-halo" />}
      <rect x={mini ? -13 : -11} y={mini ? -13 : -11} width={mini ? 26 : 22} height={mini ? 26 : 22} rx="7" className="gm-dot" /><path d="M0-5.5v11M-5.5 0h11" className="gm-glyph" />
      {!mini && <text y="-19" className="gm-lbl">{h.name}</text>}</g>
    </g>)}
    {!mini && <g className="gm-scale" transform={`translate(${vb.x + vb.w - 140 * k} ${vb.y + vb.h - 26 * k}) scale(${k})`}><path d="M0 0h100M0-5v10M100-5v10" /><text x="50" y="-9">{Math.round(100 * k)} m</text></g>}
  </svg>
  if (mini) return map
  const TN = { districts: p({ ar: 'حي', en: 'District' }), schools: p({ ar: 'مدرسة', en: 'School' }), hospitals: p({ ar: 'مستشفى', en: 'Hospital' }), roads: p({ ar: 'طريق', en: 'Road' }) }
  return <div ref={wrap} className="gm-wrap">
    {map}
    <div className="gm-zoom" role="group" aria-label={p({ ar: 'تكبير الخريطة', en: 'Map zoom' })}>
      <button type="button" onClick={() => { const r = svg.current.getBoundingClientRect(); zoomAt(1 / 1.5, r.left + r.width / 2, r.top + r.height / 2) }} aria-label={p({ ar: 'كبّر', en: 'Zoom in' })}>+</button>
      <button type="button" onClick={() => { const r = svg.current.getBoundingClientRect(); zoomAt(1.5, r.left + r.width / 2, r.top + r.height / 2) }} aria-label={p({ ar: 'صغّر', en: 'Zoom out' })}>−</button>
      <button type="button" onClick={() => fly(FULL, 0.6)} aria-label={p({ ar: 'المدينة كاملة', en: 'Whole town' })} title={p({ ar: 'المدينة كاملة', en: 'Whole town' })}><Icon name="map" size={15} /></button>
    </div>
    {tip && <div className="gm-tip" style={{ left: tip.x, top: tip.y }} dir="ltr">
      <small>{TN[tip.table]}</small><b>{tip.row.name}</b>
      <span>id {tip.row.id}{ATTR[tip.table].map(a => ` · ${a} ${tip.row[a].toLocaleString?.('en') ?? tip.row[a]}`)}</span>
    </div>}
  </div>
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
    <div className="cl-sec">
      <div className="sec-label">{p({ ar: 'طلبات العملاء', en: 'Client requests' })}</div>
      <p className="muted cl-lead">{p({ ar: 'عملاء حقيقيون في عملك: يطلبون بكلامهم، وأنت تجيب باستعلام على الخريطة الحية، ثم يردّون عليك.', en: 'Clients like the ones you will serve: they ask in their own words, you answer with a query on the live map, and they reply.' })}</p>
      <div className="grid cl-cards">{CLIENTS.map(c => { const d = clientDone(c, store.state); return <a key={c.id} href={'#gis-client-' + c.id} className={'card link cl-card tone-' + c.tone}>
        <span className={'cl-av tone-' + c.tone}><Icon name={c.icon} size={22} /></span>
        <span className="cl-ct"><b>{p(c.org)}</b><small>{p(c.who)}</small></span>
        <q>{p(c.steps[Math.min(d, c.steps.length - 1)].ask)}</q>
        <span className="cl-cf"><span className="chip sm">{d}/{c.steps.length} {p({ ar: 'طلبات', en: 'requests' })}</span><span className="cl-stars-n"><Icon name="trophy" size={13} />{clientStars(c, store.state)}/{c.steps.length * 3}</span></span>
      </a> })}</div>
    </div>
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
