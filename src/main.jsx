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
import './styles/liquid-glass.css'
import './styles/lock.css'
import './styles/daylight.css'
// apply the learner's "less motion" choice before the first paint
try { const s0 = JSON.parse(localStorage.getItem('learningHub.v1') || '{}'); if (s0.motion === 'less') document.documentElement.dataset.motion = 'less'; if (s0.palette) document.documentElement.dataset.palette = s0.palette } catch {}
import { registerSW } from './lib/reminders.js'
createRoot(document.getElementById('root')).render(<App />)
// installable app + offline + reminder taps (skipped in dev and inside iframes)
if (import.meta.env.PROD) addEventListener('load', () => registerSW())
