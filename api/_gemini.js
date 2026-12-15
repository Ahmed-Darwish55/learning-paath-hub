// Google Gemini as the AI provider when ANTHROPIC_API_KEY is missing. Plain REST calls to the Gemini API
// (generativelanguage.googleapis.com); keys stay on the server.
//
// The chain, smartest first (Ahmed's choice, 15 Dec):
//   1. GEMINI_API_KEY (paid through the Google AI Ultra monthly credits): Gemini 4 Neon (near Carbon's reasoning,
//      faster and cheaper), Carbon, 3.1 Pro, then the Flash-class models (4 Hydrogen first).
//      Paid-only models are refused once on a free key and then skipped for a while; an unknown id rests 6 h.
//   2. GEMINI_FREE_API_KEY (optional second key from a project WITHOUT billing): the free Flash models.
//   3. Free backups in ./_providers.js (Groq, OpenRouter) when every Gemini option is out of quota.
// A model or key that is refused (quota 429, not on this plan 400/403, missing 404) rests for a while instead
// of being asked again on every question.
import { backupStream, backupJSON, backups } from './_providers.js'
export const hasGemini = () => !!(process.env.GEMINI_API_KEY || process.env.GEMINI_FREE_API_KEY || backups().length)
const BASE = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta'
const FLASH = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash']
const list = (env, dflt) => [...new Set([...(process.env[env] || '').split(',').map(s => s.trim()), ...dflt].filter(Boolean))]
// GEMINI_MODEL(S) puts models in front of the defaults
export const GEMINI_MODELS = list('GEMINI_MODELS', [process.env.GEMINI_MODEL, 'gemini-4-neon', 'gemini-4-carbon', 'gemini-3.1-pro-preview', ...FLASH])
const FREE_MODELS = list('GEMINI_FREE_MODELS', ['gemini-2.5-pro', ...FLASH])
const KEYS = () => [
  ...(process.env.GEMINI_API_KEY ? [{ id: 'main', key: process.env.GEMINI_API_KEY, models: GEMINI_MODELS }] : []),
  ...(process.env.GEMINI_FREE_API_KEY ? [{ id: 'free', key: process.env.GEMINI_FREE_API_KEY, models: FREE_MODELS }] : [])
]
const rest = new Map() // "key/model" → time it may be tried again
const resting = k => (rest.get(k) || 0) > Date.now()
/** First model that would be asked now (for /api/health). */
export const activeModel = () => {
  for (const k of KEYS()) for (const m of k.models) if (!resting(`${k.id}/${m}`)) return m
  return backups()[0]?.model() || GEMINI_MODELS[0]
}

export class GeminiError extends Error {
  constructor(status, body) { super(`Gemini ${status}: ${String(body).slice(0, 300)}`); this.status = status; this.body = String(body) }
}

/** Claude-style messages ({role, content: string | blocks}) → Gemini contents. Images: {type:'image', source:{media_type, data}}. */
export function toContents(messages) {
  return messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: (typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content).map(b =>
      b.type === 'image' ? { inline_data: { mime_type: b.source.media_type, data: b.source.data } } : { text: String(b.text ?? '') })
  }))
}

async function post(k, model, method, body, signal) {
  const r = await fetch(`${BASE}/models/${encodeURIComponent(model)}:${method}`, {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': k.key },
    body: JSON.stringify(body)
  })
  if (!r.ok) throw new GeminiError(r.status, await r.text().catch(() => ''))
  return r
}
const modelMissing = e => e instanceof GeminiError && (e.status === 404 || (e.status === 400 && /models\/[\w.-]+ is not found|not found for api version|unknown model|model .* (is )?not (found|available)/i.test(e.body)))
// how long a refused key/model rests; null = a real error that the next model would hit too (bad request, safety)
const restMs = e => {
  if (!(e instanceof GeminiError)) return null
  if (modelMissing(e)) return 6 * 3600e3
  if (e.status === 429) return /per.?day|daily|PerDay/i.test(e.body) ? 60 * 60e3 : 2 * 60e3
  if (e.status === 403 || (e.status === 400 && /free.?tier|billing|not available|limit: 0|quota/i.test(e.body))) return 30 * 60e3
  if (e.status >= 500) return 60e3
  return null
}

