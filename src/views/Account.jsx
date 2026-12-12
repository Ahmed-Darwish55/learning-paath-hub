import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Notice, toast } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Seg from '../components/Seg.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import LockGate from '../components/LockGate.jsx'
import MailSent from '../components/MailSent.jsx'
import { checkEmail } from '../lib/email.js'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { MODE, useAccount, signIn, signOut, magicLink, resendConfirm, updateProfile, pull, resetDemo, knownDevice } from '../lib/cloud.js'
import { IDLE_FLAG, IDLE_CHOICES } from '../components/IdleGuard.jsx'
import { overall } from '../lib/progress.js'

export const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
export function Avatar({ name, hue = 'lime', size = 40 }) { return <span className={'av tone-' + hue} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>{initials(name)}</span> }

export function SyncBadge() {
  const a = useAccount(); const { p } = useT()
  if (!a.user) return null
  const map = { ok: ['ok', 'check', p({ ar: 'متزامن', en: 'Synced' })], pending: ['info', 'clock', p({ ar: 'بيحفظ…', en: 'Saving…' })], pulling: ['info', 'download', p({ ar: 'بيجيب…', en: 'Loading…' })], error: ['bad', 'warning', p({ ar: 'مشكلة في الحفظ', en: 'Sync error' })], idle: ['', 'cloud', p({ ar: 'متوصل', en: 'Connected' })] }
  const [tone, ic, label] = map[a.sync] || map.idle
  return <span className={'chip sm ' + tone} title={a.error || ''}><Icon name={ic} size={13} />{label}</span>
}

