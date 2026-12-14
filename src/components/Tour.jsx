/* First-run tour (جولة تعريفية).
   The first time someone opens the platform, Darwish walks them through it in 7 short stops. A spotlight glides from
   one real part of the page to the next (one shape that moves and resizes, never a jump), with a glass card beside it.
   - Starts by itself once (store.state.tour = date when finished or skipped), on the home page only.
   - Can be replayed any time from the toolbox ("جولة تعريفية") through the "hub:tour" event.
   - Keyboard: → / ← move (direction-aware), Esc skips; focus stays inside the card. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { today } from '../lib/store.js'
import { nextLessons } from '../lib/progress.js'

const phone = () => matchMedia('(max-width: 899px)').matches
const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && +s.opacity > 0.05 }
const find = sel => { for (const s of [].concat(sel)) { const el = [...document.querySelectorAll(s)].find(visible); if (el) return el } return null }

const STEPS = [
  { id: 'hi', icon: 'sparkle',
    t: { ar: 'أهلًا بك في Learning Hub', en: 'Welcome to Learning Hub' },
    d: { ar: 'هنا تتعلّم لتصبح Solution Engineer: دروس عملية، ومختبرات حقيقية، وDarwish يرافقك في كل خطوة. جولة سريعة في دقيقة واحدة.', en: 'Here you train to become a Solution Engineer: hands-on lessons, real labs, and Darwish beside you at every step. A one-minute tour.' } },
  { id: 'path', icon: 'path', at: { desk: '.sb-scroll', phone: '[data-tab="path"]' },
    t: { ar: 'مسار التدريب', en: 'Your training path' },
    d: { ar: 'أسابيع مرتّبة، وفي كل أسبوع مقرراته ومهمته العملية. الأسبوع التالي يُفتح عندما تُنهي الحالي.', en: 'Weeks in order, each with its courses and a hands-on task. The next week opens when you finish this one.' } },
  { id: 'where', icon: 'map', at: { desk: '.island', phone: '.island' },
    t: { ar: 'أين أنت الآن', en: 'Where you are' },
    d: { ar: 'هذا الشريط يعرض مكانك دائمًا: الأسبوع، ثم المقرر، ثم الدرس. اضغط أي جزء منه للرجوع إليه.', en: 'This bar always shows where you are: week, course, lesson. Tap any part to go back to it.' } },
  { id: 'today', icon: 'play', at: { desk: ['.resume', '.hero-glass', '.home-next'], phone: ['.resume', '.hero-glass', '.home-next'] },
    t: { ar: 'تابع من حيث توقفت', en: 'Pick up where you left off' },
    d: { ar: 'الصفحة الرئيسية تقترح عليك الدرس التالي ومهمة اليوم، فلا تحتار من أين تبدأ.', en: 'Home suggests your next lesson and today’s task, so you never wonder where to start.' } },
  { id: 'tools', icon: 'toolbox', at: { desk: '.tf-fab', phone: '[data-tab="tools"]' },
    t: { ar: 'صندوق الأدوات', en: 'The toolbox' },
    d: { ar: 'Darwish AI للأسئلة، والـ Terminal على Ubuntu حقيقي، ومهام «أصلح الخادم»، ومختبر GIS مع عملاء حقيقيين. كلها من هنا.', en: 'Darwish AI for questions, the Terminal on a real Ubuntu, Fix-the-server missions and the GIS lab with clients. All from here.' } },
  { id: 'me', icon: 'user', at: { desk: '.pm-orb', phone: '.pm-orb' },
    t: { ar: 'حسابك', en: 'Your account' },
    d: { ar: 'تقدّمك محفوظ في حسابك على كل أجهزتك. من هنا تغيّر المظهر واللغة.', en: 'Your progress is saved to your account on every device. Change theme and language here.' } },
  { id: 'go', icon: 'flag',
    t: { ar: 'جاهز للبداية؟', en: 'Ready to start?' },
    d: { ar: 'ابدأ بأول درس، أو تجوّل بنفسك. تستطيع إعادة هذه الجولة من صندوق الأدوات في أي وقت.', en: 'Start the first lesson, or explore on your own. Replay this tour from the toolbox any time.' } },
]

export default function Tour({ store, route, data }) {
  const { p, lang } = useT()
  const [on, setOn] = useState(false)
  const [i, setI] = useState(0)
  const hole = useRef(null), card = useRef(null), next = useRef(null), prevFocus = useRef(null)
  const rtl = lang === 'ar'

  // first visit: once, on home, after the page has settled (never under automation unless ?tour is in the URL)
  useEffect(() => {
    const forced = /[?&]tour\b/.test(location.search)
    if (store.state.tour || (navigator.webdriver && !forced)) return
    if (route.view !== 'home') return
    const t = setTimeout(() => { prevFocus.current = document.activeElement; setI(0); setOn(true) }, 1400)
    return () => clearTimeout(t)
  }, [route.view, store.state.tour])
  useEffect(() => {
    const go = () => { prevFocus.current = document.activeElement; if (location.hash.replace('#', '') && !/^#?home/.test(location.hash)) location.hash = 'home'; setI(0); setOn(true) }
    addEventListener('hub:tour', go); return () => removeEventListener('hub:tour', go)
  }, [])

  const finish = useCallback((to) => {
    store.set('tour', today())
    const close = () => { setOn(false); if (to) location.hash = to; else prevFocus.current?.focus?.() }
    if (reduce() || !card.current) return close()
    gsap.to([card.current, hole.current], { opacity: 0, scale: 0.96, duration: 0.3, ease: 'power2.in', onComplete: close })
  }, [store])

  const step = STEPS[i]
  const target = () => (step.at ? find(phone() ? step.at.phone : step.at.desk) : null)

  // move the spotlight and the card to the current stop (one shape that glides)
  const place = useCallback((first) => {
    const h = hole.current, c = card.current; if (!h || !c) return
    const el = target()
    const vw = innerWidth, vh = innerHeight, pad = 8
    let r
    if (el) {
      el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      const b = el.getBoundingClientRect()
      r = { x: Math.max(6, b.left - pad), y: Math.max(6, b.top - pad), w: Math.min(vw - 12, b.width + pad * 2), h: Math.min(vh - 12, b.height + pad * 2) }
    } else r = { x: vw / 2, y: vh / 2, w: 0, h: 0 } // no target: the light closes to a point, the page stays dimmed
    const radius = el ? Math.min(26, r.h / 2) : 0
    const dur = reduce() || first ? 0 : 0.6
    h.classList.toggle('none', !el)
    gsap.to(h, { left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, duration: dur, ease: 'expo.inOut' })
    // the card: beside the target where it fits, else centred
    const cw = Math.min(360, vw - 24), ch = c.offsetHeight || 220
    let x = (vw - cw) / 2, y = (vh - ch) / 2
    if (el) {
      const below = r.y + r.h + 14, above = r.y - ch - 14
      const side = rtl ? r.x - cw - 14 : r.x + r.w + 14, otherSide = rtl ? r.x + r.w + 14 : r.x - cw - 14
      if (r.h > vh * 0.5 && side >= 12 && side + cw <= vw - 12) { x = side; y = Math.min(vh - ch - 12, Math.max(12, r.y + 40)) }
      else if (r.h > vh * 0.5 && otherSide >= 12 && otherSide + cw <= vw - 12) { x = otherSide; y = Math.min(vh - ch - 12, Math.max(12, r.y + 40)) }
      else { y = below + ch <= vh - 12 ? below : Math.max(12, above); x = Math.min(vw - cw - 12, Math.max(12, r.x + r.w / 2 - cw / 2)) }
    }
    if (dur) {
      gsap.to(c, { left: x, top: y, width: cw, duration: dur, ease: 'expo.inOut' })
      gsap.fromTo(c.querySelector('.tour-in'), { opacity: 0, y: 8, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, delay: 0.25, ease: 'power3.out' })
    } else gsap.set(c, { left: x, top: y, width: cw })
  }, [i, rtl])

  useLayoutEffect(() => {
    if (!on) return
    place(i === 0 && !card.current?.dataset.shown)
    if (card.current && !card.current.dataset.shown) {
      card.current.dataset.shown = '1'
      if (!reduce()) gsap.fromTo(card.current, { opacity: 0, scale: 0.9, y: 18 }, { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: 'back.out(1.5)' })
      sfx.ping?.()
    }
    next.current?.focus({ preventScroll: true })
    const re = () => place(true)
    addEventListener('resize', re); return () => removeEventListener('resize', re)
  }, [on, i, place])

  const go = d => { const n = i + d; if (n < 0) return; if (n >= STEPS.length) return finish(); sfx.tick?.(); setI(n) }
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); finish() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(rtl ? -1 : 1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(rtl ? 1 : -1) }
    else if (e.key === 'Tab') { // keep focus inside the card
      const f = [...card.current.querySelectorAll('button')]; if (!f.length) return
      const a = f[0], z = f[f.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
  }
  if (!on) return null
  let nx = null; try { nx = nextLessons(data, store.state, 1)[0] } catch {}
  const firstHref = nx ? `lesson-${nx.c.id}-${nx.l.id}` : 'courses'
  const last = i === STEPS.length - 1
  return createPortal(<div className="tour" onKeyDown={onKey}>
    <div className="tour-scrim" onClick={() => go(1)} aria-hidden />
    <div ref={hole} className="tour-hole" aria-hidden />
    <div ref={card} className="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-t" aria-describedby="tour-d">
      <div className="tour-in">
        <div className="tour-h">
          <span className="dw-face" aria-hidden><i /><i /></span>
          <span className="tour-ic"><Icon name={step.icon} size={18} /></span>
          <span className="tour-n num" dir="ltr">{i + 1} / {STEPS.length}</span>
        </div>
        <h2 id="tour-t">{p(step.t)}</h2>
        <p id="tour-d">{p(step.d)}</p>
      </div>
      <div className="tour-dots" aria-hidden>{STEPS.map((s, k) => <i key={s.id} className={k === i ? 'on' : k < i ? 'past' : ''} />)}</div>
      <div className="tour-acts">
        {last ? <>
          <button type="button" className="btn ghost" onClick={() => finish()}>{p({ ar: 'أتجوّل بنفسي', en: 'I’ll explore' })}</button>
          <button ref={next} type="button" className="btn primary" onClick={() => finish(firstHref)}><Icon name="play" size={15} />{p({ ar: 'ابدأ أول درس', en: 'Start the first lesson' })}</button>
        </> : <>
          <button type="button" className="btn ghost tour-skip" onClick={() => finish()}>{p({ ar: 'تخطَّ الجولة', en: 'Skip tour' })}</button>
          {i > 0 && <button type="button" className="btn" onClick={() => go(-1)}>{p({ ar: 'السابق', en: 'Back' })}</button>}
          <button ref={next} type="button" className="btn primary" onClick={() => go(1)}>{i === 0 ? p({ ar: 'ابدأ الجولة', en: 'Start the tour' }) : p({ ar: 'التالي', en: 'Next' })}</button>
        </>}
      </div>
    </div>
  </div>, document.body)
}
