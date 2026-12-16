/* «مراجعة الأوامر حتى الآن»: at the end of each lesson, every command taught from lesson 1 up to here,
 * grouped by program, and a quiz on all of them. The quiz opens the Apple way: the button itself becomes
 * the panel, in the middle of the screen (JellyPopover side="center"). */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { JellyPopover, useJelly } from '../JellyMenu.jsx'
import { doneKey } from '../../lib/progress.js'
import { commandsSoFar, groups, makeQuiz, sameCmd } from '../../lib/cmdReview.js'
import { droplets } from '../liquid/Liquid.jsx'

function Quiz({ list, onEnd, retry }) {
  const { p } = useT()
  const { close } = useJelly()
  const [qs, setQs] = useState(() => makeQuiz(list, 12))
  const [i, setI] = useState(0)
  const [pick, setPick] = useState(null)
  const [typed, setTyped] = useState('')
  const [shown, setShown] = useState(false)
  const [res, setRes] = useState([])
  const box = useRef()
  const q = qs[i]
  const finished = i >= qs.length
  const answer = ok => { setRes(r => [...r, { x: q.x, ok }]); if (ok && box.current) droplets(box.current, '#c6f24d', 3) }
  const choose = o => { if (pick) return; setPick(o.c); answer(o.c === q.x.c) }
  const check = () => { if (pick || !typed.trim()) return; const ok = sameCmd(typed, q.x.c); setPick(ok ? q.x.c : '__wrong'); answer(ok) }
  const next = () => { setI(n => n + 1); setPick(null); setTyped(''); setShown(false) }
  const again = only => { setQs(makeQuiz(list, 12, only)); setI(0); setPick(null); setTyped(''); setRes([]) }
  useEffect(() => { if (finished && qs.length) onEnd(res.filter(r => r.ok).length, qs.length) }, [finished])
  if (!qs.length) return null
  if (finished) {
    const score = res.filter(r => r.ok).length, wrong = res.filter(r => !r.ok).map(r => r.x)
    return <div className="cq-end">
      <div className="cq-score"><b className="num">{score}<small>/{qs.length}</small></b><span>{score === qs.length ? p({ ar: 'ممتاز، كل الأوامر صحيحة', en: 'Perfect, every command right' }) : p({ ar: 'راجع الأوامر التي أخطأت فيها', en: 'Review the ones you missed' })}</span></div>
      {wrong.length > 0 && <ul className="cq-miss">{wrong.map(x => <li key={x.c}><code dir="ltr">{x.c}</code><span>{p({ ar: x.ar, en: x.en })}</span><small className="num">{p({ ar: 'درس', en: 'Lesson' })} {x.no}</small></li>)}</ul>}
      <div className="cq-row">
        {wrong.length > 0 && <button type="button" className="btn" onClick={() => again(wrong.map(x => x.c))}><Icon name="refresh" size={16} />{p({ ar: 'أعد الأخطاء فقط', en: 'Retry the misses' })}</button>}
        <button type="button" className={'btn' + (wrong.length ? ' ghost' : '')} onClick={() => again()}><Icon name="quiz" size={16} />{p({ ar: 'اختبار جديد', en: 'New quiz' })}</button>
        <button type="button" className="btn ghost" onClick={close}>{p({ ar: 'إنهاء', en: 'Finish' })}</button>
      </div>
    </div>
  }
  const right = pick && (pick === q.x.c)
  return <div className="cq" ref={box}>
    <div className="cq-top">
      <span className="cq-bar" aria-hidden><i style={{ width: `${(i / qs.length) * 100}%` }} /></span>
      <span className="num cq-n" dir="ltr">{i + 1} / {qs.length}</span>
    </div>
    <p className="cq-ask">{q.kind === 'mean'
      ? <>{p({ ar: 'ماذا يفعل هذا الأمر؟', en: 'What does this command do?' })}<code dir="ltr" className="cq-code">{q.x.c}</code></>
      : <>{p({ ar: q.kind === 'type' ? 'اكتب الأمر الذي:' : 'أي أمر:', en: q.kind === 'type' ? 'Type the command that:' : 'Which command:' })}<b className="cq-mean">{p({ ar: q.x.ar, en: q.x.en })}</b></>}</p>
    {q.kind === 'type'
      ? <div className="cq-type">
          <input dir="ltr" value={typed} autoFocus spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="$ …" aria-label={p({ ar: 'اكتب الأمر', en: 'Type the command' })} disabled={!!pick}
            className={pick ? (right ? 'ok' : 'bad') : ''} onChange={e => setTyped(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { pick ? next() : check() } }} />
          {!pick && <div className="cq-row"><button type="button" className="btn" disabled={!typed.trim()} onClick={check}><Icon name="check" size={16} />{p({ ar: 'تحقّق', en: 'Check' })}</button>
            <button type="button" className="btn ghost" onClick={() => { setShown(true); setPick('__wrong'); answer(false) }}>{p({ ar: 'لا أعرفه', en: "I don't know" })}</button></div>}
        </div>
      : <div className="cq-opts">{q.opts.map(o => {
          const st = !pick ? '' : o.c === q.x.c ? ' ok' : o.c === pick ? ' bad' : ' dim'
          return <button key={o.c} type="button" className={'cq-opt' + st} onClick={() => choose(o)} disabled={!!pick}>
            {q.kind === 'mean' ? <span>{p({ ar: o.ar, en: o.en })}</span> : <code dir="ltr">{o.c}</code>}
          </button>
        })}</div>}
    {pick && <div className={'cq-fb' + (right ? ' ok' : ' bad')} role="status">
      <Icon name={right ? 'check-circle' : 'warning'} size={18} accent="none" />
      <span>{right ? p({ ar: 'صحيح', en: 'Correct' }) : <>{p({ ar: 'الصحيح:', en: 'Answer:' })} <code dir="ltr">{q.x.c}</code></>}<small className="num"> · {p({ ar: 'من درس', en: 'from lesson' })} {q.x.no}</small></span>
      <button type="button" className="btn sm" onClick={next} autoFocus={q.kind !== 'type'}>{i + 1 < qs.length ? p({ ar: 'التالي', en: 'Next' }) : p({ ar: 'النتيجة', en: 'Result' })}</button>
    </div>}
  </div>
}

