import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { JellyPopover } from './JellyMenu.jsx'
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

  const fab = useRef()
  useEffect(() => { // gentle breathing glow so the buddy is discoverable, not distracting
    const el = fab.current; if (!el || reduce()) return
    const tw = gsap.to(el.querySelector('.bd-glow'), { scale: 1.35, opacity: 0, duration: 2.2, repeat: -1, ease: 'power2.out' })
    return () => tw.kill()
  }, [])

  return <JellyPopover width={400} label={p({ ar: 'المساعد', en: 'Study buddy' })} side="top" align="end" className="bd-panel"
    trigger={({ ref, toggle, props, open }) => <button ref={el => { ref.current = el; fab.current = el }} type="button" className={'bd-fab' + (open ? ' open' : '')} onClick={toggle} aria-label={p({ ar: 'اسأل المساعد', en: 'Ask the buddy' })} {...props}>
      <i className="bd-glow" aria-hidden /><Icon name={open ? 'close' : 'sparkle'} size={24} accent="none" />
    </button>}>
    <div className="bd-head">
      <span className="bd-ava"><Icon name="sparkle" size={20} accent="none" /></span>
      <span className="bd-ttl"><b>{p({ ar: 'Buddy بالمصري', en: 'Study Buddy' })}</b>
        <small>{!status.checked ? '…' : status.ai ? p({ ar: 'متوصل بالـ AI · بيرد من ملخصاتك', en: 'AI on · answers from your summaries' }) : p({ ar: 'بدون AI · بيدوّر في ملخصاتك', en: 'Offline · searches your summaries' })}</small></span>
      {msgs.length > 0 && <button type="button" className="ibtn round sm" onClick={() => { abort.current?.abort(); setMsgs([]); setQuiz(null) }} aria-label="clear"><Icon name="undo" size={16} /></button>}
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
}
