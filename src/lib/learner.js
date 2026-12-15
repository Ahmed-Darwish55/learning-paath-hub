/* What Darwish AI knows about the learner and this platform. Built in the browser from the store + account
 * and sent with every question, so "which lesson am I on?", "which account am I signed in with?",
 * "how many courses do I have?" get exact answers instead of a web search. Plain text, kept short. */
import { lessonsOf, lessonNo } from './data.js'
import { courseStats, overall, currentStep, stepDone, resumeLesson, daysLeft, quizAvg, isDone } from './progress.js'
import { streak, today } from './store.js'
import { totalXp, todayXp, weekXp, rankOf, dayStreak, goalOf, mo } from './xp.js'

const PAGES = 'Home (#home), Courses (#courses), Path / timeline (#path), Report (#report), Planner (#plan), Notebook (#notes), Glossary (#glossary), Linux lab + terminal (#lab), GIS lab (#gis), Review cards (#review), Skills (#skills), Settings (#settings), Account (#account). Tools open from the toolbox button (phone: Tools tab).'

const ar = (x, lang) => (x && typeof x === 'object' ? (lang === 'ar' ? x.ar || x.en : x.en || x.ar) : x || '')
const lessonLabel = (c, l, lang) => `${lessonNo(l.si, l.li)} «${ar({ ar: l.ar, en: l.title }, lang)}» (course «${ar(c.title, lang)}», section ${l.si + 1} «${ar(l.section.title, lang) || ''}»)`

