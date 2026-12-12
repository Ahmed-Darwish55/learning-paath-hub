// Weekly manager report by email. Runs on a Vercel cron (see vercel.json) every Sunday morning.
// Needs: SUPABASE_URL (or VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, REPORT_FROM, and CRON_SECRET
// (Vercel sends "Authorization: Bearer <CRON_SECRET>" on cron calls). With any of them missing it answers 503 and
// sends nothing. The service-role key never reaches the browser: it is only read here.
export const config = { maxDuration: 60 }

const env = process.env
const SB = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const iso = d => d.toISOString().slice(0, 10)
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

async function sb(path) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } })
  if (!r.ok) throw new Error(`supabase ${path.split('?')[0]} ${r.status}`)
  return r.json()
}

/** How many lessons the hub has right now (read from this deployment's own static data). */
async function lessonTotal(origin) {
  try {
    const hub = await (await fetch(`${origin}/data/hub.json`)).json()
    let n = 0
    for (const c of hub.courses.filter(c => c.status === 'ready')) {
      const course = await (await fetch(`${origin}/data/courses/${c.id}.json`)).json()
      n += (course.sections || []).reduce((a, s) => a + (s.lessons || []).length, 0)
    }
    return n
  } catch { return 0 }
}

function html({ team, rows, from, to, pending, total }) {
  const lessons = rows.reduce((a, r) => a + r.week, 0), quiet = rows.filter(r => !r.week), star = [...rows].sort((a, b) => b.week - a.week)[0]
  const pct = r => (total ? Math.min(100, Math.round((r.done / total) * 100)) : 0)
  const card = (v, k) => `<td style="background:#fff;border-radius:16px;padding:14px;vertical-align:top;width:33%"><div style="font-size:22px;font-weight:700">${v}</div><div style="font-size:12px;color:#5b6b65;margin-top:2px">${k}</div></td>`
  return `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#f3f6f4;font-family:Tahoma,Arial,sans-serif;color:#14231f" dir="rtl"><div style="max-width:640px;margin:0 auto;padding:24px">
<div style="background:#14231f;color:#fff;border-radius:20px;padding:22px 24px"><div style="font-size:12px;color:#c6f24d">تقرير أسبوعي${team ? ' · ' + esc(team) : ''}</div><div style="font-size:22px;font-weight:700;margin-top:6px">فريقك هذا الأسبوع</div><div style="font-size:13px;opacity:.75;margin-top:4px" dir="ltr">${from} → ${to}</div></div>
<table role="presentation" width="100%" cellspacing="8" cellpadding="0" style="margin:8px -8px"><tr>${card(lessons, 'دروس أُنجزت هذا الأسبوع')}${card(quiet.length, 'بلا نشاط')}${card(pending, 'تسليمات بانتظار مراجعتك')}</tr></table>
${star?.week ? `<div style="background:#f1fbd3;border:1px solid #cfe98a;border-radius:16px;padding:12px 16px"><b>نجم الأسبوع:</b> ${esc(star.name)} · ${star.week} درس</div>` : ''}
${quiet.length ? `<div style="background:#fff3f2;border:1px solid #f6cfcc;border-radius:16px;padding:12px 16px;margin-top:8px"><b>بلا نشاط:</b> ${quiet.map(r => esc(r.name)).join('، ')}</div>` : ''}
<div style="background:#fff;border-radius:16px;padding:6px 16px;margin-top:8px">${rows.map(r => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #eef2f0"><tr><td style="padding:12px 0"><b>${esc(r.name)}</b><div style="font-size:12px;color:#5b6b65">هذا الأسبوع: ${r.week} درس · آخر نشاط: <span dir="ltr">${r.last || '—'}</span></div></td><td style="padding:12px 0;width:90px;font-weight:700" align="left" dir="ltr">${total ? pct(r) + '%' : r.done}</td></tr></table>`).join('')}</div>
<div style="font-size:12px;color:#5b6b65;text-align:center;margin-top:14px">Learning Hub</div></div></body></html>`
}

export default async function handler(req, res) {
  const need = ['SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'REPORT_FROM', 'CRON_SECRET'].filter(k => !env[k])
  if (!SB) need.push('SUPABASE_URL')
  if (need.length) return res.status(503).json({ sent: 0, missing: need })
  if (req.headers.authorization !== `Bearer ${env.CRON_SECRET}`) return res.status(401).send('unauthorized')
  try {
    const to = new Date(), from = new Date(to.getTime() - 6 * 864e5), f = iso(from)
    const [profiles, progress, subs] = await Promise.all([sb('profiles?select=id,email,name,role,team'), sb('progress?select=user_id,state'), sb('submissions?select=user_id,status')])
    const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`
    const total = await lessonTotal(origin)
    const state = Object.fromEntries(progress.map(p => [p.user_id, p.state || {}]))
    const managers = profiles.filter(p => p.role === 'manager' && p.email)
    let sent = 0
    for (const m of managers) {
      const team = profiles.filter(p => p.role !== 'manager' && (p.team || '') === (m.team || ''))
      if (!team.length) continue
      const ids = new Set(team.map(p => p.id))
      const rows = team.map(p => { const d = Object.values(state[p.id]?.done || {}); return { name: p.name || p.email, done: d.length, week: d.filter(x => x >= f).length, last: d.sort().pop() || null } }).sort((a, b) => b.week - a.week)
      const pending = subs.filter(s => ids.has(s.user_id) && s.status === 'submitted').length
      const lessons = rows.reduce((a, r) => a + r.week, 0)
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: env.REPORT_FROM, to: [m.email], subject: `تقرير الأسبوع${m.team ? ' · ' + m.team : ''}: ${lessons} درس، ${pending} تسليم بانتظار المراجعة`, html: html({ team: m.team, rows, from: f, to: iso(to), pending, total }) }) })
      if (r.ok) sent++
    }
    res.status(200).json({ sent, managers: managers.length })
  } catch (e) { res.status(500).json({ sent: 0, error: String(e.message || e) }) }
}
