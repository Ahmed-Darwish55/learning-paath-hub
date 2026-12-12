// Section 2 — Day 1 basics: illustrated interactive scenes (DESIGN.md §4.3 "Section 2").
// Every scene = <Scene> + primitives in a 640×320 viewBox; state lives here; every interaction has a visible control.
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Scene, Seg, Stepper, Note } from '../illustrations/Scene.jsx'
import { Server, Link, TermWin, FileDoc,  Padlock, ShieldMark, Person, ClockFace, Arrow, Halo, Slab, Tag, Shadow, Box3, C } from '../illustrations/primitives.jsx'
import { shake, reduce } from '../lib/motion.js'
import { Rich } from '../components/ui.jsx'

const L = (ar, en) => ({ ar, en })

/** Folder (local, correct geometry; the shared FolderBox back edge goes the wrong way for wide folders). */
function Folder({ x, y, w = 60, name, open, tone: t = 'neutral', accent, count, nameInside }) {
  const h = Math.round(w * 0.72), tab = Math.round(w * 0.4)
  return <g>
    <path d={`M${x},${y + 8} a4,4 0 0 1 4,-4 h${tab} l6,7 h${w - tab - 14} a4,4 0 0 1 4,4 v${h - 15} a4,4 0 0 1 -4,4 h${-w} a4,4 0 0 1 -4,-4 z`} fill={open ? C.body2 : C.body} stroke={accent ? C.gold : C.edge} strokeWidth="1.5" strokeLinejoin="round" data-draw="" />
    {open && <path d={`M${x + 3},${y + h + 4} l7,${-h * 0.5} h${w - 4} l-7,${h * 0.5} z`} fill={C.body} stroke={C.edge} strokeWidth="1.5" strokeLinejoin="round" data-fill="" />}
    {count != null && <g data-pop=""><circle cx={x + w} cy={y + 8} r={10} fill="url(#illu-gold)" stroke={C.edge} /><text x={x + w} y={y + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a1a12">{count}</text></g>}
    {name && <Tag x={x + w / 2} y={nameInside ? y + h - 12 : y + h + 20} text={name} mono tone={t} max={nameInside ? w - 12 : undefined} />}
  </g>
}

const mono = { fontFamily: 'var(--mono)', direction: 'ltr' }

/** Small control button used under every scene. */
function Btn({ children, onClick, pressed, kind, title, isMono = true }) {
  const k = kind || (pressed ? 'gold' : 'ghost')
  return <button type="button" className={'btn sm ' + k} aria-pressed={pressed} onClick={onClick} title={title} style={isMono ? mono : undefined}>{children}</button>
}

/** Packet travelling from→to in a straight line. ok: passes & loops; otherwise it stops at `stopAt` and bounces back (denied). */
function Packet({ from, to, ok = true, color, stopAt = 0.84, dur = 1.2 }) {
  const ref = useRef()
  useEffect(() => {
    const n = ref.current; if (!n) return
    const [x1, y1] = from, [x2, y2] = to
    const put = t => n.setAttribute('transform', `translate(${x1 + (x2 - x1) * t} ${y1 + (y2 - y1) * t})`)
    if (reduce()) { put(ok ? 0.5 : stopAt); return }
    const o = { t: 0 }; put(0)
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.45 })
    if (ok) tl.to(o, { t: 1, duration: dur, ease: 'sine.inOut', onUpdate: () => put(o.t) })
    else tl.to(o, { t: stopAt, duration: dur * 0.8, ease: 'power2.out', onUpdate: () => put(o.t) }).to(o, { t: 0, duration: dur * 0.6, ease: 'power2.in', onUpdate: () => put(o.t) })
    return () => tl.kill()
  }, [from[0], from[1], to[0], to[1], ok, stopAt, dur])
  const col = color || (ok ? C.gold : C.red)
  return <g ref={ref}><circle r={7} fill={col} opacity=".25" /><circle r={4} fill={col} /></g>
}

/** Keyboard key cap; bumps `press` to animate a key press. */
function KeyCap({ x, y, label, press = 0, w = 54, h = 34, accent }) {
  const ref = useRef()
  useEffect(() => { if (!press || reduce() || !ref.current) return; const tw = gsap.fromTo(ref.current, { y: 0 }, { y: 5, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }); return () => tw.kill() }, [press])
  return <g ref={ref}>
    <Shadow x={x} y={y + h + 4} w={w} />
    <Box3 x={x} y={y} w={w} h={h} d={6} r={6} stroke={accent ? C.gold : C.edge} fill={accent ? 'var(--gold-soft)' : C.body}>
      <text x={x + w / 2} y={y + h / 2 + 5} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="var(--mono)" fill={C.text} data-fill="" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{label}</text>
    </Box3>
  </g>
}

/* ───────────────────────── l-2-1  sudo & root ───────────────────────── */
function SceneSudoGate() {
  const { p } = useT()
  const [sudo, setSudo] = useState(false)
  const [left, setLeft] = useState(0)          // minutes left on the sudo ticket (15 → 0)
  const [asRoot, setAsRoot] = useState(false)
  const gate = useRef()
  const open = sudo && left > 0
  const expired = sudo && left === 0
  useEffect(() => { if (left <= 0) return; const id = setInterval(() => setLeft(v => Math.max(0, v - 1)), 700); return () => clearInterval(id) }, [left > 0])
  useEffect(() => { if (!sudo) shake(gate.current) }, [sudo])
  const run = v => { setSudo(v === 'sudo'); if (v === 'sudo') setLeft(15) }
  const lines = sudo
    ? [{ t: 'sudo apt update', kind: 'cmd' }, { t: expired ? '[sudo] password for ahmed: _' : '[sudo] password for ahmed: ••••••••', kind: 'out' }, ...(open ? [{ t: 'Reading package lists... Done', kind: 'ok' }] : [])]
    : [{ t: 'apt update', kind: 'cmd' }, { t: 'E: Could not open lock file', kind: 'err' }, { t: '   (13: Permission denied)', kind: 'err' }]
  return <Scene title={p(L('sudo: بوابة الـ root', 'sudo: the gate to root'))} desc={p(L('الأمر بيعدّي من يوزرك لـ root بس لما تفتح البوابة بباسوردك.', 'Your command reaches root only when you open the gate with your own password.'))}
    controls={<>
      <Seg ariaLabel="command" value={sudo ? 'sudo' : 'plain'} onChange={run} items={[{ v: 'plain', label: 'apt update' }, { v: 'sudo', label: 'sudo apt update' }]} />
      <Btn onClick={() => { setLeft(0) }} title="forget the cached password">sudo -k</Btn>
      <Btn pressed={asRoot} onClick={() => setAsRoot(v => !v)} isMono={false}>{p(L('أدخل كـ root؟', 'log in as root?'))}</Btn>
    </>}
    legend={<Note tone={asRoot ? 'bad' : open ? 'ok' : expired ? 'gold' : 'warn'}>
      {asRoot ? p(L('القاعدة الذهبية: متدخلش أبدًا كـ root. في Ubuntu الـ root مقفول ومالوش باسورد أصلًا؛ أي هاكر عارف إن فيه root، فمتدّيهوش نص الطريق.', 'Golden rule: never log in as root. On Ubuntu root is locked with no password; every attacker knows root exists, so don’t hand them half the puzzle.'))
        : open ? p(L(`اشتغل: كتبت باسوردك انت (مش باسورد root)، والبوابة فاضلة مفتوحة ${left} دقيقة من غير ما يسألك تاني.`, `It worked: you typed your own password (not root’s). The gate stays open for ${left} more minutes without asking again.`))
          : expired ? p(L('عدّت 15 دقيقة (أو عملت sudo -k): البوابة قفلت، وأول sudo جاي هيطلب الباسورد تاني.', '15 minutes passed (or you ran sudo -k): the gate is closed and the next sudo asks for the password again.'))
            : p(L('من غير sudo الأمر بيرتد: Permission denied. وده كويس، غلطة منك مش هتبوّظ السيستم.', 'Without sudo the command bounces: Permission denied. That is good: a typo cannot wreck the system.'))}
    </Note>}>
    <TermWin x={20} y={22} w={250} h={94} lines={lines} cursor={!sudo || open} />
    <ClockFace x={332} y={64} r={26} h={10} m={open ? 60 - left * 4 : 0} running={open} />
    <Tag x={332} y={112} text={open ? `${left} min` : expired ? '0 min' : '15 min'} tone={open ? 'gold' : 'neutral'} mono />
    {asRoot && <><ShieldMark x={450} y={56} state="bad" size={40} /><Tag x={450} y={102} text={p(L('متدخلش أبدًا كـ root', 'never log in as root'))} tone="red" /></>}

    <Person x={70} y={200} name="ahmed" active={!asRoot} />
    <Packet key={`a${sudo}${open}`} from={[98, 200]} to={[252, 200]} ok={open} color={expired ? C.gold : undefined} stopAt={0.86} />
    {!sudo && <Tag x={172} y={166} text="Permission denied" tone="red" mono />}
    {expired && <Tag x={172} y={166} text="[sudo] password:" tone="gold" mono />}

    <g ref={gate}>
      <Padlock x={250} y={186} size={40} locked={!open} />
      <Tag x={270} y={242} text="sudo" tone={open ? 'gold' : 'neutral'} mono />
    </g>
    <Link from={[296, 200]} to={[404, 200]} kind="plain" color={open ? 'gold' : 'muted'} packets={open ? 1 : 0} dashed={!open} />
    <Person x={430} y={200} name="root" role="root" />
    {asRoot && <Tag x={430} y={268} text={p(L('مقفول · من غير باسورد', 'locked · no password'))} tone="red" />}
    <Arrow from={[458, 200]} to={[514, 200]} tone={open ? 'gold' : 'neutral'} />
    <Server x={520} y={130} w={90} h={120} state={asRoot ? 'danger' : 'on'} label="testserv" leds={3} bays={2} />
  </Scene>
}

