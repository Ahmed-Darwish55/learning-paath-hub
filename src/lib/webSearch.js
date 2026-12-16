/* Darwish AI: answer a question from the web.
 *  - With the Claude key on the server: /api/search (Claude + web search) streams searches, sources and the answer.
 *  - Without it (or if that fails): a free web search in the browser. Wikipedia (Arabic + English) and accepted
 *    answers on Ask Ubuntu / Unix & Linux / Stack Overflow / GIS StackExchange, put together as short bullets and
 *    typed out, with the sources. English passages are translated to Arabic when the UI is Arabic.
 * Both paths report through the same events: onEvent({ t: 'search', q }), ({ t: 'sources', list }), ({ t: 'text', d }). */
import { translate, isArabic } from './lookup.js'

const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))])
import { tellAnsweredBy } from './aiModel.js'
const getJSON = (url, ms = 7000, signal) => withTimeout(fetch(url, { signal }).then(r => { if (!r.ok) throw new Error(r.status); return r.json() }), ms)
export const host = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }

/** Ask the server (Claude + web search). Resolves with the full answer text. */
export async function webAskAI({ question, history = [], context = [], lang, lessonTitle, profile, onEvent, signal }) {
  const r = await fetch('/api/search', { method: 'POST', headers: { 'content-type': 'application/json' }, signal,
    body: JSON.stringify({ question, history: history.slice(-6), context: context.slice(0, 4), lang, lessonTitle, profile }) })
  if (!r.ok || !r.body) throw new Error((await r.text().catch(() => '')) || 'search ' + r.status)
  const rd = r.body.getReader(), dec = new TextDecoder()
  let buf = '', all = '', got = false
  const handle = ln => {
    if (!ln.trim()) return
    let ev; try { ev = JSON.parse(ln) } catch { return }
    if (ev.t === 'error') throw new Error(ev.m)
    if (ev.t === 'model') tellAnsweredBy(ev.id)
    if (ev.t === 'text') { all += ev.d; got = true }
    onEvent?.(ev)
  }
  for (;;) {
    const { value, done } = await rd.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n'); buf = lines.pop()
    lines.forEach(handle)
  }
  handle(buf)
  if (!got) throw new Error('empty answer')
  return all
}