export default function Account({ data, store, gate = false, onBusy }) {
  const { p } = useT()
  const a = useAccount()
  const [tab, setTab] = useState(() => (gate && !knownDevice() ? 'up' : 'in'))
  const [idleOut] = useState(() => { try { const v = sessionStorage.getItem(IDLE_FLAG); sessionStorage.removeItem(IDLE_FLAG); return !!v } catch { return false } })
  const [f, setF] = useState({ email: '', password: '', name: '', role: 'learner', team: 'gis-delivery' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k, v) => setF(o => ({ ...o, [k]: v }))
  const demo = MODE === 'demo'
  const [opening, setOpeningRaw] = useState(false) // keep the padlock on screen while it opens
  const setOpening = v => { setOpeningRaw(v); onBusy?.(v) }
  const [gateKey, setGateKey] = useState(0)
  const [sent, setSent] = useState(() => new URLSearchParams(location.search).get('mailsent') || '') // address waiting for confirmation (?mailsent= is the QA hook)
  const [touched, setTouched] = useState(false)
  const [unconfirmed, setUnconfirmed] = useState(false)
  const mailRef = useRef(), nameRef = useRef()
  const ck = checkEmail(f.email)
  const mailMsg = {
    empty: p({ ar: 'اكتب الإيميل الأول.', en: 'Enter your email first.' }),
    space: p({ ar: 'الإيميل مفيهوش مسافات.', en: 'An email has no spaces.' }),
    at: p({ ar: 'ناقص علامة @.', en: 'The @ sign is missing.' }),
    domain: p({ ar: 'كمّل اللي بعد @ زي gmail.com.', en: 'Finish the part after @, like gmail.com.' }),
    shape: p({ ar: 'شكل الإيميل مش مظبوط.', en: 'That email does not look right.' }),
  }[ck.code]
  // Supabase answers in English: say it in plain words
  const authMsg = e => {
    const t = String(e || '')
    if (/invalid login|invalid credentials/i.test(t)) return p({ ar: 'الإيميل أو الباسورد غلط.', en: 'Wrong email or password.' })
    if (/confirm/i.test(t)) return p({ ar: 'لسه ما أكّدتش الإيميل. افتح رسالة التأكيد الأول.', en: 'Confirm your email first (check your inbox).' })
    if (/already registered|already exists/i.test(t)) return p({ ar: 'الإيميل ده عنده حساب. ادخل من "دخول".', en: 'This email already has an account. Use Sign in.' })
    if (/rate limit|too many/i.test(t)) return p({ ar: 'محاولات كتير. استنى دقيقة وجرّب تاني.', en: 'Too many tries. Wait a minute.' })
    if (/fetch|network/i.test(t)) return p({ ar: 'مفيش اتصال بالسيرفر. جرّب تاني.', en: 'Could not reach the server.' })
    return t
  }
  const nudge = el => { if (!el) return; sfx.thud(); el.focus({ preventScroll: false }); if (!reduce()) gsap.fromTo(el.closest('label'), { x: 0 }, { keyframes: { x: [-7, 7, -5, 5, 0] }, duration: 0.42, ease: 'power1.inOut' }) }
  // the password only opens once the fields above it are right
  const guard = () => {
    if (tab === 'up' && !f.name.trim()) { setTimeout(() => nudge(nameRef.current), 0); return false }
    if (!ck.ok) { setTouched(true); setTimeout(() => nudge(mailRef.current), 0); return false }
    return true
  }

  const link = async () => { setBusy(true); const r = await magicLink(f.email); setBusy(false); setMsg(r.ok ? { kind: 'ok', text: p({ ar: 'بعتنالك لينك دخول على الإيميل.', en: 'We emailed you a sign-in link.' }) } : { kind: 'bad', text: r.error }) }

  if (a.user && a.profile && !opening) {
    const all = overall(data, store.state)
    return <Reveal className="view">
      <FeatureHero art="team" icon="user" eyebrow={p({ ar: 'حسابك', en: 'Your account' })} badge={demo ? 'Demo' : 'Cloud'} title={a.profile.name}
        lead={p({ ar: 'تقدّمك محفوظ في حسابك، فتقدر تكمّل من أي جهاز.', en: 'Your progress is saved to your account, so you can continue on any device.' })}>
        <SyncBadge />{a.profile.role === 'manager' && <LiquidButton color="lime" icon="group" label={p({ ar: 'لوحة الفريق', en: 'Team dashboard' })} href="#team" />}
      </FeatureHero>
      <div className="grid2">
        <section className="card acct-card">
          <div className="row"><Avatar name={a.profile.name} size={56} /><span className="stack" style={{ gap: 2 }}><b>{a.profile.name}</b><span className="muted" dir="ltr">{a.profile.email}</span></span></div>
          <dl className="acct-dl">
            <dt>{p({ ar: 'الدور', en: 'Role' })}</dt><dd><span className={'chip sm ' + (a.profile.role === 'manager' ? 'gold' : 'ok')}>{a.profile.role === 'manager' ? p({ ar: 'مدير', en: 'Manager' }) : p({ ar: 'متدرّب', en: 'Learner' })}</span></dd>
            <dt>{p({ ar: 'الفريق', en: 'Team' })}</dt><dd dir="ltr">{a.profile.team}</dd>
            <dt>{p({ ar: 'التقدم', en: 'Progress' })}</dt><dd>{all.done}/{all.total} {p({ ar: 'درس', en: 'lessons' })}</dd>
            <dt>{p({ ar: 'آخر حفظ', en: 'Last sync' })}</dt><dd className="num">{a.syncedAt ? new Date(a.syncedAt).toLocaleTimeString() : p({ ar: 'لسه', en: 'not yet' })}</dd>
          </dl>
          <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'اسمك', en: 'Your name' })}</b><input defaultValue={a.profile.name} onBlur={e => e.target.value.trim() && e.target.value !== a.profile.name && updateProfile({ name: e.target.value.trim() }).then(() => toast(p({ ar: 'اتحفظ', en: 'Saved' })))} /></label>
          {demo && <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'جرّب كـ', en: 'Try as' })}</b>
            <Seg value={a.profile.role} onChange={v => updateProfile({ role: v })} items={[{ id: 'learner', label: p({ ar: 'متدرّب', en: 'Learner' }) }, { id: 'manager', label: p({ ar: 'مدير', en: 'Manager' }) }]} /></label>}
          {!demo && <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'اقفل الحساب لو سبت المنصة', en: 'Lock when I am away for' })}</b>
            <Seg value={String(store.state.idle || 30)} onChange={v => store.set('idle', +v)} ariaLabel={p({ ar: 'مدة الخمول', en: 'Idle time' })} items={IDLE_CHOICES.map(m => ({ id: String(m), label: p({ ar: m + ' دقيقة', en: m + ' min' }) }))} />
            <small className="muted">{p({ ar: 'قبلها بدقيقة هيظهر عداد، وبعدها لازم تدخل بالباسورد.', en: 'A one-minute countdown shows first, then your password is needed.' })}</small></label>}
          <div className="row">
            <LiquidButton size="sm" color="info" icon="download" label={p({ ar: 'هات آخر نسخة', en: 'Pull latest' })} onAction={async () => { const m = await pull(); if (m) store.absorb(m, a.user.id) }} revert={1200} />
            <button type="button" className="btn ghost sm" onClick={signOut}><Icon name="shutdown" size={16} />{p({ ar: 'خروج', en: 'Sign out' })}</button>
          </div>
        </section>
        <section className="card">
          <h2 className="h2">{p({ ar: 'إيه اللي بيتحفظ؟', en: 'What is synced?' })}</h2>
          <ul className="acct-list">
            {[['check-circle', p({ ar: 'الدروس اللي خلصتها', en: 'Lessons you finished' })], ['quiz', p({ ar: 'نتايج الأسئلة', en: 'Quiz scores' })], ['edit', p({ ar: 'الأجندة والملاحظات', en: 'Agenda and notes' })], ['terminal', p({ ar: 'مهام الـ Lab', en: 'Lab tasks' })], ['calendar', p({ ar: 'جدول المذاكرة', en: 'Study plan' })], ['sparkle', p({ ar: 'الكورسات اللي ولّدتها', en: 'Courses you generated' })]].map(([ic, t]) => <li key={t}><Icon name={ic} size={18} />{t}</li>)}
          </ul>
          <p className="muted">{p({ ar: 'الباسوردات والمفاتيح عمرها ما بتتحفظ هنا.', en: 'Passwords and keys are never stored here.' })}</p>
          {demo && <button type="button" className="btn ghost sm" onClick={() => { resetDemo(); toast('Demo reset') }}>{p({ ar: 'رجّع الـ Demo من الأول', en: 'Reset demo data' })}</button>}
        </section>
      </div>
      {demo && <Notice id="demo-mode" kind="warn" title={p({ ar: 'وضع تجريبي', en: 'Demo mode' })}>{p({ ar: 'الحساب والفريق محفوظين في المتصفح ده بس. أول ما يتربط Supabase، نفس الشاشات هتشتغل على حسابات حقيقية.', en: 'Account and team live in this browser only. Once Supabase is connected, the same screens use real accounts.' })}</Notice>}
    </Reveal>
  }

  // Signed out: the padlock IS the page. It hangs in the middle of the screen over the blurred app.
  return createPortal(<div className="lkg" role="dialog" aria-modal="true" aria-label={p({ ar: 'تسجيل الدخول', en: 'Sign in' })}>
    <div className="lkg-bg" aria-hidden="true" />
    {!gate && <button type="button" className="lkg-x" aria-label={p({ ar: 'رجوع', en: 'Back' })} onClick={() => { location.hash = '#home' }}><Icon name="close" size={18} /></button>}
    <div className="lkg-in">
    {idleOut && <div className="callout warn lkg-idle" role="status"><Icon name="clock" size={20} /><div>{p({ ar: 'قفلنا الحساب علشان سبت المنصة فترة. تقدّمك محفوظ، ادخل بالباسورد وكمّل.', en: 'We locked your account because you were away. Your progress is saved: sign in to continue.' })}</div></div>}
    {sent ? <MailSent email={sent} onBack={() => { setSent(''); setTab('up') }} onResend={() => resendConfirm(sent)} /> : <LockGate key={gateKey} guard={guard}
      title={tab === 'up' ? p({ ar: 'اعمل حسابك', en: 'Create your account' }) : p({ ar: 'افتح القفل', en: 'Unlock' })}
      sub={demo ? (tab === 'up' ? p({ ar: 'وضع تجريبي: اختار باسورد قوي.', en: 'Demo: pick a strong password.' }) : p({ ar: 'وضع تجريبي: أي باسورد بيفتح.', en: 'Demo: any password unlocks.' })) : tab === 'up' ? p({ ar: 'تقدّمك يتحفظ وتكمّل من أي جهاز.', en: 'Save your progress and continue anywhere.' }) : p({ ar: 'تقدّمك محفوظ ورا القفل ده.', en: 'Your progress is behind this lock.' })}
      submitLabel={tab === 'up' ? p({ ar: 'اعمل الحساب', en: 'Create account' }) : p({ ar: 'افتح', en: 'Unlock' })}
      needStrong={tab === 'up'}
      onSubmit={async password => {
        setMsg(null); setUnconfirmed(false)
        setOpening(true)
        const r = await signIn({ ...f, password, create: tab === 'up' })
        if (!r.ok) {
          setOpening(false)
          if (/confirm/i.test(r.error || '')) setUnconfirmed(true)
          return { ok: false, error: authMsg(r.error) }
        }
        return r
      }}
      onUnlocked={async r => {
        if (r?.confirm) { setOpening(false); setGateKey(k => k + 1); setSent(f.email.trim()); return }
        if (!gate) { const merged = await pull(); if (merged) store.absorb(merged, a.user?.id) } // behind the gate, App does the first sync
        setOpening(false); toast(p({ ar: 'أهلًا بيك', en: 'Welcome' }))
      }}
      extra={<div className="lk-extra">
        {tab === 'up' && !demo && <Field icon="group" label={p({ ar: 'اسم الفريق', en: 'Team' })} dir="ltr" value={f.team} onChange={v => set('team', v)} />}
        {demo && <div className="lk-role"><b>{p({ ar: 'ادخل كـ', en: 'Sign in as' })}</b><Seg size="sm" value={f.role} onChange={v => set('role', v)} items={[{ id: 'learner', label: p({ ar: 'متدرّب', en: 'Learner' }) }, { id: 'manager', label: p({ ar: 'مدير', en: 'Manager' }) }]} /></div>}
        {unconfirmed && <button type="button" className="lk-link" onClick={() => { resendConfirm(f.email.trim()); setSent(f.email.trim()) }}><Icon name="envelope" size={15} />{p({ ar: 'ابعتلي رسالة التأكيد تاني', en: 'Send the confirmation mail again' })}</button>}
        {msg && <div className={'callout ' + msg.kind}><Icon name={msg.kind === 'ok' ? 'check-circle' : 'warning'} size={20} /><div>{msg.text}</div></div>}
      </div>}>
      <Seg size="sm" className="lk-tabs" value={tab} onChange={v => { setTab(v); setUnconfirmed(false); setMsg(null) }} items={[{ id: 'in', label: p({ ar: 'دخول', en: 'Sign in' }) }, { id: 'up', label: p({ ar: 'حساب جديد', en: 'Create account' }) }]} />
      <div className="lk-pair one">
        {tab === 'up' && <Field inputRef={nameRef} icon="user" label={p({ ar: 'الاسم', en: 'Name' })} value={f.name} onChange={v => set('name', v)} autoComplete="name" />}
        <Field inputRef={mailRef} icon="envelope" label={p({ ar: 'الإيميل', en: 'Email' })} className={'lk-mail' + (ck.ok ? (ck.fix ? ' warn' : ' ok') : touched ? ' bad' : '')}
          type="email" inputMode="email" dir="ltr" value={f.email} onChange={v => set('email', v)} onBlur={() => f.email && setTouched(true)} autoComplete="email" autoCapitalize="none" spellCheck={false} aria-invalid={touched && !ck.ok} aria-describedby="lk-mail-hint"
          after={<i className="lk-mail-st" aria-hidden="true"><Icon name={ck.ok ? 'check' : 'warning'} size={14} /></i>} />
      </div>
      <div id="lk-mail-hint" className={'lk-mail-hint' + (ck.fix ? ' warn' : touched && !ck.ok ? ' bad' : '')} aria-live="polite">
        {ck.fix ? <>{p({ ar: 'تقصد', en: 'Did you mean' })} <button type="button" dir="ltr" onClick={() => { set('email', ck.fix); sfx.ping() }}>{ck.fix}</button>{p({ ar: '؟', en: '?' })}</> : touched && !ck.ok ? mailMsg : ''}
      </div>
    </LockGate>}
    {!demo && tab === 'in' && !sent && <button type="button" className="lk-link lkg-alt" disabled={!ck.ok || busy} onClick={link}><Icon name="envelope" size={15} />{p({ ar: 'ابعتلي لينك دخول بدل الباسورد', en: 'Email me a link instead' })}</button>}
    {demo && <p className="lkg-note"><Icon name="info" size={14} />{p({ ar: 'وضع تجريبي: الحساب بيتحفظ في المتصفح ده بس.', en: 'Demo mode: the account lives in this browser only.' })}</p>}
    </div>
  </div>, document.body)
}

/** Lock field: engraved slot with an icon and a label that floats up when you type. */
function Field({ icon, label, value, onChange, inputRef, className = '', after, ...rest }) {
  return <label className={'lk-f ' + className + (value ? ' has' : '')}>
    <span className="lk-f-ic" aria-hidden="true"><Icon name={icon} size={16} /></span>
    <input ref={inputRef} placeholder=" " value={value} onChange={e => onChange(e.target.value)} {...rest} />
    <span className="lk-f-lab">{label}</span>
    {after}
  </label>
}
