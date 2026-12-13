/* Automatic Udemy import, hub side.
 * The Chrome extension (extension/) reads the course in your own Udemy session and streams each lecture's captions
 * here; this module writes a lesson per lecture WHILE the next ones are still being read (AI when the server has a
 * key, an offline draft otherwise), saves the course progressively and keeps a live job the UI draws.
 * One job at a time; it survives page changes (module state) and can resume after a reload (extension cache). */
import { useSyncExternalStore } from 'react'
import { aiStatus } from './ai.js'
import { offlineLesson, emptyLesson, fixLesson } from './studio.js'
import { keep, body, idbGet, stubOf } from './courseStore.js'
import { canTranslate, getTranslator, translatorState, tr, trLesson, trLessonAI, needsAr } from './translate.js'

const KEY = 'learningHub.import'
const CONC_AI = 3
let S = { ext: typeof document !== 'undefined' ? document.documentElement.dataset.lhExt || null : null, udemy: null, courses: null, loadingCourses: false, job: null, resume: readResume() }
const subs = new Set()
const emit = () => subs.forEach(f => f())
const set = patch => { S = { ...S, ...patch }; emit() }
const setJob = fn => { if (!S.job) return; S = { ...S, job: { ...S.job, ...fn(S.job) } }; emit() }
export const useImport = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => S)
export const importState = () => S

function readResume() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } }
function saveResume(r) { try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY) } catch {} S = { ...S, resume: r } }

/* ------------------------------------------------------------------ hub <-> extension */
const send = m => window.postMessage({ ...m, src: 'lh-hub' }, location.origin)
let host = { saveStub: null, custom: () => ({}), sfx: null, toast: null } // filled by ImportDock (needs the store)
export function bindHost(h) { host = { ...host, ...h } }

let started = false
/** Called once the user is signed in (ImportDock): tells the extension the hub is listening. */
export function connectExtension() {
  if (started) return; started = true
  addEventListener('message', e => { if (e.source === window && e.data?.src === 'lh-ext') onExt(e.data) })
  if (S.ext) { send({ type: 'ready' }); send({ type: 'status' }) }
}
export function refresh(deep) { if (S.ext) send({ type: 'status', deep: !!deep }) }
export function loadCourses() { if (!S.ext) return; set({ loadingCourses: true }); send({ type: 'courses' }) }
export function loginUdemy() { send({ type: 'login' }) }

function onExt(m) {
  switch (m.type) {
    case 'present': set({ ext: m.version }); send({ type: 'ready' }); send({ type: 'status' }); return
    case 'hello': if (!S.ext) set({ ext: m.version }); return
    case 'status': {
      set({ udemy: m.udemy })
      if (m.udemy?.loggedIn && !S.courses && !S.loadingCourses) loadCourses()
      if (m.udemy?.loggedIn && S.job?.phase === 'login') { setJob(() => ({ phase: 'connecting', error: null })); send({ type: 'import', id: S.job.courseId, slug: S.job.slug }) }
      return
    }
    case 'courses': set({ courses: m.list || [], loadingCourses: false }); return
    case 'start': startImport(m); return
    case 'asleep': // the extension restarted mid-way: ask again, its cache makes this instant
      if (S.job && /connecting|reading/.test(S.job.phase)) setTimeout(() => send({ type: 'import', id: S.job.courseId, slug: S.job.slug }), 900)
      return
  }
  const j = S.job
  if (!j) return
  switch (m.type) {
    case 'meta': return onMeta(m)
    case 'lecture': return onLecture(m)
    case 'done': setJob(x => ({ readDone: true, phase: x.phase === 'reading' || x.phase === 'connecting' ? 'writing' : x.phase })); return maybeFinish()
    case 'cancelled': return
    case 'error':
      if (m.code === 'auth') { setJob(() => ({ phase: 'login' })); set({ udemy: { loggedIn: false } }); return }
      setJob(() => ({ phase: 'error', error: m.message })); return
  }
}

/* ------------------------------------------------------------------ the job */
let lessons = {}, queue = [], active = 0, token = 0, saveT = null, ai = false, trOn = false

