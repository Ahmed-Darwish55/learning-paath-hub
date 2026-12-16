// Section 4 — Day 3 services: illustrated interactive scenes (DESIGN.md §4.3 "Section 4"), the four section heroes (§4.4) and the Home journey map.
import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce, shake, countUp } from '../lib/motion.js'
import { Scene, Seg, Stepper, Note } from '../illustrations/Scene.jsx'
import { Server, Rack, Laptop, Disk, Link, Cloud, TermWin, FileDoc, FolderBox, Padlock, KeyIcon, ShieldMark, Gear, Person, ClockFace, GlobeMark, Router, PackageBox, Halo, Usb, Tag, Shadow, Box3, Defs, C } from '../illustrations/primitives.jsx'

const L = (ar, en) => ({ ar, en })
const MONO = 'var(--mono)'

/** Small command chip (visible control for every SVG interaction). */
function Chip({ on, onClick, children, tone: t, disabled, title }) {
  return <button type="button" className={'chip mono ltr' + (t ? ' ' + t : '')} aria-pressed={!!on} onClick={onClick} disabled={disabled} title={title} style={disabled ? { opacity: 0.5 } : undefined}>{children}</button>
}

/** Data-block tile (RAID). */
function Tile({ x, y, w = 56, h = 15, label, tone: t = 'green', lost, ghost }) {
  const fill = lost ? C.red : t === 'gold' ? 'url(#illu-gold)' : t === 'blue' ? C.blue : C.green
  return <g className="tile" opacity={ghost ? 0.35 : 1}>
    <rect x={x} y={y} width={w} height={h} rx={3} fill={fill} stroke={C.edge} strokeWidth="1" />
    <text x={x + w / 2} y={y + h - 4} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily={MONO} fill={t === 'gold' && !lost ? '#1a1a12' : '#fff'} style={{ direction: 'ltr' }}>{label}</text>
    {lost && <line x1={x + 4} y1={y + h / 2} x2={x + w - 4} y2={y + h / 2} stroke="#fff" strokeWidth="2" />}
  </g>
}

/* ───────────────────────────── l-4-1 RAID intro ───────────────────────────── */
export function SceneRaid() {
  const { p } = useT()
  const [lvl, setLvl] = useState(0), [failed, setFailed] = useState(false), [size, setSize] = useState(1)
  const g = useRef(), gauge = useRef(), pctEl = useRef()
  const n = lvl === 10 ? 4 : 2
  const names = ['sdb', 'sdc', 'sdd', 'sde'].slice(0, n)
  const blocks = ['A1', 'A2', 'A3', 'A4']
  // which blocks live on each disk (reused logic: striping alternates, mirror duplicates, 10 = mirrored pairs striped)
  const onDisk = i => lvl === 0 ? blocks.filter((_, k) => k % 2 === i) : lvl === 1 ? blocks : blocks.filter((_, k) => k % 2 === (i < 2 ? 0 : 1))
  const deadIdx = n - 1
  const raw = size * n, usable = lvl === 0 ? size * n : lvl === 1 ? size : size * 2
  const lost = failed && lvl === 0
  const lostBlocks = lost ? onDisk(deadIdx) : []
  const xs = n === 2 ? [110, 270] : [58, 150, 242, 334]
  const dw = 70, dh = dw * 0.72, dy = 176
  useEffect(() => {
    if (!g.current || reduce()) return
    const ctx = gsap.context(() => { gsap.from('.tile', { y: -18, opacity: 0, stagger: 0.05, duration: 0.35, ease: 'power2.out', clearProps: 'all' }) }, g.current)
    return () => ctx.revert()
  }, [lvl])
  useEffect(() => {
    if (!gauge.current) return
    const h = 150 * (usable / (4 * 4))
    if (reduce()) { gsap.set(gauge.current, { attr: { height: h, y: 240 - h } }) } else gsap.to(gauge.current, { attr: { height: h, y: 240 - h }, duration: 0.7, ease: 'power2.out' })
    const tw = countUp(pctEl.current, usable, { suffix: ' TB' }); return () => tw?.kill?.()
  }, [usable])
  useEffect(() => { if (lost) shake(g.current) }, [lost])
  const title = { 0: L('RAID 0 · striping: السرعة', 'RAID 0 · striping: speed'), 1: L('RAID 1 · mirror: الحماية', 'RAID 1 · mirror: safety'), 10: L('RAID 10 · مرآتان موزّعتان', 'RAID 10 · striped mirrors') }[lvl]
  const verdict = !failed ? (lvl === 0 ? L('يتعطّل قرص = تضيع كل البيانات', 'One disk dies = all data gone') : L('يتعطّل قرص والبيانات سليمة', 'A disk can die, data survives'))
    : lost ? L('ضاعت: نصف كل ملف كان هنا', 'Lost: half of every file was here') : L('سليمة · استبدل القرص فتتم المزامنة', 'Intact · swap the disk, it resyncs')
  return <Scene title={p(L('RAID: هل تُوزَّع الأقراص أم تُعكَس؟', 'RAID: striped or mirrored?'))} desc={p(L('اختر المستوى، وعطّل قرصًا، وانظر إلى المساحة المتاحة.', 'Pick a level, fail a disk, watch usable space.'))}
    controls={<>
      <Seg ariaLabel="RAID level" value={lvl} onChange={v => { setLvl(v); setFailed(false) }} items={[{ v: 0, label: 'RAID 0' }, { v: 1, label: 'RAID 1' }, { v: 10, label: 'RAID 10' }]} />
      <Chip on={failed} onClick={() => setFailed(f => !f)} tone={failed ? 'bad' : ''}>{failed ? p(L('أعِد القرص', 'restore disk')) : p(L(`عطّل /dev/${names[deadIdx]}`, `fail /dev/${names[deadIdx]}`))}</Chip>
      <label className="row muted" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>{p(L('كل قرص', 'each disk'))}<select value={size} onChange={e => setSize(+e.target.value)} style={{ width: 'auto', minHeight: 34, padding: '4px 10px' }}>{[1, 2, 4].map(v => <option key={v} value={v}>{v} TB</option>)}</select></label>
    </>}
    legend={<Note tone={lost ? 'bad' : failed ? 'ok' : 'info'}><b>{p(verdict)}</b> · {p(L(`المساحة: ${usable} TB من ${raw} TB`, `usable ${usable} TB of ${raw} TB raw`))}</Note>}>
    <g ref={g}>
      <Tag x={240} y={20} text={p(title)} tone="gold" />
      {/* tray */}
      <Box3 x={36} y={dy + dh + 8} w={410} h={26} d={8} r={5} fill={C.body2}><rect x={46} y={dy + dh + 16} width={390} height={10} rx={3} fill={C.slot} data-fill="" /></Box3>
      {lvl === 10 && [0, 2].map(i => <g key={i} data-pop=""><path d={`M${xs[i] + 4},${dy - 82} v-8 h${xs[i + 1] - xs[i] + dw - 8} v8`} fill="none" stroke={C.gold} strokeWidth="2" strokeLinecap="round" /><Tag x={(xs[i] + xs[i + 1] + dw) / 2} y={dy - 104} text="mirror" tone="gold" size={10} /></g>)}
      {names.map((nm, i) => {
        const dead = failed && i === deadIdx
        const list = onDisk(i)
        return <g key={nm}>
          {list.map((b, k) => <Tile key={b} x={xs[i] + dw / 2 - 28} y={dy - 34 - (list.length - 1 - k) * 19} label={b} tone={lvl === 0 ? 'gold' : lvl === 1 ? 'green' : k % 2 ? 'green' : 'gold'} ghost={dead && !lost} lost={dead && lost} />)}
          <Disk x={xs[i]} y={dy} w={dw} dead={dead} />
          <Tag x={xs[i] + dw / 2} y={dy + dh + 58} text={`/dev/${nm}1`} mono size={10} tone={dead ? 'red' : 'neutral'} />
        </g>
      })}
      {lostBlocks.length > 0 && <Tag x={240} y={dy + dh + 84} text={p(L(`ضاعت ${lostBlocks.join(' ')}`, `lost ${lostBlocks.join(' ')}`))} tone="red" />}
      {/* capacity gauge */}
      <rect x={520} y={90} width={56} height={150} rx={8} fill={C.slot} stroke={C.edge} strokeWidth="1.5" data-draw="" />
      <rect x={520} y={240 - 150 * (raw / 16)} width={56} height={150 * (raw / 16)} rx={8} fill="none" stroke={C.muted} strokeDasharray="4 3" />
      <rect ref={gauge} x={520} y={240} width={56} height={0} rx={8} fill={lvl === 0 ? 'url(#illu-gold)' : C.green} opacity=".9" />
      <text ref={pctEl} x={548} y={262} textAnchor="middle" fontSize="13" fontWeight="800" fontFamily={MONO} fill={C.text} style={{ direction: 'ltr' }}>{usable} TB</text>
      <Tag x={548} y={284} text={p(L(`الخام ${raw} TB`, `raw ${raw} TB`))} size={10} />
      <Tag x={548} y={74} text={p(L('المتاح', 'usable'))} size={10} tone={lvl === 0 ? 'gold' : 'green'} />
      <ShieldMark x={468} y={60} state={lost ? 'bad' : failed ? 'ok' : lvl === 0 ? 'warn' : 'ok'} size={34} />
    </g>
  </Scene>
}

