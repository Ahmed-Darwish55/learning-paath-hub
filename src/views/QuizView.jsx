import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Crumbs, Ring } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { BackChip, WhereAmI } from '../components/lesson/Wayfinding.jsx'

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
  if (!sec) return <p>404</p>
  const total = sec.quiz.length, answered = Object.keys(ans).length
  const right = Object.entries(ans).filter(([i, a]) => sec.quiz[i].a === a).length
  const pickA = (i, k) => {
    if (ans[i] != null) return
    const next = { ...ans, [i]: k }; setAns(next)
    if (Object.keys(next).length === total) store.setQuiz(key, Object.entries(next).filter(([j, a]) => sec.quiz[j].a === a).length, total, next)
  }
  const best = saved
  const again = () => { setAns({}); setRetake(true); setRound(r => r + 1) }
  // done before this page kept the answers: show the saved score, and the questions only when they ask to retake
  const summary = !!saved && !saved.ans && !retake && !answered
  const shown = answered || !saved ? { r: right, t: total } : { r: saved.best, t: saved.total }
  const si = c.sections.indexOf(sec)
  return <div className="view">
    <div className="wayrow"><BackChip data={data} /><WhereAmI data={data} c={c} sec={sec} extra={{ icon: 'quiz', label: t('quiz') }} /></div>
    <div className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
      <Ring value={shown.t ? shown.r / shown.t : 0} label={`${shown.r}/${shown.t}`} />
      <div className="stack" style={{ gap: 4, flex: 1 }}><h1 className="h1">{t('quiz')}: {p(sec.title)}</h1><p className="muted">{t('quizIntro')}</p>{best && <span className="row" style={{ gap: 8, flexWrap: 'wrap' }}><span className="pill ok"><Icon name="check-circle" size={14} />{p({ ar: 'أُنجز وحُفظ', en: 'Done and saved' })}</span><span className="pill ok">{t('best')}: {best.best}/{best.total}</span></span>}</div>
      {(answered === total || summary) && <LiquidButton color="violet" icon="undo" label={t('retry')} revert={600} onAction={again} />}
    </div>
    {summary && <div className="callout ok"><Icon name="check-circle" size={22} /><div><b>{p({ ar: 'أنهيت هذا الاختبار من قبل.', en: 'You already finished this quiz.' })}</b><div>{p({ ar: `نتيجتك ${saved.best} من ${saved.total} محفوظة في حسابك. لا تحتاج إلى إعادته، وإن أردت تحسينها فاضغط "${t('retry')}".`, en: `Your score ${saved.best} of ${saved.total} is saved to your account. No need to redo it; press "${t('retry')}" if you want a better score.` })}</div></div></div>}
    <Reveal k={round} className="stack">
      {!summary && sec.quiz.map((q, i) => { const a = ans[i]; return <div className="q" key={round + '-' + i}>
        <span className="muted">{i + 1} / {total}</span>
        <b>{p(q.q)}</b>{isAr && <span className="en">{q.q.en}</span>}
        <div className="opts">{q.o.map((o, k) => <button key={k} className={'opt' + (a != null && k === q.a ? ' ok' : '') + (a === k && k !== q.a ? ' no' : '')} onClick={() => pickA(i, k)} disabled={a != null && k !== a && k !== q.a}>{o}</button>)}</div>
        {a != null && <div className="qwhy">{a === q.a ? '✓ ' : '✗ '}{p(q.why)}</div>}
      </div> })}
    </Reveal>
    {si < c.sections.length - 1 && (answered === total || summary) && <div className="row"><LiquidButton color="lime" icon="chevron" label={`${t('next')}: ${p(c.sections[si + 1].title)}`} href={`#lesson-${c.id}-${c.sections[si + 1].lessons[0].id}`} /></div>}
  </div>
}
