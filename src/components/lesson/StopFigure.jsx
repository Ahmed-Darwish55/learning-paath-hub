/* StopFigure — the hand-made diagram of ONE lesson stop (chapter.fig in the course JSON).
 *
 * Every figure is written for its stop from the lesson content, never generated from labels:
 * if a stop has no idea worth drawing it has no `fig`, and nothing is shown.
 *
 * Types (all laid out with flex/grid, so connectors always touch their nodes and nothing overlaps):
 *   flow      ordered steps joined by arrows (optional label on each arrow: `via`)
 *   routes    two or more labelled flows, one per row (good path vs bad path, && vs |)
 *   compare   side-by-side cards; with `keys`, every card answers the same questions
 *   matrix    a real table: rows × columns, cells y / n / ~ / text
 *   layers    stacked plates (top → bottom), e.g. apps / shell / kernel / hardware
 *   ladder    numbered rungs (runlevels 0–6, chmod 7/6/5/4/0, cd .. levels)
 *   anatomy   a command (or line) split into numbered parts, with a legend below
 *   tree      a hierarchy with elbow connectors (folders, Debian → Ubuntu → …)
 *   timeline  dated points on a rail
 *   decide    a question that forks into outcomes
 *   bars      relative sizes (qualitative values 0–100)
 *   disks     data blocks spread over disks (RAID 0 / 1 / 10), a failed disk can be marked
 * Every figure can carry `cap`: the one-line takeaway shown under the drawing (and read by screen readers).
 * Text fields are {ar, en} or plain strings; `c` fields are code and always render left-to-right. */
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'

function useSeen(ref) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el || seen) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect() } }, { threshold: 0.2 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return seen
}

const toneCls = t => (t ? ' t-' + t : '')

/** a node: optional icon, title, code, one-line detail */
function Node({ n, p, i = 0, cls = '' }) {
  if (!n) return null
  return <span className={'sf-node' + toneCls(n.tone) + cls} style={{ '--i': i }}>
    {n.ic && <span className="sf-ic" aria-hidden="true"><Icon name={n.ic} size={18} /></span>}
    <span className="sf-tx">
      {n.t && <b>{p(n.t)}</b>}
      {n.c && <code className="sf-c" dir="ltr">{n.c}</code>}
      {n.d && <small>{p(n.d)}</small>}
    </span>
    {n.tag && <em className="sf-tag">{p(n.tag)}</em>}
  </span>
}

function Arrow({ via, p, i, tone }) {
  const label = via ? p(via) : ''
  return <span className={'sf-link' + toneCls(tone)} style={{ '--i': i }} aria-hidden={label ? undefined : 'true'}>
    <svg className="sf-arw" viewBox="0 0 48 14" preserveAspectRatio="none" aria-hidden="true"><path d="M1 7H45" /><path className="hd" d="M39 1.5 46 7l-7 5.5" /></svg>
    {label && <em>{label}</em>}
  </span>
}

function Flow({ steps, via, p, long }) {
  const labelled = (via || []).some(v => v && p(v))
  return <ol className={'sf-flow' + (long ? ' long' : steps.length <= 3 && !labelled && !steps.some(x => (x.c || '').length > 16) ? ' short' : '')} style={{ '--n': steps.length }}>
    {steps.map((s, k) => <li key={k} className="sf-fi">
      <Node n={s} p={p} i={k * 2} />
      {k < steps.length - 1 && <Arrow via={via?.[k]} p={p} i={k * 2 + 1} tone={s.linkTone} />}
    </li>)}
  </ol>
}

const Mark = ({ v, p }) => {
  if (v === 'y') return <span className="sf-yes"><Icon name="check" size={16} /><span className="sr-only">{p({ ar: 'نعم', en: 'yes' })}</span></span>
  if (v === 'n') return <span className="sf-no"><Icon name="close" size={14} /><span className="sr-only">{p({ ar: 'لا', en: 'no' })}</span></span>
  if (v === '~') return <span className="sf-part">{p({ ar: 'جزئيًا', en: 'partly' })}</span>
  if (v && typeof v === 'object' && v.c) return <code className="sf-c" dir="ltr">{v.c}</code>
  return <span>{p(v)}</span>
}

