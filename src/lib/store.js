import { useCallback, useEffect, useRef, useState } from 'react'
import { schedulePush, mergeState } from './cloud.js'

const KEY = 'learningHub.v1'
const blank = { version: 1, done: {}, quiz: {}, notes: {}, book: {}, plan: null, tasks: {}, card: {}, lab: {}, srs: {}, custom: {}, ch: {}, tools: {}, fix: {}, mo: {}, ai: null, last: null, where: null, owner: null, lang: null, theme: null }

let storageOk = true
function read() {
  try { return migrate({ ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') }) } catch { storageOk = false; return { ...blank } }
}
/** v1 kept one free-text note per lesson in `notes`; the agenda keeps a list of typed entries in `book`. */
function migrate(s) {
  const book = { ...(s.book || {}) }
  let moved = false
  for (const [k, txt] of Object.entries(s.notes || {})) {
    if (!txt || !String(txt).trim() || book[k]?.length) continue
    book[k] = [{ id: 'm' + Math.random().toString(36).slice(2, 8), k: 'note', text: String(txt).trim(), at: new Date().toISOString() }]
    moved = true
  }
  return moved ? { ...s, book, notes: {} } : s
}
function write(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { storageOk = false }
}
/** Tell the celebration overlay (and teammates) that something was just finished on THIS device. */
const win = detail => { if (typeof window !== 'undefined') setTimeout(() => window.dispatchEvent(new CustomEvent('hub:win', { detail })), 0) }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Single source of truth for user progress. Debounced writes; falls back to memory if storage is blocked. */
export function useStore() {
  const [state, setState] = useState(read)
  const timer = useRef()
  useEffect(() => { clearTimeout(timer.current); timer.current = setTimeout(() => write(state), 250); schedulePush(state) }, [state])
  const update = useCallback(fn => setState(s => ({ ...s, ...fn(s) })), [])
  const api = {
    state,
    storageOk,
    set: (k, v) => update(() => ({ [k]: v })),
    toggleDone: id => { if (!state.done[id]) win({ kind: 'lesson', id, prev: state }); update(s => { const d = { ...s.done }; d[id] ? delete d[id] : (d[id] = today()); return { done: d } }) },
    setNote: (id, text) => update(s => ({ notes: { ...s.notes, [id]: text } })),
    // `ans` = the answers of the best attempt, so a finished quiz reopens finished (score, right/wrong, explanations)
    setQuiz: (id, score, total, ans) => { win({ kind: 'quiz', id, score, total, prev: state }); update(s => { const o = s.quiz[id] || { best: 0, attempts: 0 }; const keep = ans && (score >= o.best || !o.ans) ? ans : o.ans; return { quiz: { ...s.quiz, [id]: { best: Math.max(o.best, score), last: score, total, attempts: o.attempts + 1, date: today(), ...(keep ? { ans: keep } : {}) } } } }) },
    toggleTask: id => update(s => ({ tasks: { ...s.tasks, [id]: !s.tasks[id] } })),
    setCard: (id, v) => update(s => ({ card: { ...s.card, [id]: v } })),
    addEntry: (key, e) => update(s => ({ book: { ...s.book, [key]: [{ id: uid(), at: new Date().toISOString(), ...e }, ...(s.book[key] || [])] } })),
    updEntry: (key, id, patch) => update(s => ({ book: { ...s.book, [key]: (s.book[key] || []).map(x => x.id === id ? { ...x, ...patch, upd: new Date().toISOString() } : x) } })),
    delEntry: (key, id) => update(s => { const l = (s.book[key] || []).filter(x => x.id !== id); const b = { ...s.book }; l.length ? (b[key] = l) : delete b[key]; return { book: b } }),
    /** Lesson journey: ch[lessonKey][chapterId] = 'ok' (checkpoint passed) | 'seen' (read without answering). */
    setChapter: (key, cid, v) => update(s => ({ ch: { ...s.ch, [key]: { ...(s.ch?.[key] || {}), [cid]: v } } })),
    resetChapters: key => update(s => { const ch = { ...s.ch }; delete ch[key]; return { ch } }),
    /** Tool setup: tools[toolId] = { s: 'yes' | 'no', step: n, at } — global, a tool installed once counts everywhere. */
    setTool: (id, patch) => update(s => ({ tools: { ...s.tools, [id]: { ...(s.tools?.[id] || {}), ...patch, at: today() } } })),
    /** Motivation state (shields, goal, chest, bonus points, room sessions…): patch object or fn(mo) → patch. */
    setMo: patch => update(s => { const m = s.mo || {}; return { mo: { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } } }),
    setPlan: plan => update(() => ({ plan })),
    // "Fix the server" missions: best score per mission { stars, score, secs, at }
    setFix: (id, r) => update(s => { const o = s.fix?.[id]; if (o && o.score >= r.score) return { fix: { ...s.fix, [id]: { ...o, runs: (o.runs || 1) + 1 } } }; return { fix: { ...s.fix, [id]: { ...r, runs: (o?.runs || 0) + 1, at: today() } } } }),
    labDone: (labId, taskId) => update(s => { const l = s.lab?.[labId] || { done: {} }; if (l.done?.[taskId]) return {}; return { lab: { ...s.lab, [labId]: { ...l, done: { ...l.done, [taskId]: today() } } } } }),
    labReset: labId => update(s => { const lab = { ...s.lab }; delete lab[labId]; return { lab } }),
    setSrs: (id, v) => update(s => ({ srs: { ...s.srs, [id]: v } })),
    saveCustom: course => update(s => ({ custom: { ...s.custom, [course.id]: { ...course, updated: new Date().toISOString() } } })),
    delCustom: id => update(s => { const c = { ...s.custom }; delete c[id]; return { custom: c } }),
    replace: next => setState(migrate({ ...blank, ...next })),
    /** Merge the account's server copy into this browser. Always works on the CURRENT state (never a stale copy).
     *  If the local data belongs to another account, it is dropped first so two people never mix. */
    absorb: (remote, uid) => setState(s => {
      const base = s.owner && uid && s.owner !== uid ? { ...blank, lang: s.lang, theme: s.theme, motion: s.motion, palette: s.palette, design: s.design } : s
      return migrate({ ...blank, ...mergeState(base, remote || {}), owner: uid || base.owner || null })
    }),
    reset: () => setState({ ...blank, lang: state.lang, theme: state.theme, plan: state.plan })
  }
  return api
}

/** Consecutive days (ending today or yesterday) on which at least one lesson was completed. */
export function streak(done) {
  const days = new Set(Object.values(done))
  let n = 0; const d = new Date()
  if (!days.has(fmt(d))) d.setDate(d.getDate() - 1)
  while (days.has(fmt(d))) { n++; d.setDate(d.getDate() - 1) }
  return n
}
const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const daysBetween = (a, b) => Math.ceil((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5)