/* ---------------- free path ---------------- */
const STOP = /\b(what|is|are|the|a|an|how|do|does|i|to|in|of|and|why|when|which|can|use|using|between|vs|difference|explain|me|my|for|with|on|about)\b/gi
const keywords = s => String(s).replace(/[?؟!.,،"'`]/g, ' ').replace(STOP, ' ').replace(/\s+/g, ' ').trim()

const words = s => String(s).toLowerCase().split(/[^\p{L}\p{N}+#.-]+/u).filter(w => w.length >= 3 && !/^(what|the|and|between|difference|how|why|with|from|this|that|ما|هو|هي|بين|الفرق|كيف|لماذا)$/.test(w))
const relevant = (title, q) => { const t = String(title).toLowerCase(); return words(q).some(w => t.includes(w)) }
async function wiki(lang, q, signal) {
  const s = await getJSON(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=1&format=json&origin=*`, 6000, signal)
  const title = s?.query?.search?.[0]?.title
  if (!title || !relevant(title, q)) return null
  const j = await getJSON(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&exintro=1&explaintext=1&exsentences=3&redirects=1&titles=${encodeURIComponent(title)}&format=json&formatversion=2&origin=*`, 6000, signal)
  const pg = j?.query?.pages?.[0]
  const text = String(pg?.extract || '').replace(/\s*\([^()]{40,}\)/g, '').replace(/\s+/g, ' ').trim()
  if (!text || text.length < 40 || /may refer to|قد يشير إلى/.test(text)) return null
  return { url: pg.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`, title: `${title} · Wikipedia`, text }
}

const SITES = [['askubuntu', 'Ask Ubuntu'], ['unix', 'Unix & Linux'], ['stackoverflow', 'Stack Overflow'], ['gis', 'GIS StackExchange']]
const SE = 'https://api.stackexchange.com/2.3'
const unesc = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value }

/** The best accepted answer across a few StackExchange sites, as short text lines and code blocks. */
async function stackAnswer(q, signal) {
  const found = await Promise.all(SITES.map(([site, name]) =>
    getJSON(`${SE}/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(q)}&accepted=True&pagesize=2&site=${site}`, 7000, signal)
      .then(j => (j.items || []).map(it => ({ ...it, site, name })))
      .catch(() => [])))
  // relevance order per site; prefer the most voted among each site's top hit
  const best = found.map(list => list[0]).filter(Boolean).sort((a, b) => b.score - a.score)[0]
  if (!best?.accepted_answer_id) return null
  const j = await getJSON(`${SE}/answers/${best.accepted_answer_id}?site=${best.site}&filter=withbody`, 7000, signal)
  const body = j?.items?.[0]?.body
  if (!body) return null
  const doc = new DOMParser().parseFromString(body, 'text/html')
  const parts = []
  for (const el of doc.body.querySelectorAll('p, pre, li')) {
    if (el.closest('li') && el.tagName !== 'LI') continue
    if (el.tagName === 'PRE') { const code = el.textContent.trim(); if (code && code.length < 600) parts.push({ code }) }
    else if (!el.closest('pre')) { const t = el.textContent.replace(/\s+/g, ' ').trim(); if (t.length > 25) parts.push({ text: t }) }
    if (parts.length >= 6) break
  }
  if (!parts.length) return null
  return { url: best.link, title: unesc(best.title), site: best.name, parts }
}

const shortSentence = (s, max = 260) => { s = s.trim(); if (s.length <= max) return s; const cut = s.slice(0, max); const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('؟ ')); return (end > 80 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…') }
// keep `inline code` and commands as they are while translating the prose around them
async function toAr(s) {
  const keep = []; const masked = s.replace(/`[^`]+`/g, m => { keep.push(m); return `⟦${keep.length - 1}⟧` })
  const r = await translate(masked, 'en', 'ar').catch(() => null)
  return r?.text ? r.text.replace(/⟦\s*(\d+)\s*⟧/g, (_, i) => keep[+i] || '') : s
}

/** Free web search in the browser. Resolves with the answer text (typed out through onEvent). */
export async function webAskFree({ question, lang, onEvent, signal }) {
  const ar = lang === 'ar'
  let en = question
  if (isArabic(question)) { const t = await translate(question, 'ar', 'en').catch(() => null); if (t?.text) en = t.text }
  const kw = keywords(en) || en
  onEvent?.({ t: 'search', q: kw })
  const [wAr, wEn, st] = await Promise.all([
    ar ? wiki('ar', question, signal).catch(() => null) : null,
    wiki('en', kw, signal).catch(() => null),
    stackAnswer(kw, signal).catch(() => null)
  ])
  const w = wAr || wEn
  const sources = [w, st].filter(Boolean).map(x => ({ url: x.url, title: x.title }))
  if (sources.length) onEvent?.({ t: 'sources', list: sources })
  if (!w && !st) throw new Error('nothing found')

  const out = []
  if (w) {
    let s = shortSentence(w.text, 320)
    if (ar && w === wEn) s = await toAr(s)
    out.push(`**${ar ? 'الخلاصة' : 'In short'}:** ${s}`)
  }
  if (st) {
    out.push(`**${ar ? 'من إجابة مقبولة على ' : 'From an accepted answer on '}${st.site}:**`)
    const lines = []
    for (const p of st.parts) {
      if (p.code) { lines.push('```\n' + p.code + '\n```'); continue }
      let s = shortSentence(p.text, 220).replace(/(^|\s)(sudo [^\s,.;]+(?: [^\s,.;]+)?|\/[\w./-]{3,})/g, '$1`$2`')
      if (ar) s = await toAr(s)
      lines.push('- ' + s)
    }
    out.push(lines.join('\n'))
  }
  const text = out.join('\n\n')
  await typeOut(text, onEvent, signal)
  return text
}

/** Reveal text a few characters at a time, so a ready answer still feels written live. */
export async function typeOut(text, onEvent, signal) {
  const step = Math.max(3, Math.round(text.length / 160))
  for (let i = 0; i < text.length; i += step) {
    if (signal?.aborted) return
    onEvent?.({ t: 'text', d: text.slice(i, i + step) })
    await new Promise(r => setTimeout(r, 14))
  }
}
