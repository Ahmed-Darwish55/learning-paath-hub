// Clean up a voice-dictated question before it is sent: speech recognition (ar-EG) often mishears English tech terms
// or writes them in Arabic letters (سودو, لينكس, دوكر). Returns the same question with the terms fixed; never answers it.
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { choose } from './_model.js'
import { geminiJSON, GeminiError } from './_gemini.js'

const MODEL = process.env.DEFINE_MODEL || 'claude-haiku-5-5'
const SCHEMA = { type: 'object', additionalProperties: false, required: ['text'], properties: { text: { type: 'string' } } }
const SYSTEM = `You fix a speech-to-text transcript of a learner's question to a study assistant (topics: Linux, Ubuntu, servers, networks, Docker, PostgreSQL/PostGIS, QGIS, GeoServer, GIS, AI).
The learner speaks Egyptian Arabic mixed with English technical terms; the recogniser often mishears those terms or writes them in Arabic letters.
- Write every technical term, command, product name and acronym in English: سودو→sudo, اس يو→su, لينكس→Linux, اوبونتو→Ubuntu, دوكر→Docker, بوستجرس→PostgreSQL, بوست جيس→PostGIS, كيو جي آي اس→QGIS, جيو سيرفر→GeoServer, تشمود/شمود→chmod, اس اس اتش→SSH, اي بي→IP, دي ان اس→DNS, بايب→pipe, جريب→grep.
- Fix words that were clearly misheard, using the topic list to choose the most likely meaning. Fix spacing and add the question mark.
- Keep the learner's own wording, dialect and meaning. Do not answer, explain, translate the whole question or add anything.
- If the transcript is already fine, return it unchanged.
Return {"text": "..."}.`

export default async function handler(req, res) {
  if (!guard(req, res, { max: 120 })) return
  const text = String(req.body?.text || '').replace(/\s+/g, ' ').trim().slice(0, 600)
  if (!text) return res.status(400).send('empty')
  res.setHeader('cache-control', 'no-store')
  try {
    if ((await choose(req)).provider === 'gemini') return res.status(200).json(await geminiJSON({ system: SYSTEM, user: text, schema: SCHEMA, maxTokens: 1500 }))
    const msg = await ai().messages.create({
      model: MODEL, max_tokens: 800, system: SYSTEM,
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: text }]
    })
    if (msg.stop_reason === 'refusal') return res.status(200).json({ text })
    res.status(200).json(JSON.parse(msg.content.find(b => b.type === 'text')?.text || '{}'))
  } catch (e) {
    res.status(502).send(e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}` : 'AI error')
  }
}