/* ───────────────────────── l-2-2  Getting around (filesystem tree) ───────────────────────── */
const FS = {
  '/': { x: 296, y: 14, name: '/', ar: 'أول الشجرة (root directory)', en: 'top of the tree' },
  '/etc': { x: 80, y: 92, parent: '/', name: 'etc', ar: 'ملفات الإعدادات', en: 'configuration files' },
  '/home': { x: 200, y: 92, parent: '/', name: 'home', ar: 'بيوت اليوزرز', en: 'users’ homes' },
  '/var': { x: 330, y: 92, parent: '/', name: 'var', ar: 'بيانات متغيّرة (logs…)', en: 'variable data (logs…)' },
  '/mnt': { x: 460, y: 92, parent: '/', name: 'mnt', ar: 'أماكن تركيب الهاردات', en: 'mount points' },
  '/home/ahmed': { x: 200, y: 168, parent: '/home', name: 'ahmed', ar: 'بيتك (~)', en: 'your home (~)' },
  '/var/log': { x: 330, y: 168, parent: '/var', name: 'log', ar: 'الـ logs (syslog…)', en: 'log files (syslog…)' }
}
const NEWDIR = { x: 132, y: 168, parent: '/home/ahmed', name: 'newdir' }
const FW = 48, FH = 35
/* What `ls` prints in each folder (a realistic sample; the tree only draws the folders we walk through). */
const LS = {
  '/': 'bin  boot  etc  home  mnt  root  usr  var',
  '/etc': 'apt  fstab  group  hostname  passwd  samba  ssh',
  '/home': 'ahmed',
  '/var': 'cache  lib  log  www',
  '/mnt': '',
  '/var/log': 'apache2  auth.log  syslog',
  '/home/ahmed': 'test.txt'
}
/* One short card per command: what it does, one idea per line. */
const EX = {
  'pwd': L(['pwd اختصار print working directory', 'بيطبع انت واقف فين دلوقتي، بالمسار الكامل.'], ['pwd = print working directory.', 'Prints where you are, as a full path.']),
  'ls': L(['ls اختصار list', 'بيعرض اللي جوه الفولدر اللي انت فيه.', 'الفولدر الفاضي = ls مابيطبعش حاجة.'], ['ls = list.', 'Shows what is inside the current folder.', 'An empty folder prints nothing.']),
  'cd /': L(['cd اختصار change directory', '/ لوحدها = أول الشجرة (الجذر).'], ['cd = change directory.', '/ alone = the top of the tree (root).']),
  'cd /etc': L(['بيروح لـ /etc على طول من أي مكان.', 'بيبدأ بـ / يبقى مسار كامل، اسمه absolute path'], ['Jumps to /etc from anywhere.', 'Starts with / so it is an absolute path.']),
  'cd ..': L(['.. = الفولدر اللي فوقك.', 'خطوة واحدة لورا.', 'في / مفيش فوق، فبتفضل مكانك.'], ['.. = the folder above you.', 'One level up.', 'At / there is no "up", so you stay.']),
  'cd ~': L(['~ يعني بيتك، اللي هو /home/ahmed', 'cd لوحدها بتعمل نفس الحاجة.'], ['~ = your home: /home/ahmed.', 'Plain cd does the same.']),
  'mkdir newdir': L(['mkdir اختصار make directory', 'بيعمل فولدر جديد جوه المكان اللي انت فيه.', 'لازم يكون عندك صلاحية كتابة هناك (بيتك عندك).'], ['mkdir = make directory.', 'Creates a folder inside where you are.', 'You need write permission there (your home has it).']),
  'touch newdir/a.txt': L(['touch بيعمل ملف فاضي.', 'هنا بنحط ملف جوه newdir علشان نشوف rmdir هيعمل إيه مع فولدر مش فاضي.'], ['touch = create an empty file.', 'We drop a file in newdir to see what rmdir does with a non-empty folder.']),
  'rmdir newdir': L(['rmdir اختصار remove directory', 'بيمسح الفولدر بس لو فاضي.', 'آمن: مستحيل يمسح ملفات بالغلط.'], ['rmdir = remove directory.', 'Deletes the folder only if it is empty.', 'Safe: it can never delete files by accident.']),
  'rm newdir': L(['rm اختصار remove', 'بيمسح ملفات بس، مش فولدرات.', 'على فولدر بيرفض وبيقول Is a directory'], ['rm = remove.', 'Deletes files only, not folders.', 'On a folder it refuses: Is a directory.']),
  'rm -R newdir': L(['-R اختصار recursive', 'بيمسح الفولدر بكل اللي جواه.', 'مفيش سلة محذوفات: اللي بيتمسح بيروح.'], ['-R = recursive.', 'Deletes the folder and everything inside.', 'No recycle bin: what goes is gone.'])
}
function SceneFsTree() {
  const { p } = useT()
  const [cwd, setCwd] = useState('/home/ahmed')
  const [nd, setNd] = useState(null) // null = no newdir · 'empty' · 'full' (has a.txt)
  const [out, setOut] = useState({ cmd: 'pwd', res: '/home/ahmed', err: false })
  const [why, setWhy] = useState(null) // extra line about THIS result
  const marker = useRef(), term = useRef(), newRef = useRef()
  const prev = useRef(cwd)
  const home = cwd === '/home/ahmed'
  const short = d => d === '/home/ahmed' ? '~' : d
  const prompt = `ahmed@testserv:${short(cwd)}$`
  const node = FS[cwd]
  const pos = n => ({ x: n.x + FW + 6, y: n.y + 4 })
  useEffect(() => {
    const a = pos(FS[prev.current]), b = pos(FS[cwd]); prev.current = cwd
    if (!marker.current || reduce() || (a.x === b.x && a.y === b.y)) return
    const tw = gsap.fromTo(marker.current, { x: a.x - b.x, y: a.y - b.y }, { x: 0, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform' })
    return () => tw.kill()
  }, [cwd])
  useEffect(() => { if (out.err) shake(term.current) }, [out])
  const listing = d => [LS[d] || '', d === '/home/ahmed' && nd ? 'newdir' : ''].filter(Boolean).join('  ')
  const here = home && nd // newdir only exists inside ~
  const notHere = L(['مفيش فولدر اسمه newdir في المكان ده.', home ? 'اعمله الأول بالأمر mkdir newdir' : 'newdir موجود في بيتك بس، فاعمل cd ~ الأول'], ['There is no newdir here.', home ? 'Create it first with mkdir newdir.' : 'newdir lives in your home: cd ~ first.'])
  const act = c => {
    const ok = (res = '', w = null) => { setOut({ cmd: c, res, err: false }); setWhy(w) }
    const bad = (res, w) => { setOut({ cmd: c, res, err: true }); setWhy(w) }
    if (c === 'cd /') { setCwd('/'); ok() }
    else if (c === 'cd /etc') { setCwd('/etc'); ok() }
    else if (c === 'cd ~') { setCwd('/home/ahmed'); ok() }
    else if (c === 'cd ..') { setCwd(node.parent || '/'); ok() }
    else if (c === 'ls') ok(listing(cwd), listing(cwd) ? null : L(['الفولدر ده فاضي.'], ['This folder is empty.']))
    else if (c === 'pwd') ok(cwd)
    else if (c === 'mkdir newdir') {
      if (!home) bad('mkdir: cannot create directory ‘newdir’: Permission denied', L([`${cwd} مش بتاعك، فمش مسموحلك تكتب فيه.`, 'جرّب في بيتك: اعمل cd ~ وبعدين mkdir newdir'], [`${cwd} is not yours, so you can't write there.`, 'Try in your home: cd ~ then mkdir newdir.']))
      else if (nd) bad('mkdir: cannot create directory ‘newdir’: File exists', L(['الفولدر newdir موجود فعلًا.'], ['newdir already exists.']))
      else { setNd('empty'); ok('', L(['اتعمل: شوف الفولدر الأخضر جنب ahmed.', 'جرّب الأمر ls'], ['Created: see the green folder next to ahmed.', 'Try ls.'])) }
    }
    else if (c === 'touch newdir/a.txt') {
      if (!here) bad('touch: cannot touch ‘newdir/a.txt’: No such file or directory', notHere)
      else { setNd('full'); ok('', L(['الفولدر newdir دلوقتي فيه ملف اسمه a.txt', 'جرّب الأمر rmdir newdir وشوف هيقول إيه'], ['newdir now holds a.txt.', 'Try rmdir newdir and see.'])) }
    }
    else if (c === 'rmdir newdir') {
      if (!here) bad('rmdir: failed to remove ‘newdir’: No such file or directory', notHere)
      else if (nd === 'full') { bad('rmdir: failed to remove ‘newdir’: Directory not empty', L(['الفولدر newdir فيه ملف، والأمر rmdir بيمسح الفاضي بس.', 'الحل هو rm -R newdir'], ['newdir has a file; rmdir only removes empty folders.', 'Use rm -R newdir.'])); shake(newRef.current) }
      else { setNd(null); ok('', L(['اتمسح لأنه كان فاضي.'], ['Removed because it was empty.'])) }
    }
    else if (c === 'rm newdir') {
      if (!here) bad('rm: cannot remove ‘newdir’: No such file or directory', notHere)
      else { bad('rm: cannot remove ‘newdir’: Is a directory', L(['ده مش error في المشهد، ده Linux بيرفض فعلًا.', 'الفولدر الفاضي بيتمسح بـ rmdir، واللي فيه حاجة بـ rm -R'], ['Not a bug: Linux really refuses.', 'Empty? rmdir. Not empty? rm -R.'])); shake(newRef.current) }
    }
    else if (c === 'rm -R newdir') {
      if (!here) bad('rm: cannot remove ‘newdir’: No such file or directory', notHere)
      else { setNd(null); ok('', L(['اتمسح بكل اللي جواه، من غير ما يسألك.'], ['Gone with everything inside, no questions asked.'])) }
    }
  }
  const cmds = ['pwd', 'ls', 'cd /', 'cd /etc', 'cd ..', 'cd ~', 'mkdir newdir', 'touch newdir/a.txt', 'rmdir newdir', 'rm newdir', 'rm -R newdir']
  const m = pos(node)
  const ex = EX[out.cmd]
  return <Scene title={p(L('شجرة الملفات: انت واقف فين؟', 'The directory tree: where are you?'))} desc={p(L('دوس على أي أمر: هتشوف هو بيعمل إيه، والنتيجة في الترمنال والشجرة.', 'Press any command: see what it does, and the result in the terminal and the tree.'))}
    controls={cmds.map(c => <Btn key={c} onClick={() => act(c)} kind={c.startsWith('rm -R') ? 'danger' : undefined} title={c}>{c}</Btn>)}
    legend={<Note tone={out.err ? 'bad' : out.cmd === 'rm -R newdir' ? 'warn' : 'info'}>
      <div className="cmd-ex">
        <div className="cmd-ex-h"><code dir="ltr">{out.cmd}</code><span className={'cmd-ex-r ' + (out.err ? 'bad' : 'ok')}>{out.err ? p(L('اترفض', 'refused')) : p(L('اتنفّذ', 'done'))}</span></div>
        <ul>{p(ex).map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>
        {why && <ul className="cmd-ex-why">{p(why).map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>}
        <p className="cmd-ex-where"><span>{p(L('انت في', 'You are in'))}</span><code dir="ltr">{cwd}</code><span>{p(node)}</span></p>
      </div>
    </Note>}>
    {/* connectors */}
    {Object.entries(FS).filter(([, n]) => n.parent).map(([k, n]) => { const pa = FS[n.parent]; const x1 = pa.x + FW / 2, y1 = pa.y + FH + 2, x2 = n.x + FW / 2, y2 = n.y + 8; const my = (y1 + y2) / 2; return <path key={k} d={`M${x1},${y1} V${my} H${x2} V${y2}`} fill="none" stroke={C.edge} strokeWidth="1.5" opacity=".55" data-draw="" /> })}
    {nd && <path d={`M${FS['/home/ahmed'].x},${FS['/home/ahmed'].y + 20} H${NEWDIR.x + FW}`} fill="none" stroke={C.edge} strokeWidth="1.5" opacity=".55" />}
    {Object.entries(FS).map(([k, n]) => <Folder key={k} x={n.x} y={n.y} w={FW} name={n.name} open={k === cwd} accent={k === cwd} tone={k === cwd ? 'gold' : 'neutral'} />)}
    {nd && <g ref={newRef}><Folder x={NEWDIR.x} y={NEWDIR.y} w={FW} name="newdir" tone="green" />{nd === 'full' && <FileDoc x={NEWDIR.x + 32} y={NEWDIR.y + 14} w={16} lines={2} />}</g>}
    <g ref={marker}>
      <Halo x={m.x} y={m.y} r={16} />
      <Person x={m.x} y={m.y} size={26} active />
    </g>
    <g ref={term}>
      <TermWin x={20} y={238} w={330} h={76} lines={[{ t: `${prompt} ${out.cmd}`, kind: 'ok' }, ...(out.res ? [{ t: out.res, kind: out.err ? 'err' : 'out' }] : [])]} cursor={false} />
    </g>
    <Tag x={490} y={262} text={p(node)} tone="neutral" />
    <Tag x={490} y={292} text={prompt} tone="gold" mono />
  </Scene>
}

/* ───────────────────────── l-2-3  Shell tips (TAB · history · && · quoting) ───────────────────────── */
const TIPS = [
  { k: 'tab', label: 'TAB', frames: [
    { lines: [{ t: 'cd pos', kind: 'cmd' }] },
    { lines: [{ t: 'cd pos⇥', kind: 'cmd' }, { t: 'postinst   postrm', kind: 'out' }], press: 1, both: true },
    { lines: [{ t: 'cd pos⇥', kind: 'cmd' }, { t: 'postinst   postrm', kind: 'out' }, { t: 'cd posti', kind: 'cmd' }], both: true },
    { lines: [{ t: 'cd pos⇥', kind: 'cmd' }, { t: 'postinst   postrm', kind: 'out' }, { t: 'cd postinst.d/', kind: 'cmd' }, { t: 'ahmed@testserv:/etc/apt/postinst.d$', kind: 'ok' }], press: 2, pick: 'postinst' }
  ], note: L('TAB بيكمّل الاسم. لو فيه احتمالين (postinst وpostrm) بيوريك الاتنين؛ اكتب حرف زيادة واضغط TAB تاني.', 'TAB completes the name. If two match (postinst, postrm) it lists both; type one more letter and press TAB again.') },
  { k: 'hist', label: '↑ history', frames: [
    { lines: [{ t: 'ls -l', kind: 'cmd' }, { t: 'cd /etc', kind: 'cmd' }, { t: 'cat test.txt', kind: 'cmd' }, { t: '', kind: 'cmd' }], hi: -1 },
    { lines: [{ t: 'ls -l', kind: 'cmd' }, { t: 'cd /etc', kind: 'cmd' }, { t: 'cat test.txt', kind: 'cmd' }, { t: 'cat test.txt', kind: 'ok' }], hi: 2, press: 1 },
    { lines: [{ t: 'ls -l', kind: 'cmd' }, { t: 'cd /etc', kind: 'cmd' }, { t: 'cat test.txt', kind: 'cmd' }, { t: 'cd /etc', kind: 'ok' }], hi: 1, press: 2 }
  ], note: L('سهم فوق بيرجّع آخر أمر، وتاني ضغطة اللي قبله (command history). cd ../.. بيرجعك خطوتين مرة واحدة.', 'Up arrow recalls the last command, press again for the one before (command history). cd ../.. climbs two levels at once.') },
  { k: 'and', label: '&&', frames: [
    { lines: [{ t: 'cat test.txt && cd /', kind: 'cmd' }], step: 0 },
    { lines: [{ t: 'cat test.txt && cd /', kind: 'cmd' }, { t: 'hello from test.txt', kind: 'out' }], step: 1 },
    { lines: [{ t: 'cat test.txt && cd /', kind: 'cmd' }, { t: 'hello from test.txt', kind: 'out' }, { t: 'ahmed@testserv:/$', kind: 'ok' }], step: 2 }
  ], note: L('&& بيشغّل أمرين ورا بعض في سطر واحد: الأول يخلص، بعدين التاني. cat بيعرض الملف للقراية بس، أأمن من nano لو مش ناوي تعدّل.', '&& runs two commands in sequence on one line: first finishes, then the second. cat shows a file read-only, safer than nano when you only want to read.') },
  { k: 'quote', label: '"quotes"', frames: [
    { lines: [{ t: 'cd New folder (2)', kind: 'cmd' }, { t: 'bash: syntax error near unexpected token `(\'', kind: 'err' }], err: true },
    { lines: [{ t: 'cd "New folder (2)"', kind: 'cmd' }, { t: 'ahmed@testserv:~/New folder (2)$', kind: 'ok' }], ok: true },
    { lines: [{ t: 'cd New\\ folder\\ \\(2\\)', kind: 'cmd' }, { t: 'ahmed@testserv:~/New folder (2)$', kind: 'ok' }], ok: true },
    { lines: [{ t: 'cd New⇥', kind: 'cmd' }, { t: 'cd New\\ folder\\ \\(2\\)/', kind: 'cmd' }], press: 1, ok: true }
  ], note: L('المسافات بتقطّع الأمر لكلمات. حط الاسم بين "" أو \\ قبل كل مسافة، أو سيب TAB يكتبها لك. الأفضل: متحطش مسافات في الأسماء أصلًا.', 'Spaces split the command into words. Quote the name, escape each space with \\, or let TAB type it for you. Best practice: avoid spaces in names.') }
]
function SceneShellTips() {
  const { p } = useT()
  const [demo, setDemo] = useState(0)
  const [step, setStep] = useState(0)
  const d = TIPS[demo], f = d.frames[Math.min(step, d.frames.length - 1)]
  const folder = useRef()
  useEffect(() => { if (f.err) shake(folder.current) }, [demo, step])
  const pick = v => { setDemo(TIPS.findIndex(t => t.k === v)); setStep(0) }
  return <Scene title={p(L('حيل الـ shell اللي بتوفّر عليك كتابة', 'Shell tricks that save typing'))} desc={p(L('أربع عادات صغيرة: TAB، السهم لفوق، &&، والأسماء اللي فيها مسافات.', 'Four small habits: TAB, the Up arrow, &&, and names with spaces.'))}
    controls={<><Seg ariaLabel="demo" value={d.k} onChange={pick} items={TIPS.map(t => ({ v: t.k, label: t.label }))} /><Stepper step={Math.min(step, d.frames.length - 1)} total={d.frames.length} onStep={setStep} /></>}
    legend={<Note tone={f.err ? 'bad' : f.ok ? 'ok' : 'info'}>{p(d.note)}</Note>}>
    <TermWin x={20} y={30} w={380} h={180} lines={f.lines} fontSize={11} />
    <Tag x={210} y={250} text={d.k === 'tab' ? 'TAB → complete' : d.k === 'hist' ? '↑ → previous command' : d.k === 'and' ? 'cmd1 && cmd2' : '"…"  or  \\ '} tone="dark" mono />

    {d.k === 'tab' && <>
      <KeyCap x={470} y={50} label="TAB" press={f.press || 0} accent={!!f.press} />
      <FileDoc x={448} y={140} w={36} name="postinst" tone={f.pick === 'postinst' ? 'gold' : f.both ? 'green' : 'neutral'} accent={f.pick === 'postinst'} />
      <FileDoc x={536} y={140} w={36} name="postrm" tone={f.pick ? 'neutral' : f.both ? 'green' : 'neutral'} />
    </>}
    {d.k === 'hist' && <>
      <KeyCap x={470} y={50} label="↑" press={f.press || 0} accent={!!f.press} />
      {['ls -l', 'cd /etc', 'cat test.txt'].map((c, i) => <Tag key={c} x={530} y={150 + i * 30} text={c} mono tone={f.hi === i ? 'gold' : 'neutral'} />)}
      <Tag x={530} y={250} text="history" tone="neutral" size={11} />
    </>}
    {d.k === 'and' && <>
      <Slab x={430} y={60} w={170} h={38} label="cat test.txt" selected={f.step >= 1} accent={f.step === 1} />
      <Link from={[515, 104]} to={[515, 166]} kind="plain" color={f.step >= 1 ? 'gold' : 'muted'} packets={f.step === 1 ? 1 : 0} curve="straight" dur={1} />
      <Tag x={560} y={135} text="&&" tone={f.step >= 1 ? 'gold' : 'neutral'} mono />
      <Slab x={430} y={170} w={170} h={38} label="cd /" selected={f.step >= 2} accent={f.step === 2} />
      <Tag x={515} y={250} text={f.step === 2 ? p(L('الاتنين خلصوا', 'both done')) : f.step === 1 ? p(L('الأول شغّال…', 'first runs…')) : p(L('سطر واحد، أمرين', 'one line, two commands'))} tone={f.step === 2 ? 'green' : 'neutral'} />
    </>}
    {d.k === 'quote' && <>
      <g ref={folder}><Folder x={485} y={60} w={60} name="New·folder·(2)" tone={f.err ? 'red' : f.ok ? 'green' : 'neutral'} accent={f.ok} open={f.ok} /></g>
      <Tag x={515} y={170} text={p(L('· = مسافة', '· = space'))} tone="neutral" size={11} />
      {f.press ? <KeyCap x={488} y={200} label="TAB" press={f.press} accent /> : <ShieldMark x={515} y={222} state={f.err ? 'bad' : 'ok'} size={40} />}
    </>}
  </Scene>
}

/* ───────────────────────── l-2-4  cat | grep | less ───────────────────────── */
const LOG = ['kernel: usb 1-1: new device', 'CRON[412]: run-parts daily', 'sshd: error: PAM auth fail', 'systemd: Started session 3', 'apache2: Error AH00558', 'dhclient: bound to 10.0.0.15']
function ScenePipe() {
  const { p } = useT()
  const [term, setTerm] = useState('error')
  const [ci, setCi] = useState(false)
  const [mode, setMode] = useState('less')
  const pk = useRef([]), roll = useRef()
  const match = l => { if (!term) return true; return ci ? l.toLowerCase().includes(term.toLowerCase()) : l.includes(term) }
  const hits = mode === 'cat' ? LOG : LOG.filter(match)
  useEffect(() => {
    const nodes = pk.current.filter(Boolean); if (!nodes.length) return
    gsap.set(nodes, { x: 104, y: 140, opacity: 1 })
    if (reduce()) { nodes.forEach((n, i) => gsap.set(n, { x: 104 + i * 60 })); return }
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8 })
    nodes.forEach((n, i) => {
      const t0 = i * 0.45, ok = mode === 'cat' || match(LOG[i])
      tl.fromTo(n, { x: 104, y: 140, opacity: 1 }, { x: 230, duration: 0.8, ease: 'power1.inOut' }, t0)
      if (ok) tl.to(n, { x: 455, duration: 1.0, ease: 'power1.inOut' }, t0 + 0.85).to(n, { opacity: 0, duration: 0.25 }, t0 + 1.7)
      else tl.to(n, { y: 196, opacity: 0, duration: 0.45, ease: 'power2.in' }, t0 + 0.85)
    })
    return () => tl.kill()
  }, [term, ci, mode])
  useEffect(() => {
    if (mode !== 'cat' || !roll.current || reduce()) return
    const tw = gsap.fromTo(roll.current, { y: 0 }, { y: -84, duration: 3.5, ease: 'none', repeat: -1 })
    return () => tw.kill()
  }, [mode])
  const cmd = mode === 'cat' ? 'cat /var/log/syslog' : `cat /var/log/syslog | grep ${ci ? '-i ' : ''}${term || '""'} | less`
  const hl = (l, i) => { if (!term || mode === 'cat') return <text key={i} x={462} y={94 + i * 14} fontSize="10" fontFamily="var(--mono)" fill="#8fbcae" style={{ direction: 'ltr' }}>{l.slice(0, 26)}</text>; const src = ci ? l.toLowerCase() : l, at = src.indexOf(ci ? term.toLowerCase() : term); const s = l.slice(0, 26); return <text key={i} x={462} y={94 + i * 14} fontSize="10" fontFamily="var(--mono)" style={{ direction: 'ltr' }}><tspan fill="#8fbcae">{s.slice(0, at)}</tspan><tspan fill="#e3c64a" fontWeight="700">{s.slice(at, at + term.length)}</tspan><tspan fill="#8fbcae">{s.slice(at + term.length)}</tspan></text> }
  return <Scene title={p(L('الـ pipe: ناتج أمر يدخل في اللي بعده', 'The pipe: one command’s output feeds the next'))} desc={p(L('السطور بتخرج من الملف، grep بيعدّي اللي فيه الكلمة بس، وless بيعرضها صفحة صفحة.', 'Lines leave the file, grep lets only matching lines through, less shows them one page at a time.'))}
    controls={<>
      <Seg ariaLabel="pager" value={mode} onChange={setMode} items={[{ v: 'less', label: '| grep | less' }, { v: 'cat', label: 'cat only' }]} />
      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span className="muted" style={mono}>grep</span><input type="text" value={term} onChange={e => setTerm(e.target.value.slice(0, 12))} aria-label="grep pattern" style={{ ...mono, width: 110 }} disabled={mode === 'cat'} /></label>
      <Btn pressed={ci} onClick={() => setCi(v => !v)} title="ignore case">-i</Btn>
    </>}
    legend={<Note tone={mode === 'cat' ? 'bad' : hits.length ? 'ok' : 'warn'}>
      {mode === 'cat' ? p(L('cat لوحده بيرمي الملف كله على الشاشة: الأول بيطلع من فوق وانت فاكر إنك شفت كل حاجة. استخدم less (q للخروج)، مش more لأنه مش بيرجع لفوق.', 'cat alone dumps the whole file: the start scrolls off the top while you think you saw it all. Use less (q to quit), not more, which cannot scroll back.'))
        : hits.length ? p(L(`grep عدّى ${hits.length} من ${LOG.length} سطور. ${ci ? '-i بيتجاهل الكابيتال والسمول، فـ error وError الاتنين بيعدّوا.' : 'من غير -i الكلمة لازم تطابق بالظبط: Error بحرف كبير مش هتعدّي.'} الفرق عن &&: الـ | بيمرّر الناتج، && بيشغّل أمرين منفصلين ورا بعض.`, `grep passed ${hits.length} of ${LOG.length} lines. ${ci ? '-i ignores case, so error and Error both pass.' : 'Without -i the match is exact: a capital Error is dropped.'} Unlike &&, | hands the output over; && just runs two separate commands in a row.`))
          : p(L('ولا سطر فيه الكلمة دي. جرّب كلمة تانية أو -i.', 'No line contains that word. Try another term or -i.'))}
    </Note>}>
    <FileDoc x={52} y={84} w={64} lines={6} name="/var/log/syslog" />
    {/* pipe 1 */}
    <rect x={118} y={131} width={112} height={18} rx={9} fill={C.slot} opacity=".35" /><rect x={118} y={134} width={112} height={4} rx={2} fill="#fff" opacity=".25" />
    <Tag x={174} y={108} text="|" tone="green" mono />
    {/* filter */}
    <g opacity={mode === 'cat' ? 0.35 : 1}>
      <Shadow x={232} y={182} w={108} />
      <Box3 x={232} y={106} w={108} h={70} d={7} r={8} stroke={C.gold} fill="var(--gold-soft)">
        <text x={286} y={134} textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="var(--mono)" fill={C.text} style={{ direction: 'ltr' }} data-fill="">grep {ci ? '-i' : ''}</text>
        <text x={286} y={156} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="var(--mono)" fill="var(--gold-ink)" style={{ direction: 'ltr' }} data-fill="">{term ? `"${term}"` : '""'}</text>
      </Box3>
      <Tag x={286} y={214} text={p(L('اللي مش مطابق بيتشال', 'non-matching dropped'))} tone="neutral" size={11} />
    </g>
    {/* pipe 2 */}
    <rect x={342} y={131} width={112} height={18} rx={9} fill={C.slot} opacity=".35" /><rect x={342} y={134} width={112} height={4} rx={2} fill="#fff" opacity=".25" />
    <Tag x={398} y={108} text="|" tone={mode === 'cat' ? 'neutral' : 'green'} mono />
    {/* packets */}
    {LOG.map((l, i) => { const ok = mode === 'cat' || match(l); return <g key={i} ref={el => { pk.current[i] = el }}><circle r={7} fill={ok ? C.gold : C.muted} opacity=".25" /><circle r={4.5} fill={ok ? C.gold : C.muted} /></g> })}
    {/* pager / overflowing terminal */}
    {mode === 'less'
      ? <><TermWin x={452} y={60} w={176} h={160} title="less" lines={[]} cursor={false} fontSize={10} />
        {hits.slice(0, 6).map(hl)}
        <text x={462} y={208} fontSize="10" fontFamily="var(--mono)" fill="#cdd6d1" style={{ direction: 'ltr' }}>:  (q to quit)</text></>
      : <><TermWin x={452} y={60} w={176} h={160} title="cat" lines={[]} cursor={false} fontSize={10} />
        <clipPath id="s2-pipe-clip"><rect x={452} y={80} width={176} height={138} /></clipPath>
        <g clipPath="url(#s2-pipe-clip)"><g ref={roll}>{[...LOG, ...LOG].map((l, i) => <text key={i} x={462} y={94 + i * 14} fontSize="10" fontFamily="var(--mono)" fill="#8fbcae" style={{ direction: 'ltr' }}>{l.slice(0, 26)}</text>)}</g></g>
        <Tag x={540} y={46} text={p(L('فاتك أول الملف', 'you missed the start'))} tone="red" /></>}
    <Tag x={320} y={292} text={cmd} tone="dark" mono size={11} />
  </Scene>
}

/* ───────────────────────── l-2-5  cp · mv · rsync ───────────────────────── */
const SRC_X = 56, DST_X = 416, ITEM_Y = 86, SHIFT = DST_X - SRC_X
const ITEMS0 = [{ id: 'test1', kind: 'file', dx: 0 }, { id: 'old.txt', kind: 'file', dx: 66 }, { id: 'copyme', kind: 'dir', dx: 136 }]
function Item({ it, x, y, tone: t, accent, hidden }) {
  return <g opacity={hidden ? 0 : 1}>{it.kind === 'dir' ? <Folder x={x} y={y + 14} w={46} name={it.id} count={3} tone={t} accent={accent} /> : <FileDoc x={x} y={y} w={40} name={it.id} tone={t} accent={accent} />}</g>
}
function SceneCpMv() {
  const { p } = useT()
  const [items, setItems] = useState(ITEMS0)
  const [dst, setDst] = useState([])
  const [anim, setAnim] = useState(null) // {it, op}
  const [msg, setMsg] = useState(null)
  const [last, setLast] = useState('')
  const clone = useRef(), bar = useRef(), txt = useRef(), copyRef = useRef()
  const find = id => items.find(i => i.id === id)
  useEffect(() => {
    if (!anim || !clone.current) return
    const done = () => { setDst(d => d.some(i => i.id === anim.it.id) ? d : [...d, anim.it]); if (anim.op === 'mv') setItems(s => s.filter(i => i.id !== anim.it.id)); setAnim(null) }
    if (reduce()) { done(); return }
    const tl = gsap.timeline({ onComplete: done })
    tl.fromTo(clone.current, { x: 0, y: 0 }, { x: SHIFT, y: 0, duration: anim.op === 'rsync' ? 1.8 : 1.1, ease: 'power2.inOut' })
    if (anim.op === 'rsync' && bar.current) { const o = { v: 0 }; tl.fromTo(bar.current, { attr: { width: 0 } }, { attr: { width: 120 }, duration: 1.8, ease: 'power1.inOut' }, 0).to(o, { v: 100, duration: 1.8, ease: 'power1.inOut', onUpdate: () => { if (txt.current) txt.current.textContent = `${Math.round(o.v)}%  12.4MB/s  0:0${Math.max(0, 2 - Math.floor(o.v / 40))}` } }, 0) }
    return () => tl.kill()
  }, [anim])
  const say = (ar, en, tone = 'info') => setMsg({ text: L(ar, en), tone })
  const act = c => {
    if (anim) return
    setLast(c); setMsg(null)
    const [cmd, a, b] = c.split(' ')
    if (c === 'reset') { setItems(ITEMS0); setDst([]); setLast(''); return }
    if (c === 'mv old.txt new.txt') {
      if (!find('old.txt')) return say(['mv: cannot stat ‘old.txt’: No such file or directory', 'الملف old.txt اتغيّر اسمه لـ new.txt خلاص', 'دوس ↺ علشان تبدأ من الأول'], ['mv: cannot stat ‘old.txt’: No such file or directory', 'old.txt was already renamed to new.txt', 'Press ↺ to start over'], 'bad')
      setItems(s => s.map(i => i.id === 'old.txt' ? { ...i, id: 'new.txt' } : i))
      return say(['الملف ما اتحركش، اسمه بس اتغيّر لـ new.txt'], ['The file did not move; only its name changed to new.txt'], 'ok')
    }
    const name = a && a.startsWith('-') ? b : a
    const it = find(name)
    if (!it) return say([`${cmd}: cannot stat ‘${name}’: No such file or directory`, `الملف ${name} مش في الفولدر new تاني، لأن mv نقله`, 'دوس ↺ علشان تبدأ من الأول'], [`${cmd}: cannot stat ‘${name}’: No such file or directory`, `${name} is no longer in ~/new because mv moved it`, 'Press ↺ to start over'], 'bad')
    if (cmd === 'cp' && it.kind === 'dir' && a !== '-R') { shake(copyRef.current); return say(["cp: -r not specified; omitting directory ‘copyme’", 'الفولدر copyme ما اتنسخش', 'الفولدرات محتاجة -R، زي rm بالظبط'], ["cp: -r not specified; omitting directory ‘copyme’", 'The folder copyme was not copied', 'Folders need -R, exactly like rm'], 'bad') }
    if (cmd === 'rsync' && dst.some(d => d.id === name)) return say(['النسخة موجودة هناك، فـ rsync بعت الفروق بس', 'ولو النقل وقف في النص، بيكمّل من مكان ما وقف'], ['The copy is already there, so rsync sent only the differences', 'If a transfer stops halfway, it resumes'], 'ok')
    if (cmd !== 'mv' && dst.some(d => d.id === name)) say(['الملف كان موجود هناك، و cp كتب فوقه من غير ما يسأل'], ['It was already there; cp overwrote it without asking'], 'warn')
    setAnim({ it, op: cmd })
  }
  const CMDS = ['mv test1 ~', 'cp test1 ~', 'cp copyme ~', 'cp -R copyme ~', 'rsync -avzP copyme ~', 'mv old.txt new.txt']
  const EX2 = {
    'mv test1 ~': L(['mv اختصار move', 'بينقل test1 من الفولدر new لبيتك ~', 'بعدها الملف مش موجود في المصدر'], ['mv = move', 'Moves test1 from ~/new to ~', 'Afterwards it is gone from the source']),
    'cp test1 ~': L(['cp اختصار copy', 'بينسخ test1 لـ ~ والأصل بيفضل مكانه'], ['cp = copy', 'Copies test1 to ~; the original stays']),
    'cp copyme ~': L(['cp من غير -R على فولدر', 'بيرفض، لأن الفولدر محتاج نسخ لكل اللي جواه'], ['cp without -R on a folder', 'Refuses: a folder needs everything inside copied']),
    'cp -R copyme ~': L(['-R اختصار recursive', 'بينسخ الفولدر بكل اللي جواه'], ['-R = recursive', 'Copies the folder and everything inside']),
    'rsync -avzP copyme ~': L(['rsync بينسخ ويوريك التقدّم', '-a يحافظ على الصلاحيات والتواريخ', '-v يكتب بيعمل إيه، و -z يضغط', '-P يوريك النسبة ويكمّل لو وقف'], ['rsync copies and shows progress', '-a keeps permissions and dates', '-v says what it does, -z compresses', '-P shows progress and resumes']),
    'mv old.txt new.txt': L(['mv لنفس الفولدر', 'يعني إعادة تسمية مش نقل'], ['mv inside the same folder', 'Means rename, not move'])
  }
  const dstHas = id => dst.some(d => d.id === id)
  return <Scene title={p(L('mv بينقل، cp بينسخ، rsync بيوريك التقدّم', 'mv moves, cp copies, rsync shows progress'))} desc={p(L('من ~/new إلى ~. دوس على أي أمر وراقب المصدر: الملف فضل ولا راح؟', 'From ~/new to ~. Press a command and watch the source: does the file stay or leave?'))}
    controls={<>{CMDS.map(c => <Btn key={c} onClick={() => act(c)} pressed={last === c}>{c}</Btn>)}<Btn onClick={() => act('reset')} isMono={false} title="reset">↺</Btn></>}
    legend={<Note tone={msg?.tone === 'bad' ? 'bad' : msg?.tone === 'warn' ? 'warn' : 'info'}>{last && EX2[last]
      ? <div className="cmd-ex">
        <div className="cmd-ex-h"><code dir="ltr">{last}</code>{<span className={'cmd-ex-r ' + (msg?.tone === 'bad' ? 'bad' : 'ok')}>{msg?.tone === 'bad' ? p(L('اترفض', 'refused')) : p(L('اتنفّذ', 'done'))}</span>}</div>
        <ul>{p(EX2[last]).map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>
        {msg && <ul className="cmd-ex-why">{p(msg.text).map((t, i) => <li key={i}>{/^[a-z]+: /.test(t) ? <code dir="ltr" className="cmd-ex-err">{t}</code> : <Rich text={t} />}</li>)}</ul>}
      </div>
      : <div className="cmd-ex"><ul>{p(L(['دوس على أي أمر فوق', 'هتشوف بيعمل إيه، والملفات بتتحرّك قدامك'], ['Press any command above', 'See what it does as the files move'])).map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul></div>}</Note>}>
    <Folder x={48} y={176} w={150} name="~/new" open nameInside tone={anim ? 'gold' : 'neutral'} />
    <Folder x={414} y={176} w={150} name="~" open nameInside tone={dst.length ? 'green' : 'neutral'} />
    <Arrow from={[236, 150]} to={[398, 150]} tone={anim ? 'gold' : 'neutral'} label={last || 'source → destination'} dashed={!anim} />
    {items.map(it => <g key={it.id} ref={it.id === 'copyme' ? copyRef : undefined}><Item it={it} x={SRC_X + it.dx} y={ITEM_Y} hidden={anim?.op === 'mv' && anim.it.id === it.id} /></g>)}
    {dst.map(it => <Item key={it.id} it={it} x={DST_X + it.dx} y={ITEM_Y} tone="green" />)}
    {anim && <g ref={clone}>
      <Item it={anim.it} x={SRC_X + anim.it.dx} y={ITEM_Y} tone="gold" accent />
      {anim.op === 'rsync' && <g>
        <rect x={SRC_X + anim.it.dx - 36} y={ITEM_Y - 22} width={120} height={8} rx={4} fill={C.slot} opacity=".5" />
        <rect ref={bar} x={SRC_X + anim.it.dx - 36} y={ITEM_Y - 22} width={0} height={8} rx={4} fill={C.gold} />
        <text ref={txt} x={SRC_X + anim.it.dx + 24} y={ITEM_Y - 30} textAnchor="middle" fontSize="10" fontFamily="var(--mono)" fill={C.text} style={{ direction: 'ltr' }}>0%</text>
      </g>}
    </g>}
    {anim?.op === 'rsync' && <Tag x={318} y={48} text="-P: progress · resumes" tone="gold" mono />}
    {anim?.op === 'cp' && <Tag x={318} y={48} text={p(L('الأصل فضل مكانه', 'original stays'))} tone="green" />}
    {anim?.op === 'mv' && <Tag x={318} y={48} text={p(L('المصدر بيفضى', 'source empties'))} tone="gold" />}
  </Scene>
}

/* ───────────────────────── l-2-6  shutdown ───────────────────────── */
const USERS = ['ahmed@pts/0', 'liam@pts/1', 'sara@pts/2']
function SceneShutdown() {
  const { p } = useT()
  const [phase, setPhase] = useState('on') // on | halting | off | booting | scheduled | cancelled
  const [mins, setMins] = useState(null)
  const [cmd, setCmd] = useState('')
  const srv = useRef(), timers = useRef([])
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const fadeLeds = then => {
    const nodes = srv.current ? [...srv.current.querySelectorAll('circle[fill="var(--illu-led-ok)"], circle[fill="var(--illu-led-on)"]')] : []
    if (!nodes.length || reduce()) { then(); return }
    gsap.to(nodes, { opacity: 0.08, duration: 0.3, stagger: 0.18, ease: 'power1.in', onComplete: () => { gsap.set(nodes, { clearProps: 'opacity' }); then() } })
  }
  useEffect(() => {
    if (phase !== 'scheduled') return
    const id = setInterval(() => setMins(m => { if (m <= 1) { clearInterval(id); return 0 } return m - 1 }), 650)
    return () => clearInterval(id)
  }, [phase])
  useEffect(() => { if (phase === 'scheduled' && mins === 0) halt(false) }, [mins, phase])
  const halt = reboot => { setPhase('halting'); fadeLeds(() => { setPhase('off'); if (reboot) { later(() => setPhase('booting'), 900); later(() => setPhase('on'), 2300) } }) }
  const [warn, setWarn] = useState(null)
  const run = c => {
    if (phase === 'halting' || phase === 'booting') { setWarn(L('استنى ثانية: السيرفر لسه بيقفل أو بيقوم', 'Wait a second: the server is still going down or booting')); return }
    if (phase === 'off' && c !== 'power') { setCmd(c); setWarn(L('السيرفر مطفي، فمفيش terminal تكتب فيه أصلًا. دوس «شغّل تاني» الأول', 'The server is off, so there is no terminal to type in. Press power on first')); return }
    if (c === '-c' && phase !== 'scheduled') { setCmd(c); setWarn(L('مفيش إطفاء متجدول دلوقتي، فـ -c ملهوش حاجة يلغيها. جرّب +10 الأول', 'Nothing is scheduled, so -c has nothing to cancel. Try +10 first')); return }
    setWarn(null)
    setCmd(c)
    if (c === '-h') { setMins(null); halt(false) }
    else if (c === '-r') { setMins(null); halt(true) }
    else if (c === '+10') { if (phase === 'off') return; setMins(10); setPhase('scheduled') }
    else if (c === '-c') { if (phase === 'scheduled') { setPhase('cancelled'); setMins(null) } }
    else if (c === 'power') { setPhase('booting'); later(() => setPhase('on'), 1400) }
  }
  const off = phase === 'off' || phase === 'halting'
  const srvState = phase === 'off' ? 'off' : phase === 'booting' ? 'busy' : 'on'
  const termLines = () => {
    if (phase === 'scheduled') return [{ t: 'Broadcast message from root:', kind: 'err' }, { t: 'Maintenance', kind: 'ok' }, { t: `going down in ${mins} min`, kind: 'out' }]
    if (phase === 'cancelled') return [{ t: 'Broadcast message from root:', kind: 'err' }, { t: 'shutdown cancelled', kind: 'ok' }]
    if (off) return [{ t: 'Connection closed.', kind: 'err' }]
    if (phase === 'booting') return [{ t: 'reconnecting…', kind: 'out' }]
    return [{ t: 'ls -l', kind: 'cmd' }, { t: 'total 12', kind: 'out' }]
  }
  const FLAG = { '-h': L('-h = halt: اطفي فعلًا. من غيرها بعض الأنظمة بتنزل لـ single user بس.', '-h = halt: really power off. Without it some systems only drop to single-user mode.'), '-r': L('-r = reboot. sudo reboot بيعمل نفس الحاجة، بس shutdown فيه وقت ورسالة.', '-r = reboot. sudo reboot does the same, but shutdown gives you time and a message.'), '+10': L('+10 = بعد 10 دقايق (أو وقت زي 17:00). الرسالة بتوصل لكل اللي داخلين.', '+10 = in 10 minutes (or a time like 17:00). The message reaches every logged-in user.'), '-c': L('-c بيلغي الإطفاء المجدول. Ctrl+C بيعمل نفس الحاجة لو لسه في نفس الـ terminal.', '-c cancels a scheduled shutdown. Ctrl+C does the same if you are still in that terminal.'), power: L('السيرفر بيقوم من الزرار أو الـ BMC، مش من الأمر.', 'The server comes back from the power button or BMC, not from a command.') }
  const need = phase === 'off'
  return <Scene title={p(L('shutdown: اطفي صح، وبلّغ الناس', 'shutdown: power off cleanly, and tell people'))} desc={p(L('الإطفاء محتاج sudo. اللمبات بتطفي واحدة واحدة، والرسالة بتظهر عند كل يوزر داخل.', 'Shutting down needs sudo. LEDs fade one by one and the broadcast appears on every logged-in terminal.'))}
    controls={<>
      <Seg ariaLabel="shutdown command" value={cmd} onChange={run} items={[{ v: '-h', label: 'shutdown -h now' }, { v: '-r', label: 'shutdown -r now' }, { v: '+10', label: <span dir="ltr">shutdown -h +10 "Maintenance"</span> }, { v: '-c', label: 'shutdown -c' }]} />
      {need && <Btn onClick={() => run('power')} kind="ok" isMono={false}>{p(L('⏻ شغّل تاني', '⏻ power on'))}</Btn>}
    </>}
    legend={<Note tone={warn ? 'warn' : cmd === '-c' ? 'ok' : cmd === '+10' ? 'gold' : cmd ? 'warn' : 'info'}>{warn ? <>{cmd && cmd !== 'power' && <>{p(FLAG[cmd])}<br /></>}<b>{p(warn)}</b></> : cmd ? p(FLAG[cmd]) : p(L('اختار أمر. كلها بتبدأ بـ sudo لأن الإطفاء صلاحية root.', 'Pick a command. All of them start with sudo because powering off is a root privilege.'))}</Note>}>
    <g ref={srv}><Server x={60} y={56} w={120} h={160} state={srvState} label="testserv" /></g>
    <Tag x={120} y={290} text={phase === 'off' ? p(L('مطفي', 'powered off')) : phase === 'halting' ? p(L('بيقفل البرامج…', 'closing programs…')) : phase === 'booting' ? p(L('بيقوم…', 'booting…')) : phase === 'scheduled' ? p(L('هيطفي بعد شوية', 'shutdown scheduled')) : p(L('شغّال', 'running'))} tone={phase === 'off' ? 'red' : phase === 'halting' || phase === 'booting' || phase === 'scheduled' ? 'gold' : 'green'} />

    <ClockFace x={320} y={110} r={34} h={17} m={mins != null ? 60 - mins * 6 : 0} running={phase === 'scheduled'} />
    <Tag x={320} y={168} text={phase === 'scheduled' ? `${mins} min` : phase === 'cancelled' ? p(L('اتلغى', 'cancelled')) : cmd && cmd !== '+10' && cmd !== '-c' ? 'now' : '—'} tone={phase === 'scheduled' ? 'gold' : phase === 'cancelled' ? 'green' : 'neutral'} mono />
    {cmd && cmd !== 'power' && <Tag x={cmd === '+10' ? 345 : 320} y={cmd === '+10' ? 300 : 230} text={`sudo shutdown ${cmd === '+10' ? '-h +10 "Maintenance"' : cmd === '-c' ? '-c' : cmd + ' now'}`} tone="dark" mono size={11} />}
    {phase === 'scheduled' && <Arrow from={[362, 110]} to={[428, 110]} tone="gold" label="wall" />}

    {USERS.map((u, i) => <TermWin key={u} x={440} y={28 + i * 96} w={180} h={72} title={u} lines={termLines()} cursor={false} fontSize={10} />)}
    {phase === 'cancelled' && <g stroke={C.red} strokeWidth="2.5" strokeLinecap="round" opacity=".7">{USERS.map((u, i) => <line key={u} x1={452} y1={54 + i * 96} x2={608} y2={54 + i * 96} />)}</g>}
  </Scene>
}

/* ───────────────────────── l-2-7  Runlevels / systemd targets ───────────────────────── */
const RL = [
  { n: 0, ar: 'مطفي (halt)', en: 'halt (power off)', sys: 'poweroff.target', tone: 'red' },
  { n: 1, ar: 'single user: الأدمن بس (زي Safe Mode)', en: 'single user: admin only (like Safe Mode)', sys: 'rescue.target', tone: 'gold' },
  { n: 2, ar: 'الوضع العادي في Ubuntu', en: 'normal mode on Ubuntu', sys: 'multi-user.target', tone: 'green' },
  { n: 3, ar: 'في Ubuntu زي 2 بالظبط', en: 'same as 2 on Ubuntu', sys: 'multi-user.target', tone: 'green' },
  { n: 4, ar: 'في Ubuntu زي 2 بالظبط', en: 'same as 2 on Ubuntu', sys: 'multi-user.target', tone: 'green' },
  { n: 5, ar: 'زي 2 (في توزيعات تانية: GUI)', en: 'same as 2 (GUI on other distros)', sys: 'graphical.target', tone: 'green' },
  { n: 6, ar: 'reboot', en: 'reboot', sys: 'reboot.target', tone: 'red' }
]
const DIAL = { cx: 320, cy: 196, r: 118 }
const dialPos = i => { const a = (180 - i * 30) * Math.PI / 180; return [DIAL.cx + Math.cos(a) * DIAL.r, DIAL.cy - Math.sin(a) * DIAL.r] }
function SceneRunlevels() {
  const { p } = useT()
  const [lvl, setLvl] = useState(2)
  const [sys, setSys] = useState(false)
  const needle = useRef()
  const cur = RL[lvl]
  useEffect(() => {
    if (!needle.current) return
    const rot = (lvl - 3) * 30
    if (reduce()) { gsap.set(needle.current, { rotation: rot, svgOrigin: `${DIAL.cx} ${DIAL.cy}` }); return }
    const tw = gsap.to(needle.current, { rotation: rot, svgOrigin: `${DIAL.cx} ${DIAL.cy}`, duration: 0.7, ease: 'back.out(1.5)' })
    return () => tw.kill()
  }, [lvl])
  const srvState = lvl === 0 ? 'off' : lvl === 6 ? 'busy' : 'on'
  return <Scene title={p(L('الـ runlevels: «وضع» النظام من 0 لـ 6', 'Runlevels: the system’s mode, 0 to 6'))} desc={p(L('لفّ المؤشر. Ubuntu بيشتغل عادي على 2؛ systemd النهاردة بيسمّيها targets.', 'Turn the dial. Ubuntu runs normally at 2; today systemd calls these targets.'))}
    controls={<>
      <Seg ariaLabel="runlevel" value={lvl} onChange={setLvl} items={RL.map(r => ({ v: r.n, label: String(r.n) }))} />
      <Seg ariaLabel="naming" value={sys ? 'sys' : 'rl'} onChange={v => setSys(v === 'sys')} items={[{ v: 'rl', label: 'runlevel' }, { v: 'sys', label: 'systemd target' }]} />
    </>}
    legend={<Note tone={lvl === 0 || lvl === 6 ? 'bad' : lvl === 1 ? 'warn' : 'ok'}>
      {lvl === 1 ? p(L('المدرّس جرّب telinit 1 فاتقفل اتصال SSH بتاعه، ولما رجع لـ 2 السيرفر علّق. لو مش قدام الجهاز، متلعبش في الـ runlevel.', 'The instructor ran telinit 1 and lost his SSH session; going back to 2 froze the box. If you are not at the console, don’t play with runlevels.'))
        : lvl === 0 ? p(L('متستخدمش telinit 0 للإطفاء: shutdown -h now بيقفل البرامج صح الأول.', 'Don’t use telinit 0 to power off: shutdown -h now closes programs cleanly first.'))
          : lvl === 6 ? p(L('6 = reboot. الأمر الآمن: sudo shutdown -r now.', '6 = reboot. The safe command: sudo shutdown -r now.'))
            : sys ? p(L(`systemctl get-default بيطبع الـ target اللي السيستم بيقوم عليه: ${cur.sys}. ده الاسم الحديث لـ runlevel ${lvl}.`, `systemctl get-default prints the target the system boots into: ${cur.sys}. That is the modern name for runlevel ${lvl}.`))
              : p(L(`runlevel بيطبع «N ${lvl}»: N يعني مفيش وضع قبله، و ${lvl} هو الوضع الحالي. ${lvl === 2 ? 'ده العادي في Ubuntu.' : 'في Ubuntu ده زي 2 بالظبط.'}`, `runlevel prints "N ${lvl}": N = no previous level, ${lvl} = current. ${lvl === 2 ? 'That is the Ubuntu default.' : 'On Ubuntu it behaves exactly like 2.'}`))}
    </Note>}>
    <TermWin x={20} y={28} w={186} h={76} lines={[{ t: sys ? 'systemctl get-default' : 'runlevel', kind: 'cmd' }, { t: sys ? cur.sys : `N ${lvl}`, kind: 'ok' }]} cursor={false} />
    {/* dial */}
    <path d={`M${dialPos(0)[0]},${dialPos(0)[1]} A${DIAL.r},${DIAL.r} 0 0 1 ${dialPos(6)[0]},${dialPos(6)[1]}`} fill="none" stroke={C.edge} strokeWidth="2" opacity=".5" data-draw="" />
    <g ref={needle}><line x1={DIAL.cx} y1={DIAL.cy} x2={DIAL.cx} y2={DIAL.cy - DIAL.r + 26} stroke={C.gold} strokeWidth="4" strokeLinecap="round" /><circle cx={DIAL.cx} cy={DIAL.cy - DIAL.r + 26} r={5} fill={C.gold} /></g>
    <circle cx={DIAL.cx} cy={DIAL.cy} r={14} fill={C.body} stroke={C.edge} strokeWidth="1.5" data-draw="" /><circle cx={DIAL.cx} cy={DIAL.cy} r={4} fill={C.slot} />
    {RL.map((r, i) => { const [x, y] = dialPos(i); const sel = i === lvl; return <g key={i} onClick={() => setLvl(i)} style={{ cursor: 'pointer' }} role="button" tabIndex={0} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setLvl(i)} aria-label={`runlevel ${i}`}>
      <circle cx={x} cy={y} r={17} fill={sel ? 'url(#illu-gold)' : r.tone === 'red' ? 'var(--bad-soft)' : C.body} stroke={sel ? C.gold : r.tone === 'red' ? C.red : C.edge} strokeWidth="1.5" data-draw="" />
      <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="800" fontFamily="var(--mono)" fill={sel ? '#1a1a12' : C.text} data-fill="">{i}</text>
    </g> })}
    <Tag x={DIAL.cx} y={DIAL.cy + 42} text={p(cur)} tone={cur.tone === 'red' ? 'red' : cur.tone === 'gold' ? 'gold' : 'green'} />
    <Tag x={DIAL.cx} y={DIAL.cy + 72} text={sys ? cur.sys : `runlevel ${lvl}${lvl === 2 ? ' · Ubuntu default' : ''}`} tone={sys ? 'blue' : 'neutral'} mono />
    {/* server reacts */}
    <Server x={512} y={70} w={90} h={120} state={srvState} label="testserv" leds={3} bays={2} />
    {lvl === 1 && <Tag x={557} y={40} text={p(L('SSH اتقطع', 'SSH dropped')) } tone="red" />}
    {lvl === 0 && <Tag x={557} y={40} text="telinit 0 ≠ shutdown" tone="red" mono size={11} />}
    {lvl === 6 && <Tag x={557} y={40} text={p(L('بيعمل restart', 'rebooting'))} tone="gold" />}
  </Scene>
}

/* ───────────────────────── l-2-8  sudo · su · /etc/sudoers ───────────────────────── */
const SUDO_EX = {
  su: L('su test1: بتبدّل لليوزر test1 بباسورد test1 نفسه', 'su test1: switch to user test1 with test1’s own password'),
  me: L('رجعت تشتغل باليوزر بتاعك ahmed', 'Back to your own user, ahmed'),
  exit: L('exit: بيقفل جلسة test1 ويرجعك لـ ahmed', 'exit: closes the test1 session and returns you to ahmed'),
  exit0: L('انت أصلًا ahmed. exit هنا هيقفل الـ terminal نفسه', 'You are already ahmed. exit here would close the terminal itself'),
  add: L('usermod -aG sudo test1: الـ -a يعني ضيف، والـ -G يعني للجروب. test1 محتاج يعمل logout وlogin علشان تشتغل', 'usermod -aG sudo test1: -a = append, -G = to the group. test1 must log out and in for it to apply'),
  del: L('deluser test1 sudo: بيشيل test1 من جروب sudo بس، اليوزر نفسه بيفضل موجود', 'deluser test1 sudo: removes test1 from group sudo only; the user stays'),
  visudo: L('sudo visudo: بيفتح /etc/sudoers بأمان', 'sudo visudo: opens /etc/sudoers safely')
}
function SceneSudoers() {
  const { p } = useT()
  const [active, setActive] = useState('ahmed')
  const [member, setMember] = useState(false)   // test1 in group sudo?
  const [visudo, setVisudo] = useState(false)
  const [lastAct, setLastAct] = useState(null)
  const t1 = useRef(), lock = useRef()
  const RING = { x: 165, y: 150, r: 82 }
  const T1 = member ? [195, 185] : [320, 90]
  const AH = member ? [135, 135] : [165, 150]
  const prevT1 = useRef(T1)
  useEffect(() => {
    const a = prevT1.current, b = T1; prevT1.current = b
    if (!t1.current || reduce() || (a[0] === b[0] && a[1] === b[1])) return
    const tw = gsap.fromTo(t1.current, { x: a[0] - b[0], y: a[1] - b[1] }, { x: 0, y: 0, duration: 0.6, ease: 'back.out(1.3)', clearProps: 'transform' })
    return () => tw.kill()
  }, [member])
  const allowed = active === 'ahmed' || member
  useEffect(() => { if (!allowed) shake(lock.current) }, [allowed, active])
  const from = active === 'ahmed' ? [AH[0] + 24, AH[1]] : [T1[0] + 24, T1[1]]
  const to = [470, 228]
  return <Scene title={p(L('مين يقدر يستخدم sudo؟ جروب sudo وملف sudoers', 'Who may use sudo? The sudo group and /etc/sudoers'))} desc={p(L('sudo بيشتغل لأن يوزرك جوّه جروب sudo، وسطر في /etc/sudoers بيدّي الجروب ده كل حاجة.', 'sudo works because your user sits inside group sudo, and one line in /etc/sudoers grants that group everything.'))}
    controls={<>
      <Seg ariaLabel="active user" value={active} onChange={v => { setActive(v); setLastAct(v === 'test1' ? 'su' : 'me') }} items={[{ v: 'ahmed', label: 'ahmed' }, { v: 'test1', label: 'su test1' }]} />
      <Btn onClick={() => { setLastAct(active === 'ahmed' ? 'exit0' : 'exit'); setActive('ahmed') }} title="back to your user">exit</Btn>
      <Btn pressed={member} onClick={() => { setLastAct(member ? 'del' : 'add'); setMember(v => !v) }} title="usermod -aG sudo test1">{member ? 'deluser test1 sudo' : 'usermod -aG sudo test1'}</Btn>
      <Btn pressed={visudo} onClick={() => { setLastAct('visudo'); setVisudo(v => !v) }}>sudo visudo</Btn>
    </>}
    legend={<Note tone={visudo ? 'ok' : allowed ? 'ok' : 'bad'}>
      {SUDO_EX[lastAct] && <><b>{p(SUDO_EX[lastAct])}</b><br /></>}
      {visudo ? p(L('visudo بيتأكد إن الملف سليم قبل ما يحفظ. متفتحش /etc/sudoers بـ nano أبدًا: غلطة واحدة ممكن تقفلك برّا السيستم.', 'visudo validates the file before saving. Never open /etc/sudoers with nano: one typo can lock you out.'))
        : !allowed ? p(L('test1 is not in the sudoers file. This incident will be reported. — su بيخلّيك test1 بباسورد test1، لكن الصلاحية بتيجي من الجروب مش من اليوزر.', 'test1 is not in the sudoers file. This incident will be reported. — su makes you test1 with test1’s password, but privilege comes from the group, not the user.'))
          : active === 'test1' ? p(L('test1 بقى عضو في sudo فالبوابة فتحت. افتكر least privilege: ادّي كل يوزر اللي شغله محتاجه بس.', 'test1 is now in sudo, so the gate opens. Remember least privilege: give each user only what the job needs.'))
            : p(L('ahmed جوّه الجروب: السطر %sudo ALL=(ALL:ALL) ALL هو اللي بيفتح البوابة. والطريف إنك محتاج sudo علشان تقرا الملف ده أصلًا.', 'ahmed is inside the group: the line %sudo ALL=(ALL:ALL) ALL opens the gate. Ironically you need sudo just to read that file.'))}
    </Note>}>
    <circle cx={RING.x} cy={RING.y} r={RING.r} fill="var(--accent-soft)" opacity=".5" stroke={C.green} strokeWidth="2" strokeDasharray="7 5" data-draw="" />
    <Tag x={RING.x} y={54} text="group: sudo" tone="green" mono />
    <Person x={AH[0]} y={AH[1]} name="ahmed" active={active === 'ahmed'} />
    <g ref={t1}><Person x={T1[0]} y={T1[1]} name="test1" active={active === 'test1'} /></g>
    {!member && <Tag x={320} y={42} text={p(L('برّه الجروب', 'outside the group'))} tone="neutral" size={11} />}

    <Link key={`${active}${member}`} from={from} to={to} kind="plain" color={allowed ? 'gold' : 'red'} packets={allowed ? 1 : 0} dashed={!allowed} />
    {!allowed && <><Packet key={active + from.join()} from={from} to={to} ok={false} stopAt={0.8} /><Tag x={330} y={200} text="not in the sudoers file" tone="red" mono /></>}

    <FileDoc x={440} y={28} w={56} lines={4} name="/etc/sudoers" accent />
    <Tag x={500} y={150} text="%sudo ALL=(ALL:ALL) ALL" tone="gold" mono />
    <g ref={lock}><Padlock x={470} y={214} size={36} locked={!allowed} /></g>
    <Tag x={488} y={268} text="sudo gate" tone={allowed ? 'gold' : 'red'} mono />
    {visudo && <><ShieldMark x={588} y={226} state="ok" size={36} /><Tag x={588} y={268} text="syntax OK" tone="green" mono /></>}
    <TermWin x={20} y={250} w={300} h={64} title={`${active}@testserv`} lines={[{ t: `${active}@testserv:~$ sudo cat /etc/sudoers`, kind: 'ok' }, allowed ? { t: '%sudo ALL=(ALL:ALL) ALL', kind: 'out' } : { t: 'test1 is not in the sudoers file.', kind: 'err' }]} cursor={false} />
  </Scene>
}

/* ───────────────────────── l-2-9  man & --help ───────────────────────── */
const PAGES = {
  cat: { title: 'man cat', foot: 'Manual page cat(1)  (press q to quit)', lines: [
    { t: 'CAT(1)                 User Commands', k: 'h' }, { t: 'NAME', k: 's' }, { t: '    cat - concatenate files and print on standard output' }, { t: 'SYNOPSIS', k: 's' }, { t: '    cat [OPTION]... [FILE]...' }, { t: 'DESCRIPTION', k: 's' },
    { t: '    -A, --show-all         show all characters', o: '-A' }, { t: '    -n, --number           number all output lines', o: '-n' }, { t: '    -s, --squeeze-blank    squeeze repeated empty lines', o: '-s' }],
    opts: { '-A': L('اعرض الرموز الخفية (tab، نهاية السطر)', 'show hidden characters (tabs, line ends)'), '-n': L('رقّم كل سطر', 'number every output line'), '-s': L('اضغط السطور الفاضية المتكررة', 'squeeze repeated blank lines') } },
  df: { title: 'man df', foot: 'Manual page df(1)  (press q to quit)', lines: [
    { t: 'DF(1)                  User Commands', k: 'h' }, { t: 'NAME', k: 's' }, { t: '    df - report file system disk space usage' }, { t: 'SYNOPSIS', k: 's' }, { t: '    df [OPTION]... [FILE]...' }, { t: 'DESCRIPTION', k: 's' },
    { t: '    -h, --human-readable   sizes like 1K 234M 2G', o: '-h' }, { t: '    -T, --print-type       print file system type', o: '-T' }, { t: '    -a, --all              include pseudo file systems', o: '-a' }],
    opts: { '-h': L('أرقام مفهومة: GB وMB بدل bytes طويلة', 'human-readable: GB and MB instead of long byte counts'), '-T': L('اعرض نوع الـ file system (ext4…)', 'show the file system type (ext4…)'), '-a': L('اعرض حتى الأنظمة الوهمية', 'include pseudo file systems') } },
  help: { title: 'cat --help', foot: '$ ', lines: [
    { t: 'Usage: cat [OPTION]... [FILE]...', k: 'h' }, { t: 'Concatenate FILE(s) to standard output.' }, { t: '' }, { t: '  -A, --show-all         equivalent to -vET', o: '-A' }, { t: '  -n, --number           number all output lines', o: '-n' }, { t: '  -s, --squeeze-blank    suppress repeated empty output lines', o: '-s' }, { t: '      --help             display this help and exit', o: '--help' }, { t: '' }, { t: "Try 'cat --help' for more information.", k: 'm' }],
    opts: { '-A': L('اعرض الرموز الخفية', 'show hidden characters'), '-n': L('رقّم كل سطر', 'number every line'), '-s': L('اضغط السطور الفاضية', 'squeeze blank lines'), '--help': L('ملخص سريع من غير ما تفتح man. rsync بيقبل -help بشرطة واحدة.', 'a quick summary without opening man. rsync accepts -help with one dash.') } }
}
function SceneMan() {
  const { p } = useT()
  const [page, setPage] = useState('cat')
  const [hl, setHl] = useState(null)
  const [closed, setClosed] = useState(false)
  const [press, setPress] = useState(0)
  const body = useRef()
  const pg = PAGES[page]
  useEffect(() => {
    if (closed || !body.current || reduce()) return
    const tw = gsap.from(body.current.children, { opacity: 0, x: -8, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'all' })
    return () => tw.kill()
  }, [page, closed])
  const open = v => { setPage(v); setHl(null); setClosed(false) }
  const quit = () => { setPress(n => n + 1); setTimeout(() => setClosed(true), 180) }
  return <Scene title={p(L('مش لازم تحفظ: اعرف تدوّر', 'You don’t memorise, you look it up'))} desc={p(L('man بيفتح الكتالوج (q للخروج)، و--help بيدّيك ملخص سريع. مرّر على الخيار علشان تعرف معناه.', 'man opens the manual (q quits), --help gives a quick summary. Hover an option to see what it means.'))}
    controls={<>
      <Seg ariaLabel="page" value={page} onChange={open} items={[{ v: 'cat', label: 'man cat' }, { v: 'df', label: 'man df' }, { v: 'help', label: 'cat --help' }]} />
      <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{p(L('الخيارات:', 'options:'))}</span>
      {Object.keys(pg.opts).map(o => <Btn key={o} pressed={hl === o} onClick={() => setHl(o)} title={p(pg.opts[o])}><span onMouseEnter={() => setHl(o)} onFocus={() => setHl(o)}>{o}</span></Btn>)}
      <Btn onClick={quit} title="quit the page">q</Btn>
    </>}
    legend={<Note tone={hl ? 'gold' : closed ? 'info' : 'ok'}>
      {hl ? <><code style={mono}>{hl}</code> — {p(pg.opts[hl])}</>
        : closed ? p(L('قفلت الصفحة بـ q ورجعت للـ prompt. man بيستخدم less من جوّه: Page Up/Down للتنقّل.', 'You quit with q and are back at the prompt. man uses less under the hood: Page Up/Down to move.'))
          : page === 'help' ? p(L('--help بيختلف من برنامج للتاني: cat محتاج شرطتين، rsync بيقبل -help، ولو غلطت cat نفسه بيقولك جرّب cat --help.', '--help varies: cat needs two dashes, rsync accepts -help, and on a bad option cat itself tells you to try cat --help.'))
            : p(L('كل صفحة man فيها NAME (بيعمل إيه)، SYNOPSIS (شكل الأمر)، DESCRIPTION (الخيارات واحدة واحدة). man rsync فيه أمثلة جاهزة كمان.', 'Every man page has NAME (what it does), SYNOPSIS (the command shape) and DESCRIPTION (options one by one). man rsync even has ready examples.'))}
    </Note>}>
    <TermWin x={20} y={28} w={410} h={250} title={closed ? 'ahmed@testserv' : pg.title} lines={closed ? [{ t: page === 'help' ? 'cat --help' : `man ${page}`, kind: 'cmd' }, { t: p(L('(الصفحة اتقفلت)', '(page closed)')), kind: 'out' }] : []} cursor={closed} fontSize={11} />
    {!closed && <g ref={body} fontFamily="var(--mono)" fontSize="10.5" style={{ direction: 'ltr' }}>
      {pg.lines.map((l, i) => { const on = l.o && l.o === hl; const fill = on ? '#e3c64a' : l.k === 's' ? '#e9efec' : l.k === 'h' || l.k === 'm' ? '#cdd6d1' : '#8fbcae'; return <g key={i}>
        {on && <rect x={28} y={48 + i * 15} width={394} height={15} rx={3} fill="#e3c64a" opacity=".16" />}
        <text x={32} y={59 + i * 15} fill={fill} fontWeight={l.k === 's' || on ? '700' : '400'}>{l.t}</text>
      </g> })}
      <text x={32} y={59 + pg.lines.length * 15 + 12} fill="#cdd6d1" fontStyle="italic">{pg.foot}</text>
    </g>}
    {/* the manual (book) */}
    <Shadow x={476} y={148} w={110} />
    <rect x={482} y={52} width={110} height={90} rx={5} fill={C.body2} stroke={C.edge} strokeWidth="1.5" data-draw="" />
    <rect x={476} y={46} width={110} height={90} rx={5} fill={page === 'help' ? C.body : 'var(--gold-soft)'} stroke={page === 'help' ? C.edge : C.gold} strokeWidth="1.5" data-draw="" />
    <rect x={476} y={46} width={14} height={90} rx={3} fill={page === 'help' ? C.body2 : 'url(#illu-gold)'} stroke={C.edge} strokeWidth="1" data-fill="" />
    <text x={538} y={86} textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="var(--font)" fill={C.text} data-fill="" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{page === 'help' ? '--help' : 'MANUAL'}</text>
    <text x={538} y={104} textAnchor="middle" fontSize="10" fontFamily="var(--mono)" fill={C.muted} data-fill="" style={{ direction: 'ltr' }}>{page === 'help' ? 'quick summary' : `section 1 · ${page}`}</text>
    <Tag x={534} y={168} text={page === 'help' ? p(L('من البرنامج نفسه', 'from the program itself')) : p(L('man = manual', 'man = manual'))} tone={page === 'help' ? 'blue' : 'gold'} />
    <KeyCap x={507} y={206} label="q" press={press} accent={closed} />
    <Tag x={534} y={272} text={p(L('q = خروج', 'q = quit'))} tone={closed ? 'gold' : 'neutral'} size={11} />
  </Scene>
}

export default {
  'l-2-1': SceneSudoGate, 'l-2-2': SceneFsTree, 'l-2-3': SceneShellTips, 'l-2-4': ScenePipe, 'l-2-5': SceneCpMv,
  'l-2-6': SceneShutdown, 'l-2-7': SceneRunlevels, 'l-2-8': SceneSudoers, 'l-2-9': SceneMan,
}
