import NotFound from './views/NotFound.jsx'
import gsap from 'gsap'
import { reduce } from './lib/motion.js'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Loader from './components/Loader.jsx'
import { loadAll } from './lib/data.js'
import { LangCtx, pick } from './lib/i18n.jsx'
import { useStore } from './lib/store.js'
import { useRoute } from './lib/router.js'
import AppShell from './components/shell/AppShell.jsx'
import Home from './views/Home.jsx'
import Courses from './views/Courses.jsx'
import CourseView from './views/CourseView.jsx'
import AutoLesson from './player/AutoLesson.jsx'
import QuizView from './views/QuizView.jsx'
import LivePill from './components/LivePill.jsx'
import NowNotch from './components/shell/NowNotch.jsx'
import Buddy from './components/Buddy.jsx'
import Account from './views/Account.jsx'
import { MODE, initAccount, useAccount, pull, flush, teamCourses, mergeState, saveCourseCloud, loadCourseCloud } from './lib/cloud.js'
import { bindCloud, useBodies, body, ensure } from './lib/courseStore.js'
bindCloud({ save: saveCourseCloud, load: loadCourseCloud })
import IdleGuard from './components/IdleGuard.jsx'
import ImportDock from './components/ImportDock.jsx'
import WordPop from './components/WordPop.jsx'
import { topoBg } from './components/contour/Topo.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { toast } from './components/ui.jsx'
import { MotivationRuntime } from './components/motivation/Motivation.jsx'
import { startLive, stopLive, setWhere } from './lib/live.js'
import { routeInfo } from './lib/trail.js'

// A deployment built without the Supabase keys (a second Vercel project, an old preview) looks identical but has no
// accounts and saves nothing. Say so on screen and point to the real site instead of failing silently.
const OFFICIAL = import.meta.env.VITE_OFFICIAL_URL || 'https://learning-paath-hub.vercel.app/'
const WRONG_LINK = MODE === 'demo' && typeof location !== 'undefined' && /\.vercel\.app$/.test(location.hostname) && location.hostname !== new URL(OFFICIAL).hostname
  && !/^learning-paath-hub-[a-z0-9-]+\.vercel\.app$/.test(location.hostname) // a pull-request preview, opened on purpose to review a change

// Tool pages load their code on first visit (and quietly in the background once the hub is idle), so the first
// screen on a phone downloads only what it shows.
const lazyView = f => { const C = lazy(f); C.preload = f; return C }
const Glossary = lazyView(() => import('./views/Glossary.jsx'))
const Report = lazyView(() => import('./views/Report.jsx'))
const Settings = lazyView(() => import('./views/Settings.jsx'))
const NotebookView = lazyView(() => import('./views/NotebookView.jsx'))
const PlannerView = lazyView(() => import('./views/PlannerView.jsx'))
const LabView = lazyView(() => import('./views/LabView.jsx'))
const GisView = lazyView(() => import('./views/GisView.jsx'))
const SkillsView = lazyView(() => import('./views/SkillsView.jsx'))
const TeamView = lazyView(() => import('./views/TeamView.jsx'))
const StudioView = lazyView(() => import('./views/StudioView.jsx'))
const ReviewView = lazyView(() => import('./views/ReviewView.jsx'))
const CertView = lazyView(() => import('./views/CertView.jsx'))
const RootFsView = lazyView(() => import('./views/RootFsView.jsx'))
const InstallView = lazyView(() => import('./views/InstallView.jsx'))
const FixView = lazyView(() => import('./views/FixView.jsx'))
const ExamView = lazyView(() => import('./views/ExamView.jsx'))
const TaskView = lazyView(() => import('./views/TaskView.jsx'))
const PathView = lazyView(() => import('./views/PathView.jsx'))
const LeagueView = lazyView(() => import('./views/LeagueView.jsx'))
const RoomView = lazyView(() => import('./views/RoomView.jsx'))
const BadgesView = lazyView(() => import('./views/BadgesView.jsx'))
const preloadViews = () => [Glossary, Report, Settings, NotebookView, PlannerView, LabView, GisView, SkillsView, TeamView, StudioView, ReviewView, CertView, RootFsView, InstallView, FixView, ExamView, TaskView, PathView, LeagueView, RoomView, BadgesView].forEach(v => v.preload().catch(() => {}))