/* ───────────────────────── l-4-2 RAID 1 with mdadm (build) ───────────────────────── */
const BUILD = [
  { k: 'install', cmd: 'sudo apt-get install mdadm', out: ['Setting up mdadm (4.2) ...'], t: L('ثبّت mdadm', 'install mdadm') },
  { k: 'create', cmd: 'sudo mdadm --create /dev/md0 --level=1 \\', cmd2: '  --raid-devices=2 /dev/sdb1 /dev/sdc1', out: ['mdadm: array /dev/md0 started.'], t: L('أنشئ الـ array', 'create the array') },
  { k: 'mkfs', cmd: 'sudo mkfs.ext4 /dev/md0', out: ['Creating filesystem ... done'], t: L('file system على md0 وليس على الأقراص', 'filesystem on md0, not the disks') },
  { k: 'detail', cmd: 'sudo mdadm --detail /dev/md0', out: null, t: L('تحقّق من الحالة', 'check the state') },
  { k: 'conf', cmd: 'sudo mdadm --detail --scan | sudo tee -a \\', cmd2: '  /etc/mdadm/mdadm.conf', out: ['ARRAY /dev/md0 metadata=1.2 UUID=3f1c...'], t: L('احفظ الإعداد (tee وليس >>)', 'save config (tee, not >>)') },
  { k: 'initramfs', cmd: 'sudo update-initramfs -u', out: ['Generating /boot/initrd.img-5.15 ...'], t: L('كي يُتعرَّف عليه عند الإقلاع', 'so it assembles at boot') },
]
export function SceneMdadmBuild() {
  const { p } = useT()
  const [step, setStep] = useState(0), [pulled, setPulled] = useState(false)
  const bar = useRef(), pct = useRef(), seen = useRef(false)
  const S = BUILD[step]
  const created = step >= 1, synced = seen.current || step >= 2
  useEffect(() => {
    if (step < 1 || !bar.current) return
    if (step > 1 || seen.current || reduce()) { gsap.set(bar.current, { attr: { width: 60 } }); if (pct.current) pct.current.textContent = '100%'; return }
    const o = { v: 0 }
    const tw = gsap.to(o, { v: 100, duration: 2.2, ease: 'power1.inOut', onUpdate: () => { bar.current?.setAttribute('width', o.v * 0.6); if (pct.current) pct.current.textContent = Math.round(o.v) + '%' }, onComplete: () => { seen.current = true } })
    return () => tw.kill()
  }, [step])
  const degraded = pulled && created
  const termLines = [{ t: S.cmd, kind: 'cmd' }, ...(S.cmd2 ? [{ t: S.cmd2, kind: 'cmd' }] : []),
    ...(S.out ? S.out.map(t => ({ t, kind: 'out' })) : [{ t: `      State : clean${degraded ? ', degraded' : step === 3 && !synced ? ', resyncing' : ''}`, kind: degraded ? 'err' : 'ok' }, { t: `Active Devices : ${degraded ? 1 : 2}`, kind: 'out' }, { t: degraded ? '  0  8  17  active sync  /dev/sdb1' : 'Resync Status : 100% complete', kind: 'out' }])]
  const dx = [60, 200], dy = 205, dw = 80, dh = dw * 0.72, mx = 130, my = 60
  return <Scene title={p(L('RAID 1 باستخدام mdadm: خطوة بخطوة', 'RAID 1 with mdadm, step by step'))} desc={p(L('قرصان → ‏/dev/md0 واحد. اتبع الترتيب.', 'Two disks become one /dev/md0. Follow the order.'))}
    controls={<>
      <Stepper step={step} total={BUILD.length} onStep={setStep} />
      <span className="chip mono ltr" title={S.cmd}>{step + 1}. {S.k}</span>
      <Chip on={pulled} onClick={() => setPulled(v => !v)} tone={pulled ? 'bad' : ''} disabled={!created}>{pulled ? p(L('أعِد sdc1', 'reinsert sdc1')) : p(L('انزع قرصًا', 'pull a disk'))}</Chip>
    </>}
    legend={<Note tone={degraded ? 'bad' : 'info'}><b>{p(S.t)}</b>{step === 4 && ' · ' + p(L('>> يُنفَّذ بصلاحياتك أنت، لذلك يظهر permission denied: استخدم sudo tee -a', '>> runs with your permissions, hence permission denied: use sudo tee -a'))}{degraded && ' · ' + p(L('[U_] = عضو ناقص، والبيانات ما زالت تعمل من sdb1', '[U_] = one member missing, data still served from sdb1'))}</Note>}>
    {/* virtual md0 */}
    <Disk x={mx} y={my} w={dw} dashed={!created} accent={created} />
    <Tag x={mx + dw / 2} y={my - 16} text="/dev/md0" mono tone={created ? 'gold' : 'neutral'} />
    {step >= 2 && <g data-pop=""><Tag x={mx + dw + 34} y={my + 14} text="ext4" tone="green" mono size={11} /></g>}
    {step >= 3 && <Tag x={mx + dw / 2} y={my + dh + 20} text={degraded ? '[U_]' : '[UU]'} mono tone={degraded ? 'red' : 'green'} size={11} />}
    {/* sync bar */}
    {created && <g>
      <rect x={mx + dw + 14} y={my + dh - 10} width={60} height={8} rx={4} fill={C.slot} />
      <rect ref={bar} x={mx + dw + 14} y={my + dh - 10} width={0} height={8} rx={4} fill={C.green} />
      <text ref={pct} x={mx + dw + 80} y={my + dh - 2} fontSize="10" fontFamily={MONO} fill={C.text} style={{ direction: 'ltr' }}>0%</text>
      <text x={mx + dw + 14} y={my + dh + 10} fontSize="10" fontFamily={MONO} fill={C.muted} style={{ direction: 'ltr' }}>resync</text>
    </g>}
    {/* members */}
    {['sdb1', 'sdc1'].map((nm, i) => <g key={nm}>
      <Link from={[dx[i] + dw / 2, dy - 2]} to={[mx + (i ? dw - 16 : 16), my + dh + 4]} kind="sata" curve="straight" packets={created && !(pulled && i === 1) ? 1 : 0} dir={-1} dur={1.4} dashed={!created} off={pulled && i === 1} width={2} />
      <Disk x={dx[i]} y={dy} w={dw} dead={pulled && i === 1} label={`/dev/${nm}`} />
    </g>)}
    {/* terminal + artefacts */}
    <TermWin x={330} y={28} w={296} h={118} fontSize={10} lines={termLines} title="ahmed@testserv — mdadm" />
    <PackageBox x={345} y={200} size={40} label="mdadm" accent={step === 0} />
    <FileDoc x={440} y={190} w={42} name="mdadm.conf" accent={step === 4} tone={step >= 4 ? 'green' : 'neutral'} lines={step >= 4 ? 4 : 2} />
    {step >= 4 && <g data-pop=""><rect x={448} y={226} width={26} height={3} rx={1.5} fill={C.gold} /></g>}
    <Gear x={570} y={222} r={16} spinning={step === 5} tone={step === 5 ? 'gold' : 'neutral'} />
    <Tag x={570} y={262} text="initramfs" mono size={10} tone={step === 5 ? 'gold' : 'neutral'} />
  </Scene>
}

