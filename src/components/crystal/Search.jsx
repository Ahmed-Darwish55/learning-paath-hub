/* Crystal look — the search button. Like iOS Spotlight: the round glass button itself morphs into a search sheet
 * (the same jelly morph as every menu), the field is focused at once, and results come as you type:
 * lessons (by name or by number such as 2.3), courses, pages and tools, and glossary terms. Enter opens the first one. */
import { useMemo, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { JellyPopover, JellyItem } from '../JellyMenu.jsx'
import { parseLessonNo } from '../../lib/data.js'

const PAGES = [
  ['home', 'home', 'الرئيسية', 'Home'], ['courses', 'courses', 'المقررات', 'Courses'], ['path', 'path', 'المسار', 'Path'],
  ['report', 'report', 'التقرير', 'Report'], ['plan', 'calendar', 'جدول المذاكرة', 'Planner'], ['notes', 'edit', 'ملاحظاتي', 'My notes'],
  ['review', 'bulb', 'مراجعة 5 دقائق', '5-min review'], ['glossary', 'glossary', 'القاموس', 'Glossary'], ['lab', 'terminal', 'Linux Lab', 'Linux Lab'],
  ['fix', 'server', 'أصلح الخادم', 'Fix the server'], ['install', 'disk', 'محاكي التثبيت', 'Install simulator'], ['rootfs', 'folder', 'مجلدات Linux', 'Linux folders'],
  ['gis', 'map', 'GIS Lab', 'GIS Lab'], ['skills', 'dashboard', 'مهاراتي', 'My skills'], ['badges', 'trophy', 'الأوسمة', 'Badges'],
  ['league', 'trophy', 'دوري الأسبوع', 'Weekly league'], ['room', 'group', 'غرف المذاكرة', 'Study rooms'], ['studio', 'sparkle', 'مولّد الكورسات', 'Course studio'],
  ['cert', 'shield', 'الشهادة', 'Certificate'], ['settings', 'settings', 'الإعدادات', 'Settings'], ['account', 'user', 'حسابي', 'Account'],
]

export default function Search({ data, mobile }) {
  const { p } = useT()
  const [q, setQ] = useState('')
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return null
    const has = v => (v || '').toLowerCase().includes(s)
    const courses = Object.values(data.courses || {})
    const lessons = []
    const no = parseLessonNo(s)
    if (no) for (const c of courses) { const l = c.sections?.[no.s - 1]?.lessons?.[no.l - 1]; if (l) lessons.push({ c, l, n: `${no.s}.${no.l}` }) }
    for (const c of courses) (c.sections || []).forEach((sec, si) => sec.lessons.forEach((l, li) => {
      if (lessons.length < 8 && !lessons.some(h => h.l === l) && (has(l.ar) || has(l.title))) lessons.push({ c, l, n: `${si + 1}.${li + 1}` })
    }))
    return {
      lessons,
      courses: courses.filter(c => has(c.title?.ar) || has(c.title?.en)).slice(0, 4),
      pages: PAGES.filter(x => has(x[2]) || has(x[3]) || x[0].includes(s)).slice(0, 5),
      terms: (data.glossary?.terms || []).filter(g => has(g.term) || has(g.ar)).slice(0, 4),
    }
  }, [q, data])
  const count = hits ? hits.lessons.length + hits.courses.length + hits.pages.length + hits.terms.length : 0
  const w = Math.min(420, (typeof innerWidth === 'number' ? innerWidth : 440) - 24)
  return <JellyPopover align="center" side={mobile ? 'top' : 'bottom'} width={w} gap={12} label={p({ ar: 'بحث', en: 'Search' })} className="cr-spot" onOpenChange={o => { if (!o) setQ(''); else [80, 420].forEach(ms => setTimeout(() => document.querySelector('.cr-spot input')?.focus({ preventScroll: true }), ms)) }}
    trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="cr-circle cr-search cr-glass cr-lg" {...props} onClick={toggle} aria-label={p({ ar: 'بحث', en: 'Search' })}><Icon name="search" size={22} /></button>}>
    <label className="cr-spot-f">
      <Icon name="search" size={18} />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={p({ ar: 'ابحث عن درس أو رقمه أو أداة أو مصطلح', en: 'Search a lesson, its number, a tool or a term' })}
        onKeyDown={e => { if (e.key === 'Enter') { const a = e.currentTarget.closest('.cr-spot')?.querySelector('.cr-spot-res a[href]'); if (a) { e.preventDefault(); a.click() } } }} />
      {q && <button type="button" className="cr-spot-x" onClick={() => setQ('')} aria-label={p({ ar: 'مسح', en: 'Clear' })}><Icon name="close" size={12} /></button>}
    </label>
    <div className="cr-spot-res">
      {!hits && <div className="cr-spot-hint">
        <span>{p({ ar: 'جرّب:', en: 'Try:' })}</span>
        {['2.3', 'ssh', p({ ar: 'الجدول', en: 'Planner' })].map(x => <button key={x} type="button" className="chip" onClick={() => setQ(x)}>{x}</button>)}
      </div>}
      {hits && count === 0 && <div className="cr-spot-none">{p({ ar: 'لا توجد نتائج. جرّب كلمة أخرى أو رقم الدرس.', en: 'No results. Try another word or the lesson number.' })}</div>}
      {hits?.lessons.length > 0 && <><small className="cr-spot-k">{p({ ar: 'الدروس', en: 'Lessons' })}</small>
        {hits.lessons.map(({ c, l, n }) => <JellyItem key={c.id + l.id} href={`#lesson-${c.id}-${l.id}`} icon="lesson" shortcut={n}>
          <span className="cr-spot-t"><b>{p({ ar: l.ar, en: l.title })}</b><small><bdi>{p(c.title)}</bdi></small></span></JellyItem>)}</>}
      {hits?.courses.length > 0 && <><small className="cr-spot-k">{p({ ar: 'المقررات', en: 'Courses' })}</small>
        {hits.courses.map(c => <JellyItem key={c.id} href={`#course-${c.id}`} icon="courses"><span className="cr-spot-t"><b>{p(c.title)}</b></span></JellyItem>)}</>}
      {hits?.pages.length > 0 && <><small className="cr-spot-k">{p({ ar: 'الصفحات والأدوات', en: 'Pages and tools' })}</small>
        {hits.pages.map(([v, ic, ar, en]) => <JellyItem key={v} href={'#' + v} icon={ic}><span className="cr-spot-t"><b>{p({ ar, en })}</b></span></JellyItem>)}</>}
      {hits?.terms.length > 0 && <><small className="cr-spot-k">{p({ ar: 'القاموس', en: 'Glossary' })}</small>
        {hits.terms.map(g => <JellyItem key={g.term} href="#glossary" icon="glossary"><span className="cr-spot-t"><b dir="ltr">{g.term}</b><small>{p({ ar: g.ar, en: g.en })}</small></span></JellyItem>)}</>}
    </div>
  </JellyPopover>
}
