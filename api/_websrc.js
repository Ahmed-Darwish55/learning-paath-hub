// Free web sources gathered on the server (no key): Wikipedia (ar + en) and accepted StackExchange answers.
// Used to give Gemini real pages to answer from when its Google Search tool isn't available on the key's plan.
const UA = { 'user-agent': 'learning-hub/1.0 (study assistant)' }
const getJSON = async (url, ms = 6000) => {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms)
  try { const r = await fetch(url, { headers: UA, signal: ac.signal }); if (!r.ok) throw new Error(r.status); return await r.json() } finally { clearTimeout(t) }
}
const strip = html => String(html || '').replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, c) => '\n```\n' + c.replace(/<[^>]+>/g, '') + '\n```\n')
  .replace(/<\/(p|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\n{3,}/g, '\n\n').trim()
const isAr = s => /[؀-ۿ]/.test(s)

async function toEnglish(q) {
  if (!isAr(q)) return q
  try {
    const j = await getJSON(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=${encodeURIComponent(q)}`, 3500)
    return (j?.[0] || []).map(x => x?.[0] || '').join('').trim() || q
  } catch { return q }
}

// a Wikipedia hit only counts when its title shares a real word with the question (avoids off-topic pages)
const words = s => String(s).toLowerCase().split(/[^\p{L}\p{N}+#.-]+/u).filter(w => w.length >= 3 && !/^(what|the|and|between|difference|how|why|with|from|this|that|ما|هو|هي|بين|الفرق|كيف|لماذا)$/.test(w))
const relevant = (title, q) => { const t = String(title).toLowerCase(); return words(q).some(w => t.includes(w)) }
async function wiki(lang, q) {
  const s = await getJSON(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=1&format=json`)
  const title = s?.query?.search?.[0]?.title
  if (!title || !relevant(title, q)) return null
  const j = await getJSON(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&exintro=1&explaintext=1&exsentences=6&redirects=1&titles=${encodeURIComponent(title)}&format=json&formatversion=2`)
  const pg = j?.query?.pages?.[0]
  if (!pg?.extract || pg.extract.length < 40) return null
  return { url: pg.fullurl, title: `${title} · Wikipedia`, text: pg.extract.slice(0, 1500) }
}

const SITES = ['askubuntu', 'unix', 'stackoverflow', 'serverfault', 'gis']
async function stack(q) {
  const lists = await Promise.all(SITES.map(site => getJSON(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(q)}&accepted=True&pagesize=1&site=${site}`).then(j => (j.items || []).map(i => ({ ...i, site }))).catch(() => [])))
  const top = lists.flat().filter(i => i.accepted_answer_id).sort((a, b) => b.score - a.score).slice(0, 2)
  const out = await Promise.all(top.map(async it => {
    const j = await getJSON(`https://api.stackexchange.com/2.3/answers/${it.accepted_answer_id}?site=${it.site}&filter=withbody`).catch(() => null)
    const body = j?.items?.[0]?.body
    return body ? { url: it.link, title: strip(it.title), text: strip(body).slice(0, 2500) } : null
  }))
  return out.filter(Boolean)
}

/** { query, sources: [{url,title,text}] } — empty sources when nothing was found or the sites were unreachable. */
export async function freeSources(question) {
  const en = await toEnglish(String(question).slice(0, 300))
  const query = en.replace(/[?؟!]/g, ' ').trim()
  const [a, b, c] = await Promise.all([isAr(question) ? wiki('ar', question).catch(() => null) : null, wiki('en', query).catch(() => null), stack(query).catch(() => [])])
  return { query, sources: [a, b, ...c].filter(Boolean).slice(0, 4) }
}
