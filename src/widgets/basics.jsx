import { useEffect, useRef, useState } from 'react'
import Seg from '../components/Seg.jsx'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'

import { reduce as still } from '../lib/motion.js'
export function Fig({ title, cap, children }) {
  return <figure className="fig" style={{ margin: 0 }}><h4>{title}</h4>{children}{cap && <figcaption className="cap">{cap}</figcaption>}</figure>
}
const L = (ar, en) => ({ ar, en })
const box = { border: '1px solid var(--line)', borderRadius: 10, padding: '10px 12px', background: 'var(--surface-2)' }

export function Roadmap() {
  const { p } = useT()
  const steps = [L('التجهيز والتثبيت', 'Prepare & install'), L('الـ shell والأوامر', 'Shell & commands'), L('إدارة النظام', 'System management'), L('خدمات: Apache · Samba · RAID · SSH', 'Services: Apache · Samba · RAID · SSH')]
  return <Fig title={p(L('خريطة الكورس', 'Course roadmap'))}>
    <ol style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, listStyle: 'none', padding: 0, margin: 0 }}>
      {steps.map((s, i) => <li key={i} style={{ ...box, display: 'flex', gap: 10, alignItems: 'center' }}><b className="mono" style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--accent)', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}>{i + 1}</b><span>{p(s)}</span></li>)}
    </ol>
  </Fig>
}

export function ClientServer() {
  const { p } = useT()
  const [kind, setKind] = useState('web')
  const g = useRef()
  const K = {
    file: { req: L('أرسل report.xlsx', 'get report.xlsx'), res: L('ها هو الملف', 'here is the file'), srv: 'File server' },
    web: { req: 'GET google.com', res: L('صفحة Google', 'Google home page'), srv: 'Web server' },
    mail: { req: L('أرسل بريدًا إلكترونيًا', 'send email'), res: L('سُلّم إلى سيرفر الطرف الآخر', 'handed to their mail server'), srv: 'Mail server' }
  }[kind]
  useEffect(() => {
    if (!g.current || still()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.4 })
      tl.fromTo('.rq', { x: 0, opacity: 1 }, { x: 250, duration: 1.1, ease: 'power1.inOut' })
        .set('.rq', { opacity: 0 })
        .fromTo('.rs', { x: 0, opacity: 1 }, { x: -250, duration: 1.1, ease: 'power1.inOut' })
        .set('.rs', { opacity: 0 })
    }, g)
    return () => ctx.revert()
  }, [kind])
  return <Fig title={p(L('Client يطلب، وServer يرد', 'Client asks, server answers'))} cap={p(L('اختر نوع السيرفر وشاهد الطلب والرد.', 'Pick a server type to see request and response.'))}>
    <div className="chips">{['file', 'web', 'mail'].map(k => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === 'file' ? 'File' : k === 'web' ? 'Web' : 'Mail'} server</button>)}</div>
    <svg viewBox="0 0 440 170" ref={g} role="img" aria-label="client server diagram" direction="ltr">
      <rect x="10" y="50" width="110" height="70" rx="10" fill="var(--surface-2)" stroke="var(--line)" />
      <text x="65" y="80" textAnchor="middle" fill="var(--text)" fontSize="15" fontWeight="700">Client</text>
      <text x="65" y="102" textAnchor="middle" fill="var(--muted)" fontSize="12">{p(L('جهازك', 'your PC'))}</text>
      <rect x="320" y="30" width="110" height="110" rx="10" fill="var(--flag-800)" />
      {[0, 1, 2, 3].map(i => <rect key={i} x="335" y={45 + i * 20} width="80" height="10" rx="3" fill={i % 2 ? 'var(--flag-600)' : 'var(--gold)'} opacity=".9" />)}
      <text x="375" y="158" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">{K.srv}</text>
      <line x1="125" y1="72" x2="315" y2="72" stroke="var(--accent)" strokeDasharray="5 5" />
      <line x1="315" y1="100" x2="125" y2="100" stroke="var(--gold)" strokeDasharray="5 5" />
      <g className="rq"><circle cx="130" cy="72" r="7" fill="var(--accent)" /></g>
      <g className="rs"><circle cx="310" cy="100" r="7" fill="var(--gold)" /></g>
      <text x="220" y="62" textAnchor="middle" fill="var(--accent-ink)" fontSize="13">{p(K.req)}</text>
      <text x="220" y="122" textAnchor="middle" fill="var(--gold-ink)" fontSize="13">{p(K.res)}</text>
    </svg>
  </Fig>
}

