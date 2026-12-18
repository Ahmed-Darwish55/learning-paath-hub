import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
// QA hook: ?slowmo=6 slows every GSAP animation 6× so transitions can be frame-checked
const slow = new URLSearchParams(location.search).get('slowmo'); if (slow) gsap.globalTimeline.timeScale(1 / +slow)
import App from './App.jsx'
import './styles/tokens.css'
import './styles/shell.css'
import './styles/app.css'
import './styles/components.css'
import './styles/jelly.css'
import './styles/liquid.css'
import './styles/seg.css'
import './styles/scroll.css'
import './styles/agenda.css'
import './styles/planner.css'
import './styles/features.css'
import './styles/features2.css'
import './styles/polish.css'
import './styles/palette.css'
import './styles/journey.css'
import './styles/rootmap.css'
import './styles/importer.css'
import './styles/coursecard.css'
import './styles/liquid-glass.css'
import './styles/lock.css'
import './styles/daylight.css'
import './styles/idle.css'
import './styles/sidebar.css'
import './styles/floatterm.css'
import './styles/wordpop.css'
import './styles/installsim.css'
import './styles/profile.css'
import './styles/premium.css'
import './styles/darwish.css'
import './styles/ux-fix.css'
import './styles/fixit.css'
import './styles/sb-motion.css'
import './styles/contour-base.css'
import './styles/contour.css'
import './styles/looksw.css'
import './styles/autoscroll.css'
import './styles/crystal.css'
import './styles/cmdreview.css'
import './styles/audit5.css'
import './styles/pixel.css'
import './styles/fx.css'
import './styles/menus.css'
import './styles/figure.css'
import './styles/refs.css'
// apply the learner's "less motion" choice before the first paint
try { const s0 = JSON.parse(localStorage.getItem('learningHub.v1') || '{}'); if (s0.motion === 'less') document.documentElement.dataset.motion = 'less'; if (s0.palette) document.documentElement.dataset.palette = s0.palette } catch {}
import { registerSW } from './lib/reminders.js'
import { startBidiGuard } from './lib/bidi.js'
import { MODE, mergeState } from './lib/cloud.js'
import { watchRelease } from './lib/fresh.js'
import { installAiFetch } from './lib/aiModel.js'
import ErrorBoundary from './components/ErrorBoundary.jsx'

/* One site only. A deployment built without the account keys (a duplicate Vercel project, an old link) does not run
 * a separate demo copy any more: it forwards to the official site and carries this browser's lesson progress along
 * in the URL fragment (never sent to any server), where it is merged once and saved to the account after sign-in. */
const OFFICIAL = import.meta.env.VITE_OFFICIAL_URL || 'https://learning-paath-hub.vercel.app/'
// Vercel builds every pull request at learning-paath-hub-git-<branch>-<team>.vercel.app (or learning-paath-hub-<hash>-…)
const PREVIEW = typeof location !== 'undefined' && /^learning-paath-hub-[a-z0-9-]+\.vercel\.app$/.test(location.hostname)
const KEY = 'learningHub.v1', CARRY = ['done', 'quiz', 'lab', 'tasks', 'srs']
const b64 = { enc: o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec: t => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))) }
function forwardToOfficial() {
  if (!import.meta.env.PROD || MODE !== 'demo' || !/\.vercel\.app$/.test(location.hostname) || location.hostname === new URL(OFFICIAL).hostname) return false
  if (PREVIEW) return false // this project's own pull-request previews stay put, so a design can be reviewed before merging
  let carry = ''
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); const pick = Object.fromEntries(CARRY.filter(k => s[k] && Object.keys(s[k]).length).map(k => [k, s[k]])); if (Object.keys(pick).length) carry = '#carry=' + b64.enc(pick) } catch { /* nothing to carry */ }
  location.replace(OFFICIAL + (carry.length < 60000 ? carry : ''))
  return true
}
function takeCarry() {
  const m = location.hash.match(/^#carry=([\w-]+)$/); if (!m) return
  try {
    const inc = b64.dec(m[1]); const cur = JSON.parse(localStorage.getItem(KEY) || '{}')
    const safe = Object.fromEntries(CARRY.filter(k => inc[k] && typeof inc[k] === 'object' && !Array.isArray(inc[k])).map(k => [k, inc[k]]))
    if (!cur.owner) localStorage.setItem(KEY, JSON.stringify(mergeState(cur, safe))) // only into a browser that no account owns yet
  } catch { /* ignore a broken link */ }
  history.replaceState(null, '', location.pathname + location.search)
}
if (!forwardToOfficial()) {
  takeCarry()
  installAiFetch() // every /api call says who asks, so the team's chosen Darwish AI model answers
  startBidiGuard() // English words, commands and paths stay in their own LTR island inside Arabic text
  watchRelease() // an open tab moves to the new release instead of asking for files a deploy removed
  createRoot(document.getElementById('root')).render(<ErrorBoundary><App /></ErrorBoundary>)
}
// installable app + offline + reminder taps (skipped in dev and inside iframes)
if (import.meta.env.PROD) addEventListener('load', () => registerSW())
