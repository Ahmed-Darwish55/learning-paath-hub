import { useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, CopyBtn, toast, Notice } from '../components/ui.jsx'
import { LiquidToggle, LiquidButton } from '../components/liquid/Liquid.jsx'
import { applyTheme } from '../components/shell/ThemeToggle.jsx'

export default function Settings({ store }) {
  const { t, lang } = useT()
  const [imp, setImp] = useState('')
  const theme = document.documentElement.dataset.theme
  const exp = JSON.stringify(store.state, null, 1)
  const doImport = () => { try { const o = JSON.parse(imp); if (!o || typeof o.done !== 'object') throw 0; store.replace(o); setImp(''); toast(t('imported')) } catch { toast(t('badJson')) } }
  return <Reveal className="view">
    <h1 className="h1">{t('nav.settings')}</h1>
    <section className="card"><div className="row settings-row">
      <div className="stack" style={{ gap: 8 }}><b>{t('language')}</b><div className="seg"><button aria-pressed={lang === 'ar'} onClick={() => store.set('lang', 'ar')}>عربي</button><button aria-pressed={lang === 'en'} onClick={() => store.set('lang', 'en')}>English</button></div></div>
      <div className="stack" style={{ gap: 8 }}><b>{t('theme')}</b><LiquidToggle size="lg" on={theme === 'dark'} labelOff={t('solar')} labelOn={t('lunar')} onChange={(next, btn) => applyTheme(next ? 'dark' : 'light', btn, store)} /></div>
    </div></section>
    <section className="card"><div className="row" style={{ justifyContent: 'space-between' }}><h2 className="h2">{t('export')}</h2><CopyBtn className="btn sm" text={exp} /></div><p className="muted">{t('exportHint')}</p><textarea readOnly rows={6} value={exp} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 13 }} /></section>
    <section className="card"><h2 className="h2">{t('import')}</h2><textarea rows={4} value={imp} onChange={e => setImp(e.target.value)} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 13 }} /><div style={{ alignSelf: 'flex-start' }}><LiquidButton size="sm" color="info" icon="download" label={t('importBtn')} disabled={!imp.trim()} onAction={doImport} revert={1200} /></div></section>
    <section className="card"><h2 className="h2">{t('reset')}</h2><p className="muted">{t('resetSure')}</p>
      <div style={{ alignSelf: 'flex-start' }}><LiquidButton color="danger" icon="warning" hold={1300} label={t('holdToReset')} doneLabel={t('resetDone')} onAction={() => store.reset()} revert={1800} /></div>
    </section>
    <Notice id="datanote" kind="info" title="JSON">{t('dataNote')}</Notice>
  </Reveal>
}