/** First key/model that answers; every refusal hands over to the next one. Throws the last refusal. */
async function withModel(fn, { search = false } = {}) {
  let last = new GeminiError(429, 'every Gemini key/model is resting or missing')
  for (const k of KEYS()) {
    if (search && k.id === 'free') continue // grounding is a paid feature: no point asking the free key
    for (const m of k.models) {
      const id = `${k.id}/${m}`
      if (resting(id)) continue
      try { return await fn(k, m) } catch (e) {
        const ms = restMs(e)
        if (ms === null) throw e
        rest.set(id, Date.now() + ms); last = e
      }
    }
  }
  throw last
}
const outOfGemini = e => e instanceof GeminiError && restMs(e) !== null

/**
 * Stream an answer. onText(piece) for each text piece; onGrounding(meta) whenever a chunk carries groundingMetadata
 * (webSearchQueries, groundingChunks[{web:{uri,title}}]). search: true adds the Google Search tool. Returns the full text.
 */
export async function geminiStream({ system, messages, search = false, maxTokens = 8000, onText, onGrounding, signal }) {
  const body = {
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    contents: toContents(messages),
    ...(search ? { tools: [{ google_search: {} }] } : {}),
    generationConfig: { maxOutputTokens: maxTokens }
  }
  let r
  try { r = await withModel((k, m) => post(k, m, 'streamGenerateContent?alt=sse', body, signal), { search }) } catch (e) {
    // every Gemini option is out: free backups answer (they can't search; search.js then fetches sources itself)
    if (search || !outOfGemini(e) || !backups().length) throw e
    return backupStream({ system, messages, maxTokens, onText, signal })
  }
  const rd = r.body.getReader(), dec = new TextDecoder()
  let buf = '', all = '', blocked = false
  const handle = ln => {
    if (!ln.startsWith('data:')) return
    let j; try { j = JSON.parse(ln.slice(5)) } catch { return }
    const c = j.candidates?.[0]
    if (j.promptFeedback?.blockReason || c?.finishReason === 'SAFETY' || c?.finishReason === 'PROHIBITED_CONTENT') blocked = true
    for (const p of c?.content?.parts || []) if (p.text && !p.thought) { all += p.text; onText?.(p.text) }
    if (c?.groundingMetadata) onGrounding?.(c.groundingMetadata)
  }
  for (;;) {
    const { value, done } = await rd.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n'); buf = lines.pop()
    lines.forEach(l => handle(l.trim()))
  }
  handle(buf.trim())
  return { text: all, blocked }
}

/** One JSON answer that follows `schema` (JSON Schema). */
export async function geminiJSON({ system, user, schema, maxTokens = 8000, signal }) {
  const base = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }] }
  const call = async gen => {
    const r = await withModel((k, m) => post(k, m, 'generateContent', { ...base, generationConfig: { maxOutputTokens: maxTokens, responseMimeType: 'application/json', ...gen } }, signal))
    const j = await r.json()
    const c = j.candidates?.[0]
    if (!c || c.finishReason === 'SAFETY' || j.promptFeedback?.blockReason) throw new GeminiError(422, 'declined')
    if (c.finishReason === 'MAX_TOKENS') throw new GeminiError(413, 'too long')
    const text = (c.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('')
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''))
  }
  try {
    try { return await call({ responseJsonSchema: schema }) } catch (e) {
      // older models only take the OpenAPI subset: ask for the shape in words instead
      if (!(e instanceof GeminiError && e.status === 400) || outOfGemini(e)) throw e
      base.systemInstruction.parts[0].text = system + `\n\nReturn ONLY JSON matching this JSON Schema:\n${JSON.stringify(schema)}`
      return await call({})
    }
  } catch (e) {
    if (!outOfGemini(e) || !backups().length) throw e
    return backupJSON({ system, user, schema, maxTokens, signal })
  }
}
