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
createRoot(document.getElementById('root')).render(<App />)
