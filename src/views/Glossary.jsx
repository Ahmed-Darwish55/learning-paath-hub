import { useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, CopyBtn } from '../components/ui.jsx'
import { LiquidSearch } from '../components/liquid/Liquid.jsx'

export default function Glossary({ data }) {
  const { t, p } = useT()
  const [q, setQ] = useState(''), [tab, setTab] = useState('terms')
  const f = q.trim().toLowerCase()
  const rows = (tab === 'terms' ? data.glossary.terms : data.glossary.commands).filter(x => !f || JSON.stringify(x).toLowerCase().includes(f))
  const link = id => id ? `#lesson-linux-${id}` : null
  return <div className="view">
    <h1 className="h1">{t('nav.glossary')}</h1>
    <div className="row"><div className="seg"><button aria-pressed={tab === 'terms'} onClick={() => setTab('terms')}>{t('terms')} ({data.glossary.terms.length})</button><button aria-pressed={tab === 'commands'} onClick={() => setTab('commands')}>{t('cmdSheet')} ({data.glossary.commands.length})</button></div></div>
    <div className="glossary-search"><LiquidSearch value={q} onChange={setQ} placeholder={t('search')} count={rows.length} countLabel={t('matches')} /></div>
    <Reveal k={tab} className="stack" style={{ gap: 8 }}>
      {rows.length === 0 && <p className="muted">{t('noResults')}</p>}
      {rows.slice(0, 200).map((x, i) => <div key={i} className="lrow" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.3fr) auto' }}>
        <code className="c" style={{ justifySelf: 'start', whiteSpace: 'normal' }}>{x.term || x.cmd}</code>
        <span>{p({ ar: x.ar, en: x.en })}</span>
        <span className="row" style={{ gap: 6 }}>{x.cmd && <CopyBtn className="btn sm ghost" text={x.cmd} />}{link(x.lesson) && <a href={link(x.lesson)} aria-label="lesson">›</a>}</span>
      </div>)}
    </Reveal>
  </div>
}
