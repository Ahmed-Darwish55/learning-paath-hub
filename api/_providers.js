// Backup AI providers that speak the OpenAI "chat completions" format (free tiers).
// Used only after every Gemini model/key is out of quota or unavailable. Order = order below; a provider
// without its key is skipped. A provider that runs out (429) or fails rests for a few minutes, then is tried again.
//   GROQ_API_KEY        console.groq.com   (GROQ_MODEL, default openai/gpt-oss-120b)
//   OPENROUTER_API_KEY  openrouter.ai      (OPENROUTER_MODEL, default openrouter/free = picks a free model)
export const PROVIDERS = [
  { id: 'groq', key: 'GROQ_API_KEY', base: 'https://api.groq.com/openai/v1', model: () => process.env.GROQ_MODEL || 'openai/gpt-oss-120b', vision: false },
  { id: 'openrouter', key: 'OPENROUTER_API_KEY', base: 'https://openrouter.ai/api/v1', model: () => process.env.OPENROUTER_MODEL || 'openrouter/free', vision: false }
]
export const backups = ({ images = false } = {}) => PROVIDERS.filter(p => process.env[p.key] && (!images || p.vision) && !resting(p.id))

const rest = new Map() // id → time it may be tried again
export const resting = id => (rest.get(id) || 0) > Date.now()
export const restFor = (id, ms) => rest.set(id, Date.now() + ms)

export class ProviderError extends Error {
  constructor(id, status, body) { super(`${id} ${status}: ${String(body).slice(0, 300)}`); this.status = status; this.body = String(body) }
}

/** Claude-style messages → OpenAI messages (images become image_url parts). */
const toOpenAI = (system, messages) => [
  ...(system ? [{ role: 'system', content: system }] : []),
  ...messages.map(m => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: typeof m.content === 'string' ? m.content : m.content.map(b => b.type === 'image'
      ? { type: 'image_url', image_url: { url: `data:${b.source.media_type};base64,${b.source.data}` } }
      : { type: 'text', text: String(b.text ?? '') })
  }))
]

async function call(p, body, signal) {
  const r = await fetch(`${process.env[`${p.id.toUpperCase()}_BASE_URL`] || p.base}/chat/completions`, {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env[p.key]}`, 'x-title': 'Learning Hub' },
    body: JSON.stringify({ model: p.model(), ...body })
  })
  if (!r.ok) {
    const t = await r.text().catch(() => '')
    restFor(p.id, r.status === 429 ? 10 * 60e3 : r.status === 401 || r.status === 403 ? 60 * 60e3 : 2 * 60e3)
    throw new ProviderError(p.id, r.status, t)
  }
  return r
}

/** Stream from the first backup that answers. Returns { text, blocked, provider } or throws the last error. */
export async function backupStream({ system, messages, maxTokens = 8000, onText, signal }) {
  const images = messages.some(m => Array.isArray(m.content) && m.content.some(b => b.type === 'image'))
  let last = new ProviderError('backup', 503, 'no backup provider configured')
  for (const p of backups({ images })) {
    let r
    try { r = await call(p, { messages: toOpenAI(system, messages), max_tokens: maxTokens, stream: true }, signal) } catch (e) { last = e; continue }
    const rd = r.body.getReader(), dec = new TextDecoder()
    let buf = '', all = ''
    const handle = ln => {
      if (!ln.startsWith('data:')) return
      const d = ln.slice(5).trim()
      if (d === '[DONE]') return
      let j; try { j = JSON.parse(d) } catch { return }
      const piece = j.choices?.[0]?.delta?.content
      if (piece) { all += piece; onText?.(piece) }
    }
    for (;;) {
      const { value, done } = await rd.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      const lines = buf.split('\n'); buf = lines.pop()
      lines.forEach(l => handle(l.trim()))
    }
    handle(buf.trim())
    if (all) return { text: all, blocked: false, provider: p.id }
    restFor(p.id, 2 * 60e3); last = new ProviderError(p.id, 502, 'empty answer')
  }
  throw last
}

/** One JSON answer (the schema is given in words; JSON mode on). */
export async function backupJSON({ system, user, schema, maxTokens = 8000, signal }) {
  let last = new ProviderError('backup', 503, 'no backup provider configured')
  for (const p of backups()) {
    try {
      const r = await call(p, {
        messages: toOpenAI(`${system}\n\nReturn ONLY JSON matching this JSON Schema:\n${JSON.stringify(schema)}`, [{ role: 'user', content: user }]),
        max_tokens: maxTokens, response_format: { type: 'json_object' }
      }, signal)
      const j = await r.json()
      const text = j.choices?.[0]?.message?.content || ''
      return JSON.parse(text.replace(/^[\s\S]*?```(?:json)?\s*|\s*```[\s\S]*$/g, '').trim() || text)
    } catch (e) { last = e }
  }
  throw last
}
