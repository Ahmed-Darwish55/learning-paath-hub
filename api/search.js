// Darwish AI: answers a question by searching the web (Claude + the web search server tool) and streams
// what happens as NDJSON lines, so the panel can show the searches, the sources and the answer as it is written:
//   {"t":"search","q":"…"}            a web search started (q = the query Claude chose)
//   {"t":"sources","list":[{url,title}]} results of that search
//   {"t":"text","d":"…"}              a piece of the answer
//   {"t":"cite","url":"…","title":"…"} the answer cites this page
//   {"t":"done"} | {"t":"error","m":"…"}
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard, MODEL } from './_lib.js'

export const config = { maxDuration: 60 }

const SYSTEM = `You are "Darwish AI", the assistant inside a company onboarding hub for a Solution Engineer (Linux, networks, Docker, PostgreSQL/PostGIS, QGIS, GeoServer).

How you work:
- Search the web for every question that is not purely about the hub itself, so the answer is current and backed by sources. One or two focused searches are usually enough; prefer official docs, man pages, Ask Ubuntu / Unix StackExchange and vendor sites.
- The user turn may include EXCERPTS from the learner's own course summaries. Use them too, and name the lesson when you do.
- Never invent facts. If the sources disagree or are unclear, say so in one line.
- Never ask for or repeat passwords, tokens or keys. Never invent company-specific facts (server names, internal hosts).

Language and style:
- If the learner writes Arabic, answer in clear, simple Modern Standard Arabic (العربية الفصحى), not dialect. Keep technical terms and commands in English.
- Never write a long sentence that mixes Arabic with several English terms. Use short bullet points: one idea per line, a short **bold label** first.
- Start with a one-line direct answer labelled **الخلاصة:** (or **In short:** in English), then the bullets.
- Commands go in \`backticks\`; a multi-line example goes in a \`\`\` fenced block.
- Be brief: at most ~8 bullets unless the learner asks for more. Don't list the sources at the end; the app shows them.`

const line = (res, o) => res.write(JSON.stringify(o) + '\n')

export default async function handler(req, res) {
  if (!guard(req, res, { max: 30 })) return
  const { question = '', history = [], context = [], lang = 'ar', lessonTitle } = req.body || {}
  const q = String(question).trim()
  if (!q) return res.status(400).send('empty question')
  const excerpts = context.slice(0, 4).map((c, i) => `<excerpt n="${i + 1}" lesson="${String(c.title || '').slice(0, 120)}">\n${String(c.text || '').slice(0, 1800)}\n</excerpt>`).join('\n')
  const messages = [
    ...history.filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.text).slice(-6).map(m => ({ role: m.role, content: String(m.text).slice(0, 3000) })),
    { role: 'user', content: `language: ${lang}\n${lessonTitle ? `current lesson: ${String(lessonTitle).slice(0, 160)}\n` : ''}${excerpts ? `\n${excerpts}\n` : ''}\nquestion: ${q.slice(0, 2000)}` }
  ]
  while (messages.length && messages[0].role !== 'user') messages.shift()

  res.setHeader('content-type', 'application/x-ndjson; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-accel-buffering', 'no')
  const seen = new Set()
  try {
    // a long search turn can pause (stop_reason "pause_turn"); send it back to let it continue
    for (let turn = 0; turn < 3; turn++) {
      const stream = ai().beta.messages.stream({
        model: MODEL,
        max_tokens: 8000,
        system: SYSTEM,
        output_config: { effort: 'low' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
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
          if (ev.delta.type === 'text_delta') line(res, { t: 'text', d: ev.delta.text })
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
    line(res, { t: 'done' })
    res.end()
  } catch (e) {
    const msg = e instanceof Anthropic.RateLimitError ? 'AI is busy, try again in a minute' : e instanceof Anthropic.APIError ? `AI error ${e.status}` : 'AI error'
    if (!res.headersSent) res.status(502).send(msg)
    else { line(res, { t: 'error', m: msg }); res.end() }
  }
}