export function ShellLayers() {
  const { p } = useT()
  const layers = [[L('أنت', 'You'), 'ls -l', 'var(--gold)'], ['Shell (Bash)', L('يترجم أوامرك', 'interprets commands'), 'var(--flag-400)'], ['Kernel', L('قلب النظام', 'core of the OS'), 'var(--flag-600)'], ['Hardware', 'CPU · RAM · Disk', 'var(--flag-900)']]
  return <Fig title={p(L('بماذا يمر أمرك؟', 'Where does your command go?'))}>
    <div style={{ display: 'grid', gap: 6 }}>
      {layers.map(([a, b, c], i) => <div key={i} style={{ marginInline: i * 14, padding: '10px 14px', borderRadius: 10, background: c, color: i === 0 ? '#1a1300' : '#fff', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><b>{p(a)}</b><span className={typeof b === 'string' ? 'mono' : ''}>{p(b)}</span></div>)}
    </div>
  </Fig>
}

export function KernelHouse() {
  const { p } = useT()
  return <Fig title={p(L('Kernel = الأساس، Distro = البيت', 'Kernel = foundation, distro = house'))} cap={p(L('تشبيه المدرّس: الأساس نفسه، وبيوت مختلفة.', 'The instructor’s analogy: one foundation, many houses.'))}>
    <svg viewBox="0 0 440 230" role="img" direction="ltr">
      {[['Lubuntu', 70], ['Xubuntu', 190], ['Kubuntu', 310]].map(([n, x]) => <g key={n}><polygon points={`${x},70 ${x + 60},30 ${x + 120},70`} fill="var(--gold)" opacity=".9" /><text x={x + 60} y="63" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1a1300">{n}</text></g>)}
      <rect x="60" y="72" width="380" height="44" rx="6" fill="var(--flag-500)" /><text x="250" y="100" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">Ubuntu</text>
      <rect x="40" y="120" width="400" height="44" rx="6" fill="var(--flag-700)" /><text x="240" y="148" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="700">Debian</text>
      <rect x="10" y="168" width="430" height="52" rx="6" fill="var(--flag-950)" /><text x="225" y="200" textAnchor="middle" fill="var(--gold)" fontSize="17" fontWeight="700">Linux kernel</text>
    </svg>
  </Fig>
}

export function Bits() {
  const { p } = useT()
  const [os, setOs] = useState(64), [cpu, setCpu] = useState(32)
  const ok = os <= cpu
  return <Fig title={p(L('هل سيعمل أم لا؟ 32-bit و64-bit', 'Will it run? 32 vs 64-bit'))}>
    <div className="row"><span>{p(L('النظام', 'OS'))}</span><Seg size="sm" className="ltr" value={os} onChange={setOs} items={[32, 64].map(v => ({ id: v, label: v + '-bit' }))} />
      <span>{p(L('المعالج', 'CPU'))}</span><Seg size="sm" className="ltr" value={cpu} onChange={setCpu} items={[32, 64].map(v => ({ id: v, label: v + '-bit' }))} /></div>
    <div className={'callout ' + (ok ? 'ok' : 'bad')}><b>{ok ? p(L('سيعمل ✓', 'It runs ✓')) : p(L('لن يعمل: شاشة سوداء أو error', 'It won’t run: black screen or arch error'))}</b></div>
  </Fig>
}

export function InstallFlow() {
  const { p } = useT()
  const s = [[L('Boot menu', 'Boot menu'), 'CD / USB'], [L('اللغة ولوحة المفاتيح', 'Language & keyboard'), 'English (US)'], [L('الشبكة', 'Network'), 'eth0 / wlan0'], ['Hostname', 'testserv'], [L('المستخدم وكلمة المرور', 'User & password'), '8+ chars, Aa1!'], [L('تقسيم القرص', 'Partitioning'), 'Guided – entire disk'], [L('التحديثات', 'Updates'), 'security: automatic'], [L('البرامج (Space)', 'Software (Space)'), 'OpenSSH · Samba · DNS · Print'], ['GRUB', 'master boot record']]
  return <Fig title={p(L('خطوات التثبيت', 'Install steps'))}>
    <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
      {s.map(([a, b], i) => <li key={i} style={{ display: 'grid', gridTemplateColumns: '28px 1fr auto', gap: 10, alignItems: 'center', ...box, padding: '6px 10px' }}><b className="mono" style={{ color: 'var(--accent-ink)' }}>{i + 1}</b><span>{p(a)}</span><span className="c">{b}</span></li>)}
    </ol>
  </Fig>
}

export function Password() {
  const { p } = useT()
  const [v, setV] = useState('')
  const checks = [[v.length >= 8, L('8 أحرف أو أكثر', '8+ characters')], [/[A-Z]/.test(v) && /[a-z]/.test(v), L('أحرف كبيرة وصغيرة', 'Upper & lower case')], [/\d/.test(v), L('رقم', 'A digit')], [/[^A-Za-z0-9]/.test(v), L('رمز', 'A symbol')], [v && !/(password|ubuntu|admin|qwerty|1234)/i.test(v), L('ليست كلمة معروفة', 'Not a common word')]]
  const n = checks.filter(c => c[0]).length
  return <Fig title={p(L('جرّب قوة كلمة مرور (لا تُحفظ)', 'Test a password (never saved)'))} cap={p(L('لا تكتب كلمة مرورك الحقيقية هنا. جرّب أمثلة.', 'Don’t type your real password; try examples.'))}>
    <input type="text" value={v} onChange={e => setV(e.target.value)} placeholder="J3r!cH04b$#" autoComplete="off" className="ltr" />
    <div className="bar"><i style={{ width: n * 20 + '%', background: n < 3 ? 'var(--bad)' : n < 5 ? 'var(--gold)' : 'var(--accent)' }} /></div>
    <div className="chips">{checks.map(([ok, l], i) => <span key={i} className={'pill' + (ok ? ' ok' : '')}>{ok ? '✓' : '○'} {p(l)}</span>)}</div>
  </Fig>
}

export function SudoFlow() {
  const { p } = useT()
  const [sudo, setSudo] = useState(false)
  return <Fig title={p(L('مع sudo ودونه', 'With and without sudo'))}>
    <Seg size="sm" className="mono ltr" value={sudo ? 1 : 0} onChange={v => setSudo(!!v)} items={[{ id: 0, label: 'apt update' }, { id: 1, label: 'sudo apt update' }]} />
    <pre className="code">{sudo ? '$ sudo apt update\n[sudo] password for cody: ••••••••\nHit:1 http://archive.ubuntu.com/ubuntu jammy InRelease\nReading package lists... Done' : '$ apt update\nE: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nW: Problem unlinking ... are you root?'}</pre>
    <div className={'callout ' + (sudo ? 'ok' : 'warn')}><b>{sudo ? p(L('نجح: كلمة مرورك أنت، وصلاحية root لهذا الأمر فقط', 'Works: your password, root for this command only')) : p(L('رُفض: يلزم صلاحية root. وهذا جيد، فهو يحميك من الخطأ.', 'Refused: needs root — which protects you from mistakes.'))}</b></div>
  </Fig>
}

const TREE = [
  { d: '/', ar: 'جذر الشجرة (root directory)', en: 'Top of the tree' },
  { d: '/etc', ar: 'ملفات الإعدادات (hostname, fstab, samba…)', en: 'Configuration files' },
  { d: '/home/cody', ar: 'مجلد منزلك (~)', en: 'Your home (~)' },
  { d: '/var/log', ar: 'الـ logs (syslog…)', en: 'Log files' },
  { d: '/var/www/html', ar: 'ملفات موقع Apache', en: 'Apache web root' },
  { d: '/mnt', ar: 'أماكن تركيب الأقراص', en: 'Mount points' },
  { d: '/dev', ar: 'الأجهزة: sda، sdb…', en: 'Devices: sda, sdb…' },
  { d: '/bin', ar: 'البرامج الأساسية (bash, ls…)', en: 'Core programs' },
  { d: '/root', ar: 'منزل الـ root (وليس /)', en: 'root’s home (not /)' }
]
export function FsTree() {
  const { p } = useT()
  const [sel, setSel] = useState(2)
  const it = TREE[sel]
  return <Fig title={p(L('شجرة الملفات في Linux', 'The Linux directory tree'))} cap={p(L('اضغط على أي مجلد.', 'Click any folder.'))}>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 12 }} className="ltr">
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontFamily: 'var(--mono)', fontSize: 14 }}>
        {TREE.map((t, i) => <li key={t.d}><button onClick={() => setSel(i)} style={{ border: 0, background: sel === i ? 'var(--accent-soft)' : 'transparent', color: sel === i ? 'var(--accent-ink)' : 'var(--text)', padding: '4px 8px', borderRadius: 6, width: '100%', textAlign: 'left', paddingLeft: 8 + (t.d.split('/').length - 2) * 16, minHeight: 34 }}>📁 {t.d === '/' ? '/' : t.d.split('/').pop()}</button></li>)}
      </ul>
      <div style={box} dir={useT().isAr ? 'rtl' : 'ltr'}><code className="c">{it.d}</code><p style={{ marginTop: 8 }}>{p(it)}</p><pre className="code" style={{ marginTop: 8 }}>{`$ cd ${it.d === '/home/cody' ? '~' : it.d}\n$ pwd\n${it.d}`}</pre></div>
    </div>
  </Fig>
}

