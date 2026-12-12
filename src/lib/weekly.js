/* Weekly manager report. One builder used by the dashboard preview (copy / email / download) and mirrored by
 * the scheduled function in /api/weekly-report.js, so the manager sees exactly what the email will say. */
import { today } from './store.js'
import { addDays } from './notebook.js'

const since = n => addDays(today(), -n)
export const doneThisWeek = st => Object.values(st?.done || {}).filter(d => d >= since(6)).length

/** rows: memberStats()[], subs: submissions[]. Returns { subject, text, html, facts }. */
export function weeklyReport({ rows, subs = [], exp = 0, lang = 'ar', team = '', pick }) {
  const L = (ar, en) => (lang === 'ar' ? ar : en)
  const name = s => pick(s.name)
  const week = rows.map(s => ({ s, n: doneThisWeek(s.state) }))
  const lessons = week.reduce((a, x) => a + x.n, 0)
  const behind = rows.filter(s => s.status === 'behind'), quiet = week.filter(x => x.n === 0).map(x => x.s)
  const star = [...week].sort((a, b) => b.n - a.n)[0]
  const pending = subs.filter(s => s.status === 'submitted').length, approved = subs.filter(s => s.status === 'approved' && (s.reviewed_at || '').slice(0, 10) >= since(6)).length
  const avg = rows.length ? Math.round((rows.reduce((a, s) => a + s.all.ratio, 0) / rows.length) * 100) : 0
  const facts = { lessons, avg, exp: Math.round(exp * 100), behind: behind.length, pending, approved, star: star?.n ? { name: name(star.s), n: star.n } : null, quiet: quiet.map(name) }
  const subject = L(`تقرير الأسبوع${team ? ' · ' + team : ''}: ${lessons} درس، ${behind.length} متأخر`, `Weekly report${team ? ' · ' + team : ''}: ${lessons} lessons, ${behind.length} behind`)

  const head = [
    [L('دروس أُنجزت هذا الأسبوع', 'Lessons finished this week'), lessons],
    [L('متوسط التقدم', 'Average progress'), `${avg}% (${L('المتوقع', 'expected')} ${facts.exp}%)`],
    [L('متأخرون', 'Behind'), behind.length],
    [L('تسليمات بانتظار مراجعتك', 'Hand-ins waiting for you'), pending],
  ]
  const line = s => { const n = week.find(x => x.s === s).n; return `${name(s)}: ${Math.round(s.all.ratio * 100)}% · ${L('هذا الأسبوع', 'this week')} ${n} · ${s.status === 'behind' ? L(`متأخر ${-s.gap} درس`, `${-s.gap} behind`) : s.status === 'ahead' ? L(`متقدّم بـ ${s.gap}`, `${s.gap} ahead`) : L('في موعده', 'on track')}` }
  const text = [
    subject, '',
    ...head.map(([k, v]) => `- ${k}: ${v}`), '',
    facts.star ? `${L('نجم الأسبوع', 'Star of the week')}: ${facts.star.name} (${facts.star.n} ${L('درس', 'lessons')})` : null,
    quiet.length ? `${L('بلا نشاط هذا الأسبوع', 'No activity this week')}: ${facts.quiet.join(L('، ', ', '))}` : null, '',
    L('الأعضاء:', 'Members:'), ...rows.map(s => '- ' + line(s)),
  ].filter(x => x !== null).join('\n')

  const dir = lang === 'ar' ? 'rtl' : 'ltr', esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const bar = (r, bad) => `<div style="background:#e7ece9;border-radius:99px;height:8px;width:140px;overflow:hidden"><div style="height:8px;border-radius:99px;width:${Math.round(r * 100)}%;background:${bad ? '#e5484d' : '#7fb800'}"></div></div>`
  const html = `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#f3f6f4;font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif;color:#14231f" dir="${dir}">
<div style="max-width:640px;margin:0 auto;padding:24px">
<div style="background:#14231f;color:#fff;border-radius:20px;padding:22px 24px">
<div style="font-size:12px;letter-spacing:.08em;color:#c6f24d">${L('تقرير أسبوعي', 'WEEKLY REPORT')}${team ? ' · ' + esc(team) : ''}</div>
<div style="font-size:22px;font-weight:700;margin-top:6px">${L('فريقك هذا الأسبوع', 'Your team this week')}</div>
<div style="font-size:13px;opacity:.75;margin-top:4px" dir="ltr">${since(6)} → ${today()}</div></div>
<table role="presentation" width="100%" cellspacing="8" cellpadding="0" style="margin:8px -8px"><tr>${head.map(([k, v]) => `<td style="background:#fff;border-radius:16px;padding:14px;vertical-align:top;width:25%"><div style="font-size:22px;font-weight:700">${esc(String(v).split(' ')[0])}</div><div style="font-size:12px;color:#5b6b65;margin-top:2px">${esc(k)}</div></td>`).join('')}</tr></table>
${facts.star ? `<div style="background:#f1fbd3;border:1px solid #cfe98a;border-radius:16px;padding:12px 16px;margin-top:4px"><b>${L('نجم الأسبوع', 'Star of the week')}:</b> ${esc(facts.star.name)} · ${facts.star.n} ${L('درس', 'lessons')}</div>` : ''}
${quiet.length ? `<div style="background:#fff3f2;border:1px solid #f6cfcc;border-radius:16px;padding:12px 16px;margin-top:8px"><b>${L('بلا نشاط', 'No activity')}:</b> ${facts.quiet.map(esc).join(L('، ', ', '))}</div>` : ''}
<div style="background:#fff;border-radius:16px;padding:6px 16px;margin-top:8px">
${rows.map(s => { const n = week.find(x => x.s === s).n, bad = s.status === 'behind'; return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #eef2f0"><tr><td style="padding:12px 0"><b>${esc(name(s))}</b><div style="font-size:12px;color:#5b6b65">${L('هذا الأسبوع', 'This week')}: ${n} ${L('درس', 'lessons')} · ${bad ? `<span style="color:#c4302b">${L(`متأخر ${-s.gap} درس`, `${-s.gap} behind`)}</span>` : s.status === 'ahead' ? L(`متقدّم بـ ${s.gap}`, `${s.gap} ahead`) : L('في موعده', 'On track')}</div></td><td style="padding:12px 0;width:190px" align="${lang === 'ar' ? 'left' : 'right'}"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td>${bar(s.all.ratio, bad)}</td><td style="padding:0 8px;font-weight:700;font-size:13px" dir="ltr">${Math.round(s.all.ratio * 100)}%</td></tr></table></td></tr></table>` }).join('')}
</div>
<div style="font-size:12px;color:#5b6b65;text-align:center;margin-top:14px">Learning Hub</div>
</div></body></html>`
  return { subject, text, html, facts }
}
