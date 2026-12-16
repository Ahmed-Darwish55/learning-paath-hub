/* #exam — the final exam of the Ubuntu Linux Server course.
   One page: the task on one side, a REAL Ubuntu terminal on the other (src/components/RealTerm.jsx).
   Every task is done with commands and graded on the machine itself (src/lib/exam.js), hints cost a quarter each,
   and a pass (70%+) issues a printable certificate. Signature: the "rack" — every task is a status light on a
   server rack, grouped by domain, lit as the platform confirms it on the server. */
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { toast } from '../components/ui.jsx'
import { sfx } from '../lib/sfx.js'
import { JellyPopover, useJelly } from '../components/JellyMenu.jsx'
import { useAccount } from '../lib/cloud.js'
import { startLinux, resetLinux, linuxStatus, linuxAvailable, send, onOutput } from '../lib/realLinux.js'
import { EXAM, DOMAINS, TASKS, makeCtx, stageExam, stageReady, gradeAll, score } from '../lib/exam.js'
import '../styles/exam.css'

const RealTerm = lazy(() => import('../components/RealTerm.jsx'))
const termApi = () => import('../components/RealTerm.jsx')

/* the staged machine of the current attempt survives page changes (the emulator lives for the whole tab) */
let live = null // { runId, dir, minerPid }
const NUM = (TASKS.map((t, i) => [t.id, i + 1]))
const numOf = id => NUM.find(x => x[0] === id)?.[1] || 0
const mmss = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0') }
/** `code` spans and line breaks from the task text (backticks in the data). */
const inline = s => String(s).split('`').map((x, i) => (i % 2 ? <code key={i} dir="ltr">{x}</code> : x))
const rich = s => String(s).split('\n').map((ln, k) => {
  const bullet = /^- /.test(ln), body = bullet ? ln.slice(2) : ln
  const parts = body.split('`').map((x, i) => (i % 2 ? <code key={i} dir="ltr">{x}</code> : x))
  return bullet ? <li key={k}>{parts}</li> : ln ? <p key={k}>{parts}</p> : null
})
function group(nodes) { // wrap consecutive <li> in one <ul>
  const out = []; let ul = null
  nodes.forEach((n, i) => { if (!n) return; if (n.type === 'li') { if (!ul) { ul = []; out.push(<ul key={'u' + i}>{ul}</ul>) } ul.push(n) } else { ul = null; out.push(n) } })
  return out
}

export default function ExamView({ store, data }) {
  const ex = store.state.exam || {}
  const setExam = patch => store.set('exam', { ...(store.state.exam || {}), ...patch })
  if (ex.run) return <Runner store={store} run={ex.run} />
  if (ex.showLast && ex.last) return <Result data={data} r={ex.last} onAgain={() => setExam({ showLast: false })} />
  return <Intro ex={ex} onShowCert={() => setExam({ last: ex.best, showLast: true })} onStart={() => {
    live = null
    setExam({ showLast: false, run: { id: Date.now().toString(36), startedAt: Date.now(), ctx: makeCtx(), solved: {}, hints: {}, cur: TASKS[0].id } })
  }} />
}

