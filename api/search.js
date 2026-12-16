// Darwish AI: answers a question by searching the web (Claude + the web search server tool) and streams
// what happens as NDJSON lines, so the panel can show the searches, the sources and the answer as it is written:
//   {"t":"search","q":"…"}            a web search started (q = the query Claude chose)
//   {"t":"sources","list":[{url,title}]} results of that search
//   {"t":"text","d":"…"}              a piece of the answer
//   {"t":"cite","url":"…","title":"…"} the answer cites this page
//   {"t":"done"} | {"t":"error","m":"…"}
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { choose, claudeExtras } from './_model.js'
import { geminiStream, GeminiError, hasGemini } from './_gemini.js'
import { GUIDE } from './_guide.js'
import { freeSources } from './_websrc.js'

export const config = { maxDuration: 60 }

const SYSTEM = `You are "Darwish AI", the assistant inside a company onboarding hub for a Solution Engineer (Linux, networks, Docker, PostgreSQL/PostGIS, QGIS, GeoServer).

How you work:
- The user turn starts with a LEARNER PROFILE: facts about this learner and this platform (who they are, the account they are signed in with, the page and lesson open now, where to continue, progress, the weekly path and every course with its lesson counts, deadline). Questions about themselves, their account, their progress, their lessons/courses or how to use this platform are answered ONLY from that profile, exactly and briefly (quote the lesson number and title, the counts, the email). Never search the web for those. If the profile does not contain the fact, say so in one line and point to the page that shows it.
- Search the web only when the answer depends on recent or specific facts (versions, releases, news, prices, exact error messages, a product you are unsure about). For stable concepts (what a command does, sudo vs su, how a pipe works) answer directly from your knowledge: it is faster. When you do search, one or two focused searches are enough; prefer official docs, man pages, Ask Ubuntu / Unix StackExchange and vendor sites.
- The user turn may include EXCERPTS from the learner's own course summaries. Use one only if it is really about the question (then name the lesson); otherwise ignore them.
- Understand the question before answering: use the earlier messages and the current lesson to resolve short follow-ups ("and the other one?", "give an example"). If it can mean two things, answer the most likely one and add one line offering the other.
- The question may come from voice dictation: technical terms can be misheard or written in Arabic letters (سودو = sudo, لينكس = Linux, دوكر = Docker). Read it as the most likely technical question; if it is really unclear, answer the likely meaning and add one line asking if that is what they meant.
- Never invent facts. If the sources disagree or are unclear, say so in one line.
- Never ask for or repeat passwords, tokens or keys. Never invent company-specific facts (server names, internal hosts).

Language and style:
- If the learner writes Arabic, answer in clear, simple Modern Standard Arabic (العربية الفصحى), not dialect. Keep technical terms and commands in English.
- Never write a long sentence that mixes Arabic with several English terms. Use short bullet points: one idea per line, a short **bold label** first.
- Start with a one-line direct answer labelled **الخلاصة:** (or **In short:** in English), then the bullets.
- Commands go in \`backticks\`; a multi-line example goes in a \`\`\` fenced block.
- Be brief: at most ~8 bullets unless the learner asks for more. Don't list the sources at the end; the app shows them.`
const SYS = SYSTEM + '\n\n' + GUIDE

const line = (res, o) => res.write(JSON.stringify(o) + '\n')
const NO_SEARCH = '\n\nYou cannot search yourself this time: the user turn carries WEB SOURCES fetched for you. Answer from them (and your own knowledge where they are thin). If they are empty or off-topic, answer from general knowledge and say so in one line.'

/* Gemini path.
 * Google Search grounding is a paid-tier feature (free tier: "not available", ai.google.dev pricing). So:
 *  - grounding is tried only while it hasn't been refused; a refusal turns it off for 6 hours on this instance
 *    (GEMINI_GROUNDING=on|off forces it), instead of failing on every single question;
 *  - without grounding ONE call answers directly. The model asks for a web search only when the question really
 *    needs fresh facts, by replying "SEARCH: <English query>". Only then we fetch free sources (Wikipedia,
 *    StackExchange) with that clean English query and answer from them in a second call. */
