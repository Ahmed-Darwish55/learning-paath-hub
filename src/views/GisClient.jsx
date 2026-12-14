import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { query, fmt, isGeom } from '../lib/gis.js'
import { CLIENTS, deliver, complaint, review, stars } from '../lib/gisClients.js'
import { aiStatus, ask } from '../lib/ai.js'
import { MiniMd } from '../components/Buddy.jsx'
import { TownMap } from './GisView.jsx'

const key = (c, s) => `client-${c.id}-${s.id}`
export const clientDone = (c, state) => c.steps.filter(s => state.fix?.[key(c, s)]).length
export const clientStars = (c, state) => c.steps.reduce((a, s) => a + (state.fix?.[key(c, s)]?.stars || 0), 0)

const Stars = ({ n, of = 3, p }) => <span className="cl-stars" role="img" aria-label={p({ ar: `${n} من ${of} نجوم`, en: `${n} of ${of} stars` })}>{Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''} aria-hidden><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>)}</span>
const ini = s => s.trim().split(/\s+/).slice(-1)[0][0]

/** One client's thread: the request, your deliveries, the client's replies, Darwish's notes; the map and SQL beside it. */
export default function GisClient({ c, store }) {
  const { p, lang } = useT()
  const st = store.state
  const cur = c.steps.find(s => !st.fix?.[key(c, s)])
  const [sql, setSql] = useState('SELECT name FROM schools')
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(null)
  const [tries, setTries] = useState([]) // deliveries for the current request: { sql, r, text, notes }
  const [hint, setHint] = useState(false)
  const [ai, setAi] = useState(null)
  const thread = useRef(), ta = useRef(), aiCtl = useRef(null)
  useEffect(() => { setTries([]); setHint(false); setAi(null) }, [cur?.id])
  useLayoutEffect(() => {
    const el = thread.current; if (!el) return
    el.scrollTop = el.scrollHeight
    const last = el.querySelector('.cl-msg:last-child')
    if (last && !reduce()) gsap.fromTo(last, { y: 14, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' })
  }, [tries.length, cur?.id, hint, ai?.busy])

  const run = () => { try { setRes(query(sql)); setErr(null) } catch (e) { setErr(e.message); setRes(null) } }
  const send = () => {
    if (!cur) return
    const r = deliver(cur, sql)
    if (r.res) setRes(r.res); else { setErr(r.error); setRes(null) }
    const notes = review(sql, r, p)
    const t = { sql, r, text: r.ok ? p(cur.thanks) : complaint(r, p), notes }
    setAi(null)
    if (r.ok) {
      const misses = tries.length, s = stars({ misses, hint })
      sfx.chime?.()
      setTries(x => [...x, t])
      setTimeout(() => store.setFix(key(c, cur), { stars: s, score: s * 33 + 1, misses, hint }), 1500)
    } else { sfx.thud?.(); setTries(x => [...x, t]) }
  }
  const askDarwish = async () => {
    aiCtl.current?.abort(); const ctl = new AbortController(); aiCtl.current = ctl
    setAi({ busy: true, text: '' })
    const s = await aiStatus(); if (ctl.signal.aborted) return
    if (!s.ai) { setAi({ busy: false, err: p({ ar: 'Darwish AI غير متاح الآن. الملاحظات أعلاه من قواعد Darwish.', en: 'Darwish AI is offline. The notes above come from Darwish’s rules.' }) }); return }
    const last = tries[tries.length - 1]
    try {
      await ask({ mode: 'client', lang, signal: ctl.signal, lessonTitle: c.org.en,
        context: [{ title: 'request', text: `Client: ${c.org.en}\nRequest: ${(cur || c.steps[c.steps.length - 1]).ask.en}` }, { title: 'delivery', text: `SQL:\n${last?.sql || sql}\nResult rows: ${last?.r?.res?.rows.length ?? 0}\nClient reply: ${last?.text || ''}` }],
        question: lang === 'ar' ? 'راجع تسليمي لهذا الطلب كمدير: هل يلبي حاجة العميل؟ وكيف أحسّن الاستعلام؟' : 'Review my delivery as a manager: does it meet the client need, and how do I improve the query?',
        onToken: (_, all) => setAi({ busy: true, text: all }) })
      setAi(a => ({ ...a, busy: false }))
    } catch { if (!ctl.signal.aborted) setAi({ busy: false, err: p({ ar: 'تعذّر الوصول إلى Darwish AI.', en: 'Could not reach Darwish AI.' }) }) }
  }
  const onKey = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run() } }
  const done = clientDone(c, st), total = c.steps.length, solvedNow = tries.some(t => t.r.ok)
  const idx = CLIENTS.findIndex(x => x.id === c.id), next = CLIENTS[idx + 1]

  return <div className="view lab-room gis-room cl-room">
    <div className="lab-head cl-head">
      <a className="chip" href="#gis"><Icon name="chevron" size={14} className="back" />{p({ ar: 'كل الـ GIS Labs', en: 'All GIS labs' })}</a>
      <div className="cl-id"><span className={'cl-av tone-' + c.tone}><Icon name={c.icon} size={22} /></span>
        <div><h1 className="h2">{p(c.org)}</h1><p className="muted">{p(c.who)}</p></div>
        <span className="cl-prog" aria-label={p({ ar: `الطلب ${Math.min(done + 1, total)} من ${total}`, en: `Request ${Math.min(done + 1, total)} of ${total}` })}>{c.steps.map((s, i) => <i key={s.id} className={st.fix?.[key(c, s)] ? 'ok' : s === cur ? 'cur' : ''} />)}<b className="num" dir="ltr">{done}/{total}</b></span>
      </div>
    </div>
    <div className="gis-grid cl-grid">
      <div className="gis-main">
        <div className="card gis-map"><TownMap result={res} onPick={(t, row) => row && setSql(s => s + (/\s$/.test(s) ? '' : ' ') + `'${row.name}'`)} /></div>
        <div className="card gis-sql">
          <div className="gis-sql-head"><span className="lab-live"><i />SQL</span><span className="muted gis-tip">{p({ ar: 'Ctrl + Enter للتجربة · اضغط معلمًا على الخريطة لإضافة اسمه', en: 'Ctrl + Enter to try · tap a feature to add its name' })}</span></div>
          <textarea ref={ta} dir="ltr" className="gis-ta" value={sql} onChange={e => setSql(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={Math.min(8, Math.max(4, sql.split('\n').length + 1))} aria-label="SQL" />
          <div className="row gis-run">
            <button type="button" className="btn" onClick={run}><Icon name="play" size={15} />{p({ ar: 'جرّب على الخريطة', en: 'Try on the map' })}</button>
            {cur && !solvedNow && <LiquidButton color="lime" icon="envelope" label={p({ ar: 'أرسل للعميل', en: 'Send to client' })} onAction={send} revert={700} doneLabel={p({ ar: 'أُرسل', en: 'Sent' })} />}
            {res && <span className="chip sm ok" dir="ltr">{res.rows.length} rows · {res.ms} ms</span>}
          </div>
          <div className="gis-out" aria-live="polite">
            {err && <div className="gis-err" dir="ltr"><Icon name="warning" size={16} /><span>{err}</span></div>}
            {res && res.rows.length > 0 && <div className="gis-table-wrap" dir="ltr" tabIndex={0} role="region" aria-label={p({ ar: 'النتيجة', en: 'Result' })}><table className="gis-table">
              <thead><tr>{res.cols.map((x, i) => <th key={i}>{x}</th>)}</tr></thead>
              <tbody>{res.rows.slice(0, 30).map((r, i) => <tr key={i}>{r.values.map((v, j) => <td key={j} className={isGeom(v) ? 'g' : typeof v === 'number' ? 'n' : ''}>{fmt(v)}</td>)}</tr>)}</tbody>
            </table></div>}
          </div>
        </div>
      </div>
      <aside className="card cl-chat" aria-label={p({ ar: 'المحادثة مع العميل', en: 'Conversation with the client' })}>
        <div className="cl-chat-h"><b>{p({ ar: 'المحادثة', en: 'Conversation' })}</b><small className="cl-online"><i />{p({ ar: 'العميل متصل', en: 'Client online' })}</small></div>
        <div ref={thread} className="cl-thread" role="log" tabIndex={0} aria-label={p({ ar: "رسائل المحادثة", en: "Conversation messages" })}>
          {c.steps.map(s => {
            const rec = st.fix?.[key(c, s)]
            if (!rec && s !== cur) return null
            return [<div key={s.id + 'a'} className="cl-msg them"><span className={'cl-ava tone-' + c.tone} aria-hidden>{ini(p(c.who).split('·')[0])}</span><p>{p(s.ask).split(/(\b[A-Z][\w ]*[a-z]\b)/).map((x, i) => i % 2 ? <bdi key={i}>{x}</bdi> : x)}</p></div>,
              rec && s !== cur && <div key={s.id + 'b'} className="cl-msg me ok"><p><Icon name="check" size={13} />{p({ ar: 'سُلِّم', en: 'Delivered' })} <Stars n={rec.stars} p={p} /></p></div>,
              rec && s !== cur && <div key={s.id + 'c'} className="cl-msg them small"><p>{p(s.thanks)}</p></div>]
          })}
          {cur && tries.map((t, i) => [
            <div key={'t' + i} className={'cl-msg me' + (t.r.ok ? ' ok' : ' bad')}><code dir="ltr">{t.sql.replace(/\s+/g, ' ').slice(0, 140)}</code><small>{t.r.res ? `${t.r.res.rows.length} ${p({ ar: 'صف', en: 'rows' })}` : p({ ar: 'لم يعمل', en: 'failed' })}</small></div>,
            <div key={'r' + i} className={'cl-msg them' + (t.r.ok ? ' happy' : '')}><span className={'cl-ava tone-' + c.tone} aria-hidden>{ini(p(c.who).split('·')[0])}</span><p>{t.text}</p></div>,
            t.notes.length > 0 && <div key={'n' + i} className="cl-msg darwish"><span className="dw-face" aria-hidden><i /><i /></span><div><b dir="ltr">Darwish</b><ul>{t.notes.map((x, j) => <li key={j}>{x}</li>)}</ul></div></div>,
          ])}
          {cur && hint && <div className="cl-msg darwish"><span className="dw-face" aria-hidden><i /><i /></span><div><b dir="ltr">Darwish</b><p>{p(cur.hint)}</p></div></div>}
          {ai && <div className="cl-msg darwish"><span className={'dw-face' + (ai.busy ? ' think' : '')} aria-hidden><i /><i /></span><div><b dir="ltr">Darwish AI</b>{ai.err ? <p>{ai.err}</p> : ai.text ? <MiniMd text={ai.text} /> : <span className="dw-dots"><i /><i /><i /></span>}</div></div>}
          {!cur && <div className="cl-msg done"><Stars n={clientStars(c, st)} of={total * 3} p={p} /><b>{p({ ar: 'أنهيت كل طلبات هذا العميل', en: 'All of this client’s requests are done' })}</b>
            {next ? <a className="btn primary" href={'#gis-client-' + next.id}>{p({ ar: 'العميل التالي: ', en: 'Next client: ' }) + p(next.org)}</a> : <a className="btn primary" href="#gis">{p({ ar: 'عُد إلى الـ GIS Lab', en: 'Back to GIS Lab' })}</a>}</div>}
        </div>
        {cur && <div className="cl-acts">
          {!hint && !solvedNow && <button type="button" className="btn sm" onClick={() => setHint(true)}><Icon name="bulb" size={14} />{p({ ar: 'تلميح من Darwish', en: 'Hint from Darwish' })}</button>}
          {tries.length > 0 && !ai?.busy && <button type="button" className="btn sm" onClick={askDarwish}><Icon name="sparkle" size={14} />{p({ ar: 'رأي Darwish في تسليمي', en: 'Darwish reviews my delivery' })}</button>}
        </div>}
      </aside>
    </div>
  </div>
}
