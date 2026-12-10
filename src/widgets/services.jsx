import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Fig } from './basics.jsx'

const L = (ar, en) => ({ ar, en })
const box = { border: '1px solid var(--line)', borderRadius: 10, padding: '10px 12px', background: 'var(--surface-2)' }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function Raid() {
  const { p } = useT()
  const [lvl, setLvl] = useState(1), [failed, setFailed] = useState(false), [size, setSize] = useState(1)
  const g = useRef()
  const blocks = ['A1', 'A2', 'A3', 'A4']
  const d1 = lvl === 0 ? ['A1', 'A3'] : blocks, d2 = lvl === 0 ? ['A2', 'A4'] : blocks
  useEffect(() => { if (g.current && !still()) gsap.from(g.current.querySelectorAll('.blk'), { y: -20, opacity: 0, stagger: 0.05, duration: 0.35 }) }, [lvl])
  const lost = failed && lvl === 0
  const disk = (name, data, dead) => <g>
    <rect x={name === 'sdb' ? 40 : 250} y="20" width="150" height="190" rx="14" fill={dead ? 'var(--bad-soft)' : 'var(--surface-2)'} stroke={dead ? 'var(--bad)' : 'var(--line)'} strokeWidth="2" />
    <text x={name === 'sdb' ? 115 : 325} y="44" textAnchor="middle" fontFamily="var(--mono)" fontWeight="700" fill="var(--text)">/dev/{name}1 {dead ? '✕' : ''}</text>
    {data.map((b, i) => <g key={b + i} className="blk"><rect x={(name === 'sdb' ? 60 : 270)} y={58 + i * 36} width="110" height="28" rx="6" fill={dead ? 'var(--line)' : lvl === 0 ? 'var(--gold)' : 'var(--accent)'} /><text x={(name === 'sdb' ? 115 : 325)} y={77 + i * 36} textAnchor="middle" fontFamily="var(--mono)" fontSize="13" fill={dead ? 'var(--muted)' : lvl === 0 ? '#1a1300' : '#fff'}>{b}</text></g>)}
  </g>
  return <Fig title={p(L('RAID 0 ضد RAID 1', 'RAID 0 vs RAID 1'))} cap={p(L('اختار المستوى، وبعدين «وقّع هارد» وشوف الداتا.', 'Choose a level, then fail a disk and watch the data.'))}>
    <div className="row"><div className="seg">{[0, 1].map(v => <button key={v} aria-pressed={lvl === v} onClick={() => { setLvl(v); setFailed(false) }}>RAID {v}</button>)}</div>
      <button className="btn sm ghost" onClick={() => setFailed(f => !f)}>{failed ? p(L('رجّع الهارد', 'Restore disk')) : p(L('وقّع /dev/sdc', 'Fail /dev/sdc'))}</button>
      <label className="row muted">{p(L('حجم كل هارد', 'Each disk'))} <select value={size} onChange={e => setSize(+e.target.value)} style={{ minHeight: 40, borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--text)' }}>{[1, 2, 4].map(v => <option key={v} value={v}>{v} TB</option>)}</select></label></div>
    <svg viewBox="0 0 440 220" ref={g} direction="ltr" role="img">{disk('sdb', d1, false)}{disk('sdc', d2, failed)}</svg>
    <div className="grid2">
      <div style={box}><b>{p(L('المساحة المتاحة', 'Usable space'))}</b><div className="mono" style={{ fontSize: 24 }}>{lvl === 0 ? size * 2 : size} TB</div><span className="muted">{lvl === 0 ? p(L('striping: الاتنين مع بعض', 'striping: combined')) : p(L('mirror: نسخة مطابقة', 'mirror: identical copy'))}</span></div>
      <div className={'callout ' + (lost ? 'bad' : failed ? 'ok' : 'info')}><b>{!failed ? p(L(lvl === 0 ? 'أسرع، بس مفيش حماية' : 'حماية من وقوع هارد', lvl === 0 ? 'Faster, no protection' : 'Protected against a disk failure')) : lost ? p(L('الداتا راحت: نص كل ملف كان على الهارد اللي وقع', 'Data lost: half of every file was on the dead disk')) : p(L('الداتا سليمة على /dev/sdb. غيّر الهارد والجديد يتزامن.', 'Data intact on /dev/sdb. Replace the disk and it resyncs.'))}</b></div>
    </div>
  </Fig>
}

export function Samba() {
  const { p } = useT()
  const [o, setO] = useState({ browseable: true, guest: false, writeable: true, hide: true })
  const t = k => setO(s => ({ ...s, [k]: !s[k] }))
  const conf = `[hello]\n   path = /mnt/sdb\n   browseable = ${o.browseable ? 'yes' : 'no'}\n   guest ok = ${o.guest ? 'yes' : 'no'}\n   writeable = ${o.writeable ? 'yes' : 'no'}\n   valid users = bob liam\n   hide unreadable = ${o.hide ? 'yes' : 'no'}`
  const res = [
    o.browseable ? L('يظهر في Network على ويندوز', 'Shows up in Windows Network') : L('مخفي، بس تقدر تكتب \\\\testserv\\hello', 'Hidden, but \\\\testserv\\hello still works'),
    o.guest ? L('يدخل من غير باسورد (guest)', 'No password needed (guest)') : L('بيطلب يوزر وباسورد Samba (bob أو liam)', 'Prompts for Samba user (bob or liam)'),
    o.writeable ? L('يقدر يحفظ ملفات', 'Can save files') : L('قراية بس: «You don’t have permission to save»', 'Read-only: "You don’t have permission to save"'),
    o.hide ? L('الملفات اللي مالوش صلاحية عليها مش بتظهر أصلًا', 'Files he can’t read are invisible') : L('بيشوف كل الملفات حتى اللي مش هيفتحها', 'Sees every file, even unreadable ones')
  ]
  return <Fig title={p(L('Share على Samba: جرّب الإعدادات', 'A Samba share: try the settings'))} cap={p(L('بعد أي تعديل: sudo service smbd restart', 'After edits: sudo service smbd restart'))}>
    <div className="chips">{[['browseable', 'browseable'], ['guest', 'guest ok'], ['writeable', 'writeable'], ['hide', 'hide unreadable']].map(([k, n]) => <button key={k} className="chip mono" aria-pressed={o[k]} onClick={() => t(k)}>{n}</button>)}</div>
    <div className="grid2"><pre className="code">{conf}</pre><ul className="dots" style={{ alignSelf: 'center' }}>{res.map((r, i) => <li key={i}>{p(r)}</li>)}</ul></div>
  </Fig>
}

const DOW = { ar: ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }
function match(field, v, max) {
  if (field === '*') return true
  return field.split(',').some(part => {
    const [range, stepS] = part.split('/'); const step = stepS ? +stepS : 1
    let a, b
    if (range === '*') { a = 0; b = max } else if (range.includes('-')) { [a, b] = range.split('-').map(Number) } else { a = b = +range }
    return v >= a && v <= b && (v - a) % step === 0
  })
}
export function Cron() {
  const { p, lang } = useT()
  const presets = ['55 17 * * 5', '0 6 * * 1', '*/15 * * * *', '0 2 * * *', '* * * * *']
  const [expr, setExpr] = useState('55 17 * * 5')
  const f = expr.trim().split(/\s+/)
  const valid = f.length === 5 && f.every(x => /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/.test(x))
  const next = useMemo(() => {
    if (!valid) return []
    const out = [], d = new Date(); d.setSeconds(0, 0)
    for (let i = 0; i < 60 * 24 * 370 && out.length < 3; i++) {
      d.setMinutes(d.getMinutes() + 1)
      if (match(f[0], d.getMinutes(), 59) && match(f[1], d.getHours(), 23) && match(f[2], d.getDate(), 31) && match(f[3], d.getMonth() + 1, 12) && match(f[4], d.getDay(), 6)) out.push(new Date(d))
    }
    return out
  }, [expr])
  const names = [L('دقيقة', 'minute'), L('ساعة', 'hour'), L('يوم في الشهر', 'day of month'), L('شهر', 'month'), L('يوم في الأسبوع (0 = الأحد)', 'day of week (0 = Sun)')]
  const sentence = () => {
    if (!valid) return p(L('الصيغة مش صح: 5 خانات مفصولة بمسافة', 'Invalid: five space-separated fields'))
    const [m, h, dom, mon, dow] = f
    const time = m === '*' && h === '*' ? p(L('كل دقيقة', 'every minute')) : m.startsWith('*/') ? p(L(`كل ${m.slice(2)} دقيقة`, `every ${m.slice(2)} minutes`)) : h === '*' ? p(L(`الدقيقة ${m} من كل ساعة`, `at minute ${m} of every hour`)) : p(L(`الساعة ${h.padStart(2, '0')}:${m.padStart(2, '0')}`, `at ${h.padStart(2, '0')}:${m.padStart(2, '0')}`))
    const day = dow !== '*' && /^\d$/.test(dow) ? p(L(`كل ${DOW.ar[+dow]}`, `every ${DOW.en[+dow]}`)) : dom !== '*' ? p(L(`يوم ${dom} من الشهر`, `on day ${dom} of the month`)) : p(L('كل يوم', 'every day'))
    const month = mon !== '*' ? p(L(` في شهر ${mon}`, ` in month ${mon}`)) : ''
    return `${time}، ${day}${month}`.replace('، ', lang === 'ar' ? '، ' : ', ')
  }
  return <Fig title={p(L('مفسّر cron', 'cron explainer'))} cap={p(L('اكتب أي توقيت أو اختار مثال من الكورس.', 'Type a schedule or pick an example from the course.'))}>
    <div className="chips ltr">{presets.map(x => <button key={x} className="chip mono" aria-pressed={expr === x} onClick={() => setExpr(x)}>{x}</button>)}</div>
    <input type="text" className="ltr" value={expr} onChange={e => setExpr(e.target.value)} style={{ fontFamily: 'var(--mono)', fontSize: 20 }} aria-label="cron expression" />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: 4 }} className="ltr">{names.map((n, i) => <div key={i} style={{ ...box, padding: 6, textAlign: 'center' }}><b className="mono" style={{ fontSize: 18 }}>{f[i] ?? '?'}</b><div className="muted" style={{ fontSize: 12, lineHeight: 1.3 }} dir={lang === 'ar' ? 'rtl' : 'ltr'}>{p(n)}</div></div>)}</div>
    <div className={'callout ' + (valid ? 'ok' : 'bad')}><b>{sentence()}</b>{next.length > 0 && <span className="muted">{p(L('المرات الجاية: ', 'Next runs: '))}{next.map(d => d.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })).join(' · ')}</span>}</div>
  </Fig>
}