/* ============================== intro ============================== */
function Intro({ ex, onStart, onShowCert }) {
  const { p } = useT()
  const [avail, setAvail] = useState(null)
  useEffect(() => { linuxAvailable().then(setAvail) }, [])
  const root = useRef(null)
  useLayoutEffect(() => {
    if (!root.current || reduce()) return
    const ctx = gsap.context(() => {
      gsap.from('.exr-led', { opacity: 0, scale: 0.4, duration: 0.5, ease: 'back.out(2)', stagger: { each: 0.018, from: 'start' } })
      gsap.from('.exi-dom', { y: 16, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06, delay: 0.15 })
    }, root)
    return () => ctx.revert()
  }, [])
  const best = ex.best
  return <div className="view exam-view exam-intro" ref={root}>
    <section className="exi-hero">
      <div className="exi-txt">
        <span className="exi-eyebrow"><Icon name="trophy" size={16} />{p({ ar: 'نهاية كورس Ubuntu Linux Server', en: 'End of the Ubuntu Linux Server course' })}</span>
        <h1 className="exi-title">{p(EXAM.title)}</h1>
        <p className="exi-lead">{p({ ar: 'اختبار عملي كامل على خادم Ubuntu 22.04 حقيقي يعمل في المتصفح. لا أسئلة اختيار: كل مهمة تُنفذها بالأوامر، والمنصة تفحص الخادم نفسه وتعرف هل أنجزتها.', en: 'A full hands-on exam on a real Ubuntu 22.04 server running in your browser. No multiple choice: you do every task with commands, and the platform checks the server itself.' })}</p>
        <dl className="exi-facts">
          <div><dt>{p({ ar: 'المهام', en: 'Tasks' })}</dt><dd className="num">{TASKS.length}</dd></div>
          <div><dt>{p({ ar: 'المحاور', en: 'Domains' })}</dt><dd className="num">{DOMAINS.length}</dd></div>
          <div><dt>{p({ ar: 'الوقت', en: 'Time' })}</dt><dd><span className="num">{EXAM.minutes}</span> <small>{p({ ar: 'دقيقة', en: 'min' })}</small></dd></div>
          <div><dt>{p({ ar: 'النجاح', en: 'Pass mark' })}</dt><dd className="num" dir="ltr">{EXAM.pass}%</dd></div>
        </dl>
      </div>
      <RackBoard solved={best?.solvedIds ? Object.fromEntries(best.solvedIds.map(i => [i, 1])) : {}} res={{}} cur={null} compact label={p({ ar: 'لوحة المهام', en: 'Task board' })} />
    </section>

    <section className="exi-grid">
      <div className="exi-card">
        <h2 className="exi-h2">{p({ ar: 'ماذا يغطي الاختبار', en: 'What the exam covers' })}</h2>
        <p className="exi-note">{p({ ar: 'المحاور مأخوذة من شهادات الإدارة العملية المعروفة، لا من محتوى الكورس وحده:', en: 'The domains come from the well-known hands-on admin certifications, not only from the course:' })}</p>
        <ul className="exi-certs">
          <li><b dir="ltr">LFCS</b><span>{p({ ar: 'شهادة مدير النظام من Linux Foundation، وهي عملية بالكامل.', en: 'Linux Foundation sysadmin certification, fully hands-on.' })}</span></li>
          <li><b dir="ltr">LPIC-1</b><span>{p({ ar: 'المستوى الأول من Linux Professional Institute (الاختباران 101 و102).', en: 'Linux Professional Institute level 1 (exams 101 and 102).' })}</span></li>
          <li><b dir="ltr">Linux+</b><span>{p({ ar: 'شهادة CompTIA، الإصدار XK0-006.', en: 'CompTIA certification, version XK0-006.' })}</span></li>
          <li><b dir="ltr">Ubuntu Server</b><span>{p({ ar: 'وثائق Ubuntu الرسمية: Netplan و apt و systemd.', en: 'The official Ubuntu docs: Netplan, apt, systemd.' })}</span></li>
        </ul>
        <ol className="exi-doms">
          {DOMAINS.map(D => { const n = TASKS.filter(t => t.domain === D.id).length; return <li key={D.id} className="exi-dom">
            <span className="exi-dom-ic"><Icon name={D.icon} size={18} /></span>
            <span className="exi-dom-t">{p(D.t)}</span>
            <span className="exi-dom-n num">{n} {p({ ar: 'مهام', en: 'tasks' })}</span>
          </li> })}
        </ol>
      </div>

      <div className="exi-card">
        <h2 className="exi-h2">{p({ ar: 'قواعد الاختبار', en: 'Exam rules' })}</h2>
        <ul className="exi-rules">
          <li><Icon name="server" size={18} /><span>{p({ ar: 'يبدأ الاختبار على خادم جديد نظيف. ما فعلته سابقًا في الطرفية الحقيقية لن يبقى.', en: 'The exam starts on a fresh server. Anything you did earlier in the real terminal is gone.' })}</span></li>
          <li><Icon name="check-circle" size={18} /><span>{p({ ar: 'أي طريقة صحيحة تُقبل. المنصة تفحص النتيجة على الخادم، لا الأوامر التي كتبتها.', en: 'Any correct way counts. The platform checks the result on the server, not the commands.' })}</span></li>
          <li><Icon name="bulb" size={18} /><span>{p({ ar: 'لكل مهمة 3 تلميحات. كل تلميح تأخذه قبل حل المهمة يخصم ربع درجتها، والثالث هو الحل.', en: 'Each task has 3 hints. Each hint taken before solving costs a quarter of the task; the third is the solution.' })}</span></li>
          <li><Icon name="clock" size={18} /><span>{p({ ar: `المدة ${EXAM.minutes} دقيقة. يمكنك التنقل بين المهام بأي ترتيب، وتُسلَّم الإجابات تلقائيًا عند انتهاء الوقت.`, en: `${EXAM.minutes} minutes. Move between tasks in any order; it is submitted when time runs out.` })}</span></li>
          <li><Icon name="trophy" size={18} /><span>{p({ ar: `النجاح من ${EXAM.pass}%، وتحصل عندها على شهادة باسمك ورقم تحقق.`, en: `Pass from ${EXAM.pass}% and get a certificate with your name and an ID.` })}</span></li>
          <li><Icon name="sparkle" size={18} /><span>{p({ ar: 'المساعد Darwish AI يختفي أثناء الاختبار، كما في الاختبارات الحقيقية. التلميحات هي مساعدتك الوحيدة.', en: 'Darwish AI steps aside during the exam, like in real exams. Hints are your only help.' })}</span></li>
          <li><Icon name="laptop" size={18} /><span>{p({ ar: 'الأفضل على حاسوب بلوحة مفاتيح: الطرفية الحقيقية تحتاج كتابة كثيرة.', en: 'Best on a computer with a keyboard: the real terminal needs a lot of typing.' })}</span></li>
        </ul>
        {best && <div className={'exi-best' + (best.pass ? ' ok' : '')}>
          <span className="exi-best-n num" dir="ltr">{best.pct}%</span>
          <span className="exi-best-t"><b>{best.pass ? p({ ar: 'نجحت في الاختبار', en: 'You passed' }) : p({ ar: 'أفضل محاولة لك', en: 'Your best attempt' })}</b><small>{p({ ar: `${best.solved} من ${TASKS.length} مهام`, en: `${best.solved} of ${TASKS.length} tasks` })}</small></span>
          {best.pass && <button type="button" className="btn ghost" onClick={onShowCert}><Icon name="trophy" size={16} />{p({ ar: 'اعرض الشهادة', en: 'View certificate' })}</button>}
        </div>}
        <div className="exi-go">
          <button type="button" className="btn primary exi-start" disabled={avail === false} onClick={onStart}>
            <Icon name="play" size={16} />{best ? p({ ar: 'ابدأ محاولة جديدة', en: 'Start a new attempt' }) : p({ ar: 'ابدأ الاختبار', en: 'Start the exam' })}
          </button>
          {avail === false && <p className="exi-warn" role="status">{p({ ar: 'خادم Ubuntu الحقيقي غير متاح على هذا الموقع الآن، والاختبار يحتاجه.', en: 'The real Ubuntu server is not available on this site right now, and the exam needs it.' })}</p>}
          <small className="exi-dl">{p({ ar: 'أول مرة فقط: يُنزَّل الخادم (نحو 22 ميغابايت).', en: 'First time only: the server downloads (about 22 MB).' })}</small>
        </div>
      </div>
    </section>
  </div>
}

