// Study planner: daily hours + weekly days + half-hour time cells → sessions until the deadline,
// lessons auto-assigned to sessions, projection vs deadline, and reminder exports (.ics, Google Calendar).
import { lessonsOf } from './data.js'
import { isDone } from './progress.js'
import { pick } from './i18n.jsx'

export const DAY_IDS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] // JS getDay() order
export const DAY_NAMES = {
  ar: ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  arShort: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
}
/** Half-hour cells from 05:00 to 24:00. */
export const CELLS = Array.from({ length: 38 }, (_, i) => { const m = 300 + i * 30; return hhmm(m) })
export function hhmm(m) { return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
export const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m }

export const PRESETS = [
  { id: 'morning', icon: 'sun', ar: 'الصباح الباكر', en: 'Early morning', from: '06:00' },
  { id: 'after', icon: 'briefcase', ar: 'بعد العمل', en: 'After work', from: '18:00' },
  { id: 'night', icon: 'moon', ar: 'مساءً', en: 'Night', from: '21:00' }
]

export const defaultPlan = () => ({ v: 1, daily: 120, days: [0, 1, 2, 3, 4, 6], cells: cellsFrom('20:00', 120), lead: 10, pace: 1.5, notify: false })
export function cellsFrom(start, minutes) {
  const out = []; let m = mins(start)
  for (let i = 0; i < Math.ceil(minutes / 30); i++) { const c = hhmm(m + i * 30); if (CELLS.includes(c)) out.push(c) }
  return out
}
/** Contiguous runs of selected cells → slots [{ start, min }] */
export function slotsOf(plan) {
  const sel = [...new Set(plan?.cells || [])].sort((a, b) => mins(a) - mins(b))
  const out = []
  for (const c of sel) {
    const last = out[out.length - 1]
    if (last && mins(last.start) + last.min === mins(c)) last.min += 30
    else out.push({ start: c, min: 30 })
  }
  return out
}
export const dailyOf = plan => slotsOf(plan).reduce((a, s) => a + s.min, 0)

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const at = (date, t) => { const d = new Date(date + 'T00:00:00'); const m = mins(t); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d }

/** Every session from `from` (Date) up to the deadline (inclusive). */
export function sessions(plan, deadline, from = new Date(), limit = 400) {
  if (!plan) return []
  const slots = slotsOf(plan); if (!slots.length || !plan.days?.length) return []
  const out = []
  const d = new Date(from); d.setHours(0, 0, 0, 0)
  const end = new Date(deadline + 'T23:59:59')
  while (d <= end && out.length < limit) {
    if (plan.days.includes(d.getDay())) {
      const date = ymd(d)
      for (const s of slots) {
        const st = at(date, s.start), en = new Date(st.getTime() + s.min * 60000)
        if (en > from) out.push({ id: date + 'T' + s.start, date, start: st, end: en, min: s.min, slot: s })
      }
    }
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** Remaining study work in path order. Courses without summaries yet count as hour blocks. */
export function workQueue(data, state, pace = 1.5) {
  const q = []
  for (const step of data.hub.path.steps) for (const cid of step.courses) {
    const c = data.courses[cid]; if (!c) continue
    const ls = lessonsOf(c)
    if (ls.length) { for (const l of ls) if (!isDone(state, c.id, l.id)) q.push({ kind: 'lesson', c, l, cost: Math.max(5, Math.round((l.min || 5) * pace)) }) }
    else if (c.hours) {
      // placeholder blocks of ~45 min so a not-yet-summarised course still shows up in the plan
      const total = Math.round(c.hours * 60 * (c.status === 'session' ? 1 : pace)); const n = Math.max(1, Math.round(total / 45))
      for (let i = 0; i < n; i++) q.push({ kind: 'block', c, part: i + 1, parts: n, cost: Math.round(total / n) })
    }
  }
  return q
}

/** Greedy assignment of the queue into sessions. Returns sessions with `items` and the finish date. */
export function assign(queue, list) {
  const out = list.map(s => ({ ...s, items: [], used: 0 }))
  let i = 0
  for (const s of out) {
    while (i < queue.length) {
      const w = queue[i]
      if (s.used + w.cost <= s.min || (s.items.length === 0)) { s.items.push(w); s.used += w.cost; i++ } else break
      if (s.used >= s.min) break
    }
    if (i >= queue.length) break
  }
  const last = [...out].reverse().find(s => s.items.length)
  return { sessions: out, finish: i >= queue.length ? (last?.date || null) : null, leftover: queue.slice(i) }
}

export function projection(data, state, plan) {
  const queue = workQueue(data, state, plan?.pace || 1.5)
  const need = queue.reduce((a, w) => a + w.cost, 0)
  const list = sessions(plan, data.hub.path.deadline)
  const cap = list.reduce((a, s) => a + s.min, 0)
  const res = assign(queue, list)
  const studyDays = new Set(list.map(s => s.date)).size
  const perDayNeeded = studyDays ? Math.ceil(need / studyDays) : need
  return { queue, need, cap, studyDays, perDayNeeded, ...res, ok: res.finish != null }
}

/* ───────────────────────── reminders: .ics with alarms, Google Calendar links */
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
const utc = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
// RFC 5545 folding at 73 octets, never splitting a UTF-8 code point (Arabic + emoji safe)
const enc = new TextEncoder()
const fold = line => { const out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1 } cur += ch; n += b } out.push(cur); return out.join('\r\n') }
export const itemTitle = (w, lang) => w.kind === 'lesson' ? `${w.l.si + 1}.${w.l.li + 1} ${pick({ ar: w.l.ar, en: w.l.title }, lang)}` : `${pick(w.c.title, lang)} (${w.part}/${w.parts})`