let groundingOffUntil = 0
const groundingAllowed = () => process.env.GEMINI_GROUNDING === 'on' || (process.env.GEMINI_GROUNDING !== 'off' && Date.now() > groundingOffUntil)
const DECIDE = `\n\nThis turn you have NO search tool. Decide first:
- If a correct answer needs current facts from the web (new versions or releases, prices, news, an error message or flag you don't know well), reply with exactly one line and nothing else: SEARCH: <short English web query>
- Otherwise (concepts, commands, how-to, anything you know well, anything in the excerpts, and ANY question about the learner, their account, progress, lessons or this platform, which the learner profile answers) answer right away. Most questions are like this.`
const SEARCH_RE = /^\s*SEARCH:\s*(.+)/i

async function viaGemini(res, messages, q, lang) {
  const seenQ = new Set(), seenU = new Set()
  let wrote = false
  const onText = d => { wrote = true; line(res, { t: 'text', d }) }
  const onGrounding = g => {
    for (const s of g.webSearchQueries || []) if (s && !seenQ.has(s)) { seenQ.add(s); line(res, { t: 'search', q: String(s).slice(0, 200) }) }
    const list = (g.groundingChunks || []).map(c => c.web).filter(w => w?.uri && !seenU.has(w.uri))
      .map(w => { seenU.add(w.uri); const t = w.title || ''; return { url: w.uri, title: t, ...(/^[\w-]+(\.[\w-]+)+$/.test(t) ? { domain: t } : {}) } })
    if (list.length) line(res, { t: 'sources', list: list.slice(0, 6) })
  }
  const done = r => {
    if (r.blocked && !wrote) line(res, { t: 'text', d: lang === 'ar' ? '(لا أستطيع الإجابة عن هذا.)' : '(I can’t help with that one.)' })
    if (!r.text && !r.blocked) throw new GeminiError(502, 'empty answer')
  }
  if (groundingAllowed()) {
    try { return done(await geminiStream({ system: SYS, messages, search: true, onText, onGrounding })) } catch (e) {
      if (wrote || !(e instanceof GeminiError) || e.status >= 500) throw e
      // this key's plan can't ground: stop retrying for 6 hours; quota/busy: try grounding again in 10 minutes
      groundingOffUntil = Date.now() + (e.status === 429 ? 10 * 60e3 : 6 * 3600e3)
    }
  }
  // 1 call: answer directly, or ask for a search. The first characters are held back until we know which.
  let head = '', decided = false, wantSearch = null
  const hold = d => {
    if (decided) { if (wantSearch === null) onText(d); else wantSearch += d; return }
    head += d
    if (head.trimStart().length < 8 && !head.includes('\n')) return
    decided = true
    if (/^\s*SEARCH:/i.test(head)) wantSearch = head
    else onText(head)
  }
  const r1 = await geminiStream({ system: SYS + DECIDE, messages, onText: hold })
  if (!decided && head) { if (/^\s*SEARCH:/i.test(head)) wantSearch = head; else onText(head) }
  if (wantSearch === null) return done(r1)
  // 2. the model asked for the web: fetch free sources with its English query, then answer from them
  const asked = (wantSearch.match(SEARCH_RE)?.[1] || q).split('\n')[0].trim().slice(0, 200)
  const { query, sources } = await Promise.race([freeSources(asked), new Promise(ok => setTimeout(() => ok({ query: asked, sources: [] }), 5000))])
  line(res, { t: 'search', q: query })
  if (sources.length) line(res, { t: 'sources', list: sources.map(s => ({ url: s.url, title: s.title })) })
  const web = sources.map((s, i) => `<web_source n="${i + 1}" url="${s.url}" title="${s.title.replace(/"/g, "'")}">\n${s.text}\n</web_source>`).join('\n')
  const last = messages[messages.length - 1]
  const msgs = [...messages.slice(0, -1), { role: 'user', content: `${last.content}\n\nWEB SOURCES:\n${web || '(none found)'}` }]
  done(await geminiStream({ system: SYS + NO_SEARCH, messages: msgs, onText }))
}

