// Section 3 — Day 2: system management. Illustrated interactive scenes (DESIGN.md §4.3 "Section 3").
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce, shake, countUp } from '../lib/motion.js'
import { Scene, Seg, Stepper, Note } from '../illustrations/Scene.jsx'
import { Server, Disk, Link, Cloud, TermWin, FileDoc, FolderBox, KeyIcon, ShieldMark, Person, ClockFace, Router, PackageBox, Halo, Box3, Tag, Shadow, Slab, C, FitText } from '../illustrations/primitives.jsx'

const L = (ar, en) => ({ ar, en })
const pad = n => String(n).padStart(2, '0')

/* ---------- shared helpers ---------- */
const pop = (el, opts = {}) => { if (!el) return; if (reduce()) { gsap.set(el, { scale: 1, opacity: 1 }); return } return gsap.fromTo(el, { scale: 0.5, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)', ...opts }) }
const pulse = el => { if (!el || reduce()) return; return gsap.fromTo(el, { scale: 1.22, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.55, ease: 'elastic.out(1,.5)' }) }
const flash = el => { if (!el || reduce()) return; return gsap.fromTo(el, { opacity: 0.2 }, { opacity: 1, duration: 0.35, repeat: 3, yoyo: true }) }

function Chip({ on, danger, onClick, children, title }) {
  return <button type="button" className={'chip mono' + (on ? ' gold' : danger ? ' bad' : '')} aria-pressed={!!on} onClick={onClick} title={title} style={{ direction: 'ltr' }}>{children}</button>
}
function Row({ children }) { return <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', flexBasis: '100%' }}>{children}</div> }
const inputStyle = { fontFamily: 'var(--mono)', fontSize: 14, direction: 'ltr', padding: '4px 8px', borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface-2)', color: 'var(--text)' }

/** Clickable decoder strip drawn inside the SVG. fields: [{s, w, sub?, fill?, ink?}] */
function Strip({ x, y, h = 32, fields, sel, onSel, gap = 4, size = 12 }) {
  let cx = x
  return <g>{fields.map((f, i) => {
    const fx = cx; cx += f.w + gap; const on = sel === i
    const inter = onSel ? { onClick: () => onSel(i), style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onSel(i) } : {}
    return <g key={i} {...inter}>
      <Box3 x={fx} y={y} w={f.w} h={h} d={5} r={5} fill={on ? 'var(--gold-soft)' : f.fill || C.body} stroke={on ? C.gold : f.stroke || C.edge}>
        <text x={fx + f.w / 2} y={y + h / 2 + 4.5} textAnchor="middle" fontSize={size} fontWeight="700" fontFamily="var(--mono)" fill={on ? 'var(--gold-ink)' : f.ink || C.text} style={{ direction: 'ltr' }}>{f.s}</text>
      </Box3>
      {f.sub && <text x={fx + f.w / 2} y={y + h + 13} textAnchor="middle" fontSize="10" fontFamily="var(--mono)" fill={on ? 'var(--gold-ink)' : C.muted} style={{ direction: 'ltr' }}>{f.sub}</text>}
    </g>
  })}</g>
}
/** The same fields as buttons under the SVG (keyboard/touch equivalent). */
function FieldChips({ fields, sel, onSel, label }) {
  return <Seg size="sm" className="mono ltr" ariaLabel={label} value={sel} onChange={onSel} items={fields.map((f, i) => ({ id: i, label: f.s || '␣' }))} />
}

/** r / w / x lamp. on = granted, eff=false = granted but masked (ACL). */
function Lamp({ x, y, ch, on, eff = true, onClick, r = 13 }) {
  const inter = onClick ? { onClick, style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', 'aria-pressed': !!on, onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onClick() } : {}
  const lit = on && eff
  return <g {...inter}>
    <circle cx={x} cy={y} r={r} fill={lit ? 'var(--accent-soft)' : on ? 'var(--bad-soft)' : C.slot} stroke={lit ? C.green : on ? C.red : C.edge} strokeWidth="1.5" data-draw="" />
    <text x={x} y={y + 4.5} textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="var(--mono)" fill={lit ? 'var(--accent)' : on ? 'var(--bad)' : C.muted}>{on ? ch : '-'}</text>
    {on && !eff && <line x1={x - r + 3} y1={y + r - 3} x2={x + r - 3} y2={y - r + 3} stroke={C.red} strokeWidth="2" strokeLinecap="round" />}
  </g>
}
function LampRow({ x, y, bits, onToggle, mask, gap = 30 }) {
  return <g>{['r', 'w', 'x'].map((ch, i) => <Lamp key={ch} x={x + (i - 1) * gap} y={y} ch={ch} on={!!bits[i]} eff={mask ? !!mask[i] : true} onClick={onToggle ? () => onToggle(i) : undefined} />)}</g>
}

/** Dashed group ring that draws itself in. */
function Ring({ x, y, r, color = C.green, label, labelY, tone: t = 'green' }) {
  const ref = useRef()
  useEffect(() => { const el = ref.current; if (!el || reduce()) return; const len = 2 * Math.PI * r; const tw = gsap.fromTo(el, { strokeDasharray: `${len}`, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.out', onComplete: () => gsap.set(el, { strokeDasharray: '5 4', strokeDashoffset: 0 }) }); return () => tw.kill() }, [r])
  return <g><circle ref={ref} cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 4" />{label && <Tag x={x} y={labelY ?? y + r + 14} text={label} mono tone={t} size={11} />}</g>
}
/** Two overlapped persons = a group. */
function Pair({ x, y, size = 36, name, active }) {
  return <g><Person x={x - 9} y={y} size={size} role="ghost" /><Person x={x + 9} y={y} size={size} name={name} active={active} /></g>
}
/** Odometer digit wheel 0–7. */
function Wheel({ x, y, d, id }) {
  const ref = useRef(); const H = 56, W = 38
  useEffect(() => { if (!ref.current) return; if (reduce()) gsap.set(ref.current, { y: -d * H }); else gsap.to(ref.current, { y: -d * H, duration: 0.75, ease: 'back.out(1.1)' }) }, [d])
  return <g>
    <clipPath id={id}><rect x={x} y={y} width={W} height={H} rx={6} /></clipPath>
    <Box3 x={x} y={y} w={W} h={H} d={5} r={6} fill={C.slot} />
    <g clipPath={`url(#${id})`}><g ref={ref}>{[0, 1, 2, 3, 4, 5, 6, 7].map(n => <text key={n} x={x + W / 2} y={y + n * H + H / 2 + 10} textAnchor="middle" fontSize="30" fontWeight="800" fontFamily="var(--mono)" fill="#e3c64a">{n}</text>)}</g></g>
    <line x1={x + 4} x2={x + W - 4} y1={y + 10} y2={y + 10} stroke="#000" opacity=".35" /><line x1={x + 4} x2={x + W - 4} y1={y + H - 10} y2={y + H - 10} stroke="#000" opacity=".35" />
  </g>
}
const WHO = [L('المالك', 'owner'), L('المجموعة', 'group'), L('الآخرون', 'others')]
const PERM = { r: L('قراءة (عرض المحتوى)', 'read (see contents)'), w: L('كتابة (تعديل)', 'write (modify)'), x: L('تنفيذ (برنامج/سكريبت)', 'execute (run it)') }
const octOf = bits => [0, 1, 2].map(g => bits[g * 3] * 4 + bits[g * 3 + 1] * 2 + bits[g * 3 + 2]).join('')
const bitsOf = oct => oct.split('').flatMap(d => [(d >> 2) & 1, (d >> 1) & 1, d & 1])
const symOf = bits => bits.map((b, i) => (b ? 'rwx'[i % 3] : '-')).join('')

/* ---------- l-3-1 date & time ---------- */
const MONTHS = [L('يناير', 'Jan'), L('فبراير', 'Feb'), L('مارس', 'Mar'), L('أبريل', 'Apr'), L('مايو', 'May'), L('يونيو', 'Jun'), L('يوليو', 'Jul'), L('أغسطس', 'Aug'), L('سبتمبر', 'Sep'), L('أكتوبر', 'Oct'), L('نوفمبر', 'Nov'), L('ديسمبر', 'Dec')]
function SceneDate() {
  const { p } = useT()
  const [raw, setRaw] = useState('031322302015.00')
  const [sel, setSel] = useState(0)
  const [tz, setTz] = useState('utc')
  const m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{4})\.(\d{2})$/.exec(raw)
  const nums = m ? m.slice(1).map(Number) : null
  const valid = !!nums && nums[0] >= 1 && nums[0] <= 12 && nums[1] >= 1 && nums[1] <= 31 && nums[2] < 24 && nums[3] < 60 && nums[5] < 60
  const last = useRef(['03', '13', '22', '30', '2015', '00'])
  if (valid) last.current = m.slice(1)
  const [MM, DD, hh, mm, YYYY, ss] = last.current
  const hShown = (Number(hh) + (tz === 'local' ? 2 : 0)) % 24
  const calRef = useRef(), dayRef = useRef(), clockRef = useRef(), yearRef = useRef(), timeRef = useRef(), stripRef = useRef()
  const targets = [calRef, dayRef, clockRef, clockRef, yearRef, null, timeRef]
  useEffect(() => { const t = targets[sel]; if (t) pulse(t.current) }, [sel, raw])
  useEffect(() => { if (!valid) shake(stripRef.current) }, [raw, valid])
  const fields = [{ s: MM, w: 62, sub: 'MM' }, { s: DD, w: 62, sub: 'DD' }, { s: hh, w: 62, sub: 'hh' }, { s: mm, w: 62, sub: 'mm' }, { s: YYYY, w: 96, sub: 'YYYY' }, { s: '.', w: 30, sub: '.' }, { s: ss, w: 62, sub: 'ss' }]
  const notes = [
    L('MM = الشهر (01–12): أول خانتين في الأمر تلوّنان رأس النتيجة.', 'MM = month (01–12): the first two digits set the calendar header.'),
    L('DD = اليوم (01–31): الرقم الكبير في النتيجة.', 'DD = day of month (01–31): the big number on the calendar.'),
    L('hh = الساعة بنظام 24 ساعة: عقرب الساعات.', 'hh = hour, 24-hour clock: the short hand.'),
    L('mm = الدقائق: العقرب الذهبي.', 'mm = minutes: the gold hand.'),
    L('YYYY = السنة بأربعة أرقام، ويجب أن تكون 4 لا 2.', 'YYYY = four-digit year — four digits, not two.'),
    L('النقطة فاصل إلزامي قبل الثواني. دونها يرفض الأمر أو يضبط وقتًا خاطئًا.', 'The dot is a required separator before the seconds; without it the command fails or sets the wrong time.'),
    L('ss = الثواني بعد النقطة.', 'ss = seconds, after the dot.')]
  const human = `${DD} ${p(MONTHS[+MM - 1])} ${YYYY} · ${pad(hShown)}:${mm}:${ss}`
  const hot = sel === 2 || sel === 3 || sel === 6
  return <Scene title={p(L('ضبط التاريخ والوقت', 'Setting date & time'))} desc={p(L('sudo date MMDDhhmmYYYY.ss — كل خانة تذهب إلى جزء في الساعة أو النتيجة.', 'sudo date MMDDhhmmYYYY.ss — each field lands on the clock or the calendar.'))}
    controls={<>
      <Row><label className="mono" style={{ display: 'flex', gap: 6, alignItems: 'center', direction: 'ltr' }}>sudo date <input value={raw} onChange={e => setRaw(e.target.value.replace(/[^\d.]/g, '').slice(0, 15))} inputMode="decimal" aria-label="MMDDhhmmYYYY.ss" style={{ ...inputStyle, width: 175, fontSize: 16 }} /></label>
        <Chip on={raw === '031322302015.00'} onClick={() => setRaw('031322302015.00')}>031322302015.00</Chip>
        <Chip on={raw === '082117051986.59'} onClick={() => setRaw('082117051986.59')}>082117051986.59</Chip>
        <Chip danger onClick={() => setRaw('031322302015')}>{p(L('جرّب دون نقطة', 'try without the dot'))}</Chip></Row>
      <Row><FieldChips fields={fields} sel={sel} onSel={setSel} label="fields" /><Seg value={tz} onChange={setTz} ariaLabel="timezone" items={[{ v: 'utc', label: 'UTC' }, { v: 'local', label: p(L('محلي (+2)', 'local (+2)')) }]} /></Row>
    </>}
    legend={<Note tone={!valid ? 'bad' : sel === 5 ? 'gold' : 'info'}>{!valid ? <b>{p(L('الصيغة خاطئة: 12 رقمًا، ثم نقطة، ثم رقمان للثواني — MMDDhhmmYYYY.ss', 'Bad format: 12 digits, a dot, then two seconds digits — MMDDhhmmYYYY.ss'))}</b> : <><b>{p(notes[sel])}</b><div className="mono" style={{ direction: 'ltr', marginTop: 4 }}>= {human}{tz === 'local' ? '  (local = UTC+2)' : '  (UTC)'}</div></>}</Note>}>
    <Tag x={320} y={26} text={`sudo date ${raw}`} mono tone={valid ? 'gold' : 'red'} />
    <Server x={30} y={60} w={100} h={130} label="testserv" state={valid ? 'on' : 'danger'} />
    <g ref={clockRef}><ClockFace x={250} y={130} r={52} h={hShown} m={+mm} /></g>
    {(sel === 2 || sel === 3) && <Halo x={250} y={130} r={60} />}
    <Tag x={250} y={56} text={tz === 'utc' ? 'UTC' : 'UTC+2'} tone="blue" mono size={11} />
    <g ref={timeRef}><Tag x={250} y={202} text={`${pad(hShown)}:${mm}:${ss}`} mono tone={hot ? 'gold' : 'dark'} size={13} /></g>
    <Shadow x={400} y={200} w={150} />
    <Box3 x={400} y={72} w={150} h={122} d={8} r={8}>
      <g ref={calRef}>
        <rect x={400} y={72} width={150} height={32} rx={8} fill={sel === 0 ? 'url(#illu-gold)' : 'var(--bad)'} /><rect x={400} y={92} width={150} height={12} fill={sel === 0 ? '#c9ad2c' : 'var(--bad)'} />
        <text x={475} y={93} textAnchor="middle" fontSize="14" fontWeight="800" fill={sel === 0 ? '#1a1a12' : '#fff'} fontFamily="var(--font)" data-fill="">{p(MONTHS[+MM - 1])}</text>
      </g>
      <g ref={dayRef}><text x={475} y={156} textAnchor="middle" fontSize="42" fontWeight="800" fontFamily="var(--mono)" fill={sel === 1 ? 'var(--gold-ink)' : C.text} data-fill="">{DD}</text></g>
      <g ref={yearRef}><text x={475} y={186} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="var(--mono)" fill={sel === 4 ? 'var(--gold-ink)' : C.muted} data-fill="">{YYYY}</text></g>
    </Box3>
    <ShieldMark x={598} y={130} state={valid ? 'ok' : 'bad'} size={36} />
    <g ref={stripRef}><Strip x={90} y={252} fields={fields} sel={sel} onSel={setSel} size={13} /></g>
  </Scene>
}

/* ---------- l-3-2 users & groups 1 ---------- */
const PASSWD_NOTES = [L('اسم المستخدم: الذي تكتبه عند الدخول.', 'Username: what you log in with.'), L('x = كلمة المرور مشفّرة في /etc/shadow وليست هنا.', 'x = the hashed password lives in /etc/shadow, not here.'), L('UID: رقم المستخدم (أول مستخدم عادي = 1000).', 'UID: the user’s number (first normal user = 1000).'), L('GID: رقم مجموعته الأساسية (ينشئ adduser مجموعة بالاسم نفسه).', 'GID: primary group number (adduser makes a same-name group).'), L('GECOS: الاسم الكامل والغرفة والهاتف التي سألك عنها adduser.', 'GECOS: full name, room, phone — the questions adduser asked.'), L('مجلد المنزل: شقّته في /home.', 'Home directory: his flat in /home.'), L('الـ shell الافتراضي: /bin/bash، ويمكن تغييره.', 'Default shell: /bin/bash, can be changed.')]
const GROUP_NOTES = [L('اسم المجموعة.', 'Group name.'), L('x = كلمة مرور المجموعة (نادرة) في /etc/gshadow.', 'x = group password (rare) lives in /etc/gshadow.'), L('GID: رقم المجموعة.', 'GID: the group’s number.'), L('الأعضاء الإضافيون مفصولون بفاصلة. تبقى المجموعة الجديدة فارغة حتى تضيف أحدًا (الدرس التالي).', 'Extra members, comma-separated. A new group is empty until you add someone (next lesson).')]
function SceneUsers1() {
  const { p } = useT()
  const [users, setUsers] = useState([{ n: 'ahmed', uid: 1000 }, { n: 'test1', uid: 1001 }])
  const [grp, setGrp] = useState(null)
  const [cur, setCur] = useState('test1')
  const [mode, setMode] = useState('passwd')
  const [sel, setSel] = useState(0)
  const [term, setTerm] = useState([{ t: 'sudo adduser test1', kind: 'cmd' }, { t: 'Adding user `test1\' ...', kind: 'out' }, { t: 'New password: ********', kind: 'out' }, { t: 'Is the information correct? [Y/n] Y', kind: 'ok' }])
  const blockRef = useRef(), lastRef = useRef(), ringRef = useRef()
  useEffect(() => { pop(lastRef.current) }, [users.length])
  const u = users.find(x => x.n === cur) || users[0]
  const adduser = () => {
    if (users.length >= 4) { shake(blockRef.current); setTerm([{ t: 'sudo adduser test4', kind: 'cmd' }, { t: p(L('امتلأت العمارة في هذا المثال', 'The block is full in this demo')), kind: 'err' }]); return }
    const n = 'test' + users.length, uid = 1000 + users.length
    setUsers([...users, { n, uid }]); setCur(n); setMode('passwd'); setSel(0)
    setTerm([{ t: `sudo adduser ${n}`, kind: 'cmd' }, { t: `Adding user \`${n}' ...`, kind: 'out' }, { t: `Adding new group \`${n}' (${uid}) ...`, kind: 'out' }, { t: `Creating home directory \`/home/${n}' ...`, kind: 'ok' }])
  }
  const addgroup = () => {
    if (grp) { shake(ringRef.current); setTerm([{ t: 'sudo addgroup testgroup', kind: 'cmd' }, { t: 'addgroup: The group `testgroup\' already exists.', kind: 'err' }]); return }
    setGrp({ gid: 1000 + users.length + 4 }); setMode('group'); setSel(0)
    setTerm([{ t: 'sudo addgroup testgroup', kind: 'cmd' }, { t: `Adding group \`testgroup' (GID ${1000 + users.length + 4}) ...`, kind: 'out' }, { t: 'Done.', kind: 'ok' }])
  }
  const groupsCmd = () => setTerm([{ t: `groups ${u.n}`, kind: 'cmd' }, { t: `${u.n} : ${u.n}${u.n === 'ahmed' ? ' sudo' : ''}`, kind: 'ok' }, { t: p(L('# يعرض مجموعات هذا المستخدم فقط، وليس كل مجموعات السيرفر', '# only this user’s groups, not all groups on the server')), kind: 'out' }])
  const catCmd = which => { setMode(which); setSel(0); setTerm([{ t: `cat /etc/${which}`, kind: 'cmd' }, { t: which === 'passwd' ? `${u.n}:x:${u.uid}:${u.uid}:…:/home/${u.n}:/bin/bash` : grp ? `testgroup:x:${grp.gid}:` : 'sudo:x:27:ahmed', kind: 'ok' }, { t: p(L('# كل سطر = مستخدم/مجموعة', '# one line per user / group')), kind: 'out' }]) }
  const gecos = (u.n === 'ahmed' ? 'Ahmed' : 'Test User') + ',,,'
  const pf = [{ s: u.n, w: 60 }, { s: 'x', w: 30 }, { s: String(u.uid), w: 50 }, { s: String(u.uid), w: 50 }, { s: gecos, w: 110 }, { s: '/home/' + u.n, w: 100 }, { s: '/bin/bash', w: 84 }]
  const gf = grp ? [{ s: 'testgroup', w: 90 }, { s: 'x', w: 30 }, { s: String(grp.gid), w: 50 }, { s: '', w: 110 }] : [{ s: 'sudo', w: 90 }, { s: 'x', w: 30 }, { s: '27', w: 50 }, { s: 'ahmed', w: 110 }]
  const fields = mode === 'passwd' ? pf : gf
  const notes = mode === 'passwd' ? PASSWD_NOTES : GROUP_NOTES
  return <Scene title={p(L('المستخدمون في /home وسطورهم في /etc/passwd', 'Users live in /home, their line lives in /etc/passwd'))} desc={p(L('كل مستخدم = شقة (مجلد) + سطر من 7 خانات. اضغط على مستخدم أو على خانة.', 'Each user = a flat (folder) + a 7-field line. Click a user or a field.'))}
    controls={<>
      <Row><Chip onClick={adduser}>sudo adduser test{users.length}</Chip><Chip on={!!grp} onClick={addgroup}>sudo addgroup testgroup</Chip><Chip onClick={groupsCmd}>groups {u.n}</Chip><Chip on={mode === 'passwd'} onClick={() => catCmd('passwd')}>cat /etc/passwd</Chip><Chip on={mode === 'group'} onClick={() => catCmd('group')}>cat /etc/group</Chip></Row>
      <Row><FieldChips fields={fields} sel={sel} onSel={setSel} label="fields" /></Row>
    </>}
    legend={<Note tone={mode === 'group' ? 'gold' : 'info'}><b className="mono" style={{ direction: 'ltr', display: 'inline-block' }}>/etc/{mode}</b> — {p(notes[sel])}</Note>}>
    <Tag x={60} y={34} text="/home" mono anchor="start" />
    <g ref={blockRef}><Box3 x={30} y={56} w={270} h={200} d={8} r={8} fill={C.body2}>
      {[0, 1, 2, 3].map(i => { const fx = 45 + (i % 2) * 120, fy = 72 + Math.floor(i / 2) * 90; const us = users[i]; const on = us && us.n === cur; return <g key={i} ref={i === users.length - 1 ? lastRef : null}>
        <rect x={fx} y={fy} width={115} height={78} rx={8} fill={us ? C.body : 'none'} stroke={on ? C.gold : C.edge} strokeDasharray={us ? undefined : '4 4'} strokeWidth={on ? 2 : 1.5} opacity={us ? 1 : 0.5} data-draw="" />
        {us && <><FolderBox x={fx + 8} y={fy + 14} w={32} accent={on} /><Person x={fx + 82} y={fy + 30} size={30} name={us.n} active={on} selected={on} onClick={() => { setCur(us.n); setMode('passwd') }} /></>}
      </g> })}
    </Box3></g>
    <TermWin x={320} y={40} w={295} h={104} lines={term} cursor={false} />
    <g ref={ringRef}>{grp ? <><Ring x={400} y={205} r={38} label="testgroup" color={C.green} /><Tag x={400} y={205} text={p(L('فارغ', 'empty'))} size={11} /></> : <><circle cx={400} cy={205} r={38} fill="none" stroke={C.edge} strokeDasharray="3 5" opacity=".5" /><Tag x={400} y={257} text={p(L('لا توجد مجموعة بعد', 'no group yet')) } size={11} /></>}</g>
    <Tag x={545} y={205} text={`UID ${u.uid}`} mono tone="gold" size={11} />
    <Strip x={mode === 'passwd' ? 66 : 175} y={275} fields={fields} sel={sel} onSel={setSel} />
  </Scene>
}

/* ---------- l-3-3 users & groups 2 ---------- */
const RING_TONE = { sudo: ['gold', C.gold], testi: ['green', C.green], docker: ['blue', C.blue] }
function SceneUsers2() {
  const { p } = useT()
  const init = () => ({ ahmed: { groups: ['sudo'], alive: true }, test1: { groups: [], alive: true } })
  const [pp, setPp] = useState(init)
  const [keyGen, setKeyGen] = useState(0)
  const [shield, setShield] = useState('ok')
  const [term, setTerm] = useState([{ t: 'groups test1', kind: 'cmd' }, { t: 'test1 : test1', kind: 'ok' }])
  const [note, setNote] = useState({ tone: 'info', t: L('اختر أمرًا. passwd يغيّر المفتاح، وadduser/deluser مع اسم مجموعة يضيف حلقة أو يزيلها.', 'Pick a command. passwd swaps the key; adduser/deluser with a group name adds or removes a ring.') })
  const keyRef = useRef(), flatRef = useRef()
  useEffect(() => { if (!keyGen || !keyRef.current || reduce()) return; const tl = gsap.timeline(); tl.to(keyRef.current, { opacity: 0, y: -14, duration: 0.25 }).fromTo(keyRef.current, { scale: 0, opacity: 0, y: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' }); return () => tl.kill() }, [keyGen])
  const dead = () => { shake(flatRef.current); setTerm([{ t: 'id test1', kind: 'cmd' }, { t: 'id: ‘test1’: no such user', kind: 'err' }]); setNote({ tone: 'bad', t: L('حُذف test1 — نفّذ reset.', 'test1 was deleted — press reset.') }) }
  const mut = (who, fn) => setPp(s => ({ ...s, [who]: fn(s[who]) }))
  const cmds = [
    { c: 'sudo passwd test1', run: () => { if (!pp.test1.alive) return dead(); setKeyGen(k => k + 1); setTerm([{ t: 'sudo passwd test1', kind: 'cmd' }, { t: 'New password: ********', kind: 'out' }, { t: 'Retype new password: ********', kind: 'out' }, { t: 'passwd: password updated successfully', kind: 'ok' }]); setNote({ tone: 'warn', t: L('تغيّرت دون السؤال عن كلمة المرور القديمة — هذه قوة sudo، ولهذا لا تضف أي شخص إلى مجموعة sudo.', 'Changed without asking the old password — that is sudo’s power, which is why you don’t add everyone to sudo.') }) } },
    { c: 'sudo adduser test1 testi', run: () => { if (!pp.test1.alive) return dead(); mut('test1', u => ({ ...u, groups: [...new Set([...u.groups, 'testi'])] })); setTerm([{ t: 'sudo adduser test1 testi', kind: 'cmd' }, { t: 'Adding user `test1\' to group `testi\' ...', kind: 'out' }, { t: 'Done.', kind: 'ok' }]); setNote({ tone: 'ok', t: L('adduser مستخدم مجموعة = أضِفه إلى المجموعة. أُنشئت الحلقة الخضراء حوله.', 'adduser USER GROUP = add to group. A green ring now surrounds him.') }) } },
    { c: 'sudo deluser test1 testi', run: () => { if (!pp.test1.alive) return dead(); mut('test1', u => ({ ...u, groups: u.groups.filter(g => g !== 'testi') })); setTerm([{ t: 'sudo deluser test1 testi', kind: 'cmd' }, { t: 'Removing user `test1\' from group `testi\' ...', kind: 'out' }, { t: 'Done.', kind: 'ok' }]); setNote({ tone: 'info', t: L('deluser مستخدم مجموعة = أزِله من المجموعة فقط، ويبقى المستخدم نفسه.', 'deluser USER GROUP removes him from the group only; the user stays.') }) } },
    { c: 'sudo usermod -aG docker ahmed', run: () => { mut('ahmed', u => ({ ...u, groups: [...new Set([...u.groups, 'docker'])] })); setTerm([{ t: 'sudo usermod -aG docker ahmed', kind: 'cmd' }, { t: 'groups ahmed', kind: 'cmd' }, { t: 'ahmed : ahmed sudo docker', kind: 'ok' }]); setNote({ tone: 'warn', t: L('-a (append) مهم: دونه يستبدل -G كل المجموعات ويضيع sudo!', '-a (append) matters: without it -G replaces all groups and you lose sudo!') }) } },
    { c: 'sudo adduser test1 sudo', run: () => { if (!pp.test1.alive) return dead(); mut('test1', u => ({ ...u, groups: [...new Set([...u.groups, 'sudo'])] })); setShield('warn'); setTerm([{ t: 'sudo adduser test1 sudo', kind: 'cmd' }, { t: 'Adding user `test1\' to group `sudo\' ...', kind: 'out' }, { t: 'Done.', kind: 'ok' }]); setNote({ tone: 'bad', t: L('الآن يستطيع test1 فعل أي شيء بصلاحية root دون أن يلمس sudoers. لا تمنح sudo إلا للمسؤول.', 'Now test1 can do anything as root without touching sudoers. Give sudo only to admins.') }) } },
    { c: 'sudo deluser test1', danger: true, run: () => { if (!pp.test1.alive) return dead(); mut('test1', u => ({ ...u, alive: false })); setTerm([{ t: 'sudo deluser test1', kind: 'cmd' }, { t: 'Removing user `test1\' ...', kind: 'out' }, { t: 'Warning: home dir /home/test1 kept', kind: 'err' }, { t: 'Done.', kind: 'ok' }]); setNote({ tone: 'warn', t: L('حُذف المستخدم لكن شقته (مجلد المنزل) بقيت. الخيار --remove-home يحذفها أيضًا.', 'The user is gone but his flat (home dir) stays. --remove-home deletes it too.') }) } },
    { c: 'groups test1', run: () => { if (!pp.test1.alive) return dead(); setTerm([{ t: 'groups test1', kind: 'cmd' }, { t: `test1 : test1 ${pp.test1.groups.join(' ')}`, kind: 'ok' }]); setNote({ tone: 'info', t: L('الاسم الأول = المجموعة الأساسية، والباقي مجموعات إضافية.', 'First name = primary group, the rest are supplementary groups.') }) } },
  ]
  const reset = () => { setPp(init()); setShield('ok'); setTerm([{ t: 'groups test1', kind: 'cmd' }, { t: 'test1 : test1', kind: 'ok' }]); setNote({ tone: 'info', t: L('عدنا إلى البداية.', 'Back to the start.') }) }
  const flats = [['ahmed', 45], ['test1', 190]]
  return <Scene title={p(L('دورة حياة المستخدم: كلمة مرور، ومجموعات، وحذف', 'User lifecycle: password, groups, delete'))} desc={p(L('الحلقات حول الشخص = المجموعات الإضافية. الذهبية = sudo.', 'Rings around a person = supplementary groups. Gold = sudo.'))}
    controls={<Row>{cmds.map(c => <Chip key={c.c} danger={c.danger} onClick={c.run}>{c.c}</Chip>)}<Chip onClick={reset}>reset</Chip></Row>}
    legend={<Note tone={note.tone}>{p(note.t)}</Note>}>
    <Tag x={60} y={34} text="/home" mono anchor="start" />
    <Box3 x={30} y={56} w={300} h={215} d={8} r={8} fill={C.body2}>
      {flats.map(([n, fx]) => { const fy = 70, u = pp[n]; const gs = u.groups; return <g key={n} ref={n === 'test1' ? flatRef : null}>
        <rect x={fx} y={fy} width={130} height={190} rx={8} fill={C.body} stroke={C.edge} strokeWidth="1.5" data-draw="" />
        <FolderBox x={fx + 10} y={fy + 8} w={40} accent={!u.alive} />
        {!u.alive && <Tag x={fx + 65} y={fy + 60} text={p(L('بقيت الشقة', 'home kept'))} tone="red" size={10} />}
        {u.alive && <g ref={n === 'test1' ? keyRef : null}><KeyIcon x={fx + 78} y={fy + 22} size={28} tone={n === 'test1' && keyGen ? 'gold' : 'neutral'} /></g>}
        {u.alive && gs.slice(0, 2).map((g, i) => <Ring key={g} x={fx + 65} y={fy + 105} r={34 + i * 10} color={RING_TONE[g][1]} />)}
        <Person x={fx + 65} y={fy + 105} size={44} name={n} role={u.alive ? 'user' : 'ghost'} active={u.alive && gs.includes('sudo')} />
        {u.alive && gs.length > 0 && <Tag x={fx + 65} y={fy + 172} text={gs.join(' · ')} mono tone={RING_TONE[gs[gs.length - 1]][0]} size={11} />}
      </g> })}
    </Box3>
    <TermWin x={360} y={40} w={255} h={110} lines={term} cursor={false} />
    <ShieldMark x={487} y={205} state={shield} size={44} />
    <Tag x={487} y={248} text={shield === 'ok' ? p(L('أقل صلاحية', 'least privilege')) : p(L('sudo = صلاحية root', 'sudo = root power'))} tone={shield === 'ok' ? 'green' : 'red'} size={11} />
  </Scene>
}

/* ---------- l-3-4 apt ---------- */
const DEPS = [['libncurses', 400], ['libtinfo', 480], ['libnl', 560]]
function SceneApt() {
  const { p } = useT()
  const [act, setAct] = useState('idle')
  const [htop, setHtop] = useState('none')
  const [deps, setDeps] = useState('none')
  const [tick, setTick] = useState(0)
  const [term, setTerm] = useState([{ t: 'apt-get --help', kind: 'cmd' }, { t: '# pick a command above', kind: 'out' }])
  const htopRef = useRef(), depRefs = [useRef(), useRef(), useRef()], idxRef = useRef(), srcRef = useRef()
  const fly = (el, cx, cy, delay) => { if (!el) return; if (reduce()) { gsap.set(el, { x: 0, y: 0, opacity: 1, scale: 1 }); return } gsap.fromTo(el, { x: 100 - cx, y: 60 - cy, opacity: 0, scale: 0.4, transformOrigin: '50% 50%' }, { x: 0, y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out', delay }) }
  useEffect(() => {
    if (act === 'install') { DEPS.forEach(([, cx], i) => fly(depRefs[i].current, cx, 262, i * 0.18)); fly(htopRef.current, 500, 212, 0.75) }
    if (act === 'update') pulse(idxRef.current)
    if (act === 'upgrade') depRefs.forEach(r => flash(r.current))
    if (act === 'sources') pulse(srcRef.current)
    if (act === 'remove') { if (reduce() || !htopRef.current) setHtop('none'); else gsap.to(htopRef.current, { y: -40, opacity: 0, duration: 0.5, ease: 'power2.in', onComplete: () => setHtop('none') }) }
  }, [tick])
  const go = (a, lines) => { setAct(a); setTerm(lines); setTick(t => t + 1) }
  const run = a => {
    if (a === 'update') go(a, [{ t: 'sudo apt-get update', kind: 'cmd' }, { t: 'Get:1 http://archive.ubuntu.com jammy InRelease', kind: 'out' }, { t: 'Reading package lists... Done', kind: 'ok' }])
    if (a === 'upgrade') go(a, [{ t: 'sudo apt-get upgrade', kind: 'cmd' }, { t: deps === 'in' ? '3 upgraded, 0 newly installed, 0 to remove.' : '0 upgraded, 0 newly installed, 0 to remove.', kind: 'ok' }])
    if (a === 'search') go(a, [{ t: 'apt-cache search ftp', kind: 'cmd' }, { t: 'vsftpd - lightweight, efficient FTP server', kind: 'out' }, { t: 'filezilla - graphical FTP/SFTP client', kind: 'out' }])
    if (a === 'sources') go(a, [{ t: 'cat /etc/apt/sources.list', kind: 'cmd' }, { t: 'deb http://archive.ubuntu.com/ubuntu jammy main', kind: 'ok' }, { t: '# deb http://archive.ubuntu.com/ubuntu jammy universe', kind: 'out' }])
    if (a === 'install') { if (htop === 'in') return go('idle', [{ t: 'sudo apt-get install htop', kind: 'cmd' }, { t: 'htop is already the newest version.', kind: 'ok' }]); setDeps('in'); setHtop('in'); go(a, [{ t: 'sudo apt-get install htop', kind: 'cmd' }, { t: 'Building dependency tree... Done', kind: 'out' }, { t: 'The following extra packages will be installed:', kind: 'out' }, { t: '  libncurses libtinfo libnl  →  Setting up htop', kind: 'ok' }]) }
    if (a === 'remove') { if (htop !== 'in') return go('idle', [{ t: 'sudo apt-get remove htop', kind: 'cmd' }, { t: "Package 'htop' is not installed, so not removed", kind: 'err' }]); setHtop('out'); setDeps('ghost'); go(a, [{ t: 'sudo apt-get remove htop', kind: 'cmd' }, { t: 'Removing htop ...', kind: 'out' }, { t: 'libncurses libtinfo libnl are no longer required.', kind: 'out' }, { t: "Use 'sudo apt autoremove' to remove them.", kind: 'ok' }]) }
  }
  const notes = {
    idle: L('تأتي البرامج من المستودعات (repositories) بصيغة .deb. يجلب apt البرنامج وكل ما يحتاجه.', 'Software comes from repositories as .deb packages. apt fetches the program and everything it needs.'),
    update: L('update يجدّد «الفهرس» فقط (ملف Packages) — ولم يُحدَّث أي برنامج.', 'update refreshes the index only (the Packages file) — no program was upgraded.'),
    upgrade: L('upgrade هو الذي يحدّث البرامج المثبّتة فعلًا. الخطأ الشائع: تنفّذ update وتظن أنك حدّثت.', 'upgrade is what actually upgrades installed programs. Common mistake: running update and thinking you upgraded.'),
    install: L('Building dependency tree: وصلت الصناديق الصغيرة (dependencies) أولًا، ثم رُكّب htop فوقها.', 'Building dependency tree: the small boxes (dependencies) land first, then htop snaps on top.'),
    remove: L('أُزيل htop، لكن الـ dependencies بقيت رمادية — الأمر sudo apt autoremove يزيلها.', 'htop is gone but its dependencies stay greyed — sudo apt autoremove clears them.'),
    search: L('لا تعرف الاسم؟ apt-cache search كلمة يبحث في الفهرس.', 'Don’t know the name? apt-cache search WORD searches the index.'),
    sources: L('/etc/apt/sources.list: كل سطر مستودع. # = مُعطَّل. احذف # ثم نفّذ update.', '/etc/apt/sources.list: one repository per line. # = disabled. Remove the # then run update.'),
  }
  const busy = ['update', 'upgrade', 'install'].includes(act)
  return <Scene title={p(L('apt: من المستودع إلى السيرفر', 'apt: from the repository to the server'))} desc={p(L('الصناديق = packages. الفهرس ملف منفصل عن البرامج نفسها.', 'Boxes = packages. The index is a file separate from the programs themselves.'))}
    controls={<Row>{[['update', 'sudo apt-get update'], ['upgrade', 'sudo apt-get upgrade'], ['search', 'apt-cache search ftp'], ['install', 'sudo apt-get install htop'], ['remove', 'sudo apt-get remove htop'], ['sources', 'sources.list']].map(([a, c]) => <Chip key={a} on={act === a} onClick={() => run(a)}>{c}</Chip>)}</Row>}
    legend={<Note tone={act === 'upgrade' || act === 'update' ? 'warn' : act === 'remove' ? 'gold' : 'info'}>{p(notes[act])}</Note>}>
    <Cloud x={22} y={14} w={176} label="archive.ubuntu.com" />
    <Link from={[200, 62]} to={[523, 62]} kind="wan" packets={busy ? 3 : 0} dir={1} dur={1.4} />
    <Server x={525} y={20} w={90} h={110} state={busy ? 'busy' : 'on'} label="testserv" />
    <g ref={srcRef}><FileDoc x={48} y={128} w={38} name="sources.list" accent={act === 'sources'} tone={act === 'sources' ? 'gold' : 'neutral'} /></g>
    <g ref={idxRef}><FileDoc x={170} y={128} w={38} name="Packages" accent={act === 'update'} tone={act === 'update' ? 'gold' : 'neutral'} /></g>
    {act === 'update' && <Halo x={189} y={152} r={30} />}
    <TermWin x={30} y={215} w={290} h={92} lines={term} cursor={false} fontSize={9.5} />
    <Box3 x={330} y={172} w={290} h={130} d={6} r={8} fill={C.body2}>
      <Tag x={340} y={186} text={p(L('المثبّتة', 'installed'))} anchor="start" size={11} />
      {deps !== 'none' && DEPS.map(([n, cx], i) => <g key={n}>
        {htop === 'in' && <line x1={500} y1={230} x2={cx} y2={250} stroke={C.edge} strokeWidth="1.5" strokeDasharray="3 3" />}
        <g ref={depRefs[i]}><PackageBox x={cx - 13} y={250} size={26} label={n} ghost={deps === 'ghost'} /></g>
      </g>)}
      {htop !== 'none' && <g ref={htopRef}><PackageBox x={480} y={196} size={40} accent /><Tag x={528} y={212} text="htop" mono tone="gold" anchor="start" /></g>}
      {deps === 'none' && <text x={475} y={250} textAnchor="middle" fontSize="12" fill={C.muted} fontFamily="var(--font)">{p(L('لا يوجد شيء مثبّت بعد', 'nothing installed yet'))}</text>}
    </Box3>
  </Scene>
}

/* ---------- l-3-5 basic networking ---------- */
function SceneNetwork() {
  const { p } = useT()
  const [mode, setMode] = useState('static')
  const [addr, setAddr] = useState('10.0.0.15')
  const [gw, setGw] = useState('10.0.0.1')
  const [host, setHost] = useState('testserv')
  const [up, setUp] = useState(true)
  const [ping, setPing] = useState(true)
  const [note, setNote] = useState(null)
  const portRef = useRef()
  const ip = mode === 'dhcp' ? '10.0.0.42' : addr
  const iface = mode === 'dhcp' ? ['auto eth0', 'iface eth0 inet dhcp', '', '# IP comes from the router'] : ['auto eth0', 'iface eth0 inet static', `    address ${addr}`, '    netmask 255.255.255.0', `    gateway ${gw}`]
  const toggleUp = () => { if (up) { shake(portRef.current); setNote({ tone: 'bad', t: L('sudo ifdown eth0: انقطع الكابل. إذا كنت متصلًا عبر SSH من خلال هذه البطاقة، فقد انفصلت!', 'sudo ifdown eth0: the cable is cut. If you were SSH’d in through this card, you just lost the session!') }) } else setNote({ tone: 'ok', t: L('sudo ifup eth0: عادت البطاقة وأخذت إعداداتها من /etc/network/interfaces.', 'sudo ifup eth0: the card is back, using the settings from /etc/network/interfaces.') }); setUp(!up) }
  const pick = m => { setMode(m); setNote({ tone: m === 'static' ? 'ok' : 'info', t: m === 'static' ? L('السيرفر الحقيقي يحتاج إلى IP ثابت كي يجده العملاء دائمًا على العنوان نفسه.', 'A real server needs a static IP so clients always find it at the same address.') : L('dhcp: يوزّع الراوتر الـ IP تلقائيًا — وقد يتغيّر بعد كل reboot.', 'dhcp: the router hands out an IP automatically — it may change after a reboot.') }) }
  const live = up && ping
  return <Scene title={p(L('بطاقات الشبكة: eth0 وwlan0 وlo', 'Network cards: eth0, wlan0 and lo'))} desc={p(L('eth0 كابل → راوتر → إنترنت. يرسل ping حزمة وينتظر الرد بالـ ms.', 'eth0 cable → router → Internet. ping sends a packet and waits for the echo in ms.'))}
    controls={<>
      <Row><Seg value={mode} onChange={pick} ariaLabel="ip mode" items={[{ v: 'dhcp', label: 'inet dhcp' }, { v: 'static', label: 'inet static' }]} />
        <Chip danger={up} on={!up} onClick={toggleUp}>{up ? 'sudo ifdown eth0' : 'sudo ifup eth0'}</Chip>
        <Chip on={ping} onClick={() => { setPing(!ping); setNote(ping ? { tone: 'info', t: L('Ctrl+C يوقف ping.', 'Ctrl+C stops ping.') } : { tone: 'ok', t: L('ping google.com: ردود بالـ ms = متصل بالإنترنت.', 'ping google.com: replies in ms = you are online.') }) }}>ping google.com</Chip></Row>
      <Row><label style={{ display: 'flex', gap: 6, alignItems: 'center', direction: 'ltr' }}>/etc/hostname <input value={host} onChange={e => setHost(e.target.value.replace(/[^a-z0-9-]/gi, '').slice(0, 12) || 'testserv')} style={{ ...inputStyle, width: 110 }} aria-label="hostname" /></label>
        {mode === 'static' && <><label style={{ display: 'flex', gap: 6, alignItems: 'center', direction: 'ltr' }}>address <input value={addr} onChange={e => setAddr(e.target.value.replace(/[^\d.]/g, '').slice(0, 15))} style={{ ...inputStyle, width: 120 }} aria-label="address" /></label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', direction: 'ltr' }}>gateway <input value={gw} onChange={e => setGw(e.target.value.replace(/[^\d.]/g, '').slice(0, 15))} style={{ ...inputStyle, width: 120 }} aria-label="gateway" /></label></>}</Row>
    </>}
    legend={<Note tone={note ? note.tone : 'info'}>{note ? p(note.t) : p(L('ifconfig يعرض هذه البطاقات مع inet addr (الـ IP) والـ MAC. وlo هو loopback (الجهاز يتواصل مع نفسه) — اتركه.', 'ifconfig lists these cards with inet addr (the IP) and the MAC. lo is loopback (the machine talking to itself) — ignore it.'))}</Note>}>
    <Server x={40} y={60} w={110} h={150} label={host} state={up ? 'on' : 'danger'} />
    {[85, 140, 195].map((py, i) => <rect key={i} x={150} y={py - 5} width={14} height={10} rx={2} fill={C.slot} stroke={i === 0 && !up ? C.bad : i === 0 ? C.green : C.edge} strokeWidth="1.5" ref={i === 0 ? portRef : null} />)}
    <Tag x={172} y={66} text="eth0" mono anchor="start" tone={up ? 'green' : 'red'} size={11} />
    <g stroke={C.blue} strokeWidth="2" fill="none" data-draw=""><path d="M172,140 a10,10 0 0 1 10,-10" /><path d="M172,145 a17,17 0 0 1 17,-17" /><path d="M172,150 a24,24 0 0 1 24,-24" /></g>
    <Tag x={172} y={160} text="wlan0" mono anchor="start" tone="blue" size={11} />
    <path d="M164,195 c40,-28 40,28 0,0" fill="none" stroke={C.edge} strokeWidth="2" strokeDasharray="3 3" data-draw="" />
    <Tag x={172} y={215} text="lo 127.0.0.1" mono anchor="start" size={11} />
    <Link from={[164, 85]} to={[300, 152]} kind="lan" packets={live ? 2 : 0} dir="both" off={!up} />
    <Tag x={242} y={97} text={mode === 'dhcp' ? `dhcp ${ip}` : ip} mono tone={mode === 'dhcp' ? 'blue' : 'green'} size={11} />
    <Router x={300} y={140} label={mode === 'dhcp' ? 'router · DHCP' : `gw ${gw}`} />
    <Link from={[395, 150]} to={[482, 88]} kind="wan" packets={live ? 2 : 0} dir="both" off={!up} />
    <Cloud x={470} y={30} w={140} label="google.com" />
    <Tag x={545} y={128} text={!up ? 'unreachable' : ping ? 'time=14 ms' : 'idle'} mono tone={!up ? 'red' : ping ? 'green' : 'neutral'} size={11} />
    <TermWin x={300} y={205} w={320} h={100} title="/etc/network/interfaces" lines={iface} cursor={false} fontSize={10} />
  </Scene>
}

/* ---------- l-3-6 permissions 1: ls -l ---------- */
function SceneLsDecoder() {
  const { p } = useT()
  const [bits, setBits] = useState(bitsOf('764'))
  const [isDir, setDir] = useState(false)
  const [sel, setSel] = useState(0)
  const oct = octOf(bits), sym = symOf(bits)
  const name = isDir ? 'Documents' : 'test.txt'
  const fields = [{ s: isDir ? 'd' : '-', w: 28, fill: 'var(--gold-soft)' }, ...sym.split('').map((ch, i) => ({ s: ch, w: 28, fill: i < 3 ? 'var(--accent-soft)' : i < 6 ? 'var(--info-soft)' : undefined })), { s: '1', w: 26 }, { s: 'cody', w: 46 }, { s: 'root', w: 46 }, { s: isDir ? '4096' : '12', w: 42 }, { s: name, w: 78 }]
  const lampRefs = [useRef(), useRef(), useRef()]
  useEffect(() => { if (sel >= 1 && sel <= 9) pulse(lampRefs[Math.floor((sel - 1) / 3)].current) }, [sel, bits])
  const who = i => Math.floor((i - 1) / 3), ch = i => 'rwx'[(i - 1) % 3]
  const permNote = i => { const g = who(i), c = ch(i), on = bits[i - 1]; const what = c === 'x' && isDir ? L('دخول المجلد (cd)', 'enter the directory (cd)') : PERM[c]; return on ? L(`${p(WHO[g])}: ${c} = ${p(what)} ✓`, `${p(WHO[g])}: ${c} = ${p(what)} ✓`) : L(`${p(WHO[g])}: الشرطة = لا يوجد ${c} (${p(what)})`, `${p(WHO[g])}: dash = no ${c} (${p(what)})`) }
  const notes = {
    0: isDir ? L('الحرف الأول d = directory (مجلد).', 'First char d = directory.') : L('الحرف الأول - = ملف عادي. وإن كان d فهو مجلد.', 'First char - = regular file; d would mean directory.'),
    10: L('عدد الروابط (hard links). غير مهم الآن.', 'Link count (hard links). Not important for now.'),
    11: L('المالك (user): المستخدم الذي يملك الملف — cody.', 'Owner (user): the user who owns the file — cody.'),
    12: L('المجموعة المالكة: هنا root ليتضح الفرق بين المالك والمجموعة.', 'Group owner: root here, to show owner and group can differ.'),
    13: L('الحجم بالـ bytes. ويكتبه ls -lh بوحدات K/M.', 'Size in bytes. ls -lh prints K/M.'),
    14: L('الاسم. ويعرض ls -la أيضًا الملفات المخفية التي تبدأ بنقطة.', 'The name. ls -la also shows hidden dot-files.'),
  }
  const note = sel >= 1 && sel <= 9 ? permNote(sel) : notes[sel]
  const haloAt = sel === 0 || sel >= 13 ? [320, 115] : (sel >= 1 && sel <= 3) || sel === 11 ? [110, 165] : (sel >= 4 && sel <= 6) || sel === 12 ? [320, 205] : sel >= 7 && sel <= 9 ? [530, 165] : null
  return <Scene title={p(L('تفكيك سطر ls -l', 'Decoding an ls -l line'))} desc={p(L('10 أحرف: النوع، ثم 3×3 مصابيح للمالك والمجموعة والآخرين. المصباح المضيء = الصلاحية موجودة.', '10 chars: the type, then 3×3 lamps for owner, group and others. A lit lamp = permission granted.'))}
    controls={<>
      <Row><Seg value={isDir ? 'd' : 'f'} onChange={v => setDir(v === 'd')} ariaLabel="type" items={[{ v: 'f', label: p(L('ملف', 'file')) }, { v: 'd', label: p(L('مجلد', 'directory')) }]} />
        <Seg value={oct} onChange={v => setBits(bitsOf(v))} ariaLabel="preset" items={['764', '644', '770', '777'].map(v => ({ v, label: v }))} /></Row>
      <Row><FieldChips fields={fields} sel={sel} onSel={setSel} label="ls -l fields" /></Row>
    </>}
    legend={<Note tone={sel === 0 ? 'gold' : sel <= 3 ? 'ok' : sel <= 6 ? 'info' : oct === '777' ? 'bad' : 'info'}><b>{p(note)}</b>{sel >= 1 && sel <= 9 && <div className="mono" style={{ direction: 'ltr', marginTop: 4 }}>{sym.slice(who(sel) * 3, who(sel) * 3 + 3)} = {oct[who(sel)]}   ·   {sym} = {oct}{oct === '777' ? '  ← ' + p(L('الأخطر', 'least secure')) : ''}</div>}</Note>}>
    <Strip x={38} y={38} fields={fields} sel={sel} onSel={setSel} size={13} />
    {haloAt && <Halo x={haloAt[0]} y={haloAt[1]} r={34} />}
    {isDir ? <FolderBox x={294} y={90} w={52} accent={sel === 0} /> : <FileDoc x={298} y={86} w={44} accent={sel === 0} />}
    <Tag x={110} y={122} text={p(WHO[0])} tone="green" size={11} /><Person x={110} y={165} size={44} name="cody" active={sel >= 1 && sel <= 3} />
    <g ref={lampRefs[0]}><LampRow x={110} y={240} bits={bits.slice(0, 3)} /></g>
    <Tag x={320} y={168} text={p(WHO[1])} tone="blue" size={11} /><Pair x={320} y={205} size={34} name="root" active={sel >= 4 && sel <= 6} />
    <g ref={lampRefs[1]}><LampRow x={320} y={278} bits={bits.slice(3, 6)} /></g>
    <Tag x={530} y={122} text={p(WHO[2])} size={11} /><Person x={508} y={168} size={30} role="ghost" /><Person x={552} y={168} size={30} role="ghost" /><Person x={530} y={160} size={34} role="ghost" active={sel >= 7 && sel <= 9} />
    <g ref={lampRefs[2]}><LampRow x={530} y={240} bits={bits.slice(6, 9)} /></g>
  </Scene>
}

/* ---------- l-3-7 permissions 2: chmod / chown / chgrp ---------- */
function SceneChmod() {
  const { p } = useT()
  const [bits, setBits] = useState(bitsOf('664'))
  const [owner, setOwner] = useState('cody')
  const [group, setGroup] = useState('cody')
  const [cmd, setCmd] = useState('chmod 664 test.txt')
  const oct = octOf(bits), sym = symOf(bits)
  const [txt, setTxt] = useState(oct)
  useEffect(() => setTxt(oct), [oct])
  const exec = bits[2] || bits[5] || bits[8]
  const risk = bits[7] ? 'bad' : oct === '777' ? 'bad' : 'ok'
  const ownerRef = useRef(), groupRef = useRef(), fileRef = useRef(), shieldRef = useRef()
  useEffect(() => { pop(ownerRef.current) }, [owner]); useEffect(() => { pop(groupRef.current) }, [group]); useEffect(() => { pulse(shieldRef.current) }, [risk])
  useEffect(() => { if (exec) pulse(fileRef.current) }, [exec])
  const setOct = v => { if (/^[0-7]{3}$/.test(v)) { setBits(bitsOf(v)); setCmd(`chmod ${v} test.txt`) } }
  const toggle = i => { const b = bits.map((v, j) => (j === i ? 1 - v : v)); setBits(b); setCmd(`chmod ${octOf(b)} test.txt`) }
  const notes = {
    chown: L('sudo chown root test.txt: أصبح المالك root. من الآن فصاعدًا تحتاج sudo لإعادته.', 'sudo chown root test.txt: root owns it now. From here on you need sudo to change it back.'),
    chgrp: L('sudo chgrp root test.txt: تغيّرت المجموعة المالكة. إذا كان الملف ملكك يمكنك تغيير مجموعته إلى مجموعة أنت عضو فيها دون sudo.', 'sudo chgrp root test.txt: group owner changed. For your own file you can chgrp to one of your groups without sudo.'),
    both: L('chown user:group يغيّر الاثنين دفعة واحدة.', 'chown user:group changes both at once.'),
  }
  const lastKind = cmd.startsWith('sudo chown ahmed') ? 'both' : cmd.startsWith('sudo chown') ? 'chown' : cmd.startsWith('sudo chgrp') ? 'chgrp' : 'chmod'
  const cols = [270, 350, 430], rows = [100, 140, 180]
  return <Scene title={p(L('chmod بالأرقام + chown / chgrp', 'chmod in octal + chown / chgrp'))} desc={p(L('لكل مصباح وزن: r=4 w=2 x=1. مجموع كل عمود = رقم في العدّاد.', 'Each lamp has a weight: r=4 w=2 x=1. Each column’s sum = one digit on the odometer.'))}
    controls={<>
      <Row><label className="mono" style={{ display: 'flex', gap: 6, alignItems: 'center', direction: 'ltr' }}>chmod <input value={txt} inputMode="numeric" maxLength={3} onChange={e => { setTxt(e.target.value); setOct(e.target.value) }} style={{ ...inputStyle, width: 64, fontSize: 18, textAlign: 'center' }} aria-label="octal" /> test.txt</label>
        {['777', '664', '700', '755'].map(v => <Chip key={v} on={oct === v} danger={v === '777'} onClick={() => setOct(v)}>chmod {v}</Chip>)}
        <Chip on={!!bits[2]} onClick={() => { if (!bits[2]) { const b = [...bits]; b[2] = 1; b[5] = 1; b[8] = 1; setBits(b) } setCmd('chmod +x test.txt') }}>chmod +x</Chip></Row>
      <Row><Chip on={owner === 'root'} onClick={() => { setOwner('root'); setCmd('sudo chown root test.txt') }}>sudo chown root test.txt</Chip>
        <Chip on={group === 'root'} onClick={() => { setGroup('root'); setCmd('sudo chgrp root test.txt') }}>sudo chgrp root test.txt</Chip>
        <Chip onClick={() => { setOwner('ahmed'); setGroup('gis'); setCmd('sudo chown ahmed:gis test.txt') }}>sudo chown ahmed:gis test.txt</Chip>
        <Chip onClick={() => { setOwner('cody'); setGroup('cody'); setOct('664') }}>reset</Chip></Row>
    </>}
    legend={<Note tone={lastKind !== 'chmod' ? 'gold' : risk === 'bad' ? 'bad' : exec ? 'ok' : 'info'}>{lastKind !== 'chmod' ? p(notes[lastKind]) : risk === 'bad' ? p(L('خطر: الآخرون (أي شخص على السيرفر) يستطيعون الكتابة في الملف. والقيمة 777 هي الأخطر.', 'Risky: others (anyone on the server) can write to this file. 777 is the least secure setting.')) : exec ? p(L('يوجد x → يظهر الملف باللون الأخضر في ls ويعمل كبرنامج/سكريبت.', 'Has x → the file shows green in ls and can run as a program/script.')) : p(L('جيد: الآخرون لا يكتبون. اضغط على المصابيح أو اكتب الرقم.', 'OK: others cannot write. Click the lamps or type the number.'))}</Note>}>
    <g ref={fileRef}>{exec && <circle cx={76} cy={95} r={50} fill="var(--accent)" opacity=".22" style={{ filter: 'blur(10px)' }} />}<FileDoc x={50} y={60} w={52} name="test.txt" tone={exec ? 'green' : 'neutral'} accent={exec} /></g>
    <Tag x={80} y={190} text={p(WHO[0])} tone="green" size={11} /><g ref={ownerRef}><Person x={80} y={228} size={40} name={owner} role={owner === 'root' ? 'root' : 'user'} /></g>
    <Tag x={170} y={190} text={p(WHO[1])} tone="blue" size={11} /><g ref={groupRef}><Pair x={170} y={228} size={32} name={group} /></g>
    {cols.map((cx, g) => <Tag key={g} x={cx} y={60} text={p(WHO[g])} tone={['green', 'blue', 'neutral'][g]} size={11} />)}
    {rows.map((ry, r) => <Tag key={r} x={228} y={ry} text={'rwx'[r] + '=' + [4, 2, 1][r]} mono size={10} />)}
    {cols.map((cx, g) => rows.map((ry, r) => <Lamp key={g + '-' + r} x={cx} y={ry} ch={'rwx'[r]} on={!!bits[g * 3 + r]} onClick={() => toggle(g * 3 + r)} r={15} />))}
    <Tag x={350} y={232} text={'-' + sym} mono tone="dark" size={13} />
    <Tag x={350} y={262} text={cmd} mono tone="gold" size={11} />
    {[490, 535, 580].map((wx, i) => <Wheel key={i} id={`s3-wheel-${i}`} x={wx} y={70} d={+oct[i]} />)}
    {[490, 535, 580].map((wx, i) => <FitText key={i} x={wx + 19} y={148} max={42} textAnchor="middle" fontSize={10} minSize={8} fontFamily="var(--font)" fill={C.muted}>{p(WHO[i])}</FitText>)}
    <g ref={shieldRef}><ShieldMark x={545} y={215} state={risk} size={40} /></g>
    <Tag x={545} y={255} text={risk === 'bad' ? p(L('أي شخص يكتب', 'anyone can write')) : p(L('آمن', 'safe'))} tone={risk === 'bad' ? 'red' : 'green'} size={11} />
  </Scene>
}

/* ---------- l-3-8 ACLs ---------- */
function SceneAcl() {
  const { p } = useT()
  const [o, setO] = useState([1, 1, 0]), [g, setG] = useState([1, 0, 0]), [ot, setOt] = useState([1, 0, 0])
  const [liam, setLiam] = useState(null)
  const [mask, setMask] = useState([1, 1, 1])
  const [last, setLast] = useState('getfacl test36')
  const liamRef = useRef(), maskRef = useRef()
  useEffect(() => { if (liam) pop(liamRef.current) }, [!!liam])
  useEffect(() => { pulse(maskRef.current) }, [mask.join('')])
  const str = b => b.map((v, i) => (v ? 'rwx'[i] : '-')).join('')
  const eff = b => b.map((v, i) => v & mask[i])
  const tog = (set, arr) => i => set(arr.map((v, j) => (j === i ? 1 - v : v)))
  const lines = [{ t: '# file: test36', kind: 'out' }, { t: `user::${str(o)}`, kind: 'out' }]
  if (liam) lines.push({ t: `user:liam:${str(liam)}` + (str(eff(liam)) !== str(liam) ? `  #eff:${str(eff(liam))}` : ''), kind: str(eff(liam)) !== str(liam) ? 'err' : 'ok' })
  lines.push({ t: `group::${str(g)}` + (str(eff(g)) !== str(g) ? `  #eff:${str(eff(g))}` : ''), kind: 'out' }, { t: `mask::${str(mask)}`, kind: 'ok' }, { t: `other::${str(ot)}`, kind: 'out' })
  const maskStr = str(mask)
  const clipped = (liam && str(eff(liam)) !== str(liam)) || str(eff(g)) !== str(g)
  const cols = [130, 210, 290, 380], rows = [115, 155, 195]
  return <Scene title={p(L('ACL: صلاحيات بالاسم + الـ mask', 'ACLs: named permissions + the mask'))} desc={p(L('setfacl يضيف عمودًا جديدًا للمستخدم liam. الإطار الذهبي = mask: حد أعلى للمجموعة وللأسماء المضافة.', 'setfacl adds a new column for user liam. The gold frame = mask: a ceiling for the group and named entries.'))}
    controls={<>
      <Row><Chip on={!!liam} onClick={() => { setLiam([1, 1, 1]); setLast('setfacl -m u:liam:rwx test36') }}>setfacl -m u:liam:rwx test36</Chip>
        <Chip danger onClick={() => { setLiam(null); setLast('setfacl -x u:liam test36') }}>setfacl -x u:liam test36</Chip>
        <Chip on={last === 'getfacl test36'} onClick={() => setLast('getfacl test36')}>getfacl test36</Chip></Row>
      <Row><span className="mono" style={{ direction: 'ltr' }}>setfacl -m m::</span><Seg value={maskStr} onChange={v => { setMask(v.split('').map(c => (c === '-' ? 0 : 1))); setLast(`setfacl -m m::${v.replace(/-/g, '')} test36`) }} ariaLabel="mask" items={['rwx', 'rw-', 'r--', '---'].map(v => ({ v, label: v }))} /></Row>
    </>}
    legend={<Note tone={clipped ? 'warn' : liam ? 'ok' : 'info'}>{clipped ? p(L('الـ mask أقل من الصلاحيات الممنوحة: المصابيح المشطوبة ممنوحة على الورق فقط، أما الفعلية (effective) فأقل. إذا كان mask = --- فلا يملك liam أي صلاحية فعليًا.', 'The mask is lower than what was granted: slashed lamps are granted on paper but the effective rights are lower. With mask --- Liam effectively has nothing.')) : liam ? p(L('أصبح لـ liam عمود خاص به — دون تغيير المالك أو المجموعة. ويعرض getfacl القصة كاملة.', 'Liam has his own column now — without changing owner or group. getfacl shows the whole story.')) : p(L('نظام المصابيح التسعة لا يكفي عندما تريد منح شخص واحد صلاحية باسمه. اضغط setfacl -m. (ليست عليه أسئلة)', 'Nine lamps are not enough when one named person needs access. Click setfacl -m. (Not quizzed.)'))}</Note>}>
    <FileDoc x={30} y={70} w={44} name="test36" />
    {[WHO[0], WHO[1], L('u:liam', 'u:liam'), WHO[2]].map((w, i) => (i !== 2 || liam) && <Tag key={i} x={cols[i]} y={72} text={p(w)} tone={['green', 'blue', 'gold', 'neutral'][i]} size={11} mono={i === 2} />)}
    <g ref={maskRef}><rect x={172} y={92} width={liam ? 158 : 76} height={126} rx={12} fill="none" stroke={C.gold} strokeWidth="2" strokeDasharray="6 4" />
      {rows.map((ry, r) => !mask[r] && <rect key={r} x={174} y={ry - 18} width={(liam ? 158 : 76) - 4} height={36} rx={8} fill="var(--bad-soft)" opacity=".6" />)}
      <Tag x={liam ? 251 : 210} y={240} text={`mask ${maskStr}`} mono tone="gold" size={11} /></g>
    {rows.map((ry, r) => <g key={r}>
      <Lamp x={cols[0]} y={ry} ch={'rwx'[r]} on={!!o[r]} onClick={() => tog(setO, o)(r)} />
      <Lamp x={cols[1]} y={ry} ch={'rwx'[r]} on={!!g[r]} eff={!!mask[r]} onClick={() => tog(setG, g)(r)} />
      {liam && <g ref={r === 0 ? liamRef : null}><Lamp x={cols[2]} y={ry} ch={'rwx'[r]} on={!!liam[r]} eff={!!mask[r]} onClick={() => tog(setLiam, liam)(r)} /></g>}
      <Lamp x={cols[3]} y={ry} ch={'rwx'[r]} on={!!ot[r]} onClick={() => tog(setOt, ot)(r)} />
    </g>)}
    {liam && <Person x={290} y={275} size={26} name="liam" active />}
    <Person x={130} y={275} size={26} name="ahmed" />
    <TermWin x={425} y={40} w={195} h={150} title={last} lines={lines} cursor={false} fontSize={10} />
    <Tag x={522} y={215} text={clipped ? 'effective < granted' : 'effective = granted'} mono tone={clipped ? 'red' : 'green'} size={10} />
  </Scene>
}

/* ---------- l-3-9 filesystem 1: disk pipeline ---------- */
const STATIONS = [60, 180, 300, 420, 540]
function SceneDiskPipeline() {
  const { p } = useT()
  const [step, setStep] = useState(0)
  const [tool, setTool] = useState('fdisk')
  const diskRef = useRef(), pressRef = useRef(), barRef = useRef(), pctRef = useRef()
  useEffect(() => { const el = diskRef.current; if (!el) return; const x = STATIONS[step] - 60; if (reduce()) gsap.set(el, { x }); else gsap.to(el, { x, duration: 0.8, ease: 'power2.inOut' }) }, [step])
  useEffect(() => { if (step !== 2 || !pressRef.current || reduce()) return; const tl = gsap.timeline({ delay: 0.8 }); tl.to(pressRef.current, { y: 46, duration: 0.3, ease: 'power3.in' }).to(pressRef.current, { y: 0, duration: 0.5, ease: 'power2.out' }); return () => tl.kill() }, [step])
  useEffect(() => { if (!barRef.current) return; if (step === 4) { gsap.fromTo(barRef.current, { attr: { width: 0 } }, { attr: { width: 50 * 0.06 + 3 }, duration: 1, delay: reduce() ? 0 : 0.8, ease: 'power2.out' }); setTimeout(() => countUp(pctRef.current, 1, { suffix: '%', dur: 0.9 }), reduce() ? 0 : 800) } else { gsap.set(barRef.current, { attr: { width: 0 } }); if (pctRef.current) pctRef.current.textContent = '—' } }, [step])
  const S = [
    { k: L('قرص جديد', 'new disk'), sub: 'fdisk -l', c: 'sudo fdisk -l', d: L('/dev/sdb متصل لكن بلا partitions وغير mounted — مثل فلاشة عملت لها eject وهي ما زالت في الجهاز. لن يعرضه df -h.', '/dev/sdb is attached but has no partitions and is not mounted — like an ejected USB still plugged in. df -h won’t show it.') },
    { k: L('تقسيم', 'partition'), sub: tool === 'fdisk' ? 'fdisk /dev/sdb' : 'parted /dev/sdb', c: tool === 'fdisk' ? 'sudo fdisk /dev/sdb   # n, p, 1, ⏎, ⏎, w' : 'sudo parted /dev/sdb   # mklabel gpt, mkpart, quit', d: tool === 'fdisk' ? L('n جديد، وp primary، وw للكتابة. دون w لا يُكتب شيء. النتيجة: /dev/sdb1.', 'n new, p primary, w write. Without w nothing is written. Result: /dev/sdb1.') : L('parted أقوى ويجب استخدامه للأقراص الأكبر من 2TB (جدول GPT بدلًا من msdos).', 'parted is more powerful and required above 2 TB (GPT table instead of msdos).') },
    { k: L('نظام ملفات', 'filesystem'), sub: 'mkfs.ext4', c: 'sudo mkfs.ext4 /dev/sdb1', d: L('يختم المكبس ext4 على الـ partition. وتضيع أي بيانات قديمة.', 'The press stamps ext4 onto the partition. Any old data is gone.') },
    { k: L('تركيب', 'mount'), sub: 'mount', c: 'sudo mkdir /mnt/sdb && sudo mount /dev/sdb1 /mnt/sdb', d: L('أصبح القرص مجلدًا يمكنك الكتابة فيه: /mnt/sdb.', 'The disk is now a folder you can write to: /mnt/sdb.') },
    { k: L('المساحة', 'usage'), sub: 'df -h', c: 'df -h', d: L('يعرض العدّاد الأقراص المُركَّبة فقط، ومساحتها بصيغة مقروءة (h = human).', 'The gauge lists mounted filesystems only, with human-readable sizes (h = human).') },
  ]
  return <Scene title={p(L('من قرص فارغ إلى مجلد تستخدمه', 'From a blank disk to a usable folder'))} desc={p(L('5 محطات على السير: يتحرك القرص من محطة إلى أخرى. اضغط على محطة أو استخدم الأسهم.', 'Five stations on a conveyor: the disk moves from one to the next. Click a station or use the arrows.'))}
    controls={<Row><Stepper step={step} total={5} onStep={setStep} labels={{ next: p(L('الخطوة التالية ›', 'next step ›')) }} /><Seg value={tool} onChange={setTool} ariaLabel="tool" items={[{ v: 'fdisk', label: 'fdisk' }, { v: 'parted', label: 'parted (>2TB)' }]} /></Row>}
    legend={<Note tone={step === 2 ? 'warn' : step === 4 ? 'ok' : 'info'}><code className="mono" style={{ direction: 'ltr', display: 'block', marginBottom: 4 }}>{S[step].c}</code>{p(S[step].d)}</Note>}>
    <Server x={25} y={30} w={70} h={84} bays={1} leds={3} />
    <TermWin x={130} y={40} w={100} h={74} title={tool} lines={tool === 'fdisk' ? ['n → new', 'p → primary', 'w → write'] : ['mklabel gpt', 'mkpart', 'quit']} cursor={false} fontSize={10} />
    <g ref={pressRef}><rect x={293} y={22} width={14} height={24} fill={C.body2} stroke={C.edge} strokeWidth="1.5" /><Box3 x={262} y={46} w={76} h={34} d={6} r={5} fill={C.slot}><text x={300} y={68} textAnchor="middle" fontSize="14" fontWeight="800" fontFamily="var(--mono)" fill="#e3c64a">ext4</text></Box3></g>
    <FolderBox x={395} y={48} w={50} name="/mnt/sdb" accent={step >= 3} open={step >= 3} />
    <Box3 x={505} y={46} w={70} h={64} d={6} r={6}>
      <FitText x={540} y={64} max={58} textAnchor="middle" fontSize={10} minSize={8} fontFamily="var(--mono)" fill={C.muted}>df -h · 20G</FitText>
      <rect x={515} y={72} width={50} height={10} rx={4} fill={C.slot} /><rect ref={barRef} x={515} y={72} width={0} height={10} rx={4} fill={C.ok} />
      <text ref={pctRef} x={540} y={100} textAnchor="middle" fontSize="14" fontWeight="800" fontFamily="var(--mono)" fill={C.text}>—</text>
    </Box3>
    <rect x={20} y={194} width={600} height={8} rx={4} fill={C.slot} /><line x1={24} x2={616} y1={198} y2={198} stroke={C.body2} strokeWidth="2" strokeDasharray="8 8" />
    <g ref={diskRef}><Disk x={25} y={140} w={70} label={step >= 1 ? '/dev/sdb1' : '/dev/sdb'} partitions={step >= 1 ? [{ label: 'sdb1', pct: 1, tone: step >= 2 ? 'green' : 'sand' }] : undefined} mounted={step >= 3} accent />
      {step >= 2 && <Tag x={60} y={128} text="ext4" mono tone="green" size={11} />}</g>
    {STATIONS.map((cx, i) => <Slab key={i} x={cx - 52} y={262} w={104} h={34} label={`${i + 1}. ${p(S[i].k)}`} sub={S[i].sub} selected={step === i} onClick={() => setStep(i)} tone={i < step ? 'green' : 'neutral'} />)}
  </Scene>
}

/* ---------- l-3-10 filesystem 2: mount / umount / fstab ---------- */
const FSTAB_NOTES = [L('الـ file system: احصل عليه بـ sudo blkid. الـ UUID أكثر موثوقية من /dev/sdb1 لأن الأحرف قد تتبدّل بعد إضافة قرص.', 'The filesystem: get it from sudo blkid. UUID is safer than /dev/sdb1 because letters can shift after adding a disk.'), L('الـ mount point: المجلد الذي سيظهر فيه القرص.', 'Mount point: the folder where the disk appears.'), L('النوع: ext3 / ext4 / xfs …', 'Type: ext3 / ext4 / xfs …'), L('الخيارات: defaults تكفي غالبًا.', 'Options: defaults is usually fine.'), L('dump: نظام نسخ احتياطي قديم — اتركه 0.', 'dump: legacy backup flag — keep 0.'), L('pass: ترتيب فحص الأخطاء عند الـ boot: ‏1 للقرص الأساسي، و2 للبقية، و0 بلا فحص.', 'pass: fsck order at boot: 1 for the root disk, 2 for the rest, 0 = never.')]
function SceneFstab() {
  const { p } = useT()
  const [mounted, setMounted] = useState(false)
  const [inside, setInside] = useState(false)
  const [files, setFiles] = useState(0)
  const [stray, setStray] = useState(false)
  const [bad, setBad] = useState(false)
  const [blk, setBlk] = useState(false)
  const [sel, setSel] = useState(-1)
  const [boot, setBoot] = useState('idle')
  const [note, setNote] = useState({ tone: 'info', t: L('للقرص partition لكنه غير متصل بمجلد بعد. نفّذ mount.', 'The disk has a partition but is not attached to a folder yet. Mount it.') })
  const folderRef = useRef(), stripRef = useRef(), timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (mounted) pulse(folderRef.current) }, [mounted])
  const doMount = () => { if (mounted) return setNote({ tone: 'info', t: L('مُركَّب بالفعل.', 'Already mounted.') }); setMounted(true); setStray(false); setNote({ tone: 'ok', t: L('sudo mount -t ext3 /dev/sdb1 /mnt/sdb: اتصل الخط. أي شيء تكتبه في /mnt/sdb يُكتب على القرص.', 'sudo mount -t ext3 /dev/sdb1 /mnt/sdb: the link is up. Anything written in /mnt/sdb lands on the disk.') }) }
  const doUmount = () => { if (!mounted) return setNote({ tone: 'info', t: L('غير مُركَّب أصلًا.', 'Not mounted anyway.') }); if (inside) { shake(folderRef.current); return setNote({ tone: 'bad', t: L('umount: target is busy — أنت داخل /mnt/sdb. اخرج منه أولًا (cd ..).', 'umount: target is busy — you are standing inside /mnt/sdb. Leave it first (cd ..).') }) } setMounted(false); setNote({ tone: 'warn', t: L('umount (وليس unmount!) فصل القرص عن المجلد. المجلد فارغ الآن والملفات ما زالت على القرص.', 'umount (not unmount!) detached the disk. The folder is empty now; the files are still on the disk.') }) }
  const write = () => { if (mounted) { setFiles(f => Math.min(3, f + 1)); setNote({ tone: 'ok', t: L('كُتب الملف على /dev/sdb1 عبر /mnt/sdb.', 'The file was written to /dev/sdb1 through /mnt/sdb.') }) } else { setStray(true); shake(folderRef.current); setNote({ tone: 'bad', t: L('المجلد غير مُركَّب → كُتب الملف على قرص النظام نفسه وليس على sdb1!', 'The folder is not mounted → the file landed on the system disk, not on sdb1!') }) } }
  const reboot = () => { clearTimeout(timer.current); setMounted(false); setInside(false); setBoot('booting'); setNote({ tone: 'info', t: L('reboot… يقرأ النظام /etc/fstab ويركّب كل سطر تلقائيًا.', 'reboot… the system reads /etc/fstab and mounts every line automatically.') }); timer.current = setTimeout(() => { if (bad) { setBoot('fail'); shake(stripRef.current); setNote({ tone: 'bad', t: L('الـ UUID غير موجود → تحذير عند الـ boot وقد يدخل النظام emergency mode. راجع blkid.', 'UUID not found → boot warning, possibly emergency mode. Check blkid.') }) } else { setBoot('ok'); setMounted(true); setNote({ tone: 'ok', t: L('رُكّب تلقائيًا من سطر fstab — دون أن تكتب mount.', 'Mounted automatically from the fstab line — no mount command needed.') }) } }, 1100) }
  const uuid = bad ? 'UUID=dead…beef' : 'UUID=3f1c…e9'
  const fields = [{ s: uuid, w: 122, fill: bad ? 'var(--bad-soft)' : blk ? 'var(--gold-soft)' : undefined, stroke: bad ? C.red : undefined }, { s: '/mnt/sdb', w: 80 }, { s: 'ext4', w: 50 }, { s: 'defaults', w: 76 }, { s: '0', w: 30 }, { s: '2', w: 30 }]
  const shield = boot === 'fail' ? 'bad' : boot === 'ok' ? 'ok' : 'warn'
  return <Scene title={p(L('mount و umount وملف \u200E/etc/fstab\u200E', 'mount, umount and /etc/fstab'))} desc={p(L('الخط بين القرص والمجلد هو الـ mount. وسطر fstab يعيد توصيله مع كل boot.', 'The link between disk and folder is the mount. The fstab line re-connects it at every boot.'))}
    controls={<>
      <Row><Chip on={mounted} onClick={doMount}>sudo mount -t ext3 /dev/sdb1 /mnt/sdb</Chip><Chip danger onClick={doUmount}>sudo umount /dev/sdb1</Chip><Chip on={inside} onClick={() => setInside(!inside)}>{inside ? 'cd ..' : 'cd /mnt/sdb'}</Chip><Chip onClick={write}>echo hi &gt; /mnt/sdb/a.txt</Chip></Row>
      <Row><Chip on={blk} onClick={() => { setBlk(true); setSel(0); setNote({ tone: 'gold', t: L('sudo blkid: /dev/sdb1: UUID="3f1c…e9" TYPE="ext4" — انسخه في الخانة الأولى.', 'sudo blkid: /dev/sdb1: UUID="3f1c…e9" TYPE="ext4" — copy it into the first field.') }) }}>sudo blkid</Chip><Chip on={bad} danger onClick={() => setBad(!bad)}>{p(L('UUID خاطئ', 'wrong UUID'))}</Chip><Chip onClick={reboot}>sudo reboot</Chip><FieldChips fields={fields} sel={sel} onSel={setSel} label="fstab fields" /></Row>
    </>}
    legend={<Note tone={sel >= 0 ? 'gold' : note.tone}>{sel >= 0 ? <><b className="mono" style={{ direction: 'ltr' }}>{fields[sel].s}</b> — {p(FSTAB_NOTES[sel])}</> : p(note.t)}</Note>}>
    {blk && <Tag x={95} y={46} text="UUID=3f1c…e9" mono tone="gold" size={11} />}
    <Disk x={50} y={70} w={90} label="/dev/sdb1" partitions={[{ label: `sdb1 · ${files} files`, pct: 1, tone: 'green' }]} mounted={mounted} accent={mounted} />
    <Link from={[146, 105]} to={[428, 112]} kind="sata" color={mounted ? 'green' : 'muted'} off={!mounted} packets={mounted ? 2 : 0} dir={1} label={mounted ? 'mount' : 'umount'} labelTone={mounted ? 'green' : 'red'} />
    <g ref={folderRef}><FolderBox x={430} y={80} w={70} name="/mnt/sdb" open={mounted} accent={mounted} count={mounted ? files : stray ? 1 : undefined} /></g>
    {inside && <Person x={470} y={188} size={26} name="ahmed" active />}
    {mounted && Array.from({ length: files }).map((_, i) => <FileDoc key={i} x={522 + i * 28} y={160} w={18} lines={2} />)}
    {stray && !mounted && <Tag x={465} y={170} text={p(L('على قرص النظام!', 'on the system disk!'))} tone="red" size={10} />}
    <ShieldMark x={590} y={72} state={shield} size={40} />
    <Tag x={590} y={112} text={boot === 'booting' ? 'booting…' : boot === 'fail' ? p(L('تحذير إقلاع', 'boot warning')) : boot === 'ok' ? p(L('إقلاع سليم', 'boot ok')) : 'fstab'} mono={boot !== 'fail' && boot !== 'ok'} tone={shield === 'bad' ? 'red' : shield === 'ok' ? 'green' : 'neutral'} size={11} />
    <Tag x={20} y={252} text="/etc/fstab" mono anchor="start" />
    <g ref={stripRef}><Strip x={120} y={236} fields={fields} sel={sel} onSel={setSel} size={11} /></g>
    {boot === 'booting' && <Halo x={324} y={252} r={40} />}
  </Scene>
}

export default {
  'l-3-1': SceneDate, 'l-3-2': SceneUsers1, 'l-3-3': SceneUsers2, 'l-3-4': SceneApt, 'l-3-5': SceneNetwork,
  'l-3-6': SceneLsDecoder, 'l-3-7': SceneChmod, 'l-3-8': SceneAcl, 'l-3-9': SceneDiskPipeline, 'l-3-10': SceneFstab,
}
