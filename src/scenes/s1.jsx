// Section 1 scenes — Introduction & installation (lessons l-1-1 … l-1-6). DESIGN.md §4.3 briefs.
// Every scene: <Scene> + primitives in a 640×320 viewBox, state in the component, visible controls under/above the SVG.
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Scene, Seg, Stepper, Note } from '../illustrations/Scene.jsx'
import { Server, Rack, Laptop, Disk, Link, Cloud, TermWin, FolderBox, ShieldMark, Person, GlobeMark, Router, Halo, Slab, Usb, Tag, Shadow, Box3, C, FitText } from '../illustrations/primitives.jsx'
import { reduce, shake, countUp } from '../lib/motion.js'
import { useT } from '../lib/i18n.jsx'

const L = (ar, en) => ({ ar, en })
/** Segmented-control label: Arabic must not render in the mono font. */
const lbl = s => /[\u0600-\u06FF]/.test(String(s)) ? <span style={{ fontFamily: 'var(--font)' }}>{s}</span> : s

/** Pop / rise an SVG group when `deps` change (respects reduced motion). */
function usePop(ref, deps, from = { y: -12, opacity: 0 }) {
  useEffect(() => {
    if (!ref.current || reduce()) return
    const tw = gsap.fromTo(ref.current, from, { y: 0, x: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.7)', transformOrigin: '50% 50%', clearProps: 'transform,opacity' })
    return () => tw.kill()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}

const clickable = (onClick) => onClick ? { onClick, style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onClick() } : {}

/* ───────────────────────── l-1-1 · Course introduction (journey strip) ───────────────────────── */
const SECTIONS = [
  { id: 's1', cx: 80, name: L('مقدمة وتثبيت', 'Intro & install'), lessons: 6, min: 57, what: L('تفهم السيرفر وLinux وUbuntu، وتجهّز فلاشة وتثبّت Ubuntu Server.', 'Understand servers, Linux and Ubuntu, prepare a USB stick and install Ubuntu Server.') },
  { id: 's2', cx: 240, name: L('اليوم الأول: الأساسيات', 'Day 1: basics'), lessons: 9, min: 89, what: L('أول يوم داخل الـ shell: sudo، والتنقّل بين المجلدات، وقراءة الملفات، وgrep والـ pipe، وcp وmv.', 'First day in the shell: sudo, moving around, reading files, grep and pipes, cp and mv.') },
  { id: 's3', cx: 400, name: L('اليوم الثاني: إدارة النظام', 'Day 2: management'), lessons: 10, min: 77, what: L('الوقت، والمستخدمون والمجموعات، وapt، والشبكة، والصلاحيات، والأقراص وfstab.', 'Date & time, users and groups, apt, networking, permissions, disks and fstab.') },
  { id: 's4', cx: 560, name: L('اليوم الثالث: خدمات حقيقية', 'Day 3: services'), lessons: 7, min: 53, what: L('خدمات حقيقية: RAID 1 باستخدام mdadm، وSamba، وcron، وSSH، وApache.', 'Real services: RAID 1 with mdadm, Samba, cron, SSH and Apache.') }
]

function SceneCourseIntro() {
  const { p } = useT()
  const [sel, setSel] = useState(0)
  const refs = [useRef(), useRef(), useRef(), useRef()]
  useEffect(() => {
    const g = refs[sel].current
    if (!g || reduce()) return
    const tw = gsap.fromTo(g, { y: -8 }, { y: 0, duration: 0.55, ease: 'bounce.out', clearProps: 'transform' })
    return () => tw.kill()
  }, [sel]) // eslint-disable-line react-hooks/exhaustive-deps
  const s = SECTIONS[sel]
  const total = SECTIONS.reduce((a, b) => a + b.min, 0)
  return <Scene title={p(L('خريطة الكورس: 4 محطات', 'Course roadmap: 4 stops'))} desc={p(L('من فلاشة التثبيت إلى سيرفر يعمل عليه Apache وSamba وRAID وSSH. اضغط على محطة.', 'From the install USB to a server running Apache, Samba, RAID and SSH. Pick a stop.'))}
    controls={<Seg value={sel} onChange={setSel} ariaLabel="section" items={SECTIONS.map((x, i) => ({ v: i, label: lbl(`${i + 1} · ${p(x.name)}`) }))} />}
    legend={<Note tone={sel === 0 ? 'gold' : 'info'}><b>{p(s.name)}</b> — {p(s.what)} {sel === 0 && p(L('لا تتخطَّ فيديوهات الجانب النظري: عليها أسئلة في الـ Review.', 'Don’t skip the theory videos: the review quiz asks about them.'))}</Note>}>
    <Tag x={320} y={22} text={p(L(`32 درسًا · ${Math.round(total / 60 * 10) / 10} ساعة · للمبتدئين تمامًا`, `32 lessons · ${Math.round(total / 60 * 10) / 10} h · total beginners`))} />
    {/* island platforms */}
    {SECTIONS.map((x, i) => <g key={x.id} {...clickable(() => setSel(i))}>
      <Shadow x={x.cx - 65} y={228} w={130} />
      <Box3 x={x.cx - 65} y={212} w={130} h={10} d={6} r={4} fill={i === sel ? 'var(--gold-soft)' : C.body} stroke={i === sel ? C.gold : C.edge} />
    </g>)}
    {/* the road: a gold packet walks across the four islands */}
    <Link from={[15, 217]} to={[625, 217]} kind="plain" packets={1} dur={6} width={2} />
    {sel != null && <Halo x={SECTIONS[sel].cx} y={217} r={30} />}
    {/* 1 · laptop with the ISO */}
    <g ref={refs[0]} {...clickable(() => setSel(0))}>
      <Laptop x={35} y={146} w={90} screen="browser" lines={['ubuntu.com']} accent={sel === 0} />
    </g>
    {/* 2 · server being installed */}
    <g ref={refs[1]} {...clickable(() => setSel(1))}>
      <Server x={205} y={112} w={70} h={96} bays={2} leds={2} state="busy" accent={sel === 1} />
      <Usb x={126} y={160} accent={sel === 1} />
      <Link from={[196, 171]} to={[205, 171]} kind="usb" curve="straight" width={2} />
    </g>
    {/* 3 · the shell */}
    <g ref={refs[2]} {...clickable(() => setSel(2))}>
      <TermWin x={328} y={128} w={112} h={80} lines={[{ t: 'ls -l', kind: 'cmd' }, { t: 'cd /etc', kind: 'cmd' }, { t: 'sudo apt', kind: 'cmd' }]} fontSize={10} />
    </g>
    {/* 4 · rack of services */}
    <g ref={refs[3]} {...clickable(() => setSel(3))}>
      <Rack x={510} y={58} w={100} units={4} lit={[0, 1, 2, 3]} busy={[0, 3]} />
      {['Apache', 'Samba', 'RAID 1', 'SSH'].map((n, i) => <Tag key={n} x={502} y={88 + i * 30} text={n} mono size={10} anchor="end" tone={sel === 3 ? 'gold' : 'neutral'} />)}
    </g>
    {SECTIONS.map((x, i) => <g key={x.id} {...clickable(() => setSel(i))}><Tag x={x.cx} y={248} text={p(x.name)} tone={i === sel ? 'gold' : 'neutral'} /></g>)}
    <Tag x={s.cx} y={280} text={p(L(`${s.lessons} دروس · ${s.min} دقيقة`, `${s.lessons} lessons · ${s.min} min`))} tone="gold" />
  </Scene>
}

/* ───────────────────────── l-1-2 · What is a server? (client ↔ server) ───────────────────────── */
const KINDS = {
  file: { label: L('File server', 'File server'), req: 'GET report.xlsx', res: L('وصل الملف', 'file delivered'), note: L('مخزن ملفات مركزي: يقرأ كل شخص ويكتب حسب صلاحياته. القرص يعمل طوال الوقت، لذلك يكون من فئة NAS-grade (مثل WD Red).', 'A central data bank: everyone reads/writes by permission. The disk never rests, so it is NAS-grade (e.g. WD Red).') },
  web: { label: L('Web server', 'Web server'), req: 'GET google.com', res: L('صفحة HTML', 'HTML page'), note: L('تكتب google.com في المتصفح، فيذهب الطلب إلى سيرفر Google ويعيد إليك الصفحة. وراء كل موقع في العالم سيرفر.', 'You type google.com, a request reaches Google’s server and the page comes back. Every website sits behind a server.') },
  mail: { label: L('Mail server', 'Mail server'), req: 'SMTP: send mail', res: L('سُلّم إلى سيرفر الطرف الآخر', 'relayed to their mail server'), note: L('ينتقل البريد الإلكتروني من سيرفرك إلى سيرفر الطرف الآخر، وليس من جهازك إلى جهازه مباشرة.', 'Mail hops from your mail server to theirs, never directly PC to PC.') }
}
const CLIENTS = [20, 112, 204]

function SceneClientServer() {
  const { p } = useT()
  const [kind, setKind] = useState('web')
  const [laptopSrv, setLaptopSrv] = useState(false)
  const badge = useRef(), srv = useRef()
  usePop(badge, [kind], { scale: 0, opacity: 0 })
  usePop(srv, [laptopSrv], { y: 16, opacity: 0 })
  useEffect(() => { if (laptopSrv) shake(srv.current) }, [laptopSrv])
  const k = KINDS[kind]
  const port = [470, 145]
  return <Scene title={p(L('Client يطلب، وServer يرد', 'Clients ask, the server answers'))} desc={p(L('3 أجهزة (clients) ترسل طلبات (بالأزرق) والسيرفر يرد (بالذهبي) طوال الوقت.', 'Three clients send requests (blue); the server answers (gold), all day long.'))}
    controls={<>
      <Seg value={kind} onChange={setKind} ariaLabel="server type" items={[{ v: 'file', label: 'File' }, { v: 'web', label: 'Web' }, { v: 'mail', label: 'Mail' }]} />
      <button type="button" className={'btn sm ' + (laptopSrv ? 'danger' : 'ghost')} aria-pressed={laptopSrv} onClick={() => setLaptopSrv(v => !v)}>{p(L('الحاسوب المحمول كسيرفر؟', 'Laptop as a server?'))}</button>
    </>}
    legend={laptopSrv
      ? <Note tone="bad"><b>{p(L('لا.', 'No.'))}</b> {p(L('يسخن الحاسوب المحمول ويُبطئ المعالج نفسه (throttling) بسبب البطارية والحرارة، وفيه بطاقة شبكة واحدة، ولا يوجد redundancy. السيرفر مصمَّم لهذا الحِمل على مدار 24/7، وبلا GUI: كل شيء بالأوامر.', 'A laptop overheats and throttles its CPU for battery and heat, has one NIC and no redundancy. A server is built for this load 24/7, and has no GUI: everything is commands.'))}</Note>
      : <Note tone="info"><b>{p(k.label)}</b> — {p(k.note)}</Note>}>
    {/* clients */}
    {CLIENTS.map((y, i) => <Laptop key={i} x={40} y={y} w={84} screen={kind === 'web' ? 'browser' : 'prompt'} lines={kind === 'web' ? ['google.com'] : kind === 'file' ? ['$ open', 'report.xlsx'] : ['$ mail', 'ahmed@…']} label={`PC-${i + 1}`} />)}
    {/* links: requests blue →, responses gold ← */}
    {CLIENTS.map((y, i) => <Link key={i} from={[124, y + 26]} to={[port[0], port[1] + (i - 1) * 10]} kind="lan" color={laptopSrv ? 'red' : 'blue'} packets={2} dir="both" dur={laptopSrv ? 3.2 : 1.8} label={i === 1 ? k.req : undefined} labelTone={laptopSrv ? 'red' : 'blue'} />)}
    <Tag x={300} y={176} text={p(k.res)} tone="gold" />
    {/* the server (or the poor laptop) */}
    <g ref={srv}>
      {laptopSrv
        ? <g>
          <circle cx={525} cy={160} r={110} fill="url(#illu-glow)" style={{ filter: 'hue-rotate(-45deg)' }} />
          <Laptop x={460} y={110} w={130} screen="prompt" lines={['CPU 98°C !!', 'throttling…', 'eth0: 1 NIC']} label={p(L('يسخن · بطاقة واحدة · بلا بديل', 'overheats · 1 NIC · no backup'))} tone="red" />
          <ShieldMark x={600} y={80} state="bad" size={40} />
        </g>
        : <Server x={470} y={70} w={110} h={150} state="busy" label={p(k.label)} accent />}
    </g>
    {/* service badge: folder / globe / envelope */}
    {!laptopSrv && <g ref={badge}>
      <circle cx={596} cy={56} r={24} fill="var(--glass-solid-2)" stroke={C.gold} strokeWidth="1.5" />
      {kind === 'file' && <FolderBox x={581} y={44} w={30} />}
      {kind === 'web' && <GlobeMark x={596} y={56} r={14} />}
      {kind === 'mail' && <g><rect x={582} y={47} width={28} height={19} rx={3} fill={C.body} stroke={C.edge} strokeWidth="1.5" /><path d="M582,49 l14,10 14,-10" fill="none" stroke={C.edge} strokeWidth="1.5" /></g>}
    </g>}
    <Tag x={525} y={300} text={p(L('لا يوجد GUI · كل شيء بالأوامر', 'no GUI · commands only'))} tone="dark" />
  </Scene>
}

/* ───────────────────────── l-1-3 · What is Linux? (OS stack) ───────────────────────── */
const OSES = {
  linux: { kernel: 'Linux kernel · 1991', shell: 'bash', tag: L('نواة Linux', 'Linux kernel') },
  windows: { kernel: 'Windows NT kernel', shell: 'PowerShell / cmd', tag: L('نواة Windows', 'NT kernel') },
  macos: { kernel: 'XNU (Darwin) kernel', shell: 'zsh', tag: L('نواة macOS', 'XNU kernel') }
}
const LAYERS = [
  { k: 'you', y: 62, label: L('أنت', 'You'), one: L('أنت تكتب أمرًا مثل ls -l. الكمبيوتر لا يفهم العربية ولا الإنجليزية؛ بل يحتاج إلى مترجم.', 'You type a command like ls -l. The computer understands no human language; it needs an interpreter.') },
  { k: 'shell', y: 122, label: 'Shell', one: L('الـ shell (bash) هو المترجم: يأخذ أمرك ويرسله إلى النواة. لا يوجد GUI على السيرفر، فهذا هو بابك الوحيد.', 'The shell (bash) is the interpreter: it takes your command to the kernel. On a server there is no GUI, so this is your only door.') },
  { k: 'kernel', y: 182, label: 'Kernel', one: L('النواة = قلب النظام: تدير المعالج والذاكرة والقرص. Linux هو النواة التي كتبها Linus Torvalds عام 1991 (Unix-like، مستوحاة من Minix دون أي سطر من كوده).', 'The kernel is the core: it drives CPU, RAM and disks. Linux is the kernel Linus Torvalds wrote in 1991 (Unix-like, inspired by Minix without a line of its code).') },
  { k: 'hw', y: 242, label: 'Hardware', one: L('المعالج والذاكرة والقرص وبطاقة الشبكة. النواة وحدها هي التي تتعامل معها مباشرة.', 'CPU, RAM, disks and the network card. Only the kernel talks to them directly.') }
]

function SceneOsStack() {
  const { p } = useT()
  const [os, setOs] = useState('linux')
  const [sel, setSel] = useState('shell')
  const stack = useRef(), kref = useRef()
  useEffect(() => {
    if (!stack.current || reduce()) return
    const slabs = [...stack.current.querySelectorAll('[data-slab]')].reverse()
    const tw = gsap.fromTo(slabs, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' })
    return () => tw.kill()
  }, [])
  usePop(kref, [os], { scale: 0.6, opacity: 0 })
  const o = OSES[os], cur = LAYERS.find(l => l.k === sel)
  const X = 130, W = 280, H = 44
  return <Scene title={p(L('بماذا يمر أمرك؟', 'Where does your command go?'))} desc={p(L('أربع طبقات من الأسفل إلى الأعلى. الفكرة نفسها في أي نظام تشغيل؛ الذي يتغيّر هو النواة.', 'Four layers, bottom to top. Same idea in every OS; what changes is the kernel.'))}
    controls={<>
      <Seg value={sel} onChange={setSel} ariaLabel="layer" items={LAYERS.map(l => ({ v: l.k, label: lbl(p(l.label)) }))} />
      <Seg value={os} onChange={setOs} ariaLabel="operating system" items={[{ v: 'windows', label: 'Windows' }, { v: 'macos', label: 'macOS' }, { v: 'linux', label: 'Linux' }]} />
    </>}
    legend={<Note tone={sel === 'kernel' ? 'gold' : 'info'}><b>{p(cur.label)}</b> — {p(cur.one)} {os !== 'linux' && sel === 'kernel' && p(L('الفكرة نفسها، ونواة مختلفة.', 'Same idea, different kernel.'))}</Note>}>
    {/* the command path: ls -l drops down, the result bubbles back */}
    <Tag x={95} y={44} text="ls -l" mono tone="green" />
    <Link from={[95, 62]} to={[95, 286]} kind="plain" color="green" packets={2} dir="both" dur={2.2} curve="straight" width={2} dashed />
    <g ref={stack}>
      {LAYERS.map(l => <g key={l.k} data-slab="">
        <Slab x={X} y={l.y} w={W} h={H} label={p(l.label)} sub={l.k === 'kernel' ? o.kernel : l.k === 'shell' ? o.shell : l.k === 'hw' ? 'CPU · RAM · disk · NIC' : undefined}
          tone={l.k === 'hw' ? 'dark' : l.k === 'kernel' ? 'green' : 'neutral'} selected={sel === l.k} onClick={() => setSel(l.k)} />
      </g>)}
    </g>
    {/* side icons: who lives on each layer */}
    <Person x={500} y={84} size={40} active={sel === 'you'} />
    <TermWin x={470} y={124} w={120} h={40} lines={[{ t: 'ls -l', kind: 'cmd' }]} cursor={false} title={o.shell} />
    <g ref={kref} {...clickable(() => setSel('kernel'))}>
      <polygon points="500,184 519,195 519,217 500,228 481,217 481,195" fill={sel === 'kernel' ? 'url(#illu-gold)' : 'var(--accent-soft)'} stroke={sel === 'kernel' ? C.gold : C.edge} strokeWidth="1.5" strokeLinejoin="round" />
      <text x={500} y={210} textAnchor="middle" fontSize="12" fontWeight="800" fill={sel === 'kernel' ? '#1a1a12' : C.text} fontFamily="var(--mono)">K</text>
      <Tag x={568} y={206} text={p(o.tag)} tone={sel === 'kernel' ? 'gold' : 'neutral'} size={11} />
    </g>
    {/* hardware: a CPU chip and a small disk */}
    <g>
      <rect x={470} y={250} width={34} height={34} rx={4} fill={C.slot} stroke={C.edge} strokeWidth="1.5" />
      <rect x={478} y={258} width={18} height={18} rx={2} fill={C.body2} />
      {[0, 1, 2].map(i => <g key={i} stroke={C.edge} strokeWidth="2"><line x1={476 + i * 11} y1={246} x2={476 + i * 11} y2={250} /><line x1={476 + i * 11} y1={284} x2={476 + i * 11} y2={288} /></g>)}
      <Disk x={520} y={246} w={48} />
    </g>
    {/* history strip */}
    <Tag x={60} y={306} text="1991" mono anchor="start" />
    <Tag x={118} y={306} text="Linus Torvalds" anchor="start" />
    <Tag x={236} y={306} text="Unix-like" anchor="start" />
    <Tag x={322} y={306} text={p(L('open source: اقرأ · عدّل · وزّع', 'open source: read · modify · share'))} tone="green" anchor="start" max={300} />
  </Scene>
}

/* ───────────────────────── l-1-4 · What is Ubuntu? (family of houses) ───────────────────────── */
const HOUSES = {
  kernel: { name: 'Linux kernel', info: L('الأساس: النواة التي بُنيت عليها كل distro. اعرف إصدارها بـ uname -r.', 'The foundation every distro is built on. See its version with uname -r.') },
  debian: { name: 'Debian', info: L('البيت الأم: distro قديمة ومستقرة جدًا، ومنها جاء نظام الحزم apt.', 'The parent house: an old, very stable distro, home of the apt package system.') },
  ubuntu: { name: 'Ubuntu', info: L('Ubuntu: مبنية على Debian (Canonical، 2004). نسخة Server بلا أي GUI، ونسخة Desktop بواجهة GNOME.', 'Ubuntu: built on Debian (Canonical, 2004). The Server edition has no GUI at all; Desktop ships GNOME.') },
  lubuntu: { name: 'Lubuntu', info: L('واجهة LXQt خفيفة جدًا: تعمل بنحو 512 MB من الذاكرة، للأجهزة القديمة.', 'Very light LXQt desktop: runs in roughly 512 MB RAM, for old machines.') },
  xubuntu: { name: 'Xubuntu', info: L('واجهة Xfce: خفيفة ومرتّبة، ويكفيها نحو 1 GB من الذاكرة.', 'Xfce desktop: light and tidy, comfortable at ~1 GB RAM.') },
  kubuntu: { name: 'Kubuntu', info: L('واجهة KDE Plasma: الأغنى شكلًا، وتحتاج إلى نحو 2 GB من الذاكرة.', 'KDE Plasma desktop: the richest look, likes ~2 GB RAM.') }
}

function House({ x, y, w, h, name, selected, onClick, screen, innerRef, mono }) {
  const rh = w * 0.36
  return <g ref={innerRef} {...clickable(onClick)} className={selected ? 'illu-sel' : ''}>
    <Shadow x={x} y={y + h + 2} w={w} />
    <rect x={x} y={y + rh} width={w} height={h - rh} rx={3} fill={selected ? 'var(--gold-soft)' : C.body} stroke={selected ? C.gold : C.edge} strokeWidth="1.5" data-draw="" />
    <polygon points={`${x - 6},${y + rh} ${x + w / 2},${y} ${x + w + 6},${y + rh}`} fill={selected ? 'url(#illu-gold)' : C.body2} stroke={selected ? C.gold : C.edge} strokeWidth="1.5" strokeLinejoin="round" data-draw="" />
    {/* door */}
    <rect x={x + w / 2 - w * 0.09} y={y + h - h * 0.22} width={w * 0.18} height={h * 0.22} rx={2} fill={C.slot} data-fill="" />
    {/* gable window: GUI (4 panes) or a terminal screen */}
    {screen === 'gui' && <g data-fill=""><rect x={x + w / 2 - 11} y={y + rh * 0.45} width={22} height={16} rx={2} fill="#f6f8f6" stroke={C.edge} strokeWidth="1" /><line x1={x + w / 2} y1={y + rh * 0.45} x2={x + w / 2} y2={y + rh * 0.45 + 16} stroke={C.edge} /><line x1={x + w / 2 - 11} y1={y + rh * 0.45 + 8} x2={x + w / 2 + 11} y2={y + rh * 0.45 + 8} stroke={C.edge} /></g>}
    {screen === 'term' && <g data-fill=""><rect x={x + w / 2 - 11} y={y + rh * 0.45} width={22} height={16} rx={2} fill="url(#illu-screen)" stroke={C.edge} strokeWidth="1" /><text x={x + w / 2 - 7} y={y + rh * 0.45 + 11} fontSize="10" fontFamily="var(--mono)" fill={C.gold} style={{ direction: 'ltr' }}>$_</text></g>}
    <Tag x={x + w / 2} y={y + rh + (h - rh) * 0.4} text={name} tone={selected ? 'gold' : 'neutral'} mono={mono} />
  </g>
}

function SceneUbuntuFamily() {
  const { p } = useT()
  const [sel, setSel] = useState('ubuntu')
  const [edition, setEdition] = useState('server')
  const refs = { kernel: useRef(), debian: useRef(), ubuntu: useRef(), lubuntu: useRef(), xubuntu: useRef(), kubuntu: useRef() }
  useEffect(() => {
    const el = refs[sel]?.current
    if (!el || reduce()) return
    const tw = gsap.fromTo(el, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,.5)', transformOrigin: '50% 100%', clearProps: 'transform' })
    return () => tw.kill()
  }, [sel]) // eslint-disable-line react-hooks/exhaustive-deps
  const h = HOUSES[sel]
  const flavors = ['lubuntu', 'xubuntu', 'kubuntu']
  return <Scene title={p(L('Kernel = الأساس، Distro = البيت', 'Kernel = foundation, distro = house'))} desc={p(L('الأساس نفسه، وبيوت مختلفة: kernel ← Debian ← Ubuntu ← نسخ أخرى. اضغط على بيت.', 'One foundation, many houses: kernel → Debian → Ubuntu → flavours. Click a house.'))}
    controls={<>
      <Seg value={sel} onChange={setSel} ariaLabel="house" items={Object.keys(HOUSES).map(k => ({ v: k, label: HOUSES[k].name }))} />
      <Seg value={edition} onChange={setEdition} ariaLabel="edition" items={[{ v: 'server', label: 'Server' }, { v: 'desktop', label: 'Desktop' }]} />
    </>}
    legend={<Note tone={sel === 'kernel' ? 'gold' : 'info'}><b>{h.name}</b> — {p(h.info)} {sel === 'ubuntu' && (edition === 'server' ? p(L('(Server: شاشة سوداء وأوامر فقط.)', '(Server: a black screen and commands only.)')) : p(L('(Desktop: واجهة رسومية، غير ضرورية للسيرفر.)', '(Desktop: a GUI, not needed on a server.)')))}</Note>}>
    {/* foundation */}
    <g ref={refs.kernel} {...clickable(() => setSel('kernel'))}>
      <Shadow x={40} y={300} w={560} />
      <Box3 x={40} y={262} w={560} h={34} d={8} r={5} fill={C.slot} side={C.slot} stroke={sel === 'kernel' ? C.gold : C.edge}>
        <text x={320} y={284} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="var(--mono)" fill={sel === 'kernel' ? C.gold : '#e9efec'} style={{ direction: 'ltr' }}>Linux kernel  ·  uname -r</text>
      </Box3>
    </g>
    {/* Debian → Ubuntu → flavours, all standing on the kernel */}
    <House innerRef={refs.debian} x={70} y={112} w={130} h={150} name="Debian" selected={sel === 'debian'} onClick={() => setSel('debian')} />
    <Link from={[206, 212]} to={[244, 212]} kind="plain" packets={1} dur={1.4} curve="straight" width={2} />
    <House innerRef={refs.ubuntu} x={250} y={132} w={110} h={130} name="Ubuntu" selected={sel === 'ubuntu'} onClick={() => setSel('ubuntu')} screen={edition === 'server' ? 'term' : 'gui'} />
    {flavors.map((f, i) => <Link key={f} from={[305, 132]} to={[440 + i * 70, 182]} kind="plain" packets={1} dur={2 + i * 0.4} width={1.5} dashed />)}
    {flavors.map((f, i) => <House key={f} innerRef={refs[f]} x={410 + i * 70} y={182} w={60} h={80} name={HOUSES[f].name} selected={sel === f} onClick={() => setSel(f)} screen={edition === 'desktop' ? 'gui' : undefined} />)}
    <Tag x={135} y={60} text={p(L('distro = نكهة من Linux', 'distro = a flavour of Linux'))} />
    <Tag x={470} y={60} text={p(L('كلها Linux، كما أن XP و7 كلها Windows', 'all Linux, like XP & 7 are both Windows'))} size={11} />
    <Tag x={510} y={110} text={p(L('نسخ من Ubuntu', 'Ubuntu flavours'))} tone="blue" />
  </Scene>
}

/* ───────────────────────── l-1-5 · Download & install media ───────────────────────── */
const TOOLS = {
  uui: { label: 'Universal USB Installer', note: L('من موقع pendrivelinux: تختار الـ ISO والفلاشة. تأكد جيدًا من حرف المحرّك، لأنه قد يعمل format لقرص آخر.', 'From pendrivelinux: pick the ISO and the stick. Triple-check the drive letter; the wrong choice formats another disk.') },
  rufus: { label: 'Rufus', note: L('أداة Windows حديثة وسريعة للغرض نفسه. التحذير نفسه: اختر الفلاشة الصحيحة.', 'A modern, fast Windows tool for the same job. Same warning: pick the right stick.') },
  dd: { label: 'dd', note: L('من Linux/mac: sudo dd if=ubuntu.iso of=/dev/sdX bs=4M. خطأ في of= يمسح قرصك.', 'From Linux/mac: sudo dd if=ubuntu.iso of=/dev/sdX bs=4M. A typo in of= wipes your disk.') }
}

function SceneIsoUsb() {
  const { p } = useT()
  const [cpu, setCpu] = useState(64)
  const [iso, setIso] = useState(64)
  const [tool, setTool] = useState('uui')
  const bar = useRef(), pct = useRef(), usb = useRef(), shield = useRef()
  const ok = iso <= cpu
  useEffect(() => {
    if (!bar.current) return
    if (reduce()) { gsap.set(bar.current, { attr: { width: 68 } }); return }
    const tw = gsap.fromTo(bar.current, { attr: { width: 0 } }, { attr: { width: 68 }, duration: 2.4, ease: 'power1.inOut' })
    const c = countUp(pct.current, 100, { suffix: '%', dur: 2.4 })
    return () => { tw.kill(); c?.kill?.() }
  }, [iso])
  useEffect(() => { if (!ok) { shake(usb.current); shake(shield.current) } }, [ok, cpu, iso])
  usePop(shield, [ok], { scale: 0, opacity: 0 })
  return <Scene title={p(L('من ubuntu.com إلى الفلاشة', 'From ubuntu.com to the USB stick'))} desc={p(L('تنزّل الـ ISO، وتحرقه على فلاشة بأداة، وتتأكد أن إصدار الـ ISO يناسب المعالج.', 'Download the ISO, write it to a stick with a tool, and make sure the ISO matches the CPU.'))}
    controls={<>
      <span className="chip">{p(L('المعالج', 'CPU'))}</span><Seg value={cpu} onChange={setCpu} ariaLabel="cpu" items={[{ v: 32, label: '32-bit' }, { v: 64, label: '64-bit' }]} />
      <span className="chip">ISO</span><Seg value={iso} onChange={setIso} ariaLabel="iso" items={[{ v: 32, label: '32-bit' }, { v: 64, label: '64-bit' }]} />
      <Seg value={tool} onChange={setTool} ariaLabel="tool" items={Object.keys(TOOLS).map(k => ({ v: k, label: TOOLS[k].label }))} />
    </>}
    legend={<>
      <Note tone={ok ? 'ok' : 'bad'}><b>{ok ? p(L('سيعمل ✓', 'It runs ✓')) : p(L('لن يعمل ✗', 'It won’t run ✗'))}</b> — {ok
        ? (iso === 32 && cpu === 64 ? p(L('نسخة 32-bit تعمل على الاثنين (لكنها تُهدر إمكانات معالج 64).', '32-bit runs on both (but wastes a 64-bit CPU).')) : p(L('النسخة مناسبة للمعالج.', 'The image matches the CPU.')))
        : p(L('نسخة 64-bit على معالج 32-bit = شاشة سوداء أو error عن الـ architecture.', 'A 64-bit image on a 32-bit CPU = black screen or an architecture error.'))}</Note>
      <Note tone="warn"><b>{TOOLS[tool].label}</b> — {p(TOOLS[tool].note)}</Note>
    </>}>
    {/* internet → laptop (download) */}
    <Cloud x={30} y={70} w={130} label="ubuntu.com" />
    <Link from={[160, 108]} to={[240, 140]} kind="wan" packets={3} dur={1.6} />
    <Tag x={190} y={48} text={`ubuntu-server-${iso}bit.iso`} mono tone="blue" size={11} />
    <Laptop x={240} y={100} w={130} screen="blank" label={TOOLS[tool].label}>
      <FitText x={256} y={124} max={98} fontSize={9} minSize={8} fontFamily="var(--mono)" fill="#e9efec">Downloading ISO…</FitText>
      <rect x={256} y={134} width={68} height={8} rx={4} fill="#2a3a34" />
      <rect ref={bar} x={256} y={134} width={0} height={8} rx={4} fill={C.gold} />
      <text ref={pct} x={330} y={141} fontSize="9" fontFamily="var(--mono)" fill={C.gold} style={{ direction: 'ltr' }}>0%</text>
      <FitText x={256} y={160} max={98} fontSize={9} minSize={8} fontFamily="var(--mono)" fill="#8fbcae">{tool === 'dd' ? 'dd → /dev/sdb' : tool === 'uui' ? 'UUI → E:' : 'Rufus → E:'}</FitText>
    </Laptop>
    {/* laptop → USB (write) */}
    <Link from={[376, 150]} to={[468, 161]} kind="usb" packets={1} dur={1.8} />
    <g ref={usb}><Usb x={470} y={150} label={`ISO ${iso}-bit`} accent={ok} /></g>
    {/* the CPU that must match */}
    <g>
      <rect x={520} y={46} width={48} height={48} rx={5} fill={C.slot} stroke={cpu >= iso ? C.edge : C.bad} strokeWidth="1.5" data-draw="" />
      <rect x={531} y={57} width={26} height={26} rx={3} fill={C.body2} data-fill="" />
      <text x={544} y={74} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="var(--mono)" fill={C.slot}>CPU</text>
      {[0, 1, 2, 3].map(i => <g key={i} stroke={C.edge} strokeWidth="2"><line x1={527 + i * 11} y1={40} x2={527 + i * 11} y2={46} /><line x1={527 + i * 11} y1={94} x2={527 + i * 11} y2={100} /><line x1={514} y1={53 + i * 11} x2={520} y2={53 + i * 11} /><line x1={568} y1={53 + i * 11} x2={574} y2={53 + i * 11} /></g>)}
    </g>
    <Tag x={544} y={118} text={`${cpu}-bit CPU`} mono tone={ok ? 'green' : 'red'} />
    <Link from={[505, 150]} to={[544, 130]} kind="plain" curve="straight" width={1.5} dashed />
    <g ref={shield}><ShieldMark x={592} y={236} state={ok ? 'ok' : 'bad'} size={44} /></g>
    <Tag x={592} y={290} text={ok ? p(L('سيعمل', 'runs')) : p(L('شاشة سوداء', 'black screen'))} tone={ok ? 'green' : 'red'} max={90} />
    {/* the disk you must NOT pick */}
    <Disk x={400} y={230} w={56} tone="red" />
    <Tag x={428} y={290} text={p(L('sda: هذا قرص بياناتك، احذر أن تختاره', 'sda: your data disk, don’t pick it'))} tone="red" max={210} />
  </Scene>
}

/* ───────────────────────── l-1-6 · Installing Ubuntu Server ───────────────────────── */
const PKGS = ['OpenSSH server', 'DNS server', 'Print server', 'Samba file server']
const STEPS = [
  { k: 'boot', name: 'Boot menu', ar: 'الـ boot menu', note: L('ادخل إلى الـ boot menu (F12/Esc/Del حسب الجهاز) واختر الفلاشة أو الـ CD.', 'Open the boot menu (F12/Esc/Del depending on the machine) and pick the USB or CD.') },
  { k: 'lang', name: 'Language', ar: 'اللغة والبلد', note: L('اللغة والبلد. اختار المدرّس English.', 'Language and country. The instructor picked English.') },
  { k: 'kbd', name: 'Keyboard', ar: 'لوحة المفاتيح', note: L('دون detect: اختر English (US) بنفسك.', 'No auto-detect: choose English (US) yourself.') },
  { k: 'net', name: 'Network', ar: 'بطاقة الشبكة', note: L('eth0 = كابل، وwlan0 = Wi-Fi (إن لم تعرف هل هو WEP أم WPA فاختر WPA). الكابل أكثر موثوقية للسيرفر.', 'eth0 = cable, wlan0 = Wi-Fi (unsure WEP vs WPA? pick WPA). Cable is the safe choice for a server.') },
  { k: 'host', name: 'Hostname', ar: 'الـ hostname', note: L('اسم السيرفر على الشبكة. اجعله بسيطًا وواضحًا.', 'The server’s name on the network. Keep it short and clear.') },
  { k: 'user', name: 'User', ar: 'المستخدم', note: L('اسمك الكامل، ثم username قصير. ولن نعمل encrypt للـ home.', 'Full name, then a short username. Do not encrypt home.') },
  { k: 'pass', name: 'Password', ar: 'كلمة المرور', note: L('يحذّرك برنامج التثبيت إذا قلّت عن 8 أحرف. جرّب كلمة مرور (لا تُحفظ، فلا تكتب كلمتك الحقيقية).', 'The installer warns under 8 characters. Try one (never saved; don’t type your real one).') },
  { k: 'part', name: 'Partition', ar: 'تقسيم القرص', note: L('Guided – use entire disk، وليس LVM (غير مشمول في الكورس). انتبه: يمسح القرص بالكامل.', 'Guided – use entire disk, not LVM (out of scope). Careful: it wipes the whole disk.') },
  { k: 'soft', name: 'Software', ar: 'البرامج', note: L('HTTP proxy فارغ، وتحديثات الأمان تلقائية، ثم Space (وليس Enter) لاختيار البرامج.', 'Leave HTTP proxy empty, pick automatic security updates, then Space (not Enter) ticks software.') },
  { k: 'grub', name: 'GRUB', ar: 'GRUB وانتهى', note: L('GRUB على الـ master boot record، ثم reboot. في حالة dual boot: ثبّت Windows أولًا.', 'GRUB to the master boot record, then reboot. Dual boot? Install Windows first.') }
]
const pwChecks = v => [[v.length >= 8, L('8 أحرف أو أكثر', '8+ characters')], [/[A-Z]/.test(v) && /[a-z]/.test(v), L('أحرف كبيرة وصغيرة', 'Upper & lower case')], [/\d/.test(v), L('رقم', 'A digit')], [/[^A-Za-z0-9]/.test(v), L('رمز', 'A symbol')], [!!v && !/(password|ubuntu|admin|qwerty|1234)/i.test(v), L('ليست كلمة معروفة', 'Not a common word')]]

function SceneInstall() {
  const { p } = useT()
  const [step, setStep] = useState(0)
  const [nic, setNic] = useState('eth0')
  const [host, setHost] = useState('testserv')
  const [pw, setPw] = useState('')
  const [part, setPart] = useState('guided')
  const [pk, setPk] = useState([true, false, false, true])
  const screen = useRef(), side = useRef()
  usePop(screen, [step], { x: 10, opacity: 0 })
  usePop(side, [step, nic, part], { y: 10, opacity: 0 })
  const s = STEPS[step], k = s.k
  const checks = pwChecks(pw), n = checks.filter(c => c[0]).length
  const mask = '•'.repeat(pw.length)
  const hostname = host.trim() || 'testserv'
  const lines = {
    boot: [{ t: 'Boot device:', kind: 'out' }, { t: '> USB: Ubuntu Server', kind: 'ok' }, { t: '  CD/DVD', kind: 'out' }, { t: '  Hard disk', kind: 'out' }],
    lang: [{ t: 'Select a language', kind: 'out' }, { t: '> English', kind: 'ok' }, { t: 'Select your location', kind: 'out' }, { t: '> Egypt', kind: 'ok' }],
    kbd: [{ t: 'Detect keyboard layout?', kind: 'out' }, { t: '> No', kind: 'ok' }, { t: 'Keyboard: English (US)', kind: 'ok' }],
    net: [{ t: 'Primary network interface:', kind: 'out' }, { t: (nic === 'eth0' ? '> ' : '  ') + 'eth0: Ethernet (cable)', kind: nic === 'eth0' ? 'ok' : 'out' }, { t: (nic === 'wlan0' ? '> ' : '  ') + 'wlan0: Wi-Fi  [WPA]', kind: nic === 'wlan0' ? 'ok' : 'out' }, { t: 'DHCP: configuring…', kind: 'out' }],
    host: [{ t: 'Hostname:', kind: 'out' }, { t: hostname + '_', kind: 'ok' }, { t: 'this is the name on the network', kind: 'out' }],
    user: [{ t: 'Full name: Ahmed Ali', kind: 'out' }, { t: 'Username: ahmed', kind: 'ok' }, { t: 'Encrypt home directory? No', kind: 'out' }],
    pass: [{ t: 'Choose a password:', kind: 'out' }, { t: (mask || '________') + '  ' + (pw ? `${n}/5` : ''), kind: n >= 4 ? 'ok' : 'cmd' }, ...(pw && pw.length < 8 ? [{ t: 'WARNING: shorter than 8 characters', kind: 'err' }] : pw ? [{ t: n === 5 ? 'strong password' : 'could be stronger', kind: n === 5 ? 'ok' : 'out' }] : [])],
    part: [{ t: 'Partitioning method:', kind: 'out' }, { t: (part === 'guided' ? '> ' : '  ') + 'Guided - use entire disk', kind: part === 'guided' ? 'ok' : 'out' }, { t: (part === 'lvm' ? '> ' : '  ') + 'Guided - entire disk, set up LVM', kind: part === 'lvm' ? 'err' : 'out' }, { t: 'WARNING: erases /dev/sda', kind: 'err' }],
    soft: PKGS.map((x, i) => ({ t: `[${pk[i] ? '*' : ' '}] ${x}`, kind: pk[i] ? 'ok' : 'out' })),
    grub: [{ t: 'Install GRUB to the MBR? Yes', kind: 'ok' }, { t: 'Installation complete.', kind: 'ok' }, { t: 'Remove the USB and reboot…', kind: 'out' }]
  }[k]
  const done = k === 'grub'
  const togglePk = i => setPk(a => a.map((v, j) => j === i ? !v : v))
  const extra = {
    net: <Seg value={nic} onChange={setNic} ariaLabel="network interface" items={[{ v: 'eth0', label: lbl('eth0 · ' + p(L('كابل', 'cable'))) }, { v: 'wlan0', label: 'wlan0 · Wi-Fi' }]} />,
    host: <input type="text" className="ltr" value={host} maxLength={16} onChange={e => setHost(e.target.value.replace(/[^a-z0-9-]/gi, '').toLowerCase())} aria-label="hostname" style={{ maxWidth: 200 }} />,
    pass: <input type="password" className="ltr" value={pw} onChange={e => setPw(e.target.value)} placeholder="J3r!cH04b$#" autoComplete="new-password" aria-label="password" style={{ maxWidth: 220 }} />,
    part: <Seg value={part} onChange={setPart} ariaLabel="partitioning" items={[{ v: 'guided', label: 'Guided – entire disk' }, { v: 'lvm', label: 'LVM' }]} />,
    soft: <div className="scene-controls">{PKGS.map((x, i) => <button key={x} type="button" className={'chip ' + (pk[i] ? 'ok' : '')} aria-pressed={pk[i]} onClick={() => togglePk(i)}>{pk[i] ? '[*]' : '[ ]'} {x}</button>)}</div>
  }[k]
  return <Scene title={p(L('تثبيت Ubuntu Server خطوة بخطوة', 'Installing Ubuntu Server, step by step'))} desc={p(L('السيرفر على اليسار وشاشته في المنتصف، والخطوات على اليمين. استخدم Next/Prev أو اضغط على خطوة.', 'The server on the left, its screen in the middle, the steps on the right. Next/Prev or click a step.'))}
    controls={<><Stepper step={step} total={STEPS.length} onStep={setStep} />{extra}</>}
    legend={<>
      <Note tone={k === 'pass' && pw ? (n < 3 ? 'bad' : n < 5 ? 'warn' : 'ok') : done ? 'ok' : k === 'part' && part === 'lvm' ? 'warn' : 'info'}><b>{step + 1}. {p(L(s.ar, s.name))}</b> — {p(s.note)} {k === 'part' && part === 'lvm' && p(L('LVM = Logical Volume Manager، غير مشمول في الكورس. عد إلى Guided.', 'LVM = Logical Volume Manager, out of scope. Go back to Guided.'))} {k === 'soft' && !pk[0] && p(L('نصيحة: ثبّت OpenSSH من البداية كي تدخل عن بُعد.', 'Tip: install OpenSSH from the start so you can log in remotely.'))}</Note>
      {k === 'pass' && <div className="scene-controls">{checks.map(([ok, l], i) => <span key={i} className={'pill' + (ok ? ' ok' : '')}>{ok ? '✓' : '○'} {p(l)}</span>)}</div>}
    </>}>
    {/* the machine */}
    <Server x={40} y={60} w={110} h={150} state={done ? 'on' : 'busy'} label={hostname} accent={k === 'host'} />
    {k === 'boot' && <g><Usb x={60} y={262} accent /><Link from={[95, 248]} to={[95, 262]} kind="usb" curve="straight" width={2} /></g>}
    {done && <Tag x={95} y={270} text={p(L('ثُبّت ✓', 'installed ✓'))} tone="green" />}
    {/* video cable to its screen */}
    <Link from={[158, 120]} to={[190, 120]} kind="plain" curve="straight" width={2} />
    <g ref={screen}>
      <TermWin x={190} y={40} w={260} h={150} title={`ubuntu-server installer · ${hostname}`} lines={lines} fontSize={10} cursor={k !== 'grub'} />
    </g>
    {/* step-specific props under the screen */}
    <g ref={side}>
      {k === 'net' && <g>
        <Router x={330} y={262} w={90} label={nic === 'eth0' ? 'DHCP · ' + p(L('راوتر', 'router')) : 'WPA · Wi-Fi'} wifi={nic === 'wlan0'} />
        <Link from={[150, 190]} to={[330, 274]} kind="lan" color={nic === 'eth0' ? 'green' : 'blue'} dashed={nic === 'wlan0'} packets={2} dur={1.6} />
        <Tag x={230} y={300} text={nic === 'eth0' ? 'eth0 · ' + p(L('كابل', 'cable')) : 'wlan0 · Wi-Fi'} tone={nic === 'eth0' ? 'green' : 'blue'} mono />
      </g>}
      {k === 'host' && <Tag x={320} y={220} text={p(L('هذا هو الاسم الذي ستراه الأجهزة الأخرى', 'the name other machines will see'))} tone="gold" />}
      {k === 'pass' && <g>
        <rect x={190} y={206} width={260} height={10} rx={5} fill="var(--line-soft, #cfdad5)" />
        <rect x={190} y={206} width={260 * n / 5} height={10} rx={5} fill={n < 3 ? C.red : n < 5 ? C.gold : C.green} style={{ transition: 'width .3s, fill .3s' }} />
        <Tag x={320} y={240} text={pw ? (n < 3 ? p(L('ضعيفة', 'weak')) : n < 5 ? p(L('مقبول', 'okay')) : p(L('قوية', 'strong'))) : p(L('اكتب كلمة مرور تجريبية في الأعلى', 'type a test password above'))} tone={!pw ? 'neutral' : n < 3 ? 'red' : n < 5 ? 'gold' : 'green'} />
      </g>}
      {k === 'part' && <g>
        <Disk x={196} y={204} w={80} accent={part === 'guided'} dashed={part === 'lvm'} partitions={part === 'guided' ? [{ label: '/ ext4', pct: 0.86, tone: 'green' }, { label: 'swap', pct: 0.14, tone: 'gold' }] : [{ label: 'LVM ?', pct: 1, tone: 'red' }]} />
        <Tag x={378} y={222} text={part === 'guided' ? 'Guided – use entire disk' : 'LVM: out of scope'} tone={part === 'guided' ? 'gold' : 'red'} mono size={11} max={165} />
        <Tag x={378} y={252} text={p(L('يمسح /dev/sda بالكامل', 'wipes all of /dev/sda'))} tone="red" max={165} />
      </g>}
      {k === 'soft' && <Tag x={320} y={220} text={p(L('Space للاختيار · Enter للتأكيد', 'Space selects · Enter confirms'))} tone="gold" />}
      {k === 'grub' && <Tag x={320} y={220} text="GRUB → master boot record" mono tone="green" />}
      {k === 'boot' && <Tag x={320} y={220} text={p(L('اختر الفلاشة من الـ boot menu', 'pick the USB in the boot menu')) } tone="gold" />}
    </g>
    {/* vertical stepper */}
    <rect x={470} y={34} width={150} height={262} rx={10} fill={C.glass} stroke="var(--line)" />
    {STEPS.map((x, i) => {
      const y = 50 + i * 25, cur = i === step, past = i < step
      return <g key={x.k} {...clickable(() => setStep(i))}>
        <circle cx={486} cy={y} r={8} fill={cur ? 'url(#illu-gold)' : past ? C.ok : C.body} stroke={cur ? C.gold : C.edge} strokeWidth="1.2" />
        {past ? <path d={`M${482},${y} l3,3 l5,-6`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /> : <text x={486} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="var(--mono)" fill={cur ? '#1a1a12' : C.muted}>{i + 1}</text>}
        <text x={502} y={y + 4} fontSize="12" fontWeight={cur ? 700 : 500} fontFamily="var(--mono)" fill={cur ? 'var(--gold-ink)' : past ? C.text : C.muted} style={{ direction: 'ltr' }}>{x.name}</text>
        {cur && <Halo x={486} y={y} r={10} />}
      </g>
    })}
  </Scene>
}

export default {
  'l-1-1': SceneCourseIntro,
  'l-1-2': SceneClientServer,
  'l-1-3': SceneOsStack,
  'l-1-4': SceneUbuntuFamily,
  'l-1-5': SceneIsoUsb,
  'l-1-6': SceneInstall
}
