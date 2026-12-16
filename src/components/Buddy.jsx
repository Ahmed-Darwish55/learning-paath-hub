import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { JellyPopover, useJelly } from './JellyMenu.jsx'
import BuddyBot from './BuddyBot.jsx'
import Seg from './Seg.jsx'
import { Icon } from '../icons/index.jsx'
import { useT } from '../lib/i18n.jsx'
import { buildIndex, search, excerpt, lookup, aiStatus, ask, prepareImage } from '../lib/ai.js'
import { webAskAI, webAskFree, host } from '../lib/webSearch.js'
import { toast } from './ui.jsx'
import { lessonsOf } from '../lib/data.js'
import { reduce } from '../lib/motion.js'
import { learnerProfile } from '../lib/learner.js'
import { useAccount } from '../lib/cloud.js'
import ModelMenu from './ModelMenu.jsx'
import { modelOf } from '../lib/aiModel.js'

/** Tiny markdown: "- " bullets, **bold**, `code`, blank-line paragraphs. Code spans stay LTR. */
export function MiniMd({ text }) {
  const inline = s => s.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((x, i) => x.startsWith('`') ? <code key={i} className="c" dir="ltr">{x.slice(1, -1)}</code> : x.startsWith('**') ? <b key={i}>{x.slice(2, -2)}</b> : x)
  const blocks = []; let list = null, fence = null
  String(text || '').split('\n').forEach((ln, i) => {
    if (/^\s*```/.test(ln)) { // fenced code block (also while it is still being typed)
      if (fence) { blocks.push(<pre key={'f' + i} className="bd-pre" dir="ltr"><code className="block">{fence.join('\n')}</code></pre>); fence = null } else { if (list) { blocks.push(<ul key={'u' + i}>{list}</ul>); list = null } fence = [] }
      return
    }
    if (fence) { fence.push(ln); return }
    const m = /^\s*(?:[-•*]|\d+[.)])\s+(.*)/.exec(ln)
    if (m) { (list ||= []).push(<li key={i}>{inline(m[1])}</li>); return }
    if (list) { blocks.push(<ul key={'u' + i}>{list}</ul>); list = null }
    if (ln.trim()) blocks.push(<p key={i}>{inline(ln.replace(/^#+\s*/, ''))}</p>)
  })
  if (list) blocks.push(<ul key="u-end">{list}</ul>)
  if (fence) blocks.push(<pre key="f-end" className="bd-pre" dir="ltr"><code className="block">{fence.join('\n')}</code></pre>)
  return <div className="md">{blocks}</div>
}

export default function Buddy({ data, route, store }) {
  const { p, lang } = useT()
  const acct = useAccount()
  const profile = () => (store ? learnerProfile({ data, state: store.state, acct, route, lang }) : '')
  const index = useMemo(() => buildIndex(data), [data])
  const [status, setStatus] = useState({ ai: false, checked: false })
  const [mode, setMode] = useState('explain')
  const [msgs, setMsgs] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [quiz, setQuiz] = useState(null) // offline quiz in progress {q, course, sec}
  const list = useRef(), abort = useRef(), fileIn = useRef(), rec = useRef()
  const answered = useRef(null) // which model wrote the answer being streamed (server tells us)
  useEffect(() => { const f = e => { answered.current = e.detail }; addEventListener('hub:ai-model', f); return () => removeEventListener('hub:ai-model', f) }, [])
  const [shot, setShot] = useState(null) // screenshot waiting to be sent {media_type,data,url}
  const [listening, setListening] = useState(false)
  const [speakOn, setSpeakOn] = useState(() => { try { return localStorage.getItem('learningHub.buddyVoice') === '1' } catch { return false } })
  const [talking, setTalking] = useState(false)
  const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  useEffect(() => { aiStatus().then(s => setStatus({ ...s, checked: true })) }, [])

  const course = route.course && data.courses[route.course]
  const lesson = course && route.lesson ? lessonsOf(course).find(l => l.id === route.lesson) : null
  const lessonTitle = lesson ? p({ ar: lesson.ar, en: lesson.title }) : null
  const suggestions = lesson
    ? [p({ ar: 'لخّص لي هذا الدرس في 5 نقاط', en: 'Summarise this lesson in 5 points' }), p({ ar: 'ما أهم أمر هنا، وماذا يفعل؟', en: 'What is the key command here?' }), p({ ar: 'أعطني مثالًا من العمل', en: 'Give me a real work example' })]
    : [p({ ar: 'الفرق بين sudo و su', en: 'sudo vs su' }), p({ ar: 'كيف أستخدم chmod 600، ولماذا؟', en: 'How and why chmod 600?' }), p({ ar: 'ما معنى pipe؟', en: 'What is a pipe?' })]

  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight }, [msgs])
  const push = m => setMsgs(ms => [...ms, { id: Date.now() + Math.random(), ...m }])
  const patchLast = text => setMsgs(ms => ms.map((m, i) => (i === ms.length - 1 ? { ...m, text } : m)))
  const patchMsg = (id, fn) => setMsgs(ms => ms.map(m => (m.id === id ? fn(m) : m)))

  /* ------------ Darwish AI: search the web, show the searches + sources, write the answer live ------------ */
  const webAnswer = async (question, ctx) => {
    const id = Date.now() + Math.random()
    setBusy(true)
    setMsgs(ms => [...ms, { id, role: 'assistant', text: '', pending: true, refs: ctx.slice(0, 2), research: { phase: 'think', steps: [], sources: [] } }])
    abort.current = new AbortController()
    const signal = abort.current.signal
    const history = msgs.filter(x => x.text && !x.pending).map(x => ({ role: x.role, text: x.text }))
    const onEvent = ev => patchMsg(id, m => {
      const r = m.research
      if (ev.t === 'search') return { ...m, research: { ...r, phase: r.phase === 'write' ? 'write' : 'search', steps: [...r.steps, ev.q] } }
      if (ev.t === 'sources') { const have = new Set(r.sources.map(x => x.url)); return { ...m, research: { ...r, phase: r.phase === 'write' ? 'write' : 'read', sources: [...r.sources, ...ev.list.filter(x => !have.has(x.url))].slice(0, 8) } } }
      if (ev.t === 'cite') { const has = r.sources.some(x => x.url === ev.url); return { ...m, research: { ...r, sources: has ? r.sources.map(x => (x.url === ev.url ? { ...x, cited: true } : x)) : [...r.sources, { url: ev.url, title: ev.title, cited: true }] } } }
      if (ev.t === 'text') return { ...m, text: m.text + ev.d, research: r.phase === 'write' ? r : { ...r, phase: 'write' } }
      return m
    })
    let full = '', via = 'free'
    answered.current = null
    const ctxOut = ctx.map(c => ({ title: p(c.title), text: c.text.slice(0, 1800) }))
    try {
      if (status.ai) {
        try { full = await webAskAI({ question, history, context: ctxOut, lang, lessonTitle, profile: profile(), onEvent, signal }); via = 'ai' }
        catch (e) { if (signal.aborted) throw e; patchMsg(id, m => ({ ...m, text: '', research: { ...m.research, phase: 'search' } })) }
      }
      if (!full) full = await webAskFree({ question, lang, onEvent, signal })
      patchMsg(id, m => ({ ...m, research: { ...m.research, phase: 'done', via }, by: via === 'ai' ? answered.current : null }))
      if (speakOn) say(full)
    } catch (e) {
      if (signal.aborted) return
      const a = offlineAnswer(question)
      patchMsg(id, m => ({ ...m, text: p({ ar: '- **تعذّر البحث في الويب الآن.** إليك ما في ملخصاتك:\n\n', en: '- **Web search failed right now.** Here is what your summaries say:\n\n' }) + a.text, refs: a.refs, research: { ...m.research, phase: 'done', failed: true } }))
    } finally { setBusy(false); patchMsg(id, m => ({ ...m, pending: false })) }
  }

  /* ------------ offline helpers (no AI endpoint) ------------ */
  const offlineAnswer = question => {
    const { cmds, terms } = lookup(index, question)
    const hits = search(index, question, 3, route.lesson).filter(h => h.kind === 'lesson').slice(0, cmds.length || terms.length ? 1 : 2)
    if (!hits.length && !cmds.length && !terms.length) return { text: p({ ar: '- **لم أجد شيئًا:** لا يوجد جزء في الملخصات يتناول هذا.\n- **جرّب:** اسم الأمر نفسه، مثل `chmod` أو `ssh`.', en: '- **Nothing found** in the summaries.\n- **Try** the command name itself, like `chmod` or `ssh`.' }), refs: [] }
    const out = []
    const named = new Set()
    for (const t of terms.slice(0, 3)) { named.add(t.term.toLowerCase().split(/[\s(]/)[0]); out.push(`- **${t.term}:** ${p({ ar: t.ar, en: t.en })}`) }
    for (const c of cmds.slice(0, 4)) if (!named.has(c.name) || cmds.length > 1) out.push(`- \`${c.c}\` ${p({ ar: c.ar, en: c.en }) || ''}`)
    const parts = []
    if (out.length) parts.push(out.join('\n'))
    for (const h of hits) parts.push(`**${p({ ar: 'من درس: ', en: 'From: ' })}${p(h.title)}**\n${excerpt(data, h, lang, question)}`)
    return { text: parts.join('\n\n'), refs: hits }
  }
  const pickQuiz = () => {
    const pool = []
    for (const c of Object.values(data.courses)) for (const s of c.sections || []) for (const x of s.quiz || []) pool.push({ x, c, s })
    const near = course ? pool.filter(o => o.c.id === course.id && (!lesson || o.s.lessons.some(l => l.id === lesson.id))) : []
    const from = near.length ? near : pool
    return from[Math.floor(Math.random() * from.length)]
  }

  const send = async (text, forceMode) => {
    const m = forceMode || mode
    const image = forceMode ? null : shot
    const question = (text ?? q).trim() || (image ? p({ ar: 'ما الخطأ في هذه الشاشة، وكيف أُصلحه؟', en: 'What is wrong on this screen and how do I fix it?' }) : '')
    if (!question && m !== 'quiz') return
    setQ(''); setShot(null)
    if (question) push({ role: 'user', text: question, img: image?.url })
    if (image && !status.ai) { push({ role: 'assistant', text: p({ ar: '- **يلزم AI:** قراءة الـ screenshot تعمل عند إضافة مفتاح AI (Claude أو Gemini) إلى الموقع.\n- **الآن:** اكتب لي نص الـ error وسأبحث عنه في ملخصاتك.', en: '- **Needs AI:** reading a screenshot works once an AI key (Claude or Gemini) is set on the site.\n- **For now:** type the error text and I will search your summaries.' }) }); return }
    // offline quiz answer
    if (quiz && !status.ai) {
      const n = Number(question) - 1, opt = quiz.x.o.findIndex(o => o.toLowerCase() === question.toLowerCase())
      const pickd = Number.isInteger(n) && n >= 0 ? n : opt
      const ok = pickd === quiz.x.a
      push({ role: 'assistant', text: (ok ? p({ ar: '- **صحيح!** ', en: '- **Correct!** ' }) : p({ ar: '- **لا.** الإجابة: ', en: '- **Not quite.** Answer: ' }) + `**${quiz.x.o[quiz.x.a]}**\n- `) + p(quiz.x.why), tone: ok ? 'ok' : 'bad' })
      setQuiz(null); return
    }
    const ctx = search(index, question || lessonTitle || '', 5, route.lesson)
    if (lesson && !ctx.some(c => c.lesson === lesson.id)) { const own = index.chunks.find(c => c.lesson === lesson.id && c.course === course.id); if (own) ctx.unshift(own) }
    if (m === 'explain' && !image && !quiz) { await webAnswer(question, ctx); return }
    if (!status.ai) {
      if (m === 'quiz') { const z = pickQuiz(); if (!z) return; setQuiz(z); push({ role: 'assistant', text: `**${p(z.x.q)}**\n` + z.x.o.map((o, i) => `${i + 1}) ${o}`).join('\n') + p({ ar: '\n\nاكتب رقم الإجابة.', en: '\n\nType the option number.' }), quiz: z.x.o }); return }
      const a = offlineAnswer(question); push({ role: 'assistant', text: a.text, refs: a.refs }); return
    }
    setBusy(true); push({ role: 'assistant', text: '', pending: true, refs: ctx.slice(0, 3) })
    abort.current = new AbortController()
    const history = msgs.filter(x => x.text && !x.pending).map(x => ({ role: x.role, text: x.text }))
    answered.current = null
    try {
      const full = await ask({ question, history, context: ctx, lang, mode: image ? 'screen' : m, lessonTitle, profile: profile(), image: image && { media_type: image.media_type, data: image.data }, signal: abort.current.signal, onToken: (_, all) => patchLast(all) })
      const by = answered.current
      setMsgs(ms => ms.map((x, i) => (i === ms.length - 1 ? { ...x, by } : x)))
      if (speakOn) say(full)
    } catch (e) {
      const a = offlineAnswer(question || lessonTitle || '')
      patchLast(p({ ar: '- **الـ AI غير متاح الآن.**\n\n', en: '- **AI is unavailable right now.**\n\n' }) + a.text)
    } finally { setBusy(false); setMsgs(ms => ms.map(x => ({ ...x, pending: false }))) }
    if (m === 'quiz') setMode('check')
  }

  /* ------------ screenshot ("ask the screen") ------------ */
  const attach = async file => {
    try { setShot(await prepareImage(file)) } catch { toast(p({ ar: 'يجب أن يكون الملف صورة (PNG أو JPG)', en: 'The file must be an image (PNG or JPG)' })) }
  }
  const onPaste = e => { const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); attach(f) } }

  /* ------------ voice: dictation in, read-aloud out ------------ */
  const say = text => {
    if (!canSpeak) return
    const clean = String(text).replace(/`([^`]+)`/g, '$1').replace(/\*\*/g, '').replace(/^[-•]\s*/gm, '').slice(0, 900)
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(clean)
    u.lang = lang === 'ar' ? 'ar-SA' : 'en-US'
    const v = speechSynthesis.getVoices().find(x => x.lang === u.lang) || speechSynthesis.getVoices().find(x => x.lang.startsWith(lang))
    if (v) u.voice = v
    u.rate = 1; u.onstart = () => setTalking(true); u.onend = u.onerror = () => setTalking(false)
    speechSynthesis.speak(u)
  }
  const hush = () => { if (canSpeak) speechSynthesis.cancel(); setTalking(false) }
  const toggleSpeak = () => setSpeakOn(v => { const n = !v; try { localStorage.setItem('learningHub.buddyVoice', n ? '1' : '0') } catch { /* private mode */ } if (!n) hush(); return n })
  /* dictation like a chat app: keeps listening through short pauses, shows the words live, stops after ~3.5 s of
     silence or a tap on the mic, then an AI pass fixes misheard tech terms (سودو → sudo). It never sends by itself:
     the text waits in the box so you can check it. */
  const want = useRef(false), acc = useRef(''), silence = useRef(), touched = useRef(false), inputRef = useRef()
  const [cleaning, setCleaning] = useState(false)
  const android = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  const armSilence = ms => { clearTimeout(silence.current); silence.current = setTimeout(() => { want.current = false; rec.current?.stop() }, ms) }
  const finishDictation = async () => {
    clearTimeout(silence.current); setListening(false)
    const raw = acc.current.replace(/\s+/g, ' ').trim(); acc.current = ''
    if (!raw) { setQ(''); return }
    setQ(raw); touched.current = false
    if (status.ai) {
      setCleaning(true)
      try {
        const r = await fetch('/api/clean', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: raw, lang }) })
        if (r.ok) { const { text } = await r.json(); if (text && !touched.current) setQ(String(text).trim()) }
      } catch { /* keep the raw words */ } finally { setCleaning(false) }
    }
    inputRef.current?.focus()
  }
  const startOnce = () => {
    const r = new SR(); rec.current = r
    r.lang = lang === 'ar' ? 'ar-EG' : 'en-US'; r.interimResults = true; r.maxAlternatives = 1
    r.continuous = !android // Android repeats results in continuous mode: listen in short rounds and restart instead
    let fin = ''
    r.onresult = e => {
      let f = '', live = ''
      for (let i = 0; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) f += x[0].transcript + ' '; else live += x[0].transcript }
      fin = f
      setQ((acc.current + ' ' + f + live).replace(/\s+/g, ' ').trimStart())
      armSilence(3500)
    }
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { want.current = false; toast(p({ ar: 'اسمح للموقع باستخدام الميكروفون', en: 'Allow microphone access for this site' })) }
    }
    r.onend = () => {
      acc.current = (acc.current + ' ' + fin).trim()
      if (want.current) { try { startOnce(); return } catch { want.current = false } }
      finishDictation()
    }
    r.start()
  }
  const listen = () => {
    if (listening) { want.current = false; clearTimeout(silence.current); rec.current?.stop(); return }
    if (!SR) { toast(p({ ar: 'هذا المتصفح لا يدعم الإملاء الصوتي. جرّب Chrome.', en: 'This browser has no voice dictation. Try Chrome.' })); return }
    hush(); acc.current = ''; want.current = true; setQ(''); setListening(true)
    armSilence(8000) // time to start talking
    try { startOnce() } catch { want.current = false; setListening(false) }
  }
  useEffect(() => () => { want.current = false; clearTimeout(silence.current); rec.current?.abort?.(); if (canSpeak) speechSynthesis.cancel() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------ where the robot lives: drag it anywhere along either edge; it rests small and tucks away while you scroll ------------ */
  const [pos, setPos] = useState(() => { try { return JSON.parse(localStorage.getItem('learningHub.buddyPos')) || null } catch { return null } })
  const [rest, setRest] = useState(false), [tuck, setTuck] = useState(false)
  const drag = useRef(null), dragged = useRef(false)
  const onDown = e => { if (e.button) return; const r = e.currentTarget.getBoundingClientRect(); drag.current = { x: e.clientX, y: e.clientY, r, moved: false }; dragged.current = false }
  useEffect(() => {
    const move = e => {
      const d = drag.current; if (!d) return
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 8) return
      d.moved = true; dragged.current = true
      gsap.set(fab.current, { x: dx, y: dy, scale: 1.06 })
    }
    const up = e => {
      const d = drag.current; drag.current = null; if (!d || !d.moved) return
      const el = fab.current, cx = d.r.left + d.r.width / 2 + (e.clientX - d.x)
      const rtl = document.documentElement.dir === 'rtl'
      const onLeft = cx < innerWidth / 2
      const side = onLeft === rtl ? 'end' : 'start'
      const bottom = Math.round(Math.max(10, Math.min(innerHeight - d.r.height - 70, innerHeight - (d.r.bottom + (e.clientY - d.y)))))
      const from = el.getBoundingClientRect()
      gsap.set(el, { clearProps: 'transform' })
      const next = { side, bottom }; setPos(next); try { localStorage.setItem('learningHub.buddyPos', JSON.stringify(next)) } catch { /* private mode */ }
      requestAnimationFrame(() => { const to = el.getBoundingClientRect(); if (!reduce()) gsap.fromTo(el, { x: from.left - to.left, y: from.top - to.top }, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.6)', clearProps: 'transform' }) })
    }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [])
  useEffect(() => { // say hello for a few seconds on every page, then go and peek from the edge; tuck further while the page scrolls
    setRest(false)
    const t = setTimeout(() => setRest(true), 4500)
    return () => clearTimeout(t)
  }, [route.view, route.lesson, route.lab])
  useEffect(() => {
    let t2
    const onScroll = e => { if (e.target?.closest?.('.bd-panel')) return; setTuck(true); setRest(true); clearTimeout(t2); t2 = setTimeout(() => setTuck(false), 700) }
    addEventListener('scroll', onScroll, true)
    return () => { clearTimeout(t2); removeEventListener('scroll', onScroll, true) }
  }, [])

  const fab = useRef(), beam = useRef()
  const [open, setOpen] = useState(false)
  /* phones: the robot no longer floats over the page. It waits off-screen and is called from the Tools tab
     ("hub:buddy"): it pops in, the panel grows from its belly lens as before, and it leaves again when the panel closes. */
  const [summon, setSummon] = useState(false)
  useEffect(() => {
    const on = () => { setSummon(true); setRest(false); requestAnimationFrame(() => requestAnimationFrame(() => { if (!openRef.current) fab.current?.click() })) }
    addEventListener('hub:buddy', on); return () => removeEventListener('hub:buddy', on)
  }, [])
  useEffect(() => { if (open) return; const t = setTimeout(() => setSummon(false), 900); return () => clearTimeout(t) }, [open])
  const openRef = useRef(false)
  /* projector beam: a light cone from the belly lens to the facing edge of the panel, tracked every frame
     while the panel exists (so it follows the jelly morph out and back in) */
  useEffect(() => {
    openRef.current = open
    if (!open) return
    let raf = 0
    const svg = beam.current; if (!svg) return
    const [cone, core] = svg.querySelectorAll('polygon'), grad = svg.querySelector('linearGradient')
    const tick = () => {
      const panel = document.querySelector('.bd-panel'), lens = fab.current?.querySelector('.bd-src')
      if (!panel || !lens) { svg.dataset.on = 'false'; if (openRef.current) raf = requestAnimationFrame(tick); return }
      const R = panel.getBoundingClientRect(), l = lens.getBoundingClientRect()
      const L = { x: l.left + l.width / 2, y: l.top + l.height / 2 }
      let a, b
      // land on the facing edge, in a window around the lens (so the cone reads as a projector, not a sliver)
      const span = (lo, hi, c, w) => { const len = Math.min(w, hi - lo); const s = Math.max(lo, Math.min(c - len / 2, hi - len)); return [s, s + len] }
      if (R.right <= L.x - 6 || R.left >= L.x + 6) {
        const x = R.right <= L.x - 6 ? R.right - 1 : R.left + 1, [y1, y2] = span(R.top + 18, R.bottom - 18, L.y - 70, Math.max(60, Math.min(260, R.height * 0.55)))
        a = [x, y1]; b = [x, y2]
      } else {
        const [x1, x2] = span(R.left + 18, R.right - 18, L.x, Math.max(60, Math.min(260, R.width * 0.6)))
        a = [x1, R.bottom - 1]; b = [x2, R.bottom - 1]
      }
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const dx = m[0] - L.x, dy = m[1] - L.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len * 3, ny = dx / len * 3
      cone.setAttribute('points', `${L.x + nx},${L.y + ny} ${L.x - nx},${L.y - ny} ${b[0]},${b[1]} ${a[0]},${a[1]}`)
      const k = 0.35, a2 = [m[0] + (a[0] - m[0]) * k, m[1] + (a[1] - m[1]) * k], b2 = [m[0] + (b[0] - m[0]) * k, m[1] + (b[1] - m[1]) * k]
      core.setAttribute('points', `${L.x + nx / 3},${L.y + ny / 3} ${L.x - nx / 3},${L.y - ny / 3} ${b2[0]},${b2[1]} ${a2[0]},${a2[1]}`)
      grad.setAttribute('x1', L.x); grad.setAttribute('y1', L.y); grad.setAttribute('x2', m[0]); grad.setAttribute('y2', m[1])
      svg.dataset.on = panel.dataset.state === 'open' && R.width > 60 ? 'true' : 'false'
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { // keep tracking while the panel morphs back into the lens, then stop
      const end = performance.now() + 900
      const tail = () => { const panel = document.querySelector('.bd-panel'); if (svg) svg.dataset.on = 'false'; if (panel && performance.now() < end && !openRef.current) requestAnimationFrame(tail) }
      cancelAnimationFrame(raf); requestAnimationFrame(tail)
    }
  }, [open])
  useEffect(() => { // phone keyboard open: shrink the message list so the input stays visible
    const vv = window.visualViewport; if (!vv || !open) return
    const fit = () => { const el = document.querySelector('.bd-panel'); if (!el) return; el.toggleAttribute('data-kb', innerHeight - vv.height > 120); el.style.setProperty('--bd-vvh', vv.height + 'px') }
    vv.addEventListener('resize', fit); fit()
    return () => vv.removeEventListener('resize', fit)
  }, [open])
  const flash = () => { // lens flash when the panel leaves / comes home
    const c = fab.current?.querySelector('.bd-core'); if (!c || reduce()) return
    gsap.fromTo(c, { scale: 1.9, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' })
  }

  return <>
  <svg ref={beam} className="bd-beam" data-on="false" aria-hidden="true">
    <defs><linearGradient id="bdBeam" gradientUnits="userSpaceOnUse"><stop offset="0" className="bd-lime-stop" stopOpacity=".75" /><stop offset=".7" className="bd-lime-stop" stopOpacity=".22" /><stop offset="1" className="bd-lime-stop" stopOpacity=".1" /></linearGradient></defs>
    <polygon fill="url(#bdBeam)" /><polygon className="bd-beam-core" fill="url(#bdBeam)" />
  </svg>
  <JellyPopover width={400} label="Darwish AI" side="start" gap={44} align="end" className="bd-panel" morphFrom=".bd-src"
    onOpenChange={o => { setOpen(o); flash() }}
    trigger={({ ref, toggle, props, open: o }) => <button ref={el => { ref.current = el; fab.current = el }} type="button" className={'bd-fab' + (o ? ' open' : '') + (summon ? ' summon' : '') + (rest && !o && !listening && !talking ? ' rest' : '') + (tuck && !o ? ' tuck' : '')} data-side={pos?.side || 'end'} data-custom={pos ? '' : undefined} style={pos ? { '--bd-b': pos.bottom + 'px' } : undefined}
      onPointerDown={onDown} onPointerEnter={() => setRest(false)} onPointerLeave={() => setRest(true)} onFocus={() => setRest(false)} onBlur={() => setRest(true)} onClick={e => { if (dragged.current) { dragged.current = false; e.preventDefault(); return } toggle(e) }} aria-label={p({ ar: 'اسأل Darwish AI', en: 'Ask Darwish AI' })} {...props}>
      <BuddyBot open={o} talking={talking} listening={listening} />
    </button>}>
    <div className="bd-head">
      <DarwishOrb busy={busy} />
      <span className="bd-ttl"><b className="dw-name" dir="ltr">Darwish <i>AI</i></b>
        <small><span className={'dw-live' + (status.ai ? ' on' : '')} />{!status.checked ? '…' : status.ai ? p({ ar: 'متصل ويبحث في الويب', en: 'Online · searches the web' }) : p({ ar: 'يبحث في مصادر مفتوحة', en: 'Searches open sources' })}</small></span>
      <span className="bd-acts">
        {msgs.length > 0 && <button type="button" className="bd-act" onClick={() => { abort.current?.abort(); setMsgs([]); setQuiz(null) }} aria-label={p({ ar: 'محادثة جديدة', en: 'New chat' })} title={p({ ar: 'محادثة جديدة', en: 'New chat' })}><Icon name="undo" size={16} /></button>}
        {canSpeak && <button type="button" className={'bd-act bd-voice' + (speakOn ? ' on' : '')} onClick={toggleSpeak} aria-pressed={speakOn} aria-label={p({ ar: 'اقرأ الرد بصوت', en: 'Read answers aloud' })} title={p({ ar: 'اقرأ الرد بصوت', en: 'Read answers aloud' })}><SpeakerIcon on={speakOn} /></button>}
        <CloseBtn />
      </span>
    </div>
    <Seg value={mode === 'check' ? 'quiz' : mode} onChange={v => { setMode(v); if (v === 'quiz') send('', 'quiz') }} ariaLabel="mode" items={[{ id: 'explain', label: p({ ar: 'اشرح لي', en: 'Explain' }) }, { id: 'quiz', label: p({ ar: 'اختبرني', en: 'Quiz me' }) }]} />
    <div ref={list} className="bd-list" aria-live="polite">
      {msgs.length === 0 && <div className="bd-empty">
        <span className="bd-hello" aria-hidden="true"><DarwishOrb /></span>
        <b className="bd-hi">{p({ ar: 'كيف أساعدك اليوم؟', en: 'How can I help today?' })}</b>
        <p>{lessonTitle ? <>{p({ ar: 'تذاكر الآن: ', en: 'Studying: ' })}<span className="bd-now">{lessonTitle}</span></> : p({ ar: 'اسألني أي سؤال، وسأبحث لك في الويب وأعود بالإجابة.', en: 'Ask me anything. I will search the web and come back with the answer.' })}</p>
        <div className="bd-sugs">{suggestions.map((s, i) => <button key={s} type="button" className="bd-sug" style={{ '--i': i }} onClick={() => send(s)}><Icon name={['lesson', 'search', 'laptop'][i] || 'search'} size={16} /><span>{s}</span><svg className="bd-sug-go" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M7.5 3 4.5 6l3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></button>)}</div>
      </div>}
      {msgs.map(m => <div key={m.id} className={'bd-msg ' + m.role + (m.tone ? ' ' + m.tone : '')}>
        {m.img && <img className="bd-shot" src={m.img} alt="screenshot" />}
        {m.research && <Research r={m.research} />}
        {m.pending && !m.text ? (!m.research && <span className="bd-typing" aria-label="typing"><i /><i /><i /></span>) : <div className={m.pending && m.research ? 'dw-writing' : undefined}><MiniMd text={m.text} /></div>}
        {m.research && !m.pending && m.research.sources.length > 0 && <Sources list={m.research.sources} />}
        {m.by && !m.pending && modelOf(m.by) && <span className="dw-by" dir="ltr" title={p({ ar: 'النموذج الذي كتب هذه الإجابة', en: 'The model that wrote this answer' })}>{modelOf(m.by).name}</span>}
        {m.role === 'assistant' && !m.pending && canSpeak && m.text && <button type="button" className="bd-say" onClick={() => say(m.text)} aria-label={p({ ar: 'استمع إلى الرد', en: 'Listen' })}><SpeakerIcon on /></button>}
        {m.quiz && <div className="bd-opts">{m.quiz.map((o, i) => <button key={i} type="button" className="chip" onClick={() => send(String(i + 1))} dir="auto">{i + 1}) {o}</button>)}</div>}
        {m.refs?.length > 0 && !m.pending && <div className="bd-refs">{m.refs.filter(r => r.kind === 'lesson').map(r => <a key={r.course + r.lesson} className="chip sm" href={`#lesson-${r.course}-${r.lesson}`}><Icon name="lesson" size={12} />{p(r.title)}</a>)}</div>}
      </div>)}
    </div>
    {(listening || cleaning) && <div className="dw-dict"><span className="dw-spin" /><span className="dw-shimmer">{cleaning ? p({ ar: 'أُصحّح الكلمات التقنية في كلامك…', en: 'Fixing the tech terms in what you said…' }) : p({ ar: 'أستمع… اضغط الميكروفون عند الانتهاء، ثم راجع النص وأرسله', en: 'Listening… tap the mic when done, then check and send' })}</span></div>}
    {shot && <div className="bd-attach"><img src={shot.url} alt="" /><span><b>{p({ ar: 'الـ Screenshot جاهزة', en: 'Screenshot ready' })}</b><small>{p({ ar: 'اكتب سؤالك أو أرسل مباشرةً', en: 'Add a question or just send' })}</small></span><button type="button" className="ibtn round sm" onClick={() => setShot(null)} aria-label="remove"><Icon name="close" size={14} /></button></div>}
    <form className={'bd-form bd-composer' + (listening ? ' rec' : '')} onSubmit={e => { e.preventDefault(); send() }}>
      <input ref={fileIn} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) attach(f) }} />
      <input className="bd-input" ref={inputRef} value={q} onChange={e => { touched.current = true; setQ(e.target.value) }} onPaste={onPaste} placeholder={listening ? p({ ar: 'أستمع إليك… تكلّم براحتك', en: 'Listening… take your time' }) : mode === 'check' || quiz ? p({ ar: 'اكتب إجابتك…', en: 'Your answer…' }) : p({ ar: 'اكتب سؤالك أو الصق صورة…', en: 'Ask, or paste a screenshot…' })} aria-label="message" dir="auto" />
      <div className="bd-row">
        <button type="button" className="bd-tool" onClick={() => fileIn.current?.click()} aria-label={p({ ar: 'اسأل الشاشة: أرسل screenshot', en: 'Ask the screen: send a screenshot' })} title={p({ ar: 'اسأل الشاشة: أرسل screenshot', en: 'Ask the screen: send a screenshot' })}><Icon name="laptop" size={18} /></button>
        <button type="button" className={'bd-tool bd-mic' + (listening ? ' on' : '')} onClick={listen} aria-pressed={listening} aria-label={p({ ar: 'تحدّث', en: 'Speak' })} title={p({ ar: 'تحدّث', en: 'Speak' })}><Icon name="mic" size={18} /></button>
        {listening && <span className="dw-wave" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--i': i }} />)}</span>}
        <span className="bd-grow" />
        <ModelMenu store={store} />
        <button type="submit" className="bd-send" disabled={busy || (!q.trim() && !shot)} aria-label="send"><Icon name="play" size={18} accent="none" /></button>
      </div>
    </form>
  </JellyPopover>
  </>
}

