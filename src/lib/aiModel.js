/* Darwish AI model choice.
 * A manager picks the brain inside the platform (Claude Opus / Sonnet / Haiku, or Gemini). The choice is saved in the
 * manager's synced progress (state.ai = { model, at }), so it reaches the whole team; the server reads it with each
 * caller's own sign-in (api/_model.js), so only a manager's choice ever counts.
 * Every call to our own /api carries the sign-in token and, for a manager, the choice itself (instant, no sync wait). */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { accessToken, account, useAccount } from './cloud.js'

export const MODELS = [
  { id: 'opus', tiny: { ar: 'الأذكى', en: 'Smartest' }, name: 'Opus 5.5', brand: 'Claude', tier: 3,
    hint: { ar: 'الأذكى: للأسئلة الصعبة والشرح العميق', en: 'Smartest: hard questions, deep explanations' }, },
  { id: 'sonnet', tiny: { ar: 'متوازن', en: 'Balanced' }, name: 'Sonnet 5.5', brand: 'Claude', tier: 2, best: true,
    hint: { ar: 'متوازن: ذكاء عالٍ وسرعة جيدة', en: 'Balanced: very smart and quick' }, },
  { id: 'haiku', tiny: { ar: 'الأسرع', en: 'Fastest' }, name: 'Haiku 5.5', brand: 'Claude', tier: 1,
    hint: { ar: 'الأسرع: للأسئلة القصيرة والسريعة', en: 'Fastest: short, quick questions' }, },
  { id: 'gemini', tiny: { ar: 'Google', en: 'Google' }, name: 'Gemini', brand: 'Google', tier: 0,
    hint: { ar: 'من Google: سريع ويبحث في الويب', en: 'By Google: quick, searches the web' }, },
]
export const modelOf = id => MODELS.find(m => m.id === id) || null

const KEY = 'learningHub.v1'
let mine = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}').ai?.model || null } catch { return null } })()
/** Remember this browser's own choice right away (the store writes localStorage a moment later). */
export const noteChoice = id => { mine = id; bump() }

/* ------------- status: what answers now, shared by every component ------------- */
let status = { checked: false, ai: false }, loading = null, statusFor // the signed-in user the status was asked for
const subs = new Set()
const bump = () => subs.forEach(f => f())
const emit = s => { status = s; bump() }
export function refreshAiStatus() {
  statusFor = account().user?.id || null
  loading = fetch('/api/health', { cache: 'no-store' }).then(r => (r.ok ? r.json() : { ai: false })).catch(() => null)
    .then(j => {
      if (!j) { if (!status.checked) emit({ ai: false, checked: true }); return status } // offline blip: keep what we knew
      emit({ ...j, ai: !!j.ai, provider: j.provider || (j.ai ? 'claude' : null), checked: true }); return status
    })
  return loading
}
/* the first check can run before the sign-in is restored (no token → "not a manager"): ask again once the user is known */
export const aiStatusOnce = () => (loading && statusFor === (account().user?.id || null) ? loading : refreshAiStatus())
export function useAiStatus() {
  const s = useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => status)
  const uid = useAccount().user?.id || null
  useEffect(() => { aiStatusOnce() }, [uid])
  return s
}
/** Which model wrote the last answer (from the server's reply): 'opus' | 'sonnet' | 'haiku' | 'gemini'. */
export function useAnsweredBy() {
  const [v, set] = useState(null)
  useEffect(() => { const f = e => set(e.detail); addEventListener('hub:ai-model', f); return () => removeEventListener('hub:ai-model', f) }, [])
  return v
}
export const tellAnsweredBy = id => { if (id) dispatchEvent(new CustomEvent('hub:ai-model', { detail: id })) }

/* ------------- every /api call carries who is asking ------------- */
export function installAiFetch() {
  if (typeof window === 'undefined' || window.__aiFetch) return
  const raw = window.fetch.bind(window)
  window.__aiFetch = true
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url || ''
    if (!/^\/api\//.test(url) && !url.startsWith(location.origin + '/api/')) return raw(input, init)
    const h = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined) || {})
    const t = await accessToken()
    if (t && !h.has('authorization')) h.set('authorization', 'Bearer ' + t)
    if (mine) h.set('x-ai-model', mine)
    const res = await raw(input, { ...init, headers: h })
    tellAnsweredBy(res.headers.get('x-ai-model'))
    return res
  }
}