function Body({ f, p }) {
  switch (f.type) {
    case 'flow': return <Flow steps={f.steps} via={f.via} p={p} long={f.steps.length > 4 || f.vertical} />
    case 'routes': return <div className="sf-routes">{f.rows.map((r, k) => <div key={k} className={'sf-route' + toneCls(r.tone)} style={{ '--i': k * 3 }}>
      <span className="sf-rh">{r.tone === 'bad' ? <Icon name="close" size={13} /> : r.tone === 'hi' ? <Icon name="check" size={13} /> : null}{p(r.h)}</span>
      <Flow steps={r.steps} via={r.via} p={p} />
    </div>)}</div>
    case 'compare': return <div className={'sf-compare n' + f.cols.length} style={{ '--n': f.cols.length }}>{f.cols.map((c, k) => <section key={k} className={'sf-col' + toneCls(c.tone)} style={{ '--i': k }}>
      <header>{c.ic && <span className="sf-ic" aria-hidden="true"><Icon name={c.ic} size={18} /></span>}<span className="sf-tx">{c.h && <b>{p(c.h)}</b>}{c.c && <code className="sf-c" dir="ltr">{c.c}</code>}</span>{c.tag && <em className="sf-tag">{p(c.tag)}</em>}</header>
      <dl>{c.rows.map((r, j) => <div key={j} className="sf-row">{f.keys && <dt>{p(f.keys[j])}</dt>}<dd>{r && typeof r === 'object' && r.c ? <code className="sf-c" dir="ltr">{r.c}</code> : p(r)}</dd></div>)}</dl>
    </section>)}</div>
    case 'matrix': return <div className="sf-mx-wrap"><table className="sf-mx">
      <thead><tr><th aria-hidden={f.corner ? undefined : 'true'}>{f.corner ? p(f.corner) : ''}</th>{f.cols.map((c, k) => <th key={k} scope="col">{p(c)}</th>)}</tr></thead>
      <tbody>{f.rows.map((r, k) => <tr key={k} className={toneCls(r.tone)} style={{ '--i': k }}>
        <th scope="row">{r.c ? <code className="sf-c" dir="ltr">{r.c}</code> : null}{r.h && <span>{p(r.h)}</span>}</th>
        {r.v.map((v, j) => <td key={j}><Mark v={v} p={p} /></td>)}
      </tr>)}</tbody>
    </table></div>
    case 'layers': return <div className="sf-layers">
      {f.top && <span className="sf-axis top">{p(f.top)}</span>}
      <ol>{f.items.map((x, k) => <li key={k} className={'sf-plate' + toneCls(x.tone)} style={{ '--i': k, '--k': k, '--n': f.items.length }}>
        <span className="sf-tx">{x.t && <b>{p(x.t)}</b>}{x.c && <code className="sf-c" dir="ltr">{x.c}</code>}</span>
        {x.parts ? <span className="sf-parts">{x.parts.map((q, j) => <span key={j} className={'sf-chip' + toneCls(q.tone)}>{q.c ? <code dir="ltr">{q.c}</code> : p(q.t)}</span>)}</span> : x.d && <small>{p(x.d)}</small>}
      </li>)}</ol>
      {f.bottom && <span className="sf-axis bottom">{p(f.bottom)}</span>}
    </div>
    case 'ladder': return <ol className="sf-ladder" style={{ '--kw': Math.max(44, 14 + Math.max(...f.items.map(x => String(p(x.k) || '').length)) * 9.5) + 'px' }}>{f.items.map((x, k) => <li key={k} className={'sf-rung' + toneCls(x.tone)} style={{ '--i': k }}>
      <span className="sf-k" dir={typeof x.k === 'string' ? 'ltr' : undefined}>{p(x.k)}</span>
      <span className="sf-tx">{x.t && <b>{p(x.t)}</b>}{x.c && <code className="sf-c" dir="ltr">{x.c}</code>}{x.d && <small>{p(x.d)}</small>}</span>
      {x.tag && <em className="sf-tag">{p(x.tag)}</em>}
    </li>)}</ol>
    case 'anatomy': return <Anatomy f={f} p={p} />
    case 'tree': return <ul className="sf-tree"><TreeNode n={f.root} p={p} d={0} /></ul>
    case 'timeline': return <ol className="sf-time" style={{ '--n': f.items.length }}>{f.items.map((x, k) => <li key={k} className={toneCls(x.tone)} style={{ '--i': k }}>
      <span className="sf-dot" aria-hidden="true" /><span className="sf-when" dir={typeof x.k === 'string' ? 'ltr' : undefined}>{p(x.k)}</span>
      <span className="sf-tx">{x.t && <b>{p(x.t)}</b>}{x.c && <code className="sf-c" dir="ltr">{x.c}</code>}{x.d && <small>{p(x.d)}</small>}</span>
    </li>)}</ol>
    case 'decide': return <div className="sf-decide">
      <Node n={{ ...f.q, ic: f.q.ic || 'info' }} p={p} cls=" sf-qn" />
      <ul className="sf-forks" style={{ '--n': f.out.length }}>{f.out.map((o, k) => <li key={k} style={{ '--i': k + 1 }}>
        <span className="sf-if">{p(o.if)}</span>
        <Node n={o} p={p} i={k + 1} />
      </li>)}</ul>
    </div>
    case 'bars': return <ul className="sf-bars">{f.items.map((x, k) => <li key={k} className={toneCls(x.tone)} style={{ '--i': k, '--v': (x.v || 0) / 100 }}>
      <span className="sf-tx"><b>{p(x.t)}</b>{x.d && <small>{p(x.d)}</small>}</span>
      <span className="sf-track" aria-hidden="true"><i /></span>
      <span className="sf-val">{p(x.val)}</span>
    </li>)}</ul>
    case 'disks': return <Disks f={f} p={p} />
    default: return null
  }
}

