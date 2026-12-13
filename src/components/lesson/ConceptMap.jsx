/* ConceptMap — every stop that has no picture of its own gets one, drawn from its own text.
 * The stop's body items ({t: label, d: one sentence}) become nodes:
 *   - steps / sequences  → a flow: node → node → node (numbered), arrows draw in order
 *   - anything else      → a hub: the stop's idea in the centre, its parts around it, joined by lines
 * Icons come from the words themselves (conceptIcon), so imported courses get visuals too.
 * Lines draw in and nodes pop when the map scrolls into view; reduced motion shows it still. */
import { useEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon, conceptIcon } from '../../icons/index.jsx'
import { Rich } from '../ui.jsx'

const SEQ = /(خطو|أولًا|أولا|ثانيًا|ثم |بعد ذلك|أخيرًا|بالترتيب|مراحل|المرحلة|step|first|then|next|finally|order|stage)/i
const plain = s => String(s || '').replace(/[`*_]/g, '')

/** Pull the drawable parts out of a stop: its items (or, failing that, its commands). */
export function mapParts(ch, p) {
  const blocks = ch.body ? p(ch.body) || [] : []
  const items = blocks.flatMap(b => (typeof b === 'string' ? [] : b.items || [])).filter(x => x && x.t)
  if (items.length >= 2) return { kind: SEQ.test(blocks.map(b => (typeof b === 'string' ? b : b.lead || '')).join(' ') + ' ' + items.map(x => x.t).join(' ')) || items.every(x => /^\s*\d/.test(x.t)) ? 'flow' : 'hub', items: items.slice(0, 6) }
  const cmds = (ch.cmds || []).filter(c => c.c)
  if (cmds.length >= 2) return { kind: 'flow', items: cmds.slice(0, 5).map(c => ({ t: c.c, d: p({ ar: c.ar, en: c.en }), code: true })) }
  return null
}

function useSeen(ref) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el || seen) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return seen
}

/* hub positions (percent of the box) for 2–6 parts around the centre */
const RING = {
  2: [[18, 50], [82, 50]],
  3: [[50, 12], [16, 78], [84, 78]],
  4: [[16, 22], [84, 22], [16, 78], [84, 78]],
  5: [[50, 10], [12, 40], [88, 40], [24, 88], [76, 88]],
  6: [[16, 16], [50, 8], [84, 16], [16, 84], [50, 92], [84, 84]],
}

export default function ConceptMap({ ch, title }) {
  const { p, lang } = useT()
  const box = useRef()
  const seen = useSeen(box)
  const parts = mapParts(ch, p)
  if (!parts) return null
  const rtl = lang === 'ar'
  const head = <figcaption className="cm-cap"><Icon name="sparkle" size={14} />{p({ ar: 'الفكرة في رسمة', en: 'The idea at a glance' })}</figcaption>
  if (parts.kind === 'flow') {
    return <figure ref={box} className={'cmap flow' + (seen ? ' in' : '')} style={{ '--n': parts.items.length }}>
      {head}
      <ol className="cm-flow">
        {parts.items.map((x, i) => <li key={i} className="cm-step" style={{ '--i': i }} title={plain(x.d)}>
          <span className="cm-node"><span className="cm-ic"><Icon name={conceptIcon(plain(x.t + ' ' + x.d))} size={20} /></span><span className="cm-no num">{i + 1}</span></span>
          <span className="cm-tx">{x.code ? <><code className="c ltr">{x.t}</code>{x.d && <small>{x.d}</small>}</> : <b><Rich text={x.t} /></b>}</span>
          {i < parts.items.length - 1 && <svg className="cm-arrow" viewBox="0 0 40 16" aria-hidden="true"><path d={rtl ? 'M38 8H4m6-6L4 8l6 6' : 'M2 8h34m-6-6 6 6-6 6'} /></svg>}
        </li>)}
      </ol>
    </figure>
  }
  const pos = RING[parts.items.length] || RING[6]
  return <figure ref={box} className={'cmap hub' + (seen ? ' in' : '')}>
    {head}
    <div className="cm-hub">
      <svg className="cm-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {parts.items.map((_, i) => { const [x, y] = pos[i]; const X = rtl ? 100 - x : x; return <path key={i} style={{ '--i': i }} d={`M50 50 Q ${(50 + X) / 2 + (y < 50 ? -6 : 6)} ${(50 + y) / 2} ${X} ${y}`} pathLength="1" /> })}
      </svg>
      <div className="cm-core"><span className="cm-ic big"><Icon name={conceptIcon(plain(title + ' ' + parts.items.map(x => x.t).join(' ')))} size={26} /></span><b>{title}</b></div>
      {parts.items.map((x, i) => { const [l, t] = pos[i]; return <div key={i} className="cm-sat" title={plain(x.d)} style={{ '--i': i, left: (rtl ? 100 - l : l) + '%', top: t + '%' }}>
        <span className="cm-ic"><Icon name={conceptIcon(plain(x.t + ' ' + x.d))} size={18} /></span>
        <span className="cm-tx"><b><Rich text={x.t} /></b></span>
      </div> })}
    </div>
    {/* phone: the same parts as a spine list (the radial layout needs width) */}
    <ul className="cm-list">{parts.items.map((x, i) => <li key={i} style={{ '--i': i }}><span className="cm-ic"><Icon name={conceptIcon(plain(x.t + ' ' + x.d))} size={18} /></span><span className="cm-tx"><b><Rich text={x.t} /></b></span></li>)}</ul>
  </figure>
}