/* ───────────────────────── l-4-3 Removing a RAID array ───────────────────────── */
const REMOVE = [
  { k: 'umount', cmd: 'sudo umount /dev/md0', t: L('افصل الربط عن المجلد (تأكد بـ df)', 'unmount it from the folder (check with df)') },
  { k: 'stop', cmd: 'sudo mdadm --stop /dev/md0', t: L('أوقف الـ array', 'stop the array') },
  { k: 'remove', cmd: 'sudo mdadm --remove /dev/md0', t: L('احذف md0 من النظام', 'remove md0 from the system') },
  { k: 'zero', cmd: 'sudo mdadm --zero-superblock /dev/sdb1 /dev/sdc1', t: L('امسح بصمة RAID من كل قرص', 'wipe the RAID signature from each disk') },
  { k: 'conf', cmd: 'sudo nano /etc/mdadm/mdadm.conf  /etc/fstab', t: L('احذف سطره من mdadm.conf وfstab', 'delete its lines from mdadm.conf and fstab') },
]
export function SceneMdadmRemove() {
  const { p } = useT()
  const [done, setDone] = useState(0), [err, setErr] = useState(null) // err = { need, tried }
  const g = useRef()
  const tryStep = i => {
    if (i < done) return
    if (i !== done) { setErr({ need: REMOVE[done], tried: REMOVE[i] }); shake(g.current); return }
    setErr(null); setDone(i + 1)
  }
  const dx = [60, 200], dy = 205, dw = 80, dh = dw * 0.72, mx = 130, my = 60
  const last = done ? REMOVE[done - 1] : null
  const termLines = err ? [{ t: err.tried.cmd, kind: 'cmd' }, { t: done === 0 ? 'mdadm: Cannot get exclusive access to /dev/md0' : `mdadm: ${err.need.k} /dev/md0 first`, kind: 'err' }]
    : last ? [{ t: last.cmd, kind: 'cmd' }, { t: last.k === 'umount' ? 'df -h | grep md0   (nothing)' : last.k === 'stop' ? 'mdadm: stopped /dev/md0' : last.k === 'zero' ? 'superblock zeroed on sdb1, sdc1' : last.k === 'conf' ? 'ARRAY /dev/md0 ... line deleted' : 'ok', kind: 'ok' }]
      : [{ t: 'df -h | grep md0', kind: 'cmd' }, { t: '/dev/md0  931G  12G  872G  /mnt/raid', kind: 'out' }]
  return <Scene title={p(L('حذف RAID: بالترتيب وإلا فسيُرفض', 'Removing RAID: in order, or it refuses'))} desc={p(L('اضغط على الأوامر بترتيبها الصحيح. الخطوة الخاطئة تُرفض.', 'Click the commands in the right order. A wrong step is refused.'))}
    controls={<>
      {REMOVE.map((s, i) => <Chip key={s.k} on={i < done} tone={i === done ? 'gold' : i < done ? 'ok' : ''} onClick={() => tryStep(i)} title={s.cmd}>{i + 1}. {s.k}</Chip>)}
      <button type="button" className="btn ghost sm" onClick={() => { setDone(0); setErr(null) }}>{p(L('من البداية', 'reset'))}</button>
    </>}
    legend={<Note tone={err ? 'bad' : done === REMOVE.length ? 'ok' : 'info'}><b>{err ? p(L(`يلزم أولًا: ${err.need.cmd}`, `first: ${err.need.cmd}`)) : done === REMOVE.length ? p(L('انتهى: القرصان فارغان وجاهزان لاستخدام آخر', 'Done: both disks are clean and reusable')) : p(L(`الخطوة التالية: ${REMOVE[done].k} — `, `next: ${REMOVE[done].k} — `)) + p(REMOVE[done].t)}</b></Note>}>
    <g ref={g}>
      {/* md0 fades after remove */}
      <g opacity={done >= 3 ? 0.18 : 1} style={{ transition: 'opacity .5s' }}>
        <Disk x={mx} y={my} w={dw} dashed={done >= 2} accent={done < 2} />
        <Tag x={mx + dw / 2} y={my - 16} text="/dev/md0" mono tone={done >= 2 ? 'neutral' : 'gold'} />
        {done < 2 && <Tag x={mx + dw / 2} y={my + dh + 20} text={done >= 1 ? 'stopped' : 'active'} mono size={10} tone={done >= 1 ? 'neutral' : 'green'} />}
      </g>
      {/* folder link */}
      <Link from={[mx + dw + 6, my + dh / 2]} to={[300, my + 30]} kind="plain" curve="straight" off={done >= 1} dashed={done >= 1} width={2} packets={done ? 0 : 1} dir={1} />
      <FolderBox x={300} y={my + 6} w={48} open={done < 1} tone={done < 1 ? 'green' : 'neutral'} />
      <Tag x={324} y={my + 6 + 48 * 0.72 + 30} text="/mnt/raid" mono tone={done < 1 ? 'green' : 'neutral'} />
      {/* members with superblock tags */}
      {['sdb1', 'sdc1'].map((nm, i) => <g key={nm}>
        <Link from={[dx[i] + dw / 2, dy - 2]} to={[mx + (i ? dw - 16 : 16), my + dh + 4]} kind="sata" curve="straight" off={done >= 2} width={2} />
        <Disk x={dx[i]} y={dy} w={dw} label={`/dev/${nm}`} />
        <g style={{ transition: 'opacity .5s', opacity: done >= 4 ? 0 : 1 }}><Tag x={dx[i] + dw + 8} y={dy - 16} text="md sb" mono tone="dark" size={10} /></g>
        {done >= 4 && <g data-pop=""><Tag x={dx[i] + dw + 8} y={dy - 16} text={p(L('نظيف', 'clean'))} tone="green" size={10} /></g>}
      </g>)}
      <TermWin x={380} y={28} w={246} h={86} fontSize={9} lines={termLines} title="ahmed@testserv" />
      <FileDoc x={420} y={170} w={42} name="mdadm.conf" lines={done >= 5 ? 1 : 3} tone={done >= 5 ? 'green' : 'neutral'} accent={done === 4} />
      <FileDoc x={540} y={170} w={42} name="fstab" lines={done >= 5 ? 1 : 3} tone={done >= 5 ? 'green' : 'neutral'} accent={done === 4} />
      {done < 5 && <g><rect x={428} y={204} width={26} height={3} rx={1.5} fill={C.gold} /><rect x={548} y={204} width={26} height={3} rx={1.5} fill={C.gold} /></g>}
      <ShieldMark x={604} y={126} state={done === REMOVE.length ? 'ok' : err ? 'bad' : 'warn'} size={30} />
    </g>
  </Scene>
}

