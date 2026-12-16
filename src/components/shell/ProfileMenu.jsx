import { dayStreak } from '../../lib/xp.js'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { reduce } from '../../lib/motion.js'
import { sfx } from '../../lib/sfx.js'
import { MODE, useAccount, signOut } from '../../lib/cloud.js'
import { overall } from '../../lib/progress.js'
import { streak } from '../../lib/store.js'
import { initials } from '../../views/Account.jsx'
import { applyTheme } from './ThemeToggle.jsx'

/* Profile in the top bar: who is signed in (3D avatar orb + name + sync dot).
   Ahmed's rule for every menu: the thing you press BECOMES the menu. The chip grows in place out of its own corner
   into the account panel (tall first, then wide, elastic), its face stays as the panel's header with a ✕, and the
   body (identity card, numbers, links, sign out) sharpens in under it. Closing runs the same path back into the chip. */

const SYNC = {
  ok: ['ok', { ar: 'محفوظ في حسابك', en: 'Saved to your account' }],
  pending: ['wait', { ar: 'جارٍ الحفظ…', en: 'Saving…' }],
  pulling: ['wait', { ar: 'جارٍ جلب بياناتك…', en: 'Loading your data…' }],
  error: ['bad', { ar: 'تعذّر الحفظ، سنحاول مجددًا', en: 'Could not save, retrying' }],
  idle: ['ok', { ar: 'متصل', en: 'Connected' }],
}

/** Glossy 3D orb with the initials. `ring` (0..1) draws the progress ring around it. */
function Orb({ name, size = 36, ring, sync }) {
  return <span className={'pm-orb' + (ring != null ? ' has-ring' : '')} style={{ '--s': size + 'px', '--v': ring ?? 0 }} aria-hidden="true">
    <span className="pm-orb-ball"><b>{initials(name)}</b><i className="pm-orb-shine" /></span>
    {sync && <i className={'pm-dot ' + sync} />}
  </span>
}

function Face({ a, p, roleLabel, syncTone }) {
  return <>
    <Orb name={a.profile.name} sync={syncTone} />
    <span className="pm-who"><b>{a.profile.name}</b><small>{roleLabel}</small></span>
  </>
}