export function TabComplete() {
  const { p } = useT()
  const [n, setN] = useState(0)
  const frames = ['$ cd pos', '$ cd pos⇥\npostinst  postrm', '$ cd posti⇥', '$ cd postinst.d/']
  return <Fig title={p(L('زر TAB يوفّر عليك الكتابة', 'TAB saves typing'))}>
    <pre className="code">{frames[n]}</pre>
    <div className="row"><button className="btn sm ghost" onClick={() => setN((n + 1) % frames.length)}>{p(L('الخطوة التالية ⇥', 'Next step ⇥'))}</button><span className="muted">{n + 1}/{frames.length}</span></div>
  </Fig>
}

export function PipeFlow() {
  const { p } = useT()
  const g = useRef()
  const lines = ['Mar 12 boot ok', 'Mar 12 usb register', 'Mar 13 cron run', 'Mar 13 device register', 'Mar 13 ssh login']
  useEffect(() => {
    if (!g.current || still()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 })
      tl.fromTo('.pk', { x: 0, opacity: 1 }, { x: 150, duration: 0.9, stagger: 0.15 })
        .to('.pk.keep', { x: 300, duration: 0.9, stagger: 0.15 })
        .to('.pk:not(.keep)', { opacity: 0, duration: 0.3 }, '<')
    }, g)
    return () => ctx.revert()
  }, [])
  return <Fig title={p(L('الـ pipe: مخرجات أمر تدخل إلى أمر آخر', 'The pipe: output into input'))} cap={p(L('cat يُخرج كل الأسطر، وgrep يمرّر ما يحتوي على register فقط، وless يعرضها في صفحات.', 'cat emits every line, grep passes only "register", less pages it.'))}>
    <svg viewBox="0 0 440 190" ref={g} direction="ltr" role="img">
      {[['cat syslog', 10], ['grep register', 160], ['less', 310]].map(([t, x], i) => <g key={i}><rect x={x} y="20" width="120" height="44" rx="8" fill={i === 1 ? 'var(--gold)' : 'var(--flag-700)'} /><text x={x + 60} y="47" textAnchor="middle" fontFamily="var(--mono)" fontSize="13" fontWeight="600" fill={i === 1 ? '#1a1300' : '#fff'}>{t}</text></g>)}
      <text x="145" y="47" textAnchor="middle" fontSize="20" fill="var(--accent)" fontWeight="700">|</text>
      <text x="295" y="47" textAnchor="middle" fontSize="20" fill="var(--accent)" fontWeight="700">|</text>
      {lines.map((l, i) => <g key={i} className={'pk' + (l.includes('register') ? ' keep' : '')}><rect x="10" y={80 + i * 21} width="122" height="17" rx="4" fill={l.includes('register') ? 'var(--accent)' : 'var(--line)'} /><text x="16" y={93 + i * 21} fontSize="10.5" fontFamily="var(--mono)" fill={l.includes('register') ? '#fff' : 'var(--text-2)'}>{l}</text></g>)}
    </svg>
  </Fig>
}