/** One VEVENT per session (exact UTC times, so DST is handled by the device) with two alarms. */
export function buildICS(assigned, plan, { lang = 'ar', url = '', name } = {}) {
  const L = (ar, en) => (lang === 'ar' ? ar : en)
  const now = utc(new Date())
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Learning Hub//Study Planner//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + esc(name || L('مذاكرة Learning Hub', 'Learning Hub study')), 'X-APPLE-CALENDAR-COLOR:#4D7F71']
  for (const s of assigned) {
    const items = s.items.map(w => '• ' + itemTitle(w, lang))
    const title = '📚 ' + L('موعد المذاكرة', 'Study session') + (s.items[0] ? ' · ' + pick(s.items[0].c.title, lang) : '')
    const desc = [L('المطلوب في هذه الجلسة:', 'Planned for this session:'), ...(items.length ? items : [L('مراجعة دفتر الملاحظات + تابع من آخر درس', 'Review your notebook + continue from the last lesson')]), '', url ? L('افتح الـ Hub: ', 'Open the hub: ') + url : ''].join('\n')
    lines.push('BEGIN:VEVENT', 'UID:lh-' + s.id.replace(/[^0-9T]/g, '') + '@learning-hub', 'DTSTAMP:' + now, 'DTSTART:' + utc(s.start), 'DTEND:' + utc(s.end),
      fold('SUMMARY:' + esc(title)), fold('DESCRIPTION:' + esc(desc)), url ? fold('URL:' + url) : '', 'CATEGORIES:Study', 'TRANSP:OPAQUE',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT' + (plan.lead || 10) + 'M', fold('DESCRIPTION:' + esc(L(`المذاكرة بعد ${plan.lead || 10} دقائق`, `Study in ${plan.lead || 10} minutes`))), 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', fold('DESCRIPTION:' + esc(L('هيا نبدأ المذاكرة', 'Time to study'))), 'END:VALARM',
      'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.filter(Boolean).join('\r\n')
}

/** Google Calendar "add event" link for one time slot, repeating weekly on the chosen days until the deadline. */
export function googleLink(slot, plan, deadline, { lang = 'ar', url = '' } = {}) {
  const L = (ar, en) => (lang === 'ar' ? ar : en)
  const first = sessions({ ...plan, cells: cellsFrom(slot.start, slot.min) }, deadline, new Date(), 1)[0]
  if (!first) return null
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const local = d => `${ymd(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`
  const rr = `RRULE:FREQ=WEEKLY;BYDAY=${plan.days.map(d => DAY_IDS[d]).join(',')};UNTIL=${deadline.replace(/-/g, '')}T235959Z`
  const q = new URLSearchParams({ action: 'TEMPLATE', text: '📚 ' + L('موعد المذاكرة', 'Study session'), dates: local(first.start) + '/' + local(first.end), ctz: tz, recur: rr, details: L('افتح الـ Hub وتابع من آخر درس: ', 'Open the hub and continue: ') + url })
  return 'https://calendar.google.com/calendar/render?' + q.toString()
}

/** Next upcoming session (or the one running now). */
export function nextSession(plan, deadline) {
  const now = new Date()
  return sessions(plan, deadline, now, 3)[0] || null
}
export const fmtTime = (d, lang) => d.toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: 'numeric', minute: '2-digit' })
export const fmtDate = (d, lang) => d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
export const fmtDur = (m, lang) => { const h = Math.floor(m / 60), r = m % 60; return lang === 'ar' ? [h ? `${h} س` : '', r ? `${r} د` : ''].filter(Boolean).join(' ') : [h ? `${h}h` : '', r ? `${r}m` : ''].filter(Boolean).join(' ') }