/* ============================== the rack ============================== */
function RackBoard({ solved, res, cur, onPick, compact, strip, label }) {
  const { p } = useT()
  return <div className={'exr' + (compact ? ' compact' : '') + (strip ? ' strip' : '')} role={onPick ? 'navigation' : 'img'} aria-label={label}>
    {DOMAINS.map(D => <div key={D.id} className="exr-row">
      <span className="exr-dom" title={p(D.t)}><Icon name={D.icon} size={14} /><span>{p(strip ? D.s : D.t)}</span></span>
      <span className="exr-leds">
        {TASKS.filter(t => t.domain === D.id).map(t => {
          const st = solved[t.id] ? 'ok' : res[t.id]?.partial ? 'part' : 'off'
          const name = `${p({ ar: 'المهمة', en: 'Task' })} ${numOf(t.id)}: ${p(t.title)} · ${st === 'ok' ? p({ ar: 'محلولة', en: 'solved' }) : st === 'part' ? p({ ar: 'جزئيًا', en: 'partly done' }) : p({ ar: 'لم تُحل', en: 'not solved' })}`
          return onPick
            ? <button key={t.id} type="button" className={'exr-led ' + st + (cur === t.id ? ' cur' : '')} aria-current={cur === t.id ? 'step' : undefined} aria-label={name} title={name} onClick={() => onPick(t.id)}><i /><span className="num">{numOf(t.id)}</span></button>
            : <span key={t.id} className={'exr-led ' + st} aria-hidden><i /></span>
        })}
      </span>
    </div>)}
  </div>
}

