import { Icon } from '../../icons/index.jsx'
import { reduce } from '../../lib/motion.js'
import { useT } from '../../lib/i18n.jsx'

/** Theme switch with the presentation's circular view-transition wipe, originating from the button. */
export function applyTheme(next, btn, store) {
  const root = document.documentElement, dark = next === 'dark'
  const apply = () => { root.dataset.theme = next; store.set('theme', next) }
  if (!document.startViewTransition || reduce() || !btn) { apply(); return }
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  root.classList.toggle('to-dark', dark); root.classList.toggle('to-light', !dark)
  const vt = document.startViewTransition(apply)
  vt.ready.then(() => {
    const small = `circle(0px at ${x}px ${y}px)`, big = `circle(${end}px at ${x}px ${y}px)`
    root.animate({ clipPath: dark ? [big, small] : [small, big] }, { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both', pseudoElement: dark ? '::view-transition-old(root)' : '::view-transition-new(root)' })
  }).catch(() => {})
  vt.finished.finally(() => root.classList.remove('to-dark', 'to-light'))
}

export function ThemeToggle({ theme, store, className = 'ibtn', withLabel }) {
  const { t } = useT()
  const next = theme === 'dark' ? 'light' : 'dark'
  return <button type="button" className={className} aria-label={t('theme')} title={t('theme')} onClick={e => applyTheme(next, e.currentTarget, store)}>
    <Icon name={theme === 'dark' ? 'sun' : 'moon'} />{withLabel && <span>{theme === 'dark' ? t('light') : t('dark')}</span>}
  </button>
}

export function LangToggle({ lang, store, className = 'ibtn', withLabel }) {
  const { t } = useT()
  const flip = () => {
    const apply = () => store.set('lang', lang === 'ar' ? 'en' : 'ar')
    if (document.startViewTransition && !reduce()) document.startViewTransition(apply); else apply()
  }
  return <button type="button" className={className} aria-label={t('language')} title={t('language')} onClick={flip}>
    <Icon name="lang" /><span className="lang-code">{lang === 'ar' ? 'EN' : 'ع'}</span>{withLabel && <span>{t('language')}</span>}
  </button>
}
