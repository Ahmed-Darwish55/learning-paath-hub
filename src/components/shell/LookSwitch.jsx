/* The platform look switcher, right in the top bar so everyone sees that the platform has four looks,
 * plus a 4th choice: «وضع التركيز» (Focus mode), which plays every lesson as the player (src/player/).
 * Focus mode sits on top of whichever look is chosen, so it is a switch, not one more radio choice.
 * A jelly menu (the button grows into the panel and back, like every menu here). The first time,
 * a small "new" note beside the button says what it does. It shows ONCE (marked seen as soon as it
 * appears) and fades away by itself after 6 s, or on the first open or ✕, so it never sits over content. */
import { useEffect, useState } from 'react'
import { JellyMenu, JellyItem, JellyHeading } from '../JellyMenu.jsx'
import { Icon } from '../../icons/index.jsx'
import { useT } from '../../lib/i18n.jsx'
import { focusMode } from '../../player/focus.js'

const SEEN = 'learningHub.lookHint2' // 2 = shown again once for Focus mode
export const LOOKS = [
  { id: 'contour', ar: 'الجديد', en: 'New', hint: { ar: 'خطوط الخرائط والترتيب الجديد', en: 'Map contour lines, new layout' } },
  { id: 'crystal', ar: 'كريستال', en: 'Crystal', hint: { ar: 'زجاج مدخّن وحركة جيلي', en: 'Smoked glass, jelly motion' } },
  { id: 'tower', ar: 'المبنى', en: 'Building', hint: { ar: 'مسارك مبنى يرتفع مع كل درس', en: 'Your path is a building that rises with every lesson' } },
  { id: 'classic', ar: 'الكلاسيكي', en: 'Classic', hint: { ar: 'الشكل السابق كما كان', en: 'The previous look' } },
]
const lookOf = v => (['classic', 'crystal', 'tower'].includes(v) ? v : 'contour')

export default function LookSwitch({ store, mobile }) {
  const { p } = useT()
  const cur = lookOf(store.state.design)
  const [hint, setHint] = useState(() => { try { return !localStorage.getItem(SEEN) } catch { return false } })
  const seen = () => { setHint(false); try { localStorage.setItem(SEEN, '1') } catch { /* private mode */ } }
  useEffect(() => {
    if (!hint) return
    try { localStorage.setItem(SEEN, '1') } catch { /* private mode */ }
    const t = setTimeout(() => setHint(false), 6800) // .8 s entrance delay + 6 s on screen
    return () => clearTimeout(t)
  }, [hint])
  const name = p(LOOKS.find(l => l.id === cur))
  return <span className="look-sw">
    <JellyMenu align="end" width={200} label={p({ ar: 'شكل المنصة', en: 'Platform look' })} onOpenChange={o => o && hint && seen()}
      trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="island-act look-btn" {...props} onClick={toggle}
        title={p({ ar: 'غيّر شكل المنصة', en: 'Change the platform look' })} aria-label={p({ ar: 'شكل المنصة: ', en: 'Platform look: ' }) + name}>
        <span className="look-sw-dots" aria-hidden="true"><i data-l="contour" /><i data-l="crystal" /><i data-l="tower" /><i data-l="classic" /><i data-l="focus" className={store.state.focus ? 'on' : ''} /></span>
        {!mobile && <span className="look-sw-t">{name}</span>}
      </button>}>
      <JellyHeading>{p({ ar: 'شكل المنصة', en: 'Platform look' })}</JellyHeading>
      {LOOKS.map(l => <JellyItem key={l.id} checked={cur === l.id} onSelect={() => store.set('design', l.id)} className="look-item" title={p(l.hint)}>
        <span className="look-sw-sw" data-l={l.id} aria-hidden="true" />
        <span className="look-sw-txt"><b>{p(l)}</b><small>{p(l.hint)}</small></span>
      </JellyItem>)}
      <JellyHeading>{p({ ar: 'عرض الدروس', en: 'Lessons' })}</JellyHeading>
      <JellyItem checked={!!store.state.focus} className="look-item look-focus" title={p({ ar: 'الدرس فكرةً فكرة، بصوت مسموع، وسؤال في كل محطة', en: 'One idea at a time, read aloud, a question at each stop' })} onSelect={() => { focusMode.set(null); store.set('focus', !store.state.focus) }}>
        <span className="look-sw-sw" data-l="focus" aria-hidden="true"><Icon name="focus" size={16} accent="none" /></span>
        <span className="look-sw-txt"><b>{p({ ar: 'وضع التركيز', en: 'Focus mode' })}</b><small>{p({ ar: 'الدرس فكرةً فكرة، بصوت مسموع، وسؤال في كل محطة', en: 'One idea at a time, read aloud, a question at each stop' })}</small></span>
        <span className="look-tg" aria-hidden="true"><i /></span>
      </JellyItem>
    </JellyMenu>
    {hint && <span className="look-hint" role="note">
      <span>{p({ ar: 'جديد: وضع التركيز', en: 'New: Focus mode' })}</span>
      <button type="button" onClick={seen} aria-label={p({ ar: 'إخفاء', en: 'Dismiss' })}><Icon name="close" size={12} /></button>
    </span>}
  </span>
}
