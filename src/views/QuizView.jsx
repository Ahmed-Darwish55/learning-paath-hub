import { useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Crumbs, Ring } from '../components/ui.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { BackChip, WhereAmI } from '../components/lesson/Wayfinding.jsx'

export default function QuizView({ data, store, route }) {
  const { t, p, isAr } = useT()
  const c = data.courses[route.course]
  const sec = c?.sections.find(s => s.id === route.section)
  const [ans, setAns] = useState({})
  const [round, setRound] = useState(0)
  if (!sec) return <p>404</p>
  const key = c.id + '-' + sec.id
  const total = sec.quiz.length, answered = Object.keys(ans).length
  const right = Object.entries(ans).filter(([i, a]) => sec.quiz[i].a === a).length
  const pickA = (i, k) => {
    if (ans[i] != null) return
    const next = { ...ans, [i]: k }; setAns(next)
    if (Object.keys(next).length === total) store.setQuiz(key, Object.entries(next).filter(([j, a]) => sec.quiz[j].a === a).length, total)
  }
  const best = store.state.quiz[key]
  const si = c.sections.indexOf(sec)
  return <div className="view">
    <div className="wayrow"><BackChip data={data} /><WhereAmI data={data} c={c} sec={sec} extra={{ icon: 'quiz', label: t('quiz') }} /></div>
    <div className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
      <Ring value={answered ? right / total : 0} label={`${right}/${total}`} />
      <div className="stack" style={{ gap: 4, flex: 1 }}><h1 className="h1">{t('quiz')}: {p(sec.title)}</h1><p className="muted">{t('quizIntro')}</p>{best && <span className="pill ok">{t('best')}: {best.best}/{best.total}</span>}</div>
      {answered === total && <LiquidButton color="violet" icon="undo" label={t('retry')} revert={600} onAction={() => { setAns({}); setRound(r => r + 1) }} />}
    </div>
    <Reveal k={round} className="stack">
      {sec.quiz.map((q, i) => { const a = ans[i]; return <div className="q" key={round + '-' + i}>
        <span className="muted">{i + 1} / {total}</span>
        <b>{p(q.q)}</b>{isAr && <span className="en">{q.q.en}</span>}
        <div className="opts">{q.o.map((o, k) => <button key={k} className={'opt' + (a != null && k === q.a ? ' ok' : '') + (a === k && k !== q.a ? ' no' : '')} onClick={() => pickA(i, k)} disabled={a != null && k !== a && k !== q.a}>{o}</button>)}</div>
        {a != null && <div className="qwhy">{a === q.a ? '✓ ' : '✗ '}{p(q.why)}</div>}
      </div> })}
    </Reveal>
    {si < c.sections.length - 1 && answered === total && <div className="row"><LiquidButton color="lime" icon="chevron" label={`${t('next')}: ${p(c.sections[si + 1].title)}`} href={`#lesson-${c.id}-${c.sections[si + 1].lessons[0].id}`} /></div>}
  </div>
}
