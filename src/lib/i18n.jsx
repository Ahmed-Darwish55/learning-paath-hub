import { createContext, useContext } from 'react'

export const LangCtx = createContext({ lang: 'ar', ui: {} })

/** Pick the active-language string from a bilingual {ar,en} value (or pass plain strings through). */
export function pick(v, lang) {
  if (v == null) return ''
  if (typeof v === 'string' || typeof v === 'number') return v
  return v[lang] ?? v.ar ?? v.en ?? ''
}

/** Hook: t('nav.home') for UI strings, p({ar,en}) for data strings. */
export function useT() {
  const { lang, ui } = useContext(LangCtx)
  const t = (key) => pick(key.split('.').reduce((o, k) => (o ? o[k] : undefined), ui), lang) || key
  const p = (v) => pick(v, lang)
  return { t, p, lang, isAr: lang === 'ar' }
}
