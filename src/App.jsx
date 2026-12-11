import gsap from 'gsap'
import { reduce } from './lib/motion.js'
import { useEffect, useMemo, useState } from 'react'
import { loadAll } from './lib/data.js'
import { LangCtx, pick } from './lib/i18n.jsx'
import { useStore } from './lib/store.js'
import { useRoute } from './lib/router.js'
import AppShell from './components/shell/AppShell.jsx'
import Home from './views/Home.jsx'
import PathView from './views/PathView.jsx'
import Courses from './views/Courses.jsx'
import CourseView from './views/CourseView.jsx'
import LessonView from './views/LessonView.jsx'
import QuizView from './views/QuizView.jsx'
import TaskView from './views/TaskView.jsx'
import Glossary from './views/Glossary.jsx'
import Report from './views/Report.jsx'
import Settings from './views/Settings.jsx'
import NotebookView from './views/NotebookView.jsx'
import PlannerView from './views/PlannerView.jsx'
import LivePill from './components/LivePill.jsx'
import Buddy from './components/Buddy.jsx'
import LabView from './views/LabView.jsx'
import GisView from './views/GisView.jsx'
import SkillsView from './views/SkillsView.jsx'
import Account from './views/Account.jsx'
import TeamView from './views/TeamView.jsx'
import StudioView from './views/StudioView.jsx'
import ReviewView from './views/ReviewView.jsx'
import CertView from './views/CertView.jsx'
import { initAccount, useAccount, pull, teamCourses } from './lib/cloud.js'

const VIEWS = { home: Home, path: PathView, courses: Courses, course: CourseView, lesson: LessonView, quiz: QuizView, task: TaskView, glossary: Glossary, report: Report, settings: Settings, notes: NotebookView, plan: PlannerView, lab: LabView, gis: GisView, skills: SkillsView, account: Account, team: TeamView, studio: StudioView, review: ReviewView, cert: CertView }

export default function App() {
  const [data, setData] = useState(null)
  const [err, setErr] = useState(null)
  const store = useStore()
  const route = useRoute()
  const lang = store.state.lang || 'ar'
  const theme = store.state.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

  const acct = useAccount()
  const [shared, setShared] = useState([])
  useEffect(() => { loadAll().then(setData).catch(e => setErr(String(e))); initAccount() }, [])
  // on sign-in (and when the tab comes back), merge the server copy so every device shows the same progress
  useEffect(() => {
    if (!acct.user) return
    const sync = () => pull(store.state).then(m => m && store.replace({ ...store.state, ...m }))
    sync(); teamCourses().then(setShared).catch(() => {})
    const vis = () => document.visibilityState === 'visible' && sync()
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [acct.user?.id])
  // courses made in Course Studio (mine + shared with my team) join the catalogue
  const full = useMemo(() => {
    if (!data) return null
    const extra = [...shared, ...Object.values(store.state.custom || {})].filter(c => c?.id && c.sections)
    if (!extra.length) return data
    const courses = { ...data.courses }; const list = [...data.hub.courses]
    for (const c of extra) { courses[c.id] = c; if (!list.some(x => x.id === c.id)) list.push({ id: c.id, status: 'ready', provider: c.provider, title: c.title, scope: c.scope, hours: c.hours, url: c.url, icon: 'sparkle', generated: true }) }
    return { ...data, courses, hub: { ...data.hub, courses: list } }
  }, [data, shared, store.state.custom])
  useEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; h.dataset.theme = theme
    h.dataset.motion = store.state.motion === 'less' ? 'less' : 'full'
    h.dataset.palette = store.state.palette || 'forest'
  }, [lang, theme, store.state.motion, store.state.palette])
  useEffect(() => { if (route.view === 'lesson') store.set('last', location.hash) }, [route.view, route.lesson])
  useEffect(() => { if (data) document.title = pick(data.ui.appName, lang) + ' · ' + pick(data.hub.path.title, lang) }, [data, lang])
  // boot splash (lives in index.html so it animates before any JS): fill the bar, then lift it off like a sheet
  useEffect(() => {
    const sp = document.getElementById('splash'); if (!sp) return
    if (!data) { document.documentElement.style.setProperty('--boot', '.62'); return }
    document.documentElement.style.setProperty('--boot', '1')
    sp.setAttribute('aria-busy', 'false')
    const t = setTimeout(() => {
      if (reduce()) { sp.remove(); return }
      gsap.to(sp.querySelector('.sp-box'), { scale: 1.06, filter: 'blur(10px)', opacity: 0, duration: 0.45, ease: 'power2.in' })
      gsap.to(sp, { opacity: 0, duration: 0.5, delay: 0.2, ease: 'power2.inOut', onComplete: () => sp.remove() })
    }, 420)
    return () => clearTimeout(t)
  }, [data])

  const ctx = useMemo(() => ({ lang, ui: data?.ui || {} }), [lang, data])
  if (err) return <div className="wrap" style={{ padding: 40 }}><h2>Could not load data</h2><pre>{err}</pre></div>
  if (!full) return null
  const View = VIEWS[route.view] || Home
  return (
    <LangCtx.Provider value={ctx}>
      <AppShell data={full} store={store} route={route}>
        <View key={location.hash} data={full} store={store} route={route} />
      </AppShell>
      <LivePill data={full} store={store} route={route} />
      <Buddy data={full} route={route} />
    </LangCtx.Provider>
  )
}
