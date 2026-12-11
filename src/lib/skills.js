/* Skills map: turns raw progress into "how strong am I at each skill?".
 * One skill per course section (lessons + best quiz + the Linux lab tied to that section) plus one for PostGIS
 * (the GIS labs). Score 0..100 = weighted average of the parts that exist for that skill. */
import { isDone } from './progress.js'

const W = { lessons: 0.35, quiz: 0.4, lab: 0.25 }
export const levelOf = s => (s == null ? 'none' : s >= 75 ? 'strong' : s >= 40 ? 'mid' : s > 0 ? 'weak' : 'none')

export function skillsOf(data, state, labs = [], gisLabs = []) {
  const st = { done: {}, quiz: {}, lab: {}, ...state }
  const labRatio = l => { const d = st.lab?.[l.id]?.done || {}; return l.tasks.filter(t => d[t.id]).length / l.tasks.length }
  const out = []
  for (const hc of data.hub.courses) {
    const c = data.courses[hc.id]; if (!c?.sections?.length) continue
    for (const sec of c.sections) {
      const ls = sec.lessons || []; if (!ls.length) continue
      const lessons = ls.filter(l => isDone(st, c.id, l.id)).length / ls.length
      const q = sec.quiz?.length ? st.quiz[c.id + '-' + sec.id] : undefined
      const quiz = sec.quiz?.length ? (q?.total ? q.best / q.total : 0) : null
      const lab = labs.find(l => l.course === c.id && l.section === sec.id)
      const labR = lab ? labRatio(lab) : null
      const parts = { lessons, quiz, lab: labR }
      let w = 0, s = 0
      for (const k of Object.keys(W)) if (parts[k] != null) { w += W[k]; s += W[k] * parts[k] }
      const score = Math.round((s / w) * 100)
      const firstOpen = ls.find(l => !isDone(st, c.id, l.id))
      const next = firstOpen ? { kind: 'lesson', href: `#lesson-${c.id}-${firstOpen.id}` }
        : quiz != null && quiz < 0.8 ? { kind: 'quiz', href: `#quiz-${c.id}-${sec.id}` }
        : lab && labR < 1 ? { kind: 'lab', href: '#lab-' + lab.id } : null
      out.push({ id: c.id + '-' + sec.id, title: sec.title, course: c.title, score, parts, level: levelOf(score), next })
    }
  }
  if (gisLabs.length) {
    const r = gisLabs.reduce((a, l) => a + labRatio(l), 0) / gisLabs.length
    const open = gisLabs.find(l => labRatio(l) < 1)
    out.push({ id: 'postgis', title: { ar: 'PostGIS والتحليل المكاني', en: 'PostGIS & spatial analysis' }, course: { ar: 'GIS Lab', en: 'GIS Lab' }, score: Math.round(r * 100), parts: { lessons: null, quiz: null, lab: r }, level: levelOf(Math.round(r * 100)), next: open ? { kind: 'gis', href: '#gis-' + open.id } : null })
  }
  return out
}

/** Courses of the path that have no content yet: shown as "coming" so the map is honest about its coverage. */
export const comingSkills = data => data.hub.courses.filter(c => c.status === 'soon' && !data.courses[c.id]?.sections?.length).map(c => c.title)

export const weakest = skills => [...skills].filter(s => s.next).sort((a, b) => a.score - b.score)[0] || null
export const strongest = skills => [...skills].filter(s => s.score > 0).sort((a, b) => b.score - a.score)[0] || null
