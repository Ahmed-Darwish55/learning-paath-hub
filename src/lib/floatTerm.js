/* Floating terminal bus: whether it is available on this page, and "run this command there" from anywhere
   (e.g. the ▶ next to each command in a lesson). The machine itself is kept here so it survives page changes. */
import { useEffect, useState } from 'react'
import { makeVM, addPracticeFiles } from './lab.js'

let on = false
const subs = new Set()
export const ft = {
  available: () => on,
  setAvailable(v) { if (v === on) return; on = v; subs.forEach(f => f(v)) },
  sub(f) { subs.add(f); return () => subs.delete(f) },
  run(cmd) { window.dispatchEvent(new CustomEvent('ft:run', { detail: cmd })) },
}
export function useFtAvailable() {
  const [v, setV] = useState(on)
  useEffect(() => { setV(on); return ft.sub(setV) }, [])
  return v
}

/* ---- the machine: one per browser, saved after every command ---- */
const KEY = 'learningHub.ftVM'
let saved = null
export function loadMachine() {
  if (saved) return saved
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (raw?.vm?.fs && raw.vm.users) {
      // machines saved before the lesson files existed get them once (later deletes by the learner are kept)
      if (!raw.vm.practice) addPracticeFiles(raw.vm, true)
      saved = { vm: raw.vm, lines: raw.lines || [] }; return saved
    }
  } catch {}
  saved = { vm: makeVM({ host: 'testserv', practice: true }), lines: [] }
  return saved
}
export function saveMachine(vm, lines) {
  saved = { vm, lines }
  try {
    vm.ran = vm.ran.slice(-40); vm.history = vm.history.slice(-200)
    localStorage.setItem(KEY, JSON.stringify({ vm, lines: lines.slice(-160) }))
  } catch {}
}
export function newMachine() { saved = { vm: makeVM({ host: 'testserv', practice: true }), lines: [] }; try { localStorage.removeItem(KEY) } catch {} return saved }
