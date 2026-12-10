import { useCallback, useEffect, useRef, useState } from 'react'

const KEY = 'learningHub.v1'
const blank = { version: 1, done: {}, quiz: {}, notes: {}, tasks: {}, card: {}, last: null, lang: null, theme: null }

let storageOk = true
function read() {
  try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { storageOk = false; return { ...blank } }
}
function write(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { storageOk = false }
}
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Single source of truth for user progress. Debounced writes; falls back to memory if storage is blocked. */
export function useStore() {
  const [state, setState] = useState(read)
  const timer = useRef()
  useEffect(() => { clearTimeout(timer.current); timer.current = setTimeout(() => write(state), 250) }, [state])
  const update = useCallback(fn => setState(s => ({ ...s, ...fn(s) })), [])
  const api = {
    state,
    storageOk,
    set: (k, v) => update(() => ({ [k]: v })),
    toggleDone: id => update(s => { const d = { ...s.done }; d[id] ? delete d[id] : (d[id] = today()); return { done: d } }),
    setNote: (id, text) => update(s => ({ notes: { ...s.notes, [id]: text } })),
    setQuiz: (id, score, total) => update(s => { const o = s.quiz[id] || { best: 0, attempts: 0 }; return { quiz: { ...s.quiz, [id]: { best: Math.max(o.best, score), last: score, total, attempts: o.attempts + 1, date: today() } } } }),
    toggleTask: id => update(s => ({ tasks: { ...s.tasks, [id]: !s.tasks[id] } })),
    setCard: (id, v) => update(s => ({ card: { ...s.card, [id]: v } })),
    replace: next => setState({ ...blank, ...next }),
    reset: () => setState({ ...blank, lang: state.lang, theme: state.theme })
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
