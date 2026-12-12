/* Course Studio · automatic import from Udemy through the Chrome extension.
 * States: no extension → install guide · Udemy signed out → sign-in · library of your Udemy courses → live import. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { reduce } from '../../lib/motion.js'
import { Icon } from '../../icons/index.jsx'
import { CopyBtn, toast } from '../ui.jsx'
import { LiquidButton, droplets } from '../liquid/Liquid.jsx'
import { useImport, refresh, loadCourses, loginUdemy, startImport, cancelImport, closeJob, eta, courseKey, translateCourse } from '../../lib/importer.js'
import { canTranslate } from '../../lib/translate.js'
import { sfx } from '../../lib/sfx.js'

const BASE = import.meta.env.BASE_URL || './'
export const fmtEta = (s, p) => s == null ? '…' : s < 50 ? p({ ar: 'أقل من دقيقة', en: 'under a minute' }) : s < 3600 ? p({ ar: `حوالي ${Math.ceil(s / 60)} د`, en: `about ${Math.ceil(s / 60)} min` }) : p({ ar: `حوالي ${(s / 3600).toFixed(1)} ساعة`, en: `about ${(s / 3600).toFixed(1)} h` })

export default function AutoImport({ store }) {
  const S = useImport()
  if (S.job && S.job.phase !== 'done') return <LiveImport job={S.job} store={store} />
  if (!S.ext) return <InstallGuide />
  if (!S.udemy) return <Waiting />
  if (!S.udemy.loggedIn) return <UdemyLogin unsure={S.udemy.unsure} />
  return <Library S={S} store={store} />
}

/* ------------------------------------------------------------------ 1. install the extension */
function InstallGuide() {
  const { p } = useT()
  const ref = useRef()
  useLayoutEffect(() => { if (reduce() || !ref.current) return; const c = gsap.context(() => gsap.from('.aim-step', { y: 18, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'back.out(1.6)', clearProps: 'all' }), ref); return () => c.revert() }, [])
  const steps = [
    { ic: 'download', t: p({ ar: 'نزّل الإضافة', en: 'Download the extension' }), d: p({ ar: 'ملف zip صغير.', en: 'A small zip file.' }), act: <a className="btn sm lime" href={BASE + 'learning-hub-importer.zip'} download><Icon name="download" size={16} />{p({ ar: 'نزّل', en: 'Download' })}</a> },
    { ic: 'folder', t: p({ ar: 'فك الضغط', en: 'Unzip it' }), d: p({ ar: 'كليك يمين على الملف ← Extract All.', en: 'Right-click the file → Extract All.' }) },
    { ic: 'external', t: p({ ar: 'افتح صفحة الإضافات', en: 'Open the extensions page' }), d: p({ ar: 'انسخ العنوان ده والصقه في شريط العنوان في Chrome.', en: 'Copy this address and paste it in Chrome’s address bar.' }), act: <CopyBtn text="chrome://extensions" label="chrome://extensions" /> },
    { ic: 'gear', t: p({ ar: 'شغّل Developer mode', en: 'Turn on Developer mode' }), d: p({ ar: 'المفتاح فوق على اليمين.', en: 'The switch at the top right.' }) },
    { ic: 'plus', t: p({ ar: 'دوس Load unpacked', en: 'Click Load unpacked' }), d: p({ ar: 'واختار الفولدر اللي فكيته.', en: 'And pick the unzipped folder.' }) },
    { ic: 'sparkle', t: p({ ar: 'خلاص!', en: 'Done!' }), d: p({ ar: 'الصفحة دي هتحس بالإضافة لوحدها.', en: 'This page notices the extension by itself.' }) }
  ]
  return <section ref={ref} className="card aim aim-install">
    <div className="aim-hero">
      <ExtArt />
      <div className="stack" style={{ gap: 6 }}>
        <span className="eyebrow">{p({ ar: 'الطريقة الأوتوماتيك', en: 'The automatic way' })}</span>
        <h2 className="h2">{p({ ar: 'ركّب إضافة Chrome مرة واحدة', en: 'Install the Chrome extension once' })}</h2>
        <ul className="aim-why">
          <li><Icon name="check" size={14} />{p({ ar: 'تشوف كل كورساتك على Udemy هنا.', en: 'See all your Udemy courses here.' })}</li>
          <li><Icon name="check" size={14} />{p({ ar: 'ضغطة واحدة: المنصة تقرا كل المحاضرات.', en: 'One click: the hub reads every lecture.' })}</li>
          <li><Icon name="check" size={14} />{p({ ar: 'الدروس بتتكتب قدامك وانت بتتفرج.', en: 'Lessons get written while you watch.' })}</li>
          <li><Icon name="lock" size={14} />{p({ ar: 'مبتاخدش الباسورد بتاعك خالص.', en: 'Never asks for your password.' })}</li>
        </ul>
      </div>
    </div>
    <ol className="aim-steps">{steps.map((s, i) => <li key={i} className="aim-step">
      <span className="aim-step-n num">{i + 1}</span>
      <span className="aim-step-ic"><Icon name={s.ic} size={20} /></span>
      <span className="stack" style={{ gap: 2, minWidth: 0 }}><b>{s.t}</b><small className="muted">{s.d}</small></span>
      {s.act && <span className="aim-step-act">{s.act}</span>}
    </li>)}</ol>
    <p className="aim-listen"><i className="aim-dot" />{p({ ar: 'مستنيين الإضافة… أول ما تركّبها هتظهرلك كورساتك هنا.', en: 'Waiting for the extension… your courses appear here once it is installed.' })}</p>
    <p className="muted aim-small">{p({ ar: 'محتاج Chrome على الكمبيوتر (مش الموبايل).', en: 'Needs Chrome on a computer (not a phone).' })}</p>
  </section>
}

