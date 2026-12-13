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

/** True when an "Arabic" field still holds no Arabic (an English draft, or missing). */
export const needsAr = v => typeof v === 'string' && v.trim() !== '' && !/[؀-ۿ]/.test(v)
const arOf = (o, fb) => (o && typeof o === 'object' ? (o.ar ?? o.en ?? fb) : fb)

/** Translate every Arabic field of a lesson that still holds English. `t` = one-line translator.
 *  Covers title, learn, summary, points, commands' meanings, stops (title, body, tip, warning, check) and the quiz. */
export async function trLesson(l, t = tr) {
  const T = async v => (needsAr(v) ? t(v) : v)
  const x = structuredClone(l)
  const blocksAr = async a => Promise.all((a || []).map(async v => (typeof v === 'string' ? T(v) : { ...v, lead: v.lead ? await T(v.lead) : v.lead, items: v.items ? await Promise.all(v.items.map(async it => ({ ...it, t: it.t, d: await T(it.d) }))) : v.items })))
  const pair = async o => (o && typeof o === 'object' ? { ...o, ar: await T(arOf(o, '')) } : o)
  const list = async o => (o && typeof o === 'object' ? { ...o, ar: await blocksAr(o.ar && o.ar.length ? o.ar : o.en) } : o)
  x.ar = await T(x.ar || x.title)
  x.learn = await list(x.learn); x.summary = await list(x.summary); x.points = await list(x.points)
  if (x.cmds) x.cmds = await Promise.all(x.cmds.map(async c => ({ ...c, ar: await T(c.ar || c.en) })))
  if (x.chapters) x.chapters = await Promise.all(x.chapters.map(async c => ({ ...c, t: await pair(c.t), body: await list(c.body), tip: await pair(c.tip), warn: await pair(c.warn),
    cmds: c.cmds ? await Promise.all(c.cmds.map(async k => ({ ...k, ar: await T(k.ar || k.en) }))) : c.cmds,
    check: c.check ? { ...c.check, q: await pair(c.check.q), why: await pair(c.check.why), o: c.check.o && !Array.isArray(c.check.o) ? { ...c.check.o, ar: await Promise.all((c.check.o.ar?.length ? c.check.o.ar : c.check.o.en || []).map(T)) } : c.check.o } : c.check })))
  if (x.quiz) x.quiz = await Promise.all(x.quiz.map(async q => ({ ...q, q: await pair(q.q), why: await pair(q.why) })))
  x.tr = 'ar'
  return x
}

/** Same as trLesson, but all the lesson's lines go to Claude in one call (/api/translate): better Arabic, one request per lesson. */
export async function trLessonAI(l) {
  const want = []
  await trLesson(l, async s => { want.push(s); return s })      // pass 1: collect what needs translating
  const uniq = [...new Set(want)]
  if (!uniq.length) return { ...structuredClone(l), tr: 'ar' }
  const map = new Map()
  for (let i = 0; i < uniq.length; i += 120) {
    const part = uniq.slice(i, i + 120)
    const r = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texts: part }) })
    if (!r.ok) throw new Error('translate ' + r.status)
    const { ar } = await r.json()
    part.forEach((s, k) => map.set(s, ar[k] || s))
  }
  return trLesson(l, async s => map.get(s) ?? s)               // pass 2: apply
}
