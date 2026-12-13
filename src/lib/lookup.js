/* Word lookup for the "select a word" popover (components/WordPop.jsx).
 * English → Arabic and Arabic → English, plus one or two simple lines that explain the word and a link to read more.
 * Works with NO key, from free sources, fastest first:
 *   1. the hub's own glossary (exact term match)            → instant, links to #glossary
 *   2. translation: Google's free web endpoint (word + alternatives by part of speech)
 *      → Chrome's on-device Translator (Chrome 138+) → MyMemory
 *   3. explanation: Wikipedia (prefers the computing sense: "Kernel (computing)" before "Kernel")
 *      → Free Dictionary API (English words) → nothing
 * With the Claude key on the server, /api/define answers from the sentence around the word (best sense), and the
 * popover swaps that in when it arrives; the free result is shown first so the popover never waits on AI. */
import { aiStatus } from './ai.js'

export const AR_RE = /[؀-ۿ]/
export const isArabic = s => AR_RE.test(s)
/** Selection text without the bidi guard's invisible marks, quotes, backticks and edge punctuation. */
export function cleanSel(s) {
  return String(s || '').replace(/[⁦-⁩‎‏؜​ـ]/g, '').replace(/\s+/g, ' ').trim()
    .replace(/^[^\p{L}\p{N}./~-]+/u, '').replace(/[^\p{L}\p{N}+#)]+$/u, '')
}
/** Worth a lookup? 1–6 words, 2–60 characters, has letters, not a URL/e-mail. */
export function lookable(s) {
  if (!s || s.length < 2 || s.length > 60) return false
  if (s.split(' ').length > 6) return false
  if (!/\p{L}/u.test(s)) return false
  return !/^(https?:|www\.)|@\w+\./i.test(s)
}

const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])
const getJSON = (url, ms = 6000, opt) => withTimeout(fetch(url, opt).then(r => { if (!r.ok) throw new Error(r.status); return r.json() }), ms)

/* ---------------- translation ---------------- */
const POS = { noun: 'اسم', verb: 'فعل', adjective: 'صفة', adverb: 'ظرف', preposition: 'حرف جر', pronoun: 'ضمير', conjunction: 'حرف عطف', abbreviation: 'اختصار', interjection: 'تعجّب', phrase: 'عبارة' }
export const posLabel = (pos, lang) => (lang === 'ar' ? POS[pos] || pos : pos)

async function viaGoogle(text, sl, tl) {
  const u = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&dt=bd&q=${encodeURIComponent(text)}`
  const j = await getJSON(u, 3500)
  const main = (j?.[0] || []).map(x => x?.[0] || '').join('').trim()
  if (!main) throw new Error('empty')
  const alts = (j?.[1] || []).slice(0, 3).map(g => ({ pos: g[0], words: (g[1] || []).filter(w => w !== main).slice(0, 4) })).filter(g => g.words.length)
  return { text: main, alts, via: 'google' }
}
const chromeT = new Map()
async function viaChrome(text, sl, tl) {
  if (typeof self === 'undefined' || !('Translator' in self)) throw new Error('no api')
  const key = sl + tl
  if (!chromeT.has(key)) {
    const st = await self.Translator.availability({ sourceLanguage: sl, targetLanguage: tl })
    if (st === 'unavailable') throw new Error('unavailable')
    chromeT.set(key, self.Translator.create({ sourceLanguage: sl, targetLanguage: tl }).catch(e => { chromeT.delete(key); throw e }))
  }
  const t = await withTimeout(chromeT.get(key), 5000)
  const out = (await withTimeout(t.translate(text), 4000)).trim()
  if (!out) throw new Error('empty')
  return { text: out, alts: [], via: 'device' }
}
async function viaMyMemory(text, sl, tl) {
  const j = await getJSON(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sl}|${tl}`, 4500)
  const out = String(j?.responseData?.translatedText || '').trim()
  if (!out || /MYMEMORY WARNING|INVALID/i.test(out)) throw new Error('empty')
  return { text: out, alts: [], via: 'mymemory' }
}
export async function translate(text, sl, tl) {
  for (const f of [viaGoogle, viaChrome, viaMyMemory]) { try { return await f(text, sl, tl) } catch { /* next source */ } }
  return null
}

