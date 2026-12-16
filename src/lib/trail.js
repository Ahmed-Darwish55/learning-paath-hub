// "Where did I come from?" — a tiny in-app history of hash routes, kept per browser tab.
// Every hashchange either pushes (new page) or pops (the learner went back), so trailPrev()
// is always the page the learner actually came from, with a readable label.
import { useEffect, useState } from 'react'
import { parse } from './router.js'
import { lessonsOf } from './data.js'
import { pick } from './i18n.jsx'

const KEY = 'learningHub.trail'
const MAX = 30
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]') } catch { return [] } }
const write = s => { try { sessionStorage.setItem(KEY, JSON.stringify(s.slice(-MAX))) } catch { /* private mode */ } }
const norm = h => (h || '#home').replace(/^#?/, '#') === '#' ? '#home' : (h || '#home').replace(/^#?/, '#')

let stack = read()
function onHash() {
  const h = norm(location.hash)
  if (stack[stack.length - 1] === h) return
  if (stack[stack.length - 2] === h) stack.pop() // went back
  else stack.push(h)
  write(stack); listeners.forEach(f => f())
}
const listeners = new Set()
if (typeof window !== 'undefined') {
  if (!stack.length || stack[stack.length - 1] !== norm(location.hash)) { stack.push(norm(location.hash)); write(stack) }
  addEventListener('hashchange', onHash)
}

/** The page the learner was on before this one (null on the first page of the visit). */
export function trailPrev() { return stack.length > 1 ? stack[stack.length - 2] : null }
export function goBack() {
  const prev = trailPrev(); if (!prev) return
  if (history.length > 1) history.back(); else location.hash = prev
}
export function useTrail() {
  const [, setN] = useState(0)
  useEffect(() => { const f = () => setN(n => n + 1); listeners.add(f); return () => listeners.delete(f) }, [])
  return trailPrev()
}

/** Human label + icon for any hash route: "Lesson 2.3 · Reading files", "Quiz · Day 1", … */
export function routeInfo(hash, data, lang) {
  const p = x => pick(x, lang)
  const ar = lang !== 'en'
  const r = parse(hash || '#home')
  const c = r.course && data.courses[r.course]
  const named = {
    home: [ar ? 'الرئيسية' : 'Home', 'home'], path: [ar ? 'مسار التعلّم' : 'Learning path', 'path'], courses: [ar ? 'الكورسات' : 'Courses', 'courses'],
    glossary: [ar ? 'القاموس' : 'Glossary', 'courses'], report: [ar ? 'التقرير' : 'Report', 'report'], settings: [ar ? 'الإعدادات' : 'Settings', 'settings'],
    plan: [ar ? 'جدول المذاكرة' : 'Study planner', 'calendar'], notes: [ar ? 'دفتر الملاحظات' : 'Notebook', 'edit'], lab: [ar ? 'المعمل' : 'Lab', 'terminal'],
    review: [ar ? 'المراجعة' : 'Review', 'quiz'], skills: [ar ? 'المهارات' : 'Skills', 'report'], team: [ar ? 'الفريق' : 'Team', 'group'], account: [ar ? 'حسابي' : 'Account', 'user'],
    league: [ar ? 'دوري الأسبوع' : 'Weekly league', 'trophy'], room: [ar ? 'غرف المذاكرة' : 'Study rooms', 'group'], badges: [ar ? 'الأوسمة' : 'Badges', 'trophy'],
    gis: ['GIS Lab', 'map'], studio: ['Course Studio', 'sparkle'], cert: [ar ? 'الشهادة' : 'Certificate', 'trophy'], task: [ar ? 'المهمة العملية' : 'Hands-on task', 'task'], rootfs: [ar ? 'خريطة مجلدات Linux' : 'Linux folder map', 'folder'], install: [ar ? 'محاكي التثبيت' : 'Install simulator', 'disk'], exam: [ar ? 'الاختبار النهائي' : 'Final exam', 'trophy'], fix: [ar ? 'أصلح الخادم' : 'Fix the server', 'server'],
  }
  if (r.view === 'lesson' && c) {
    const all = lessonsOf(c), l = all.find(x => x.id === r.lesson)
    if (l) return { label: `${ar ? 'درس' : 'Lesson'} ${l.si + 1}.${l.li + 1} · ${ar ? l.ar : l.title}`, icon: 'lesson' }
  }
  if (r.view === 'quiz' && c) { const s = c.sections.find(x => x.id === r.section); return { label: `${ar ? 'امتحان' : 'Quiz'} · ${s ? p(s.title) : ''}`, icon: 'quiz' } }
  if (r.view === 'course' && c) return { label: p(c.title), icon: 'courses' }
  if (r.view === 'notes' && c) return { label: `${named.notes[0]} · ${p(c.title)}`, icon: 'edit' }
  const n = named[r.view] || named.home
  return { label: n[0], icon: n[1] }
}
