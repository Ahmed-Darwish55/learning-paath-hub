import { useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, CopyBtn, toast, Callout, Notice } from '../components/ui.jsx'

export default function Settings({ store }) {
  const { t, lang } = useT()
  const [imp, setImp] = useState(''), [ask, setAsk] = useState(false)
  const theme = document.documentElement.dataset.theme
  const exp = JSON.stringify(store.state, null, 1)
  const doImport = () => { try { const o = JSON.parse(imp); if (!o || typeof o.done !== 'object') throw 0; store.replace(o); setImp(''); toast(t('imported')) } catch { toast(t('badJson')) } }
  return <Reveal className="view">
    <h1 className="h1">{t('nav.settings')}</h1>
    <section className="card"><div className="row"><b>{t('language')}</b><div className="seg"><button aria-pressed={lang === 'ar'} onClick={() => store.set('lang', 'ar')}>عربي</button><button aria-pressed={lang === 'en'} onClick={() => store.set('lang', 'en')}>English</button></div>
      <b>{t('theme')}</b><div className="seg"><button aria-pressed={theme === 'light'} onClick={() => store.set('theme', 'light')}>{t('light')}</button><button aria-pressed={theme === 'dark'} onClick={() => store.set('theme', 'dark')}>{t('dark')}</button></div></div></section>
    <section className="card"><div className="row" style={{ justifyContent: 'space-between' }}><h2 className="h2">{t('export')}</h2><CopyBtn className="btn sm" text={exp} /></div><p className="muted">{t('exportHint')}</p><textarea readOnly rows={6} value={exp} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 13 }} /></section>
    <section className="card"><h2 className="h2">{t('import')}</h2><textarea rows={4} value={imp} onChange={e => setImp(e.target.value)} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 13 }} /><button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={!imp.trim()} onClick={doImport}>{t('importBtn')}</button></section>
    <section className="card"><h2 className="h2">{t('reset')}</h2>
      {!ask ? <button className="btn danger sm" style={{ alignSelf: 'flex-start' }} onClick={() => setAsk(true)}>{t('reset')}</button>
        : <Callout kind="bad" title={t('resetSure')}><div className="row" style={{ marginTop: 8 }}><button className="btn danger sm" onClick={() => { store.reset(); setAsk(false) }}>{t('yes')}</button><button className="btn ghost sm" onClick={() => setAsk(false)}>{t('cancel')}</button></div></Callout>}
    </section>
    <Notice id="datanote" kind="info" title="JSON">{t('dataNote')}</Notice>
  </Reveal>
}
