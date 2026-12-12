// Browser reminders while the hub is open (or installed as an app and alive in the background).
// What really fires with the browser closed is the calendar alarm (.ics / Google Calendar) — see schedule.js.
import { useEffect, useState } from 'react'
import { sessions } from './schedule.js'

export const support = () => ({
  notif: typeof window !== 'undefined' && 'Notification' in window,
  sw: typeof navigator !== 'undefined' && 'serviceWorker' in navigator && window.isSecureContext,
  standalone: typeof matchMedia !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true),
  ios: typeof navigator !== 'undefined' && /iP(hone|ad|od)/.test(navigator.userAgent),
  framed: typeof window !== 'undefined' && window.top !== window.self
})
export const permission = () => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')

export async function askPermission() {
  if (typeof Notification === 'undefined') return 'unsupported'
  try { return await Notification.requestPermission() } catch { return 'denied' }
}

let regP = null
export function registerSW() {
  if (regP) return regP
  if (!support().sw || support().framed) return (regP = Promise.resolve(null))
  regP = navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => null)
  return regP
}

/** Show a system notification (through the service worker when possible: Android needs that). */
export async function notify(title, body, { tag = 'lh', url = location.href.split('#')[0] + '#plan' } = {}) {
  if (permission() !== 'granted') return false
  const opts = { body, tag, icon: './icons/icon-192.png', badge: './icons/badge-96.png', data: { url }, renotify: true, requireInteraction: false, lang: document.documentElement.lang, dir: document.documentElement.dir }
  try {
    const reg = await registerSW()
    if (reg?.showNotification) { await reg.showNotification(title, opts); return true }
  } catch { /* fall through */ }
  try { new Notification(title, opts); return true } catch { return false }
}

/**
 * While the tab is alive: arm timers for the next 24h of sessions (lead-time + start).
 * Returns { live } = the session happening right now (for the in-app banner).
 */
export function useReminders(plan, deadline, lang) {
  const [live, setLive] = useState(null)
  useEffect(() => {
    if (!plan) { setLive(null); return }
    const timers = []
    const arm = () => {
      timers.splice(0).forEach(clearTimeout)
      const now = Date.now(), horizon = now + 864e5
      const list = sessions(plan, deadline, new Date(), 20).filter(s => s.start.getTime() < horizon)
      const cur = list.find(s => s.start.getTime() <= now && s.end.getTime() > now)
      setLive(cur || null)
      for (const s of list) {
        const lead = s.start.getTime() - (plan.lead || 10) * 60000 - now
        const start = s.start.getTime() - now
        const end = s.end.getTime() - now
        if (plan.notify && lead > 0) timers.push(setTimeout(() => notify(lang === 'ar' ? `المذاكرة بعد ${plan.lead} دقائق` : `Study in ${plan.lead} minutes`, lang === 'ar' ? 'جهّز نفسك. الدرس التالي بانتظارك في الـ Hub.' : 'Get ready. Your next lesson is waiting in the hub.', { tag: 'lead-' + s.id }), lead))
        if (start > 0) timers.push(setTimeout(() => { setLive(s); if (plan.notify) notify(lang === 'ar' ? 'هيا نبدأ المذاكرة' : 'Time to study', lang === 'ar' ? `جلسة مدتها ${s.min} دقيقة تبدأ الآن.` : `A ${s.min}-minute session starts now.`, { tag: 'start-' + s.id }) }, start))
        if (end > 0) timers.push(setTimeout(() => setLive(null), end))
      }
    }
    arm()
    const re = setInterval(arm, 30 * 60000) // re-arm every 30 min (sleep/wake, day change)
    const vis = () => { if (document.visibilityState === 'visible') arm() }
    document.addEventListener('visibilitychange', vis)
    return () => { timers.forEach(clearTimeout); clearInterval(re); document.removeEventListener('visibilitychange', vis) }
  }, [plan, deadline, lang])
  return { live }
}