/* ---------------- explanation ---------------- */
// keep it "very short": the first one or two sentences, at most ~240 characters
function shorten(s, max = 200) {
  s = String(s || '').replace(/\s*\([^()]*\)/g, m => (m.length > 40 ? '' : m)).replace(/\s+/g, ' ').trim()
  const first = s.match(/^.{60,}?[.!?؟。](?=\s|$)/u)?.[0]
  if (first && first.length <= max) return first
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('。'), cut.lastIndexOf('، '))
  return (end > 80 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…').trim()
}
const WIKI = l => `https://${l}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=extracts|langlinks|pageprops|info&inprop=url&exintro=1&explaintext=1&exsentences=2&exlimit=20&ppprop=disambiguation&lllimit=1`
/** Look up several candidate titles at once; returns the first that exists and is not a disambiguation page. */
async function wikiTitles(l, titles, other) {
  const j = await getJSON(`${WIKI(l)}&lllang=${other}&titles=${encodeURIComponent(titles.join('|'))}`, 6000)
  const q = j?.query || {}
  const res = t => { const n = (q.normalized || []).find(x => x.from === t)?.to || t; return (q.redirects || []).find(x => x.from === n)?.to || n }
  for (const t of titles) {
    const p = (q.pages || []).find(x => x.title === res(t))
    if (!p || p.missing || p.invalid || p.pageprops?.disambiguation !== undefined || !p.extract) continue
    return { title: p.title, extract: p.extract, url: p.fullurl, other: p.langlinks?.[0]?.title || '' }
  }
  return null
}
async function wikiSearch(l, text, other) {
  const j = await getJSON(`${WIKI(l)}&lllang=${other}&generator=search&gsrlimit=1&gsrsearch=${encodeURIComponent(text)}`, 6000)
  const p = j?.query?.pages?.[0]
  return p && !p.pageprops?.disambiguation && p.extract ? { title: p.title, extract: p.extract, url: p.fullurl, other: p.langlinks?.[0]?.title || '' } : null
}
async function wikiOne(l, title) {
  const j = await getJSON(`${WIKI(l)}&titles=${encodeURIComponent(title)}`, 6000)
  const p = j?.query?.pages?.[0]
  return p && !p.missing && p.extract ? { title: p.title, extract: p.extract, url: p.fullurl } : null
}
async function dictionary(word) {
  if (/\s/.test(word)) return null
  const j = await getJSON(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`, 5000)
  const e = j?.[0]; const m = e?.meanings?.[0]; const d = m?.definitions?.[0]?.definition
  return d ? { def: d, pos: m.partOfSpeech, phonetic: e.phonetic || e.phonetics?.find(x => x.text)?.text || '' } : null
}
const safe = p => p.catch(() => null)

/** Free sources only. Returns { src, tgt, translation, explain, phonetic, links[], via[] } */
async function freeLookup(text, ui, early) {
  const ar = isArabic(text), src = ar ? 'ar' : 'en', tgt = ar ? 'en' : 'ar'
  const word = text.split(' ').length <= 3
  const proper = /^[A-Z]/.test(text)
  const trP = translate(text, src, tgt)
  trP.then(tr => tr && early?.({ src, tgt, translation: tr.text, alts: tr.alts, via: [tr.via] }))
  let wiki = null, dict = null
  if (!ar) {
    const variants = word ? [`${text} (computing)`, `${text} (software)`, `${text} (Unix)`] : []
    const [w, d] = await Promise.all([safe(wikiTitles('en', [...variants, text], 'ar')), safe(dictionary(text))])
    const tech = w && variants.some(v => v.toLowerCase() === w.title.toLowerCase() || /\((computing|software|Unix)\)$/.test(w.title))
    if (tech || proper || !d) wiki = w; else { dict = d; wiki = w }
    if (!wiki && !dict) wiki = await safe(wikiSearch('en', text, 'ar'))
    if (dict && !tech && !proper) wiki = wiki && { ...wiki, linkOnly: true }
  } else {
    const bare = text.replace(/[\u064B-\u0652]/g, '').split(' ').map(w => w.replace(/^(?:وال|بال|فال|كال|لل|ال)(?=\p{L}{2,})/u, '')).join(' ')
    wiki = await safe(wikiTitles('ar', [...new Set([text, bare])], 'en'))
  }
  const tr = await trP
  // Arabic word with no Arabic article: explain it from the English article of its translation
  if (ar && !wiki && tr?.text) {
    const en = tr.text.replace(/^(the|a|an|to) /i, '')
    const short = en.split(' ').length <= 3
    wiki = await safe(wikiTitles('en', [...(short ? [`${en} (computing)`, `${en} (software)`] : []), en], 'ar')) || await safe(wikiSearch('ar', text, 'en'))
    if (wiki) wiki.src = wiki.url?.includes('//en.') ? 'en' : 'ar'
  }

  // explanation in the reader's language: the other Wikipedia when it has the page, otherwise translate the text
  let explain = '', explainUrl = '', explainTitle = ''
  const useWiki = wiki && !wiki.linkOnly
  if (useWiki) {
    explainUrl = wiki.url; explainTitle = wiki.title
    const wsrc = wiki.src || src
    if (wsrc === ui) explain = wiki.extract
    else if (wiki.other) {
      const o = await safe(wikiOne(ui, wiki.other))
      if (o) { explain = o.extract; explainUrl = o.url; explainTitle = o.title } else explain = wiki.extract
    } else explain = wiki.extract
  } else if (dict) explain = dict.def
  if (explain && isArabic(explain) !== (ui === 'ar')) { const t = await translate(shorten(explain, 320), isArabic(explain) ? 'ar' : 'en', ui); if (t) explain = t.text }

  const links = []
  if (explainUrl || wiki?.url) links.push({ kind: 'wiki', href: explainUrl || wiki.url, title: explainTitle || wiki.title })
  links.push({ kind: 'dict', href: `https://${src}.wiktionary.org/wiki/${encodeURIComponent(ar ? text : text.toLowerCase())}` })
  const alts = tr?.alts || []
  const otherName = (wiki?.other || '').replace(/\s*\([^)]*\)$/, '')
  if (ar && wiki?.src !== 'en' && otherName && tr && otherName.toLowerCase() !== tr.text.toLowerCase()) alts.unshift({ pos: '', words: [otherName] })
  const seen = new Set([(tr?.text || '').toLowerCase()])
  const uniq = alts.map(g => ({ ...g, words: g.words.filter(w => { const k = w.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true }) })).filter(g => g.words.length)
  return {
    src, tgt, translation: tr?.text || '', alts: uniq, explain: shorten(explain), phonetic: dict?.phonetic || '',
    links, via: [tr?.via, useWiki ? 'wikipedia' : dict ? 'dictionary' : null].filter(Boolean), word
  }
}

