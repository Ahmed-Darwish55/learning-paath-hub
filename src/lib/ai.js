/* Study buddy + course generator client.
 * Retrieval runs in the browser (the summaries are small): we score every lesson chunk against the question and
 * send only the best few to /api/chat, so the model answers from OUR summaries. With no /api (static hosting,
 * offline, no key) the buddy still works: it answers with the matching summary passages and runs quizzes locally. */
import { pick } from './i18n.jsx'
import { lessonsOf } from './data.js'

const AR_DIAC = /[ً-ْـ]/g
export const norm = s => String(s || '').toLowerCase().replace(AR_DIAC, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\p{L}\p{N}\s./-]/gu, ' ')
const STOP = new Set(['في', 'من', 'على', 'عن', 'ده', 'دي', 'ايه', 'هو', 'هي', 'أي', 'ازاي', 'اللي', 'الي', 'او', 'و', 'ال', 'مع', 'لو', 'كده', 'the', 'a', 'an', 'is', 'of', 'to', 'and', 'in', 'what', 'how', 'why', 'do', 'i', 'it', 'for'])
const toks = s => norm(s).split(/\s+/).map(w => w.replace(/^ال(?=\p{L}{3,})/u, '')).filter(w => w.length > 1 && !STOP.has(w))

const flat = v => {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return v.map(flat).join('\n')
  if (v.lead || v.items) return [v.lead, ...(v.items || []).map(i => `${i.t}: ${i.d}`)].filter(Boolean).join('\n')
  if (v.ar || v.en) return [flat(v.ar), flat(v.en)].join('\n')
  return ''
}

/** One chunk per lesson (both languages), plus glossary terms. `head` = title + command names: a hit there counts more. */
export function buildIndex(data) {
  const chunks = [], cmds = []
  for (const c of Object.values(data.courses)) for (const l of lessonsOf(c)) {
    const text = [l.title, l.ar, flat(l.summary), flat(l.points), (l.cmds || []).map(x => `${x.c} — ${x.ar || ''} ${x.en || ''}`).join('\n')].join('\n')
    const head = [l.title, l.ar, (l.cmds || []).map(x => x.c).join(' ')].join(' ')
    chunks.push({ kind: 'lesson', course: c.id, lesson: l.id, title: { ar: l.ar, en: l.title }, courseTitle: c.title, text, bag: bagOf(text), head: bagOf(head) })
    for (const x of l.cmds || []) cmds.push({ ...x, name: norm(x.c).split(/\s+/).filter(w => w !== 'sudo')[0] || norm(x.c), words: new Set(toks(x.c)), course: c.id, lesson: l.id, title: { ar: l.ar, en: l.title } })
  }
  for (const g of data.glossary?.terms || []) {
    const text = `${g.term}: ${g.ar} / ${g.en}`
    chunks.push({ kind: 'term', course: 'linux', lesson: g.lesson, title: { ar: g.term, en: g.term }, text, bag: bagOf(text), head: bagOf(g.term), term: g })
  }
  const df = new Map(); chunks.forEach(ch => ch.bag.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)))
  return { chunks, df, N: chunks.length, cmds }
}
function bagOf(text) { const m = new Map(); toks(text).forEach(w => m.set(w, (m.get(w) || 0) + 1)); return m }
export const queryTokens = q => [...new Set(toks(q))]

/* Exact word matches only; a prefix counts (at half weight) just for longer words (≥4 letters on both sides), so a
 * short command like "su" can never match "sudo", "sum" or "support". Words in the title / command names count 3×. */