/** Start (or resume) importing one Udemy course. Accepts {id, slug, title, image}. */
export async function startImport(c) {
  if (S.job && !/done|error/.test(S.job.phase) && S.job.courseId === c.id && c.id) return // already running
  const my = ++token
  // the on-device translator must be asked for inside the click (it may need to download its language pack once)
  const trP = canTranslate() ? translatorState().then(st => (st === 'unavailable' ? null : getTranslator(p => set({ trDl: p })))).catch(() => null) : Promise.resolve(null)
  ai = !!(await aiStatus()).ai
  // never wait forever for the language pack (first download can be slow or blocked): go on in English, translate later
  trOn = !ai && !!(await Promise.race([trP, new Promise(r => setTimeout(() => r(null), 12000))]))
  // resume: lessons already written for this course are kept (unless they were drafts and AI is now on)
  lessons = {}; queue = []; active = 0
  const prev = c.id && (body(courseKey(c.id)) || await idbGet(courseKey(c.id)))
  if (prev) for (const s of prev.sections || []) for (const l of s.lessons || []) if (l.lec && !(ai && l.draft) && !(trOn && l.draft && l.tr !== 'ar')) lessons[l.lec] = { ...l, _sectionAr: s.title?.ar }
  S = { ...S, job: { token: my, courseId: c.id || null, slug: c.slug || null, title: c.title || '', image: c.image || '', by: c.by || '', phase: 'connecting', ai, tr: trOn, sections: [], total: 0, read: 0, written: 0, drafts: 0, nocap: 0, t0: Date.now(), readAt: [], writeAt: [], recent: [], error: null, readDone: false } }
  emit()
  if (!S.ext) { setJob(() => ({ phase: 'error', error: 'noext' })); return }
  send({ type: 'import', id: c.id, slug: c.slug })
}
export function cancelImport() {
  send({ type: 'cancel' }); token++; queue = []
  if (S.job) { save(true); saveResume(S.job.written < S.job.total ? { courseId: S.job.courseId, slug: S.job.slug, title: S.job.title, image: S.job.image, written: S.job.written, total: S.job.total } : null) }
  set({ job: null })
}
export const closeJob = () => set({ job: null })

function onMeta(m) {
  const c = m.course
  setJob(j => ({
    courseId: c.id, slug: c.slug, title: c.title, image: c.image || j.image, by: c.by, url: c.url, headline: c.headline,
    phase: 'reading', total: m.total,
    sections: m.sections.map(s => ({ title: s.title, lectures: s.lectures.map(l => ({ ...l, st: lessons[l.id] ? (lessons[l.id].draft ? 'draft' : 'ok') : 'wait' })) }))
  }))
  const done = Object.keys(lessons).length
  setJob(() => ({ written: Math.min(done, m.total) }))
  if (trOn) { // course + section titles in Arabic, right away
    const my = token
    Promise.all([tr(c.title), ...m.sections.map(x => tr(x.title))]).then(([t, ...secs]) => { if (my !== token) return; setJob(j => ({ titleAr: t, sections: j.sections.map((x, i) => ({ ...x, ar: secs[i] })) })); save() })
  }
  saveResume({ courseId: c.id, slug: c.slug, title: c.title, image: c.image, written: done, total: m.total })
}

function mark(si, li, st, extra) {
  setJob(j => ({ sections: j.sections.map((s, a) => (a !== si ? s : { ...s, lectures: s.lectures.map((l, b) => (b !== li ? l : { ...l, st, ...extra })) })) }))
}

function onLecture(m) {
  const j = S.job; if (!j?.sections[m.si]) return
  const lec = j.sections[m.si].lectures[m.li]
  setJob(x => ({ read: x.read + 1, readAt: [...x.readAt.slice(-30), Date.now()], phase: x.phase === 'connecting' ? 'reading' : x.phase }))
  if (lessons[lec.id]) return maybeFinish() // written in an earlier run
  mark(m.si, m.li, 'read')
  queue.push({ si: m.si, li: m.li, lec: { ...lec, text: m.text }, section: j.sections[m.si].title, tok: token })
  pump()
}