/* ───────────────────────────── l-4-4 Samba ───────────────────────────── */
const OPTS = [['browseable', 'browseable'], ['guest', 'guest ok'], ['writeable', 'writeable'], ['hide', 'hide unreadable']]
const confLines = (o, bob) => ['[hello]', '  path = /mnt/sdb', `  browseable = ${o.browseable ? 'yes' : 'no'}`, `  guest ok = ${o.guest ? 'yes' : 'no'}`, `  writeable = ${o.writeable ? 'yes' : 'no'}`, `  valid users = ${bob ? 'bob liam' : 'liam'}`, `  hide unreadable = ${o.hide ? 'yes' : 'no'}`]
export function SceneSamba() {
  const { p } = useT()
  const init = { browseable: true, guest: false, writeable: true, hide: true }
  const [o, setO] = useState(init), [applied, setApplied] = useState(init), [bob, setBob] = useState(false), [bobApplied, setBobApplied] = useState(false)
  const dirty = JSON.stringify(o) !== JSON.stringify(applied) || bob !== bobApplied
  const lx = 446, ly = 146, lw = 170, sx = lx + 8, sy = ly + 6, sw = lw - 16
  const A = applied
  return <Scene title={p(L('Samba: كيف يظهر المجلد على Windows', 'Samba: how a folder shows up on Windows'))} desc={p(L('غيّر إعدادات الـ share ثم نفّذ restart كي يرى Windows التغيير.', 'Change the share options, then restart so Windows sees them.'))}
    controls={<>
      {OPTS.map(([k, n]) => <Chip key={k} on={o[k]} onClick={() => setO(s => ({ ...s, [k]: !s[k] }))}>{n}</Chip>)}
      <Chip on={bob} onClick={() => setBob(v => !v)}>smbpasswd -a bob</Chip>
      <Chip on={false} tone={dirty ? 'gold' : ''} onClick={() => { setApplied(o); setBobApplied(bob) }} disabled={!dirty}>sudo service smbd restart</Chip>
    </>}
    legend={<Note tone={dirty ? 'warn' : 'ok'}>{dirty ? p(L('عُدّل الملف لكن smbd ما زال يعمل بالإعداد القديم: نفّذ restart.', 'The file changed but smbd still runs the old config: restart it.')) :
      [A.browseable ? L('يظهر في Network', 'Visible in Network') : L('مخفي، لكن \\\\testserv\\hello يعمل', 'Hidden, but \\\\testserv\\hello works'), A.guest ? L('بدون كلمة مرور', 'No password') : bobApplied ? L('يطلب مستخدم Samba (bob)', 'Asks for a Samba user (bob)') : L('يطلب مستخدم Samba — bob لم يُضَف بعد!', 'Asks for a Samba user — bob not added yet!'), A.writeable ? L('يستطيع الحفظ', 'Can save') : L('قراءة فقط', 'Read-only'), A.hide ? L('الممنوع لا يظهر', 'Unreadable files hidden') : L('كل الملفات تظهر', 'All files listed')].map(x => p(x)).join(' · ')}</Note>}>
    {/* server + share */}
    <Server x={44} y={70} w={96} h={126} label="testserv" state="on" bays={2} />
    <Tag x={92} y={48} text="smbd · nmbd" tone="green" mono size={10} />
    <FolderBox x={170} y={176} w={50} open accent />
    <Tag x={195} y={176 + 36 + 30} text="/mnt/sdb" mono />
    <Tag x={195} y={150} text="[hello]" tone="gold" mono size={11} />
    {/* LAN */}
    <Link from={[228, 206]} to={[lx - 4, ly + 60]} kind="lan" packets={2} dir="both" label="SMB · 445" />
    {/* smb.conf */}
    <TermWin x={246} y={16} w={186} h={118} fontSize={9} cursor={false} title="/etc/samba/smb.conf" lines={confLines(o, bob).map((t, i) => ({ t, kind: i === 0 ? 'ok' : 'cmd' }))} />
    {/* users */}
    <Person x={300} y={266} size={34} name="bob" active={bob} />
    {bob && <KeyIcon x={326} y={236} size={22} />}
    <Person x={376} y={266} size={34} name="liam" />
    <KeyIcon x={402} y={236} size={22} />
    {/* Windows laptop */}
    <Laptop x={lx} y={ly} w={lw} screen="blank" label="Windows" tone="blue">
      <g data-fill="">
        <rect x={sx + 3} y={sy + 3} width={sw - 6} height={14} rx={2} fill="#e9efec" />
        <text x={sx + 8} y={sy + 13} fontSize="9" fontFamily={MONO} fill="#35594f" style={{ direction: 'ltr' }}>Network ▸ TESTSERV</text>
        <rect x={sx + 3} y={sy + 19} width={sw - 6} height={ly + lw * 0.62 - 14 - sy - 22} rx={2} fill="#f6f8f6" />
        {A.browseable ? <g>
          <path d={`M${sx + 10},${sy + 28} h8 l3,3 h11 v12 h-22z`} fill="#B99C16" />
          <text x={sx + 38} y={sy + 39} fontSize="10" fontWeight="700" fontFamily={MONO} fill="#1a1a12" style={{ direction: 'ltr' }}>hello</text>
          {!A.guest && <g><rect x={sx + 84} y={sy + 29} width={9} height={8} rx={1.5} fill="#1a1a12" /><path d={`M${sx + 86},${sy + 29} v-3 a2.5,2.5 0 0 1 5,0 v3`} fill="none" stroke="#1a1a12" strokeWidth="1.5" /></g>}
          {A.writeable ? <path d={`M${sx + 102},${sy + 37} l8,-8 l3,3 l-8,8 z`} fill="#4D7F71" /> : <text x={sx + 102} y={sy + 39} fontSize="9" fontFamily={MONO} fill="#A8483D" style={{ direction: 'ltr' }}>RO</text>}
          <text x={sx + 10} y={sy + 58} fontSize="9" fontFamily={MONO} fill="#5b6b65" style={{ direction: 'ltr' }}>{A.hide ? 'report.pdf' : 'report.pdf  secret.key'}</text>
        </g> : <g>
          <text x={sx + 10} y={sy + 38} fontSize="9" fontFamily={MONO} fill="#5b6b65" style={{ direction: 'ltr' }}>(no shares listed)</text>
          <text x={sx + 10} y={sy + 54} fontSize="9" fontFamily={MONO} fill="#35594f" style={{ direction: 'ltr' }}>\\testserv\hello  ↵</text>
        </g>}
      </g>
    </Laptop>
    {dirty && <g data-pop=""><Tag x={lx + lw / 2} y={ly - 18} text={p(L('إعداد قديم: restart smbd', 'old config: restart smbd'))} tone="red" size={10} /></g>}
  </Scene>
}