/* ============================== running ============================== */
function Runner({ store, run }) {
  const { p, lang } = useT()
  const [stage, setStage] = useState(live?.runId === run.id ? 'ready' : 'boot') // boot | stage | ready | error
  const [res, setRes] = useState({})
  const [checking, setChecking] = useState(false)
  const runRef = useRef(run); runRef.current = run
  useEffect(() => { document.documentElement.classList.add('exam-live'); return () => document.documentElement.classList.remove('exam-live') }, []) // a real exam: Darwish AI steps aside
  const setRun = useCallback(fn => { const ex = store.state.exam || {}; store.set('exam', { ...ex, run: { ...ex.run, ...fn(ex.run) } }) }, [store])
  const exRef = useRef(store); exRef.current = store

  /* prepare the server: fresh machine + stage the whole exam (once per attempt per tab) */
  const prepare = useCallback(async (again) => {
    try {
      setStage('boot')
      const wasUp = linuxStatus().phase === 'ready'
      let emu = await startLinux()
      if (wasUp || again) { await resetLinux(); emu = await startLinux() }
      setStage('stage')
      const st = stageExam(emu.fs9p, runRef.current.ctx)
      send('\x03'); await new Promise(r => setTimeout(r, 200)); send(st.cmd + '\r')
      for (let i = 0; i < 400 && !stageReady(emu.fs9p, st); i++) await new Promise(r => setTimeout(r, 250))
      if (!stageReady(emu.fs9p, st)) throw new Error('setup timeout')
      live = { runId: runRef.current.id, dir: st.dir, minerPid: '' }
      setStage('ready')
      setTimeout(() => termApi().then(m => m.focusTerm()), 120)
    } catch (e) { console.warn('[exam]', e); setStage('error') }
  }, [])
  useEffect(() => { if (stage === 'boot' && live?.runId !== run.id) prepare(false) }, []) // eslint-disable-line
  /* the emulated kernel can (rarely) crash under heavy disk work: notice it and offer a fresh server */
  useEffect(() => {
    const dec = new TextDecoder(); let tail = ''
    return onOutput(a => {
      tail = (tail + dec.decode(a, { stream: true })).slice(-400)
      if (/Kernel panic|BUG: unable to handle|Oops: \d+ \[#/.test(tail)) { tail = ''; setStage(s => (s === 'ready' ? 'crashed' : s)) }
    })
  }, [])

  /* grading: every 3 s and right after each command */
  const grade = useCallback(async () => {
    if (!live || live.runId !== runRef.current.id) return
    let r
    try { const emu = await startLinux(); r = await gradeAll(emu.fs9p, live, runRef.current.ctx) } catch { return }
    setRes(r.res)
    const cur = runRef.current, fresh = TASKS.filter(t => r.res[t.id]?.ok && !cur.solved[t.id])
    if (fresh.length) {
      const s = exRef.current, ex = s.state.exam || {}
      const solved = { ...ex.run.solved }
      fresh.forEach(t => { solved[t.id] = { at: Date.now(), h: ex.run.hints[t.id] || 0 } })
      s.set('exam', { ...ex, run: { ...ex.run, solved } })
      sfx.chime?.()
      toast(fresh.length === 1 ? p({ ar: `تحققت المنصة: المهمة ${numOf(fresh[0].id)} محلولة`, en: `Checked on the server: task ${numOf(fresh[0].id)} solved` }) : p({ ar: `تحققت المنصة: ${fresh.length} مهام محلولة`, en: `Checked on the server: ${fresh.length} tasks solved` }))
    }
  }, [p])
  useEffect(() => {
    if (stage !== 'ready') return
    grade(); const iv = setInterval(grade, 3000)
    let off = () => {}
    termApi().then(m => { off = m.onCommand(() => { setTimeout(grade, 700); setTimeout(grade, 3200) }) })
    return () => { clearInterval(iv); off() }
  }, [stage, grade])
  const checkNow = async () => { setChecking(true); await grade(); setTimeout(() => setChecking(false), 500) }

  /* time */
  const endAt = run.startedAt + EXAM.minutes * 60000
  const finish = useCallback(() => {
    const s = exRef.current, ex = s.state.exam || {}, R = ex.run
    if (!R) return
    const sc = score(R.solved)
    const at = new Date().toISOString()
    const id = 'USX-' + (parseInt(R.id, 36) % 1e8).toString(36).toUpperCase().padStart(6, '0') + '-' + sc.pct
    const result = { pct: sc.pct, pass: sc.pass, solved: sc.solved, dom: sc.dom.map(d => ({ id: d.id, pct: d.pct, solved: d.solved, n: d.n })), solvedIds: Object.keys(R.solved), hints: Object.values(R.hints || {}).reduce((a, x) => a + x, 0), secs: Math.round((Math.min(Date.now(), R.startedAt + EXAM.minutes * 60000) - R.startedAt) / 1000), at, id }
    const best = !ex.best || result.pct >= ex.best.pct ? result : ex.best
    live = null
    s.set('exam', { ...ex, run: null, last: result, best, showLast: true, attempts: (ex.attempts || 0) + 1 })
    sfx.latch?.()
  }, [])

  const cur = TASKS.find(t => t.id === run.cur) || TASKS[0]
  const i = TASKS.indexOf(cur)
  const go = id => { setRun(() => ({ cur: id })); sfx.ping?.() }
  const takeHint = () => {
    const n = run.hints[cur.id] || 0; if (n >= 3) return
    setRun(r => ({ hints: { ...r.hints, [cur.id]: n + 1 } }))
  }
  const sc = score(run.solved)
  const nSolved = Object.keys(run.solved).length

  return <div className="view exam-view exam-run" data-stage={stage}>
    <header className="exb" aria-label={p({ ar: 'شريط الاختبار', en: 'Exam bar' })}>
      <span className="exb-title"><Icon name="trophy" size={16} /><b>{p({ ar: 'الاختبار النهائي', en: 'Final exam' })}</b></span>
      <Clock endAt={endAt} onEnd={finish} p={p} />
      <span className="exb-stat" title={p({ ar: 'المهام المحلولة', en: 'Tasks solved' })}><Icon name="check-circle" size={15} /><b className="num" dir="ltr">{nSolved}/{TASKS.length}</b></span>
      <span className="exb-stat" title={p({ ar: 'درجتك الآن', en: 'Your score now' })}><Icon name="report" size={15} /><b className="num" dir="ltr">{sc.pct}%</b></span>
      <span className="exb-sp" />
      <TasksMenu solved={run.solved} res={res} cur={cur.id} onPick={go} n={nSolved} p={p} />
      <ServerMenu onReset={() => prepare(true)} p={p} disabled={stage !== 'ready'} />
      <FinishButton onFinish={finish} n={nSolved} pct={sc.pct} p={p} />
    </header>

    <RackBoard solved={run.solved} res={res} cur={cur.id} onPick={go} strip label={p({ ar: 'كل المهام', en: 'All tasks' })} />
    <div className="exm">
      <section className="exq" aria-label={p({ ar: 'المهمة', en: 'Task' })}>
        <TaskCard key={cur.id} t={cur} i={i} run={run} res={res[cur.id]} onHint={takeHint} stage={stage} p={p} lang={lang} checking={checking} onCheck={checkNow} />
        <nav className="exq-nav" aria-label={p({ ar: 'التنقل بين المهام', en: 'Task navigation' })}>
          <button type="button" className="btn ghost" disabled={i === 0} onClick={() => go(TASKS[i - 1].id)}><Icon name="chevron" size={16} className="flip-prev" />{p({ ar: 'السابقة', en: 'Previous' })}</button>
          <span className="exq-pos num" dir="ltr">{i + 1} / {TASKS.length}</span>
          <button type="button" className={'btn ' + (run.solved[cur.id] ? 'primary' : 'ghost')} disabled={i === TASKS.length - 1} onClick={() => go(TASKS[i + 1].id)}>{p({ ar: 'التالية', en: 'Next' })}<Icon name="chevron" size={16} className="flip-next" /></button>
        </nav>
      </section>

      <section className="ext" aria-label={p({ ar: 'طرفية Ubuntu الحقيقية', en: 'Real Ubuntu terminal' })}>
        <div className="ext-bar">
          <span className="ext-dots" aria-hidden><i /><i /><i /></span>
          <span className="ext-host" dir="ltr">ahmed@testserv · Ubuntu 22.04</span>
          <span className={'ext-live'} data-s={stage}><i />{stage === 'ready' ? p({ ar: 'المنصة تراقب الخادم', en: 'Watching the server' }) : stage === 'error' || stage === 'crashed' ? p({ ar: 'الخادم متوقف', en: 'Server stopped' }) : p({ ar: 'جارٍ التجهيز', en: 'Preparing' })}</span>
        </div>
        <div className="ext-body">
          <Suspense fallback={null}><RealTerm /></Suspense>
          {stage !== 'ready' && <div className="ext-prep" role="status">
            {stage === 'crashed'
              ? <><b>{p({ ar: 'توقف خادم Ubuntu فجأة', en: 'The Ubuntu server stopped' })}</b><small>{p({ ar: 'حدث عطل في المحاكي داخل المتصفح، وليس بسبب ما كتبته. المهام التي حللتها محفوظة، والمؤقت مستمر.', en: 'The in-browser emulator hit a fault; it is not something you typed. Your solved tasks are kept and the clock keeps running.' })}</small><button type="button" className="btn primary" onClick={() => prepare(true)}><Icon name="refresh" size={16} />{p({ ar: 'شغّل خادمًا جديدًا', en: 'Start a new server' })}</button></>
              : stage === 'error'
              ? <><b>{p({ ar: 'تعذّر تجهيز خادم الاختبار', en: 'Could not prepare the exam server' })}</b><small>{p({ ar: 'تحقق من الاتصال ثم أعد المحاولة. لا تضيع المهام التي حللتها.', en: 'Check your connection and try again. Solved tasks are kept.' })}</small><button type="button" className="btn primary" onClick={() => prepare(true)}><Icon name="refresh" size={16} />{p({ ar: 'أعد المحاولة', en: 'Try again' })}</button></>
              : <><span className="ext-spin" aria-hidden /><b>{stage === 'boot' ? p({ ar: 'جارٍ تشغيل خادم نظيف…', en: 'Starting a clean server…' }) : p({ ar: 'جارٍ تجهيز مهام الاختبار على الخادم…', en: 'Setting up the exam on the server…' })}</b><small>{p({ ar: 'نحو 20 ثانية: ننشئ المستخدمين والأقراص والأعطال الحقيقية.', en: 'About 20 seconds: creating the users, disks and real faults.' })}</small></>}
          </div>}
        </div>
      </section>
    </div>
  </div>
}

function Clock({ endAt, onEnd, p }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv) }, [])
  const left = (endAt - now) / 1000
  useEffect(() => { if (left <= 0) onEnd() }, [left <= 0]) // eslint-disable-line
  return <span className={'exb-clock' + (left < 600 ? ' low' : '')} role="timer" aria-label={p({ ar: 'الوقت المتبقي', en: 'Time left' })}>
    <Icon name="clock" size={15} /><b className="num" dir="ltr">{mmss(left)}</b>
  </span>
}

