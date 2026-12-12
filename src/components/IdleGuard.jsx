/* Session tracker: after `minutes` without touching the hub, a countdown card appears;
 * when it reaches zero the account is signed out and the sign-in gate comes back.
 * - activity is shared between tabs (localStorage), so one active tab keeps the others alive
 * - an open study window (Udemy video) counts as activity: watching is not "away"
 * - if the hub is opened again after being away longer than the limit, it asks for the password straight away */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'
import { ghostMorph } from './JellyMenu.jsx'
import { signOut } from '../lib/cloud.js'
import { isOpen, mobileSession } from '../lib/studyMode.js'

const KEY = 'learningHub.active'
export const IDLE_FLAG = 'learningHub.idleOut'
export const IDLE_CHOICES = [15, 30, 60]
const WARN = 60 // seconds of countdown before sign-out
const last = () => { try { return +localStorage.getItem(KEY) || 0 } catch { return 0 } }
const touch = () => { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* private mode */ } }

export default function IdleGuard({ minutes = 30, signedAt = 0 }) {
  const { p } = useT()
  const [left, setLeft] = useState(null) // seconds left on the countdown, null = hidden
  const box = useRef(), warned = useRef(false), out = useRef(false)
  const limit = Math.max(1, +new URLSearchParams(location.search).get('idle') || minutes * 60) // ?idle=20 (seconds) is the QA hook

  useEffect(() => {
    const leave = async () => {
      if (out.current) return
      out.current = true
      // what the sign-in screen tells: when the session ended and after how long ("Session ended" notice)
      try { sessionStorage.setItem(IDLE_FLAG, JSON.stringify({ at: Math.min(Date.now(), (last() || Date.now()) + limit * 1000), min: limit / 60 })) } catch { /* ignore */ }
      await signOut()
    }
    // came back after a long absence: ask for the password right away
    // (a sign-in that happened after the last activity is a fresh start, not a return)
    const l0 = last(), fresh = (signedAt || 0) > l0
    if (l0 && !fresh && Date.now() - l0 > limit * 1000) { leave(); return }
    touch()
    let t = 0
    const act = () => { if (warned.current) return; const n = Date.now(); if (n - t > 4000) { t = n; touch() } }
    const evs = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']
    evs.forEach(e => addEventListener(e, act, { passive: true, capture: true }))
    const tick = setInterval(() => {
      if (!warned.current && (isOpen() || mobileSession())) touch()
      const idle = (Date.now() - last()) / 1000
      if (idle >= limit) { leave(); return }
      if (idle >= limit - WARN) { if (!warned.current) { warned.current = true; sfx.ping?.() } setLeft(Math.ceil(limit - idle)) }
      else if (warned.current) { warned.current = false; setLeft(null) } // another tab said "still here"
    }, 1000)
    return () => { clearInterval(tick); evs.forEach(e => removeEventListener(e, act, { capture: true })) }
  }, [limit])

  const shown = left !== null
  // Apple-menu morph: the card grows out of a drop at the top island
  useLayoutEffect(() => {
    const el = box.current; if (!shown || !el) return
    const to = el.getBoundingClientRect()
    if (reduce()) return
    gsap.set(el, { opacity: 0 })
    ghostMorph(null, el, { fromRect: { top: 14, left: innerWidth / 2 - 22, width: 44, height: 44 }, toRect: to })
    gsap.fromTo(el.querySelectorAll('.idle-tick'), { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: 0.008, delay: 0.3, clearProps: 'opacity' })
    gsap.fromTo(el.querySelector('.idle-num'), { scale: 0.6 }, { scale: 1, duration: 0.9, delay: 0.25, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' })
  }, [shown])
  if (!shown) return null

  const stay = () => {
    const el = box.current
    const done = () => { warned.current = false; touch(); setLeft(null) }
    if (!el || reduce()) return done()
    ghostMorph(null, el, { reverse: true, fromRect: { top: 14, left: innerWidth / 2 - 22, width: 44, height: 44 }, toRect: el.getBoundingClientRect(), onComplete: done })
  }
  // vault dial (Ahmed picked design B): 60 brass ticks, an arc that drains clockwise, a bead on its tip,
  // turns ember-orange for the last 10 seconds
  const S = 188, c = S / 2, R = 74, C = 2 * Math.PI * R, f = Math.max(0, Math.min(1, left / WARN)), urgent = left <= 10
  const a = f * 2 * Math.PI, mm = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
  return <div className="idle-veil" role="alertdialog" aria-modal="true" aria-labelledby="idle-t" aria-describedby="idle-d">
    <div ref={box} className={'idle-card' + (urgent ? ' urgent' : '')}>
      <div className="idle-in">
        <div className="idle-dial" aria-hidden="true">
          <svg viewBox={`0 0 ${S} ${S}`}>
            <defs><linearGradient id="idle-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="idle-g0" /><stop offset="1" className="idle-g1" /></linearGradient></defs>
            {Array.from({ length: 60 }, (_, i) => <line key={i} x1={c} y1={c - R - 7} x2={c} y2={c - R - (i % 5 ? 11 : 16)} className={'idle-tick' + (i % 5 ? '' : ' major') + (i < left ? ' on' : '')} transform={`rotate(${i * 6} ${c} ${c})`} />)}
            <circle cx={c} cy={c} r={R} className="idle-track" />
            <circle cx={c} cy={c} r={R} className="idle-arc" strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform={`rotate(-90 ${c} ${c})`} />
            <circle cx={c + R * Math.sin(a)} cy={c - R * Math.cos(a)} r="5.5" className="idle-bead" />
          </svg>
          <div className="idle-num"><b key={left} className="num">{mm}</b><small>{p({ ar: 'ثانية متبقية', en: 'seconds left' })}</small></div>
        </div>
        <h2 id="idle-t" className="idle-h">{p({ ar: 'هل ما زلت هنا؟', en: 'Still there?' })}</h2>
        <p id="idle-d" className="idle-p">{p({ ar: <>سيتم إغلاق الجلسة خلال <b className="num">{left}</b> ثانية لعدم وجود نشاط، حفاظًا على أمان حسابك.</>, en: <>Your session will close in <b className="num">{left}</b> seconds because there was no activity, to keep your account safe.</> })}</p>
        <div className="idle-acts">
          <button type="button" className="idle-go" autoFocus onClick={stay}><Icon name="check" size={17} />{p({ ar: 'متابعة الجلسة', en: 'Stay signed in' })}</button>
          <button type="button" className="idle-out" onClick={() => signOut()}><Icon name="shutdown" size={16} />{p({ ar: 'تسجيل الخروج الآن', en: 'Sign out now' })}</button>
        </div>
        <small className="idle-foot"><i />{p({ ar: 'تقدّمك محفوظ في حسابك', en: 'Your progress is saved to your account' })}</small>
      </div>
    </div>
  </div>
}
