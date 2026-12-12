import { useEffect, useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { toast } from './ui.jsx'
import { LiquidButton } from './liquid/Liquid.jsx'
import { looksSecret } from '../lib/secrets.js'
import { useAccount, mySubmissions, submit, MODE } from '../lib/cloud.js'

/** Hand-in to the manager: text + links, a timeline of attempts, the rubric scores and feedback that come back. */
export default function SubmitBox({ task, card }) {
  const { p } = useT()
  const a = useAccount()
  const [list, setList] = useState([])
  const [text, setText] = useState('')
  const [links, setLinks] = useState('')
  const load = () => mySubmissions(task.id).then(setList)
  useEffect(() => { if (a.user) load() }, [a.user, task.id])
  const secret = looksSecret(text) || looksSecret(links)
  const last = list[0]
  const send = async () => {
    const body = { text: (text.trim() + (card ? '\n\n' + card : '')).trim(), links: links.split(/[\s,]+/).filter(x => /^https?:\/\//.test(x)) }
    const r = await submit(task.id, body)
    if (r.ok) { toast(p({ ar: 'سُلّم إلى المدير ✓', en: 'Sent to your manager ✓' })); setText(''); setLinks(''); load() } else toast(r.error)
  }
  const rubric = task.rubric || []
  const st = s => ({ submitted: ['gold', 'clock', p({ ar: 'بانتظار المراجعة', en: 'Waiting for review' })], changes: ['bad', 'reply', p({ ar: 'يحتاج إلى تعديل', en: 'Changes requested' })], approved: ['ok', 'check-circle', p({ ar: 'مقبول', en: 'Approved' })] }[s.status])

  return <section className="card hi-box">
    <div className="sec-h"><h2 className="h2">{p({ ar: 'سلّم إلى المدير', en: 'Hand in to your manager' })}</h2>{MODE === 'demo' && <span className="chip sm gold">Demo</span>}</div>
    {!a.user ? <div className="row"><p className="muted" style={{ margin: 0 }}>{p({ ar: 'سجّل الدخول بحسابك كي يصل التسليم إلى المدير ويعود إليك تقييمه.', en: 'Sign in so the hand-in reaches your manager and the review comes back to you.' })}</p><LiquidButton size="sm" color="lime" icon="user" label={p({ ar: 'تسجيل الدخول', en: 'Sign in' })} href="#account" /></div> : <>
      {rubric.length > 0 && <div className="hi-rubric">{rubric.map(r => <span key={r.id} className="hi-crit"><b>{p(r.title)}</b><small>{p(r.desc)}</small></span>)}</div>}
      {last?.status !== 'approved' && <div className="stack" style={{ gap: 10 }}>
        <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'وصف التسليم', en: 'What you are handing in' })}</b><textarea rows={4} value={text} onChange={e => setText(e.target.value)} dir="auto" placeholder={p({ ar: 'ماذا فعلت، وأين الملفات…', en: 'What you did and where the files are…' })} /></label>
        <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'روابط (Drive، screenshots…)', en: 'Links (Drive, screenshots…)' })}</b><input value={links} onChange={e => setLinks(e.target.value)} dir="ltr" placeholder="https://…" /></label>
        {card && <span className="muted"><Icon name="check" size={14} /> {p({ ar: 'ستُرسَل الـ Environment card معه تلقائيًا.', en: 'Your environment card is attached automatically.' })}</span>}
        {secret && <div className="callout bad"><Icon name="warning" size={20} /><div>{p({ ar: 'يبدو أنه يحتوي على password أو key. احذفه قبل التسليم.', en: 'This looks like it has a password or key. Remove it first.' })}</div></div>}
        <div><LiquidButton color="lime" icon="play" label={last?.status === 'changes' ? p({ ar: 'سلّم النسخة المعدّلة', en: 'Hand in the update' }) : p({ ar: 'سلّم', en: 'Hand in' })} disabled={secret || (!text.trim() && !links.trim())} onAction={send} /></div>
      </div>}
      {list.length > 0 && <ol className="hi-timeline">
        {list.map(s => { const [tone, ic, label] = st(s); const total = s.scores ? Object.values(s.scores).reduce((x, y) => x + y, 0) : null; return <li key={s.id} className={'hi-ev ' + tone}>
          <span className={'hi-dot ' + tone}><Icon name={ic} size={14} /></span>
          <div className="stack" style={{ gap: 4 }}>
            <span className="row" style={{ gap: 8 }}><span className={'chip sm ' + tone}>{label}</span><small className="muted num">{new Date(s.submitted_at).toLocaleString()}</small>{total != null && <span className="chip sm num">{total}/{rubric.length * 3}</span>}</span>
            {s.feedback && <p className="hi-fb" dir="auto"><Icon name="reply" size={14} /> {s.feedback}</p>}
            {s.scores && <div className="hi-scores">{rubric.map(r => <span key={r.id}><small>{p(r.title)}</small><span className="hi-pips">{[1, 2, 3].map(v => <i key={v} className={s.scores[r.id] >= v ? 'on' : ''} />)}</span></span>)}</div>}
          </div>
        </li> })}
      </ol>}
      {last?.status === 'approved' && <a className="card link hi-cert" href="#cert"><Icon name="trophy" size={26} /><span className="stack" style={{ gap: 0 }}><b>{p({ ar: 'قُبلت المهمة!', en: 'Task approved!' })}</b><small className="muted">{p({ ar: 'اعرض شهادتك', en: 'See your certificate' })}</small></span><Icon name="chevron" size={16} className="ic-flip" /></a>}
    </>}
  </section>
}