export function Mitm() {
  const { p } = useT()
  const [attack, setAttack] = useState(false)
  const g = useRef()
  useEffect(() => {
    if (!g.current || still()) return
    const ctx = gsap.context(() => { gsap.fromTo('.pkt', { x: 0 }, { x: attack ? 150 : 300, duration: 1.4, repeat: -1, ease: 'none' }) }, g)
    return () => ctx.revert()
  }, [attack])
  return <Fig title={p(L('هجوم man-in-the-middle', 'Man-in-the-middle attack'))} cap={p(L('SSH بيحفظ بصمة السيرفر. لو اتغيّرت: Cancel.', 'SSH remembers the server fingerprint. If it changes: cancel.'))}>
    <div className="seg"><button aria-pressed={!attack} onClick={() => setAttack(false)}>{p(L('اتصال سليم', 'Normal'))}</button><button aria-pressed={attack} onClick={() => setAttack(true)}>{p(L('فيه حد في النص', 'Attacker in the middle'))}</button></div>
    <svg viewBox="0 0 440 150" ref={g} direction="ltr" role="img">
      <rect x="10" y="45" width="100" height="60" rx="10" fill="var(--surface-2)" stroke="var(--line)" /><text x="60" y="80" textAnchor="middle" fontWeight="700" fill="var(--text)">{p(L('انت', 'You'))}</text>
      <rect x="330" y="45" width="100" height="60" rx="10" fill="var(--flag-800)" /><text x="380" y="80" textAnchor="middle" fontWeight="700" fill="#fff">Server</text>
      {attack && <g><rect x="170" y="40" width="100" height="70" rx="10" fill="var(--bad-soft)" stroke="var(--bad)" strokeWidth="2" /><text x="220" y="72" textAnchor="middle" fontWeight="700" fill="var(--bad)">{p(L('المهاجم', 'Attacker'))}</text><text x="220" y="92" textAnchor="middle" fontSize="11" fill="var(--bad)">{p(L('عامل نفسه السيرفر', 'pretends to be server'))}</text></g>}
      <line x1="112" y1="75" x2={attack ? 168 : 328} y2="75" stroke="var(--accent)" strokeDasharray="5 5" />
      {attack && <line x1="272" y1="75" x2="328" y2="75" stroke="var(--bad)" strokeDasharray="5 5" />}
      <g className="pkt"><rect x="112" y="64" width="34" height="22" rx="5" fill="var(--gold)" /><text x="129" y="79" textAnchor="middle" fontSize="11" fill="#1a1300">🔑</text></g>
    </svg>
    <pre className="code">{attack ? '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nIT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!\nHost key verification failed.' : '$ ssh ahmed@10.0.0.15\nahmed@10.0.0.15\'s password:\nWelcome to Ubuntu 22.04 LTS'}</pre>
    <div className={'callout ' + (attack ? 'bad' : 'ok')}><b>{attack ? p(L('متكملش. اقفل وبلّغ Poula أو الـ IT. متمسحش السطر من known_hosts إلا لو متأكد إن السيرفر اتسطّب من جديد.', 'Stop. Disconnect and tell Poula/IT. Only clear known_hosts if you know the server was rebuilt.')) : p(L('البصمة زي المحفوظة، كمّل عادي.', 'Fingerprint matches; carry on.'))}</b></div>
  </Fig>
}