export default function CmdReview({ c, l, store, last }) {
  const { p } = useT()
  const list = useMemo(() => commandsSoFar(c, l.id), [c, l.id])
  const gs = useMemo(() => groups(list), [list])
  const [openAll, setOpenAll] = useState(false)
  if (list.length < 4) return null
  const key = doneKey(c.id, l.id)
  const rec = store.state.cmdq?.[key]
  const fresh = list.filter(x => x.isNew).length
  const save = (score, total) => store.set('cmdq', { ...(store.state.cmdq || {}), [key]: { best: Math.max(rec?.best || 0, score), last: score, total, at: new Date().toISOString().slice(0, 10) } })
  const shownGroups = openAll ? gs : gs.slice(0, 8)
  return <section className="card cmdrev" aria-labelledby={'cr-' + l.id}>
    <div className="sec-h">
      <h2 className="h2" id={'cr-' + l.id}><Icon name="terminal" />{last ? p({ ar: 'كل أوامر الكورس: مراجعة واختبار', en: 'Every command of the course: review and quiz' }) : p({ ar: 'مراجعة الأوامر حتى الآن', en: 'Commands so far' })}</h2>
    </div>
    <p className="muted cr-sub">{p({ ar: `${list.length} أمرًا من الدرس 1.1 حتى هذا الدرس`, en: `${list.length} commands from lesson 1.1 to here` })}{fresh ? p({ ar: ` · ${fresh} جديدة هنا`, en: ` · ${fresh} new here` }) : ''}{rec ? p({ ar: ` · أفضل نتيجة ${rec.best}/${rec.total}`, en: ` · best ${rec.best}/${rec.total}` }) : ''}</p>
    <div className="cr-groups">
      {shownGroups.map(g => <details key={g.base} className={'cr-g' + (g.isNew ? ' new' : '')}>
        <summary><code dir="ltr">{g.base}</code><span className="num cr-cnt">{g.items.length}</span>{g.isNew && <span className="cr-new">{p({ ar: 'في هذا الدرس', en: 'In this lesson' })}</span>}<small className="num cr-from">{p({ ar: 'من', en: 'from' })} {g.first}</small><Icon name="chevron" size={14} className="cr-chev" /></summary>
        <ul>{g.items.map(x => <li key={x.c} className={x.isNew ? 'new' : ''}><code dir="ltr">{x.c}</code><span>{p({ ar: x.ar, en: x.en })}</span><small className="num">{x.no}</small></li>)}</ul>
      </details>)}
    </div>
    {gs.length > 8 && <button type="button" className="btn sm ghost cr-more" onClick={() => setOpenAll(v => !v)}>{openAll ? p({ ar: 'أقل', en: 'Less' }) : p({ ar: `كل البرامج (${gs.length})`, en: `All programs (${gs.length})` })}</button>}
    <JellyPopover width={560} side="center" align="center" className="cq-pop" label={p({ ar: 'اختبار الأوامر', en: 'Command quiz' })}
      trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="btn cr-go" {...props} onClick={toggle}><Icon name="quiz" size={18} />{p({ ar: 'اختبرني في كل الأوامر', en: 'Quiz me on every command' })}</button>}>
      <Quiz list={list} onEnd={save} />
    </JellyPopover>
  </section>
}
