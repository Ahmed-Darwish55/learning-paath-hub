// Google Gemini as a second AI provider (used when ANTHROPIC_API_KEY is missing and GEMINI_API_KEY is set).
// Plain REST calls to the Gemini API (generativelanguage.googleapis.com); the key stays on the server.
export const hasGemini = () => !!process.env.GEMINI_API_KEY
const BASE = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta'
// tried in order; a model that this key can't use (404/403 "not found / not available") falls through to the next
export const GEMINI_MODELS = [...new Set([process.env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'].filter(Boolean))]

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

async function post(model, method, body, signal) {
  const r = await fetch(`${BASE}/models/${encodeURIComponent(model)}:${method}`, {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body)
  })
  if (!r.ok) throw new GeminiError(r.status, await r.text().catch(() => ''))
  return r
}
const modelMissing = e => e instanceof GeminiError && (e.status === 404 || (e.status === 400 && /models\/[\w.-]+ is not found|not found for api version|unknown model|model .* (is )?not (found|available)/i.test(e.body)))

/** First model in GEMINI_MODELS that answers. */
async function withModel(fn) {
  let last
  for (const m of GEMINI_MODELS) {
    // a model this key can't use, or whose free quota is used up (429), hands over to the next one
    try { return await fn(m) } catch (e) { last = e; if (!modelMissing(e) && !(e instanceof GeminiError && e.status === 429)) throw e }
  }
  throw last
}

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
  const r = await withModel(m => post(m, 'streamGenerateContent?alt=sse', body, signal))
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
    const r = await withModel(m => post(m, 'generateContent', { ...base, generationConfig: { maxOutputTokens: maxTokens, responseMimeType: 'application/json', ...gen } }, signal))
    const j = await r.json()
    const c = j.candidates?.[0]
    if (!c || c.finishReason === 'SAFETY' || j.promptFeedback?.blockReason) throw new GeminiError(422, 'declined')
    if (c.finishReason === 'MAX_TOKENS') throw new GeminiError(413, 'too long')
    const text = (c.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('')
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''))
  }
  try { return await call({ responseJsonSchema: schema }) } catch (e) {
    // older models only take the OpenAPI subset: ask for the shape in words instead
    if (!(e instanceof GeminiError && e.status === 400)) throw e
    base.systemInstruction.parts[0].text = system + `\n\nReturn ONLY JSON matching this JSON Schema:\n${JSON.stringify(schema)}`
    return call({})
  }
}