/* ───────────────────────────── l-4-5 cron ───────────────────────────── */
const DOW = { ar: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }
const DOWF = { ar: ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }
function match(field, v, max) {
  if (field === '*') return true
  return field.split(',').some(part => {
    const [range, stepS] = part.split('/'); const step = stepS ? +stepS : 1
    let a, b
    if (range === '*') { a = 0; b = max } else if (range.includes('-')) { [a, b] = range.split('-').map(Number) } else { a = b = +range }
    return v >= a && v <= b && (v - a) % step === 0
  })
}
const FIELD_RE = /^(\*|\d+(-\d+)?)(\/\d+)?(,(\*|\d+(-\d+)?)(\/\d+)?)*$/
export function SceneCron() {
  const { p, lang } = useT()
  const presets = ['55 17 * * 5', '0 6 * * 1', '*/15 * * * *', '0 2 * * *', '* * * * *']
  const [expr, setExpr] = useState('55 17 * * 5'), [mode, setMode] = useState('crontab'), [root, setRoot] = useState(false)
  const grid = useRef()
  const f = expr.trim().split(/\s+/)
  const valid = f.length === 5 && f.every(x => FIELD_RE.test(x))
  const cells = useMemo(() => {
    if (!valid) return []
    const out = []
    for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
      if (!match(f[1], h, 23) || !match(f[4], d, 6)) continue
      let any = false; for (let m = 0; m < 60 && !any; m++) any = match(f[0], m, 59)
      if (any) out.push(d * 24 + h)
    }
    return out
  }, [expr])
  const next = useMemo(() => {
    if (!valid) return []
    const out = [], d = new Date(); d.setSeconds(0, 0)
    for (let i = 0; i < 60 * 24 * 370 && out.length < 3; i++) {
      d.setMinutes(d.getMinutes() + 1)
      if (match(f[0], d.getMinutes(), 59) && match(f[1], d.getHours(), 23) && match(f[2], d.getDate(), 31) && match(f[3], d.getMonth() + 1, 12) && match(f[4], d.getDay(), 6)) out.push(new Date(d))
    }
    return out
  }, [expr])
  useEffect(() => {
    if (!grid.current || reduce()) return
    const ctx = gsap.context(() => { gsap.from('.hit', { opacity: 0, scale: 0.4, transformOrigin: '50% 50%', stagger: { each: 0.01, from: 'start' }, duration: 0.3, clearProps: 'all' }) }, grid.current)
    return () => ctx.revert()
  }, [expr, mode])
  const sentence = () => {
    if (!valid) return p(L('الصيغة غير صحيحة: 5 خانات مفصولة بمسافات', 'Invalid: five space-separated fields'))
    const [m, h, dom, mon, dow] = f
    const time = m === '*' && h === '*' ? p(L('كل دقيقة', 'every minute')) : m.startsWith('*/') ? p(L(`كل ${m.slice(2)} دقيقة`, `every ${m.slice(2)} minutes`)) : h === '*' ? p(L(`الدقيقة ${m} من كل ساعة`, `at minute ${m} of every hour`)) : p(L(`الساعة ${h.padStart(2, '0')}:${m.padStart(2, '0')}`, `at ${h.padStart(2, '0')}:${m.padStart(2, '0')}`))
    const day = dow !== '*' && /^\d$/.test(dow) ? p(L(`كل ${DOWF.ar[+dow]}`, `every ${DOWF.en[+dow]}`)) : dom !== '*' ? p(L(`يوم ${dom} من الشهر`, `on day ${dom} of the month`)) : p(L('كل يوم', 'every day'))
    const month = mon !== '*' ? p(L(` في شهر ${mon}`, ` in month ${mon}`)) : ''
    return `${time}${lang === 'ar' ? '، ' : ', '}${day}${month}`
  }
  const names = [L('دقيقة', 'min'), L('ساعة', 'hour'), L('يوم/شهر', 'dom'), L('شهر', 'mon'), L('يوم/أسبوع', 'dow')]
  const gx = 62, gy = 96, cw = 17, ch = 17
  const script = mode === 'crontab' ? 'backup.sh' : 'backup'
  return <Scene title={p(L('cron: من يشغّل السكريبت ومتى', 'cron: who runs the script, and when'))} desc={p(L('5 خانات = مواعيد. الخلايا الذهبية هي الساعات التي ستعمل فيها المهمة.', 'Five fields = a schedule. Gold cells are the hours the job fires.'))}
    controls={<>
      <Seg ariaLabel="route" value={mode} onChange={setMode} items={[{ v: 'crontab', label: 'crontab -e' }, { v: 'daily', label: '/etc/cron.daily' }]} />
      {mode === 'crontab' && <>
        <input type="text" className="ltr" value={expr} onChange={e => setExpr(e.target.value)} aria-label="cron expression" style={{ width: 170, fontFamily: MONO, minHeight: 34, padding: '4px 10px' }} />
        {presets.map(x => <Chip key={x} on={expr === x} onClick={() => setExpr(x)}>{x}</Chip>)}
      </>}
      <Chip on={root} onClick={() => setRoot(v => !v)}>sudo crontab</Chip>
    </>}
    legend={<Note tone={mode === 'daily' ? 'ok' : valid ? 'ok' : 'bad'}>{mode === 'daily' ? p(L('أي سكريبت تضعه في cron.hourly/daily/weekly/monthly يعمل تلقائيًا وبصلاحية root. أسهل طريق إن لم يكن الموعد دقيقًا.', 'Any script dropped in cron.hourly/daily/weekly/monthly runs on its own, as root. The easy route when timing needn’t be exact.'))
      : <><b>{sentence()}</b>{next.length > 0 && <span className="muted"> · {p(L('المرات القادمة: ', 'next: '))}{next.map(d => d.toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })).join(' · ')}</span>}</>}</Note>}>
    {mode === 'crontab' ? <g ref={grid}>
      {/* 5-field decoder */}
      {names.map((n, i) => { const ok = valid || (f[i] && FIELD_RE.test(f[i])); return <g key={i}>
        <rect x={40 + i * 84} y={18} width={76} height={44} rx={7} fill={ok ? 'var(--glass-solid-2)' : 'var(--bad-soft)'} stroke={ok ? 'var(--line)' : C.red} strokeWidth="1" data-draw="" />
        <text x={78 + i * 84} y={38} textAnchor="middle" fontSize="15" fontWeight="800" fontFamily={MONO} fill={ok ? C.text : C.red} style={{ direction: 'ltr' }}>{f[i] ?? '?'}</text>
        <text x={78 + i * 84} y={55} textAnchor="middle" fontSize="10" fill={C.muted} fontFamily="var(--font)">{p(n)}</text>
      </g> })}
      {/* week × hour grid */}
      {Array.from({ length: 7 }).map((_, d) => <text key={d} x={gx - 8} y={gy + d * ch + 12} textAnchor="end" fontSize="10" fontFamily="var(--font)" fill={C.text} style={{ direction: 'ltr' }}>{DOW[lang === 'ar' ? 'ar' : 'en'][d]}</text>)}
      {Array.from({ length: 7 * 24 }).map((_, i) => { const d = Math.floor(i / 24), h = i % 24, hit = cells.includes(i); return <rect key={i} className={hit ? 'hit' : ''} x={gx + h * cw} y={gy + d * ch} width={cw - 2} height={ch - 2} rx={2.5} fill={hit ? 'url(#illu-gold)' : C.slot} stroke={hit ? C.edge : 'none'} strokeWidth=".8" opacity={hit ? 1 : 0.55} /> })}
      {[0, 6, 12, 18, 23].map(h => <text key={h} x={gx + h * cw + (cw - 2) / 2} y={gy + 7 * ch + 10} textAnchor="middle" fontSize="10" fontFamily={MONO} fill={C.muted}>{h}</text>)}
      {/* daemon → script */}
      <Person x={530} y={44} size={34} name={root ? 'root' : 'ahmed'} role={root ? 'root' : 'user'} />
      <ClockFace x={600} y={44} r={18} h={+f[1] || 17} m={+f[0] || 55} running={valid} />
      <Gear x={560} y={140} r={15} spinning={valid} tone={valid ? 'gold' : 'neutral'} />
      <Tag x={560} y={176} text="cron" mono size={10} tone={valid ? 'gold' : 'neutral'} />
      <Link from={[560, 188]} to={[560, 206]} kind="plain" curve="straight" packets={valid && cells.length ? 1 : 0} dur={1.2} width={2} off={!valid} />
      <FileDoc x={540} y={208} w={40} name={script} tone="green" />
      <Tag x={gx + 12 * cw} y={gy + 7 * ch + 34} text={valid ? `${cells.length} ${p(L('ساعة في الأسبوع', 'hour slots / week'))}` : p(L('5 خانات إلزامية', '5 fields required'))} tone={valid ? 'gold' : 'red'} size={11} />
    </g> : <g ref={grid}>
      {['hourly', 'daily', 'weekly', 'monthly'].map((k, i) => <g key={k}>
        <FolderBox x={60 + i * 120} y={104} w={64} accent={k === 'daily'} tone={k === 'daily' ? 'gold' : 'neutral'} />
        <Tag x={92 + i * 120} y={104 + 46 + 30} text={`cron.${k}`} mono tone={k === 'daily' ? 'gold' : 'neutral'} />
        {k === 'daily' && <g className="hit"><FileDoc x={60 + i * 120 + 17} y={52} w={30} accent /></g>}
      </g>)}
      <Tag x={330} y={40} text="/etc/" mono tone="neutral" />
      <Person x={560} y={110} size={38} name="root" role="root" />
      <Tag x={560} y={170} text={p(L('يعمل بصلاحية root', 'runs as root'))} tone="gold" size={10} />
      <ClockFace x={120} y={240} r={22} h={6} m={25} running />
      <Tag x={262} y={240} anchor="start" text={p(L('كل يوم 06:25 · دون crontab', 'every day 06:25 · no crontab needed'))} tone="green" />
      <Link from={[146, 240]} to={[252, 240]} kind="plain" curve="straight" packets={1} width={2} />
    </g>}
  </Scene>
}

