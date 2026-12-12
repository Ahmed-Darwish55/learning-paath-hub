/* Where imported (big) courses live.
 * - The full course (every lesson) is kept in IndexedDB on this device (no 5 MB limit like localStorage)
 *   and in the account on the server (Supabase `courses` table, gzip-compressed), so it follows you to any device.
 * - Progress state only keeps a small card per course (state.custom[id] = stub), which syncs fast.
 * Bodies are loaded on demand into memory; useBodies() re-renders when one arrives. */
import { useSyncExternalStore } from 'react'

const DB = 'learningHub', STORE = 'courses'
let dbp = null
function db() {
  if (dbp) return dbp
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
  return dbp
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode); const q = fn(t.objectStore(STORE)); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error) }) }
export const idbGet = id => tx('readonly', s => s.get(id)).catch(() => null)
export const idbPut = (id, v) => tx('readwrite', s => s.put(v, id)).catch(() => null)
export const idbDel = id => tx('readwrite', s => s.delete(id)).catch(() => null)

/* ------------------------------------------------------------------ gzip <-> base64 (server copy) */
export async function pack(obj) {
  const s = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'))
  const buf = new Uint8Array(await new Response(s).arrayBuffer())
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000))
  return btoa(bin)
}
export async function unpack(b64) {
  const bin = atob(b64), buf = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
  return JSON.parse(await new Response(s).text())
}

/* ------------------------------------------------------------------ in-memory bodies */
const bodies = new Map()   // id -> full course
const loading = new Set()
const subs = new Set()
let ver = 0
const emit = () => { ver++; subs.forEach(f => f()) }
export const useBodies = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => ver)
export const body = id => bodies.get(id)

/** The small card kept in progress state for a big course. */
export function stubOf(c, extra = {}) {
  const n = (c.sections || []).reduce((a, s) => a + s.lessons.length, 0)
  return {
    id: c.id, stub: true, auto: !!c.auto, provider: c.provider, url: c.url, image: c.image, instructor: c.instructor, title: c.title, scope: c.scope, hours: c.hours,
    lessons: n, total: c.total || n, importing: !!c.importing, draft: !!c.draft, lang: c.lang || null, udemyId: c.udemyId, ...extra
  }
}

let cloud = { save: null, load: null }
export function bindCloud(c) { cloud = { ...cloud, ...c } }

let cloudT = {}
/** Keep a full course: memory now, this device soon, the server a bit later (or now). */
export function keep(course, { cloudNow = false, cloudDelay = 20000 } = {}) {
  bodies.set(course.id, course); emit()
  idbPut(course.id, course)
  clearTimeout(cloudT[course.id])
  const up = () => cloud.save?.(course)
  if (cloudNow) up(); else cloudT[course.id] = setTimeout(up, cloudDelay)
}
export function forget(id) { bodies.delete(id); idbDel(id); emit() }

/** Make sure the bodies of these stubs are in memory: this device first, then the server. */
export async function ensure(ids) {
  for (const id of ids) {
    if (bodies.has(id) || loading.has(id)) continue
    loading.add(id)
    ;(async () => {
      let c = await idbGet(id)
      if (!c && cloud.load) { c = await cloud.load(id).catch(() => null); if (c) idbPut(id, c) }
      if (c) { bodies.set(id, c); emit() }
    })().finally(() => loading.delete(id))
  }
}
export const isLoading = id => loading.has(id)