export default function ProfileMenu({ data, store }) {
  const { p, lang } = useT()
  const a = useAccount()
  const root = useRef(), chip = useRef(), pop = useRef(), tl = useRef(null), card = useRef()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const theme = store.state.theme || document.documentElement.dataset.theme || 'dark'

  const signedIn = !!(a.user && a.profile)
  const roleLabel = a.profile?.role === 'manager' ? p({ ar: 'مدير', en: 'Manager' }) : p({ ar: 'متدرّب', en: 'Learner' })
  const [syncTone, syncText] = SYNC[a.sync] || SYNC.idle

  // open: the chip leaves its corner and grows into the panel
  useLayoutEffect(() => {
    if (!open || !pop.current || !chip.current) return
    const P = pop.current, head = P.querySelector('.pm-head'), body = P.querySelector('.pm-body'), x = P.querySelector('.pm-x')
    const c = chip.current.getBoundingClientRect()
    const PW = Math.min(300, window.innerWidth - 24)
    tl.current?.kill()
    gsap.set(P, { width: PW, height: 'auto', visibility: 'hidden' })
    const PH = Math.min(P.offsetHeight, window.innerHeight - 40)
    const focusIn = () => P.querySelector('.pm-body a, .pm-body button')?.focus({ preventScroll: true })
    if (reduce()) { gsap.set(P, { visibility: 'visible', width: PW, height: PH, borderRadius: 26 }); gsap.set(body, { opacity: 1 }); focusIn(); return }
    gsap.set(P, { visibility: 'visible', width: c.width, height: c.height, borderRadius: c.height / 2, scaleX: 1, scaleY: 1 })
    gsap.set(head, { height: c.height })
    gsap.set(body, { opacity: 0, y: -10, filter: 'blur(8px)' })
    gsap.set(x, { scale: 0, rotation: -90 })
    const rows = body.querySelectorAll('.pm-anim')
    gsap.set(rows, { opacity: 0, y: 12, rotationX: -35, transformPerspective: 600, transformOrigin: '50% 0%' })
    sfx.ping()
    tl.current = gsap.timeline({ onComplete: focusIn })
      .to(P, { scaleX: 1.08, scaleY: 0.9, duration: 0.12, ease: 'power2.out' }, 0)
      .to(P, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.1,.45)' }, 0.12)
      .to(P, { height: PH, duration: 0.62, ease: 'elastic.out(1.05,.62)' }, 0.06)
      .to(P, { width: PW, duration: 0.66, ease: 'elastic.out(1.05,.6)' }, 0.14)
      .to(P, { borderRadius: 26, duration: 0.35, ease: 'power2.out' }, 0.1)
      .to(head, { height: 56, duration: 0.4, ease: 'power3.out' }, 0.1)
      .to(body, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.34, ease: 'power2.out' }, 0.26)
      .to(rows, { opacity: 1, y: 0, rotationX: 0, duration: 0.6, stagger: 0.045, ease: 'elastic.out(1,.7)' }, 0.3)
      .to(x, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2.4)' }, 0.34)
      .set(body, { clearProps: 'filter,transform' })
      .set(rows, { clearProps: 'transform,opacity' })
      .set(P, { height: 'auto', maxHeight: window.innerHeight - 40 })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const show = () => { if (open) return; setConfirm(false); setMounted(true); setOpen(true) }
  const close = (focusChip = false, then) => {
    if (!open) { then?.(); return }
    setOpen(false)
    const done = () => {
      setMounted(false); setConfirm(false); then?.()
      if (focusChip) chip.current?.focus({ preventScroll: true })
      if (!reduce() && chip.current) gsap.fromTo(chip.current, { scaleX: 1.08, scaleY: 0.9 }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.1,.36)', clearProps: 'transform' })
    }
    const P = pop.current
    if (!P || !chip.current || reduce()) { done(); return }
    const c = chip.current.getBoundingClientRect(), body = P.querySelector('.pm-body')
    tl.current?.kill()
    gsap.set(P, { height: P.offsetHeight, maxHeight: 'none' })
    tl.current = gsap.timeline({ onComplete: done })
      .to(body, { opacity: 0, y: -8, filter: 'blur(8px)', duration: 0.15, ease: 'power1.in' }, 0)
      .to(P.querySelector('.pm-x'), { scale: 0, rotation: 90, duration: 0.14, ease: 'power1.in' }, 0)
      .to(P.querySelector('.pm-head'), { height: c.height, duration: 0.26, ease: 'power2.inOut' }, 0.04)
      .to(P, { width: c.width, borderRadius: c.height / 2, duration: 0.28, ease: 'power2.inOut' }, 0.06)
      .to(P, { height: c.height, duration: 0.26, ease: 'power3.in' }, 0.08)
      .to(P, { scaleX: 1.08, scaleY: 0.9, duration: 0.08, ease: 'power2.out' }, 0.34)
  }

  // outside press, Escape and navigation close it
  useEffect(() => {
    if (!open) return
    const off = e => { if (!root.current?.contains(e.target)) close() }
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(true) } }
    const nav = () => close()
    addEventListener('pointerdown', off, true); addEventListener('keydown', key); addEventListener('hashchange', nav)
    return () => { removeEventListener('pointerdown', off, true); removeEventListener('keydown', key); removeEventListener('hashchange', nav) }
  }) // eslint-disable-line react-hooks/exhaustive-deps

  // light 3D: the identity card tilts toward the pointer
  const tilt = e => {
    const el = card.current; if (!el || reduce() || e.pointerType === 'touch') return
    const r = el.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5
    gsap.to(el, { rotationY: dx * 10, rotationX: -dy * 10, transformPerspective: 700, duration: 0.5, ease: 'power2.out' })
    el.style.setProperty('--mx', (dx + 0.5) * 100 + '%'); el.style.setProperty('--my', (dy + 0.5) * 100 + '%')
  }
  const untilt = () => card.current && gsap.to(card.current, { rotationX: 0, rotationY: 0, duration: 0.8, ease: 'elastic.out(1,.5)' })

  const askOut = e => {
    setConfirm(true); sfx.thud()
    const row = e.currentTarget.closest('.pm-out')
    if (row && !reduce()) gsap.fromTo(row, { scaleX: 1.04, scaleY: 0.92 }, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'elastic.out(1.1,.4)', clearProps: 'transform' })
  }
  const doOut = async () => {
    setLeaving(true); sfx.whoosh()
    try { await signOut() } finally { setLeaving(false) }
    close(false, () => { if (MODE === 'demo') location.hash = '#account' })
  }

  // nobody signed in (demo build): the chip is a "sign in" link to the account page
  if (!signedIn) {
    if (MODE === 'cloud') return null // the full-screen sign-in gate covers the app
    return <div className="pm" ref={root}>
      <a ref={chip} href="#account" className="pm-chip pm-in" aria-label={p({ ar: 'تسجيل الدخول', en: 'Sign in' })}><span className="pm-orb" style={{ '--s': '36px' }} aria-hidden="true"><span className="pm-orb-ball ghost"><Icon name="user" size={17} /></span></span><span className="pm-who"><b>{p({ ar: 'تسجيل الدخول', en: 'Sign in' })}</b><small>{p({ ar: 'احفظ تقدّمك', en: 'Save your progress' })}</small></span></a>
    </div>
  }

  const all = overall(data, store.state)
  const days = dayStreak(store.state)
  const synced = a.syncedAt ? new Date(a.syncedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null
  const label = p({ ar: 'حسابك', en: 'Your account' })

  return <div className={'pm' + (open ? ' is-open' : '')} ref={root}>
    <button ref={chip} type="button" className={'pm-chip' + (mounted ? ' away' : '')} aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? close(true) : show())} title={a.profile.name} aria-label={label + ': ' + a.profile.name}>
      <Face a={a} p={p} roleLabel={roleLabel} syncTone={syncTone} />
      <span className="pm-chev" aria-hidden="true"><Icon name="chevron" size={13} accent="none" /></span>
    </button>
    {mounted && <div ref={pop} className="pm-pop" role="dialog" aria-label={label}>
      <button type="button" className="pm-head" onClick={() => close(true)} aria-expanded="true" title={p({ ar: 'أغلق', en: 'Close' })}>
        <Face a={a} p={p} roleLabel={roleLabel} syncTone={syncTone} />
        <i className="pm-x" aria-hidden="true"><Icon name="close" size={14} /></i>
      </button>
      <div className="pm-body">
        <div ref={card} className="pm-card pm-anim" onPointerMove={tilt} onPointerLeave={untilt}>
          <i className="pm-card-glow" aria-hidden="true" />
          <Orb name={a.profile.name} size={68} ring={all.ratio} />
          <div className="pm-id">
            <b className="pm-name">{a.profile.name}</b>
            <span className="pm-mail" dir="ltr">{a.profile.email}</span>
            <span className="pm-tags">
              <span className={'pm-tag ' + (a.profile.role === 'manager' ? 'gold' : 'lime')}><Icon name={a.profile.role === 'manager' ? 'shield' : 'user'} size={12} accent="none" />{roleLabel}</span>
              {a.profile.team && <span className="pm-tag"><Icon name="group" size={12} accent="none" /><bdi>{a.profile.team}</bdi></span>}
            </span>
          </div>
        </div>

        <div className="pm-stats pm-anim">
          <span className="pm-stat"><b className="num">{all.done}<small>/{all.total}</small></b><small>{p({ ar: 'درس منجز', en: 'lessons done' })}</small></span>
          <span className="pm-stat"><b className="num">{Math.round(all.ratio * 100)}<small>%</small></b><small>{p({ ar: 'من الخطة', en: 'of the plan' })}</small></span>
          <span className="pm-stat"><b className="num">{days}</b><small>{p({ ar: 'أيام متتالية', en: 'day streak' })}</small></span>
        </div>

        <div className={'pm-sync pm-anim ' + syncTone} title={a.error || ''}>
          <i className="pm-sync-dot" aria-hidden="true" />
          <span>{p(syncText)}</span>
          {synced && <small className="num">{p({ ar: 'آخر حفظ', en: 'Last save' })} <bdi>{synced}</bdi></small>}
        </div>

        <nav className="pm-list pm-anim" aria-label={label}>
          <a href="#account" className="pm-row"><span className="pm-ic"><Icon name="user" size={17} /></span><span className="pm-rt"><b>{p({ ar: 'تفاصيل الحساب', en: 'Account details' })}</b><small>{p({ ar: 'الاسم، البريد، مدة الجلسة', en: 'Name, email, session time' })}</small></span><Icon name="chevron" size={14} className="pm-go" accent="none" /></a>
          <a href="#team" className="pm-row"><span className="pm-ic"><Icon name="group" size={17} /></span><span className="pm-rt"><b>{a.profile.role === 'manager' ? p({ ar: 'لوحة الفريق', en: 'Team dashboard' }) : p({ ar: 'دفعتك', en: 'Your cohort' })}</b><small>{p({ ar: 'تقدّم فريقك ومراجعة المهام', en: 'Team progress and reviews' })}</small></span><Icon name="chevron" size={14} className="pm-go" accent="none" /></a>
          <a href="#settings" className="pm-row"><span className="pm-ic"><Icon name="settings" size={17} /></span><span className="pm-rt"><b>{p({ ar: 'الإعدادات', en: 'Settings' })}</b><small>{p({ ar: 'الألوان، الأصوات، التذكيرات', en: 'Colours, sounds, reminders' })}</small></span><Icon name="chevron" size={14} className="pm-go" accent="none" /></a>
          <button type="button" className="pm-row" onClick={() => close(false, () => window.dispatchEvent(new Event('hub:tour')))}><span className="pm-ic"><Icon name="flag" size={17} /></span><span className="pm-rt"><b>{p({ ar: 'جولة تعريفية', en: 'Platform tour' })}</b><small>{p({ ar: 'تعرّف على المنصة في دقيقة', en: 'Get to know the platform in a minute' })}</small></span><Icon name="chevron" size={14} className="pm-go" accent="none" /></button>
          <div className="pm-row pm-quick">
            <button type="button" className="pm-q" onClick={e => applyTheme(theme === 'dark' ? 'light' : 'dark', e.currentTarget, store)}><Icon name={theme === 'dark' ? 'moon' : 'sun'} size={16} /><span>{theme === 'dark' ? p({ ar: 'الوضع الداكن', en: 'Dark mode' }) : p({ ar: 'الوضع الفاتح', en: 'Light mode' })}</span></button>
            <button type="button" className="pm-q" onClick={() => { const apply = () => store.set('lang', lang === 'ar' ? 'en' : 'ar'); document.startViewTransition && !reduce() ? document.startViewTransition(apply) : apply() }}><Icon name="lang" size={16} /><span>{lang === 'ar' ? 'English' : 'العربية'}</span></button>
          </div>
        </nav>

        <div className={'pm-out pm-anim' + (confirm ? ' ask' : '')}>
          {!confirm
            ? <button type="button" className="pm-row pm-off" onClick={askOut}><span className="pm-ic"><Icon name="shutdown" size={17} accent="none" /></span><span className="pm-rt"><b>{p({ ar: 'تسجيل الخروج', en: 'Sign out' })}</b><small>{p({ ar: 'تقدّمك يبقى محفوظًا في حسابك', en: 'Your progress stays in your account' })}</small></span></button>
            : <div className="pm-ask" role="alertdialog" aria-label={p({ ar: 'تأكيد تسجيل الخروج', en: 'Confirm sign out' })}>
              <span className="pm-ask-t"><Icon name="shutdown" size={16} accent="none" />{p({ ar: 'هل تريد تسجيل الخروج الآن؟', en: 'Sign out now?' })}</span>
              <span className="pm-ask-b">
                <button type="button" className="pm-btn ghost" onClick={() => setConfirm(false)} disabled={leaving}>{p({ ar: 'إلغاء', en: 'Cancel' })}</button>
                <button type="button" className="pm-btn bad" onClick={doOut} disabled={leaving} autoFocus>{leaving ? p({ ar: 'جارٍ الخروج…', en: 'Signing out…' }) : p({ ar: 'خروج', en: 'Sign out' })}</button>
              </span>
            </div>}
        </div>
      </div>
    </div>}
  </div>
}
