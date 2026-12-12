// Loads every JSON file under public/data. Paths stay relative so any host works.
const base = import.meta.env.BASE_URL || './'
const cache = new Map()

export async function loadJSON(path) {
  if (cache.has(path)) return cache.get(path)
  const p = fetch(base + 'data/' + path).then(r => {
    if (!r.ok) throw new Error(path + ' → ' + r.status)
    return r.json()
  })
  cache.set(path, p)
  return p
}

/** Loads hub.json, ui.json, glossary, tasks and every course whose entry has a "file". */
export async function loadAll() {
  const [hub, ui, glossary, tasks] = await Promise.all(['hub.json', 'ui.json', 'glossary.json', 'tasks.json'].map(loadJSON))
  const tools = await loadJSON('tools.json').then(x => x.tools || {}).catch(() => ({}))
  const courses = {}
  await Promise.all(hub.courses.map(async c => {
    courses[c.id] = c.file ? { ...c, ...(await loadJSON(c.file)) } : { ...c, sections: [] }
  }))
  return { hub, ui, glossary, tasks: tasks.tasks, courses, tools }
}

/** Flat ordered list of lessons for one course, with section index. */
/** Lesson number as people say it: section.lesson, e.g. "2.2" = section 2, lesson 2 (counted inside each course). */
export const lessonNo = (si, li) => `${si + 1}.${li + 1}`
/** Reads "2.2", "2-2", "2 2" or Arabic digits "٢.٢" → { s: 2, l: 2 }, or null. */
export function parseLessonNo(q) {
  const s = String(q || '').trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^(درس|lesson)\s*/i, '')
  const m = s.match(/^(\d{1,2})\s*[.\-/,،٫ ]\s*(\d{1,2})$/)
  return m ? { s: +m[1], l: +m[2] } : null
}
export function lessonsOf(course) {
  const out = []
  ;(course.sections || []).forEach((s, si) => s.lessons.forEach((l, li) => out.push({ ...l, section: s, si, li })))
  return out
}
/** A lesson may point at its own video (e.g. a YouTube bonus) via `video`; otherwise the course's Udemy lecture. */
export const lessonUrl = (course, l) => (l.video ? l.video : course.lectureUrl && l.lec ? course.lectureUrl + l.lec : course.url)

/** Udemy lecture link that starts the video at "m:ss" (Udemy honours ?start=<seconds>). */
export const atUrl = (course, l, at) => {
  const u = lessonUrl(course, l); if (!at) return u
  const [m, s] = String(at).split(':').map(Number)
  const sec = (m || 0) * 60 + (s || 0)
  const key = /youtube\.com|youtu\.be/.test(u) ? 't' : 'start'
  return u + (u.includes('?') ? '&' : '?') + key + '=' + sec
}
