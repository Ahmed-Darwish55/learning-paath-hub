/* "Fix the server" on the REAL Ubuntu (v86, src/lib/realLinux.js).
   Same idea as src/lib/missions.js, but every fault is made on the real machine and every check reads the real disk:
   - stage: the platform writes the mission's files into a fresh folder of the machine's disk (/var/tmp/.hub-N/);
   - setup: a short bash script (run once with sudo, hidden behind the "preparing" card) breaks the server for real;
   - check: after each command (and every few seconds) the platform reads the disk itself through 9p:
     file modes, owners, /etc/group, the apache files... so any correct fix counts, whatever the command.
   Notes (measured in node, see scripts/linux/README.md):
   - the root disk is 9p with cache=loose, so file CONTENTS reach the disk with the kernel's writeback delay.
     setup sets vm.dirty_*_centisecs=50, so a write is readable from here within ~0.5 s. Modes/renames are immediate.
   - /run is tmpfs (not on 9p), so "is apache running" is proven by its access log: curl writes a GET line there. */

const enc = new TextEncoder(), dec = new TextDecoder()
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = n => String(n).padStart(2, '0')
const stamp = d => `${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, ' ')} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
export const ATTACKER = '185.220.101.47'

/** Small read helpers over the machine's 9p file system. */
export function disk(fs) {
  const node = p => { const s = fs.SearchPath(p); return s.id < 0 ? null : fs.inodes[s.id] }
  return {
    stat(p) { const n = node(p); return n && { mode: n.mode & 0o7777, uid: n.uid, gid: n.gid, size: n.size, dir: (n.mode & 0o170000) === 0o040000 } },
    exists: p => !!node(p),
    async read(p) { try { const d = await fs.read_file(p); return d ? dec.decode(d) : null } catch { return null } },
    clock() { // the machine's "now" (the saved state has its own date)
      const t = ['/home/ahmed/.bash_history', '/var/log/auth.log', '/home/ahmed/.cache', '/var/log/wtmp'].map(p => node(p)?.mtime || 0)
      return Math.max(...t) || Math.floor(Date.now() / 1000)
    },
  }
}

const LOGLINE = 'DEBUG {t} tiles: cache miss z=18 x=158322 y=108911 layer=parcels render=212ms\n'

export const REAL_MISSIONS = [
  {
    id: 'r-web', level: 1, icon: 'apache', par: 360, real: true,
    title: { ar: 'جهّز خادم بوابة الخرائط', en: 'Set up the map portal server' },
    from: { ar: 'كريم · مدير التسليم', en: 'Karim · Delivery manager' },
    ticket: { ar: 'هذا خادم جديد للعميل. نحتاج خادم الويب `apache2` مثبّتًا، ويعمل تلقائيًا بعد كل إعادة تشغيل، وأن تتأكد بنفسك أن الصفحة تفتح من داخل الخادم. الحزم متاحة من المستودع المحلي.', en: 'This is a new server for the client. We need the `apache2` web server installed, starting after every reboot, and you must confirm yourself that the page opens from inside the server. Packages come from the local repository.' },
    note: { ar: 'التثبيت على Ubuntu الحقيقي يستغرق نحو دقيقتين.', en: 'Installing on the real Ubuntu takes about two minutes.' },
    script: '',
    async check(d) {
      const inst = d.exists('/usr/sbin/apache2'), en = d.exists('/etc/systemd/system/multi-user.target.wants/apache2.service')
      const log = inst ? (await d.read('/var/log/apache2/access.log')) || '' : ''
      const tested = /"GET \/ HTTP\/1\.[01]" 200/.test(log)
      if (inst && en && tested) return { solved: true }
      if (inst && en) return { partial: { ar: 'الخادم مثبّت ومفعّل. بقي أن تتأكد بنفسك أن الصفحة تفتح: اطلبها من داخل الخادم.', en: 'Installed and enabled. Now confirm the page opens: request it from inside the server.' } }
      if (inst) return { partial: { ar: 'الخادم مثبّت. تأكد أنه مفعّل ليعمل بعد إعادة التشغيل.', en: 'Installed. Make sure it is enabled to start after a reboot.' } }
      return {}
    },
    hints: [
      { ar: 'اسأل systemd: هل توجد خدمة اسمها apache2 أصلًا؟', en: 'Ask systemd: is there an apache2 service at all?', cmd: 'systemctl status apache2 --no-pager' },
      { ar: '«could not be found» تعني أن الحزمة غير مثبّتة. ثبّتها (تستغرق نحو دقيقتين).', en: '"could not be found" means the package is not installed. Install it (about two minutes).', cmd: 'sudo apt install -y apache2' },
      { ar: 'تأكد أنها مفعّلة، ثم اطلب الصفحة بنفسك.', en: 'Check it is enabled, then request the page yourself.', cmd: 'systemctl is-enabled apache2 && curl -s http://localhost | head -n 5' },
    ],
    learned: { ar: ['`apt install` يثبّت الحزمة ويشغّل خدمتها على Ubuntu.', '`systemctl is-enabled` يخبرك هل ستعمل بعد إعادة التشغيل.', 'كل طلب يُسجَّل في `/var/log/apache2/access.log`.'], en: ['`apt install` installs the package and starts its service on Ubuntu.', '`systemctl is-enabled` tells you if it starts after a reboot.', 'Every request is logged in `/var/log/apache2/access.log`.'] },
  },
  {
    id: 'r-backup', level: 1, icon: 'cron', par: 180, real: true,
    title: { ar: 'النسخ الاحتياطي لا يعمل', en: 'The backup never runs' },
    from: { ar: 'كريم · مدير التسليم', en: 'Karim · Delivery manager' },
    ticket: { ar: 'أعددنا سكربت النسخ الاحتياطي `/opt/backup.sh` الأسبوع الماضي، ولم تُنشأ أي نسخة منذ ذلك اليوم. أرجو أن تجعله يعمل وأن تشغّله مرة الآن.', en: 'We set up `/opt/backup.sh` last week and no backup has been made since. Please make it work and run it once now.' },
    files: () => [{ p: 'backup.sh', c: '#!/bin/bash\n# nightly backup of the home folder\ntar -czf /srv/backup/home.tar.gz -C /home ahmed 2>/dev/null\necho "Backup done: /srv/backup/home.tar.gz"\n' }],
    script: 'install -o ahmed -g ahmed -m 644 "$S/backup.sh" /opt/backup.sh\nrm -rf /srv/backup; install -d -o ahmed -g ahmed /srv/backup',
    async check(d) {
      const s = d.stat('/opt/backup.sh'), x = !!s && (s.mode & 0o100) !== 0, out = d.stat('/srv/backup/home.tar.gz')
      if (x && out && out.size > 0) return { solved: true }
      if (x) return { partial: { ar: 'أصبح السكربت قابلًا للتنفيذ. بقي أن تشغّله مرة لتُنشأ النسخة.', en: 'The script is executable now. Run it once to make the backup.' } }
      return {}
    },
    hints: [
      { ar: 'جرّب تشغيل السكربت بنفسك وانظر إلى الرسالة.', en: 'Try running the script yourself and read the message.', cmd: '/opt/backup.sh' },
      { ar: '«Permission denied» مع سكربت تعني غالبًا أنه غير قابل للتنفيذ. انظر إلى صلاحياته.', en: '"Permission denied" on a script usually means it is not executable. Check its permissions.', cmd: 'ls -l /opt/backup.sh' },
      { ar: 'أضف صلاحية التنفيذ ثم شغّله، وتأكد من وجود النسخة.', en: 'Add the execute bit, run it, and check the backup exists.', cmd: 'chmod +x /opt/backup.sh && /opt/backup.sh && ls -lh /srv/backup' },
    ],
    learned: { ar: ['السكربت يحتاج الحرف `x` في صلاحياته ليعمل.', '`chmod +x` يضيف التنفيذ دون تغيير الباقي.', 'جرّب دائمًا تشغيل السكربت يدويًا قبل جدولته.'], en: ['A script needs the `x` bit to run.', '`chmod +x` adds execute without touching the rest.', 'Always run a script by hand before scheduling it.'] },
  },
  {
    id: 'r-admin', level: 2, icon: 'group', par: 180, real: true,
    title: { ar: 'الموظفة الجديدة لا تملك صلاحيات الإدارة', en: 'The new engineer has no admin rights' },
    from: { ar: 'سارة · فريق التسليم', en: 'Sara · Delivery team' },
    ticket: { ar: 'أنشأتم لي حسابًا باسم `sara` على الخادم، لكن كل أمر بـ `sudo` يرفض ويقول إنني لست في ملف sudoers. أحتاج صلاحيات الإدارة اليوم، ولا أريد أن أخسر مجموعة فريق `gis`.', en: 'You created my account `sara`, but every `sudo` command says I am not in the sudoers file. I need admin rights today, and I must keep my `gis` team group.' },
    script: 'getent group gis >/dev/null || groupadd gis\nid sara >/dev/null 2>&1 || useradd -m -s /bin/bash sara\ngpasswd -d sara sudo >/dev/null 2>&1 || true\nusermod -G gis sara',
    async check(d) {
      const g = (await d.read('/etc/group')) || ''
      const mem = name => (g.split('\n').find(l => l.startsWith(name + ':')) || '').split(':')[3]?.split(',') || []
      const sudo = mem('sudo').includes('sara'), gis = mem('gis').includes('sara')
      if (sudo && gis) return { solved: true }
      if (sudo && !gis) return { warn: { ar: 'أصبحت سارة في `sudo`، لكنها خرجت من مجموعة `gis`: استخدمتَ `-G` بدون `-a`. أعدها إلى `gis`.', en: 'sara is in `sudo` now but lost the `gis` group: `-G` without `-a`. Put her back in `gis`.' } }
      return {}
    },
    hints: [
      { ar: 'اعرف إلى أي مجموعات تنتمي سارة الآن.', en: 'See which groups sara is in now.', cmd: 'groups sara' },
      { ar: 'على Ubuntu، من يدير الخادم هو عضو في مجموعة `sudo`. قارن بحسابك.', en: 'On Ubuntu, admins are in the `sudo` group. Compare with your account.', cmd: 'groups ahmed' },
      { ar: 'أضفها إلى المجموعة مع الحفاظ على مجموعاتها الحالية (`-aG`).', en: 'Add her and keep her current groups (`-aG`).', cmd: 'sudo usermod -aG sudo sara && groups sara' },
    ],
    learned: { ar: ['صلاحيات الإدارة على Ubuntu تأتي من مجموعة `sudo`.', '`-aG` تضيف دون أن تمحو المجموعات القديمة.', 'المجموعات تُحفظ في الملف `/etc/group`.'], en: ['Admin rights on Ubuntu come from the `sudo` group.', '`-aG` adds without wiping the old groups.', 'Groups live in `/etc/group`.'] },
  },
  {
    id: 'r-logs', level: 2, icon: 'disk', par: 240, real: true,
    title: { ar: 'مجلد السجلات يكبر بسرعة', en: 'The log folder keeps growing' },
    from: { ar: 'منى · قواعد البيانات', en: 'Mona · Databases' },
    ticket: { ar: 'نظام المراقبة أطلق إنذارًا: مجلد `/var/log` زاد عشرات الميغابايت خلال ساعة. اعثر على الملف السبب وأفرغه، ولا تحذف `app.log` لأن الفريق يحتاجه.', en: 'Monitoring alarm: `/var/log` grew by tens of megabytes in an hour. Find the file behind it and empty it, but do not delete `app.log`: the team needs it.' },
    files(now) {
      const t = new Date(now * 1000)
      const line = LOGLINE.replace('{t}', t.toISOString().slice(0, 19).replace('T', ' '))
      const big = new Uint8Array(24 * 1024 * 1024), one = enc.encode(line)
      for (let i = 0; i + one.length <= big.length; i += one.length) big.set(one, i)
      return [{ p: 'debug.log', b: big }, { p: 'app.log', c: `INFO ${stamp(t)} portal service started\nINFO ${stamp(t)} 3 layers published\n` }]
    },
    script: 'rm -rf /var/log/app; install -d /var/log/app\nmv "$S/debug.log" /var/log/app/debug.log; mv "$S/app.log" /var/log/app/app.log\nchown root:adm /var/log/app/*.log; chmod 640 /var/log/app/*.log',
    async check(d) {
      if (!d.exists('/var/log/app/app.log')) return { broke: true }
      const s = d.stat('/var/log/app/debug.log')
      if (!s || s.size < 1024 * 1024) return { solved: true }
      return {}
    },
    hints: [
      { ar: 'ابدأ بقياس حجم كل شيء داخل `/var/log`.', en: 'Start by measuring everything inside `/var/log`.', cmd: 'sudo du -sh /var/log/*' },
      { ar: 'المجلد `app` هو الأكبر. انظر إلى ملفاته بأحجام مفهومة.', en: 'The `app` folder is the biggest. List its files with readable sizes.', cmd: 'sudo ls -lh /var/log/app' },
      { ar: 'أفرغ ملف التصحيح دون حذفه (البرنامج ما زال يكتب فيه)، واترك `app.log`.', en: 'Empty the debug log without deleting it (the program still writes to it), and keep `app.log`.', cmd: 'sudo truncate -s 0 /var/log/app/debug.log' },
    ],
    learned: { ar: ['`du -sh` يقيس حجم المجلدات والملفات.', '`truncate -s 0` يفرغ الملف ويبقيه مكانه.', 'حذف ملف سجل مفتوح لا يحرّر المساحة حتى يتوقف البرنامج.'], en: ['`du -sh` measures folders and files.', '`truncate -s 0` empties a file and keeps it.', 'Deleting an open log file frees nothing until the program stops.'] },
  },
  {
    id: 'r-key', level: 2, icon: 'key', par: 150, real: true,
    title: { ar: 'مفتاح الخدمة مكشوف للجميع', en: 'The service key is open to everyone' },
    from: { ar: 'عمر · أمن المعلومات', en: 'Omar · Security' },
    ticket: { ar: 'فحص الأمان الأسبوعي وجد أن مفتاح خدمة الخرائط في `~/keys/api.key` يقرؤه ويعدّله أي مستخدم على الخادم. اجعله لك وحدك، ولا تحذفه.', en: 'The weekly security scan found that the map service key in `~/keys/api.key` can be read and changed by any user on the server. Make it yours only, and do not delete it.' },
    files: () => [{ p: 'api.key', c: 'MAPS_API_KEY=demo-7f3a9c41e2b84d0f9a6c\n' }],
    script: 'install -d -o ahmed -g ahmed -m 755 /home/ahmed/keys\ninstall -o ahmed -g ahmed -m 666 "$S/api.key" /home/ahmed/keys/api.key',
    async check(d) {
      const s = d.stat('/home/ahmed/keys/api.key')
      if (!s) return { broke: true }
      if ((s.mode & 0o077) === 0 && s.uid === 1000) return { solved: true }
      if ((s.mode & 0o002) === 0) return { partial: { ar: 'لم يعد الآخرون يعدّلونه، لكنهم ما زالوا يقرؤونه. المفتاح سرّ: اقطع القراءة أيضًا.', en: 'Others can no longer change it, but can still read it. A key is a secret: remove read too.' } }
      return {}
    },
    hints: [
      { ar: 'انظر إلى صلاحيات الملف ومالكه.', en: 'Look at the file permissions and owner.', cmd: 'ls -l ~/keys/api.key' },
      { ar: '`rw-rw-rw-` = الجميع يقرأ ويكتب. السرّ يحتاج المالك فقط.', en: '`rw-rw-rw-` = everyone reads and writes. A secret needs the owner only.', cmd: 'stat -c "%A %U" ~/keys/api.key' },
      { ar: 'اجعل القراءة والكتابة للمالك وحده.', en: 'Give read and write to the owner only.', cmd: 'chmod 600 ~/keys/api.key && ls -l ~/keys' },
    ],
    learned: { ar: ['`600` = المالك يقرأ ويكتب، ولا أحد غيره.', 'ملفات المفاتيح وكلمات المرور لا تكون أبدًا `666` أو `644`.', '`stat -c "%A %U"` يعرض الصلاحيات والمالك بسرعة.'], en: ['`600` = owner reads and writes, nobody else.', 'Key and password files are never `666` or `644`.', '`stat -c "%A %U"` shows permissions and owner fast.'] },
  },
  {
    id: 'r-attack', level: 3, icon: 'shield', par: 300, real: true,
    title: { ar: 'من يحاول اقتحام الخادم؟', en: 'Who is trying to break in?' },
    from: { ar: 'عمر · أمن المعلومات', en: 'Omar · Security' },
    ticket: { ar: 'وصلنا تنبيه بمحاولات دخول فاشلة كثيرة عبر SSH. اقرأ `/var/log/auth.log`، واعرف عنوان IP صاحب أكثر المحاولات الفاشلة، واكتبه وحده في الملف `~/blocked.txt` لنحظره.', en: 'We got an alert about many failed SSH logins. Read `/var/log/auth.log`, find the IP with the most failed attempts, and write it alone in `~/blocked.txt` so we can block it.' },
    files(now) {
      let t = now - 25 * 60, port = 41022, pid = 2900, s = ''
      for (let i = 0; i < 42; i++) {
        t += 11 + (i % 5) * 3; pid++; port += 37
        const u = ['root', 'admin', 'postgres', 'ubuntu', 'oracle', 'git'][i % 6]
        const d = stamp(new Date(t * 1000))
        s += u === 'root'
          ? `${d} testserv sshd[${pid}]: Failed password for root from ${ATTACKER} port ${port} ssh2\n`
          : `${d} testserv sshd[${pid}]: Invalid user ${u} from ${ATTACKER} port ${port}\n${d} testserv sshd[${pid}]: Failed password for invalid user ${u} from ${ATTACKER} port ${port} ssh2\n`
      }
      return [{ p: 'burst', c: s }]
    },
    script: 'grep -q "' + ATTACKER + '" /var/log/auth.log || cat "$S/burst" >> /var/log/auth.log\nrm -f /home/ahmed/blocked.txt',
    async check(d) {
      const t = (await d.read('/home/ahmed/blocked.txt')) || ''
      if (t.trim() === ATTACKER) return { solved: true }
      if (t.includes(ATTACKER)) return { partial: { ar: 'العنوان الصحيح موجود في الملف، لكن معه كلام آخر. اكتب العنوان وحده.', en: 'The right IP is in the file, with other text. Write the IP alone.' } }
      if (t.trim()) return { partial: { ar: 'كتبتَ عنوانًا، لكنه ليس صاحب أكثر المحاولات. عُدّ المحاولات لكل عنوان.', en: 'You wrote an IP, but not the one with the most attempts. Count attempts per IP.' } }
      return {}
    },
    hints: [
      { ar: 'ابحث عن سطور كلمات المرور الخاطئة فقط.', en: 'Search only the failed password lines.', cmd: 'grep "Failed password" /var/log/auth.log | tail -n 5' },
      { ar: 'العنوان يأتي بعد كلمة from. استخرجه من كل سطر، ثم عُدّ كل عنوان.', en: 'The IP comes after "from". Pull it from each line, then count each IP.', cmd: 'grep "Failed password" /var/log/auth.log | grep -oE "from [0-9.]+" | sort | uniq -c | sort -rn | head -n 3' },
      { ar: 'اكتب العنوان الأول في القائمة وحده في الملف.', en: 'Write the top IP alone in the file.', cmd: 'grep "Failed password" /var/log/auth.log | grep -oE "[0-9]+(\\.[0-9]+){3}" | sort | uniq -c | sort -rn | head -n 1 | awk \'{print $2}\' > ~/blocked.txt; cat ~/blocked.txt' },
    ],
    learned: { ar: ['`grep -oE` يستخرج النص المطابق فقط.', '`sort | uniq -c | sort -rn` = عدّ ثم ترتيب من الأكثر.', 'محاولات SSH الفاشلة تُسجَّل في `/var/log/auth.log`.'], en: ['`grep -oE` pulls out only the matching text.', '`sort | uniq -c | sort -rn` = count, then rank.', 'Failed SSH logins are logged in `/var/log/auth.log`.'] },
  },
]

/** Write the mission's files into a fresh folder on the machine and return the one-line command that breaks the server. */
export function stageMission(fs, m) {
  const d = disk(fs)
  const n = 'hub-' + m.id + '-' + Date.now().toString(36)
  const tmp = fs.SearchPath('/var/tmp')
  const dir = fs.CreateDirectory('.' + n, tmp.id)
  fs.inodes[dir].mode = (fs.inodes[dir].mode & ~0o7777) | 0o777
  const put = (name, data) => { const id = fs.CreateFile(name, dir); fs.inodes[id].size = data.length; fs.set_data(id, data); fs.inodes[id].mode = (fs.inodes[id].mode & ~0o7777) | 0o644 }
  for (const f of (m.files ? m.files(d.clock()) : [])) put(f.p, f.b || enc.encode(f.c))
  const S = '/var/tmp/.' + n
  put('setup.sh', enc.encode(`S=${S}\nsysctl -q vm.dirty_expire_centisecs=50 vm.dirty_writeback_centisecs=50\n${m.script}\nsync\ntouch $S/done\n`))
  return { dir: S, cmd: ` sudo bash ${S}/setup.sh >/dev/null 2>&1; clear` }
}
export const stageDone = (fs, st) => fs.SearchPath(st.dir + '/done').id >= 0
export const realMission = id => REAL_MISSIONS.find(m => m.id === id)
