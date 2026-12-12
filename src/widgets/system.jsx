import { useEffect, useRef, useState } from 'react'
import Seg from '../components/Seg.jsx'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Fig } from './basics.jsx'

const L = (ar, en) => ({ ar, en })
const box = { border: '1px solid var(--line)', borderRadius: 10, padding: '10px 12px', background: 'var(--surface-2)' }
import { reduce as still } from '../lib/motion.js'

/** Clickable segments of a one-line sample; each segment explains itself. */
function Decoder({ title, cap, parts }) {
  const { p } = useT()
  const [i, setI] = useState(0)
  return <Fig title={title} cap={cap}>
    <div className="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: 4, fontFamily: 'var(--mono)', fontSize: 15 }}>
      {parts.map((x, k) => <button key={k} onClick={() => setI(k)} style={{ border: '1px solid ' + (i === k ? 'var(--accent)' : 'var(--line)'), background: i === k ? 'var(--accent)' : x.c || 'var(--surface-2)', color: i === k ? '#fff' : 'var(--text)', borderRadius: 6, padding: '6px 8px', minHeight: 40, fontFamily: 'var(--mono)' }}>{x.s}</button>)}
    </div>
    <div style={box}><b>{p(parts[i].t)}</b><p style={{ marginTop: 4 }}>{p(parts[i].d)}</p></div>
  </Fig>
}

export function UsersGroups() {
  const { p } = useT()
  const users = { cody: ['cody', 'sudo', 'samba'], test1: ['test1', 'testi'], liam: ['liam', 'samba'] }
  const [u, setU] = useState('cody')
  const isSudo = users[u].includes('sudo')
  return <Fig title={p(L('من يستطيع استخدام sudo؟', 'Who can use sudo?'))} cap={p(L('السطر %sudo ALL=(ALL:ALL) ALL في /etc/sudoers يمنح أي عضو في مجموعة sudo صلاحية root.', '%sudo ALL=(ALL:ALL) ALL in /etc/sudoers grants root to any sudo-group member.'))}>
    <div className="chips">{Object.keys(users).map(k => <button key={k} className="chip mono" aria-pressed={u === k} onClick={() => setU(k)}>{k}</button>)}</div>
    <pre className="code">{`$ groups ${u}\n${u} : ${users[u].join(' ')}\n\n$ su ${u} && sudo cat /etc/sudoers\n${isSudo ? '# User privilege specification …  ✓' : `${u} is not in the sudoers file.  This incident will be reported.`}`}</pre>
  </Fig>
}

export function PasswdLine() {
  const { p } = useT()
  return <Decoder title={p(L('سطر من /etc/passwd', 'A line of /etc/passwd'))} cap={p(L('اضغط على كل جزء.', 'Click each part.'))} parts={[
    { s: 'test1', t: L('اسم المستخدم', 'Username'), d: L('الذي تكتبه عند الدخول.', 'What you log in with.') },
    { s: ':x:', t: L('كلمة المرور', 'Password'), d: L('x تعني أن كلمة المرور مشفّرة في /etc/shadow وليست هنا.', 'x = hashed password lives in /etc/shadow.') },
    { s: '1001:1001:', t: 'UID : GID', d: L('رقم المستخدم ورقم مجموعته الأساسية.', 'User ID and primary group ID.') },
    { s: 'Test User,,,:', t: L('البيانات الإضافية', 'Info (GECOS)'), d: L('الاسم الكامل والهاتف اللذان كتبتهما في adduser.', 'Full name etc. from adduser.') },
    { s: '/home/test1:', t: L('مجلد المنزل', 'Home directory'), d: L('الـ ~ الخاص بهذا المستخدم.', 'This user’s ~.') },
    { s: '/bin/bash', t: L('الـ shell الافتراضي', 'Default shell'), d: L('قال المدرّس إنه يمكنك تغييره إلى shell آخر.', 'Can be changed to another shell.') }]} />
}

