/* ==========================================================================
   xp — points, ranks, day streak with shields, daily quests and badges.
   Everything is DERIVED from the progress the hub already saves (done, quiz, lab, fix dates),
   so a teammate's points can be computed from their synced state too (league, team goal).
   Only the few things that cannot be derived live in state.mo:
     mo = { goal, shield, used: [dates], earned: [keys], chest: date, bonus: [{d, pts, why}],
            focus: {date: minutes}, rooms, cheers, wins: [weekKeys], badges: {id: date}, duels }
   ========================================================================== */
import { today } from './store.js'

export const PTS = { lesson: 10, quizRight: 2, perfect: 10, lab: 5, fixStar: 5 }
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addDays = (k, n) => { const d = new Date(k + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d) }
export const mo = st => st?.mo || {}

/** Every point-earning event with its day: [{ d, pts, kind }] */
export function ledger(st = {}) {
  const out = []
  for (const d of Object.values(st.done || {})) if (d) out.push({ d, pts: PTS.lesson, kind: 'lesson' })
  for (const q of Object.values(st.quiz || {})) if (q?.total && q.date) out.push({ d: q.date, pts: (q.best || 0) * PTS.quizRight + (q.best === q.total ? PTS.perfect : 0), kind: q.best === q.total ? 'perfect' : 'quiz' })
  for (const l of Object.values(st.lab || {})) for (const d of Object.values(l?.done || {})) out.push({ d, pts: PTS.lab, kind: 'lab' })
  for (const f of Object.values(st.fix || {})) if (f?.at) out.push({ d: f.at, pts: (f.stars || 1) * PTS.fixStar, kind: 'fix' })
  for (const b of mo(st).bonus || []) out.push({ d: b.d, pts: b.pts, kind: 'bonus' })
  return out
}
export const totalXp = st => ledger(st).reduce((a, e) => a + e.pts, 0)
export function xpByDay(st) { const m = {}; for (const e of ledger(st)) m[e.d] = (m[e.d] || 0) + e.pts; return m }
export const todayXp = st => xpByDay(st)[today()] || 0
/** The league week starts on Sunday (the team's working week). */
export function weekStart(k = today()) { const d = new Date(k + 'T00:00:00'); d.setDate(d.getDate() - d.getDay()); return iso(d) }
export function weekXp(st, start = weekStart()) { const end = addDays(start, 7); return ledger(st).filter(e => e.d >= start && e.d < end).reduce((a, e) => a + e.pts, 0) }
export function dayXp(st, k) { return xpByDay(st)[k] || 0 }

/* ---- ranks: points are metres climbed toward the final-project summit ---- */
export const RANKS = [
  { id: 'foot', at: 0, ar: 'سفح', en: 'Foothill' },
  { id: 'hill', at: 300, ar: 'تل', en: 'Hill' },
  { id: 'plateau', at: 800, ar: 'هضبة', en: 'Plateau' },
  { id: 'mount', at: 2000, ar: 'جبل', en: 'Mountain' },
  { id: 'summit', at: 4000, ar: 'قمة', en: 'Summit' },
]
export function rankOf(xp) {
  let i = 0; RANKS.forEach((r, k) => { if (xp >= r.at) i = k })
  const cur = RANKS[i], next = RANKS[i + 1]
  return { i, cur, next, ratio: next ? (xp - cur.at) / (next.at - cur.at) : 1 }
}

/* ---- day streak: a day counts when anything earned points; a shield covers a missed day ---- */
export function activeDays(st) { const s = new Set(ledger(st).map(e => e.d)); return s }
export function dayStreak(st) {
  const act = activeDays(st), used = new Set(mo(st).used || [])
  const on = k => act.has(k) || used.has(k)
  let k = today(); if (!on(k)) k = addDays(k, -1)
  let n = 0; while (on(k)) { if (act.has(k)) n++; k = addDays(k, -1) }
  return n
}
/** Last 7 days for the week dots: on | shield | today | off */
export function weekDots(st, lang = 'ar') {
  const act = activeDays(st), used = new Set(mo(st).used || [])
  return [...Array(7)].map((_, i) => { const k = addDays(today(), i - 6); const d = new Date(k + 'T00:00:00'); return { k, on: act.has(k), shield: !act.has(k) && used.has(k), today: i === 6, l: d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'narrow' }) } })
}
export const MAX_SHIELDS = 3
/** What should change in `mo` today (shields used for missed days, shields earned every 7 days). Returns a patch or null. */
export function streakUpkeep(st) {
  const m = mo(st), act = activeDays(st), used = new Set(m.used || [])
  let shield = m.shield ?? 1 // everyone starts with one shield
  const patch = {}
  // 1) a gap that ended yesterday: cover it if the shields are enough and there was a streak before it
  const gap = []; let k = addDays(today(), -1)
  while (!act.has(k) && !used.has(k) && gap.length <= MAX_SHIELDS) { gap.push(k); k = addDays(k, -1) }
  if (gap.length && gap.length <= shield && (act.has(k) || used.has(k))) { shield -= gap.length; patch.used = [...(m.used || []), ...gap].slice(-60); patch.shieldUsed = gap.length }
  // 2) every 7 streak days earns a shield (once per streak and milestone)
  const s = dayStreak({ ...st, mo: { ...m, used: patch.used || m.used } })
  if (s >= 7) {
    const key = addDays(today(), -s) + ':' + Math.floor(s / 7)
    if (!(m.earned || []).includes(key)) { patch.earned = [...(m.earned || []), key].slice(-30); if (shield < MAX_SHIELDS) { shield++; patch.shieldEarned = true } }
  }
  if (shield !== (m.shield ?? 1)) patch.shield = shield
  return Object.keys(patch).length ? patch : null
}

