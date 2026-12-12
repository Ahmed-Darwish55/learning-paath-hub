/* English → Arabic with Chrome's built-in on-device translator (Translator API, Chrome 138+).
 * Free, private (nothing leaves the computer), ~15 ms per line once the language pack is on the device.
 * Code, commands, SQL keywords and product names are swapped for placeholders first so they stay exactly as typed. */

export const canTranslate = () => typeof self !== 'undefined' && 'Translator' in self
let tp = null
const cache = new Map()

/** Language pack state: 'available' | 'downloadable' | 'downloading' | 'unavailable' */
export async function translatorState() {
  if (!canTranslate()) return 'unavailable'
  try { return await self.Translator.availability({ sourceLanguage: 'en', targetLanguage: 'ar' }) } catch { return 'unavailable' }
}

/** Must be first called from a click when the pack still has to be downloaded. */
export function getTranslator(onProgress) {
  if (!canTranslate()) return Promise.resolve(null)
  if (!tp) tp = self.Translator.create({ sourceLanguage: 'en', targetLanguage: 'ar', monitor(m) { m.addEventListener('downloadprogress', e => onProgress?.(e.loaded)) } }).catch(e => { tp = null; throw e })
  return tp
}
export const translatorReady = () => !!tp

// things that must not be translated: `code`, paths/flags/symbols, CamelCase, words with digits, runs of CAPS (SQL)
const KEEP = /`[^`]+`|\b(?:[A-Z]{2,}(?:\s+(?:[A-Z]{2,}|\*))+)\b|(?:[\w.-]*[./\\=_<>{}()$@#:*|~-][\w./\\=_<>{}()$@#:*|~-]*\w[\w./\\=_<>{}()$@#:*|~-]*)|\b[a-z]+[A-Z]\w*\b|\b[A-Za-z]*\d[\w]*\b|\b[A-Z][a-z]+[A-Z]\w*\b|\b[A-Z]{2,}\b/g

/** Translate one line. Returns the input when translation is not possible. */
const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])
export async function tr(text) {
  const s = String(text ?? '')
  if (!s.trim() || !/[A-Za-z]{2}/.test(s)) return s
  if (cache.has(s)) return cache.get(s)
  const t = await withTimeout(getTranslator(), 15000).catch(() => null)
  if (!t) return s
  const kept = []
  const masked = s.replace(KEEP, m => { kept.push(m); return 'ZQX' + (kept.length - 1) + ' ' }).replace(/\s+/g, ' ')
  if (!/[A-Za-z]{3}/.test(masked.replace(/ZQX\d+/g, ''))) { cache.set(s, s); return s }
  let out
  try { out = await withTimeout(t.translate(masked), 8000) } catch { return s }
  out = out.replace(/ZQX\s*(\d+)/gi, (_, i) => { const k = kept[+i]; if (k == null) return ''; return k.startsWith('`') || /^v?[\d.]+%?$/.test(k) || !/[./\\=_<>{}()$@#:*|~\s-]/.test(k) ? k : '`' + k + '`' })
  out = out.replace(/\s+([،؛.,:])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  cache.set(s, out)
  return out
}

/** Translate the Arabic side of a lesson that still holds English (drafts). Mutates a copy and returns it. */
export async function trLesson(l) {
  const x = structuredClone(l)
  const arr = async a => Promise.all((a || []).map(async v => (typeof v === 'string' ? tr(v) : { ...v, lead: v.lead ? await tr(v.lead) : v.lead, items: v.items ? await Promise.all(v.items.map(async it => ({ t: it.t, d: await tr(it.d) }))) : v.items })))
  x.ar = await tr(x.ar || x.title)
  if (x.learn) x.learn = { ...x.learn, ar: await arr(x.learn.ar) }
  if (x.summary) x.summary = { ...x.summary, ar: await arr(x.summary.ar) }
  if (x.chapters) x.chapters = await Promise.all(x.chapters.map(async c => ({ ...c, t: { ...c.t, ar: await tr(c.t?.ar || c.t?.en) }, body: c.body ? { ...c.body, ar: await arr(c.body.ar) } : c.body })))
  x.tr = 'ar'
  return x
}