export function AptFlow() {
  const { p } = useT()
  const [s, setS] = useState(0)
  const S = [
    { k: 'sources.list', t: L('قائمة المستودعات', 'Repository list'), d: L('/etc/apt/sources.list: كل سطر مستودع. والسطر المسبوق بـ # مُعطَّل.', 'Each line is a repository; # disables it.'), c: 'sudo nano /etc/apt/sources.list' },
    { k: 'update', t: L('تحديث الفهرس', 'Refresh index'), d: L('ينزّل «كتالوج» البرامج المتاحة، ولا يحدّث أي برنامج.', 'Downloads the catalogue only; upgrades nothing.'), c: 'sudo apt-get update' },
    { k: 'install', t: L('تثبيت + dependencies', 'Install + dependencies'), d: L('يجلب الـ .deb وكل ما يحتاجه (Building dependency tree).', 'Fetches the .deb and everything it needs.'), c: 'sudo apt-get install apache2' },
    { k: 'upgrade', t: L('تحديث البرامج', 'Upgrade programs'), d: L('يقارن المثبّت بالفهرس ويحدّث الأقدم.', 'Upgrades installed packages to newer versions.'), c: 'sudo apt-get upgrade' }
  ]
  return <Fig title={p(L('apt خطوة بخطوة', 'apt step by step'))}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 6 }}>
      {S.map((x, i) => <button key={i} onClick={() => setS(i)} style={{ ...box, borderColor: s === i ? 'var(--accent)' : 'var(--line)', background: s === i ? 'var(--accent-soft)' : 'var(--surface-2)', minHeight: 60, fontWeight: 700 }}><span className="mono" style={{ fontSize: 13 }}>{i + 1}. {x.k}</span></button>)}
    </div>
    <div style={box}><b>{p(S[s].t)}</b><p>{p(S[s].d)}</p><code className="c">{S[s].c}</code></div>
  </Fig>
}

export function NetConfig() {
  const { p } = useT()
  const [mode, setMode] = useState('static')
  const legacy = mode === 'dhcp' ? 'auto eth0\niface eth0 inet dhcp' : 'auto eth0\niface eth0 inet static\n    address 10.0.0.15\n    netmask 255.255.255.0\n    gateway 10.0.0.1'
  const netplan = mode === 'dhcp' ? 'network:\n  version: 2\n  ethernets:\n    ens18:\n      dhcp4: true' : 'network:\n  version: 2\n  ethernets:\n    ens18:\n      addresses: [10.0.0.15/24]\n      routes:\n        - to: default\n          via: 10.0.0.1\n      nameservers:\n        addresses: [10.0.0.1]'
  return <Fig title={p(L('IP ثابت أم تلقائي؟ القديم والجديد', 'Static or DHCP? Old vs new'))} cap={p(L('السيرفر الحقيقي = static. وبعد netplan اكتب sudo netplan apply.', 'Real servers use static. After netplan edits run sudo netplan apply.'))}>
    <Seg size="sm" className="mono ltr" value={mode} onChange={setMode} items={[{ id: 'static', label: 'static' }, { id: 'dhcp', label: 'dhcp' }]} />
    <div className="grid2"><div><span className="muted">{p(L('الكورس: /etc/network/interfaces', 'Course: /etc/network/interfaces'))}</span><pre className="code">{legacy}</pre></div><div><span className="muted">{p(L('اليوم: /etc/netplan/01-net.yaml', 'Today: /etc/netplan/01-net.yaml'))}</span><pre className="code">{netplan}</pre></div></div>
  </Fig>
}