function TasksMenu({ solved, res, cur, onPick, n, p }) {
  return <JellyPopover width={360} side="center" label={p({ ar: 'كل المهام', en: 'All tasks' })} className="exb-pop exb-tasks-pop"
    trigger={({ ref, toggle, props }) => <button ref={ref} type="button" className="btn ghost exb-btn exb-tasks" onClick={toggle} {...props}><Icon name="rack" size={16} /><span>{p({ ar: 'المهام', en: 'Tasks' })}</span></button>}>
    <TasksBody solved={solved} res={res} cur={cur} onPick={onPick} n={n} p={p} />
  </JellyPopover>
}
function TasksBody({ solved, res, cur, onPick, n, p }) {
  const { close } = useJelly()
  return <div className="exp-body">
    <b className="exp-h">{p({ ar: 'كل المهام', en: 'All tasks' })} <small className="num" dir="ltr">{n}/{TASKS.length}</small></b>
    <RackBoard solved={solved} res={res} cur={cur} onPick={id => { close(); onPick(id) }} label={p({ ar: 'كل المهام', en: 'All tasks' })} />
  </div>
}

function ServerMenu({ onReset, p, disabled }) {
  return <JellyPopover width={320} side="bottom" align="end" label={p({ ar: 'الخادم', en: 'Server' })} className="exb-pop"
    trigger={({ ref, toggle, props }) => <button ref={ref} type="button" className="btn ghost exb-btn" onClick={toggle} disabled={disabled} {...props}><Icon name="server" size={16} /><span>{p({ ar: 'الخادم', en: 'Server' })}</span></button>}>
    <ResetBody onReset={onReset} p={p} />
  </JellyPopover>
}
function ResetBody({ onReset, p }) {
  const { close } = useJelly()
  return <div className="exp-body">
    <b className="exp-h">{p({ ar: 'أعد تجهيز الخادم', en: 'Prepare the server again' })}</b>
    <p className="exp-t">{p({ ar: 'استخدمه إذا تعطّل الخادم بالكامل (مثل خطأ في sudoers). يبدأ خادم نظيف بكل المهام من جديد.', en: 'Use it if the server is fully broken (like a sudoers mistake). A clean server starts with every task again.' })}</p>
    <ul className="exp-list">
      <li><Icon name="check" size={14} />{p({ ar: 'المهام المحلولة تبقى محسوبة.', en: 'Solved tasks stay counted.' })}</li>
      <li><Icon name="close" size={14} />{p({ ar: 'ما بدأته ولم يكتمل يضيع.', en: 'Unfinished work is lost.' })}</li>
      <li><Icon name="clock" size={14} />{p({ ar: 'المؤقت لا يتوقف.', en: 'The clock keeps running.' })}</li>
    </ul>
    <div className="exp-row">
      <button type="button" className="btn ghost" onClick={close}>{p({ ar: 'إلغاء', en: 'Cancel' })}</button>
      <button type="button" className="btn primary" onClick={() => { close(); onReset() }}><Icon name="refresh" size={16} />{p({ ar: 'خادم جديد', en: 'New server' })}</button>
    </div>
  </div>
}