/** Claude, when the deployment has a key: the meaning that fits the sentence the word sits in. */
async function aiLookup(text, context, ui, signal) {
  const st = await aiStatus(); if (!st.ai) return null
  const r = await withTimeout(fetch('/api/define', { method: 'POST', headers: { 'content-type': 'application/json' }, signal, body: JSON.stringify({ text, context, lang: ui }) }), 15000)
  if (!r.ok) return null
  const j = await r.json()
  return j?.translation ? j : null
}

function glossaryHit(glossary, text) {
  const t = text.toLowerCase()
  for (const g of glossary?.terms || []) {
    const names = [g.term, ...(g.term.match(/^(.*?)\s*\((.*)\)$/)?.slice(1) || [])].map(x => x.trim().toLowerCase())
    if (names.includes(t)) return g
  }
  return null
}

const cache = new Map()
/**
 * Calls onUpdate(result) once the free sources answer and again if Claude improves it.
 * result = { status: 'ok'|'empty', src, tgt, translation, alts[], explain, phonetic, links[], via[], ai?, glossary? }
 */
export async function lookupWord(text, { ui = 'ar', context = '', glossary, signal, onUpdate }) {
  const key = ui + '|' + text.toLowerCase()
  if (cache.has(key)) { onUpdate(cache.get(key)); return }
  const g = glossaryHit(glossary, text)
  const ar = isArabic(text)
  if (g) onUpdate({ status: 'partial', src: ar ? 'ar' : 'en', tgt: ar ? 'en' : 'ar', translation: '', alts: [], explain: ui === 'ar' ? g.ar : g.en, links: [{ kind: 'glossary', href: '#glossary' }], via: ['glossary'], glossary: g })
  const aiP = safe(aiLookup(text, context, ui, signal))
  let full = false
  const early = part => { if (!full && !signal?.aborted) onUpdate({ status: 'partial', explain: g ? (ui === 'ar' ? g.ar : g.en) : '', links: g ? [{ kind: 'glossary', href: '#glossary' }] : [], ...part, glossary: g }) }
  let base = await freeLookup(text, ui, early).catch(() => null)
  full = true
  if (signal?.aborted) return
  if (g && base) { base.glossary = g; base.links.push({ kind: 'glossary', href: '#glossary' }); if (!base.explain) base.explain = ui === 'ar' ? g.ar : g.en }
  const show = base && (base.translation || base.explain) ? { ...base, status: 'ok' } : { src: ar ? 'ar' : 'en', tgt: ar ? 'en' : 'ar', translation: '', alts: [], explain: '', links: base?.links || [], via: [], status: 'empty' }
  onUpdate(show)
  const a = await aiP
  if (signal?.aborted) return
  if (a) {
    const best = { ...show, status: 'ok', translation: a.translation || show.translation, explain: a.explain || show.explain, ai: true, via: ['claude', ...show.via.filter(v => v === 'wikipedia')],
      alts: a.alts?.length ? [{ pos: a.pos || '', words: a.alts.filter(w => w !== a.translation).slice(0, 4) }] : show.alts }
    cache.set(key, best); onUpdate(best)
  } else if (show.status === 'ok') cache.set(key, show)
}
