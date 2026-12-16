// Which brain answers: the team manager picks it inside the platform (Darwish AI → model menu), no Vercel edit needed.
// The choice lives in the manager's synced progress (state.ai = { model, at }). The server reads it with the caller's
// own Supabase sign-in, so a learner can never pick a model: only a manager's request may carry its own choice.
import { hasGemini, activeModel } from './_gemini.js'

export const CHOICES = {
  opus: { provider: 'claude', id: 'claude-opus-5-5', label: 'Claude Opus 5.5' },
  sonnet: { provider: 'claude', id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
  haiku: { provider: 'claude', id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
  gemini: { provider: 'gemini', id: null, label: 'Gemini' }
}
const alias = v => {
  const s = String(v || '').toLowerCase()
  if (CHOICES[s]) return s
  const hit = Object.entries(CHOICES).find(([, c]) => c.id && c.id === s)
  return hit ? hit[0] : null
}
/** AI_MODEL env (an id like claude-opus-5-5 or a short name) is only the starting value; Sonnet otherwise. */
export const DEFAULT_CHOICE = alias(process.env.AI_MODEL) || 'sonnet'
export const hasClaude = () => !!process.env.ANTHROPIC_API_KEY

const SB_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const SB_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''
const cache = new Map() // token → { at, rows }

function subOf(token) {
  try { return JSON.parse(Buffer.from(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()).sub || null } catch { return null }
}

/** The managers of the caller's team (RLS: the caller sees only their own team) with their saved choice. */
async function managers(token) {
  const hit = cache.get(token)
  if (hit && Date.now() - hit.at < 30e3) return hit.rows
  const r = await fetch(`${SB_URL}/rest/v1/team_progress?select=user_id,ai:state->ai&role=eq.manager`, {
    headers: { apikey: SB_KEY, authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(2500)
  })
  if (!r.ok) throw new Error('supabase ' + r.status)
  const rows = await r.json()
  if (cache.size > 500) cache.clear()
  cache.set(token, { at: Date.now(), rows })
  return rows
}

/** What the caller wants → what will really answer. { choice, wanted, provider, model, label, manager, note } */
export async function choose(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const asked = alias(req.headers['x-ai-model'])
  let wanted = DEFAULT_CHOICE, manager = false
  if (!SB_URL || !SB_KEY) { if (asked) wanted = asked; manager = true } // local dev without accounts: anyone may choose
  else if (token) {
    try {
      const rows = await managers(token)
      manager = rows.some(x => x.user_id === subOf(token))
      if (manager && asked) wanted = asked
      else {
        const saved = rows.map(x => x.ai).filter(a => a && alias(a.model)).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0]
        if (saved) wanted = alias(saved.model)
      }
    } catch { /* Supabase slow or down: keep the default */ }
  }
  return { ...resolve(wanted), wanted, manager }
}

/** Fall back when the chosen side has no key: Claude ↔ Gemini. */
export function resolve(wanted) {
  let choice = wanted, note = null
  if (CHOICES[choice].provider === 'claude' && !hasClaude()) { if (hasGemini()) { choice = 'gemini'; note = 'no-claude-key' } }
  else if (choice === 'gemini' && !hasGemini() && hasClaude()) { choice = DEFAULT_CHOICE === 'gemini' ? 'sonnet' : DEFAULT_CHOICE; note = 'no-gemini-key' }
  const c = CHOICES[choice]
  return { choice, provider: c.provider === 'claude' && hasClaude() ? 'claude' : hasGemini() ? 'gemini' : null, model: c.id || activeModel(), label: c.id ? c.label : 'Gemini', note }
}

/** Server-side refusal fallback exists for Opus/Sonnet only (Haiku 5.5 has none). */
export const claudeExtras = model => (model === 'claude-haiku-5-5' ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