export function WebRequest() {
  const { p } = useT()
  const [svc, setSvc] = useState('apache')
  const S = svc === 'apache'
    ? { url: 'http://10.0.0.15', port: 80, prog: 'apache2', file: '/var/www/html/index.html', chk: ['sudo service apache2 status', 'ss -tulpn | grep :80', 'curl -I http://localhost'] }
    : { url: 'http://10.0.0.15:8080/geoserver', port: 8080, prog: 'docker: geoserver', file: '/opt/geoserver/data_dir', chk: ['docker ps --filter name=geoserver', 'ss -tulpn | grep :8080', 'curl -I http://localhost:8080/geoserver/', 'docker logs --tail 50 geoserver'] }
  return <Fig title={p(L('الطلب بيوصل للصفحة إزاي', 'How a request reaches the page'))} cap={p(L('نفس طريقة الفحص بالظبط هتستخدمها في مهمة الأسبوع مع GeoServer.', 'You’ll use exactly this check for GeoServer in the weekly task.'))}>
    <div className="seg"><button aria-pressed={svc === 'apache'} onClick={() => setSvc('apache')}>Apache ({p(L('الكورس', 'course'))})</button><button aria-pressed={svc === 'geo'} onClick={() => setSvc('geo')}>GeoServer ({p(L('شغلك', 'your job'))})</button></div>
    <div className="ltr" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 6, alignItems: 'stretch' }}>
      {[['Browser', S.url], ['Port', String(S.port)], ['Service', S.prog], ['Files', S.file]].map(([a, b], i) => <div key={i} style={{ ...box, textAlign: 'center', background: i === 2 ? 'var(--accent-soft)' : 'var(--surface-2)' }}><b>{a}</b><div className="mono" style={{ fontSize: 12, overflowWrap: 'anywhere' }}>{b}</div></div>)}
    </div>
    <pre className="code">{S.chk.map(c => '$ ' + c).join('\n')}</pre>
  </Fig>
}