function pump() {
  const max = ai ? CONC_AI : 2
  while (active < max && queue.length) {
    const x = queue.shift(); if (x.tok !== token) continue
    active++
    write(x).finally(() => { active--; pump(); maybeFinish() })
  }
}

async function write(x) {
  const { lec } = x
  mark(x.si, x.li, 'busy')
  let lesson, st = 'ok'
  if (!lec.text?.trim()) { lesson = emptyLesson(lec); st = 'none' }
  else if (ai) {
    for (let attempt = 0; attempt < 3 && !lesson; attempt++) {
      try {
        const r = await fetch('/api/lesson', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ courseTitle: S.job?.title, section: x.section, lecture: { id: lec.id, title: lec.title, min: lec.min, text: lec.text } }) })
        if (r.status === 429) { await new Promise(r2 => setTimeout(r2, 15000 * (attempt + 1))); continue }
        if (!r.ok) throw new Error(await r.text())
        lesson = fixLesson(await r.json())
      } catch { if (attempt >= 1) break }
    }
    if (!lesson) { lesson = offlineLesson(lec); st = 'draft' }
  } else { lesson = offlineLesson(lec); st = 'draft'; if (!trOn) await new Promise(r => setTimeout(r, 120)) }
  if (st === 'draft' && trOn) lesson = await trLesson(lesson).catch(() => lesson)
  if (x.tok !== token) return
  lessons[lec.id] = { ...lesson, lec: lec.id, title: lec.title, min: lec.min }
  mark(x.si, x.li, st)
  setJob(j => ({
    written: j.written + 1, drafts: j.drafts + (st === 'draft' ? 1 : 0), nocap: j.nocap + (st === 'none' ? 1 : 0),
    writeAt: [...j.writeAt.slice(-30), Date.now()], phase: j.phase === 'reading' && j.readDone ? 'writing' : j.phase,
    recent: st === 'none' ? j.recent : [{ id: lec.id, si: x.si, li: x.li, ar: lesson.ar || lec.title, en: lec.title, line: (lesson.learn?.ar || lesson.summary?.ar || [])[0] || '', stops: lesson.chapters?.length || 0, draft: st === 'draft' }, ...j.recent].slice(0, 4)
  }))
  save()
}

function maybeFinish() {
  const j = S.job
  if (!j || !j.readDone || active || queue.length || j.phase === 'done') return
  if (j.sections.some(s => s.lectures.some(l => l.st === 'wait' || l.st === 'read' || l.st === 'busy'))) return
  setJob(() => ({ phase: 'done', t1: Date.now() }))
  save(true); saveResume(null)
  host.sfx?.()
}

/* ------------------------------------------------------------------ the course, saved as it grows */
export const courseKey = id => 'u' + id
function build() {
  const j = S.job
  const secs = j.sections.map((s, si) => {
    const ls = s.lectures.map((l, li) => lessons[l.id] && { ...lessons[l.id], id: `l-${si + 1}-${li + 1}`, lec: l.id, title: l.title, min: l.min }).filter(Boolean)
    const ar = s.ar || ls.find(l => l._sectionAr)?._sectionAr
    const quiz = ls.flatMap(l => l._quiz || []).slice(0, 8)
    return { id: 's' + (si + 1), title: { ar: ar || s.title, en: s.title }, summary: { ar: '', en: '' }, lessons: ls.map(({ _quiz, _sectionAr, ...l }) => l), quiz }
  }).filter(s => s.lessons.length)
  const n = secs.reduce((a, s) => a + s.lessons.length, 0)
  return {
    id: courseKey(j.courseId), provider: 'Udemy', url: j.url || `https://www.udemy.com/course/${j.slug}/`, lectureUrl: `https://www.udemy.com/course/${j.slug}/learn/lecture/`,
    status: 'ready', generated: true, auto: true, importing: j.phase !== 'done', draft: secs.some(s => s.lessons.some(l => l.draft)), icon: 'sparkle', image: j.image, instructor: j.by,
    title: { ar: j.titleAr || j.title, en: j.title }, udemyId: j.courseId, total: j.total, lang: j.ai || j.tr ? 'ar' : 'en', intro: j.headline ? { ar: j.headline, en: j.headline } : undefined,
    scope: { ar: `${secs.length} أقسام · ${n} درس`, en: `${secs.length} sections · ${n} lessons` },
    sections: secs,
    hours: Math.round(secs.reduce((a, s) => a + s.lessons.reduce((b, l) => b + (l.min || 0), 0), 0) / 6) / 10
  }
}
function save(now) {
  clearTimeout(saveT)
  const go = () => {
    if (!S.job?.sections?.length) return
    const c = build()
    keep(c, { cloudNow: !!now })           // full course: this device + the server
    host.saveStub?.(stubOf(c, { written: S.job.written })) // small card in progress state
  }
  if (now) go(); else saveT = setTimeout(go, 2500)
}

