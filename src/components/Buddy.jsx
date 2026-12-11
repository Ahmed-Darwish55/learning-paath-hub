import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { JellyPopover, useJelly } from './JellyMenu.jsx'
import BuddyBot from './BuddyBot.jsx'
import Seg from './Seg.jsx'
import { Icon } from '../icons/index.jsx'
import { useT } from '../lib/i18n.jsx'
import { buildIndex, search, excerpt, aiStatus, ask } from '../lib/ai.js'
import { lessonsOf } from '../lib/data.js'
import { reduce } from '../lib/motion.js'

/** Tiny markdown: "- " bullets, **bold**, `code`, blank-line paragraphs. Code spans stay LTR. */
export function MiniMd({ text }) {
  const inline = s => s.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((x, i) => x.startsWith('`') ? <code key={i} className="c" dir="ltr">{x.slice(1, -1)}</code> : x.startsWith('**') ? <b key={i}>{x.slice(2, -2)}</b> : x)
  const blocks = []; let list = null
  String(text || '').split('\n').forEach((ln, i) => {
    const m = /^\s*(?:[-•*]|\d+[.)])\s+(.*)/.exec(ln)
    if (m) { (list ||= []).push(<li key={i}>{inline(m[1])}</li>); return }
    if (list) { blocks.push(<ul key={'u' + i}>{list}</ul>); list = null }
    if (ln.trim()) blocks.push(<p key={i}>{inline(ln.replace(/^#+\s*/, ''))}</p>)
  })
  if (list) blocks.push(<ul key="u-end">{list}</ul>)
  return <div className="md">{blocks}</div>
}

export default function Buddy({ data, route }) {
  const { p, lang } = useT()
  const index = useMemo(() => buildIndex(data), [data])
  const [status, setStatus] = useState({ ai: false, checked: false })
  const [mode, setMode] = useState('explain')
  const [msgs, setMsgs] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [quiz, setQuiz] = useState(null) // offline quiz in progress {q, course, sec}
  const list = useRef(), abort = useRef()
  useEffect(() => { aiStatus().then(s => setStatus({ ...s, checked: true })) }, [])

  const course = route.course && data.courses[route.course]
  const lesson = course && route.lesson ? lessonsOf(course).find(l => l.id === route.lesson) : null
  const lessonTitle = lesson ? p({ ar: lesson.ar, en: lesson.title }) : null
  const suggestions = lesson
    ? [p({ ar: 'لخّصلي الدرس ده في 5 نقط', en: 'Summarise this lesson in 5 points' }), p({ ar: 'إيه أهم أمر هنا وبيعمل إيه؟', en: 'What is the key command here?' }), p({ ar: 'اديني مثال من الشغل', en: 'Give me a real work example' })]
    : [p({ ar: 'الفرق بين sudo و su', en: 'sudo vs su' }), p({ ar: 'إزاي أعمل chmod 600 وليه؟', en: 'How and why chmod 600?' }), p({ ar: 'يعني إيه pipe؟', en: 'What is a pipe?' })]

  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight }, [msgs])
  const push = m => setMsgs(ms => [...ms, { id: Date.now() + Math.random(), ...m }])
  const patchLast = text => setMsgs(ms => ms.map((m, i) => (i === ms.length - 1 ? { ...m, text } : m)))

  /* ------------ offline helpers (no AI endpoint) ------------ */
  const offlineAnswer = question => {
    const hits = search(index, question, 3, route.lesson)
    if (!hits.length) return { text: p({ ar: '- **ملقيتش حاجة:** مفيش جزء في الملخصات بيتكلم عن ده.\n- **جرّب:** كلمة تانية، أو اسم الأمر نفسه.', en: '- **Nothing found** in the summaries.\n- **Try** another word or the command name.' }), refs: [] }
    const body = hits.map(h => `**${p(h.title)}**\n${excerpt(data, h, lang)}`).join('\n\n')
    return { text: p({ ar: 'دي أقرب أجزاء من ملخصاتك:\n\n', en: 'Closest parts of your summaries:\n\n' }) + body, refs: hits }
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
    const question = (text ?? q).trim()
    if (!question && m !== 'quiz') return
    setQ('')
    if (question) push({ role: 'user', text: question })
    // offline quiz answer
    if (quiz && !status.ai) {
      const n = Number(question) - 1, opt = quiz.x.o.findIndex(o => o.toLowerCase() === question.toLowerCase())
      const pickd = Number.isInteger(n) && n >= 0 ? n : opt
      const ok = pickd === quiz.x.a
      push({ role: 'assistant', text: (ok ? p({ ar: '- **صح!** ', en: '- **Correct!** ' }) : p({ ar: '- **لأ.** الإجابة: ', en: '- **Not quite.** Answer: ' }) + `**${quiz.x.o[quiz.x.a]}**\n- `) + p(quiz.x.why), tone: ok ? 'ok' : 'bad' })
      setQuiz(null); return
    }
    const ctx = search(index, question || lessonTitle || '', 5, route.lesson)
    if (lesson && !ctx.some(c => c.lesson === lesson.id)) { const own = index.chunks.find(c => c.lesson === lesson.id && c.course === course.id); if (own) ctx.unshift(own) }
    if (!status.ai) {
      if (m === 'quiz') { const z = pickQuiz(); if (!z) return; setQuiz(z); push({ role: 'assistant', text: `**${p(z.x.q)}**\n` + z.x.o.map((o, i) => `${i + 1}) ${o}`).join('\n') + p({ ar: '\n\nاكتب رقم الإجابة.', en: '\n\nType the option number.' }), quiz: z.x.o }); return }
      const a = offlineAnswer(question); push({ role: 'assistant', text: a.text, refs: a.refs }); return
    }
    setBusy(true); push({ role: 'assistant', text: '', pending: true, refs: ctx.slice(0, 3) })
    abort.current = new AbortController()
    const history = msgs.filter(x => x.text && !x.pending).map(x => ({ role: x.role, text: x.text }))
    try {
      await ask({ question, history, context: ctx, lang, mode: m, lessonTitle, signal: abort.current.signal, onToken: (_, all) => patchLast(all) })
    } catch (e) {
      const a = offlineAnswer(question || lessonTitle || '')
      patchLast(p({ ar: '- **الـ AI مش متاح دلوقتي.**\n\n', en: '- **AI is unavailable right now.**\n\n' }) + a.text)
    } finally { setBusy(false); setMsgs(ms => ms.map(x => ({ ...x, pending: false }))) }
    if (m === 'quiz') setMode('check')
  }

  const fab = useRef(), beam = useRef()
  const [open, setOpen] = useState(false)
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
  const flash = () => { // lens flash when the panel leaves / comes home
    const c = fab.current?.querySelector('.bd-core'); if (!c || reduce()) return
    gsap.fromTo(c, { scale: 1.9, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' })
  }

  return <>
  <svg ref={beam} className="bd-beam" data-on="false" aria-hidden="true">
    <defs><linearGradient id="bdBeam" gradientUnits="userSpaceOnUse"><stop offset="0" className="bd-lime-stop" stopOpacity=".75" /><stop offset=".7" className="bd-lime-stop" stopOpacity=".22" /><stop offset="1" className="bd-lime-stop" stopOpacity=".1" /></linearGradient></defs>
    <polygon fill="url(#bdBeam)" /><polygon className="bd-beam-core" fill="url(#bdBeam)" />
  </svg>
  <JellyPopover width={400} label={p({ ar: 'المساعد', en: 'Study buddy' })} side="start" gap={44} align="end" className="bd-panel" morphFrom=".bd-src"
    onOpenChange={o => { setOpen(o); flash() }}
    trigger={({ ref, toggle, props, open: o }) => <button ref={el => { ref.current = el; fab.current = el }} type="button" className={'bd-fab' + (o ? ' open' : '')} onClick={toggle} aria-label={p({ ar: 'اسأل المساعد', en: 'Ask the buddy' })} {...props}>
      <BuddyBot open={o} />
    </button>}>
    <div className="bd-head">
      <span className="bd-ava"><Icon name="sparkle" size={20} accent="none" /></span>
      <span className="bd-ttl"><b>{p({ ar: 'Buddy بالمصري', en: 'Study Buddy' })}</b>
        <small>{!status.checked ? '…' : status.ai ? p({ ar: 'متوصل بالـ AI · بيرد من ملخصاتك', en: 'AI on · answers from your summaries' }) : p({ ar: 'بدون AI · بيدوّر في ملخصاتك', en: 'Offline · searches your summaries' })}</small></span>
      {msgs.length > 0 && <button type="button" className="ibtn round sm" onClick={() => { abort.current?.abort(); setMsgs([]); setQuiz(null) }} aria-label="clear"><Icon name="undo" size={16} /></button>}
      <CloseBtn />
    </div>
    <Seg value={mode === 'check' ? 'quiz' : mode} onChange={v => { setMode(v); if (v === 'quiz') send('', 'quiz') }} ariaLabel="mode" items={[{ id: 'explain', label: p({ ar: 'اشرحلي', en: 'Explain' }) }, { id: 'quiz', label: p({ ar: 'اختبرني', en: 'Quiz me' }) }]} />
    <div ref={list} className="bd-list" aria-live="polite">
      {msgs.length === 0 && <div className="bd-empty">
        <p>{lessonTitle ? p({ ar: 'بتذاكر: ', en: 'Studying: ' }) + lessonTitle : p({ ar: 'اسألني أي حاجة من الكورسات.', en: 'Ask me anything from the courses.' })}</p>
        <div className="bd-sugs">{suggestions.map(s => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}</div>
      </div>}
      {msgs.map(m => <div key={m.id} className={'bd-msg ' + m.role + (m.tone ? ' ' + m.tone : '')}>
        {m.pending && !m.text ? <span className="bd-typing" aria-label="typing"><i /><i /><i /></span> : <MiniMd text={m.text} />}
        {m.quiz && <div className="bd-opts">{m.quiz.map((o, i) => <button key={i} type="button" className="chip" onClick={() => send(String(i + 1))} dir="auto">{i + 1}) {o}</button>)}</div>}
        {m.refs?.length > 0 && !m.pending && <div className="bd-refs">{m.refs.filter(r => r.kind === 'lesson').map(r => <a key={r.course + r.lesson} className="chip sm" href={`#lesson-${r.course}-${r.lesson}`}><Icon name="lesson" size={12} />{p(r.title)}</a>)}</div>}
      </div>)}
    </div>
    <form className="bd-form" onSubmit={e => { e.preventDefault(); send() }}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={mode === 'check' || quiz ? p({ ar: 'اكتب إجابتك…', en: 'Your answer…' }) : p({ ar: 'اكتب سؤالك…', en: 'Ask a question…' })} aria-label="message" dir="auto" />
      <button type="submit" className="bd-send" disabled={busy || !q.trim()} aria-label="send"><Icon name="play" size={18} accent="none" /></button>
    </form>
  </JellyPopover>
  </>
}

function CloseBtn() {
  const { close } = useJelly()
  return <button type="button" className="ibtn round sm" onClick={close} aria-label="close"><Icon name="close" size={16} /></button>
}