function TreeNode({ n, p, d }) {
  return <li style={{ '--i': d }}>
    <Node n={n} p={p} i={d} />
    {n.kids?.length > 0 && <ul>{n.kids.map((k, j) => <TreeNode key={j} n={k} p={p} d={d + 1 + j * 0.5} />)}</ul>}
  </li>
}

/** a command line split into numbered parts; tap a part or its legend row to light the pair */
function Anatomy({ f, p }) {
  const [on, setOn] = useState(-1)
  let n = 0
  const nums = f.parts.map(x => (x.t ? ++n : 0))
  return <div className="sf-anat">
    <div className="sf-cmd" dir="ltr">{f.prompt && (/→\s*$/.test(f.prompt) ? <span className="sf-src">{f.prompt.replace(/\s*→\s*$/, '')}</span> : <span className="sf-pr">{f.prompt}</span>)}{f.parts.map((x, k) => <span key={k} className={'sf-tok' + (x.t ? ' has' : '') + (on === k ? ' on' : '') + toneCls(x.tone)} style={{ '--i': k, '--h': nums[k] % 2 }} onMouseEnter={() => x.t && setOn(k)} onMouseLeave={() => setOn(-1)} onClick={() => x.t && setOn(on === k ? -1 : k)}>
      {k > 0 && (x.join ? <wbr /> : <span className="sp"> </span>)}<span className={'tk' + (x.x.length > 22 ? ' wrap' : '')}>{x.x}{nums[k] > 0 && <sup className="num">{nums[k]}</sup>}</span>
    </span>)}</div>
    <ol className="sf-legend">{f.parts.map((x, k) => x.t && <li key={k} className={(on === k ? 'on' : '') + (x.x.length > 22 ? ' wide' : x.x.length > 12 ? ' mid' : '') + toneCls(x.tone)} style={{ '--i': k }} onMouseEnter={() => setOn(k)} onMouseLeave={() => setOn(-1)} onClick={() => setOn(on === k ? -1 : k)}>
      <span className="num sf-n">{nums[k]}</span><code className="sf-c" dir="ltr">{x.x}</code><span className="sf-tx"><b>{p(x.t)}</b>{x.d && <small>{p(x.d)}</small>}</span>
    </li>)}</ol>
  </div>
}

/** blocks of a file spread over disks: stripe (RAID 0), mirror (RAID 1), or groups of mirrors (RAID 10) */
function Disks({ f, p }) {
  const tone = b => ' c' + Math.max(0, (f.file || []).indexOf(b)) % 3
  return <div className="sf-disks">
    {f.file && <div className="sf-file"><span className="sf-fl">{p(f.fileLabel || { ar: 'الملف', en: 'The file' })}</span><span className="sf-blocks">{f.file.map((b, k) => <span key={k} className={'sf-blk' + tone(b)} style={{ '--i': k }}>{b}</span>)}</span></div>}
    {f.file && <span className="sf-down" aria-hidden="true"><svg viewBox="0 0 14 26"><path d="M7 1v21" /><path className="hd" d="M1.5 17 7 24l5.5-7" /></svg></span>}
    <div className="sf-groups">{f.groups.map((g, gi) => <div key={gi} className="sf-group">
      {g.h && <span className="sf-gh">{p(g.h)}</span>}
      <div className="sf-drives">{g.disks.map((d, k) => <div key={k} className={'sf-disk' + (d.fail ? ' fail' : '')} style={{ '--i': gi * 2 + k }}>
        <span className="sf-top" aria-hidden="true" />
        <span className="sf-dn" dir="ltr">{d.name}</span>
        <span className="sf-blocks v">{d.blocks.map((b, j) => <span key={j} className={'sf-blk' + tone(b)}>{b}</span>)}</span>
        {d.fail && <span className="sf-fail"><Icon name="close" size={13} />{p({ ar: 'تعطّل', en: 'failed' })}</span>}
        {d.size && <small className="sf-size" dir="ltr">{d.size}</small>}
      </div>)}</div>
    </div>)}</div>
    {f.total && <p className="sf-total"><b>{p(f.total)}</b></p>}
  </div>
}

export default function StopFigure({ fig }) {
  const { p } = useT()
  const box = useRef()
  const seen = useSeen(box)
  if (!fig || !fig.type) return null
  return <figure ref={box} className={'sf is-' + fig.type + (seen ? ' in' : '')} aria-label={fig.cap ? p(fig.cap) : p({ ar: 'رسم توضيحي', en: 'Diagram' })}>
    <figcaption className="sf-head"><Icon name="sparkle" size={14} />{fig.title ? p(fig.title) : p({ ar: 'الفكرة في رسمة', en: 'The idea at a glance' })}</figcaption>
    <div className="sf-body"><Body f={fig} p={p} /></div>
    {fig.cap && <p className="sf-cap"><Icon name="bulb" size={16} /><span>{p(fig.cap)}</span></p>}
  </figure>
}
