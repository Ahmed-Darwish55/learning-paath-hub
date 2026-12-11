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

const VIEWS = { home: Home, path: PathView, courses: Courses, course: CourseView, lesson: LessonView, quiz: QuizView, task: TaskView, glossary: Glossary, report: Report, settings: Settings, notes: NotebookView, plan: PlannerView }

export default function App() {
  const [data, setData] = useState(null)
  const [err, setErr] = useState(null)
  const store = useStore()
  const route = useRoute()
  const lang = store.state.lang || 'ar'
  const theme = store.state.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

  useEffect(() => { loadAll().then(setData).catch(e => setErr(String(e))) }, [])
  useEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; h.dataset.theme = theme
    h.dataset.motion = store.state.motion === 'less' ? 'less' : 'full'
  }, [lang, theme, store.state.motion])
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
  if (!data) return null
  const View = VIEWS[route.view] || Home
  return (
    <LangCtx.Provider value={ctx}>
      <AppShell data={data} store={store} route={route}>
        <View key={location.hash} data={data} store={store} route={route} />
      </AppShell>
      <LivePill data={data} store={store} route={route} />
    </LangCtx.Provider>
  )
}
