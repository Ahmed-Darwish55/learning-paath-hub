/* Study buddy + course generator client.
 * Retrieval runs in the browser (the summaries are small): we score every lesson chunk against the question and
 * send only the best few to /api/chat, so the model answers from OUR summaries. With no /api (static hosting,
 * offline, no key) the buddy still works: it answers with the matching summary passages and runs quizzes locally. */
import { pick } from './i18n.jsx'
import { lessonsOf } from './data.js'

const AR_DIAC = /[ً-ْـ]/g
export const norm = s => String(s || '').toLowerCase().replace(AR_DIAC, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}\s./-]/gu, ' ')
const STOP = new Set(['في', 'من', 'على', 'عن', 'ده', 'دي', 'ايه', 'هو', 'هي', 'يعني', 'ازاي', 'اللي', 'الي', 'او', 'و', 'ال', 'مع', 'لو', 'كده', 'the', 'a', 'an', 'is', 'of', 'to', 'and', 'in', 'what', 'how', 'why', 'do', 'i', 'it', 'for'])
const toks = s => norm(s).split(/\s+/).map(w => w.replace(/^ال(?=\p{L}{3,})/u, '')).filter(w => w.length > 1 && !STOP.has(w))

const flat = v => {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return v.map(flat).join('\n')
  if (v.lead || v.items) return [v.lead, ...(v.items || []).map(i => `${i.t}: ${i.d}`)].filter(Boolean).join('\n')
  if (v.ar || v.en) return [flat(v.ar), flat(v.en)].join('\n')
  return ''
}

/** One chunk per lesson (both languages), plus glossary terms. */
export function buildIndex(data) {
  const chunks = []
  for (const c of Object.values(data.courses)) for (const l of lessonsOf(c)) {
    const text = [l.title, l.ar, flat(l.summary), flat(l.points), (l.cmds || []).map(x => `${x.c} — ${x.ar || ''} ${x.en || ''}`).join('\n')].join('\n')
    chunks.push({ kind: 'lesson', course: c.id, lesson: l.id, title: { ar: l.ar, en: l.title }, courseTitle: c.title, text, bag: bagOf(text) })
  }
  for (const g of data.glossary?.terms || []) {
    const text = `${g.term}: ${g.ar} / ${g.en}`
    chunks.push({ kind: 'term', course: 'linux', lesson: g.lesson, title: { ar: g.term, en: g.term }, text, bag: bagOf(text) })
  }
  const df = new Map(); chunks.forEach(ch => ch.bag.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)))
  return { chunks, df, N: chunks.length }
}
function bagOf(text) { const m = new Map(); toks(text).forEach(w => m.set(w, (m.get(w) || 0) + 1)); return m }

export function search(index, q, k = 5, prefer) {
  const qs = [...new Set(toks(q))]; if (!qs.length) return []
  return index.chunks.map(ch => {
    let s = 0
    for (const w of qs) { let tf = ch.bag.get(w) || 0; if (!tf) for (const [cw, n] of ch.bag) if (cw.length > 3 && (cw.startsWith(w) || w.startsWith(cw))) { tf += n * 0.5 } if (tf) s += (1 + Math.log(tf)) * Math.log(1 + index.N / (index.df.get(w) || 1)) }
    if (prefer && ch.lesson === prefer) s *= 1.6
    if (ch.kind === 'term') s *= 0.8
    return { ch, s }
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k).map(x => x.ch)
}

/** Short readable excerpt of a chunk in one language (offline answers). */
export function excerpt(data, ch, lang) {
  if (ch.kind === 'term') return ch.text
  const l = lessonsOf(data.courses[ch.course]).find(x => x.id === ch.lesson)
  const pts = pick(l?.points, lang)
  if (Array.isArray(pts) && pts.length) return pts.map(x => '• ' + x).join('\n')
  return flat(pick(l?.summary, lang)).split('\n').slice(0, 4).join('\n')
}

let health
/** Does this deployment have the AI endpoints (Vercel + ANTHROPIC_API_KEY)? */
export function aiStatus() {
  if (!health) health = fetch('/api/health', { cache: 'no-store' }).then(r => (r.ok ? r.json() : { ai: false })).catch(() => ({ ai: false })).then(j => ({ ai: !!j.ai, model: j.model }))
  return health
}

/** Stream an answer. onToken gets each text piece. Returns the full text. */
export async function ask({ question, history = [], context = [], lang = 'ar', mode = 'explain', lessonTitle, onToken, signal }) {
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal,
    body: JSON.stringify({ question, history: history.slice(-8), context: context.map(c => ({ title: pick(c.title, lang), text: c.text.slice(0, 2400) })), lang, mode, lessonTitle }) })
  if (!r.ok || !r.body) throw new Error((await r.text().catch(() => '')) || 'AI ' + r.status)
  const rd = r.body.getReader(), dec = new TextDecoder(); let all = ''
  for (;;) { const { value, done } = await rd.read(); if (done) break; const s = dec.decode(value, { stream: true }); all += s; onToken?.(s, all) }
  return all
}

/** Turn one section of transcript into course-JSON lessons + quiz (server side, structured output). */
export async function generateSection({ courseTitle, section, lectures, lang = 'ar', signal }) {
  const r = await fetch('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, signal, body: JSON.stringify({ courseTitle, section, lectures, lang }) })
  if (!r.ok) throw new Error((await r.text().catch(() => '')) || 'generate ' + r.status)
  return r.json()
}