export function LsDecoder() {
  const { p } = useT()
  return <Decoder title={p(L('تفكيك سطر ls -l', 'Decode an ls -l line'))} cap={p(L('اضغط على كل جزء من السطر.', 'Click each part of the line.'))} parts={[
    { s: '-', c: 'var(--gold-soft)', t: L('النوع', 'Type'), d: L('- ملف عادي، وd مجلد (directory).', '- regular file, d directory.') },
    { s: 'rwx', c: 'var(--accent-soft)', t: L('صلاحيات المالك', 'Owner permissions'), d: L('المالك يقرأ ويكتب وينفّذ = 7.', 'Owner can read, write, execute = 7.') },
    { s: 'rw-', c: 'var(--info-soft)', t: L('صلاحيات المجموعة', 'Group permissions'), d: L('المجموعة تقرأ وتكتب فقط = 6.', 'Group can read and write = 6.') },
    { s: 'r--', c: 'var(--surface-2)', t: L('صلاحيات الآخرين', 'Others permissions'), d: L('أي شخص آخر يقرأ فقط = 4. أي أن الملف 764.', 'Everyone else read only = 4. So 764.') },
    { s: '1', t: L('عدد الروابط', 'Link count'), d: L('غير مهم الآن.', 'Not important for now.') },
    { s: 'cody', t: L('المالك (user)', 'Owner'), d: L('المستخدم الذي يملك الملف.', 'The owning user.') },
    { s: 'root', t: L('المجموعة المالكة', 'Group owner'), d: L('جعل المدرّس مجموعة root تملك test.txt ليوضّح الفرق.', 'He made root the group owner to show the difference.') },
    { s: '12', t: L('الحجم', 'Size'), d: L('بالـ bytes. ويكتبه ls -lh بوحدات K وM.', 'In bytes; ls -lh shows K/M.') },
    { s: 'Mar 13 22:30', t: L('آخر تعديل', 'Modified'), d: L('تاريخ آخر تعديل ووقته.', 'Last modification time.') },
    { s: 'test.txt', t: L('الاسم', 'Name'), d: L('اسم الملف.', 'File name.') }]} />
}

export function ChmodCalc() {
  const { p } = useT()
  const [bits, setBits] = useState([1, 1, 1, 1, 0, 1, 1, 0, 1])
  const who = [L('المالك', 'Owner'), L('المجموعة', 'Group'), L('الآخرون', 'Others')], what = ['r', 'w', 'x']
  const oct = [0, 1, 2].map(g => bits[g * 3] * 4 + bits[g * 3 + 1] * 2 + bits[g * 3 + 2]).join('')
  const sym = bits.map((b, i) => (b ? what[i % 3] : '-')).join('')
  const setOct = v => { if (!/^[0-7]{3}$/.test(v)) return; setBits(v.split('').flatMap(d => [(d >> 2) & 1, (d >> 1) & 1, d & 1])) }
  const [txt, setTxt] = useState(oct)
  useEffect(() => setTxt(oct), [oct])
  const risk = oct[2] !== '0' && (+oct[2] & 2) ? 'bad' : oct === '777' ? 'bad' : 'ok'
  return <Fig title={p(L('حاسبة chmod', 'chmod calculator'))} cap={p(L('حدّد الصلاحيات أو اكتب الرقم. الأرقام الثلاثة: المالك، والمجموعة، والآخرون.', 'Tick boxes or type the number: owner, group, others.'))}>
    <div style={{ display: 'grid', gridTemplateColumns: 'auto repeat(3,1fr)', gap: 6, alignItems: 'center' }}>
      <span />{what.map(w => <b key={w} className="mono" style={{ textAlign: 'center' }}>{w}</b>)}
      {who.map((w, g) => [<b key={'w' + g}>{p(w)}</b>, ...what.map((_, k) => { const i = g * 3 + k; return <button key={i} aria-pressed={!!bits[i]} aria-label={p(w) + ' ' + what[k]} onClick={() => setBits(b => b.map((v, j) => (j === i ? 1 - v : v)))} style={{ minHeight: 44, borderRadius: 8, border: '1px solid var(--line)', background: bits[i] ? 'var(--accent)' : 'var(--surface-2)', color: bits[i] ? '#fff' : 'var(--muted)', fontFamily: 'var(--mono)', fontWeight: 700 }}>{bits[i] ? what[k] : '-'}</button> })])}
    </div>
    <div className="row ltr"><input type="text" inputMode="numeric" maxLength={3} value={txt} onChange={e => { setTxt(e.target.value); setOct(e.target.value) }} style={{ width: 90, fontFamily: 'var(--mono)', fontSize: 22, textAlign: 'center' }} aria-label="octal" /><code className="c" style={{ fontSize: 18 }}>-{sym}</code><code className="c">chmod {oct} file</code></div>
    <div className={'callout ' + risk}><b>{risk === 'bad' ? p(L('خطر: يستطيع أي شخص تعديل هذا الملف.', 'Risky: anyone can modify this file.')) : p(L('جيد: الآخرون لا يكتبون.', 'OK: others cannot write.'))}</b></div>
  </Fig>
}

