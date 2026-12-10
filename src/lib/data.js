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
  const courses = {}
  await Promise.all(hub.courses.map(async c => {
    courses[c.id] = c.file ? { ...c, ...(await loadJSON(c.file)) } : { ...c, sections: [] }
  }))
  return { hub, ui, glossary, tasks: tasks.tasks, courses }
}

/** Flat ordered list of lessons for one course, with section index. */
export function lessonsOf(course) {
  const out = []
  ;(course.sections || []).forEach((s, si) => s.lessons.forEach((l, li) => out.push({ ...l, section: s, si, li })))
  return out
}
export const lessonUrl = (course, l) => (course.lectureUrl && l.lec ? course.lectureUrl + l.lec : course.url)