/* ---- daily goal + quests ---- */
export const GOALS = [30, 50, 80, 120]
export const goalOf = st => mo(st).goal || 50
function seedPick(arr, k, salt) { let h = 0; for (const c of k + salt) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[h % arr.length] }
export function questsFor(st, k = today()) {
  const L = ledger(st).filter(e => e.d === k)
  const n = kind => L.filter(e => kinds[kind].includes(e.kind)).length
  const kinds = { lesson: ['lesson'], quiz: ['quiz', 'perfect'], perfect: ['perfect'], practice: ['lab', 'fix'] }
  const pts = L.reduce((a, e) => a + e.pts, 0)
  const focus = mo(st).focus?.[k] || 0
  const pool2 = [
    { id: 'quiz', ic: 'quiz', ar: 'أنهِ اختبارًا واحدًا', en: 'Finish one quiz', v: n('quiz'), of: 1 },
    { id: 'perfect', ic: 'trophy', ar: 'احصل على علامة كاملة في اختبار', en: 'Get a perfect quiz score', v: n('perfect'), of: 1 },
    { id: 'practice', ic: 'terminal', ar: 'أنجز مهمة في المعمل أو أصلح خادمًا', en: 'Do a lab task or fix a server', v: n('practice'), of: 1 },
  ]
  const pool3 = [
    { id: 'pts', ic: 'sparkle', ar: `اجمع ${goalOf(st) + 30} نقطة`, en: `Earn ${goalOf(st) + 30} points`, v: pts, of: goalOf(st) + 30 },
    { id: 'focus', ic: 'group', ar: 'ذاكر 25 دقيقة في غرفة المذاكرة', en: 'Study 25 minutes in a study room', v: focus, of: 25 },
  ]
  return [
    { id: 'lessons', ic: 'lesson', ar: 'أكمل درسين', en: 'Finish two lessons', v: n('lesson'), of: 2 },
    seedPick(pool2, k, 'a'), seedPick(pool3, k, 'b'),
  ].map(q => ({ ...q, v: Math.min(q.v, q.of), ok: q.v >= q.of }))
}

/* ---- badges ---- */
export function badgesFor(st, extra = {}) {
  const m = mo(st), xp = totalXp(st), s = Math.max(dayStreak(st), m.best || 0)
  const labs = Object.values(st.lab || {}).reduce((a, l) => a + Object.keys(l?.done || {}).length, 0)
  const perfect = Object.values(st.quiz || {}).some(q => q?.total && q.best === q.total)
  const list = [
    { id: 'first', ar: 'أول خطوة', en: 'First step', dAr: 'أنهِ أول درس', dEn: 'Finish your first lesson', tone: 'lime', ok: Object.keys(st.done || {}).length > 0 },
    { id: 'week', ar: 'أسبوع متّقد', en: 'Week on fire', dAr: '7 أيام متتالية', dEn: '7-day streak', tone: 'amber', ok: s >= 7 },
    { id: 'perfect', ar: 'علامة كاملة', en: 'Perfect score', dAr: 'اختبار بلا أخطاء', dEn: 'A quiz with no mistakes', tone: 'sky', ok: perfect },
    { id: 'lab', ar: 'سيّد الطرفية', en: 'Terminal master', dAr: '20 مهمة في المعمل', dEn: '20 lab tasks', tone: 'violet', ok: labs >= 20 },
    { id: 'room', ar: 'رفيق الغرفة', en: 'Room buddy', dAr: '5 جلسات تركيز جماعية', dEn: '5 group focus sessions', tone: 'rose', ok: (m.rooms || 0) >= 5 },
    { id: 'plateau', ar: 'هضبة', en: 'Plateau', dAr: '800 نقطة', dEn: '800 points', tone: 'lime', ok: xp >= 800 },
    { id: 'month', ar: 'شهر كامل', en: 'Full month', dAr: '30 يومًا متتاليًا', dEn: '30-day streak', tone: 'amber', ok: s >= 30 },
    { id: 'mount', ar: 'جبل', en: 'Mountain', dAr: '2,000 نقطة', dEn: '2,000 points', tone: 'lime', ok: xp >= 2000 },
    { id: 'helper', ar: 'المشجّع', en: 'Cheerleader', dAr: 'شجّع زملاءك 10 مرات', dEn: 'Cheer teammates 10 times', tone: 'sky', ok: (m.cheers || 0) >= 10 },
    { id: 'champ', ar: 'بطل الدوري', en: 'League champion', dAr: 'المركز الأول في أسبوع', dEn: 'First place in a week', tone: 'amber', ok: (m.wins || []).length > 0 },
    { id: 'duel', ar: 'المبارز', en: 'Duelist', dAr: 'افز في تحدٍّ ثنائي', dEn: 'Win a 1-on-1 duel', tone: 'violet', ok: (m.duels || 0) > 0 },
    { id: 'summit', ar: 'القمة', en: 'Summit', dAr: 'أنهِ المسار كله', dEn: 'Finish the whole path', tone: 'rose', ok: !!extra.allDone },
  ]
  return list.map(b => ({ ...b, at: m.badges?.[b.id] || null }))
}
