// Notebook model: typed agenda entries per lesson, spaced review, course roll-ups and export.
// Entries live in state.book[lessonId@courseId] = [{ id, k, text, at, upd?, done?, pin?, rv?: { n, due } }]
import { lessonsOf } from './data.js'
import { doneKey, isDone } from './progress.js'
import { today } from './store.js'

/** The four entry kinds. Colour tokens map to CSS (--k-*). */
export const KINDS = [
  { id: 'note', icon: 'edit', ar: 'ملاحظة', en: 'Note', hintAr: 'اكتب الفكرة بكلامك', hintEn: 'The idea in your own words' },
  { id: 'key', icon: 'bulb', ar: 'نقطة مهمة', en: 'Key point', hintAr: 'حاجة لازم تفتكرها في الشغل', hintEn: 'Something to remember at work' },
  { id: 'question', icon: 'quiz', ar: 'سؤال', en: 'Question', hintAr: 'اسأل فيه الـ buddy بعدين', hintEn: 'Ask your buddy later' },
  { id: 'todo', icon: 'task', ar: 'مهمة', en: 'To-do', hintAr: 'حاجة هتعملها بإيدك', hintEn: 'Something to do hands-on' }
]
export const kindOf = id => KINDS.find(k => k.id === id) || KINDS[0]

/** Spaced review ladder (days). n = how many times it was remembered. */
export const LADDER = [1, 3, 7, 14, 30]
export const addDays = (iso, d) => { const x = new Date(iso + 'T00:00:00'); x.setDate(x.getDate() + d); return fmt(x) }
const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const startReview = () => ({ n: 0, due: addDays(today(), LADDER[0]) })
export const remembered = rv => { const n = Math.min((rv?.n || 0) + 1, LADDER.length - 1); return { n, due: addDays(today(), LADDER[n]) } }
export const again = () => ({ n: 0, due: addDays(today(), LADDER[0]) })

export const entriesOf = (state, courseId, lessonId) => state.book?.[doneKey(courseId, lessonId)] || []

/** All entries of a course grouped section → lesson, in course order. */
export function courseBook(course, state) {
  const secs = (course.sections || []).map((sec, si) => {
    const lessons = sec.lessons.map((l, li) => ({ l, li, entries: sort(entriesOf(state, course.id, l.id)) })).filter(x => x.entries.length)
    return { sec, si, lessons }
  })
  return secs
}
const sort = list => [...list].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || String(b.at).localeCompare(String(a.at)))

export function flatCourse(course, state) {
  const out = []
  lessonsOf(course).forEach(l => entriesOf(state, course.id, l.id).forEach(e => out.push({ c: course, l, e, key: doneKey(course.id, l.id) })))
  return out
}
export function flatAll(data, state) {
  return Object.values(data.courses).flatMap(c => flatCourse(c, state))
}
export function stats(list) {
  const s = { total: list.length, note: 0, key: 0, question: 0, todo: 0, openQ: 0, openTodo: 0, review: 0, due: 0 }
  const t = today()
  for (const { e } of list) {
    s[e.k] = (s[e.k] || 0) + 1
    if (e.k === 'question' && !e.done) s.openQ++
    if (e.k === 'todo' && !e.done) s.openTodo++
    if (e.rv) { s.review++; if (e.rv.due <= t) s.due++ }
  }
  return s
}
export const dueList = list => list.filter(x => x.e.rv && x.e.rv.due <= today())

/** Course-end review checklist: what a reviewer would ask before the hands-on task. */
export function courseReview(course, state) {
  const ls = lessonsOf(course)
  const flat = flatCourse(course, state)
  const st = stats(flat)
  const noNotes = ls.filter(l => !entriesOf(state, course.id, l.id).length)
  const notDone = ls.filter(l => !isDone(state, course.id, l.id))
  const quizzes = (course.sections || []).filter(s => s.quiz?.length).map(s => ({ s, q: state.quiz[course.id + '-' + s.id] }))
  const weakQuiz = quizzes.filter(x => !x.q || x.q.best / x.q.total < 0.8)
  return { ls, flat, st, noNotes, notDone, quizzes, weakQuiz }
}

/** Markdown export of one course notebook (keeps Arabic RTL-friendly: one entry per bullet). */
export function toMarkdown(course, state, p, lang) {
  const L = (ar, en) => (lang === 'ar' ? ar : en)
  const out = [`# ${p(course.title)} · ${L('دفتر الملاحظات', 'Notebook')}`, '', `> ${L('اتصدّر', 'Exported')} ${today()}`, '']
  for (const { sec, si, lessons } of courseBook(course, state)) {
    if (!lessons.length) continue
    out.push(`## ${si + 1}. ${p(sec.title)}`, '')
    for (const { l, li, entries } of lessons) {
      out.push(`### ${si + 1}.${li + 1} ${p({ ar: l.ar, en: l.title })}`, '')
      for (const e of entries) {
        const k = kindOf(e.k)
        const box = e.k === 'todo' || e.k === 'question' ? (e.done ? '[x] ' : '[ ] ') : ''
        out.push(`- ${box}**${L(k.ar, k.en)}:** ${e.text.replace(/\n+/g, ' / ')}`)
      }
      out.push('')
    }
  }
  return out.join('\n')
}

// Inside a Claude artifact page plain downloads are blocked; its `downloads` capability saves files instead.
let dlCap = null
if (typeof window !== 'undefined' && window.claude?.use) dlCap = window.claude.use('downloads').catch(() => null)
export async function download(name, text, type = 'text/plain') {
  const cap = dlCap && await Promise.race([dlCap, new Promise(r => setTimeout(() => r(null), 300))])
  if (cap) { try { await cap.save({ filename: name, data: text }); return true } catch { return false } }
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return true
}

export const timeOf = iso => { try { return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) } catch { return '' } }
export const dayOf = (iso, lang) => { try { return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' }) } catch { return '' } }