export function CpMv() {
  const { p } = useT()
  const [st, setSt] = useState({ a: ['test1', 'copyme/'], b: [] })
  const [msg, setMsg] = useState('')
  const act = (kind) => {
    if (kind === 'reset') { setSt({ a: ['test1', 'copyme/'], b: [] }); setMsg(''); return }
    const parts = kind.split(' '), cmd = parts[0], rec = parts.includes('-R'), name = parts[parts.length - 1]
    if (!st.a.includes(name)) { setMsg(`${cmd}: cannot stat '${name}': No such file or directory`); return }
    if (cmd === 'cp' && name.endsWith('/') && !rec) { setMsg("cp: -r not specified; omitting directory 'copyme'"); return }
    setSt(s => ({ a: cmd === 'mv' ? s.a.filter(x => x !== name) : s.a, b: s.b.includes(name) ? s.b : [...s.b, name] }))
    setMsg('')
  }
  const col = (title, items) => <div style={{ ...box, minHeight: 110 }}><b className="mono">{title}</b><div className="chips" style={{ marginTop: 8 }}>{items.map(x => <span key={x} className="pill ok mono">{x}</span>)}</div></div>
  return <Fig title={p(L('cp أم mv؟ جرّب', 'cp or mv? Try it'))}>
    <div className="grid2">{col('~/new', st.a)}{col('~', st.b)}</div>
    <div className="chips ltr">{['cp test1', 'mv test1', 'cp copyme/', 'cp -R copyme/', 'reset'].map(k => <button key={k} className="chip mono" onClick={() => act(k)}>{k === 'reset' ? '↺' : k + ' ~'}</button>)}</div>
    {msg && <pre className="code">{msg}</pre>}
    {msg && <div className="muted">{p(msg.includes('cannot stat') ? L('الملف لم يعد في المجلد new لأن mv نقله. اضغط ↺ وابدأ من جديد', 'The file is no longer in ~/new because mv moved it. Press ↺ to start over') : L('المجلدات تحتاج إلى -R كي تُنسخ بكل ما بداخلها', 'Folders need -R to be copied with everything inside'))}</div>}
  </Fig>
}

