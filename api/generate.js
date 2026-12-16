// Course generator: one section of lecture transcripts → lessons (bilingual summaries, key points, commands) + quiz,
// in the exact JSON shape of public/data/courses/*.json. The browser calls this once per section.
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { choose, claudeExtras, CHOICES } from './_model.js'
import { geminiJSON, GeminiError } from './_gemini.js'

export const config = { maxDuration: 300 }

const bi = { type: 'object', additionalProperties: false, required: ['ar', 'en'], properties: { ar: { type: 'string' }, en: { type: 'string' } } }
const biList = { type: 'object', additionalProperties: false, required: ['ar', 'en'], properties: { ar: { type: 'array', items: { type: 'string' } }, en: { type: 'array', items: { type: 'string' } } } }
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['title', 'summary', 'lessons', 'quiz'],
  properties: {
    title: bi,
    summary: bi,
    lessons: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['lec', 'title', 'ar', 'min', 'summary', 'points', 'cmds'], properties: {
      lec: { type: 'string' }, title: { type: 'string' }, ar: { type: 'string' }, min: { type: 'integer' },
      summary: biList, points: biList,
      cmds: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['c', 'ar', 'en'], properties: { c: { type: 'string' }, ar: { type: 'string' }, en: { type: 'string' } } } }
    } } },
    quiz: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['q', 'o', 'a', 'why'], properties: {
      q: bi, o: { type: 'array', items: { type: 'string' } }, a: { type: 'integer' }, why: bi
    } } }
  }
}

const SYSTEM = `You turn video-lecture transcripts into study notes for an onboarding hub. Output only the JSON the schema asks for.

For every lecture write one lesson:
- "lec": the lecture id you were given; "title": the original English title; "ar": a short Modern Standard Arabic (فصحى) title (2–6 words, English tech terms allowed).
- "min": estimated minutes from the transcript length (~140 spoken words per minute), at least 1.
- "summary.ar": 3–6 items in clear, simple Modern Standard Arabic (العربية الفصحى), never dialect. One idea per item. Never a long sentence that mixes Arabic with many English terms; keep terms in English but give each its own short item. "summary.en": the same ideas in plain English.
- "points": 3–5 very short takeaways per language (max ~8 words each).
- "cmds": every shell command / config line actually shown or said, exactly as typed, with a 2–5 word meaning in each language. Empty array if none.
Then write 3–6 quiz questions for the whole section ("o" = 2–4 options, "a" = index of the right option, "why" = one-line reason). Prefer practical questions (which command, what happens if) over trivia.
Rules: use only what the transcript says, fix obvious speech-to-text errors in commands, never include passwords/tokens even if the instructor shows one.`

export default async function handler(req, res) {
  if (!guard(req, res, { max: 60 })) return
  const { courseTitle = '', section = '', lectures = [] } = req.body || {}
  if (!Array.isArray(lectures) || !lectures.length) return res.status(400).send('no lectures')
  const body = lectures.slice(0, 30).map(l => `<lecture id="${String(l.id || '').slice(0, 40)}" title="${String(l.title || '').replace(/"/g, "'").slice(0, 200)}">\n${String(l.text || '').slice(0, 60000)}\n</lecture>`).join('\n')
  const USER = `Course: ${String(courseTitle).slice(0, 200)}\nSection: ${String(section).slice(0, 200)}\n\n${body}`
  try {
    const pick = await choose(req)
    // bulk course building: Opus is capped to Sonnet so one import can't eat the monthly credit
    const model = pick.choice === 'opus' ? CHOICES.sonnet.id : pick.model
    if (pick.provider === 'gemini') return res.status(200).json(await geminiJSON({ system: SYSTEM, user: USER, schema: SCHEMA, maxTokens: 32000 }))
    const stream = ai().beta.messages.stream({
      model,
      max_tokens: 32000,
      system: SYSTEM,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      ...claudeExtras(model),
      messages: [{ role: 'user', content: USER }]
    })
    const msg = await stream.finalMessage()
    if (msg.stop_reason === 'refusal') return res.status(422).send('The model declined this section')
    if (msg.stop_reason === 'max_tokens') return res.status(413).send('Section too long, split it into smaller parts')
    const text = msg.content.filter(b => b.type === 'text').map(b => b.text).join('')
    res.status(200).json(JSON.parse(text))
  } catch (e) {
    const msg = e instanceof Anthropic.RateLimitError || e?.status === 429 ? 'AI is busy, try again in a minute' : e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}: ${e.message}` : e instanceof SyntaxError ? 'AI returned invalid JSON' : 'AI error'
    res.status(502).send(msg)
  }
}
