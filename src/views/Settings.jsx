import { isContour } from '../components/contour/Topo.jsx'
import { useState } from 'react'
import Seg from '../components/Seg.jsx'
import { useT } from '../lib/i18n.jsx'
import { Reveal, CopyBtn, toast, Notice } from '../components/ui.jsx'
import { LiquidToggle, LiquidButton } from '../components/liquid/Liquid.jsx'
import { applyTheme } from '../components/shell/ThemeToggle.jsx'

/** Tiny live preview: a jelly drop that bounces when motion is full, sits still when it is reduced. */
function MotionPreview({ less }) {
  return <span className={'mo-prev' + (less ? ' still' : '')} aria-hidden="true"><i /><b /></span>
}

const PALETTES = [
  { id: 'forest', name: { ar: 'الغابة', en: 'Forest' }, hint: { ar: 'أخضر داكن + ليموني', en: 'Deep green + lime' } },
  { id: 'brand', name: { ar: 'ألوان الشركة', en: 'Company' }, hint: { ar: 'أخضر الشركة + ذهبي', en: 'Brand green + gold' } },
  { id: 'ocean', name: { ar: 'المحيط', en: 'Ocean' }, hint: { ar: 'كحلي + أكوا', en: 'Navy + aqua' } }
]

export default function Settings({ store }) {
  const { t, p, lang } = useT()
  const less = store.state.motion === 'less'
  const pal = store.state.palette || 'forest'
  const sysReduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [imp, setImp] = useState('')
  const theme = document.documentElement.dataset.theme
  const exp = JSON.stringify(store.state, null, 1)
  const doImport = () => { try { const o = JSON.parse(imp); if (!o || typeof o.done !== 'object') throw 0; store.replace(o); setImp(''); toast(t('imported')) } catch { toast(t('badJson')) } }
  return <Reveal className="view">
    <header className="page-hero glass"><h1 className="h1">{t('nav.settings')}</h1><p className="lead">{p({ ar: 'اللغة، والمظهر، وألوان المنصة، ونسخ تقدّمك احتياطيًا.', en: 'Language, theme, colours, and a backup of your progress.' })}</p></header>
    <div className="set-cols">
    <section className="card settings-card">
      {isContour() && <h2 className="h2 ct-set-h">{p({ ar: 'المظهر', en: 'Appearance' })}</h2>}
      <div className="set-item"><b>{t('language')}</b><Seg value={lang} onChange={v => store.set('lang', v)} ariaLabel="language" items={[{ id: 'ar', label: 'عربي' }, { id: 'en', label: 'English' }]} /></div>
      <div className="set-item"><b>{t('theme')}</b><LiquidToggle on={theme === 'dark'} labelOff={t('solar')} labelOn={t('lunar')} onChange={(next, btn) => applyTheme(next ? 'dark' : 'light', btn, store)} /></div>
      <div className="set-item set-palette">
        <span className="stack" style={{ gap: 4, minWidth: 0 }}><b>{p({ ar: 'ألوان المنصة', en: 'Colours' })}</b>
          <small className="muted">{p({ ar: 'اختر المجموعة المريحة لعينيك.', en: 'Pick the set that suits you.' })}</small></span>
        <div className="pal-pick" role="radiogroup" aria-label={p({ ar: 'ألوان المنصة', en: 'Colours' })}>
          {PALETTES.map(x => <button key={x.id} type="button" role="radio" aria-checked={pal === x.id} className={'pal-opt' + (pal === x.id ? ' on' : '')} data-pal={x.id} onClick={() => store.set('palette', x.id)}>
            <span className="pal-sw" aria-hidden="true"><i className="a" /><i className="b" /><i className="c" /></span>
            <span className="pal-t"><b>{p(x.name)}</b><small>{p(x.hint)}</small></span>
          </button>)}
        </div>
      </div>
      <div className="set-item set-motion">
        <span className="stack" style={{ gap: 4, minWidth: 0 }}><b>{p({ ar: 'شكل المنصة', en: 'Platform look' })}</b>
          <small className="muted">{p({ ar: 'الجديد: خطوط الخرائط والترتيب الجديد.', en: 'New: map contour lines and the new layout.' })}</small>
          <small className="muted">{p({ ar: 'كريستال: تصميم زجاجي سائل بالكامل، شريط تنقّل عائم وشاشة رئيسية من بطاقات.', en: 'Crystal: full liquid glass, a floating tab bar and a home screen of widgets.' })}</small>
          <small className="muted">{p({ ar: 'الكلاسيكي: الشكل السابق كما كان.', en: 'Classic: the previous look, as it was.' })}</small></span>
        <Seg value={['classic', 'crystal', 'tower'].includes(store.state.design) ? store.state.design : 'contour'} onChange={v => store.set('design', v)} ariaLabel={p({ ar: 'شكل المنصة', en: 'Platform look' })} items={[{ id: 'contour', label: p({ ar: 'الجديد', en: 'New' }) }, { id: 'crystal', label: p({ ar: 'كريستال', en: 'Crystal' }) }, { id: 'tower', label: p({ ar: 'المبنى', en: 'Building' }) }, { id: 'classic', label: p({ ar: 'الكلاسيكي', en: 'Classic' }) }]} />
      </div>
      <div className="set-item set-motion">
        <span className="stack" style={{ gap: 4, minWidth: 0 }}><b>{p({ ar: 'حركة أقل', en: 'Reduce motion' })}</b>
          <small className="muted">{p({ ar: 'يوقف الحركات الكبيرة.', en: 'Turns off the big animations.' })}</small>
          <small className="muted">{p({ ar: 'مريح للاستخدام اليومي الطويل.', en: 'Easier for long daily use.' })}</small>
          {sysReduce && <small className="muted">{p({ ar: 'جهازك مفعّل عليه "تقليل الحركة"، فالحركة قليلة أصلًا.', en: 'Your device already asks for reduced motion.' })}</small>}</span>
        <MotionPreview less={less} />
        <Seg value={less ? 'less' : 'full'} onChange={v => store.set('motion', v)} ariaLabel={p({ ar: 'الحركة', en: 'Motion' })} items={[{ id: 'full', label: p({ ar: 'كاملة', en: 'Full' }) }, { id: 'less', label: p({ ar: 'أقل', en: 'Less' }) }]} />
      </div>
      <div className="set-item set-motion">
        <span className="stack" style={{ gap: 4, minWidth: 0 }}><b>{p({ ar: 'ترجمة الكلمة عند تحديدها', en: 'Translate selected words' })}</b>
          <small className="muted">{p({ ar: 'حدّد أي كلمة لتظهر ترجمتها فوقها.', en: 'Select any word to see its meaning above it.' })}</small>
          <small className="muted">{p({ ar: 'الإنجليزية إلى العربية، والعربية إلى الإنجليزية.', en: 'English to Arabic, Arabic to English.' })}</small></span>
        <Seg value={store.state.wordPop === false ? 'off' : 'on'} onChange={v => store.set('wordPop', v === 'on')} ariaLabel={p({ ar: 'ترجمة الكلمة', en: 'Word translation' })} items={[{ id: 'on', label: p({ ar: 'مفعّلة', en: 'On' }) }, { id: 'off', label: p({ ar: 'متوقفة', en: 'Off' }) }]} />
      </div>
    </section>
    <div className="set-side">
    <section className="card"><div className="row" style={{ justifyContent: 'space-between' }}><h2 className="h2">{t('export')}</h2><CopyBtn className="btn sm" text={exp} /></div><p className="muted">{t('exportHint')}</p><textarea readOnly rows={6} value={exp} aria-label={t('export')} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 13 }} /></section>
    <section className="card"><h2 className="h2">{t('import')}</h2><textarea rows={4} value={imp} aria-label={t('import')} onChange={e => setImp(e.target.value)} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 13 }} /><div style={{ alignSelf: 'flex-start' }}><LiquidButton size="sm" color="info" icon="download" label={t('importBtn')} disabled={!imp.trim()} onAction={doImport} revert={1200} /></div></section>
    <section className="card"><h2 className="h2">{t('reset')}</h2><p className="muted">{t('resetSure')}</p>
      <div style={{ alignSelf: 'flex-start' }}><LiquidButton color="danger" icon="warning" hold={1300} label={t('holdToReset')} doneLabel={t('resetDone')} onAction={() => store.reset()} revert={1800} /></div>
    </section>
    </div>
    </div>
    <Notice id="datanote" kind="info" title="JSON">{t('dataNote')}</Notice>
  </Reveal>
}