function FinishButton({ onFinish, n, pct, p }) {
  return <JellyPopover width={340} side="bottom" align="end" label={p({ ar: 'تسليم الاختبار', en: 'Submit the exam' })} className="exb-pop"
    trigger={({ ref, toggle, props }) => <button ref={ref} type="button" className="btn primary exb-btn" onClick={toggle} {...props}><Icon name="flag" size={16} /><span>{p({ ar: 'تسليم', en: 'Submit' })}</span></button>}>
    <FinishBody onFinish={onFinish} n={n} pct={pct} p={p} />
  </JellyPopover>
}
function FinishBody({ onFinish, n, pct, p }) {
  const { close } = useJelly()
  const left = TASKS.length - n
  return <div className="exp-body">
    <b className="exp-h">{p({ ar: 'تسليم الاختبار الآن؟', en: 'Submit the exam now?' })}</b>
    <div className="exp-score"><span className="num" dir="ltr">{pct}%</span><small>{p({ ar: `${n} محلولة، ${left} لم تُحل`, en: `${n} solved, ${left} not solved` })}</small></div>
    <p className="exp-t">{pct >= EXAM.pass ? p({ ar: 'درجتك الآن تكفي للنجاح.', en: 'Your score is enough to pass.' }) : p({ ar: `تحتاج ${EXAM.pass}% للنجاح. ما زال لديك وقت.`, en: `You need ${EXAM.pass}% to pass. You still have time.` })}</p>
    <div className="exp-row">
      <button type="button" className="btn ghost" onClick={close}>{p({ ar: 'أكمل الحل', en: 'Keep going' })}</button>
      <button type="button" className="btn primary" onClick={() => { close(); onFinish() }}><Icon name="flag" size={16} />{p({ ar: 'سلّم الآن', en: 'Submit now' })}</button>
    </div>
  </div>
}