/* ------------------------------------------------------------------ numbers for the UI */
const rate = arr => (arr.length < 2 ? 0 : (arr.length - 1) / ((arr[arr.length - 1] - arr[0]) / 1000))
/** Seconds left, from the live read and write speeds (both pipelines run together; the slower one decides). */
export function eta(j) {
  if (!j || !j.total) return null
  const rr = rate(j.readAt), wr = rate(j.writeAt)
  const leftRead = j.readDone ? 0 : (j.total - j.read) / (rr || 0.5)
  const leftWrite = (j.total - j.written) / (wr || rr || 0.3)
  const s = Math.max(leftRead, leftWrite)
  return isFinite(s) ? Math.round(s) : null
}

/* ------------------------------------------------------------------ translate a course that was imported in English */
export async function translateCourse(id) {
  if (S.trJob) return false
  const c = body(id) || await idbGet(id)
  if (!c) return false
  set({ trJob: { id, done: 0, total: 0 } })
  // engine: Claude on the server when it is configured (best Arabic), else Chrome's on-device translator
  const useAI = !!(await aiStatus()).ai
  const t = useAI ? null : await Promise.race([getTranslator(p => set({ trDl: p })), new Promise(r => setTimeout(() => r(null), 60000))]).catch(() => null)
  if (!useAI && !t) { set({ trJob: null }); host.toast?.('fail'); return false }
  const T = async v => (needsAr(v) ? tr(v) : v)
  const one = l => (useAI ? trLessonAI(l) : trLesson(l))
  const all = c.sections.flatMap(sec => sec.lessons)
  set({ trJob: { id, done: 0, total: all.length } })
  const title = arText(c.title)
  const out = { ...c, title: { ...c.title, ar: useAI ? (await trLessonAI({ ar: title }).catch(() => ({ ar: title }))).ar : await T(title) } }
  out.sections = []
  let n = 0
  for (const sec of c.sections) {
    const ls = []
    for (const l of sec.lessons) {
      ls.push(await one(l).catch(() => l))
      set({ trJob: { id, done: ++n, total: all.length } })
    }
    const st = arText(sec.title)
    out.sections.push({ ...sec, title: { ...sec.title, ar: useAI ? (await trLessonAI({ ar: st }).catch(() => ({ ar: st }))).ar : await T(st) }, lessons: ls })
  }
  out.lang = 'ar'
  keep(out, { cloudNow: true })
  host.saveStub?.(stubOf(out, { written: all.length }))
  set({ trJob: null })
  host.toast?.('ar')
  return true
}
const arText = o => (o && typeof o === 'object' ? (needsAr(o.ar) || !o.ar ? o.en || o.ar || '' : o.ar) : String(o || ''))

/** "عرّب كل المقررات": every imported course that still has English in its Arabic side, one after the other. */
export async function translateAll(ids, onStep) {
  let ok = 0
  for (let i = 0; i < ids.length; i++) { onStep?.(i, ids.length, ids[i]); if (await translateCourse(ids[i])) ok++ }
  onStep?.(ids.length, ids.length, null)
  return ok
}
