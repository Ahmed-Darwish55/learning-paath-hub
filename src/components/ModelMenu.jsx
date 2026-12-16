/* The Darwish AI brain switch, in the panel header under the name.
 * Managers: the small pill morphs into a jelly menu (same JellyMenu as every menu here) with the four brains;
 * the pick is saved for the whole team. Everyone else: the same pill as a plain label of who is answering. */
import { JellyMenu, JellyItem, JellyHeading } from './JellyMenu.jsx'
import { useT } from '../lib/i18n.jsx'
import { MODELS, modelOf, noteChoice, refreshAiStatus, useAiStatus } from '../lib/aiModel.js'
import { toast } from './ui.jsx'

function Glyph({ id }) {
  return <span className="mm-glyph" data-m={id} aria-hidden="true">
    {id === 'gemini'
      ? <svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 2c.7 5.3 4.7 9.3 10 10-5.3.7-9.3 4.7-10 10-.7-5.3-4.7-9.3-10-10 5.3-.7 9.3-4.7 10-10z" fill="currentColor" /></svg>
      : <svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>}
  </span>
}

export default function ModelMenu({ store }) {
  const { p } = useT()
  const st = useAiStatus()
  if (!st.checked) return <div className="mm-bar mm-static mm-wait" aria-hidden="true" />
  if (!st.ai) return null
  const live = modelOf(st.provider === 'gemini' ? 'gemini' : st.choice) || modelOf('sonnet')
  const wanted = modelOf(st.wanted) || live
  const bar = <>
    <span className="mm-sw sm" data-m={live.id}><Glyph id={live.id} /></span>
    <span className="mm-now"><small>{p({ ar: 'يجيب الآن', en: 'Answering now' })}</small><b dir="ltr">{live.brand} {live.name}</b></span>
    <span className="mm-what">{p(live.short)}</span>
  </>
  if (!st.manager) return <div className="mm-bar mm-static">{bar}</div>

  const pick = m => {
    noteChoice(m.id)
    store.set('ai', { model: m.id, at: new Date().toISOString() })
    refreshAiStatus()
    toast(st.available?.[m.id]
      ? p({ ar: `Darwish AI يعمل الآن بـ ${m.name}، للفريق كله`, en: `Darwish AI now runs on ${m.name}, for the whole team` })
      : p({ ar: `حُفظ ${m.name}. سيعمل فور إضافة مفتاحه، وحتى ذلك يجيب البديل`, en: `${m.name} saved. It starts once its key is set; until then the backup answers` }))
  }
  return <JellyMenu align="start" width={340} label={p({ ar: 'نموذج Darwish AI', en: 'Darwish AI model' })}
    trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="mm-bar" {...props} onClick={toggle}
      aria-label={p({ ar: 'غيّر نموذج Darwish AI. الحالي: ', en: 'Change the Darwish AI model. Now: ' }) + live.name}>
      {bar}<span className="mm-change">{p({ ar: 'تغيير', en: 'Change' })}<svg className="mm-chev" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
    </button>}>
    <JellyHeading>{p({ ar: 'عقل Darwish AI · للفريق كله', en: 'Darwish AI brain · whole team' })}</JellyHeading>
    {MODELS.map(m => {
      const off = !st.available?.[m.id]
      return <JellyItem key={m.id} checked={wanted.id === m.id} onSelect={() => pick(m)} className={'mm-item' + (off ? ' mm-off' : '')}>
        <span className="mm-sw" data-m={m.id}><Glyph id={m.id} /></span>
        <span className="mm-txt">
          <b><span dir="ltr">{m.brand} {m.name}</span>{m.best && <i className="mm-tag">{p({ ar: 'موصى به', en: 'Best pick' })}</i>}</b>
          <small>{p(m.hint)}</small>
          <small className="mm-cost">{off ? p({ ar: 'يعمل بعد إضافة مفتاحه في إعدادات الموقع', en: 'Works once its key is set on the site' }) : p(m.cost)}</small>
        </span>
      </JellyItem>
    })}
    {st.note === 'no-claude-key' && <p className="mm-note" role="note">{p({ ar: `اخترتَ ${wanted.name}، لكن مفتاح Claude غير مضاف بعد، لذلك يجيب Gemini الآن.`, en: `You chose ${wanted.name}, but the Claude key is not set yet, so Gemini answers for now.` })}</p>}
  </JellyMenu>
}
