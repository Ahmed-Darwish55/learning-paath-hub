// Word lookup for the "select a word" popover: translation (EN ↔ AR) + a one-to-two sentence simple explanation,
// picking the sense that fits the sentence the word was selected from. Small, fast model; JSON only.
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { choose } from './_model.js'
import { geminiJSON, GeminiError } from './_gemini.js'

const MODEL = process.env.DEFINE_MODEL || 'claude-haiku-5-5'
const str = { type: 'string' }
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['translation', 'alts', 'pos', 'explain'],
  properties: { translation: str, alts: { type: 'array', items: str }, pos: str, explain: str }
}
const SYSTEM = `You are the word-lookup popover of a learning platform for an Arabic-speaking engineer (Linux, servers, GIS, AI).
The learner selected a word or short phrase. Use the sentence it came from to choose the right sense (technical sense when the sentence is technical).
- "translation": if the selection is English, its Arabic translation in Modern Standard Arabic (العربية الفصحى), 1–4 words; if it is Arabic, its English translation, 1–4 words. Keep product names, commands and acronyms as they are and add the Arabic meaning after them only if helpful.
- "alts": 0–3 other common translations in the same target language.
- "pos": part of speech in English (noun, verb, adjective, adverb, phrase, abbreviation).
- "explain": a VERY short, simple explanation in the reader's language ("ar" = Modern Standard Arabic, never dialect; "en" = plain English): 1–2 short sentences, at most 30 words, as if to a beginner, in the sense used in the sentence. Arabic lines start with an Arabic word; put any English term in its own short clause.
Never add anything else.`

export default async function handler(req, res) {
  if (!guard(req, res, { max: 120 })) return
  const { text = '', context = '', lang = 'ar' } = req.body || {}
  const sel = String(text).replace(/\s+/g, ' ').trim().slice(0, 80)
  if (!sel) return res.status(400).send('empty')
  res.setHeader('cache-control', 'no-store')
  const USER = `reader language: ${lang === 'en' ? 'en' : 'ar'}\nsentence: ${String(context).slice(0, 400)}\nselection: ${sel}`
  try {
    if ((await choose(req)).provider === 'gemini') {
      const out = await geminiJSON({ system: SYSTEM, user: USER, schema: SCHEMA, maxTokens: 600 })
      return res.status(200).json(out)
    }
    const msg = await ai().messages.create({
      model: MODEL,
      max_tokens: 400,
      system: SYSTEM,
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: USER }]
    })
    if (msg.stop_reason === 'refusal') return res.status(422).send('declined')
    const out = JSON.parse(msg.content.find(b => b.type === 'text')?.text || '{}')
    res.status(200).json(out)
  } catch (e) {
    res.status(e?.status === 422 ? 422 : 502).send(e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}` : 'AI error')
  }
}