/* ───────────────────────────── l-4-6 SSH ───────────────────────────── */
export function SceneSsh() {
  const { p } = useT()
  const [proto, setProto] = useState('ssh'), [first, setFirst] = useState(false), [keygen, setKeygen] = useState(false), [copied, setCopied] = useState(false)
  const ssh = proto === 'ssh'
  const glass = useRef()
  useEffect(() => { if (!glass.current || reduce()) return; const tw = gsap.to(glass.current, { y: -3, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' }); return () => tw.kill() }, [])
  const lines = first && ssh ? ['Host authenticity', "can't be established.", 'ECDSA SHA256:Kf3q..9aZ', 'Continue (yes/no)?'] : ssh ? ['$ ssh ahmed@10.0.0.15', copied ? 'key accepted, no pass' : 'password: ********', 'Welcome to Ubuntu 22.04'] : ['$ telnet 10.0.0.15 23', 'login: ahmed', 'Password: pass123']
  const tx1 = 196, tx2 = 452, ty = 136
  return <Scene title={p(L('SSH: نفق مغلق أم كلام مكشوف؟', 'SSH: a locked tunnel or words in the open?'))} desc={p(L('بدّل بين SSH وtelnet وانظر ماذا يقرأ من يقف في المنتصف.', 'Switch SSH ↔ telnet and see what the man in the middle can read.'))}
    controls={<>
      <Seg ariaLabel="protocol" value={proto} onChange={setProto} items={[{ v: 'ssh', label: 'SSH · 22' }, { v: 'telnet', label: 'telnet · 23' }]} />
      <Chip on={first} onClick={() => setFirst(v => !v)} disabled={!ssh}>{p(L('أول اتصال', 'first connection'))}</Chip>
      <Chip on={keygen} onClick={() => { setKeygen(v => !v); if (keygen) setCopied(false) }} disabled={!ssh}>ssh-keygen</Chip>
      <Chip on={copied} onClick={() => setCopied(v => !v)} disabled={!ssh || !keygen}>ssh-copy-id</Chip>
    </>}
    legend={<Note tone={!ssh ? 'bad' : first ? 'warn' : 'ok'}>{!ssh ? p(L('يرسل telnet اسم المستخدم وكلمة المرور نصًا عاديًا: يستطيع أي شخص على الشبكة قراءتهما.', 'telnet sends user and password as plain text: anyone on the network reads them.'))
      : first ? p(L('في المرة الأولى يعرض SSH بصمة السيرفر ويحفظها في known_hosts. إذا تغيّرت لاحقًا: اضغط Cancel وأبلغ.', 'On first contact SSH shows the server fingerprint and saves it in known_hosts. If it ever changes later: cancel and report.'))
        : copied ? p(L('وُضع المفتاح العام في authorized_keys على السيرفر: دخول دون كلمة مرور.', 'Your public key sits in authorized_keys on the server: login without a password.'))
          : p(L('كل ما في النفق مشفّر. ومن يتنصّت يرى حروفًا بلا معنى.', 'Everything inside the tunnel is encrypted. The eavesdropper sees gibberish.'))}</Note>}>
    <Laptop x={40} y={82} w={140} label={p(L('أنت · PuTTY', 'you · PuTTY'))} lines={lines} />
    {keygen && <g data-pop=""><KeyIcon x={152} y={62} size={24} /><Tag x={100} y={58} text="id_rsa" mono size={10} tone="gold" /></g>}
    {/* tunnel */}
    {ssh ? <g>
      <rect x={tx1} y={ty - 18} width={tx2 - tx1} height={36} rx={18} fill="var(--illu-glass)" stroke={C.green} strokeWidth="1.5" data-draw="" />
      <rect x={tx1} y={ty - 18} width={tx2 - tx1} height={10} rx={5} fill="#fff" opacity=".18" />
      <Link from={[tx1 + 6, ty]} to={[tx2 - 6, ty]} kind="lan" color="green" packets={3} dir="both" dur={2} width={1.5} />
      <g ref={glass}><Padlock x={307} y={ty - 36} size={34} locked /></g>
      <Tag x={324} y={ty + 30} text={p(L('مشفّر', 'encrypted'))} tone="green" size={10} />
    </g> : <g>
      <Link from={[tx1, ty]} to={[tx2, ty]} kind="plain" color="red" dashed packets={2} dir={1} dur={2} width={2} />
      <Tag x={324} y={ty + 30} text={p(L('نص مكشوف', 'plain text'))} tone="red" size={10} />
    </g>}
    {/* eavesdropper */}
    <g opacity=".92">
      <Person x={324} y={258} size={36} role="ghost" name={p(L('متنصّت', 'eavesdropper'))} />
      <circle cx={364} cy={200} r={16} fill="var(--illu-glass)" stroke={C.edge} strokeWidth="2" data-draw="" />
      <line x1={352} y1={212} x2={342} y2={228} stroke={C.edge} strokeWidth="3.5" strokeLinecap="round" />
      <text x={364} y={204} textAnchor="middle" fontSize="9" fontWeight="800" fontFamily={MONO} fill={ssh ? C.green : C.red} style={{ direction: 'ltr' }}>{ssh ? 'x#9Qz' : 'pass1'}</text>
    </g>
    {!ssh && <g data-pop=""><Tag x={430} y={236} text="ahmed / pass123" mono tone="red" size={10} /></g>}
    {/* server */}
    <Server x={470} y={50} w={100} h={132} label="testserv" state="on" bays={2} />
    <Tag x={520} y={26} text={ssh ? 'port 22 · sshd' : 'port 23'} tone={ssh ? 'blue' : 'red'} mono size={10} />
    {copied && <g data-pop=""><Padlock x={578} y={70} size={22} locked /><Tag x={560} y={236} text="authorized_keys" mono size={10} tone="gold" /></g>}
    {first && ssh && <g data-pop=""><Tag x={520} y={266} text="SHA256:Kf3q…9aZ" mono size={10} tone="gold" /></g>}
  </Scene>
}

/* ───────────────────────────── l-4-7 Apache ───────────────────────────── */
export function SceneApache() {
  const { p } = useT()
  const [html, setHtml] = useState('It works!'), [applied, setApplied] = useState('It works!'), [running, setRunning] = useState(true), [curl, setCurl] = useState(false)
  const dirty = html !== applied
  const file = useRef()
  useEffect(() => { if (!file.current || !running || reduce()) return; const tw = gsap.to(file.current, { y: -6, duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' }); return () => { tw.kill(); gsap.set(file.current, { y: 0 }) } }, [running])
  const lx = 40, ly = 70, lw = 160, sx = lx + 8, sy = ly + 6, sw = lw - 16
  const term = curl ? (running ? [{ t: 'curl -I http://10.0.0.15', kind: 'cmd' }, { t: 'HTTP/1.1 200 OK', kind: 'ok' }, { t: 'Server: Apache/2.4.52 (Ubuntu)', kind: 'out' }, { t: 'Content-Type: text/html', kind: 'out' }] : [{ t: 'curl -I http://10.0.0.15', kind: 'cmd' }, { t: 'curl: (7) Failed to connect to 10.0.0.15 port 80', kind: 'err' }])
    : [{ t: 'sudo service apache2 status', kind: 'cmd' }, { t: running ? '● apache2.service - active (running)' : '○ apache2.service - inactive (dead)', kind: running ? 'ok' : 'err' }, ...(dirty ? [{ t: 'index.html edited - not reloaded yet', kind: 'out' }] : [])]
  return <Scene title={p(L('Apache: كيف يصل الطلب إلى الصفحة', 'Apache: how a request reaches the page'))} desc={p(L('يطلب المتصفح، فيقرأ Apache الملف index.html ويعيده على port 80.', 'The browser asks, Apache reads index.html and serves it on port 80.'))}
    controls={<>
      <input type="text" className="ltr" value={html} onChange={e => setHtml(e.target.value.slice(0, 28))} aria-label="index.html body" style={{ width: 200, fontFamily: MONO, minHeight: 34, padding: '4px 10px' }} />
      <Chip on={false} tone={dirty ? 'gold' : ''} onClick={() => { setApplied(html); setRunning(true) }} disabled={!dirty && running}>sudo service apache2 restart</Chip>
      <Chip on={!running} tone={!running ? 'bad' : ''} onClick={() => setRunning(r => !r)}>{running ? 'sudo service apache2 stop' : 'sudo service apache2 start'}</Chip>
      <Chip on={curl} onClick={() => setCurl(v => !v)}>curl -I</Chip>
    </>}
    legend={<Note tone={!running ? 'bad' : dirty ? 'warn' : 'ok'}>{!running ? p(L('الخدمة متوقفة: يقول المتصفح Unable to connect. شغّلها مجددًا.', 'Service stopped: the browser says Unable to connect. Start it again.')) : dirty ? p(L('عدّلت الملف بـ nano؛ نفّذ restart (أو reload) كي يراه المتصفح.', 'You edited the file in nano; restart (or reload) so the browser sees it.')) : p(L('الصفحة في /var/www/html/index.html — هذا المجلد يظهر بعد تثبيت apache2 فقط.', 'The page lives in /var/www/html/index.html — that folder only appears after installing apache2.'))}</Note>}>
    <Laptop x={lx} y={ly} w={lw} screen="blank" label={p(L('متصفح', 'browser'))} tone="blue">
      <g data-fill="">
        <rect x={sx + 4} y={sy + 4} width={sw - 8} height={12} rx={3} fill="#e9efec" />
        <text x={sx + 9} y={sy + 13} fontSize="9" fontFamily={MONO} fill="#35594f" style={{ direction: 'ltr' }}>http://10.0.0.15</text>
        <rect x={sx + 4} y={sy + 20} width={sw - 8} height={lw * 0.62 - 14 - 24} rx={2} fill={running ? '#f6f8f6' : '#f3e4e2'} />
        {running ? <g><text x={sx + 12} y={sy + 40} fontSize="11" fontWeight="800" fontFamily="var(--font)" fill="#1a1a12" style={{ direction: 'ltr' }}>{applied || '(empty)'}</text><rect x={sx + 12} y={sy + 50} width={sw * 0.6} height={3} rx={1.5} fill="#cfdad5" /><rect x={sx + 12} y={sy + 57} width={sw * 0.45} height={3} rx={1.5} fill="#cfdad5" /><text x={sx + 12} y={sy + 76} fontSize="9" fontFamily={MONO} fill="#5b6b65" style={{ direction: 'ltr' }}>Apache2 Ubuntu Default</text></g>
          : <text x={sx + sw / 2} y={sy + 48} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="var(--font)" fill="#A8483D" style={{ direction: 'ltr' }}>Unable to connect</text>}
      </g>
    </Laptop>
    <Link from={[lx + lw + 6, ly + 60]} to={[424, ly + 60]} kind="lan" color="blue" packets={running ? 2 : 0} dir="both" off={!running} label="HTTP · :80" dur={1.8} />
    <Server x={430} y={48} w={100} h={132} label="apache2" state={running ? 'busy' : 'off'} bays={2} accent={running} />
    <GlobeMark x={540} y={58} r={14} />
    <Tag x={480} y={22} text={running ? 'active (running)' : 'inactive (dead)'} tone={running ? 'green' : 'red'} mono size={10} />
    <g ref={file}><FileDoc x={570} y={100} w={40} name="index.html" accent={running} tone={dirty ? 'gold' : 'neutral'} /></g>
    <FolderBox x={556} y={214} w={48} />
    <Tag x={580} y={214 + 34.5 + 30} text="/var/www/html" mono />
    <TermWin x={40} y={240} w={330} h={76} fontSize={10} lines={term} title="ahmed@testserv" cursor={false} />
  </Scene>
}

/* ───────────────────────────── Section heroes (640×260, decorative) ───────────────────────────── */
export function HeroS1() {
  return <Scene build="draw" viewBox="0 0 640 260" minH={160}>
    <Cloud x={30} y={18} w={120} label="ISO" />
    <Link from={[90, 86]} to={[120, 110]} kind="wan" curve="straight" packets={1} width={2} />
    <Laptop x={60} y={112} w={130} screen="browser" lines={['ubuntu.com/download']} />
    <Link from={[196, 190]} to={[248, 198]} kind="usb" curve="straight" width={2} />
    <Usb x={250} y={186} accent label="USB" />
    <Halo x={285} y={197} r={36} />
    <Link from={[322, 198]} to={[440, 190]} kind="usb" curve="straight" packets={1} width={2} />
    <TermWin x={272} y={28} w={176} h={92} fontSize={9} title="Ubuntu Server installer" lines={[{ t: 'Keyboard   [ English ]', kind: 'out' }, { t: 'Network    eth0 DHCP', kind: 'ok' }, { t: '[ Install Ubuntu ]', kind: 'cmd' }]} cursor={false} />
    <Server x={470} y={40} w={110} h={150} label="testserv" state="busy" />
  </Scene>
}

export function HeroS2() {
  return <Scene build="draw" viewBox="0 0 640 260" minH={160}>
    <g opacity=".38">
      <FolderBox x={500} y={30} w={54} name="/" />
      <FolderBox x={560} y={100} w={48} name="/etc" />
      <FolderBox x={500} y={150} w={48} name="/home" />
      <line x1={527} y1={74} x2={527} y2={150} stroke={C.edge} strokeWidth="1.5" strokeDasharray="4 3" />
      <line x1={527} y1={110} x2={560} y2={118} stroke={C.edge} strokeWidth="1.5" strokeDasharray="4 3" />
    </g>
    <Person x={80} y={120} size={60} name="ahmed" active />
    <TermWin x={150} y={26} w={330} h={150} fontSize={11} lines={[{ t: 'ahmed@testserv:~$ ls -l /etc | grep conf', kind: 'cmd' }, { t: '-rw-r--r-- 1 root root  smb.conf', kind: 'out' }, { t: 'ahmed@testserv:~$ sudo apt-get update', kind: 'cmd' }, { t: '[sudo] password for ahmed:', kind: 'ok' }]} />
    <Box3 x={190} y={196} w={250} h={16} d={6} r={4} fill={C.body2}>{Array.from({ length: 10 }).map((_, i) => <rect key={i} x={200 + i * 23} y={200} width={16} height={8} rx={2} fill={C.slot} data-fill="" />)}</Box3>
    <Padlock x={452} y={14} size={30} locked />
    <Tag x={500} y={16} text="sudo" mono tone="gold" size={11} />
    <Tag x={116} y={40} text="|" mono tone="neutral" size={14} />
  </Scene>
}

export function HeroS3() {
  return <Scene build="draw" viewBox="0 0 640 260" minH={160}>
    <Cloud x={14} y={14} w={100} label="WAN" />
    <Router x={50} y={120} w={90} label="router" wifi />
    <Link from={[140, 132]} to={[210, 150]} kind="lan" packets={1} dir="both" label="eth0" />
    <Shadow x={210} y={236} w={250} />
    <Box3 x={210} y={22} w={250} h={210} d={8} r={6}>
      <rect x={222} y={34} width={226} height={186} rx={4} fill={C.slot} data-fill="" />
      {[80, 136, 198].map(y => <rect key={y} x={222} y={y} width={226} height={4} fill={C.body2} data-fill="" />)}
      {['ahmed', 'bob', 'liam'].map((n, i) => <Person key={n} x={256 + i * 60} y={58} size={26} role={i === 0 ? 'root' : 'user'} />)}
      {[0, 1, 2].map(i => <PackageBox key={i} x={236 + i * 60} y={102} size={28} />)}
      <Disk x={236} y={150} w={60} />
      <Disk x={316} y={150} w={60} accent mounted />
      <text x={226} y={76} fontSize="9" fontFamily={MONO} fill={C.on}>users</text>
      <text x={226} y={131} fontSize="9" fontFamily={MONO} fill={C.on}>apt</text>
      <text x={226} y={212} fontSize="9" fontFamily={MONO} fill={C.on}>/dev/sdb</text>
    </Box3>
    <Link from={[384, 176]} to={[520, 150]} kind="plain" color="gold" packets={1} width={2} />
    <FolderBox x={520} y={120} w={56} name="/mnt/sdb" open accent />
    <Tag x={548} y={100} text="mount" mono tone="gold" size={11} />
  </Scene>
}

export function HeroS4() {
  return <Scene build="draw" viewBox="0 0 640 260" minH={160}>
    <Rack x={250} y={16} units={4} w={150} lit={[0, 1, 2, 3]} busy={[3]} labels={['RAID', 'Samba', 'cron', 'Apache·SSH']} />
    <Laptop x={40} y={40} w={110} screen="prompt" lines={['\\\\testserv\\hello']} label="Windows" tone="blue" />
    <Link from={[156, 90]} to={[250, 76]} kind="lan" packets={2} dir="both" />
    <Laptop x={40} y={148} w={110} screen="browser" lines={['http://10.0.0.15']} label="HTTP" tone="blue" />
    <Link from={[156, 198]} to={[250, 136]} kind="lan" color="blue" packets={2} dir="both" />
    <Disk x={430} y={30} w={44} /><Disk x={480} y={30} w={44} />
    <Tag x={477} y={82} text="md0" mono size={10} tone="gold" />
    <ClockFace x={440} y={104} r={16} running />
    <Gear x={480} y={106} r={10} spinning />
    <rect x={408} y={134} width={92} height={24} rx={12} fill="var(--illu-glass)" stroke={C.green} strokeWidth="1.5" data-draw="" />
    <Link from={[412, 146]} to={[496, 146]} kind="lan" color="green" packets={2} dir="both" width={1.5} />
    <Padlock x={447} y={128} size={22} locked />
    <Laptop x={510} y={120} w={110} screen="prompt" lines={['$ ssh ahmed@testserv']} label="SSH" />
    <Link from={[500, 146]} to={[510, 150]} kind="lan" color="green" curve="straight" width={1.5} />
    <Tag x={325} y={200} text="testserv" mono tone="neutral" />
  </Scene>
}

/* ───────────────────────────── Home journey map (960×360) ───────────────────────────── */
const ISLANDS = [[80, 258], [215, 160], [350, 268], [485, 150], [620, 262], [755, 160], [890, 240]]
const roadPath = pts => pts.map(([x, y], i) => { if (!i) return `M${x},${y}`; const [px, py] = pts[i - 1]; const mx = (px + x) / 2; return `C${mx},${py} ${mx},${y} ${x},${y}` }).join(' ')

function Cyl({ x, y, w = 34, h = 30, fill = C.body }) {
  return <g>
    <path d={`M${x},${y + 6} v${h - 12} a${w / 2},6 0 0 0 ${w},0 v${-(h - 12)}`} fill={fill} stroke={C.edge} strokeWidth="1.5" data-draw="" />
    <ellipse cx={x + w / 2} cy={y + 6} rx={w / 2} ry={6} fill="url(#illu-top)" stroke={C.edge} strokeWidth="1.5" data-fill="" />
    <ellipse cx={x + w / 2} cy={y + h / 2 + 2} rx={w / 2} ry={6} fill="none" stroke={C.edge} strokeWidth="1" opacity=".5" />
  </g>
}
function Landmark({ n, x, y }) {
  switch (n) {
    case 1: return <Server x={x - 20} y={y - 62} w={40} h={54} leds={2} bays={2} />
    case 2: return <g><Cyl x={x - 26} y={y - 44} /><circle cx={x + 18} cy={y - 40} r={9} fill={C.red} stroke={C.edge} strokeWidth="1.5" data-pop="" /><path d={`M${x + 18},${y - 31} l-7,16 h14 z`} fill={C.red} stroke={C.edge} strokeWidth="1.5" /></g>
    case 3: return <g><Cyl x={x - 28} y={y - 44} /><GlobeMark x={x + 16} y={y - 24} r={13} /></g>
    case 4: return <g><Rack x={x - 30} y={y - 92} units={2} w={60} lit={[0, 1]} /><GlobeMark x={x + 28} y={y - 72} r={11} /></g>
    case 5: return <g><rect x={x - 30} y={y - 54} width={60} height={44} rx={5} fill={C.body} stroke={C.edge} strokeWidth="1.5" data-draw="" /><rect x={x - 30} y={y - 54} width={60} height={9} rx={5} fill={C.body2} data-fill="" />{[0, 1, 2, 3].map(i => <rect key={i} x={x - 24 + i * 13} y={y - 20 - (10 + i * 6)} width={9} height={10 + i * 6} rx={2} fill={i === 3 ? C.gold : C.green} data-fill="" />)}</g>
    case 6: return <g><rect x={x - 32} y={y - 46} width={28} height={38} rx={4} fill={C.body} stroke={C.edge} strokeWidth="1.5" data-draw="" /><rect x={x - 28} y={y - 42} width={20} height={26} rx={2} fill="url(#illu-screen)" data-fill="" /><Box3 x={x + 2} y={y - 30} w={32} h={20} d={5} r={3}><rect x={x + 8} y={y - 36} width={20} height={8} fill="#fff" stroke={C.edge} strokeWidth="1" data-fill="" /></Box3></g>
    default: return <g><path d={`M${x - 12},${y - 56} h24 v12 a12,12 0 0 1 -24,0 z`} fill="url(#illu-gold)" stroke={C.edge} strokeWidth="1.5" data-draw="" /><path d={`M${x - 12},${y - 52} a7,7 0 0 0 -4,12 m32,-12 a7,7 0 0 1 4,12`} fill="none" stroke={C.edge} strokeWidth="1.5" /><rect x={x - 3} y={y - 32} width={6} height={10} fill={C.body2} stroke={C.edge} strokeWidth="1" /><rect x={x - 10} y={y - 22} width={20} height={5} rx={1.5} fill={C.body2} stroke={C.edge} strokeWidth="1" /><line x1={x + 18} y1={y - 16} x2={x + 18} y2={y - 60} stroke={C.edge} strokeWidth="2" /><path d={`M${x + 18},${y - 60} h18 l-5,6 5,6 h-18z`} fill={C.green} stroke={C.edge} strokeWidth="1" data-pop="" /></g>
  }
}

export function JourneyMap({ steps = [], states = {}, current, progress = 0, onPick }) {
  const { p } = useT()
  const svg = useRef(), road = useRef(), prog = useRef(), marker = useRef()
  const [wide, setWide] = useState(true)
  const pts = ISLANDS.slice(0, Math.max(steps.length, 1))
  const d = useMemo(() => roadPath(pts), [steps.length])
  const curIdx = Math.max(0, steps.findIndex(s => s.id === current))
  useEffect(() => {
    if (!svg.current) return
    const ro = new ResizeObserver(es => es.forEach(e => setWide(e.contentRect.width >= 600)))
    ro.observe(svg.current); return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!svg.current || !road.current) return
    const len = road.current.getTotalLength()
    if (prog.current) gsap.set(prog.current, { strokeDasharray: `${len * Math.min(1, Math.max(0, progress))} ${len}` })
    if (reduce()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline()
      tl.fromTo(road.current, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 0)
      tl.from('.island', { y: 30, opacity: 0, duration: 0.5, ease: 'back.out(1.4)', stagger: 0.08, clearProps: 'all' }, 0.3)
      if (marker.current) tl.fromTo(marker.current, { y: -50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'bounce.out', clearProps: 'all' }, 1.1)
    }, svg.current)
    return () => ctx.revert()
  }, [steps.length, current, progress])
  const stateOf = s => states[s.id] || (s.id === current ? 'current' : 'todo')
  return <svg ref={svg} viewBox="0 0 960 360" width="100%" role="group" aria-label={p(L("خريطة المسار", "Journey map"))} style={{ display: 'block', direction: 'ltr' }}>
    <Defs />
    {/* road */}
    <path d={d} fill="none" stroke={C.shadow} strokeWidth="30" strokeLinecap="round" opacity=".5" transform="translate(0 6)" />
    <path ref={road} d={d} fill="none" stroke={C.body2} strokeWidth="26" strokeLinecap="round" />
    <path ref={prog} d={d} fill="none" stroke={C.green} strokeWidth="26" strokeLinecap="round" opacity=".55" />
    <path d={d} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="10 10" opacity=".8" />
    {steps.map((s, i) => {
      const [x, y] = pts[i] || pts[pts.length - 1], st = stateOf(s)
      const stroke = st === 'done' ? C.green : st === 'current' ? C.gold : C.edge
      const label = `${s.n ?? i + 1}. ${p(s.title)} · ${s.start || ''}${s.end ? ' → ' + s.end : ''}`
      return <g key={s.id} className="island" role="button" tabIndex={0} aria-label={label} onClick={() => onPick?.(s)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick?.(s) } }} style={{ cursor: 'pointer', filter: st === 'locked' ? 'saturate(0) opacity(.6)' : undefined }}>
        <title>{label}</title>
        <ellipse cx={x} cy={y + 8} rx={58} ry={18} fill={C.shadow} style={{ filter: 'blur(4px)' }} />
        <ellipse cx={x} cy={y} rx={56} ry={17} fill={st === 'done' ? 'var(--accent-soft)' : st === 'current' ? 'var(--gold-soft)' : 'var(--illu-glass)'} stroke={stroke} strokeWidth={st === 'current' ? 2.5 : 1.5} />
        <path d={`M${x - 56},${y} a56,17 0 0 0 112,0`} fill="none" stroke="#fff" strokeWidth="1" opacity=".5" />
        <Landmark n={i + 1} x={x} y={y} />
        {st === 'done' && <g><circle cx={x + 44} cy={y - 10} r={9} fill={C.green} stroke={C.edge} strokeWidth="1" /><path d={`M${x + 39},${y - 10} l3,3 l6,-7`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></g>}
        {st === 'locked' && <Padlock x={x + 36} y={y - 14} size={16} locked />}
        {st === 'current' && <g><Halo x={x} y={y} r={30} /><g ref={marker}><Person x={x + 36} y={y - 30} size={30} active /></g></g>}
        <g data-pop=""><circle cx={x - 44} cy={y - 10} r={11} fill={st === 'current' ? 'url(#illu-gold)' : st === 'done' ? C.green : C.body} stroke={C.edge} strokeWidth="1" /><text x={x - 44} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="800" fontFamily={MONO} fill={st === 'done' ? '#fff' : '#1a1a12'}>{s.n ?? i + 1}</text></g>
        {wide && <Tag x={x} y={y + 36} text={p(s.title)} max={210} solid tone={st === 'current' ? 'gold' : st === 'done' ? 'green' : 'neutral'} size={11} pop={false} />}
      </g>
    })}
  </svg>
}

export default {
  'l-4-1': SceneRaid, 'l-4-2': SceneMdadmBuild, 'l-4-3': SceneMdadmRemove, 'l-4-4': SceneSamba, 'l-4-5': SceneCron, 'l-4-6': SceneSsh, 'l-4-7': SceneApache,
}
