import { useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Notice, toast } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import Seg from '../components/Seg.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import LockGate from '../components/LockGate.jsx'
import { MODE, useAccount, signIn, signOut, magicLink, updateProfile, pull, resetDemo } from '../lib/cloud.js'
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

export default function Account({ data, store }) {
  const { p } = useT()
  const a = useAccount()
  const [tab, setTab] = useState('in')
  const [f, setF] = useState({ email: '', password: '', name: '', role: 'learner', team: 'gis-delivery' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const set = (k, v) => setF(o => ({ ...o, [k]: v }))
  const demo = MODE === 'demo'
  const [opening, setOpening] = useState(false) // keep the padlock on screen while it opens
  const [gateKey, setGateKey] = useState(0)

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
          <div className="row">
            <LiquidButton size="sm" color="info" icon="download" label={p({ ar: 'هات آخر نسخة', en: 'Pull latest' })} onAction={async () => { const m = await pull(store.state); if (m) store.replace({ ...store.state, ...m }) }} revert={1200} />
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

  return <Reveal className="view">
    <FeatureHero art="team" icon="user" eyebrow={p({ ar: 'الحسابات', en: 'Accounts' })} badge={demo ? 'Demo' : null}
      title={p({ ar: 'تقدّمك معاك على أي جهاز', en: 'Your progress, on every device' })}
      lead={p({ ar: 'ادخل بحسابك علشان التقدم يتحفظ، والمدير يشوف الفريق ويراجع التسليمات.', en: 'Sign in so progress is saved, and your manager can see the team and review hand-ins.' })} />
    <LockGate key={gateKey}
      title={tab === 'up' ? p({ ar: 'اعمل حسابك', en: 'Create your account' }) : p({ ar: 'سجّل دخولك علشان تفتح', en: 'Sign in to unlock' })}
      sub={demo ? (tab === 'up' ? p({ ar: 'وضع تجريبي: اختار باسورد قوي.', en: 'Demo: pick a strong password.' }) : p({ ar: 'وضع تجريبي: أي باسورد بيفتح.', en: 'Demo: any password unlocks.' })) : p({ ar: 'تقدّمك محفوظ ورا القفل ده.', en: 'Your progress is behind this lock.' })}
      submitLabel={tab === 'up' ? p({ ar: 'اعمل الحساب', en: 'Create account' }) : p({ ar: 'افتح', en: 'Unlock' })}
      needStrong={tab === 'up'}
      onSubmit={async password => {
        setMsg(null)
        if (!f.email || tab === 'up' && !f.name) return { ok: false, error: tab === 'up' ? p({ ar: 'اكتب الاسم والإيميل الأول.', en: 'Fill in your name and email first.' }) : p({ ar: 'اكتب الإيميل الأول.', en: 'Enter your email first.' }) }
        setOpening(true)
        const r = await signIn({ ...f, password, create: tab === 'up' })
        if (!r.ok) { setOpening(false); return { ok: false, error: r.error } }
        return r
      }}
      onUnlocked={async r => {
        if (r?.confirm) { setOpening(false); setGateKey(k => k + 1); setMsg({ kind: 'ok', text: p({ ar: 'بعتنالك إيميل تأكيد. افتحه وارجع هنا.', en: 'Check your email to confirm, then come back.' }) }); return }
        const merged = await pull(store.state); if (merged) store.replace({ ...store.state, ...merged })
        setOpening(false); toast(p({ ar: 'أهلًا بيك', en: 'Welcome' }))
      }}
      extra={<div className="lk-extra">
        {tab === 'up' && !demo && <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'اسم الفريق', en: 'Team' })}</b><input dir="ltr" value={f.team} onChange={e => set('team', e.target.value)} /></label>}
        {demo && <div className="lk-role"><b>{p({ ar: 'ادخل كـ', en: 'Sign in as' })}</b><Seg size="sm" value={f.role} onChange={v => set('role', v)} items={[{ id: 'learner', label: p({ ar: 'متدرّب', en: 'Learner' }) }, { id: 'manager', label: p({ ar: 'مدير', en: 'Manager' }) }]} /></div>}
        {msg && <div className={'callout ' + msg.kind}><Icon name={msg.kind === 'ok' ? 'check-circle' : 'warning'} size={20} /><div>{msg.text}</div></div>}
      </div>}>
      <Seg size="sm" className="lk-tabs" value={tab} onChange={setTab} items={[{ id: 'in', label: p({ ar: 'دخول', en: 'Sign in' }) }, { id: 'up', label: p({ ar: 'حساب جديد', en: 'Create account' }) }]} />
      <div className={'lk-pair' + (tab === 'up' ? '' : ' one')}>
        {tab === 'up' && <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'الاسم', en: 'Name' })}</b><input required value={f.name} onChange={e => set('name', e.target.value)} autoComplete="name" /></label>}
        <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'الإيميل', en: 'Email' })}</b><input required type="email" dir="ltr" value={f.email} onChange={e => set('email', e.target.value)} autoComplete="email" /></label>
      </div>
    </LockGate>
    {!demo && tab === 'in' && <div className="lk-alt"><button type="button" className="btn ghost" disabled={!f.email || busy} onClick={link}><Icon name="envelope" size={16} />{p({ ar: 'ابعتلي لينك دخول بدل الباسورد', en: 'Email me a link instead' })}</button></div>}
    {demo && <Notice id="demo-mode-in" kind="warn" title={p({ ar: 'وضع تجريبي', en: 'Demo mode' })}>{p({ ar: 'لسه مفيش Supabase متوصل. الدخول هنا بيتحفظ في المتصفح ده بس، وفيه فريق تجريبي علشان تشوف لوحة المدير.', en: 'Supabase is not connected yet. Sign-in is kept in this browser, with a demo team so you can see the manager dashboard.' })}</Notice>}
  </Reveal>
}