function TaskCard({ t, i, run, res, onHint, stage, p, checking, onCheck }) {
  const D = DOMAINS.find(d => d.id === t.domain)
  const solved = !!run.solved[t.id]
  const n = run.hints[t.id] || 0
  const card = useRef(null)
  useLayoutEffect(() => {
    if (!card.current || reduce()) return
    gsap.fromTo(card.current, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' })
  }, [])
  const prevOk = useRef(solved)
  useEffect(() => {
    if (solved && !prevOk.current && card.current && !reduce()) gsap.fromTo(card.current.querySelector('.exq-state'), { scale: 0.92 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' })
    prevOk.current = solved
  }, [solved])
  const type = cmd => termApi().then(m => m.typeText(cmd))
  const credit = Math.max(25, 100 - 25 * (solved ? run.solved[t.id].h || 0 : n))
  return <article ref={card} className={'exq-card' + (solved ? ' solved' : '')}>
    <header className="exq-h">
      <span className="exq-dom"><Icon name={D.icon} size={15} />{p(D.t)}</span>
      <span className="exq-src" dir="ltr">{t.src}</span>
    </header>
    <h2 className="exq-title"><span className="exq-n num">{i + 1}</span>{p(t.title)}</h2>
    <div className="exq-task">{group(rich(p(t.task)))}</div>

    <div className={'exq-state ' + (solved ? 'ok' : res?.partial ? 'part' : 'wait')} role="status" aria-live="polite">
      <span className="exq-state-ic"><Icon name={solved ? 'check' : res?.partial ? 'info' : 'server'} size={16} /></span>
      <span className="exq-state-t">
        <b>{solved ? p({ ar: 'محلولة: تحققت المنصة من الخادم', en: 'Solved: verified on the server' }) : res?.partial ? p({ ar: 'تقدّم جزئي', en: 'Partly done' }) : stage === 'ready' ? p({ ar: 'لم تُحل بعد', en: 'Not solved yet' }) : p({ ar: 'ينتظر الخادم', en: 'Waiting for the server' })}</b>
        {!solved && res?.partial && <small>{p(res.partial)}</small>}
        {!solved && !res?.partial && stage === 'ready' && <small>{p({ ar: 'نفّذ المهمة في الطرفية. الفحص تلقائي بعد كل أمر.', en: 'Do it in the terminal. It is checked after every command.' })}</small>}
      </span>
      {!solved && stage === 'ready' && <button type="button" className="btn ghost exq-check" onClick={onCheck} disabled={checking} aria-busy={checking}><Icon name="refresh" size={15} />{p({ ar: 'افحص الآن', en: 'Check now' })}</button>}
    </div>

    <div className="exq-hints">
      <div className="exq-hints-h">
        <b>{p({ ar: 'التلميحات', en: 'Hints' })}</b>
        <span className="exq-credit">{p({ ar: 'درجة المهمة', en: 'Task credit' })} <b className="num" dir="ltr">{solved || n ? credit : 100}%</b></span>
      </div>
      {Array.from({ length: solved ? 3 : n }).map((_, k) => { const h = t.hints[k]; return <div key={k} className="exq-hint">
        <span className="exq-hint-n num">{k + 1}</span>
        <div className="exq-hint-b">
          <p>{inline(p(h))}</p>
          {h.cmd && <div className="exq-cmd"><code dir="ltr">{h.cmd}</code><button type="button" className="exq-type" onClick={() => type(h.cmd)} disabled={stage !== 'ready'} aria-label={p({ ar: 'اكتب الأمر في الطرفية', en: 'Type the command in the terminal' })}><Icon name="terminal" size={14} />{p({ ar: 'اكتب في الطرفية', en: 'Type it' })}</button></div>}
        </div>
      </div> })}
      {!solved && n < 3 && <button type="button" className="btn ghost exq-hint-btn" onClick={onHint}>
        <Icon name="bulb" size={16} />{n === 2 ? p({ ar: 'اعرض الحل (التلميح 3)', en: 'Show the solution (hint 3)' }) : p({ ar: `خذ التلميح ${n + 1}`, en: `Take hint ${n + 1}` })}<span className="exq-cost num" dir="ltr">−25%</span>
      </button>}
      {solved && <p className="exq-free">{p({ ar: 'بعد الحل تظهر كل التلميحات مجانًا لتتعلم طرقًا أخرى.', en: 'After solving, all hints are free so you can learn other ways.' })}</p>}
    </div>
  </article>
}

/* ============================== result + certificate ============================== */
function Result({ data, r, onAgain }) {
  const { p, lang } = useT()
  const a = useAccount()
  const name = a.profile?.name || p(data.hub.owner?.name || { ar: 'المتعلّم', en: 'Learner' })
  const root = useRef(null)
  useLayoutEffect(() => {
    if (!root.current || reduce()) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.exc-sheet', { rotationX: 18, y: 30, opacity: 0, transformPerspective: 1000 }, { rotationX: 0, y: 0, opacity: 1, duration: 1, ease: 'expo.out' })
      gsap.from('.exc-seal', { scale: 0, rotation: -120, duration: 1, delay: 0.4, ease: 'back.out(1.8)' })
      gsap.from('.exs-bar i', { scaleX: 0, duration: 0.9, delay: 0.3, ease: 'power3.out', stagger: 0.06, transformOrigin: 'inline-start' })
    }, root)
    return () => ctx.revert()
  }, [])
  const date = new Date(r.at).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const weak = r.dom.filter(d => d.pct < 70).map(d => DOMAINS.find(x => x.id === d.id))
  return <div className="view exam-view exam-result" ref={root}>
    <section className={'exs-head' + (r.pass ? ' pass' : '')}>
      <div className="exs-score"><span className="num" dir="ltr">{r.pct}%</span><small>{p({ ar: `النجاح من ${EXAM.pass}%`, en: `Pass mark ${EXAM.pass}%` })}</small></div>
      <div className="exs-txt">
        <h1 className="exi-title">{r.pass ? p({ ar: 'نجحت في الاختبار النهائي', en: 'You passed the final exam' }) : p({ ar: 'لم تصل إلى درجة النجاح هذه المرة', en: 'Not a pass this time' })}</h1>
        <p className="exi-lead">{p({ ar: `حللت ${r.solved} من ${TASKS.length} مهام في ${Math.round(r.secs / 60)} دقيقة، واستخدمت ${r.hints} تلميحات.`, en: `You solved ${r.solved} of ${TASKS.length} tasks in ${Math.round(r.secs / 60)} minutes, with ${r.hints} hints.` })}</p>
        <div className="exs-actions">
          {r.pass && <button type="button" className="btn primary" onClick={() => window.print()}><Icon name="print" size={16} />{p({ ar: 'اطبع الشهادة أو احفظها', en: 'Print or save the certificate' })}</button>}
          <button type="button" className="btn ghost" onClick={onAgain}><Icon name="refresh" size={16} />{p({ ar: 'محاولة جديدة', en: 'New attempt' })}</button>
        </div>
      </div>
    </section>

    <section className="exs-doms" aria-label={p({ ar: 'الدرجة حسب المحور', en: 'Score by domain' })}>
      {r.dom.map(d => { const D = DOMAINS.find(x => x.id === d.id); return <div key={d.id} className={'exs-dom' + (d.pct >= 70 ? ' ok' : '')}>
        <span className="exs-dom-t"><Icon name={D.icon} size={16} />{p(D.t)}</span>
        <span className="exs-bar" role="img" aria-label={`${d.pct}%`}><i style={{ transform: `scaleX(${d.pct / 100})` }} /></span>
        <span className="exs-dom-n num" dir="ltr">{d.solved}/{d.n} · {d.pct}%</span>
      </div> })}
      {weak.length > 0 && <p className="exs-weak"><Icon name="bulb" size={16} />{p({ ar: 'راجع قبل المحاولة القادمة: ', en: 'Review before the next attempt: ' })}{weak.map(D => p(D.t)).join(p({ ar: '، ', en: ', ' }))}</p>}
    </section>

    {r.pass && <section className="exc-wrap">
      <div className="exc-sheet" aria-label={p({ ar: 'الشهادة', en: 'Certificate' })}>
        <div className="exc-frame">
          <div className="exc-top">
            <span className="exc-kicker">{p({ ar: 'شهادة اجتياز اختبار عملي', en: 'Certificate of a hands-on exam' })}</span>
            <span className="exc-id" dir="ltr">{r.id}</span>
          </div>
          <p className="exc-line">{p({ ar: 'تشهد منصة مسار التعلّم بأن', en: 'The learning hub certifies that' })}</p>
          <h2 className="exc-name">{name}</h2>
          <p className="exc-line">{p({ ar: 'اجتاز الاختبار العملي النهائي على خادم Ubuntu 22.04 حقيقي في', en: 'passed the final hands-on exam on a real Ubuntu 22.04 server in' })}</p>
          <h3 className="exc-path">{p({ ar: 'إدارة خوادم Ubuntu Linux', en: 'Ubuntu Linux Server Administration' })}</h3>
          <div className="exc-rack" aria-hidden>{r.dom.map(d => <span key={d.id} className="exc-u"><i style={{ '--v': d.pct / 100 }} /></span>)}</div>
          <div className="exc-meta">
            <span><small>{p({ ar: 'الدرجة', en: 'Score' })}</small><b className="num" dir="ltr">{r.pct}%</b></span>
            <span><small>{p({ ar: 'المهام', en: 'Tasks' })}</small><b className="num" dir="ltr">{r.solved}/{TASKS.length}</b></span>
            <span><small>{p({ ar: 'التاريخ', en: 'Date' })}</small><b>{date}</b></span>
          </div>
          <p className="exc-basis">{p({ ar: 'المحاور مبنية على LFCS و LPIC-1 و CompTIA Linux+ ووثائق Ubuntu Server.', en: 'Domains based on LFCS, LPIC-1, CompTIA Linux+ and the Ubuntu Server docs.' })}</p>
          <span className="exc-seal" aria-hidden><Icon name="check" size={30} accent="none" /></span>
        </div>
      </div>
    </section>}
  </div>
}