export function Runlevels() {
  const { p } = useT()
  const R = [[0, L('مُطفأ (halt)', 'Halt'), 'shutdown -h now'], [1, L('Single user (مثل Safe Mode)', 'Single user (Safe Mode)'), 'rescue.target'], [2, L('العادي في Ubuntu', 'Normal on Ubuntu'), 'multi-user.target'], [3, L('مثل 2 في Ubuntu', 'Same as 2 on Ubuntu'), ''], [4, L('مثل 2', 'Same as 2'), ''], [5, L('مثل 2 (في distros أخرى: GUI)', 'Same as 2 (GUI elsewhere)'), 'graphical.target'], [6, L('Reboot', 'Reboot'), 'shutdown -r now']]
  const [s, setS] = useState(2)
  return <Fig title={p(L('الـ runlevels من 0 إلى 6', 'Runlevels 0–6'))}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4 }} className="ltr">{R.map(r => <button key={r[0]} onClick={() => setS(r[0])} style={{ minHeight: 48, borderRadius: 8, border: '1px solid var(--line)', background: s === r[0] ? 'var(--accent)' : r[0] === 0 || r[0] === 6 ? 'var(--bad-soft)' : 'var(--surface-2)', color: s === r[0] ? '#fff' : 'var(--text)', fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 18 }}>{r[0]}</button>)}</div>
    <div style={box}><b>{p(R[s][1])}</b>{R[s][2] && <div className="muted" style={{ marginTop: 4 }}>{p(L('المقابل الحديث / الأمر الآمن:', 'Modern / safe equivalent:'))} <code className="c">{R[s][2]}</code></div>}</div>
  </Fig>
}
