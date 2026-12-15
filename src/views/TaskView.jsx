import { useT } from '../lib/i18n.jsx'
import { Reveal, Callout, CopyBtn, Notice, Ring } from '../components/ui.jsx'
import { isContour } from '../components/contour/Topo.jsx'
import { looksSecret } from '../lib/secrets.js'
import { LiquidSlide } from '../components/liquid/Liquid.jsx'
import SubmitBox from '../components/SubmitBox.jsx'

export default function TaskView({ data, store, route }) {
  const { t, p } = useT()
  const task = data.tasks.find(x => x.id === route.task) || data.tasks[0]
  const st = store.state
  const doneN = task.items.filter(i => st.tasks[i.id]).length
  const card = task.card.fields.map(f => `${p(f.label)}:\n${(st.card[f.id] || '—').trim()}`).join('\n\n')
  const md = `# Environment card\n\n` + task.card.fields.map(f => `**${f.label.en}**\n\n\`\`\`\n${(st.card[f.id] || '').trim() || '—'}\n\`\`\``).join('\n\n')
  const anySecret = task.card.fields.some(f => looksSecret(st.card[f.id]))
  return <Reveal className="view">
    {isContour()
      ? <header className="page-hero glass ct-task-hero">
          <div className="stack" style={{ gap: 6, flex: 1 }}>
            <span className="eyebrow">{p({ ar: 'المهمة العملية', en: 'Practical task' })} · {p({ ar: 'الأسبوع ' + (task.step || '').replace('step-', ''), en: 'Week ' + (task.step || '').replace('step-', '') })}</span>
            <h1 className="h1">{p(task.title)}</h1><p className="lead">{p(task.accepts)}</p>
          </div>
          <Ring value={doneN / Math.max(1, task.items.length)} size={104} stroke={8} label={doneN + '/' + task.items.length} />
        </header>
      : <header className="page-hero glass"><h1 className="h1">{p(task.title)}</h1><p className="lead">{p(task.accepts)}</p></header>}
    <Notice id={'rule-'+task.id} kind="bad" title={p(task.rule)} />
    <div className="task-cols">
    <section className="card">
      <div className="sec-h"><h2 className="h2">{p({ ar: 'المطلوب تسليمه', en: 'What to hand in' })}</h2><span className="pill ok">{doneN}/{task.items.length}</span></div>
      {task.items.map(i => <label key={i.id} className="lrow" style={{ cursor: 'pointer' }}>
        <input type="checkbox" checked={!!st.tasks[i.id]} onChange={() => store.toggleTask(i.id)} style={{ width: 22, height: 22, accentColor: 'var(--accent)' }} />
        <span className="t"><b>{p(i.title)}</b>{i.detail && <span className="muted">{p(i.detail)}</span>}</span><span />
      </label>)}
      <div className="handin">
        {doneN < task.items.length && <span className="muted handin-hint">{p({ ar: 'أنهِ البنود أولًا', en: 'Finish the items first' })}</span>}
        <div className={'handin-slide' + (doneN < task.items.length ? ' off' : '')}>
          <LiquidSlide label={t('slideToHandIn')} releaseLabel={t('releaseToConfirm')} doneLabel={t('handedIn')} done={!!st.tasks['handin-' + task.id]} onConfirm={() => store.toggleTask('handin-' + task.id)} color="ok" />
        </div>
      </div>
    </section>
    <section className="card">
      <h2 className="h2">{t('envCard')}</h2><p className="muted">{t('envCardHint')}</p>
      <div className="grid2">
        <div className="stack" style={{ gap: 14 }}>
          {task.card.fields.map(f => { const v = st.card[f.id] || '', bad = looksSecret(v); return <label key={f.id} className="stack" style={{ gap: 4 }}>
            <b>{p(f.label)}</b>
            {f.multi ? <textarea rows={3} className="ltr" style={{ fontFamily: 'var(--mono)', fontSize: 14 }} placeholder={f.hint} value={v} onChange={e => store.setCard(f.id, e.target.value)} />
              : <input type="text" className="ltr" placeholder={f.hint} value={v} onChange={e => store.setCard(f.id, e.target.value)} />}
            {f.how && <span className="muted ltr" style={{ textAlign: 'start' }}>$ <code>{f.how}</code></span>}
            {bad && <span className="callout bad" style={{ padding: '6px 10px' }}><b>{t('secretWarn')}</b></span>}
          </label> })}
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b>{t('preview')}</b><CopyBtn className="btn sm ghost" text={md} /></div>
          <pre className="code" style={{ whiteSpace: 'pre-wrap', minHeight: 300, direction: 'ltr' }}>{card}</pre>
          {anySecret && <Notice id={'secret-'+task.id} kind="bad" title={t('secretWarn')} auto={0} />}
        </div>
      </div>
    </section>
    </div>
    <SubmitBox task={task} card={anySecret ? '' : md} />
  </Reveal>
}