/** Little scene: Udemy window → glass tube → hub, used on the install card. */
function ExtArt() {
  return <svg className="aim-art" viewBox="0 0 220 120" aria-hidden>
    <defs><linearGradient id="aimTube" x1="0" x2="1"><stop offset="0" stopColor="var(--lime)" stopOpacity=".15" /><stop offset=".5" stopColor="var(--lime)" stopOpacity=".55" /><stop offset="1" stopColor="var(--lime)" stopOpacity=".15" /></linearGradient></defs>
    <g><rect x="8" y="22" width="70" height="56" rx="10" fill="var(--glass-bg-3)" stroke="var(--line)" /><rect x="8" y="22" width="70" height="12" rx="6" fill="var(--line-soft)" /><circle cx="16" cy="28" r="2" fill="var(--muted)" /><circle cx="23" cy="28" r="2" fill="var(--muted)" />
      <rect x="18" y="42" width="34" height="5" rx="2.5" fill="var(--muted)" opacity=".5" /><rect x="18" y="52" width="48" height="5" rx="2.5" fill="var(--muted)" opacity=".35" /><rect x="18" y="62" width="26" height="5" rx="2.5" fill="var(--muted)" opacity=".35" /></g>
    <g><rect x="78" y="45" width="64" height="12" rx="6" fill="url(#aimTube)" /><circle className="aim-art-drop d1" cx="88" cy="51" r="3.5" fill="var(--lime)" /><circle className="aim-art-drop d2" cx="88" cy="51" r="3" fill="var(--lime)" /><circle className="aim-art-drop d3" cx="88" cy="51" r="2.5" fill="var(--lime)" /></g>
    <g><circle cx="176" cy="51" r="34" fill="var(--night)" /><circle cx="176" cy="51" r="34" fill="none" stroke="var(--lime)" strokeOpacity=".5" /><path d="M176 33l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="var(--lime)" /><circle cx="192" cy="68" r="4" fill="var(--lime)" opacity=".7" /></g>
    <g><rect x="12" y="92" width="196" height="16" rx="8" fill="var(--glass-bg-3)" /><rect className="aim-art-bar" x="12" y="92" width="120" height="16" rx="8" fill="var(--lime)" opacity=".8" /></g>
  </svg>
}