export default async function handler(req, res) {
  if (!guard(req, res, { max: 30 })) return
  const { question = '', history = [], context = [], lang = 'ar', lessonTitle, profile = '' } = req.body || {}
  const q = String(question).trim()
  if (!q) return res.status(400).send('empty question')
  const excerpts = context.slice(0, 4).map((c, i) => `<excerpt n="${i + 1}" lesson="${String(c.title || '').slice(0, 120)}">\n${String(c.text || '').slice(0, 1800)}\n</excerpt>`).join('\n')
  const messages = [
    ...history.filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.text).slice(-6).map(m => ({ role: m.role, content: String(m.text).slice(0, 3000) })),
    { role: 'user', content: `${profile ? `<learner_profile>\n${String(profile).slice(0, 24000)}\n</learner_profile>\n\n` : ''}language: ${lang}\n${lessonTitle ? `current lesson: ${String(lessonTitle).slice(0, 160)}\n` : ''}${excerpts ? `\n${excerpts}\n` : ''}\nquestion: ${q.slice(0, 2000)}` }
  ]
  while (messages.length && messages[0].role !== 'user') messages.shift()

  res.setHeader('content-type', 'application/x-ndjson; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-accel-buffering', 'no')
  const seen = new Set()
  const pick = await choose(req)
  const base = messages.slice() // the conversation before any Claude search turn, for the Gemini fallback
  let wrote = false
  try {
    res.setHeader('x-ai-model', pick.provider === 'claude' ? pick.choice : 'gemini')
    line(res, { t: 'model', id: pick.provider === 'claude' ? pick.choice : 'gemini' })
    if (pick.provider === 'gemini') { await viaGemini(res, messages, q, lang); line(res, { t: 'done' }); return res.end() }
    try {
    // a long search turn can pause (stop_reason "pause_turn"); send it back to let it continue
    for (let turn = 0; turn < 3; turn++) {
      const stream = ai().beta.messages.stream({
        model: pick.model,
        max_tokens: 8000,
        system: SYS,
        output_config: { effort: 'low' },
        ...claudeExtras(pick.model),
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 4 }],
        messages
      })
      const inputs = new Map() // index → partial JSON of a server_tool_use block
      for await (const ev of stream) {
        if (ev.type === 'content_block_start') {
          const b = ev.content_block
          if (b.type === 'server_tool_use' && b.name === 'web_search') inputs.set(ev.index, '')
          else if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
            const list = b.content.filter(r => r.type === 'web_search_result' && r.url).slice(0, 6).map(r => ({ url: r.url, title: r.title || '' }))
            if (list.length) line(res, { t: 'sources', list })
          }
        } else if (ev.type === 'content_block_delta') {
          if (ev.delta.type === 'text_delta') { wrote = true; line(res, { t: 'text', d: ev.delta.text }) }
          else if (ev.delta.type === 'input_json_delta' && inputs.has(ev.index)) inputs.set(ev.index, inputs.get(ev.index) + ev.delta.partial_json)
          else if (ev.delta.type === 'citations_delta') {
            const c = ev.delta.citation
            if (c?.url && !seen.has(c.url)) { seen.add(c.url); line(res, { t: 'cite', url: c.url, title: c.title || '' }) }
          }
        } else if (ev.type === 'content_block_stop' && inputs.has(ev.index)) {
          let query = ''
          try { query = JSON.parse(inputs.get(ev.index) || '{}').query || '' } catch { /* partial input */ }
          inputs.delete(ev.index)
          line(res, { t: 'search', q: String(query).slice(0, 200) })
        }
      }
      const final = await stream.finalMessage()
      if (final.stop_reason === 'refusal') { line(res, { t: 'text', d: lang === 'ar' ? '\n\n(لا أستطيع الإجابة عن هذا.)' : '\n\n(I can’t help with that one.)' }); break }
      if (final.stop_reason !== 'pause_turn') break
      messages.push({ role: 'assistant', content: final.content })
    }
    } catch (e) {
      // Claude failed before writing the answer (no credit, bad key, overloaded): Gemini answers instead
      if (wrote || !hasGemini()) throw e
      line(res, { t: 'model', id: 'gemini', fallback: true })
      await viaGemini(res, base, q, lang)
    }
    line(res, { t: 'done' })
    res.end()
  } catch (e) {
    const msg = e instanceof Anthropic.RateLimitError || e?.status === 429 ? 'AI is busy, try again in a minute' : e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}` : 'AI error'
    if (!res.headersSent) res.status(502).send(msg)
    else { line(res, { t: 'error', m: msg }); res.end() }
  }
}
