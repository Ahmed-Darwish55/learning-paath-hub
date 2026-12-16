// Batch English → Arabic for imported courses ("عرّب كل المقررات"). The browser sends the English lines of ONE lesson
// at a time; the answer keeps the same order. Modern Standard Arabic, tech terms and code kept exactly as written.
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { choose } from './_model.js'
import { geminiJSON, GeminiError } from './_gemini.js'

export const config = { maxDuration: 120 }
const MODEL = process.env.TRANSLATE_MODEL || 'claude-haiku-5-5'
const SCHEMA = { type: 'object', additionalProperties: false, required: ['ar'], properties: { ar: { type: 'array', items: { type: 'string' } } } }
const SYSTEM = `You translate lines of a technical course (Linux, servers, networks, databases, GIS) from English into Modern Standard Arabic (العربية الفصحى, never dialect) for an Arabic-speaking engineer.
- Return exactly one Arabic line for every input line, in the same order ("ar" has the same length as the input).
- Keep commands, code, paths, flags, file names, product names and acronyms exactly as written (Ubuntu, SSH, PostGIS, \`ls -l\`, /etc/passwd). Keep backticks.
- Short, clear, natural Arabic; one idea per line. Do not add explanations, numbering or quotes.
- Standard vocabulary: مجلد (folder), مستخدم (user), قرص (disk), كلمة المرور (password), ثبّت (install), الخادم (server).`

export default async function handler(req, res) {
  if (!guard(req, res, { max: 400 })) return
  const texts = Array.isArray(req.body?.texts) ? req.body.texts.slice(0, 160).map(s => String(s ?? '').slice(0, 1500)) : []
  if (!texts.length) return res.status(400).send('empty')
  res.setHeader('cache-control', 'no-store')
  const USER = JSON.stringify(texts)
  try {
    if ((await choose(req)).provider === 'gemini') {
      const out = await geminiJSON({ system: SYSTEM, user: USER, schema: SCHEMA, maxTokens: 16000 })
      if (!Array.isArray(out.ar) || out.ar.length !== texts.length) return res.status(502).send('length mismatch')
      return res.status(200).json(out)
    }
    const msg = await ai().messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: USER }]
    })
    if (msg.stop_reason === 'refusal') return res.status(422).send('declined')
    const out = JSON.parse(msg.content.find(b => b.type === 'text')?.text || '{}')
    if (!Array.isArray(out.ar) || out.ar.length !== texts.length) return res.status(502).send('length mismatch')
    res.status(200).json(out)
  } catch (e) {
    res.status(e?.status === 422 ? 422 : 502).send(e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}` : 'AI error')
  }
}