function CloseBtn() {
  const { close } = useJelly()
  return <button type="button" className="bd-act" onClick={close} aria-label="close"><Icon name="close" size={16} /></button>
}

function SpeakerIcon({ on }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity=".18" />{on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}</svg>
}

/* ------------ Darwish AI pieces ------------ */
function DarwishOrb({ busy }) {
  return <span className={'dw-orb' + (busy ? ' busy' : '')} aria-hidden="true">
    <span className="dw-orb-ring" /><span className="dw-orb-core" />
    <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2.5c.6 4.7 2.8 6.9 7.5 7.5-4.7.6-6.9 2.8-7.5 7.5-.6-4.7-2.8-6.9-7.5-7.5 4.7-.6 6.9-2.8 7.5-7.5z" fill="currentColor" /><circle cx="18.5" cy="18" r="1.6" fill="currentColor" opacity=".7" /></svg>
  </span>
}

function Favicon({ url, domain }) {
  const [bad, setBad] = useState(false)
  const h = domain || host(url)
  return bad ? <i className="dw-fav dw-fav-x">{h.slice(0, 1).toUpperCase()}</i>
    : <img className="dw-fav" src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=64`} alt="" loading="lazy" onError={() => setBad(true)} />
}

/** The live "what I'm doing" strip: thinking → each web search → reading sources → collapses once the answer is written. */
function Research({ r }) {
  const { p } = useT()
  const live = r.phase !== 'done' && r.phase !== 'write'
  if (!live) {
    if (!r.steps.length && !r.sources.length) return null // answered directly, no search
    const n = r.steps.length || 1, k = r.sources.length
    const times = n === 1 ? 'بحثتُ في الويب' : n === 2 ? 'بحثتُ في الويب مرتين' : `بحثتُ في الويب ${n} مرات`
    const read = k === 0 ? '' : k === 1 ? ' · قرأتُ مصدرًا واحدًا' : k === 2 ? ' · قرأتُ مصدرين' : ` · قرأتُ ${k} ${k <= 10 ? 'مصادر' : 'مصدرًا'}`
    return <div className="dw-sum"><Icon name="search" size={13} />{p({ ar: times + read, en: `Searched the web${n > 1 ? ` ${n}×` : ''} · read ${k} source${k === 1 ? '' : 's'}` })}</div>
  }
  return <div className="dw-research" aria-live="polite">
    {r.phase === 'think' && <div className="dw-step now"><span className="dw-spin" /><span className="dw-shimmer">{p({ ar: 'أفكّر في سؤالك…', en: 'Thinking about your question…' })}</span></div>}
    {r.steps.map((q, i) => {
      const now = i === r.steps.length - 1 && r.phase === 'search'
      return <div key={i} className={'dw-step' + (now ? ' now' : ' did')}>
        {now ? <span className="dw-spin" /> : <span className="dw-tick">✓</span>}
        <span className={now ? 'dw-shimmer' : ''}>{p({ ar: 'أبحث في الويب: ', en: 'Searching: ' })}<b dir="auto">{q || '…'}</b></span>
      </div>
    })}
    {r.sources.length > 0 && <div className="dw-step now"><span className="dw-spin" />
      <span className="dw-shimmer">{p({ ar: `أقرأ ${r.sources.length} مصادر…`, en: `Reading ${r.sources.length} sources…` })}</span>
      <span className="dw-favs">{r.sources.slice(0, 6).map((s, i) => <span key={s.url} style={{ '--i': i }}><Favicon url={s.url} domain={s.domain} /></span>)}</span>
    </div>}
  </div>
}

function Sources({ list }) {
  const { p } = useT()
  const shown = [...list].sort((a, b) => (b.cited ? 1 : 0) - (a.cited ? 1 : 0)).slice(0, 5)
  return <div className="dw-sources">
    <span className="dw-src-h">{p({ ar: 'المصادر', en: 'Sources' })}</span>
    <div className="dw-src-row">{shown.map((s, i) => <a key={s.url} className="dw-src" href={s.url} target="_blank" rel="noopener noreferrer" style={{ '--i': i }} title={s.title}>
      <span className="dw-src-n">{i + 1}</span><Favicon url={s.url} domain={s.domain} /><span className="dw-src-t"><b dir="auto">{s.title || s.domain || host(s.url)}</b><small dir="ltr">{s.domain || host(s.url)}</small></span>
    </a>)}</div>
  </div>
}
