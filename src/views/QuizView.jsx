import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Ring, Rich } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'

export default function QuizView({ data, store, route }) {
  const { t, p, isAr } = useT()
  const c = data.courses[route.course]
  const sec = c?.sections.find(s => s.id === route.section)
  const key = c && sec ? c.id + '-' + sec.id : ''
  const saved = store.state.quiz[key] // a finished quiz stays finished: it reopens on its saved result
  const [ans, setAns] = useState(() => saved?.ans || {})
  const [round, setRound] = useState(0)
  const [retake, setRetake] = useState(false)
  // the account's copy can arrive after the page opens (sign-in, another device): show it as soon as it is here
  useEffect(() => { if (saved?.ans && !retake && !Object.keys(ans).length) setAns(saved.ans) }, [saved?.ans])
  // one question per screen (like Duolingo / Brilliant): dots on top, answer, see why, then next
  const [cur, setCur] = useState(0)
  const [showAll, setShowAll] = useState(() => !!saved?.ans)
  useEffect(() => { setCur(0); setShowAll(!!store.state.quiz[key]?.ans); setAns(store.state.quiz[key]?.ans || {}); setRetake(false) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = sec ? sec.quiz.length : 0, answered = Object.keys(ans).length
  const right = sec ? Object.entries(ans).filter(([i, a]) => sec.quiz[i]?.a === a).length : 0
  const pickA = (i, k) => {
    if (ans[i] != null) return
    const next = { ...ans, [i]: k }; setAns(next)
    if (Object.keys(next).length === total) store.setQuiz(key, Object.entries(next).filter(([j, a]) => sec.quiz[j].a === a).length, total, next)
  }
  const best = saved
  const nextUnanswered = () => { for (let k = 1; k <= total; k++) { const j = (cur + k) % total; if (ans[j] == null) return j } return -1 }
  const nextQ = () => { const j = nextUnanswered(); if (j < 0) setShowAll(true); else setCur(j) }
  const finished = answered === total && showAll
  // done before this page kept the answers: show the saved score, and the questions only when they ask to retake
  const summary = !!saved && !saved.ans && !retake && !answered
  // True / False are written in English in the course data: say them in the reader's language
  const optLabel = o => isAr ? ({ True: 'صحيح', False: 'خطأ', true: 'صحيح', false: 'خطأ' }[String(o).trim()] || o) : o
  useEffect(() => { // keys: 1-4 pick an answer, Enter goes on
    const k = e => {
      if (!sec || summary || finished || e.target.closest?.('input,textarea,[contenteditable]')) return
      const n = +e.key; if (n >= 1 && n <= (sec.quiz[cur]?.o.length || 0)) { pickA(cur, n - 1); return }
      if (e.key === 'Enter' && ans[cur] != null) nextQ()
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })
  if (!sec) return <p>404</p>
  const again = () => { setAns({}); setRetake(true); setRound(r => r + 1); setCur(0); setShowAll(false) }
  const shown = answered || !saved ? { r: right, t: total } : { r: saved.best, t: saved.total }
  const si = c.sections.indexOf(sec)
  const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 899px)').matches
  return <div className="view">
    <div className="card qz-head">
      <Ring value={shown.t ? shown.r / shown.t : 0} label={`${shown.r}/${shown.t}`} size={phone ? 62 : 92} stroke={phone ? 7 : 9} />
      <div className="stack" style={{ gap: 4, flex: 1 }}><h1 className="h1">{t('quiz')}: {p(sec.title)}</h1><p className="muted">{t('quizIntro')}</p>{best && <span className="row" style={{ gap: 8, flexWrap: 'wrap' }}><span className="pill ok"><Icon name="check-circle" size={14} />{p({ ar: 'أُنجز وحُفظ', en: 'Done and saved' })}</span><span className="pill ok">{t('best')}: {best.best}/{best.total}</span></span>}</div>
      {(answered === total || summary) && <LiquidButton color="violet" icon="undo" label={t('retry')} revert={600} onAction={again} />}
    </div>
    {summary && <div className="callout ok"><Icon name="check-circle" size={22} /><div><b>{p({ ar: 'أنهيت هذا الاختبار من قبل.', en: 'You already finished this quiz.' })}</b><div>{p({ ar: `نتيجتك ${saved.best} من ${saved.total} محفوظة في حسابك. لا تحتاج إلى إعادته، وإن أردت تحسينها فاضغط "${t('retry')}".`, en: `Your score ${saved.best} of ${saved.total} is saved to your account. No need to redo it; press "${t('retry')}" if you want a better score.` })}</div></div></div>}
    {!summary && (finished
      ? <section className="qz-done card">
          <div className="qz-done-h"><Icon name={right === total ? 'trophy' : 'check-circle'} size={22} /><b>{p({ ar: `أجبت عن ${total} أسئلة: ${right} صحيحة`, en: `${right} of ${total} right` })}</b></div>
          <ol className="qz-review">{sec.quiz.map((q, i) => { const ok = ans[i] === q.a; return <li key={i} className={ok ? 'ok' : 'no'}>
            <button type="button" onClick={() => setCur(i)}><span className="qz-mark"><Icon name={ok ? 'check' : 'close'} size={13} /></span><span className="qz-rq"><Rich text={p(q.q)} /></span><span className="qz-ra" dir="auto">{optLabel(q.o[q.a])}</span></button>
          </li> })}</ol>
        </section>
      : <Reveal k={round + '-' + cur} className="stack">
          <div className="qz-top">
            <div className="qz-dots" style={{ '--n': total }} role="tablist" aria-label={p({ ar: 'الأسئلة', en: 'Questions' })}>{sec.quiz.map((q, i) => <button key={i} type="button" role="tab" aria-selected={i === cur} aria-label={String(i + 1)} className={'qz-dot' + (i === cur ? ' cur' : '') + (ans[i] != null ? (ans[i] === q.a ? ' ok' : ' no') : '')} onClick={() => setCur(i)} />)}</div>
            <span className="qz-n num" dir="ltr">{cur + 1} / {total}</span>
          </div>
          {(() => { const q = sec.quiz[cur], a = ans[cur]; return <div className="q qz-card card" key={round + '-' + cur}>
            <h2 className="qz-q" dir="auto"><Rich text={p(q.q)} /></h2>
            {isAr && q.q.en && <details className="qz-en"><summary>{p({ ar: 'السؤال كما ورد في الكورس', en: 'Original wording' })}</summary><p dir="ltr">{q.q.en}</p></details>}
            <div className="opts">{q.o.map((o, k) => <button key={k} type="button" className={'opt' + (a != null && k === q.a ? ' ok' : '') + (a === k && k !== q.a ? ' no' : '')} onClick={() => pickA(cur, k)} disabled={a != null && k !== a && k !== q.a}>
              <span className="opt-k num">{k + 1}</span><span className="opt-t" dir="auto">{optLabel(o)}</span>{a != null && k === q.a && <Icon name="check" size={16} />}{a === k && k !== q.a && <Icon name="close" size={16} />}
            </button>)}</div>
            {a != null && <div className={'qwhy ' + (a === q.a ? 'ok' : 'no')}><Icon name={a === q.a ? 'check-circle' : 'info'} size={16} /><span><b>{a === q.a ? p({ ar: 'صحيح.', en: 'Right.' }) : p({ ar: 'ليست هذه.', en: 'Not this one.' })}</b> <Rich text={p(q.why)} /></span></div>}
            <div className="qz-nav">
              <button type="button" className="btn ghost" onClick={() => setCur(c2 => Math.max(0, c2 - 1))} disabled={cur === 0}><Icon name="chevron" size={16} className="ic-back" />{p({ ar: 'السابق', en: 'Previous' })}</button>
              <span className="spacer" />
              {a != null && <button type="button" className="btn primary" onClick={nextQ}>{nextUnanswered() < 0 ? p({ ar: 'اعرض النتيجة', en: 'See the result' }) : p({ ar: 'السؤال التالي', en: 'Next question' })}<Icon name="chevron" size={16} className="ic-next" /></button>}
            </div>
          </div> })()}
        </Reveal>)}
    {si < c.sections.length - 1 && (answered === total || summary) && <div className="row"><LiquidButton color="lime" icon="chevron" label={`${t('next')}: ${p(c.sections[si + 1].title)}`} href={`#lesson-${c.id}-${c.sections[si + 1].lessons[0].id}`} /></div>}
  </div>
}