function scoreOf(index, ch, qs) {
  let s = 0, hits = 0
  for (const w of qs) {
    let tf = ch.bag.get(w) || 0
    if (!tf && w.length >= 4) for (const [cw, n] of ch.bag) if (cw.length >= 4 && (cw.startsWith(w) || w.startsWith(cw)) && Math.abs(cw.length - w.length) <= 3) tf += n * 0.5
    if (!tf) continue
    hits++
    s += (1 + Math.log(tf)) * Math.log(1 + index.N / (index.df.get(w) || 1)) * (ch.head.has(w) ? 3 : 1)
  }
  return { s, hits }
}
export function search(index, q, k = 5, prefer) {
  const qs = queryTokens(q); if (!qs.length) return []
  const need = qs.length >= 3 ? 2 : 1 // a long question must match on more than one word
  let rows = index.chunks.map(ch => { const r = scoreOf(index, ch, qs); if (prefer && ch.lesson === prefer) r.s *= 1.6; if (ch.kind === 'term') r.s *= 0.8; return { ch, ...r } }).filter(x => x.s > 0)
  const strict = rows.filter(x => x.hits >= need || [...qs].some(w => x.ch.head.has(w)))
  if (strict.length) rows = strict
  rows.sort((a, b) => b.s - a.s)
  const top = rows[0]?.s || 0
  return rows.filter(x => x.s >= top * 0.35).slice(0, k).map(x => x.ch)
}

/** Commands and glossary terms the question names directly ("sudo vs su" → sudo, su). */
export function lookup(index, q) {
  const qs = queryTokens(q), seen = new Set(), cmds = []
  for (const w of qs) { if (!/^[a-z0-9._/-]+$/.test(w)) continue
    const hit = index.cmds.filter(c => c.name === w).sort((a, b) => a.c.length - b.c.length)[0] || index.cmds.filter(c => c.words.has(w)).sort((a, b) => a.c.length - b.c.length)[0]
    if (hit && !seen.has(hit.name)) { seen.add(hit.name); cmds.push(hit) } }
  const terms = index.chunks.filter(ch => ch.kind === 'term' && qs.some(w => ch.head.has(w))).map(ch => ch.term)
  return { cmds, terms }
}

/** The lines of a chunk that actually talk about the question (offline answers). Falls back to its key points. */
export function excerpt(data, ch, lang, q = '') {
  if (ch.kind === 'term') return ch.text
  const l = lessonsOf(data.courses[ch.course]).find(x => x.id === ch.lesson)
  const qs = queryTokens(q)
  const lines = [...[pick(l?.points, lang)].flat(), ...flat(pick(l?.summary, lang)).split('\n'), ...(l?.cmds || []).map(x => `\`${x.c}\` ${pick({ ar: x.ar, en: x.en }, lang) || ''}`)]
    .map(x => String(x || '').trim()).filter(Boolean)
  const scored = lines.map((t, i) => { const b = new Set(toks(t)); return { t, i, n: qs.filter(w => b.has(w)).length } }).filter(x => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 4).sort((a, b) => a.i - b.i)
  const pickd = scored.length ? scored.map(x => x.t) : lines.slice(0, 3)
  return [...new Set(pickd)].map(x => '- ' + x.replace(/^[-•]\s*/, '')).join('\n')
}

let health
/** Does this deployment have the AI endpoints (Vercel + ANTHROPIC_API_KEY)? */
export function aiStatus() {
  if (!health) health = fetch('/api/health', { cache: 'no-store' }).then(r => (r.ok ? r.json() : { ai: false })).catch(() => ({ ai: false })).then(j => ({ ai: !!j.ai, model: j.model, provider: j.provider || (j.ai ? 'claude' : null) }))
  return health
}

/** Stream an answer. onToken gets each text piece. Returns the full text. */
export async function ask({ question, history = [], context = [], lang = 'ar', mode = 'explain', lessonTitle, profile, image, onToken, signal }) {
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal,
    body: JSON.stringify({ question, history: history.slice(-8), context: context.map(c => ({ title: pick(c.title, lang), text: c.text.slice(0, 2400) })), lang, mode, lessonTitle, profile, image }) })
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

/** Shrink a screenshot in the browser (max 1568 px, JPEG) so it fits a serverless request. → { media_type, data, url } */
export async function prepareImage(file) {
  if (!file || !/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) throw new Error('type')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
    const k = Math.min(1, 1568 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
    const out = c.toDataURL('image/jpeg', 0.86)
    return { media_type: 'image/jpeg', data: out.split(',')[1], url: out }
  } finally { URL.revokeObjectURL(url) }
}
