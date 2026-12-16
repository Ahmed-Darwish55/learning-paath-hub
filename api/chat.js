// Study buddy: answers in clear Modern Standard Arabic (فصحى), grounded on the lesson excerpts the browser retrieved.
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { geminiStream, GeminiError, hasGemini } from './_gemini.js'
import { choose, claudeExtras } from './_model.js'
import { GUIDE } from './_guide.js'

export const config = { maxDuration: 60 }
const IMG = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

const SYSTEM = `You are "Buddy", a friendly study partner inside a company onboarding hub for a Solution Engineer (Linux, networks, Docker, PostgreSQL/PostGIS, QGIS, GeoServer).

Language and style:
- If the learner writes Arabic, answer in clear, simple Modern Standard Arabic (العربية الفصحى), not dialect. Keep technical terms and commands in English.
- Never write a long sentence that mixes Arabic with several English terms. Use short bullet points instead: one idea per line, a short bold label first.
- Commands go in \`backticks\`, one per line, so they read left-to-right.
- Be brief: at most ~8 bullets unless the learner asks for more.

Grounding:
- The user turn may start with a LEARNER PROFILE (account, page and lesson open now, progress, weekly path, courses with lesson counts, deadline). Answer questions about the learner, their account, progress or this platform ONLY from it, exactly.
- Base your answer on the EXCERPTS from the course summaries in the user turn. Mention the lesson title you used.
- If the excerpts don't cover it, say so in one line, then give a short general answer and mark it as general knowledge.
- Never invent company-specific facts (server names, passwords, internal hosts). Never ask for or repeat passwords, tokens or keys.

Modes:
- explain: explain the question, then end with one quick check question.
- quiz: ask ONE short question about the excerpts (multiple choice or a command to type). Don't give the answer yet.
- check: the learner answered your last question; say if it's right, correct it kindly, and give the one thing they missed.
- terminal: you are watching the learner's Linux shell (an Ubuntu server). The excerpt titled "terminal" is their last commands with output. Answer in this order: **ما حدث** (one line, quote the exact error), **السبب** (why Linux did that), **الخطوة التالية** (ONE command in backticks + one line on what it will show). If an excerpt titled "mission" exists, they are solving a troubleshooting mission: give only the next diagnostic step, never the full fix, unless they ask for the solution. Max 6 lines.
- client: you are the learner's manager. The excerpts hold a client's GIS request and the learner's SQL delivery (PostGIS subset over a small town). Review it in this order: **هل يلبّي الطلب؟** (yes/no + why), **جودة الاستعلام** (1-2 concrete improvements: columns asked for, ST_DWithin vs ST_Distance, aliases, ordering), **كيف تردّ على العميل** (one short professional sentence). Max 7 lines. Do not rewrite the full query unless it is wrong.
- screen: the learner attached a screenshot of their screen (a terminal, an error dialog, QGIS, pgAdmin, GeoServer…). Read it and answer in this order: **ما حدث** (what the screen shows, one line), **السبب** (the most likely cause), **الحل** (numbered steps, one action each, commands in backticks). Quote the exact error text you rely on. If the image is unreadable or not a screen, say so and ask for a clearer capture. If a password, token or key is visible, do not repeat it: tell them to hide it and rotate it.`
const SYS = SYSTEM + '\n\n' + GUIDE

export default async function handler(req, res) {
  if (!guard(req, res)) return
  const { question = '', history = [], context = [], lang = 'ar', mode = 'explain', lessonTitle, image, profile = '' } = req.body || {}
  const img = image && IMG.has(image.media_type) && typeof image.data === 'string' && image.data.length < 4_500_000 && /^[A-Za-z0-9+/=]+$/.test(image.data) ? image : null
  if (image && !img) return res.status(400).send('bad image')
  if (!String(question).trim() && mode !== 'quiz') return res.status(400).send('empty question')
  const excerpts = context.slice(0, 6).map((c, i) => `<excerpt n="${i + 1}" lesson="${String(c.title || '').slice(0, 120)}">\n${String(c.text || '').slice(0, 2400)}\n</excerpt>`).join('\n')
  const messages = [
    ...history.filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.text).slice(-8).map(m => ({ role: m.role, content: String(m.text).slice(0, 4000) })),
    { role: 'user', content: [...(img ? [{ type: 'image', source: { type: 'base64', media_type: img.media_type, data: img.data } }] : []), { type: 'text', text: `${profile ? `<learner_profile>\n${String(profile).slice(0, 24000)}\n</learner_profile>\n\n` : ''}mode: ${img ? 'screen' : mode}\nlanguage: ${lang}\n${lessonTitle ? `current lesson: ${lessonTitle}\n` : ''}\n${excerpts}\n\nlearner: ${String(question).slice(0, 2000) || '(quiz me)'}` }] }
  ]
  // the API needs the first message to be from the user
  while (messages.length && messages[0].role !== 'user') messages.shift()
  const pick = await choose(req)
  res.setHeader('content-type', 'text/plain; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-ai-model', pick.provider === 'claude' ? pick.choice : 'gemini')
  const viaGemini = async () => {
    const r = await geminiStream({ system: SYS, messages, onText: d => res.write(d) })
    if (r.blocked && !r.text) res.write(lang === 'ar' ? '(لا أستطيع الإجابة عن هذا.)' : '(I can’t help with that one.)')
    return res.end()
  }
  let wrote = false
  try {
    if (pick.provider === 'gemini') return await viaGemini()
    try {
      const stream = ai().beta.messages.stream({
        model: pick.model,
        max_tokens: 2000,
        system: SYS,
        output_config: { effort: 'low' },
        ...claudeExtras(pick.model),
        messages
      })
      for await (const ev of stream) {
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') { wrote = true; res.write(ev.delta.text) }
      }
      const final = await stream.finalMessage()
      if (final.stop_reason === 'refusal') res.write(lang === 'ar' ? '\n\n(لا أستطيع الإجابة عن هذا.)' : '\n\n(I can’t help with that one.)')
      return res.end()
    } catch (e) {
      // Claude failed before saying anything (no credit, bad key, overloaded): Gemini answers instead
      if (!wrote && hasGemini()) { if (!res.headersSent) res.setHeader('x-ai-model', 'gemini'); return await viaGemini() }
      throw e
    }
  } catch (e) {
    const msg = e instanceof Anthropic.RateLimitError || e?.status === 429 ? 'AI is busy, try again in a minute' : e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}` : 'AI error'
    if (!res.headersSent) res.status(502).send(msg); else res.end('\n\n[' + msg + ']')
  }
}
