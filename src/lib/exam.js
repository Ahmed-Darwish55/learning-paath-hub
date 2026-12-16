/* The final exam of the Ubuntu Linux Server course — a performance-based exam on the REAL Ubuntu (src/lib/realLinux.js).
   Modelled on the hands-on certifications (Linux Foundation LFCS, LPIC-1 101/102, CompTIA Linux+ XK0-006) and the
   Ubuntu Server documentation, not only on the course: every task is done in the terminal and graded on the machine.

   How grading works (same idea as src/lib/realMissions.js):
   - stage: the platform writes the exam's files into a hidden folder on the machine's disk (/var/tmp/.hub-exam-*);
   - setup: one hidden root script prepares the whole server (users to fix, a broken ssh, a rogue process, new disks…);
   - probe: the same script starts a small root loop that writes the server's live state (services, mounts, LVM, swap,
     sysctl, sshd -T, crontab, git, openssl…) into probe.txt every few seconds;
   - check: after every command (and every few seconds) the platform reads the disk itself through 9p plus probe.txt,
     so ANY correct way of doing a task counts, whatever the command.
   Machine limits found by testing (node harness, kernel 5.4 on v86): the practice disks must live on tmpfs (a loop
   device over a 9p file corrupts the kernel during apt), the probe pauses while apt/dpkg run, no network, iptables/ufw install crashes the
   kernel (so no firewall task), RSA-2048 key generation takes ~40 s, apt installs take ~1 min. */

import { disk } from './realMissions.js'

const enc = new TextEncoder()
const rnd = n => Math.floor(Math.random() * n)
const pickN = (arr, n) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a.slice(0, n) }

export const EXAM = {
  id: 'ubuntu-server-final',
  minutes: 150,
  pass: 70,
  hintCost: 0.25, // each hint removes a quarter of that task's credit
  title: { ar: 'الاختبار النهائي: إدارة خوادم Ubuntu', en: 'Final exam: Ubuntu Server administration' },
}

/** Domains, weighted like the LFCS blueprint (operations, networking, storage, essential commands, users). */
export const DOMAINS = [
  { id: 'ess', icon: 'terminal', s: { ar: 'الأوامر والملفات', en: 'Commands & files' }, t: { ar: 'الأوامر الأساسية والملفات', en: 'Essential commands and files' } },
  { id: 'users', icon: 'group', s: { ar: 'المستخدمون', en: 'Users & groups' }, t: { ar: 'المستخدمون والمجموعات والصلاحيات', en: 'Users, groups and permissions' } },
  { id: 'ops', icon: 'server', s: { ar: 'الحزم والخدمات', en: 'Packages & services' }, t: { ar: 'الحزم والخدمات والعمليات', en: 'Packages, services and processes' } },
  { id: 'storage', icon: 'disk', s: { ar: 'التخزين', en: 'Storage' }, t: { ar: 'التخزين وأنظمة الملفات', en: 'Storage and file systems' } },
  { id: 'net', icon: 'network', s: { ar: 'الشبكات وSSH', en: 'Network & SSH' }, t: { ar: 'الشبكات وSSH والأمان', en: 'Networking, SSH and security' } },
  { id: 'auto', icon: 'cron', s: { ar: 'السجلات والأتمتة', en: 'Logs & automation' }, t: { ar: 'السجلات والجدولة والأتمتة', en: 'Logs, scheduling and automation' } },
]

const STAFF = [['Amira Hassan', 'GIS'], ['Omar Fathy', 'Sales'], ['Laila Nabil', 'GIS'], ['Karim Adel', 'DBA'], ['Sara Youssef', 'GIS'], ['Mona Samir', 'HR'], ['Youssef Tarek', 'GIS'], ['Nour Ali', 'DBA'], ['Hany Fawzy', 'Sales'], ['Dina Magdy', 'GIS'], ['Tamer Saad', 'Support'], ['Rana Fouad', 'GIS']]

/** Random values for one attempt, so answers can't be shared between learners. Kept with the attempt (reload-safe). */
export function makeCtx() {
  const staff = STAFF.map(([n, d]) => { const [f, l] = n.toLowerCase().split(' '); return { n, d, e: `${f}.${l}${rnd(90) + 10}@penta-gis.com` } })
  const media = pickN(['parcels_2024.shp', 'cairo_dem.tif', 'roads.gpkg', 'site_survey.pdf', 'drone_01.jpg', 'drone_02.jpg', 'legend.png', 'readme.txt', 'styles.qml', 'tiles.mbtiles', 'notes.md', 'boundary.geojson'], 12)
    .map((f, i) => ({ f, dir: ['maps', 'photos/2024', 'docs', 'maps/old'][i % 4], kb: i < 5 ? 540 + rnd(900) : 4 + rnd(420) }))
  const archive = pickN(['2023-q1.tar', '2023-q2.tar', '2023-q3.tar', 'gis-dump.sql', 'portal-logs.tar', 'old-tiles.bin'], 6)
    .map((f, i) => ({ f, dir: ['', 'db', 'web', 'db/old', '', 'web'][i], kb: 90 + i * 110 + rnd(60) }))
  const big = archive.reduce((a, b) => (b.kb > a.kb ? b : a))
  const n500 = 7 + rnd(13)
  return {
    v: 1, staff, media, archive,
    largest: '/srv/exam/archive/' + (big.dir ? big.dir + '/' : '') + big.f,
    code: 'E' + (4100 + rnd(5800)),
    port: 41000 + rnd(9000),
    n500, nOther: 60 + rnd(40),
    t1: 5 + rnd(6), t2: 2 + rnd(4),
  }
}

/* ---------- tasks ---------- */
// check(x) gets x = { d: disk helpers, P: probe map, ctx, home } and returns { ok } | { partial: {ar,en} } | {}
const has = (P, k) => (P[k] || []).length > 0
const one = (P, k) => (P[k] || [])[0] || ''
const lines = s => (s || '').split('\n').map(l => l.trim()).filter(Boolean)