function Waiting() {
  const { p } = useT()
  useEffect(() => { refresh(); const t = setTimeout(() => refresh(), 2500); return () => clearTimeout(t) }, [])
  return <section className="card aim aim-center"><i className="st-spin" /><b>{p({ ar: 'بنكلّم الإضافة…', en: 'Talking to the extension…' })}</b></section>
}

/* ------------------------------------------------------------------ 2. sign in to Udemy */
function UdemyLogin({ unsure }) {
  const { p } = useT()
  const [asked, setAsked] = useState(false)
  return <section className="card aim aim-login">
    <span className="aim-login-ic"><Icon name="user" size={30} /></span>
    <div className="stack" style={{ gap: 6 }}>
      <h2 className="h2">{unsure ? p({ ar: 'محتاجين نتأكد إنك عامل login على Udemy', en: 'Let’s check you are signed in to Udemy' }) : p({ ar: 'اعمل login على Udemy الأول', en: 'Sign in to Udemy first' })}</h2>
      <ul className="aim-why">
        <li><Icon name="check" size={14} />{p({ ar: 'هتتفتح صفحة Udemy في تاب جديد.', en: 'Udemy opens in a new tab.' })}</li>
        <li><Icon name="check" size={14} />{p({ ar: 'سجّل دخول عادي هناك.', en: 'Sign in there as usual.' })}</li>
        <li><Icon name="check" size={14} />{p({ ar: 'هنرجعك هنا لوحدنا ونكمّل.', en: 'We bring you back here and carry on.' })}</li>
      </ul>
      <div className="row">
        {unsure && <LiquidButton color="lime" icon="check" label={p({ ar: 'أنا عامل login، اتأكد', en: 'I am signed in, check' })} onAction={() => refresh(true)} revert={2500} />}
        <LiquidButton color={unsure ? 'info' : 'lime'} icon="external" label={p({ ar: 'افتح Udemy وسجّل', en: 'Open Udemy and sign in' })} onAction={() => { loginUdemy(); setAsked(true) }} revert={2500} />
      </div>
      {asked && <p className="aim-listen"><i className="aim-dot" />{p({ ar: 'مستنيينك تسجّل… هنكمّل لوحدنا.', en: 'Waiting for you to sign in… we continue by ourselves.' })}</p>}
    </div>
  </section>
}

