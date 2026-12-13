/* Library care for imported courses (state.custom):
 * - duplicates: the same course imported twice (same Udemy id, or the same title once spaces/case/punctuation are ignored).
 *   In each group we KEEP the copy with the most lessons, then the most progress, then Arabic, then the newest id;
 *   the rest are duplicates.
 * - English: courses whose Arabic side still holds English (lang !== 'ar'). */
import { forget } from './courseStore.js'
import { deleteCourseCloud } from './cloud.js'

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[ً-ٟ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const titleKey = c => norm(typeof c.title === 'object' ? c.title.en || c.title.ar : c.title)
const lessonsOf = c => c.lessons || c.total || (c.sections || []).reduce((a, s) => a + (s.lessons?.length || 0), 0)
const doneOf = (c, done) => Object.keys(done || {}).filter(k => k.endsWith('@' + c.id)).length

export function findDuplicates(custom, done) {
  const list = Object.values(custom || {}).filter(c => c?.id && !c.importing)
  const groups = new Map()
  for (const c of list) {
    const keys = [c.udemyId && 'u:' + c.udemyId, titleKey(c) && 't:' + titleKey(c)].filter(Boolean)
    // join the first group that shares any key (Udemy id or title)
    let g = keys.map(k => groups.get(k)).find(Boolean)
    if (!g) g = { items: [] }
    g.items.push(c)
    keys.forEach(k => groups.set(k, g))
  }
  const seen = new Set(), out = []
  for (const g of groups.values()) {
    if (seen.has(g) || g.items.length < 2) continue
    seen.add(g)
    const ranked = [...g.items].sort((a, b) => lessonsOf(b) - lessonsOf(a) || doneOf(b, done) - doneOf(a, done) || (b.lang === 'ar') - (a.lang === 'ar') || String(b.id).localeCompare(String(a.id)))
    out.push({ keep: ranked[0], drop: ranked.slice(1) })
  }
  return out
}

/** Remove one imported course everywhere: progress card, this device, and the server copy. */
export function removeCourse(store, c) {
  store.delCustom(c.id)
  if (c.stub) { forget(c.id); deleteCourseCloud(c.id).catch(() => {}) }
}

export const englishCourses = custom => Object.values(custom || {}).filter(c => c?.id && !c.importing && c.lang !== 'ar')