export const TASKS = [
  /* ===== Essential commands ===== */
  {
    id: 'e-find', domain: 'ess', src: 'LPIC-1 104.7 · LFCS',
    title: { ar: 'اعثر على الملفات الكبيرة', en: 'Find the large files' },
    task: { ar: 'داخل المجلد `/srv/exam/media` (ومجلداته الفرعية) ملفات كثيرة. انسخ كل ملف حجمه أكبر من 500 كيلوبايت، وفقط هذه الملفات، إلى المجلد `~/exam/big/` (بدون المجلدات الفرعية).', en: 'Inside `/srv/exam/media` (and its sub-folders) there are many files. Copy every file larger than 500 KB, and only those, into `~/exam/big/` (no sub-folders).' },
    async check({ d, ctx }) {
      const want = ctx.media.filter(m => m.kb > 500).map(m => m.f).sort()
      const got = want.filter(f => d.exists('/home/ahmed/exam/big/' + f))
      const extra = ctx.media.filter(m => m.kb <= 500 && d.exists('/home/ahmed/exam/big/' + m.f))
      if (got.length === want.length && !extra.length) return { ok: true }
      if (extra.length) return { partial: { ar: 'نسختَ ملفًا صغيرًا أيضًا. المطلوب الملفات الأكبر من 500 كيلوبايت فقط.', en: 'You copied a small file too. Only files over 500 KB.' } }
      if (got.length) return { partial: { ar: `نسختَ ${got.length} من ${want.length} ملفات. ابحث في المجلدات الفرعية أيضًا.`, en: `You copied ${got.length} of ${want.length} files. Search the sub-folders too.` } }
      return {}
    },
    hints: [
      { ar: 'الأمر `find` يبحث بالحجم: الخيار `-size` مع `+500k` يعني أكبر من 500 كيلوبايت.', en: '`find` searches by size: `-size +500k` means larger than 500 KB.', cmd: 'find /srv/exam/media -type f -size +500k -exec ls -lh {} \\;' },
      { ar: 'أنشئ المجلد الهدف أولًا.', en: 'Create the target folder first.', cmd: 'mkdir -p ~/exam/big' },
      { ar: 'انسخ كل نتيجة بالخيار `-exec`.', en: 'Copy each result with `-exec`.', cmd: 'find /srv/exam/media -type f -size +500k -exec cp {} ~/exam/big/ \\;' },
    ],
  },
  {
    id: 'e-text', domain: 'ess', src: 'LPIC-1 103.2 · Linux+',
    title: { ar: 'استخرج بريد فريق GIS', en: 'Extract the GIS team emails' },
    task: { ar: 'الملف `/srv/exam/staff.csv` فيه الأعمدة: الاسم، القسم، البريد. اكتب في الملف `~/exam/gis-emails.txt` بريد كل موظف في القسم `GIS` فقط، سطرًا لكل بريد، مرتبة أبجديًا.', en: 'The file `/srv/exam/staff.csv` has the columns name, department, email. Write into `~/exam/gis-emails.txt` the email of every employee in the `GIS` department only, one per line, sorted alphabetically.' },
    async check({ d, ctx }) {
      const want = ctx.staff.filter(s => s.d === 'GIS').map(s => s.e).sort()
      const got = lines(await d.read('/home/ahmed/exam/gis-emails.txt'))
      if (got.join('\n') === want.join('\n')) return { ok: true }
      if (got.length && [...got].sort().join('\n') === want.join('\n')) return { partial: { ar: 'البريد صحيح، لكنه غير مرتب أبجديًا.', en: 'Right emails, but not sorted.' } }
      if (got.length) return { partial: { ar: 'الملف موجود، لكن محتواه لا يطابق المطلوب: بريد قسم GIS فقط، بلا عناوين أعمدة.', en: 'The file exists but does not match: GIS emails only, no header.' } }
      return {}
    },
    hints: [
      { ar: 'انظر إلى شكل الملف أولًا: ما الفاصل بين الأعمدة؟', en: 'Look at the file first: what separates the columns?', cmd: 'head -n 4 /srv/exam/staff.csv' },
      { ar: '`awk -F,` يقسم السطر عند الفاصلة، و`$2` هو العمود الثاني.', en: '`awk -F,` splits on commas; `$2` is the second column.', cmd: "awk -F, '$2==\"GIS\" {print $3}' /srv/exam/staff.csv" },
      { ar: 'رتّب النتيجة واحفظها في الملف.', en: 'Sort the result and save it.', cmd: "awk -F, '$2==\"GIS\" {print $3}' /srv/exam/staff.csv | sort > ~/exam/gis-emails.txt" },
    ],
  },
  {
    id: 'e-sed', domain: 'ess', src: 'LPIC-1 103.7 · LFCS',
    title: { ar: 'غيّر خادم قاعدة البيانات في الإعدادات', en: 'Point the app to the new database' },
    task: { ar: 'انتقلت قاعدة البيانات إلى خادم جديد. في الملف `/etc/hubapp/app.conf` استبدل كل ظهور للاسم `old-db.local` بالاسم `gis-db.internal`، واترك باقي الأسطر كما هي.', en: 'The database moved. In `/etc/hubapp/app.conf` replace every `old-db.local` with `gis-db.internal`, and keep every other line as it is.' },
    async check({ d }) {
      const t = (await d.read('/etc/hubapp/app.conf')) || ''
      if (!t) return {}
      const left = (t.match(/old-db\.local/g) || []).length, now = (t.match(/gis-db\.internal/g) || []).length
      const kept = /^port=5432$/m.test(t) && /^pool_size=20$/m.test(t)
      if (!left && now >= 3 && kept) return { ok: true }
      if (!kept) return { partial: { ar: 'اختفت أسطر أخرى من الملف. يجب أن يتغير الاسم فقط.', en: 'Other lines disappeared. Only the name should change.' } }
      if (now && left) return { partial: { ar: `بقي ${left} ظهور للاسم القديم. استبدل كل الظهورات في كل سطر.`, en: `${left} old names are left. Replace every one on every line.` } }
      return {}
    },
    hints: [
      { ar: 'اعرض أماكن الاسم القديم بأرقام الأسطر.', en: 'Show where the old name appears, with line numbers.', cmd: 'grep -n old-db.local /etc/hubapp/app.conf' },
      { ar: '`sed -i` يعدّل الملف نفسه، والحرف `g` يستبدل كل الظهورات في السطر.', en: '`sed -i` edits in place; `g` replaces every match on a line.', cmd: 'sudo sed -n "s/old-db\\.local/gis-db.internal/gp" /etc/hubapp/app.conf' },
      { ar: 'نفّذ الاستبدال على الملف نفسه.', en: 'Apply it to the file.', cmd: 'sudo sed -i "s/old-db\\.local/gis-db.internal/g" /etc/hubapp/app.conf' },
    ],
  },
  {
    id: 'e-link', domain: 'ess', src: 'LPIC-1 104.6',
    title: { ar: 'انشر الإصدار الجديد برابط رمزي', en: 'Release with a symbolic link' },
    task: { ar: 'في `/srv/exam/releases` إصداران من التطبيق. أنشئ رابطًا رمزيًا اسمه `/srv/exam/releases/current` يشير إلى المجلد `/srv/exam/releases/v2.4`.', en: 'There are two releases in `/srv/exam/releases`. Create a symbolic link `/srv/exam/releases/current` that points to `/srv/exam/releases/v2.4`.' },
    async check({ P }) {
      const t = one(P, 'link.current')
      if (/\/srv\/exam\/releases\/v2\.4\/?$/.test(t)) return { ok: true }
      if (t && t !== '-') return { partial: { ar: 'الرابط موجود، لكنه يشير إلى مكان آخر. احذفه وأنشئه من جديد.', en: 'The link exists but points elsewhere. Remove it and create it again.' } }
      return {}
    },
    hints: [
      { ar: 'الرابط الرمزي يُنشأ بالأمر `ln` مع الخيار `-s`.', en: 'A symbolic link is made with `ln -s`.', cmd: 'ls -l /srv/exam/releases' },
      { ar: 'ترتيب المعاملات: الهدف أولًا، ثم اسم الرابط.', en: 'Order: target first, then the link name.', cmd: 'man ln | grep -m2 -A2 "SYNOPSIS"' },
      { ar: 'أنشئ الرابط وتحقق منه.', en: 'Create it and check.', cmd: 'sudo ln -sfn /srv/exam/releases/v2.4 /srv/exam/releases/current && ls -l /srv/exam/releases' },
    ],
  },
  {
    id: 'e-tar', domain: 'ess', src: 'LPIC-1 103.3 · Linux+',
    title: { ar: 'انسخ إعدادات SSH احتياطيًا', en: 'Back up the SSH settings' },
    task: { ar: 'أنشئ أرشيفًا مضغوطًا بـ gzip اسمه `~/exam/etc-backup.tar.gz` يحتوي المجلد `/etc/ssh` كاملًا.', en: 'Create a gzip-compressed archive `~/exam/etc-backup.tar.gz` that contains the whole `/etc/ssh` folder.' },
    async check({ P, d }) {
      if (one(P, 'tar') === '1') return { ok: true }
      if (d.exists('/home/ahmed/exam/etc-backup.tar.gz')) return { partial: { ar: 'الملف موجود، لكنه ليس أرشيف tar مضغوطًا بـ gzip يحتوي `/etc/ssh/sshd_config`.', en: 'The file exists but is not a gzip tar that contains `/etc/ssh/sshd_config`.' } }
      return {}
    },
    hints: [
      { ar: 'الخيارات: `c` إنشاء، `z` ضغط gzip، `f` اسم الملف.', en: 'Flags: `c` create, `z` gzip, `f` file name.', cmd: 'tar --help | grep -E "^ +-(c|z|f)"' },
      { ar: 'بعض ملفات `/etc/ssh` لا يقرؤها إلا الجذر، فاستخدم `sudo`.', en: 'Some `/etc/ssh` files are root-only, so use `sudo`.', cmd: 'ls -l /etc/ssh' },
      { ar: 'أنشئ الأرشيف ثم اعرض محتواه.', en: 'Create it, then list it.', cmd: 'sudo tar -czf ~/exam/etc-backup.tar.gz /etc/ssh && tar -tzf ~/exam/etc-backup.tar.gz | head' },
    ],
  },

  /* ===== Users and groups ===== */
  {
    id: 'u-user', domain: 'users', src: 'LFCS · LPIC-1 107.1',
    title: { ar: 'أنشئ حساب النشر', en: 'Create the deploy account' },
    task: { ar: 'أنشئ المجموعة `webadmins`، ثم المستخدم `deploy` بهذه المواصفات:\n- رقم المستخدم UID هو `1500`.\n- له مجلد منزلي `/home/deploy`.\n- الصدفة `/bin/bash`.\n- عضو إضافي في المجموعة `webadmins`.', en: 'Create the group `webadmins`, then the user `deploy`:\n- UID `1500`.\n- Home folder `/home/deploy`.\n- Shell `/bin/bash`.\n- Extra member of `webadmins`.' },
    async check({ d }) {
      const pw = (await d.read('/etc/passwd')) || '', gr = (await d.read('/etc/group')) || ''
      const u = pw.split('\n').find(l => l.startsWith('deploy:'))?.split(':')
      const g = gr.split('\n').find(l => l.startsWith('webadmins:'))?.split(':')
      if (!u) return g ? { partial: { ar: 'أنشأت المجموعة. بقي المستخدم `deploy`.', en: 'Group made. Now the user `deploy`.' } } : {}
      const bad = []
      if (u[2] !== '1500') bad.push({ ar: 'رقم UID ليس 1500', en: 'UID is not 1500' })
      if (u[5] !== '/home/deploy' || !d.exists('/home/deploy')) bad.push({ ar: 'المجلد المنزلي غير موجود', en: 'no home folder' })
      if (u[6] !== '/bin/bash') bad.push({ ar: 'الصدفة ليست /bin/bash', en: 'shell is not /bin/bash' })
      if (!g || !(g[3] || '').split(',').includes('deploy')) bad.push({ ar: 'ليس عضوًا في webadmins', en: 'not in webadmins' })
      if (!bad.length) return { ok: true }
      return { partial: { ar: 'المستخدم موجود، لكن: ' + bad.map(b => b.ar).join('، ') + '.', en: 'The user exists, but: ' + bad.map(b => b.en).join(', ') + '.' } }
    },
    hints: [
      { ar: 'ابدأ بالمجموعة: `groupadd`.', en: 'Start with the group: `groupadd`.', cmd: 'sudo groupadd webadmins' },
      { ar: 'خيارات `useradd`: `-u` الرقم، `-m` المجلد المنزلي، `-s` الصدفة، `-G` المجموعات الإضافية.', en: '`useradd` flags: `-u` id, `-m` home, `-s` shell, `-G` extra groups.', cmd: 'useradd --help | grep -E -- "-(u|m|s|G),"' },
      { ar: 'أنشئ المستخدم وتحقق.', en: 'Create the user and check.', cmd: 'sudo useradd -m -u 1500 -s /bin/bash -G webadmins deploy && id deploy' },
    ],
  },
  {
    id: 'u-policy', domain: 'users', src: 'LPIC-1 107.1 · Linux+',
    title: { ar: 'سياسة كلمة مرور المتدرب', en: "The intern's password policy" },
    task: { ar: 'حساب المتدرب `intern` مؤقت. اجعل:\n- أقصى عمر لكلمة المرور 90 يومًا.\n- الحساب ينتهي تلقائيًا في `2027-01-31`.', en: 'The `intern` account is temporary. Set:\n- maximum password age 90 days;\n- the account expires on `2027-01-31`.' },
    async check({ d }) {
      const sh = (await d.read('/etc/shadow')) || ''
      const f = sh.split('\n').find(l => l.startsWith('intern:'))?.split(':')
      if (!f) return {}
      const max = f[4] === '90', exp = f[7] === '20849'
      if (max && exp) return { ok: true }
      if (max) return { partial: { ar: 'أقصى عمر صحيح. بقي تاريخ انتهاء الحساب.', en: 'Max age is right. Now the expiry date.' } }
      if (exp) return { partial: { ar: 'تاريخ الانتهاء صحيح. بقي أقصى عمر لكلمة المرور.', en: 'Expiry is right. Now the max password age.' } }
      return {}
    },
    hints: [
      { ar: 'اعرض سياسة الحساب الحالية.', en: 'Show the current policy.', cmd: 'sudo chage -l intern' },
      { ar: 'في `chage`: الخيار `-M` لأقصى عمر، و`-E` لتاريخ الانتهاء بصيغة YYYY-MM-DD.', en: 'In `chage`: `-M` max age, `-E` expiry date as YYYY-MM-DD.', cmd: 'chage --help | grep -E -- "-(M|E),"' },
      { ar: 'طبّق الاثنين معًا.', en: 'Apply both.', cmd: 'sudo chage -M 90 -E 2027-01-31 intern && sudo chage -l intern' },
    ],
  },
  {
    id: 'u-lock', domain: 'users', src: 'LPIC-1 110.1 · Linux+',
    title: { ar: 'أوقف حساب موظف غادر', en: 'Lock a leaver\'s account' },
    task: { ar: 'غادر الموظف صاحب الحساب `exemployee` الشركة. امنعه من الدخول بكلمة المرور، دون حذف الحساب أو ملفاته.', en: 'The owner of `exemployee` left the company. Stop password logins for it without deleting the account or its files.' },
    async check({ d }) {
      const sh = (await d.read('/etc/shadow')) || '', pw = (await d.read('/etc/passwd')) || ''
      const f = sh.split('\n').find(l => l.startsWith('exemployee:'))?.split(':')
      if (!f || !d.exists('/home/exemployee')) return pw.includes('exemployee:') ? {} : { broke: true, partial: { ar: 'حُذف الحساب. المطلوب إيقافه فقط.', en: 'The account was deleted. Only lock it.' } }
      if (f[1].startsWith('!') || f[1] === '*' || (f[7] && +f[7] <= 1)) return { ok: true }
      return {}
    },
    hints: [
      { ar: 'حالة الحساب: الحرف `P` يعني أن كلمة المرور فعّالة، و`L` يعني مقفل.', en: 'Status: `P` = usable password, `L` = locked.', cmd: 'sudo passwd -S exemployee' },
      { ar: 'القفل يضع علامة `!` أمام كلمة المرور في `/etc/shadow`.', en: 'Locking puts `!` before the hash in `/etc/shadow`.', cmd: 'sudo grep exemployee /etc/shadow | cut -c1-24' },
      { ar: 'اقفل الحساب.', en: 'Lock it.', cmd: 'sudo usermod -L exemployee && sudo passwd -S exemployee' },
    ],
  },
  {
    id: 'u-shared', domain: 'users', src: 'LFCS · LPIC-1 104.5',
    title: { ar: 'مجلد مشترك لفريق GIS', en: 'A shared folder for the GIS team' },
    task: { ar: 'جهّز المجلد `/srv/projects/gis` لفريق `gisteam`:\n- المجموعة المالكة `gisteam`.\n- المالك والمجموعة يقرأون ويكتبون ويدخلون، ولا شيء للآخرين.\n- كل ملف جديد داخله يرث المجموعة `gisteam` تلقائيًا (setgid).', en: 'Prepare `/srv/projects/gis` for `gisteam`:\n- group owner `gisteam`;\n- owner and group read, write, enter; nothing for others;\n- new files inherit the `gisteam` group (setgid).' },
    async check({ d }) {
      const s = d.stat('/srv/projects/gis'), gr = (await d.read('/etc/group')) || ''
      const gid = +(gr.split('\n').find(l => l.startsWith('gisteam:'))?.split(':')[2] ?? -1)
      if (!s) return {}
      const grp = s.gid === gid, mode = (s.mode & 0o2777) === 0o2770
      if (grp && mode) return { ok: true }
      if (grp && (s.mode & 0o777) === 0o770) return { partial: { ar: 'المجموعة والصلاحيات صحيحة. بقي بت setgid ليرث كل ملف جديد المجموعة.', en: 'Group and permissions are right. Add the setgid bit.' } }
      if (grp) return { partial: { ar: 'المجموعة صحيحة. الصلاحيات المطلوبة `2770`.', en: 'Group is right. The mode should be `2770`.' } }
      return {}
    },
    hints: [
      { ar: 'انظر إلى المالك والصلاحيات الآن.', en: 'Look at the owner and mode now.', cmd: 'ls -ld /srv/projects/gis' },
      { ar: '`chgrp` يغيّر المجموعة. الرقم `2` في أول الصلاحيات هو setgid.', en: '`chgrp` changes the group. The leading `2` is setgid.', cmd: 'sudo chgrp gisteam /srv/projects/gis' },
      { ar: 'طبّق الصلاحيات ثم تحقق (يجب أن ترى `s` مكان `x` المجموعة).', en: 'Apply the mode and check (you should see `s` in the group x).', cmd: 'sudo chgrp gisteam /srv/projects/gis && sudo chmod 2770 /srv/projects/gis && ls -ld /srv/projects/gis' },
    ],
  },
  {
    id: 'u-sudo', domain: 'users', src: 'LFCS · Linux+ Security',
    title: { ar: 'صلاحية sudo محدودة لحساب النسخ', en: 'Limited sudo for the backup account' },
    task: { ar: 'اسمح للمستخدم `backup` بتشغيل الأمر `/usr/bin/rsync` فقط بصلاحيات الجذر ودون كلمة مرور. ضع القاعدة في ملف داخل `/etc/sudoers.d/`.\n\nانتبه: خطأ في صيغة ملفات sudoers يعطّل `sudo` كله، فاستخدم `visudo`.', en: 'Let the user `backup` run only `/usr/bin/rsync` as root without a password. Put the rule in a file under `/etc/sudoers.d/`.\n\nCareful: a syntax error in sudoers breaks `sudo` entirely, so use `visudo`.' },
    async check({ P }) {
      const s = one(P, 'sudo.backup')
      if (/NOPASSWD:\s*\/usr\/bin\/rsync\s*;?$/.test(s.trim()) || /NOPASSWD:\s*\/usr\/bin\/rsync;\s*$/.test(s)) return { ok: true }
      if (/NOPASSWD:\s*ALL/.test(s)) return { partial: { ar: 'أعطيتَه كل الأوامر. المطلوب `rsync` وحده.', en: 'You gave every command. Only `rsync`.' } }
      if (s.includes('rsync')) return { partial: { ar: 'القاعدة موجودة لكنها تطلب كلمة مرور، أو فيها أوامر أخرى.', en: 'The rule exists but asks for a password or allows more.' } }
      return {}
    },
    hints: [
      { ar: 'صيغة القاعدة: المستخدم، ثم الأجهزة، ثم (المستخدم الهدف)، ثم الأوامر.', en: 'Rule: user hosts=(runas) commands.', cmd: 'sudo cat /etc/sudoers | grep -v "^#" | grep -v "^$"' },
      { ar: '`visudo -f` يحرر ملفًا ويتحقق من صيغته قبل الحفظ.', en: '`visudo -f` edits a file and checks it before saving.', cmd: 'sudo visudo -f /etc/sudoers.d/backup' },
      { ar: 'أو اكتب السطر ثم افحص الصيغة.', en: 'Or write the line, then check the syntax.', cmd: 'echo "backup ALL=(root) NOPASSWD: /usr/bin/rsync" | sudo tee /etc/sudoers.d/backup && sudo chmod 440 /etc/sudoers.d/backup && sudo visudo -c && sudo -l -U backup' },
    ],
  },
  {
    id: 'u-env', domain: 'users', src: 'LFCS · LPIC-1 105.1',
    title: { ar: 'متغير بيئة لكل المستخدمين', en: 'An environment variable for everyone' },
    task: { ar: 'اجعل المتغير `HUB_ENV` بالقيمة `production` متاحًا لكل مستخدم عند تسجيل الدخول، على مستوى النظام كله (لا في ملف مستخدم واحد).', en: 'Make `HUB_ENV=production` available to every user at login, system-wide (not in one user\'s file).' },
    async check({ P }) {
      if (one(P, 'env') === 'production') return { ok: true }
      if (one(P, 'env.ahmed') === 'production') return { partial: { ar: 'المتغير يعمل لحسابك فقط. المطلوب لكل المستخدمين.', en: 'It works for your account only. It must work for everyone.' } }
      return {}
    },
    hints: [
      { ar: 'ملفات النظام كله: `/etc/environment` أو ملف داخل `/etc/profile.d/`.', en: 'System-wide files: `/etc/environment` or a file in `/etc/profile.d/`.', cmd: 'cat /etc/environment; ls /etc/profile.d' },
      { ar: 'صيغة `/etc/environment`: `NAME=value` بلا `export`.', en: '`/etc/environment` format: `NAME=value`, no `export`.', cmd: 'grep -c . /etc/environment' },
      { ar: 'أضف السطر، ثم جرّب بدخول جديد.', en: 'Add the line, then test with a new login.', cmd: 'echo "HUB_ENV=production" | sudo tee -a /etc/environment && sudo su - deploy -c "echo \\$HUB_ENV" 2>/dev/null || sudo -i bash -lc "echo \\$HUB_ENV"' },
    ],
  },

  /* ===== Operations ===== */
  {
    id: 'o-pkg', domain: 'ops', src: 'LFCS · LPIC-1 102.4',
    title: { ar: 'ثبّت Git من المستودع', en: 'Install Git from the repository' },
    task: { ar: 'ثبّت الحزمة `git` باستخدام `apt`. هذا الخادم بلا إنترنت، والحزم تأتي من مستودع محلي مُعد مسبقًا. يستغرق التثبيت نحو دقيقة.\n\nنادرًا ما يتوقف المحاكي أثناء التثبيت. إن حدث ذلك فليس خطأك: شغّل خادمًا جديدًا وأعد الأمر.', en: 'Install the `git` package with `apt`. This server has no internet; packages come from a local repository. It takes about a minute.\n\nRarely, the emulator stops during an install. That is not your fault: start a new server and run it again.' },
    async check({ P }) {
      if (/install ok installed/.test(one(P, 'dpkg.git'))) return { ok: true }
      return {}
    },
    hints: [
      { ar: 'ابحث عن الحزمة أولًا.', en: 'Search for the package first.', cmd: 'apt-cache policy git' },
      { ar: 'التثبيت يحتاج صلاحيات الجذر.', en: 'Installing needs root.', cmd: 'sudo apt install -y git' },
      { ar: 'تحقق من الإصدار بعد التثبيت.', en: 'Check the version after.', cmd: 'git --version && dpkg -l git | tail -n1' },
    ],
  },
  {
    id: 'o-svc', domain: 'ops', src: 'LFCS · Linux+',
    title: { ar: 'حوّل السكربت إلى خدمة systemd', en: 'Turn the script into a systemd service' },
    task: { ar: 'السكربت `/opt/hubapp/run.sh` هو خادم التطبيق. أنشئ خدمة systemd اسمها `hubapp` تشغّله، وشغّلها الآن، وفعّلها لتعمل بعد كل إعادة تشغيل.', en: '`/opt/hubapp/run.sh` is the app server. Create a systemd service `hubapp` that runs it, start it now, and enable it at boot.' },
    async check({ P, d }) {
      const act = one(P, 'active.hubapp') === 'active', en = one(P, 'enabled.hubapp') === 'enabled'
      if (act && en) return { ok: true }
      if (act) return { partial: { ar: 'الخدمة تعمل الآن. بقي تفعيلها لتعمل بعد إعادة التشغيل (يحتاج قسم `[Install]`).', en: 'Running now. Enable it for boot (needs an `[Install]` section).' } }
      if (en) return { partial: { ar: 'الخدمة مفعّلة، لكنها لا تعمل الآن. شغّلها واقرأ حالتها.', en: 'Enabled but not running. Start it and read its status.' } }
      if (d.exists('/etc/systemd/system/hubapp.service')) return { partial: { ar: 'ملف الخدمة موجود. أعد تحميل systemd ثم شغّلها وفعّلها.', en: 'The unit file exists. Reload systemd, then start and enable it.' } }
      return {}
    },
    hints: [
      { ar: 'ملفات الخدمات التي تكتبها أنت مكانها `/etc/systemd/system/`.', en: 'Your own unit files go in `/etc/systemd/system/`.', cmd: 'systemctl cat cron --no-pager' },
      { ar: 'الملف يحتاج ثلاثة أقسام: `[Unit]` و`[Service]` فيه `ExecStart`، و`[Install]` فيه `WantedBy=multi-user.target`.', en: 'Three sections: `[Unit]`, `[Service]` with `ExecStart`, `[Install]` with `WantedBy=multi-user.target`.', cmd: 'printf "[Unit]\\nDescription=Hub app\\n\\n[Service]\\nExecStart=/opt/hubapp/run.sh\\nRestart=on-failure\\n\\n[Install]\\nWantedBy=multi-user.target\\n" | sudo tee /etc/systemd/system/hubapp.service' },
      { ar: 'أعد تحميل systemd، ثم شغّل وفعّل في أمر واحد.', en: 'Reload systemd, then enable and start in one go.', cmd: 'sudo systemctl daemon-reload && sudo systemctl enable --now hubapp && systemctl status hubapp --no-pager' },
    ],
  },
  {
    id: 'o-ssh', domain: 'ops', src: 'LFCS · Linux+ Troubleshooting',
    title: { ar: 'خدمة SSH متوقفة', en: 'The SSH service is down' },
    task: { ar: 'زميل عدّل إعدادات SSH أمس، والآن لا يستطيع أحد الدخول إلى الخادم. اعرف السبب، وأصلح الإعدادات، وأعد تشغيل الخدمة `ssh`.', en: 'A colleague edited the SSH settings yesterday and now nobody can log in. Find out why, fix the config and bring the `ssh` service back.' },
    async check({ P }) {
      const ok = one(P, 'sshd.ok') === '1', act = one(P, 'active.ssh') === 'active'
      if (ok && act) return { ok: true }
      if (ok) return { partial: { ar: 'الإعدادات سليمة الآن. بقي تشغيل الخدمة.', en: 'The config is valid now. Start the service.' } }
      return {}
    },
    hints: [
      { ar: 'اقرأ حالة الخدمة وآخر رسائلها.', en: 'Read the status and its last messages.', cmd: 'systemctl status ssh --no-pager' },
      { ar: '`sshd -t` يفحص ملف الإعدادات ويخبرك بالسطر الخاطئ. وهو يحتاج المجلد `/run/sshd` الذي يختفي عند توقف الخدمة.', en: '`sshd -t` tests the config and names the bad line. It needs `/run/sshd`, which goes away when the service stops.', cmd: 'sudo mkdir -p /run/sshd && sudo sshd -t' },
      { ar: 'احذف السطر الخاطئ (أو صحّح قيمته إلى `no`)، ثم شغّل الخدمة.', en: 'Remove the bad line (or set it to `no`), then start the service.', cmd: 'sudo sed -i "/^PermitRootLogin maybe/d" /etc/ssh/sshd_config && sudo systemctl start ssh && systemctl is-active ssh' },
    ],
  },
  {
    id: 'o-proc', domain: 'ops', src: 'LPIC-1 103.5 · LFCS',
    title: { ar: 'أوقف العملية الغريبة', en: 'Stop the rogue process' },
    task: { ar: 'فريق الأمن يشك في عملية اسمها `miner` تعمل على الخادم. اكتب رقمها (PID) في الملف `~/exam/miner.pid` أولًا للتحقيق، ثم أوقفها.', en: 'Security suspects a process called `miner`. First write its PID into `~/exam/miner.pid` for the report, then stop it.' },
    async check({ P, d, run }) {
      const pid = ((await d.read('/home/ahmed/exam/miner.pid')) || '').trim(), real = String(run.minerPid || '')
      const running = one(P, 'miner') === '1'
      if (pid && pid === real && !running) return { ok: true }
      if (pid && pid !== real) return { partial: { ar: 'الرقم في الملف ليس رقم العملية `miner`.', en: 'That PID is not the `miner` process.' } }
      if (pid === real && running) return { partial: { ar: 'سجّلتَ الرقم الصحيح. الآن أوقف العملية.', en: 'Right PID recorded. Now stop it.' } }
      if (one(P, 'miner') === '0' && !pid) return { partial: { ar: 'أوقفتَ العملية قبل تسجيل رقمها. اكتب في الملف الرقم الذي رأيته قبل إيقافها.', en: 'You stopped it before recording the PID. Write the PID you saw into the file.' } }
      return {}
    },
    hints: [
      { ar: 'ابحث عن العملية بالاسم.', en: 'Find the process by name.', cmd: 'ps aux | grep [m]iner' },
      { ar: '`pgrep -x` يطبع الرقم وحده، فاحفظه في الملف.', en: '`pgrep -x` prints only the PID; save it.', cmd: 'pgrep -x miner > ~/exam/miner.pid; cat ~/exam/miner.pid' },
      { ar: 'العملية تعمل بصلاحيات الجذر، فأوقفها بـ `sudo`.', en: 'It runs as root, so stop it with `sudo`.', cmd: 'sudo kill $(cat ~/exam/miner.pid) && sleep 1 && pgrep -x miner || echo stopped' },
    ],
  },
  {
    id: 'o-sysctl', domain: 'ops', src: 'LFCS · Operations',
    title: { ar: 'اضبط معامل النواة', en: 'Tune a kernel parameter' },
    task: { ar: 'قاعدة البيانات تحتاج تقليل استخدام الـ swap. اجعل قيمة `vm.swappiness` تساوي `10`:\n- الآن فورًا.\n- وتبقى بعد إعادة التشغيل.', en: 'The database needs less swapping. Set `vm.swappiness` to `10`:\n- right now;\n- and after reboots.' },
    async check({ P }) {
      const now = one(P, 'swappiness') === '10', saved = one(P, 'swappiness.saved') === '10'
      if (now && saved) return { ok: true }
      if (now) return { partial: { ar: 'القيمة 10 الآن، لكنها ستضيع بعد إعادة التشغيل. احفظها في ملف داخل `/etc/sysctl.d/`.', en: 'It is 10 now but will be lost on reboot. Save it under `/etc/sysctl.d/`.' } }
      if (saved) return { partial: { ar: 'حفظتَ القيمة في ملف. بقي تطبيقها الآن.', en: 'Saved in a file. Apply it now.' } }
      return {}
    },
    hints: [
      { ar: 'اعرض القيمة الحالية.', en: 'Show the current value.', cmd: 'sysctl vm.swappiness' },
      { ar: '`sysctl -w` يغيّر القيمة الآن فقط. للدوام اكتبها في ملف `.conf` داخل `/etc/sysctl.d/`.', en: '`sysctl -w` changes it now only. To keep it, write a `.conf` in `/etc/sysctl.d/`.', cmd: 'echo "vm.swappiness = 10" | sudo tee /etc/sysctl.d/90-swappiness.conf' },
      { ar: 'حمّل كل الملفات المحفوظة الآن وتحقق.', en: 'Load every saved file now and check.', cmd: 'sudo sysctl --system | tail -n 3 && sysctl vm.swappiness' },
    ],
  },
  {
    id: 'o-target', domain: 'ops', src: 'LPIC-1 101.3',
    title: { ar: 'خادم بلا واجهة رسومية', en: 'Boot without a desktop' },
    task: { ar: 'هذا خادم، ولا يحتاج واجهة رسومية. اجعل هدف الإقلاع الافتراضي لـ systemd هو `multi-user.target`.', en: 'This is a server with no need for a desktop. Make `multi-user.target` the default systemd boot target.' },
    async check({ P }) { return one(P, 'target') === 'multi-user.target' ? { ok: true } : {} },
    hints: [
      { ar: 'اعرف الهدف الحالي.', en: 'See the current target.', cmd: 'systemctl get-default' },
      { ar: 'الأمر المقابل هو `set-default`.', en: 'The matching command is `set-default`.', cmd: 'systemctl list-units --type=target --no-pager | head' },
      { ar: 'غيّره وتحقق.', en: 'Change it and check.', cmd: 'sudo systemctl set-default multi-user.target && systemctl get-default' },
    ],
  },
  {
    id: 'o-tz', domain: 'ops', src: 'LPIC-1 107.3 · Ubuntu Server',
    title: { ar: 'المنطقة الزمنية للخادم', en: 'The server time zone' },
    task: { ar: 'الخادم سيعمل في القاهرة. اجعل منطقته الزمنية `Africa/Cairo`. إذا رفض النظام اسم المنطقة، فاعرف ما الحزمة الناقصة وثبّتها.', en: 'The server will run in Cairo. Set its time zone to `Africa/Cairo`. If the name is refused, find the missing package and install it.' },
    async check({ P }) { return /Africa\/Cairo$/.test(one(P, 'tz')) ? { ok: true } : {} },
    hints: [
      { ar: 'جرّب الأمر الرسمي واقرأ الرسالة.', en: 'Try the official command and read the message.', cmd: 'sudo timedatectl set-timezone Africa/Cairo' },
      { ar: 'بيانات المناطق الزمنية تأتي من الحزمة `tzdata`، وهي غير مثبتة هنا.', en: 'Time zone data comes from `tzdata`, not installed here.', cmd: 'ls /usr/share/zoneinfo 2>&1 | head -n 2' },
      { ar: 'ثبّتها (نحو دقيقة) ثم اضبط المنطقة.', en: 'Install it (about a minute), then set the zone.', cmd: 'sudo apt install -y tzdata && sudo timedatectl set-timezone Africa/Cairo && date' },
    ],
  },

  /* ===== Storage ===== */
  {
    id: 's-fs', domain: 'storage', src: 'LFCS Storage · LPIC-1 104.3',
    title: { ar: 'قرص بيانات جديد', en: 'A new data disk' },
    task: { ar: 'أُضيف قرص جديد فارغ للخادم يظهر باسم `/dev/loop5`. المطلوب:\n- أنشئ عليه نظام ملفات `ext4` باسم (label) `DATA`.\n- اربطه على المجلد `/mnt/data`.\n- أضفه إلى `/etc/fstab` باستخدام UUID ليُربط بعد كل إعادة تشغيل.', en: 'A new empty disk shows up as `/dev/loop5`:\n- make an `ext4` file system labelled `DATA`;\n- mount it on `/mnt/data`;\n- add it to `/etc/fstab` by UUID.' },
    async check({ P, d }) {
      const b = one(P, 'blk.loop5'), uuid = /UUID=(\S+)/.exec(b)?.[1], lab = /LABEL=DATA\b/.test(b), ext4 = /TYPE=ext4\b/.test(b)
      const mnt = (P.mnt || []).find(m => m.split(' ')[0] === '/mnt/data')
      const fstab = (await d.read('/etc/fstab')) || ''
      const inTab = uuid && fstab.split('\n').some(l => !l.trim().startsWith('#') && new RegExp('^\\s*UUID="?' + uuid + '"?\\s+/mnt/data\\s+ext4\\b').test(l))
      if (ext4 && lab && mnt && inTab) return { ok: true }
      const done = [ext4 && lab, !!mnt, !!inTab]
      if (done.some(Boolean)) return { partial: { ar: 'تقدّم: ' + ['نظام الملفات والاسم', 'الربط على /mnt/data', 'سطر fstab بالـ UUID'].map((t, i) => (done[i] ? '✓ ' : '✗ ') + t).join('، '), en: 'Progress: ' + ['file system + label', 'mounted on /mnt/data', 'fstab line by UUID'].map((t, i) => (done[i] ? '✓ ' : '✗ ') + t).join(', ') } }
      return {}
    },
    hints: [
      { ar: 'اعرض الأقراص وأنظمة ملفاتها.', en: 'List disks and their file systems.', cmd: 'lsblk -f' },
      { ar: '`mkfs.ext4 -L` يضع الاسم. بعدها `blkid` يعطيك الـ UUID.', en: '`mkfs.ext4 -L` sets the label; `blkid` then gives the UUID.', cmd: 'sudo mkfs.ext4 -L DATA /dev/loop5 && sudo blkid /dev/loop5' },
      { ar: 'أضف السطر إلى fstab، ثم `mount -a` يربط كل ما فيه (ويكشف أي خطأ في السطر).', en: 'Add the fstab line, then `mount -a` mounts everything (and reveals mistakes).', cmd: 'sudo mkdir -p /mnt/data && echo "UUID=$(sudo blkid -s UUID -o value /dev/loop5) /mnt/data ext4 defaults 0 2" | sudo tee -a /etc/fstab && sudo mount -a && findmnt /mnt/data' },
    ],
  },
  {
    id: 's-lvm', domain: 'storage', src: 'LFCS Storage · Linux+',
    title: { ar: 'مساحة أكبر من قرص واحد (LVM)', en: 'More space than one disk (LVM)' },
    task: { ar: 'بيانات الخرائط تحتاج 100 ميغابايت، وكل قرص من القرصين `/dev/loop6` و`/dev/loop7` حجمه 64 ميغابايت فقط. استخدم LVM:\n- مجموعة أقراص (VG) اسمها `vgdata` من القرصين.\n- قرص منطقي (LV) اسمه `lvgis` حجمه `100M`.\n- نظام `ext4` عليه، مربوط على `/srv/gisdata`.', en: 'Map data needs 100 MB but `/dev/loop6` and `/dev/loop7` are 64 MB each. Use LVM:\n- a volume group `vgdata` from both disks;\n- a logical volume `lvgis` of `100M`;\n- `ext4` on it, mounted on `/srv/gisdata`.' },
    async check({ P }) {
      const vg = (P.vg || []).find(v => v.startsWith('vgdata,')), lv = (P.lv || []).find(v => v.startsWith('vgdata,lvgis,'))
      const size = lv ? parseFloat(lv.split(',')[2]) : 0
      const mnt = (P.mnt || []).find(m => m.split(' ')[0] === '/srv/gisdata' && /vgdata-lvgis|vgdata\/lvgis/.test(m) && / ext4/.test(m))
      if (vg && vg.split(',')[1] === '2' && size >= 96 && mnt) return { ok: true }
      if (lv && size >= 96) return { partial: { ar: 'القرص المنطقي جاهز. بقي نظام الملفات والربط على `/srv/gisdata`.', en: 'The LV is ready. Now the file system and the mount.' } }
      if (vg) return { partial: { ar: vg.split(',')[1] === '2' ? 'مجموعة الأقراص جاهزة من القرصين. بقي القرص المنطقي `lvgis`.' : 'مجموعة الأقراص فيها قرص واحد فقط، و100M لن تكفيها.', en: vg.split(',')[1] === '2' ? 'The VG is ready. Now the LV `lvgis`.' : 'The VG has one disk only; 100M will not fit.' } }
      return {}
    },
    hints: [
      { ar: 'الترتيب: `pvcreate` للقرصين، ثم `vgcreate`، ثم `lvcreate`.', en: 'Order: `pvcreate` both, then `vgcreate`, then `lvcreate`.', cmd: 'sudo pvcreate /dev/loop6 /dev/loop7 && sudo vgcreate vgdata /dev/loop6 /dev/loop7 && sudo vgs' },
      { ar: '`lvcreate -n` للاسم و`-L` للحجم.', en: '`lvcreate -n` name, `-L` size.', cmd: 'sudo lvcreate -n lvgis -L 100M vgdata && sudo lvs' },
      { ar: 'أنشئ نظام الملفات واربطه.', en: 'Make the file system and mount it.', cmd: 'sudo mkfs.ext4 -q /dev/vgdata/lvgis && sudo mkdir -p /srv/gisdata && sudo mount /dev/vgdata/lvgis /srv/gisdata && df -h /srv/gisdata' },
    ],
  },
  {
    id: 's-swap', domain: 'storage', src: 'LFCS Storage · LPIC-1 104.1',
    title: { ar: 'أضف مساحة swap', en: 'Add swap space' },
    task: { ar: 'الذاكرة قليلة على هذا الخادم. حوّل القرص `/dev/loop4` إلى مساحة swap، وفعّلها الآن، وأضفها إلى `/etc/fstab` لتعمل بعد كل إعادة تشغيل.', en: 'Memory is short. Turn `/dev/loop4` into swap, turn it on now, and add it to `/etc/fstab`.' },
    async check({ P, d }) {
      const on = (P.swap || []).some(s => s.startsWith('/dev/loop4'))
      const b = one(P, 'blk.loop4'), uuid = /UUID=(\S+)/.exec(b)?.[1]
      const fstab = (await d.read('/etc/fstab')) || ''
      const inTab = fstab.split('\n').some(l => !l.trim().startsWith('#') && /\sswap\s/.test(l) && (l.includes('/dev/loop4') || (uuid && l.includes(uuid))))
      if (on && inTab) return { ok: true }
      if (on) return { partial: { ar: 'الـ swap يعمل الآن. بقي سطره في `/etc/fstab`.', en: 'Swap is on. Now its fstab line.' } }
      if (/TYPE=swap/.test(b)) return { partial: { ar: 'القرص مُعد كـ swap. بقي تفعيله بـ `swapon`.', en: 'Formatted as swap. Turn it on with `swapon`.' } }
      return {}
    },
    hints: [
      { ar: 'اعرض الـ swap الحالي.', en: 'Show the current swap.', cmd: 'swapon --show; free -m' },
      { ar: '`mkswap` يجهّز القرص، و`swapon` يفعّله.', en: '`mkswap` prepares it, `swapon` turns it on.', cmd: 'sudo mkswap /dev/loop4 && sudo swapon /dev/loop4' },
      { ar: 'سطر fstab للـ swap: نقطة الربط `none` والنوع `swap`.', en: 'fstab line for swap: mount point `none`, type `swap`.', cmd: 'echo "/dev/loop4 none swap sw 0 0" | sudo tee -a /etc/fstab && swapon --show' },
    ],
  },
  {
    id: 's-du', domain: 'storage', src: 'LFCS Essential · Linux+',
    title: { ar: 'ما الذي يملأ القرص؟', en: 'What is filling the disk?' },
    task: { ar: 'المجلد `/srv/exam/archive` يكبر بسرعة. اعرف أكبر ملف فيه (في كل المجلدات الفرعية)، واكتب مساره الكامل وحده في الملف `~/exam/largest.txt`.', en: '`/srv/exam/archive` keeps growing. Find its largest file (in all sub-folders) and write its full path alone into `~/exam/largest.txt`.' },
    async check({ d, ctx }) {
      const t = ((await d.read('/home/ahmed/exam/largest.txt')) || '').trim()
      if (t === ctx.largest) return { ok: true }
      if (t && t.endsWith(ctx.largest.split('/').pop())) return { partial: { ar: 'الملف الصحيح، لكن اكتب المسار الكامل الذي يبدأ بـ `/srv`.', en: 'Right file; write the full path from `/srv`.' } }
      if (t) return { partial: { ar: 'هذا ليس أكبر ملف. رتّب كل الملفات بالحجم.', en: 'Not the largest. Sort every file by size.' } }
      return {}
    },
    hints: [
      { ar: '`du -ah` يعرض حجم كل ملف ومجلد.', en: '`du -ah` shows every file and folder size.', cmd: 'du -ah /srv/exam/archive | sort -h | tail -n 5' },
      { ar: 'المجلدات تظهر أيضًا في `du`. اطلب الملفات فقط بـ `find`.', en: 'Folders show in `du` too. Ask for files only with `find`.', cmd: 'find /srv/exam/archive -type f -printf "%s %p\\n" | sort -n | tail -n 3' },
      { ar: 'خذ المسار من آخر سطر واحفظه.', en: 'Take the path from the last line and save it.', cmd: 'find /srv/exam/archive -type f -printf "%s %p\\n" | sort -n | tail -n 1 | cut -d" " -f2 > ~/exam/largest.txt; cat ~/exam/largest.txt' },
    ],
  },

  /* ===== Networking & SSH ===== */
  {
    id: 'n-host', domain: 'net', src: 'LFCS Networking · LPIC-1 109.2',
    title: { ar: 'اسم الخادم', en: 'The server name' },
    task: { ar: 'غيّر اسم الخادم بشكل دائم إلى `gis-srv01`، وتأكد أن الاسم الجديد يُحل محليًا في `/etc/hosts` (وإلا سيشتكي `sudo` بعد التغيير).', en: 'Rename the server permanently to `gis-srv01`, and make sure the new name resolves locally in `/etc/hosts` (or `sudo` will complain).' },
    async check({ P, d }) {
      const h = ((await d.read('/etc/hostname')) || '').trim(), hosts = (await d.read('/etc/hosts')) || ''
      const live = one(P, 'hostname') === 'gis-srv01', resolv = hosts.split('\n').some(l => !l.trim().startsWith('#') && /\sgis-srv01(\s|$)/.test(l))
      if (h === 'gis-srv01' && live && resolv) return { ok: true }
      if (h === 'gis-srv01' && live) return { partial: { ar: 'الاسم تغيّر. بقي سطره في `/etc/hosts` (لهذا يقول sudo: unable to resolve host).', en: 'Renamed. Now its `/etc/hosts` line (that is why sudo says unable to resolve host).' } }
      if (resolv) return { partial: { ar: 'أضفت الاسم إلى `/etc/hosts`. بقي تغيير اسم الخادم نفسه.', en: 'Added to `/etc/hosts`. Now rename the server itself.' } }
      return {}
    },
    hints: [
      { ar: 'اعرض الاسم الحالي وملف hosts.', en: 'Show the name and the hosts file.', cmd: 'hostnamectl; cat /etc/hosts' },
      { ar: '`hostnamectl set-hostname` يغيّر الاسم ويكتبه في `/etc/hostname`.', en: '`hostnamectl set-hostname` renames and writes `/etc/hostname`.', cmd: 'sudo hostnamectl set-hostname gis-srv01' },
      { ar: 'على Ubuntu اسم الجهاز يُربط بالعنوان `127.0.1.1` في hosts.', en: 'On Ubuntu the host name maps to `127.0.1.1`.', cmd: 'sudo sed -i "s/^127\\.0\\.1\\.1.*/127.0.1.1 gis-srv01/" /etc/hosts; grep -q gis-srv01 /etc/hosts || echo "127.0.1.1 gis-srv01" | sudo tee -a /etc/hosts' },
    ],
  },
  {
    id: 'n-hosts', domain: 'net', src: 'LFCS Networking · LPIC-1 109.4',
    title: { ar: 'اسم لخادم قاعدة البيانات', en: 'A name for the database server' },
    task: { ar: 'لا يوجد خادم DNS داخلي بعد. اجعل الاسم `db.internal` يُحل إلى العنوان `10.10.0.25` على هذا الخادم.', en: 'There is no internal DNS yet. Make `db.internal` resolve to `10.10.0.25` on this server.' },
    async check({ P }) {
      const ip = one(P, 'dbip')
      if (ip === '10.10.0.25') return { ok: true }
      if (ip) return { partial: { ar: `الاسم يُحل الآن إلى ${ip}، لا إلى 10.10.0.25.`, en: `It resolves to ${ip}, not 10.10.0.25.` } }
      return {}
    },
    hints: [
      { ar: '`getent hosts` يسأل النظام كما تسأله البرامج.', en: '`getent hosts` asks the system the way programs do.', cmd: 'getent hosts db.internal || echo "not found"' },
      { ar: 'الملف `/etc/hosts`: العنوان ثم الاسم.', en: '`/etc/hosts`: address, then name.', cmd: 'cat /etc/hosts' },
      { ar: 'أضف السطر وتحقق.', en: 'Add the line and check.', cmd: 'echo "10.10.0.25 db.internal" | sudo tee -a /etc/hosts && getent hosts db.internal' },
    ],
  },
  {
    id: 'n-netplan', domain: 'net', src: 'Ubuntu Server · LFCS Networking',
    title: { ar: 'عنوان ثابت بـ Netplan', en: 'A static address with Netplan' },
    task: { ar: 'Ubuntu Server يضبط الشبكة بـ Netplan. عدّل الملف `/etc/netplan/00-installer-config.yaml` ليصبح للواجهة `eth0`:\n- عنوان ثابت `192.168.50.10/24` بدل DHCP.\n- البوابة الافتراضية `192.168.50.1`.\n- خادم DNS `1.1.1.1`.\n\nلا تطبّق الإعدادات: هذا المختبر بلا شبكة، والفحص يقرأ الملف.', en: 'Ubuntu Server configures networking with Netplan. Edit `/etc/netplan/00-installer-config.yaml` so `eth0` has:\n- static `192.168.50.10/24` instead of DHCP;\n- default gateway `192.168.50.1`;\n- DNS `1.1.1.1`.\n\nDo not apply it: this lab has no network; the check reads the file.' },
    async check({ d }) {
      const t = (await d.read('/etc/netplan/00-installer-config.yaml')) || ''
      const ok = [/192\.168\.50\.10\/24/.test(t), /(gateway4:\s*192\.168\.50\.1\b)|(via:\s*192\.168\.50\.1\b)/.test(t), /1\.1\.1\.1/.test(t) && /nameservers:/.test(t), !/dhcp4:\s*(true|yes)/.test(t)]
      const indentOk = !/\t/.test(t)
      if (ok.every(Boolean) && indentOk) return { ok: true }
      if (!indentOk) return { partial: { ar: 'في الملف حرف Tab. YAML يقبل المسافات فقط.', en: 'The file has a Tab. YAML accepts spaces only.' } }
      if (ok.some(Boolean)) return { partial: { ar: 'تقدّم: ' + ['العنوان', 'البوابة', 'DNS', 'إيقاف DHCP'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join('، '), en: 'Progress: ' + ['address', 'gateway', 'DNS', 'DHCP off'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join(', ') } }
      return {}
    },
    hints: [
      { ar: 'اقرأ الملف الحالي. المسافات في YAML مهمة جدًا.', en: 'Read the file. Indentation matters in YAML.', cmd: 'sudo cat /etc/netplan/00-installer-config.yaml' },
      { ar: 'المفاتيح: `dhcp4: false`، `addresses`، `routes` (to: default, via)، `nameservers` → `addresses`.', en: 'Keys: `dhcp4: false`, `addresses`, `routes` (to: default, via), `nameservers` → `addresses`.', cmd: 'sudo nano /etc/netplan/00-installer-config.yaml' },
      { ar: 'أو اكتب الملف كاملًا مرة واحدة.', en: 'Or write the whole file at once.', cmd: 'printf "network:\\n  version: 2\\n  ethernets:\\n    eth0:\\n      dhcp4: false\\n      addresses: [192.168.50.10/24]\\n      routes:\\n        - to: default\\n          via: 192.168.50.1\\n      nameservers:\\n        addresses: [1.1.1.1]\\n" | sudo tee /etc/netplan/00-installer-config.yaml' },
    ],
  },
  {
    id: 'n-sshd', domain: 'net', src: 'LFCS Networking · Linux+ Security',
    title: { ar: 'قوِّ إعدادات SSH', en: 'Harden SSH' },
    task: { ar: 'بعد إصلاح خدمة SSH، طبّق سياسة الأمان:\n- لا دخول للمستخدم root.\n- لا دخول بكلمة مرور (المفاتيح فقط).\n- المنفذ `2222` بدل 22.\nثم أعد تشغيل الخدمة لتستمع على المنفذ الجديد.', en: 'After fixing SSH, apply the policy:\n- no root login;\n- no password logins (keys only);\n- port `2222` instead of 22.\nThen restart the service so it listens on the new port.' },
    async check({ P }) {
      const ok = [one(P, 'sshd.permitrootlogin') === 'no', one(P, 'sshd.passwordauthentication') === 'no', one(P, 'sshd.port') === '2222', (P.listen || []).some(l => /:2222$/.test(l))]
      if (ok.every(Boolean)) return { ok: true }
      if (ok.slice(0, 3).every(Boolean)) return { partial: { ar: 'الإعدادات صحيحة، لكن الخدمة لم تُعد تشغيلها بعد: لا شيء يستمع على 2222.', en: 'Config is right, but the service was not restarted: nothing listens on 2222.' } }
      if (ok.some(Boolean)) return { partial: { ar: 'تقدّم: ' + ['منع root', 'منع كلمة المرور', 'المنفذ 2222', 'يستمع الآن'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join('، '), en: 'Progress: ' + ['no root', 'no passwords', 'port 2222', 'listening'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join(', ') } }
      return {}
    },
    hints: [
      { ar: '`sshd -T` يعرض الإعدادات الفعّالة بعد قراءة كل الملفات.', en: '`sshd -T` prints the effective settings.', cmd: 'sudo sshd -T | grep -E "^(port|permitrootlogin|passwordauthentication) "' },
      { ar: 'الأفضل وضع تغييراتك في ملف داخل `/etc/ssh/sshd_config.d/`.', en: 'Best: put your changes in `/etc/ssh/sshd_config.d/`.', cmd: 'printf "Port 2222\\nPermitRootLogin no\\nPasswordAuthentication no\\n" | sudo tee /etc/ssh/sshd_config.d/10-hardening.conf' },
      { ar: 'افحص الصيغة، ثم أعد التشغيل، ثم تأكد من المنفذ.', en: 'Test, restart, then check the port.', cmd: 'sudo systemctl restart ssh && sleep 1 && ss -ltn | grep 2222' },
    ],
  },
  {
    id: 'n-key', domain: 'net', src: 'LFCS Networking · Linux+ Security',
    title: { ar: 'دخول بالمفتاح', en: 'Key-based login' },
    task: { ar: 'أنشئ لحسابك زوج مفاتيح من النوع `ed25519` في `~/.ssh/id_ed25519`، ثم اسمح لهذا المفتاح بالدخول إلى الحساب `gisops`: المفتاح العام في `/home/gisops/.ssh/authorized_keys`، بالمالك والصلاحيات الصحيحة (المجلد 700، والملف 600، والمالك gisops).', en: 'Create an `ed25519` key pair at `~/.ssh/id_ed25519`, then authorise it for `gisops`: the public key in `/home/gisops/.ssh/authorized_keys` with the right owner and modes (folder 700, file 600, owner gisops).' },
    async check({ d }) {
      const pub = ((await d.read('/home/ahmed/.ssh/id_ed25519.pub')) || '').trim().split(/\s+/).slice(0, 2).join(' ')
      if (!pub || !d.exists('/home/ahmed/.ssh/id_ed25519')) return {}
      const ak = (await d.read('/home/gisops/.ssh/authorized_keys')) || ''
      const dir = d.stat('/home/gisops/.ssh'), f = d.stat('/home/gisops/.ssh/authorized_keys'), pw = (await d.read('/etc/passwd')) || ''
      const uid = +(pw.split('\n').find(l => l.startsWith('gisops:'))?.split(':')[2] ?? -1)
      if (!ak.includes(pub)) return { partial: { ar: 'المفتاح جاهز. بقي نسخ المفتاح العام إلى `authorized_keys` الخاص بـ gisops.', en: 'Key ready. Copy the public key into gisops\' `authorized_keys`.' } }
      const perms = dir && f && dir.uid === uid && f.uid === uid && (dir.mode & 0o777) === 0o700 && (f.mode & 0o777) === 0o600
      if (perms) return { ok: true }
      return { partial: { ar: 'المفتاح في مكانه، لكن المالك أو الصلاحيات غير صحيحة. SSH يرفض المفاتيح إذا كانت الصلاحيات مفتوحة.', en: 'The key is there, but owner or modes are wrong. SSH ignores keys with loose permissions.' } }
    },
    hints: [
      { ar: '`ssh-keygen -t ed25519` ينشئ الزوج. `-N ""` بلا عبارة مرور.', en: '`ssh-keygen -t ed25519` makes the pair; `-N ""` for no passphrase.', cmd: 'ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""' },
      { ar: 'أنشئ المجلد للحساب الآخر وانسخ المفتاح العام.', en: 'Create the folder for the other account and copy the public key.', cmd: 'sudo install -d -m 700 -o gisops -g gisops /home/gisops/.ssh && cat ~/.ssh/id_ed25519.pub | sudo tee -a /home/gisops/.ssh/authorized_keys' },
      { ar: 'اضبط المالك والصلاحيات وتحقق.', en: 'Fix owner and mode, then check.', cmd: 'sudo chown gisops:gisops /home/gisops/.ssh/authorized_keys && sudo chmod 600 /home/gisops/.ssh/authorized_keys && sudo ls -la /home/gisops/.ssh' },
    ],
  },
  {
    id: 'n-port', domain: 'net', src: 'LFCS Networking · Linux+ Troubleshooting',
    title: { ar: 'على أي منفذ يستمع التطبيق؟', en: 'Which port is the app on?' },
    task: { ar: 'خدمة اسمها `hubapi` تعمل على الخادم، ولا أحد يعرف منفذها. اعرف رقم منفذ TCP الذي تستمع عليه، واكتبه وحده في الملف `~/exam/port.txt`.', en: 'A service called `hubapi` runs here and nobody knows its port. Find the TCP port it listens on and write it alone into `~/exam/port.txt`.' },
    async check({ d, ctx }) {
      const t = ((await d.read('/home/ahmed/exam/port.txt')) || '').trim()
      if (t === String(ctx.port)) return { ok: true }
      if (t) return { partial: { ar: 'هذا ليس منفذ `hubapi`. اربط كل منفذ باسم البرنامج.', en: 'Not the `hubapi` port. Match ports to program names.' } }
      return {}
    },
    hints: [
      { ar: '`ss` يعرض المنافذ: `-l` المستمعة، `-t` TCP، `-n` أرقام.', en: '`ss`: `-l` listening, `-t` TCP, `-n` numbers.', cmd: 'ss -ltn' },
      { ar: 'الخيار `-p` يضيف اسم البرنامج، ويحتاج `sudo` لبرامج الجذر.', en: '`-p` adds the program name; needs `sudo` for root programs.', cmd: 'sudo ss -ltnp | grep hubapi' },
      { ar: 'استخرج الرقم بعد النقطتين واحفظه.', en: 'Pull the number after the colon and save it.', cmd: 'sudo ss -ltnp | grep hubapi | awk \'{print $4}\' | awk -F: \'{print $NF}\' > ~/exam/port.txt; cat ~/exam/port.txt' },
    ],
  },
  {
    id: 'n-tls', domain: 'net', src: 'LFCS Essential (SSL) · Linux+ Security',
    title: { ar: 'شهادة TLS للبوابة', en: 'A TLS certificate for the portal' },
    task: { ar: 'أنشئ شهادة موقّعة ذاتيًا للبوابة في المجلد `~/exam/tls/`:\n- الشهادة `hub.crt` والمفتاح `hub.key`.\n- الاسم الشائع `CN=hub.local`.\n- صالحة 365 يومًا على الأقل.\n\nمفتاح RSA قد يستغرق نحو دقيقة على هذا الجهاز؛ مفتاح EC أسرع.', en: 'Create a self-signed certificate in `~/exam/tls/`:\n- certificate `hub.crt`, key `hub.key`;\n- `CN=hub.local`;\n- valid at least 365 days.\n\nAn RSA key can take about a minute here; EC is faster.' },
    async check({ P }) {
      const ok = [/CN=hub\.local/.test(one(P, 'tls.subj')), one(P, 'tls.year') === '1', one(P, 'tls.match') === '1']
      if (ok.every(Boolean)) return { ok: true }
      if (one(P, 'tls.subj')) return { partial: { ar: 'تقدّم: ' + ['الاسم hub.local', 'صالحة سنة', 'المفتاح يطابق الشهادة'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join('، '), en: 'Progress: ' + ['CN hub.local', 'valid a year', 'key matches'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join(', ') } }
      return {}
    },
    hints: [
      { ar: '`openssl req -x509` ينشئ شهادة موقّعة ذاتيًا مباشرة، و`-nodes` بلا كلمة مرور للمفتاح.', en: '`openssl req -x509` makes a self-signed cert; `-nodes` leaves the key unencrypted.', cmd: 'mkdir -p ~/exam/tls' },
      { ar: '`-days 365` للمدة، و`-subj "/CN=hub.local"` للاسم بلا أسئلة.', en: '`-days 365` for validity, `-subj "/CN=hub.local"` for the name.', cmd: 'openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -keyout ~/exam/tls/hub.key -out ~/exam/tls/hub.crt -days 365 -subj "/CN=hub.local"' },
      { ar: 'اقرأ الشهادة للتحقق.', en: 'Read the certificate back.', cmd: 'openssl x509 -in ~/exam/tls/hub.crt -noout -subject -dates' },
    ],
  },

  /* ===== Logs, scheduling and automation ===== */
  {
    id: 'a-cron', domain: 'auto', src: 'LPIC-1 107.2 · LFCS',
    title: { ar: 'جدول التنظيف الليلي', en: 'Schedule the nightly cleanup' },
    task: { ar: 'السكربت `/usr/local/bin/cleanup.sh` يجب أن يعمل كل يوم الساعة `02:30` صباحًا من حسابك `ahmed`. أضفه إلى جدول cron الخاص بك.', en: '`/usr/local/bin/cleanup.sh` must run every day at `02:30` from your `ahmed` account. Add it to your crontab.' },
    async check({ P }) {
      const L = (P.cron || []).map(l => l.trim().split(/\s+/))
      if (L.some(f => f[0] === '30' && f[1] === '2' && f[2] === '*' && f[3] === '*' && f[4] === '*' && f.slice(5).join(' ').includes('/usr/local/bin/cleanup.sh'))) return { ok: true }
      if (L.some(f => f.join(' ').includes('cleanup.sh'))) return { partial: { ar: 'السطر موجود، لكن التوقيت غير صحيح. الترتيب: الدقيقة ثم الساعة ثم اليوم ثم الشهر ثم يوم الأسبوع.', en: 'The line is there but the time is wrong. Order: minute hour day month weekday.' } }
      return {}
    },
    hints: [
      { ar: 'اعرض جدولك الحالي.', en: 'Show your current crontab.', cmd: 'crontab -l' },
      { ar: 'الحقول الخمسة: دقيقة، ساعة، يوم الشهر، الشهر، يوم الأسبوع. 02:30 = `30 2`.', en: 'Five fields: minute, hour, day, month, weekday. 02:30 = `30 2`.', cmd: 'crontab -e' },
      { ar: 'أضف السطر دون فتح محرر.', en: 'Add the line without an editor.', cmd: '(crontab -l 2>/dev/null; echo "30 2 * * * /usr/local/bin/cleanup.sh") | crontab - && crontab -l' },
    ],
  },
  {
    id: 'a-journal', domain: 'auto', src: 'LFCS Operations · LPIC-1 108.2',
    title: { ar: 'رمز الخطأ في سجل النظام', en: 'The error code in the journal' },
    task: { ar: 'مهمة اسمها `hubjob` فشلت الليلة، وكتبت رسالة خطأ فيها رمز يبدأ بالحرف `E` في سجل systemd (journal). اكتب الرمز وحده (مثل `E1234`) في الملف `~/exam/error-code.txt`.', en: 'A job called `hubjob` failed last night and logged an error with a code starting with `E` in the systemd journal. Write the code alone (like `E1234`) into `~/exam/error-code.txt`.' },
    async check({ d, ctx }) {
      const t = ((await d.read('/home/ahmed/exam/error-code.txt')) || '').trim()
      if (t === ctx.code) return { ok: true }
      if (t.includes(ctx.code)) return { partial: { ar: 'الرمز الصحيح موجود، لكن اكتبه وحده.', en: 'Right code; write it alone.' } }
      if (t) return { partial: { ar: 'ليس هذا رمز الخطأ. ابحث عن رسائل `hubjob` ذات الأولوية err.', en: 'Not the error code. Look at `hubjob` messages with priority err.' } }
      return {}
    },
    hints: [
      { ar: '`journalctl -t` يعرض رسائل برنامج باسمه.', en: '`journalctl -t` shows one program\'s messages.', cmd: 'journalctl -t hubjob --no-pager' },
      { ar: '`-p err` يعرض الأخطاء فقط.', en: '`-p err` shows errors only.', cmd: 'journalctl -t hubjob -p err --no-pager' },
      { ar: 'استخرج الرمز بـ `grep -o` واحفظه.', en: 'Pull the code with `grep -o` and save it.', cmd: 'journalctl -t hubjob -p err --no-pager | grep -oE "E[0-9]{4}" | head -n1 > ~/exam/error-code.txt; cat ~/exam/error-code.txt' },
    ],
  },
  {
    id: 'a-log500', domain: 'auto', src: 'Linux+ Troubleshooting · LPIC-1 103.2',
    title: { ar: 'كم مرة فشل الموقع؟', en: 'How often did the site fail?' },
    task: { ar: 'في سجل الويب `/srv/exam/logs/access.log`، كم طلبًا انتهى برمز الحالة `500`؟ اكتب العدد وحده في الملف `~/exam/errors500.txt`.\n\nانتبه: الرقم 500 قد يظهر في أماكن أخرى من السطر، مثل حجم الرد.', en: 'In `/srv/exam/logs/access.log`, how many requests ended with status `500`? Write the number alone into `~/exam/errors500.txt`.\n\nCareful: 500 can appear elsewhere in a line, like the response size.' },
    async check({ d, ctx }) {
      const t = ((await d.read('/home/ahmed/exam/errors500.txt')) || '').trim()
      if (t === String(ctx.n500)) return { ok: true }
      if (t) return { partial: { ar: 'العدد غير صحيح. رمز الحالة هو الحقل التاسع في السطر، فعدّ هذا الحقل وحده.', en: 'Wrong count. The status is the 9th field; count that field only.' } }
      return {}
    },
    hints: [
      { ar: 'انظر إلى شكل سطر واحد.', en: 'Look at one line.', cmd: 'head -n 3 /srv/exam/logs/access.log' },
      { ar: '`awk` يقسم السطر إلى حقول. رمز الحالة هو `$9`.', en: '`awk` splits fields; the status is `$9`.', cmd: "awk '{print $9}' /srv/exam/logs/access.log | sort | uniq -c" },
      { ar: 'عُدّ الأسطر التي حقلها التاسع 500 واحفظ العدد.', en: 'Count lines whose 9th field is 500 and save.', cmd: "awk '$9==500' /srv/exam/logs/access.log | wc -l > ~/exam/errors500.txt; cat ~/exam/errors500.txt" },
    ],
  },
  {
    id: 'a-script', domain: 'auto', src: 'LPIC-1 105.2 · Linux+ Automation',
    title: { ar: 'اكتب سكربت Bash', en: 'Write a Bash script' },
    task: { ar: 'اكتب سكربتًا قابلًا للتنفيذ في `~/exam/count.sh`:\n- يأخذ مسار مجلد كمعامل أول.\n- يطبع عدد الملفات العادية داخل هذا المجلد مباشرة (بدون المجلدات الفرعية ومحتواها)، رقمًا وحده.\n- إذا شُغّل بلا معامل: يطبع رسالة استخدام وينتهي برمز خروج `1`.\n\nالمنصة ستشغّل السكربت على مجلدات اختبار خاصة بها.', en: 'Write an executable script `~/exam/count.sh`:\n- takes a folder path as its first argument;\n- prints the number of regular files directly inside it (not sub-folders or their content), the number alone;\n- with no argument: prints a usage message and exits with code `1`.\n\nThe platform runs it on its own test folders.' },
    async check({ P, ctx, d }) {
      const s = d.stat('/home/ahmed/exam/count.sh')
      if (!s) return {}
      if (!(s.mode & 0o100)) return { partial: { ar: 'السكربت موجود لكنه غير قابل للتنفيذ.', en: 'The script exists but is not executable.' } }
      const ok = [one(P, 'count.t1') === String(ctx.t1), one(P, 'count.t2') === String(ctx.t2), one(P, 'count.noarg') === '1']
      if (ok.every(Boolean)) return { ok: true }
      return { partial: { ar: 'نتيجة اختبارات المنصة: ' + [`مجلد فيه ${ctx.t1} ملفات`, `مجلد فيه ${ctx.t2} ملفات ومجلد فرعي`, 'بلا معامل = رمز 1'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join('، '), en: 'Platform tests: ' + [`folder with ${ctx.t1} files`, `folder with ${ctx.t2} files + a sub-folder`, 'no argument = exit 1'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join(', ') } }
    },
    hints: [
      { ar: '`$1` هو المعامل الأول، و`[ -z "$1" ]` يفحص هل هو فارغ.', en: '`$1` is the first argument; `[ -z "$1" ]` tests if it is empty.', cmd: 'nano ~/exam/count.sh' },
      { ar: '`find DIR -maxdepth 1 -type f` يعطي الملفات المباشرة فقط، و`wc -l` يعدّها.', en: '`find DIR -maxdepth 1 -type f` lists direct files; `wc -l` counts.', cmd: 'find /etc -maxdepth 1 -type f | wc -l' },
      { ar: 'سكربت كامل، ثم اجعله قابلًا للتنفيذ وجرّبه.', en: 'A full script; make it executable and try it.', cmd: 'printf \'#!/bin/bash\\nif [ -z "$1" ]; then echo "usage: count.sh DIR" >&2; exit 1; fi\\nfind "$1" -maxdepth 1 -type f | wc -l\\n\' > ~/exam/count.sh && chmod +x ~/exam/count.sh && ~/exam/count.sh /etc' },
    ],
  },
  {
    id: 'a-git', domain: 'auto', src: 'LFCS Essential (Git) · Linux+',
    title: { ar: 'مستودع Git للموقع', en: 'A Git repository for the site' },
    task: { ar: 'بعد تثبيت `git` (مهمة «ثبّت Git من المستودع»):\n- أنشئ مستودعًا في `~/exam/site`.\n- أضف فيه ملف `index.html` واعمل commit رسالته `first release`.\n- أنشئ فرعًا اسمه `dev`.', en: 'After installing `git` (task "Install Git"):\n- create a repository in `~/exam/site`;\n- add `index.html` and commit it with the message `first release`;\n- create a branch `dev`.' },
    async check({ P, d }) {
      if (!d.exists('/home/ahmed/exam/site/.git')) return {}
      const msgs = one(P, 'git.msgs').split('|'), br = one(P, 'git.branches').split(/\s+/), files = one(P, 'git.files').split(/\s+/)
      const ok = [msgs.includes('first release') && files.includes('index.html'), br.includes('dev')]
      if (ok.every(Boolean)) return { ok: true }
      return { partial: { ar: 'تقدّم: ' + ['commit فيه index.html برسالة first release', 'الفرع dev'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join('، '), en: 'Progress: ' + ['commit with index.html, message first release', 'branch dev'].map((x, i) => (ok[i] ? '✓ ' : '✗ ') + x).join(', ') } }
    },
    hints: [
      { ar: 'Git يحتاج اسمك وبريدك قبل أول commit.', en: 'Git needs your name and email before the first commit.', cmd: 'git config --global user.name "Ahmed" && git config --global user.email "ahmed@example.com"' },
      { ar: '`git init`، ثم أنشئ الملف، ثم `git add` و`git commit -m`.', en: '`git init`, create the file, then `git add` and `git commit -m`.', cmd: 'mkdir -p ~/exam/site && cd ~/exam/site && git init && echo "<h1>Hub</h1>" > index.html && git add index.html && git commit -m "first release"' },
      { ar: 'أنشئ الفرع واعرض الفروع.', en: 'Create the branch and list branches.', cmd: 'cd ~/exam/site && git branch dev && git branch && git log --oneline' },
    ],
  },
]

export const taskById = id => TASKS.find(t => t.id === id)

/* ---------- staging ---------- */
const sh = s => "'" + String(s).replace(/'/g, "'\\''") + "'"

function files(ctx) {
  const staff = 'name,department,email\n' + ctx.staff.map(s => `${s.n},${s.d},${s.e}`).join('\n') + '\n'
  const conf = '# Hub map portal\n[database]\ndb_host=old-db.local\nport=5432\npool_size=20\n\n[replica]\nread_host=old-db.local\n\n[backup]\ntarget=backup@old-db.local:/srv/dumps\n'
  // access log: status in field 9; some 200 lines carry a 500-byte body to trap naive grep
  const ips = ['10.10.0.14', '10.10.0.27', '41.33.12.9', '196.218.4.77', '10.10.0.31']
  const paths = ['/', '/maps/cairo', '/api/layers', '/api/tiles/18/158322/108911.png', '/login', '/static/app.js']
  const L = []
  for (let i = 0; i < ctx.nOther; i++) L.push({ s: [200, 200, 200, 304, 404, 302][i % 6], b: i % 7 === 0 ? 500 : 900 + (i * 37) % 4000 })
  for (let i = 0; i < ctx.n500; i++) L.push({ s: 500, b: 312 })
  for (let i = L.length - 1; i > 0; i--) { const j = rnd(i + 1); [L[i], L[j]] = [L[j], L[i]] }
  const log = L.map((x, i) => `${ips[i % ips.length]} - - [15/Dec/2026:${String(8 + Math.floor(i / 12)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')} +0200] "GET ${paths[i % paths.length]} HTTP/1.1" ${x.s} ${x.b} "-" "Mozilla/5.0"`).join('\n') + '\n'
  const run = '#!/bin/bash\n# Hub app server (demo): writes a heartbeat every 5 seconds\nmkdir -p /var/lib/hubapp\nwhile true; do date +%s > /var/lib/hubapp/heartbeat; sleep 5; done\n'
  return [{ p: 'staff.csv', c: staff }, { p: 'app.conf', c: conf }, { p: 'access.log', c: log }, { p: 'run.sh', c: run }]
}

function setupScript(S, ctx) {
  const media = ctx.media.map(m => `mkdir -p /srv/exam/media/${m.dir}; head -c ${m.kb * 1024} /dev/zero > /srv/exam/media/${m.dir}/${m.f}`).join('\n')
  const arch = ctx.archive.map(m => { const dir = '/srv/exam/archive' + (m.dir ? '/' + m.dir : ''); return `mkdir -p ${dir}; head -c ${m.kb * 1024} /dev/zero > ${dir}/${m.f}` }).join('\n')
  const tdir = (n, k, sub) => `mkdir -p ${S}/${n}; for i in $(seq 1 ${k}); do echo $i > ${S}/${n}/f$i.txt; done${sub ? `; mkdir -p ${S}/${n}/sub; touch ${S}/${n}/sub/a ${S}/${n}/sub/b` : ''}`
  return `S=${S}
exec >${S}/setup.log 2>&1
sysctl -q vm.dirty_expire_centisecs=50 vm.dirty_writeback_centisecs=50
install -d -o ahmed -g ahmed /home/ahmed/exam
# essential commands
rm -rf /srv/exam; mkdir -p /srv/exam/logs /srv/exam/releases/v2.3 /srv/exam/releases/v2.4
${media}
${arch}
install -m 644 $S/staff.csv /srv/exam/staff.csv
install -m 644 $S/access.log /srv/exam/logs/access.log
echo v2.3 > /srv/exam/releases/v2.3/VERSION; echo v2.4 > /srv/exam/releases/v2.4/VERSION
install -d /etc/hubapp; install -m 644 $S/app.conf /etc/hubapp/app.conf
# users
for u in deploy intern exemployee backup gisops; do userdel -r $u >/dev/null 2>&1; done; groupdel webadmins >/dev/null 2>&1
useradd -m -s /bin/bash intern; useradd -m -s /bin/bash exemployee; echo 'exemployee:Welcome-2026' | chpasswd
useradd -m -s /bin/bash backup; useradd -m -s /bin/bash gisops; rm -f /etc/sudoers.d/backup*
getent group gisteam >/dev/null || groupadd gisteam; mkdir -p /srv/projects/gis; chown root:root /srv/projects/gis; chmod 755 /srv/projects/gis
# operations
install -d /opt/hubapp; install -m 755 $S/run.sh /opt/hubapp/run.sh
echo 'PermitRootLogin maybe' >> /etc/ssh/sshd_config; systemctl stop ssh
cp /bin/sleep /usr/local/bin/miner; (setsid /usr/local/bin/miner 999999 </dev/null >/dev/null 2>&1 & echo $! > $S/miner.pid)
printf '#!/bin/bash\\n# remove temporary tiles older than 7 days\\nfind /tmp -name "*.tile" -mtime +7 -delete\\n' > /usr/local/bin/cleanup.sh; chmod 755 /usr/local/bin/cleanup.sh
for i in 1 2 3; do logger -t hubjob -p user.info "nightly export step $i of 3 started"; done
logger -t hubjob -p user.err "ERROR code=${ctx.code} export failed: cannot open /srv/tiles/cache.db (disk quota)"
logger -t hubjob -p user.info "nightly export finished with errors"
# storage: new disks are loop devices backed by files
# the images live in RAM (tmpfs): a loop device over a 9p file races with heavy 9p I/O (apt) and corrupts the kernel
for n in 4 5 6 7; do losetup -d /dev/loop$n >/dev/null 2>&1; done
install -d -m 700 /var/lib/exam-disks; mountpoint -q /var/lib/exam-disks || mount -t tmpfs -o size=240M,mode=700 exam-disks /var/lib/exam-disks
truncate -s 32M /var/lib/exam-disks/d4.img; truncate -s 64M /var/lib/exam-disks/d5.img /var/lib/exam-disks/d6.img /var/lib/exam-disks/d7.img
for n in 4 5 6 7; do losetup /dev/loop$n /var/lib/exam-disks/d$n.img; done
# networking: the mystery service
(setsid perl -MIO::Socket::INET -e '$0="hubapi"; my $s=IO::Socket::INET->new(LocalPort=>${ctx.port},Listen=>5,ReuseAddr=>1) or die; while(my $c=$s->accept){print $c "HTTP/1.0 200 OK\\r\\n\\r\\nhubapi\\n"; close $c}' </dev/null >/dev/null 2>&1 &)
# automation: the platform's own test folders for count.sh
${tdir('t1', ctx.t1, false)}
${tdir('t2', ctx.t2, true)}
chmod 755 ${S}/t1 ${S}/t2
chmod 711 $S
(setsid bash $S/probe.sh </dev/null >/dev/null 2>&1 &)
sync
touch $S/done
`
}

/* The probe: a root loop that writes the live server state (things the disk alone can't show) every 3 s.
   Heavy items (user script, git, openssl, tar) run only when their files change. */
function probeScript(S) {
  return `#!/bin/bash
S=${S}
sig() { stat -c '%Y%s' "$@" 2>/dev/null | tr -d '\\n'; }
C1= C2= C3= C4=
while :; do
# never run next to apt/dpkg: on this emulated kernel the two together can freeze the machine
if pgrep -x 'apt|apt-get|dpkg|http|store|file' >/dev/null; then sleep 3; continue; fi
O=$S/p.tmp
{
echo "t=$(date +%s)"
for s in ssh hubapp; do echo "active.$s=$(systemctl is-active $s 2>/dev/null)"; echo "enabled.$s=$(systemctl is-enabled $s 2>/dev/null)"; done
mkdir -p /run/sshd 2>/dev/null
if sshd -t >/dev/null 2>&1; then echo sshd.ok=1; sshd -T 2>/dev/null | grep -E '^(port|permitrootlogin|passwordauthentication) ' | sed 's/ /=/;s/^/sshd./'; else echo sshd.ok=0; fi
ss -Hltn 2>/dev/null | awk '{print "listen="$4}'
echo "swappiness=$(cat /proc/sys/vm/swappiness)"
echo "swappiness.saved=$(cat /etc/sysctl.conf /etc/sysctl.d/*.conf 2>/dev/null | grep -E '^[[:space:]]*vm\\.swappiness[[:space:]]*=' | tail -n1 | sed 's/.*=[[:space:]]*//;s/[[:space:]]*$//')"
findmnt -rn -o TARGET,SOURCE,FSTYPE 2>/dev/null | awk '$1 ~ /^\\/(mnt|srv)\\// {print "mnt="$0}'
for n in 4 5; do echo "blk.loop$n=$(blkid -o export /dev/loop$n 2>/dev/null | tr '\\n' ' ')"; done
vgs --noheadings -o vg_name,pv_count 2>/dev/null | awk '{print "vg="$1","$2}'
lvs --noheadings --units m --nosuffix -o vg_name,lv_name,lv_size 2>/dev/null | awk '{print "lv="$1","$2","$3}'
swapon --noheadings --raw --show=NAME 2>/dev/null | sed 's/^/swap=/'
pgrep -x miner >/dev/null && echo miner=1 || echo miner=0
echo "hostname=$(hostname)"
echo "target=$(systemctl get-default 2>/dev/null)"
echo "tz=$(readlink -f /etc/localtime)"
echo "link.current=$(readlink /srv/exam/releases/current || echo -)"
getent hosts db.internal | awk '{print "dbip="$1; exit}'
echo "sudo.backup=$(sudo -n -l -U backup 2>/dev/null | sed -n '/may run/,$p' | grep -v 'may run' | tr -s ' ' | tr '\\n' ';')"
crontab -l -u ahmed 2>/dev/null | grep -vE '^[[:space:]]*(#|$)' | sed 's/^/cron=/'
echo "dpkg.git=$(dpkg-query -W -f='\${Status}' git 2>/dev/null)"
echo "env=$(su - gisops -c 'printf %s "$HUB_ENV"' 2>/dev/null)"
echo "env.ahmed=$(su - ahmed -c 'printf %s "$HUB_ENV"' 2>/dev/null)"
X=$(sig /home/ahmed/exam/etc-backup.tar.gz); if [ "$X" != "$C1" ]; then C1=$X; R1="tar=$(tar -tzf /home/ahmed/exam/etc-backup.tar.gz 2>/dev/null | grep -c 'etc/ssh/sshd_config$')"; fi; echo "$R1"
X=$(sig /home/ahmed/exam/count.sh); if [ "$X" != "$C2" ]; then C2=$X; R2=
  if [ -x /home/ahmed/exam/count.sh ]; then
    R2="count.t1=$(runuser -u ahmed -- timeout 5 /home/ahmed/exam/count.sh $S/t1 2>/dev/null </dev/null | tr -d ' \\n')
count.t2=$(runuser -u ahmed -- timeout 5 /home/ahmed/exam/count.sh $S/t2 2>/dev/null </dev/null | tr -d ' \\n')
count.noarg=$(runuser -u ahmed -- timeout 5 /home/ahmed/exam/count.sh </dev/null >/dev/null 2>&1; echo $?)"
  fi; fi; echo "$R2"
G=/home/ahmed/exam/site/.git
X=$(sig $G/HEAD $G/index $G/refs/heads $G/packed-refs); if [ "$X" != "$C3" ]; then C3=$X; R3=
  if [ -d $G ] && command -v git >/dev/null; then
    R3="git.msgs=$(runuser -u ahmed -- git -C /home/ahmed/exam/site log --all --format=%s 2>/dev/null | tr '\\n' '|')
git.branches=$(runuser -u ahmed -- git -C /home/ahmed/exam/site branch --format='%(refname:short)' 2>/dev/null | tr '\\n' ' ')
git.files=$(runuser -u ahmed -- git -C /home/ahmed/exam/site log --all --name-only --format= 2>/dev/null | sort -u | tr '\\n' ' ')"
  fi; fi; echo "$R3"
T=/home/ahmed/exam/tls
X=$(sig $T/hub.crt $T/hub.key); if [ "$X" != "$C4" ]; then C4=$X; R4=
  if [ -f $T/hub.crt ]; then
    M=0; [ -f $T/hub.key ] && [ "$(openssl x509 -in $T/hub.crt -noout -pubkey 2>/dev/null)" = "$(openssl pkey -in $T/hub.key -pubout 2>/dev/null)" ] && M=1
    Y=0; openssl x509 -in $T/hub.crt -noout -checkend 31363200 >/dev/null 2>&1 && Y=1
    R4="tls.subj=$(openssl x509 -in $T/hub.crt -noout -subject -nameopt RFC2253 2>/dev/null)
tls.year=$Y
tls.match=$M"
  fi; fi; echo "$R4"
echo end=1
} > $O 2>/dev/null
mv -f $O $S/probe.txt
sleep 4
done
`
}

/** Write the exam's files into a fresh hidden folder and return the hidden command that prepares the server. */
export function stageExam(fs, ctx) {
  const n = 'hub-exam-' + Date.now().toString(36)
  const tmp = fs.SearchPath('/var/tmp')
  const dir = fs.CreateDirectory('.' + n, tmp.id)
  fs.inodes[dir].mode = (fs.inodes[dir].mode & ~0o7777) | 0o777
  const put = (name, text, mode = 0o644) => { const data = enc.encode(text); const id = fs.CreateFile(name, dir); fs.inodes[id].size = data.length; fs.set_data(id, data); fs.inodes[id].mode = (fs.inodes[id].mode & ~0o7777) | mode }
  const S = '/var/tmp/.' + n
  for (const f of files(ctx)) put(f.p, f.c)
  put('probe.sh', probeScript(S), 0o755)
  put('setup.sh', setupScript(S, ctx), 0o755)
  return { dir: S, cmd: ` sudo bash ${S}/setup.sh >/dev/null 2>&1; clear` }
}
export const stageReady = (fs, st) => fs.SearchPath(st.dir + '/done').id >= 0

/** Read the probe file into { key: [values] }. */
export async function readProbe(fs, dir) {
  const t = await disk(fs).read(dir + '/probe.txt')
  if (!t) return null
  const P = {}
  for (const l of t.split('\n')) { const i = l.indexOf('='); if (i > 0) (P[l.slice(0, i)] ||= []).push(l.slice(i + 1)) }
  return P.end ? P : null // a file caught before the kernel wrote it all back
}

/** Grade every task once. `run` = { dir, minerPid }. Returns { [taskId]: result }. */
export async function gradeAll(fs, run, ctx) {
  const d = disk(fs)
  if (!run.minerPid) run.minerPid = ((await d.read(run.dir + '/miner.pid')) || '').trim()
  const P = (await readProbe(fs, run.dir)) || run.lastProbe || {}
  run.lastProbe = P
  const out = {}
  for (const t of TASKS) { try { out[t.id] = await t.check({ d, P, ctx, run }) } catch (e) { out[t.id] = {} } }
  return { res: out, probeAt: +(P.t?.[0] || 0) }
}

/** Score: every task counts the same; each hint taken BEFORE solving takes a quarter of that task (solved[id].h).
    Domain scores feed the certificate. */
export function score(solved, hints = {}) {
  const credit = id => (solved[id] ? Math.max(0.25, 1 - EXAM.hintCost * (solved[id].h ?? hints[id] ?? 0)) : 0)
  const total = TASKS.reduce((a, t) => a + credit(t.id), 0)
  const pct = Math.round((total / TASKS.length) * 100)
  const dom = DOMAINS.map(D => { const L = TASKS.filter(t => t.domain === D.id); const s = L.reduce((a, t) => a + credit(t.id), 0); return { ...D, n: L.length, solved: L.filter(t => solved[t.id]).length, pct: Math.round((s / L.length) * 100) } })
  return { pct, pass: pct >= EXAM.pass, dom, solved: TASKS.filter(t => solved[t.id]).length }
}