const VIEWS = { home: Home, path: PathView, courses: Courses, course: CourseView, lesson: AutoLesson, quiz: QuizView, task: TaskView, glossary: Glossary, report: Report, settings: Settings, notes: NotebookView, plan: PlannerView, lab: LabView, gis: GisView, skills: SkillsView, account: Account, team: TeamView, studio: StudioView, review: ReviewView, cert: CertView, rootfs: RootFsView, install: InstallView, fix: FixView, exam: ExamView, league: LeagueView, room: RoomView, badges: BadgesView }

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
  useEffect(() => { if (!data) return; const idle = window.requestIdleCallback || (f => setTimeout(f, 1500)); const id = idle(preloadViews, { timeout: 4000 }) ; return () => (window.cancelIdleCallback || clearTimeout)(id) }, [!!data])
  // on sign-in (and when the tab comes back), merge the server copy so every device shows the same progress
  const [unlocking, setUnlocking] = useState(false) // the padlock is still playing its "open" animation
  const stateRef = useRef(store.state); stateRef.current = store.state
  const restored = useRef(null)
  useEffect(() => {
    const uid = acct.user?.id
    if (!uid) return
    const sync = async () => {
      const remote = await pull()
      if (!remote) return
      // first sync of this sign-in: reopen the page they were on last (any device)
      if (restored.current !== uid) {
        restored.current = uid
        const cur = stateRef.current
        const mine = cur.owner && cur.owner !== uid ? {} : cur
        const where = mergeState(mine, remote).where?.h
        const here = location.hash.replace(/^#/, '')
        if (where && where !== '#' + here && (!here || here === 'home' || here === 'account')) {
          location.hash = where
          toast(lang === 'ar' ? 'تابعنا من آخر مكان كنت فيه' : 'Back to where you left off')
        }
      }
      store.absorb(remote, uid)
    }
    sync(); teamCourses().then(setShared).catch(() => {})
    const vis = () => (document.visibilityState === 'visible' ? sync() : flush())
    document.addEventListener('visibilitychange', vis)
    addEventListener('pagehide', flush)
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', flush) }
  }, [acct.user?.id])
  // remember the page they are on, so the next sign-in (on any device) reopens it
  useEffect(() => {
    if (!acct.user || unlocking) return
    const h = location.hash
    if (!h || h === '#home' || route.view === 'account') return
    if (store.state.where?.h !== h) store.set('where', { h, at: new Date().toISOString() })
  }, [route, acct.user?.id, unlocking])
  // courses made in Course Studio (mine + shared with my team) join the catalogue
  const bv = useBodies()
  const stubIds = Object.values(store.state.custom || {}).filter(c => c?.stub).map(c => c.id).join(',')
  useEffect(() => { if (stubIds && acct.ready) ensure(stubIds.split(',')) }, [stubIds, acct.ready, acct.user?.id])
  const full = useMemo(() => {
    if (!data) return null
    // big imported courses keep only a small card in progress state; the lessons come from device/server storage
    const mine = Object.values(store.state.custom || {}).map(c => (c?.stub ? { ...(body(c.id) || { sections: [], loading: true }), ...c, sections: body(c.id)?.sections || [], title: body(c.id)?.title || c.title } : c))
    const extra = [...shared, ...mine].filter(c => c?.id && c.sections)
    if (!extra.length) return data
    const courses = { ...data.courses }; const list = [...data.hub.courses]
    for (const c of extra) { courses[c.id] = c; if (!list.some(x => x.id === c.id)) list.push({ id: c.id, status: 'ready', provider: c.provider, title: c.title, scope: c.scope, hours: c.hours, url: c.url, icon: 'sparkle', generated: true, auto: c.auto, image: c.image }) }
    return { ...data, courses, hub: { ...data.hub, courses: list } }
  }, [data, shared, store.state.custom, bv])
  // set before children render so isContour() is right in the same render as a Settings switch
  if (typeof document !== 'undefined') { const h = document.documentElement; h.dataset.design = store.state.design === 'classic' ? 'classic' : 'contour'; h.dataset.skin = store.state.design === 'crystal' ? 'crystal' : 'none' }
  useEffect(() => {
    const h = document.documentElement
    h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; h.dataset.theme = theme
    h.dataset.motion = store.state.motion === 'less' ? 'less' : 'full'
    h.dataset.palette = store.state.palette || 'forest'
    h.dataset.design = store.state.design === 'classic' ? 'classic' : 'contour'
    // third look «كريستال» (Apple liquid glass): Contour's layout + a crystal skin on top
    h.dataset.skin = store.state.design === 'crystal' ? 'crystal' : 'none'
    h.style.setProperty('--ct-topo-img', topoBg(theme === 'light' ? 'rgba(47,111,94,.16)' : 'rgba(198,244,50,.10)'))
    h.style.setProperty('--ct-topo-page', topoBg(theme === 'light' ? 'rgba(23,64,40,.07)' : 'rgba(198,244,50,.055)', 7))
    h.style.setProperty('--ct-topo-hero', topoBg('rgba(198,244,50,.09)', 3))
  }, [lang, theme, store.state.motion, store.state.palette, store.state.design])
  useEffect(() => { if (route.view === 'lesson') store.set('last', location.hash) }, [route.view, route.lesson])
  // live presence: join the team channel once signed in, then tell it which page I'm on (mentor view, "teammates now")
  useEffect(() => { if (acct.user && acct.profile) startLive(acct.profile, acct.user.id); else stopLive() }, [acct.user?.id, acct.profile?.team, acct.profile?.name])
  useEffect(() => {
    if (!full || !acct.user || route.view === 'room') return
    const info = routeInfo(location.hash, full, 'ar'), en = routeInfo(location.hash, full, 'en')
    setWhere({ label: route.view === 'home' ? null : { ar: info.label, en: en.label }, room: null })
  }, [location.hash, !!full, acct.user?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (data) document.title = pick(data.ui.appName, lang) + ' · ' + pick(data.hub.path.title, lang) }, [data, lang])
  // boot splash (lives in index.html so it animates before any JS): fill the bar, then lift it off like a sheet
  useEffect(() => {
    const sp = document.getElementById('splash'); if (!sp) return
    if (!data || !acct.ready) { document.documentElement.style.setProperty('--boot', '.62'); return }
    document.documentElement.style.setProperty('--boot', '1')
    sp.setAttribute('aria-busy', 'false')
    const t = setTimeout(() => {
      if (reduce()) { sp.remove(); return }
      gsap.to(sp.querySelector('.sp-box'), { scale: 1.06, filter: 'blur(10px)', opacity: 0, duration: 0.45, ease: 'power2.in' })
      gsap.to(sp, { opacity: 0, duration: 0.5, delay: 0.2, ease: 'power2.inOut', onComplete: () => sp.remove() })
    }, 420)
    return () => clearTimeout(t)
  }, [data, acct.ready])

  const ctx = useMemo(() => ({ lang, ui: data?.ui || {} }), [lang, data])
  if (err) return <div className="wrap" style={{ padding: 40 }}><h2>Could not load data</h2><pre>{err}</pre></div>
  if (!full || !acct.ready) return null
  // real accounts: nothing opens before sign-in (first visit lands on "create account")
  if (MODE === 'cloud' && (!acct.user || unlocking || acct.recovery)) return (
    <LangCtx.Provider value={ctx}>
      <main className="gate"><Account gate data={full} store={store} route={route} onBusy={setUnlocking} /></main>
    </LangCtx.Provider>
  )
  // unknown page → a clear 'not found' (in-page anchors such as #stop-… or #main keep the old behaviour)
  const View = VIEWS[route.view] || (/^(stop-|main$|next-up$)/.test(route.view) ? Home : NotFound)
  return (
    <LangCtx.Provider value={ctx}>
      <AppShell data={full} store={store} route={route}>
        <ErrorBoundary k={location.hash}><Suspense fallback={<Loader height={320} />}><View key={location.hash} data={full} store={store} route={route} /></Suspense></ErrorBoundary>
      </AppShell>
      <LivePill data={full} store={store} route={route} />
      <NowNotch data={full} store={store} route={route} />
      <ImportDock store={store} route={route} />
      <Buddy data={full} route={route} store={store} />
      <WordPop data={full} store={store} />
      <MotivationRuntime data={full} store={store} />
      {WRONG_LINK && <a className="wrong-link" href={OFFICIAL} role="alert">
        <b>{lang === 'ar' ? 'هذا رابط تجريبي: لا توجد حسابات ولا حفظ هنا.' : 'This is a test link: no accounts, nothing is saved here.'}</b>
        <span>{lang === 'ar' ? 'افتح الرابط الرسمي ←' : 'Open the official link →'}</span>
      </a>}
      {acct.user && (MODE === 'cloud' || new URLSearchParams(location.search).has('idle')) && <IdleGuard minutes={store.state.idle || 30} signedAt={acct.user.signedAt} />}
    </LangCtx.Provider>
  )
}