export function learnerProfile({ data, state, acct, route, lang = 'ar' }) {
  try {
    const out = []
    const hub = data.hub || {}, path = hub.path || {}
    const prof = acct?.profile || {}
    const name = prof.name || prof.full_name || ar(hub.owner?.name, lang)
    out.push(`today: ${today()}`)
    out.push(`learner: ${name || 'unknown'}${hub.owner?.role ? ' — ' + ar(hub.owner.role, 'en') : ''}`)
    if (acct?.user) out.push(`signed in as: ${acct.user.email || 'unknown email'}${prof.role ? ` (role: ${prof.role})` : ''}${prof.team ? `, team: ${prof.team}` : ''}; progress syncs to the cloud (${acct.sync || 'idle'})`)
    else out.push('signed in: no (progress is saved in this browser only)')
    out.push(`platform: "${ar(path.title, lang) || 'Learning hub'}" — an onboarding hub for this learner. Pages: ${PAGES}`)
    if (path.deadline) out.push(`deadline: ${path.deadline} (${daysLeft(path.deadline)} days left)${path.mentor ? `; mentor: ${ar(path.mentor, lang)}` : ''}${path.reviewer ? `; reviewer: ${ar(path.reviewer, lang)}` : ''}`)

    // where they are right now
    const here = route.course && data.courses[route.course]
    const hereL = here && route.lesson ? lessonsOf(here).find(l => l.id === route.lesson) : null
    out.push(`open page now: #${route.view || 'home'}${hereL ? ` — lesson ${lessonLabel(here, hereL, lang)}${isDone(state, here.id, hereL.id) ? ' [done]' : ''}` : here ? ` — course «${ar(here.title, lang)}»` : ''}`)
    const r = resumeLesson(data, state)
    if (r) out.push(`${r.fresh ? 'first lesson to start' : 'continue from (last lesson opened, or the next unfinished one)'}: ${lessonLabel(r.c, r.l, lang)}, lesson ${r.i + 1} of ${r.n} in that course`)

    // progress
    const o = overall(data, state)
    out.push(`overall progress: ${o.done}/${o.total} lessons done (${Math.round(o.ratio * 100)}%); streak: ${streak(state.done)} day(s); quizzes taken: ${Object.values(state.quiz || {}).filter(q => q.total).length}${quizAvg(state) != null ? `, average best score ${quizAvg(state)}%` : ''}`)
    const recent = Object.entries(state.done || {}).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 3).map(([k, d]) => {
      const [lid, cid] = k.split('@'); const c = data.courses[cid]; const l = c && lessonsOf(c).find(x => x.id === lid)
      return l ? `${lessonNo(l.si, l.li)} «${ar({ ar: l.ar, en: l.title }, lang)}» (${d})` : null
    }).filter(Boolean)
    if (recent.length) out.push(`last finished lessons: ${recent.join('; ')}`)

    // the path, week by week, with every course
    if (path.steps?.length) {
      const cur = currentStep(path, state, data.courses)
      let n = 0
      out.push('learning path (weeks → courses):')
      for (const s of path.steps) {
        const cs = s.courses.map(id => {
          const meta = (hub.courses || []).find(c => c.id === id) || {}, c = data.courses[id]
          if (!c && !meta.title) return null
          n++
          const st = c?.sections?.length ? courseStats(c, state) : null
          return `«${ar(c?.title || meta.title, lang)}»${st ? ` ${st.done}/${st.total} lessons` : ` (${meta.status === 'session' ? 'live session' : 'content coming soon'})`}`
        }).filter(Boolean)
        out.push(`- week ${s.n} «${ar(s.title, lang)}» ${s.start}→${s.end}${s.id === cur?.id ? ' [CURRENT]' : ''}${stepDone(s, state, data.courses) ? ' [done]' : ''}: ${cs.join(', ')}${s.task ? `; ends with a hands-on task${state.tasks?.[s.task] ? ' [submitted]' : ''}` : ''}`)
      }
      out.push(`courses on the path: ${n}`)
    }
    const mine = Object.values(state.custom || {}).filter(c => c && c.title)
    if (mine.length) out.push(`own imported Udemy courses (hidden from the sidebar for now): ${mine.length} — ${mine.slice(0, 6).map(c => `«${ar(c.title, lang)}»`).join(', ')}`)
    // everything else the learner has on the platform
    const xp = totalXp(state), rk = rankOf(xp), m = mo(state)
    out.push(`points: ${xp} total (rank «${rk?.ar || rk?.cur?.ar || ''}»), today ${todayXp(state)} of daily goal ${goalOf(state)}, this week ${weekXp(state)}; active-day streak ${dayStreak(state)}; shields ${m.shield ?? 0}; badges earned: ${Object.keys(m.badges || {}).length}`)
    const pl = state.plan
    if (pl) out.push(`study plan: ${pl.daily ?? '?'} h/day, days: ${Array.isArray(pl.days) ? pl.days.join(',') : pl.days ?? '?'}, ${Array.isArray(pl.cells) ? pl.cells.length : 0} half-hour slots chosen, reminder ${pl.lead ?? '?'} min before, pace ${pl.pace ?? '?'}, notifications ${pl.notify ? 'on' : 'off'}`)
    else out.push('study plan: not set up yet (#plan)')
    const notes = Object.values(state.book || {}).flat()
    out.push(`notebook: ${notes.length} note(s)${notes.length ? ` — latest: ${notes.slice(0, 3).map(n => `«${String(n.text || n.q || n.title || '').slice(0, 80)}»`).join('; ')}` : ''}; quick lesson notes: ${Object.keys(state.notes || {}).length}`)
    const tasks = Object.entries(state.tasks || {}).filter(([, v]) => v).map(([k]) => k)
    if (tasks.length) out.push(`practical tasks ticked: ${tasks.join(', ')}`)
    const labs = Object.entries(state.lab || {}).map(([id, l]) => `${id}: ${Object.keys(l?.done || {}).length} task(s)`)
    out.push(`Linux/GIS labs: ${labs.length ? labs.join('; ') : 'none started'}`)
    const fx = Object.entries(state.fix || {}).map(([id, f]) => `${id} ${f.stars || 0}★`)
    out.push(`fix-the-server missions: ${fx.length ? fx.join(', ') : 'none yet'}`)
    out.push(`review cards seen: ${Object.keys(state.srs || {}).length}`)
    const tools = Object.entries(state.tools || {}).map(([id, t]) => `${id}: ${t.s === 'yes' ? 'installed' : t.s === 'no' ? 'not yet' : 'step ' + (t.step ?? '?')}`)
    if (tools.length) out.push(`tool setup: ${tools.join(', ')}`)
    const qz = Object.entries(state.quiz || {}).filter(([, q]) => q.total).map(([id, q]) => `${id} best ${q.best}/${q.total} (${q.attempts} attempt(s))`)
    if (qz.length) out.push(`quiz results: ${qz.join('; ')}`)
    out.push(`settings: language ${state.lang || lang}, theme ${state.theme || 'system'}, colours ${state.palette || 'forest'}, look ${state.design || 'contour (new)'}, motion ${state.motion || 'full'}${state.idle ? `, auto sign-out after ${state.idle} idle min` : ''}`)

    // catalogue: every lesson of the path courses with its number (for "what is lesson 2.3?", "what's next?")
    const cat = []
    for (const s of path.steps || []) for (const id of s.courses) {
      const c = data.courses[id]; if (!c?.sections?.length) continue
      cat.push(`«${ar(c.title, lang)}» (${id}):`)
      for (const [si, sec] of c.sections.entries()) cat.push(`  ${si + 1}. ${ar(sec.title, lang)}: ` + sec.lessons.map((l, li) => `${si + 1}.${li + 1} ${ar({ ar: l.ar, en: l.title }, lang)}${isDone(state, id, l.id) ? ' ✓' : ''}${l.min ? ` (${l.min}m)` : ''}`).join(' | ') + (sec.quiz?.length ? ` | quiz: ${sec.quiz.length} questions${state.quiz?.[id + '-' + sec.id] ? ' [taken]' : ''}` : ''))
    }
    if (cat.length) out.push('lesson catalogue (✓ = done):\n' + cat.join('\n'))
    return out.join('\n').slice(0, 24000)
  } catch { return '' }
}