export function DiskPipeline() {
  const { p } = useT()
  const [s, setS] = useState(0)
  const S = [
    { k: L('قرص جديد', 'New disk'), c: 'sudo fdisk -l', d: L('/dev/sdb ظاهر لكن بلا partitions.', '/dev/sdb shows, no partitions.') },
    { k: 'Partition', c: 'sudo fdisk /dev/sdb   # n, p, 1, ⏎, ⏎, w', d: L('الآن يوجد /dev/sdb1. دون w لا يُكتب شيء.', 'Now /dev/sdb1 exists. Without w nothing is written.') },
    { k: 'mkfs', c: 'sudo mkfs.ext4 /dev/sdb1', d: L('أنشأنا file system. وضاعت أي بيانات قديمة.', 'Filesystem created; old data is gone.') },
    { k: 'mount', c: 'sudo mkdir /mnt/sdb && sudo mount /dev/sdb1 /mnt/sdb', d: L('أصبح القرص مجلدًا يمكنك الكتابة فيه. ويؤكّد ذلك df -h.', 'Disk is now a usable folder; df -h confirms.') },
    { k: 'fstab', c: 'UUID=…  /mnt/sdb  ext4  defaults  0  2', d: L('يُركَّب تلقائيًا مع كل boot. جرّب sudo mount -a.', 'Mounts at every boot. Test with sudo mount -a.') }
  ]
  const g = useRef()
  useEffect(() => { if (g.current && !still()) gsap.fromTo(g.current.querySelectorAll('.st'), { opacity: 0.25 }, { opacity: i => (i <= s ? 1 : 0.25), duration: 0.4, stagger: 0.05 }) }, [s])
  return <Fig title={p(L('من قرص فارغ إلى مجلد تستخدمه', 'From blank disk to usable folder'))}>
    <svg viewBox="0 0 440 90" ref={g} direction="ltr" role="img">
      {S.map((x, i) => <g key={i} className="st" opacity={i <= s ? 1 : 0.25}><rect x={6 + i * 87} y="18" width="78" height="50" rx="10" fill={i <= s ? 'var(--accent)' : 'var(--line)'} /><text x={45 + i * 87} y="48" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">{p(x.k)}</text>{i < 4 && <text x={88 + i * 87} y="48" textAnchor="middle" fill="var(--muted)">›</text>}</g>)}
    </svg>
    <div className="row"><button className="btn sm ghost" disabled={s === 0} onClick={() => setS(s - 1)}>‹</button><button className="btn sm" disabled={s === S.length - 1} onClick={() => setS(s + 1)}>{p(L('الخطوة التالية', 'Next step'))} ›</button></div>
    <pre className="code">{S[s].c}</pre><p>{p(S[s].d)}</p>
  </Fig>
}

export function Fstab() {
  const { p } = useT()
  return <Decoder title={p(L('سطر في /etc/fstab', 'An /etc/fstab line'))} cap={p(L('6 خانات بالترتيب. اضغط على كل واحدة.', 'Six fields in order. Click each.'))} parts={[
    { s: 'UUID=3f1c…e9', c: 'var(--gold-soft)', t: L('الـ file system', 'File system'), d: L('احصل عليه بـ sudo blkid. أكثر موثوقية من /dev/sdb1 لأن الأحرف قد تتغيّر.', 'From sudo blkid; safer than /dev/sdb1 which can change.') },
    { s: '/mnt/sdb', c: 'var(--accent-soft)', t: L('الـ mount point', 'Mount point'), d: L('المجلد الذي سيُركَّب فيه القرص.', 'Where it appears.') },
    { s: 'ext4', c: 'var(--info-soft)', t: L('النوع', 'Type'), d: L('ext3 / ext4 / xfs …', 'ext3 / ext4 / xfs …') },
    { s: 'defaults', t: L('الخيارات', 'Options'), d: L('defaults تكفي غالبًا.', 'defaults is usually fine.') },
    { s: '0', t: 'dump', d: L('نظام نسخ احتياطي قديم، اتركه 0.', 'Legacy backup flag, keep 0.') },
    { s: '2', t: 'pass', d: L('ترتيب فحص الأخطاء عند الـ boot: ‏1 للقرص الأساسي، و2 للبقية، و0 بلا فحص.', 'fsck order: 1 root disk, 2 others, 0 never.') }]} />
}
