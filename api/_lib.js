// Shared helpers for the Vercel functions. Files starting with "_" are not routes.
import Anthropic from '@anthropic-ai/sdk'
import { hasGemini, activeModel } from './_gemini.js'

export const MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5'
export const hasKey = () => !!process.env.ANTHROPIC_API_KEY
/** Claude first; Gemini when only GEMINI_API_KEY is set. */
export const provider = () => (hasKey() ? 'claude' : hasGemini() ? 'gemini' : null)
export const useGemini = () => !hasKey() && hasGemini()
export const modelName = () => (hasKey() ? MODEL : hasGemini() ? activeModel() : null)
let client
export const ai = () => (client ||= new Anthropic())

/** Only accept calls from our own site (and localhost while developing). */
export function allowed(req) {
  const allow = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  const origin = req.headers.origin || ''
  if (!origin) return true
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true
  if (allow.length) return allow.includes(origin)
  const host = req.headers['x-forwarded-host'] || req.headers.host
  return origin.replace(/^https?:\/\//, '') === host
}

// very small per-instance rate limit: 40 requests / 10 min per IP
const hits = new Map()
export function limited(req, max = 40) {
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'x'
  const now = Date.now(), win = 10 * 60e3
  const list = (hits.get(ip) || []).filter(t => now - t < win)
  list.push(now); hits.set(ip, list)
  return list.length > max
}

export function guard(req, res, { max } = {}) {
  if (req.method !== 'POST') { res.status(405).send('POST only'); return false }
  if (!provider()) { res.status(503).send('AI is not configured (set ANTHROPIC_API_KEY, GEMINI_API_KEY, GROQ_API_KEY or OPENROUTER_API_KEY)'); return false }
  if (!allowed(req)) { res.status(403).send('origin not allowed'); return false }
  if (limited(req, max)) { res.status(429).send('Too many requests, try again in a few minutes'); return false }
  return true
}
