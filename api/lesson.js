// Lesson writer for the automatic Udemy import: ONE lecture transcript → one hub lesson with "stops" (chapters),
// a quick check per stop, commands, recap and 1–2 quiz questions. Same shape as public/data/courses/linux.json lessons.
// The browser calls this for each lecture (a few in parallel) while the extension is still reading the next ones.
import Anthropic from '@anthropic-ai/sdk'
import { ai, guard } from './_lib.js'
import { choose, claudeExtras, CHOICES } from './_model.js'
import { geminiJSON, GeminiError } from './_gemini.js'

export const config = { maxDuration: 300 }

const str = { type: 'string' }
const bi = { type: 'object', additionalProperties: false, required: ['ar', 'en'], properties: { ar: str, en: str } }
const biList = { type: 'object', additionalProperties: false, required: ['ar', 'en'], properties: { ar: { type: 'array', items: str }, en: { type: 'array', items: str } } }
const block = { type: 'object', additionalProperties: false, required: ['lead', 'items'], properties: { lead: str, items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['t', 'd'], properties: { t: str, d: str } } } } }
const blocks = { type: 'object', additionalProperties: false, required: ['ar', 'en'], properties: { ar: { type: 'array', items: block }, en: { type: 'array', items: block } } }
const cmd = { type: 'object', additionalProperties: false, required: ['c', 'ar', 'en'], properties: { c: str, ar: str, en: str } }
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['ar', 'sectionAr', 'learn', 'summary', 'points', 'cmds', 'chapters', 'quiz'],
  properties: {
    ar: str, sectionAr: str, learn: biList, summary: biList, points: biList,
    cmds: { type: 'array', items: cmd },
    chapters: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['at', 't', 'body', 'cmds', 'tip', 'warn', 'check'], properties: {
      at: str, t: bi, body: blocks, cmds: { type: 'array', items: cmd }, tip: bi, warn: bi,
      check: { type: 'object', additionalProperties: false, required: ['q', 'o', 'a', 'why'], properties: { q: bi, o: biList, a: { type: 'integer' }, why: bi } }
    } } },
    quiz: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['q', 'o', 'a', 'why'], properties: { q: bi, o: { type: 'array', items: str }, a: { type: 'integer' }, why: bi } } }
  }
}

const SYSTEM = `You turn ONE video-lecture transcript into an interactive lesson for an onboarding hub used by an Arabic-speaking engineer.
The transcript has [m:ss] time markers. Output only the JSON the schema asks for.

- "ar": short Modern Standard Arabic (فصحى) lesson title (2–6 words; English tech terms allowed). "sectionAr": the section title in Modern Standard Arabic.
- "learn": 3–5 "you will learn" lines per language.
- "chapters" = stops. Make one stop for every topic shift in the video, in order, covering EVERY point the instructor makes (not a 15% summary). Typical: 1 stop per 2–4 minutes, at least 2 for any lecture longer than 3 minutes.
  - "at": the m:ss marker where that topic starts (copy from the transcript markers).
  - "t": a 3–7 word title per language.
  - "body": 1–3 blocks per language. A block = optional "lead" sentence + "items" [{t: short term or label, d: one short sentence}]. One idea per item. Use items for lists, steps, comparisons and examples the instructor gives. If a block is just a sentence, give "lead" and empty "items".
  - "cmds": commands/config lines shown or said in that stop, exactly as typed, with a 2–5 word meaning. [] if none.
  - "tip"/"warn": one practical tip / one gotcha when the video gives one, else empty strings.
  - "check": one quick multiple-choice question on that stop (2–4 options; "a" = index of the right one; "why" one line). Practical, not trivia.
- "summary": 3–5 items per language (short). "points": 3–5 takeaways (≤ 8 words each). "cmds": all commands of the lesson.
- "quiz": 1–2 harder questions for the end-of-section quiz ("o" = plain option strings).
Arabic rules: clear, simple Modern Standard Arabic (العربية الفصحى), never dialect. Never a long sentence that mixes Arabic with several English terms; keep each English term in its own item with its own short meaning. Start Arabic lines with an Arabic word, not an English term or a path. Put commands in backticks inside text.
Add a short modern note in "tip" when the video is clearly outdated (old versions, deprecated tools).
Use only what the transcript says, fix obvious speech-to-text errors in commands, never include passwords/tokens.`

export default async function handler(req, res) {
  if (!guard(req, res, { max: 400 })) return
  const { courseTitle = '', section = '', lecture = {} } = req.body || {}
  const text = String(lecture.text || '').slice(0, 80000)
  if (!text.trim()) return res.status(400).send('no transcript')
  const USER = `Course: ${String(courseTitle).slice(0, 200)}\nSection: ${String(section).slice(0, 200)}\nLecture: ${String(lecture.title || '').slice(0, 200)} (${+lecture.min || '?'} min)\n\n<transcript>\n${text}\n</transcript>`
  try {
    const pick = await choose(req)
    // bulk course building: Opus is capped to Sonnet so one import can't eat the monthly credit
    const model = pick.choice === 'opus' ? CHOICES.sonnet.id : pick.model
    if (pick.provider === 'gemini') return res.status(200).json(await geminiJSON({ system: SYSTEM, user: USER, schema: SCHEMA, maxTokens: 32000 }))
    const stream = ai().beta.messages.stream({
      model,
      max_tokens: 24000,
      system: SYSTEM,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      ...claudeExtras(model),
      messages: [{ role: 'user', content: USER }]
    })
    const msg = await stream.finalMessage()
    if (msg.stop_reason === 'refusal') return res.status(422).send('The model declined this lecture')
    if (msg.stop_reason === 'max_tokens') return res.status(413).send('Lecture too long')
    res.status(200).json(JSON.parse(msg.content.filter(b => b.type === 'text').map(b => b.text).join('')))
  } catch (e) {
    const m = e instanceof Anthropic.RateLimitError || e?.status === 429 ? 'AI is busy, try again in a minute' : e instanceof Anthropic.APIError || e instanceof GeminiError ? `AI error ${e.status}: ${e.message}` : e instanceof SyntaxError ? 'AI returned invalid JSON' : 'AI error'
    res.status(e instanceof Anthropic.RateLimitError || e?.status === 429 ? 429 : 502).send(m)
  }
}