/* ------------------------------------------------------------------ 3. your Udemy library */
function Library({ S, store }) {
  const { p } = useT()
  const ref = useRef()
  useEffect(() => { if (!S.courses && !S.loadingCourses) loadCourses() }, [])
  useLayoutEffect(() => { if (reduce() || !ref.current || !S.courses) return; const c = gsap.context(() => gsap.from('.aim-cc', { y: 26, opacity: 0, scale: 0.94, duration: 0.7, stagger: 0.05, ease: 'back.out(1.5)', clearProps: 'all' }), ref); return () => c.revert() }, [S.courses])
  const mine = store.state.custom || {}
  const go = (c, el) => {
    if (el && !reduce()) gsap.timeline().to(el, { scaleX: 1.05, scaleY: 0.93, duration: 0.14, ease: 'power2.out' }).to(el, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' })
    sfx.whoosh(); setTimeout(() => startImport(c), 180)
  }
  return <section ref={ref} className="card aim aim-lib">
    <div className="sec-h">
      <h2 className="h2"><Icon name="sparkle" />{p({ ar: 'كورساتك على Udemy', en: 'Your Udemy courses' })}</h2>
      <span className="chip ok"><i className="aim-dot on" />{S.udemy.name}</span>
    </div>
    {S.job?.phase === 'done' && <div className="aim-resume ok">
      <span className="aim-res-ic"><Icon name="check" size={18} /></span>
      <span className="stack" style={{ gap: 0, flex: 1, minWidth: 0 }}><b dir="auto">{S.job.titleAr || S.job.title}</b><small className="muted">{p({ ar: `أصبح جاهزًا: ${S.job.written} درسًا`, en: `Ready: ${S.job.written} lessons` })}</small></span>
      <LiquidButton size="sm" color="lime" icon="play" label={p({ ar: 'افتح المقرر', en: 'Open the course' })} onAction={() => { location.hash = '#course-' + courseKey(S.job.courseId) }} />
      <button type="button" className="ibtn round" aria-label={p({ ar: 'إغلاق', en: 'Close' })} onClick={closeJob}><Icon name="close" size={16} /></button>
    </div>}
    {S.trJob && !S.trJob.error && <div className="aim-resume">
      <i className="st-spin" /><span className="stack" style={{ gap: 0, flex: 1 }}><b>{p({ ar: 'جارٍ الترجمة إلى العربية…', en: 'Translating to Arabic…' })}</b><small className="muted num">{S.trJob.done} / {S.trJob.total}</small></span>
      <span className="aim-cc-prog" style={{ '--p': S.trJob.total ? S.trJob.done / S.trJob.total : 0, width: 120 }}><i /></span>
    </div>}
    {S.resume && <div className="aim-resume">
      <Icon name="refresh" size={18} /><span className="stack" style={{ gap: 0, flex: 1, minWidth: 0 }}><b dir="auto">{S.resume.title}</b><small className="muted">{p({ ar: `وقف عند ${S.resume.written} من ${S.resume.total}`, en: `Stopped at ${S.resume.written} of ${S.resume.total}` })}</small></span>
      <LiquidButton size="sm" color="lime" icon="play" label={p({ ar: 'كمّل', en: 'Resume' })} onAction={() => startImport(S.resume)} />
    </div>}
    {!S.courses ? <div className="aim-cgrid">{[0, 1, 2, 3].map(i => <div key={i} className="aim-cc skel" />)}</div>
      : !S.courses.length ? <p className="muted">{p({ ar: 'مفيش كورسات في حسابك على Udemy.', en: 'No courses in your Udemy account.' })}</p>
      : <div className="aim-cgrid">{S.courses.map(c => {
        const have = mine[courseKey(c.id)]
        const n = have ? (have.written ?? have.lessons ?? 0) : 0, tot = Math.max(have?.total || 0, c.lectures || 0, n)
        const part = have && (have.importing || n < tot)
        return <article key={c.id} className={'aim-cc' + (have ? ' have' : '') + (part ? ' part' : '')}>
          <div className="aim-cc-img">{c.image && <img src={c.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}
            <span className={'aim-cc-badge ' + (have ? (part ? 'part' : 'ok') : 'new')}><Icon name={have ? (part ? 'clock' : 'check') : 'plus'} size={13} />{have ? (part ? p({ ar: `جزئي ${n}/${tot}`, en: `Partial ${n}/${tot}` }) : p({ ar: 'مكتمل في المنصة', en: 'Complete in the hub' })) : p({ ar: 'لم يُسحب بعد', en: 'Not imported yet' })}</span>
            {have && have.lang !== 'ar' && <span className="aim-cc-lang">EN</span>}</div>
          <div className="aim-cc-body">
            <b dir="auto" className="aim-cc-t">{c.title}</b>
            <small className="muted num">{c.lectures} {p({ ar: 'محاضرة', en: 'lectures' })}{c.length ? ' · ' + c.length.replace('total hours', p({ ar: 'ساعة', en: 'h' })) : ''}</small>
            {c.done > 0 && <span className="aim-cc-prog" style={{ '--p': c.done / 100 }}><i /></span>}
          </div>
          <div className="aim-cc-act">
            {have && <a className="btn sm ghost" href={'#course-' + have.id}><Icon name="play" size={14} />{p({ ar: 'افتح', en: 'Open' })}</a>}
            {have && have.lang !== 'ar' && canTranslate() && !part && <button type="button" className="btn sm ghost" disabled={!!S.trJob} onClick={() => translateCourse(have.id)}><Icon name="lang" size={14} />{p({ ar: 'ترجم للعربية', en: 'Translate to Arabic' })}</button>}
            <button type="button" className={'btn sm ' + (have && !part ? 'ghost' : 'lime')} onClick={e => go(c, e.currentTarget.closest('.aim-cc'))}><Icon name={part ? 'play' : have ? 'refresh' : 'sparkle'} size={14} />{part ? p({ ar: 'أكمل السحب', en: 'Finish import' }) : have ? p({ ar: 'حدّث', en: 'Update' }) : p({ ar: 'حوّله إلى مقرر', en: 'Make it a course' })}</button>
          </div>
        </article>
      })}</div>}
    <p className="muted aim-small"><Icon name="info" size={14} />{p({ ar: 'أو افتح أي كورس على Udemy ودوس الزرار الأخضر اللي تحت.', en: 'Or open any course on Udemy and press the green button at the bottom.' })}</p>
  </section>
}

/* ------------------------------------------------------------------ 4. live import (the show) */
const PHASE = {
  connecting: { ar: 'بنوصل لـ Udemy…', en: 'Reaching Udemy…' },
  reading: { ar: 'بنقرا المحاضرات وبنكتب الدروس', en: 'Reading lectures and writing lessons' },
  writing: { ar: 'خلصنا قراية، بنكمّل كتابة', en: 'Read everything, finishing the writing' },
  done: { ar: 'الكورس جاهز', en: 'The course is ready' },
  login: { ar: 'محتاج تعمل login على Udemy', en: 'Sign in to Udemy needed' },
  error: { ar: 'حصلت مشكلة', en: 'Something went wrong' }
}

export function LiveImport({ job: j }) {
  const { p } = useT()
  const root = useRef(), tube = useRef(), ringRef = useRef(), lastRead = useRef(0), lastWrite = useRef(0), recentRef = useRef()
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t) }, [])
  const pct = j.total ? j.written / j.total : 0
  const readPct = j.total ? j.read / j.total : 0
  const done = j.phase === 'done'
  const left = done ? 0 : eta(j)

  // entrance: the panel drops in like a jelly sheet (and comes into view)
  useLayoutEffect(() => {
    root.current?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' })
    if (reduce() || !root.current) return
    const c = gsap.context(() => {
      // inner wrapper only: the page's own Reveal animates (and later reverts) the card itself
      gsap.from(root.current.firstElementChild, { y: 30, scaleY: 0.92, scaleX: 1.03, opacity: 0, filter: 'blur(10px)', duration: 0.9, ease: 'elastic.out(1, 0.7)', clearProps: 'all' })
      gsap.from('.aim-node', { scale: 0.4, opacity: 0, duration: 0.8, stagger: 0.12, delay: 0.2, ease: 'back.out(2)', clearProps: 'all' })
    }, root)
    return () => c.revert()
  }, [])
  // every lecture read sends a droplet down the first tube; every lesson written sends one down the second
  useEffect(() => { const n = j.read - lastRead.current; lastRead.current = j.read; if (n > 0) for (let i = 0; i < Math.min(n, 4); i++) setTimeout(() => drop(tube.current, 'in'), i * 120) }, [j.read])
  useEffect(() => { const n = j.written - lastWrite.current; lastWrite.current = j.written; if (n > 0) { for (let i = 0; i < Math.min(n, 4); i++) setTimeout(() => drop(tube.current, 'out'), i * 140); if (n < 5) sfx.ping() } }, [j.written])
  useLayoutEffect(() => { const el = recentRef.current?.firstElementChild; if (!el || reduce()) return; gsap.from(el, { y: -16, scale: 0.92, opacity: 0, filter: 'blur(6px)', duration: 0.7, ease: 'back.out(1.8)', clearProps: 'all' }) }, [j.recent[0]?.id])
  useEffect(() => { if (done && ringRef.current) { droplets(ringRef.current, '#c6f24d', 8); sfx.chime() } }, [done])

  const cid = courseKey(j.courseId)
  return <section ref={root} className={'card aim aim-live ' + j.phase}><div className="aim-live-in">
    <div className="aim-top">
      <div className="aim-cover" style={{ '--p': pct }}>
        {j.image ? <img src={j.image} alt="" referrerPolicy="no-referrer" /> : <span className="aim-cover-ph"><Icon name="sparkle" size={28} /></span>}
        <span className="aim-liquid"><svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z" /></svg></span>
      </div>
      <div className="stack aim-top-t">
        <span className="aim-phase"><i className={'aim-dot' + (done ? ' on' : ' live')} />{p(PHASE[j.phase] || PHASE.connecting)}</span>
        <h2 className="h2" dir="auto">{p({ ar: j.titleAr || j.title, en: j.title }) || p({ ar: 'مقرر من Udemy', en: 'A Udemy course' })}</h2>
        <div className="row aim-chips">
          {j.by && <span className="chip sm" dir="auto"><Icon name="user" size={13} />{j.by}</span>}
          {!done && j.total > 0 && <span className="chip sm"><Icon name="clock" size={13} />{fmtEta(left, p)}</span>}
          <span className={'chip sm ' + (j.ai ? 'ok' : 'gold')}><Icon name="sparkle" size={13} />{j.ai ? p({ ar: 'شرح كامل بالذكاء الاصطناعي', en: 'Full AI lessons' }) : p({ ar: 'مسودة بدون AI', en: 'Draft without AI' })}</span>
          {!j.ai && <span className={'chip sm ' + (j.tr ? 'ok' : '')}><Icon name="lang" size={13} />{j.tr ? p({ ar: 'ترجمة عربية على جهازك', en: 'Arabic, translated on your device' }) : p({ ar: 'بالإنجليزية', en: 'In English' })}</span>}
        </div>
      </div>
      <div ref={ringRef} className="aim-ring" style={{ '--p': pct, '--r': readPct }} role="img" aria-label={Math.round(pct * 100) + '%'}>
        <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" className="tr" /><circle cx="60" cy="60" r="52" className="rd" pathLength="100" /><circle cx="60" cy="60" r="52" className="wr" pathLength="100" /></svg>
        <b className="num">{Math.round(pct * 100)}<small>%</small></b>
      </div>
    </div>

    <div ref={tube} className="aim-flow" aria-hidden>
      <span className="aim-node udemy"><Icon name="play" size={18} /><small>Udemy</small></span>
      <span className="aim-tube in"><i className="aim-tube-fill" style={{ '--p': readPct }} /></span>
      <span className={'aim-node brain' + (!done && j.read > j.written ? ' busy' : '')}><Icon name="sparkle" size={20} /><small>{j.ai ? 'AI' : p({ ar: 'مسودة', en: 'Draft' })}</small></span>
      <span className="aim-tube out"><i className="aim-tube-fill" style={{ '--p': pct }} /></span>
      <span className={'aim-node hub' + (done ? ' full' : '')}><Icon name="courses" size={18} /><small>{p({ ar: 'المنصة', en: 'Hub' })}</small></span>
    </div>
    <div className="aim-counts">
      <span><b className="num">{j.read}</b>/<span className="num">{j.total || '…'}</span> {p({ ar: 'اتقرت', en: 'read' })}</span>
      <span><b className="num">{j.written}</b>/<span className="num">{j.total || '…'}</span> {p({ ar: 'اتكتبت', en: 'written' })}</span>
    </div>

    {j.phase === 'login' && <div className="aim-alert"><Icon name="user" size={18} /><span>{p({ ar: 'Udemy طلب login. سجّل وهنكمّل لوحدنا.', en: 'Udemy needs a sign-in. Sign in and we continue.' })}</span><LiquidButton size="sm" color="lime" icon="external" label={p({ ar: 'افتح Udemy', en: 'Open Udemy' })} onAction={loginUdemy} revert={2000} /></div>}
    {j.phase === 'error' && <div className="aim-alert warn"><Icon name="warning" size={18} /><span>{j.error === 'noext' ? p({ ar: 'الإضافة مش متركّبة.', en: 'The extension is not installed.' }) : p({ ar: 'الاتصال وقف. اللي اتعمل محفوظ، ودوس "كمّل".', en: 'The connection stopped. Progress is saved; press Resume.' })}</span><LiquidButton size="sm" color="lime" icon="refresh" label={p({ ar: 'كمّل', en: 'Resume' })} onAction={() => startImport({ id: j.courseId, slug: j.slug, title: j.title, image: j.image })} /></div>}

    {j.sections.length > 0 && <div className="aim-grid">
      {j.sections.map((s, si) => {
        const ok = s.lectures.filter(l => /ok|draft|none/.test(l.st)).length
        return <div key={si} className={'aim-sec' + (ok === s.lectures.length ? ' full' : '')}>
          <span className="aim-sec-n num">{si + 1}</span>
          <span className="aim-sec-t" dir="auto" title={s.title}>{p({ ar: s.ar || s.title, en: s.title })}</span>
          <span className="aim-cells">{s.lectures.map((l, li) => <i key={li} className={'aim-cell ' + l.st} title={`${si + 1}.${li + 1} ${l.title}`} />)}</span>
          <span className="aim-sec-c num">{ok}/{s.lectures.length}</span>
        </div>
      })}
      <div className="aim-legend">
        <span><i className="aim-cell read" />{p({ ar: 'اتقرت', en: 'read' })}</span><span><i className="aim-cell busy" />{p({ ar: 'بتتكتب', en: 'writing' })}</span>
        <span><i className="aim-cell ok" />{p({ ar: 'درس جاهز', en: 'lesson ready' })}</span>{j.drafts > 0 && <span><i className="aim-cell draft" />{p({ ar: 'مسودة', en: 'draft' })}</span>}{j.nocap > 0 && <span><i className="aim-cell none" />{p({ ar: 'من غير نص', en: 'no captions' })}</span>}
      </div>
    </div>}

    {j.recent.length > 0 && <div className="aim-recent" ref={recentRef}>
      {j.recent.map(r => <a key={r.id} className="aim-rc" href={`#lesson-${cid}-l-${r.si + 1}-${r.li + 1}`}>
        <span className="aim-rc-n num">{r.si + 1}.{r.li + 1}</span>
        <span className="stack" style={{ gap: 1, minWidth: 0 }}><b dir="auto">{p({ ar: r.ar, en: r.en })}</b>{r.line && <small className="muted" dir="auto">{typeof r.line === 'string' ? r.line : ''}</small>}</span>
        {r.stops > 0 && <span className="chip sm">{r.stops} {p({ ar: 'محطات', en: 'stops' })}</span>}
      </a>)}
    </div>}

    <div className="row aim-actions">
      {j.written > 0 && <LiquidButton color="lime" icon="play" label={done ? p({ ar: 'افتح الكورس', en: 'Open the course' }) : p({ ar: 'افتح اللي جهز', en: 'Open what is ready' })} onAction={() => { location.hash = '#course-' + cid }} />}
      {!done && j.phase !== 'error' && <button type="button" className="btn ghost" onClick={() => { cancelImport(); toast(p({ ar: 'وقفنا. اللي اتعمل محفوظ.', en: 'Stopped. Progress is saved.' })) }}><Icon name="close" size={16} />{p({ ar: 'وقّف', en: 'Stop' })}</button>}
      {(done || j.phase === 'error') && <button type="button" className="btn ghost" onClick={closeJob}>{p({ ar: 'كورس تاني', en: 'Another course' })}</button>}
    </div>
  </div></section>
}

function drop(host, kind) {
  if (!host || reduce() || document.hidden) return
  const t = host.querySelector('.aim-tube.' + kind); if (!t) return
  const d = document.createElement('i'); d.className = 'aim-drop'; t.appendChild(d)
  const w = t.clientWidth, dir = document.dir === 'rtl' ? -1 : 1
  gsap.timeline({ onComplete: () => d.remove() })
    .fromTo(d, { x: 0, scaleX: 0.6, scaleY: 1.2, opacity: 0 }, { x: dir * w * 0.5, scaleX: 1.6, scaleY: 0.75, opacity: 1, duration: 0.45, ease: 'power2.in' })
    .to(d, { x: dir * (w - 6), scaleX: 1, scaleY: 1, duration: 0.4, ease: 'power2.out' })
    .to(d, { opacity: 0, scale: 0.3, duration: 0.18 })
}
