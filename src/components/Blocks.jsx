import { Rich } from './ui.jsx'
import { Icon, conceptIcon } from '../icons/index.jsx'
const BASE = import.meta.env.BASE_URL || './'

/** Renders a summary array: items are strings (short paragraphs) or {lead, items:[{t,d}]} definition lists. */
export function Blocks({ items = [] }) {
  return items.map((x, i) => {
    if (typeof x === 'string') return <p key={i}><Rich text={x} /></p>
    return <div key={i} className="defblock">
      {x.lead && <p className="deflead"><Rich text={x.lead} /></p>}
      <ul className="deflist">{(x.items || []).map((it, j) => { const ar = /[\u0600-\u06FF]/.test(it.t); return <li key={j}><Icon name={conceptIcon(it.t)} size={18} /><b className={ar ? 'ar' : ''}>{it.t}</b><span><Rich text={it.d} /></span></li> })}</ul>
    </div>
  })
}

/** Numbered procedure. steps: [{ar,en} | {text:{ar,en}, cmd?, img?, cap?:{ar,en}}] rendered as big numbered cards. */
export function Steps({ steps = [], p }) {
  return <ol className="steps">
    {steps.map((s, i) => {
      const txt = s.text ? p(s.text) : p(s)
      return <li key={i} className="pstep glass-2">
        <span className="step-n">{i + 1}</span>
        <div className="step-body">
          <p><Rich text={txt} /></p>
          {s.cmd && <code className="c block">{s.cmd}</code>}
          {s.img && <figure className="step-img"><a href={BASE + s.img} target="_blank" rel="noreferrer" title="open"><img src={BASE + s.img} alt={s.cap ? p(s.cap) : ''} loading="lazy" /></a>{s.cap && <figcaption>{p(s.cap)}</figcaption>}</figure>}
        </div>
      </li>
    })}
  </ol>
}

/** Real buttons that open official sites / downloads. links: [{label:{ar,en}|string, url, kind:'download'|'site'|'doc'}] */
export function Links({ links = [], p }) {
  const ic = { download: 'download', site: 'external', doc: 'book' }
  return <div className="links">
    {links.map((l, i) => <a key={i} className={'btn' + (l.kind === 'download' ? ' gold' : ' ghost')} href={l.url} target="_blank" rel="noreferrer noopener">
      <Icon name={ic[l.kind] || 'external'} size={18} /><span>{typeof l.label === 'string' ? l.label : p(l.label)}</span><small className="ltr">{l.url.replace(/^https?:\/\//, '').split('/')[0]}</small></a>)}
  </div>
}
