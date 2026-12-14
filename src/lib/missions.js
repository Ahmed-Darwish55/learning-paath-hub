/* "Fix the server" missions (أصلح الخادم).
   Darwish breaks one thing on a fresh copy of the lab machine (src/lib/lab.js), a colleague files a ticket,
   and the learner troubleshoots with real commands. After every command the platform checks the MACHINE itself
   (not the words typed), so any correct fix counts. Hints cost points; the score and stars are kept per mission.
   The learner's own saved terminal machine is never touched: each mission runs on its own machine. */
import { makeVM, check, run } from './lab.js'

const page = '<!DOCTYPE html>\n<html><head><title>Field Portal</title></head>\n<body><h1>Field Portal</h1><p>Map services: OK</p></body></html>\n'
const F = (owner, mode, content, extra = {}) => ({ t: 'f', owner, group: owner, mode, content, mtime: new Date().toISOString(), ...extra })
const D = (owner, mode = 0o755) => ({ t: 'd', owner, group: owner, mode, mtime: new Date().toISOString() })

export const MISSIONS = [
  {
    id: 'web-down', level: 1, icon: 'apache', par: 120,
    title: { ar: 'بوابة الخرائط لا تفتح', en: 'The map portal is down' },
    from: { ar: 'سارة · فريق التسليم', en: 'Sara · Delivery team' },
    ticket: { ar: 'العميل يتصل الآن: صفحة بوابة الخرائط لا تفتح إطلاقًا. أُعيد تشغيل الخادم صباح اليوم. أرجو المساعدة بسرعة.', en: 'The client is calling: the map portal does not open at all. The server was rebooted this morning. Please help fast.' },
    setup(vm) {
      vm.pkgs.apache2 = '2.4.52'
      vm.services.apache2 = { active: false, enabled: false }
      vm.fs['/var/www/html'] = D('root'); vm.fs['/var/www/html/index.html'] = F('root', 0o644, page)
    },
    goal: { type: 'svc', svc: 'apache2', active: true, enabled: true },
    // a partial win the coach can praise: running but will die on the next reboot
    partial: { when: { type: 'svc', svc: 'apache2', active: true, enabled: false }, ar: 'الموقع يعمل الآن. لكن انتبه: لم يُفعَّل التشغيل التلقائي، فسيتوقف مع إعادة التشغيل القادمة.', en: 'The site is up. But auto-start is still off, so it will stop on the next reboot.' },
    hints: [
      { ar: 'جرّب أن تطلب الصفحة بنفسك من الخادم: ماذا يقول الرد؟', en: 'Request the page yourself from the server: what does it say?', cmd: 'curl http://localhost' },
      { ar: '«Connection refused» تعني أن خادم الويب نفسه لا يعمل. اسأل systemd عن حالته.', en: '"Connection refused" means the web server itself is not running. Ask systemd about it.', cmd: 'systemctl status apache2' },
      { ar: 'شغّل الخدمة الآن، وفعّلها لتعمل تلقائيًا بعد كل إعادة تشغيل.', en: 'Start the service now, and enable it so it starts after every reboot.', cmd: 'sudo systemctl start apache2 && sudo systemctl enable apache2' },
    ],
    learned: { ar: ['`curl http://localhost` يختبر الموقع من داخل الخادم.', '`Connection refused` = لا توجد خدمة تستمع على المنفذ.', '`start` يشغّل الآن، و`enable` يشغّل بعد كل إعادة تشغيل.'], en: ['`curl http://localhost` tests the site from inside the server.', '`Connection refused` = nothing is listening on the port.', '`start` runs it now, `enable` runs it after every reboot.'] },
  },
  {
    id: 'web-403', level: 1, icon: 'permissions', par: 150,
    title: { ar: 'الصفحة تظهر «Forbidden»', en: 'The page says "Forbidden"' },
    from: { ar: 'عمر · فريق الويب', en: 'Omar · Web team' },
    ticket: { ar: 'رفعتُ نسخة جديدة من صفحة البوابة قبل قليل، والآن يظهر للجميع 403 Forbidden. الخدمة تعمل، فما المشكلة؟', en: 'I just uploaded a new version of the portal page and now everyone gets 403 Forbidden. The service is running, so what is wrong?' },
    setup(vm) {
      vm.pkgs.apache2 = '2.4.52'
      vm.services.apache2 = { active: true, enabled: true }
      vm.fs['/var/www/html'] = D('root'); vm.fs['/var/www/html/index.html'] = F('root', 0o600, page)
    },
    goal: { type: 'readable', path: '/var/www/html/index.html', by: 'www-data' },
    hints: [
      { ar: 'اطلب الصفحة وتأكد من الخطأ بنفسك.', en: 'Request the page and see the error yourself.', cmd: 'curl http://localhost' },
      { ar: 'الخطأ 403 يعني أن الخادم لا يملك إذن القراءة. انظر إلى صلاحيات الملف.', en: '403 means the web server may not read the file. Look at the file permissions.', cmd: 'ls -l /var/www/html' },
      { ar: '`rw-------` تعني أن المالك وحده يقرأ. امنح الآخرين القراءة فقط.', en: '`rw-------` means only the owner can read. Give others read only.', cmd: 'sudo chmod 644 /var/www/html/index.html' },
    ],
    learned: { ar: ['خادم الويب يعمل باسم المستخدم `www-data`.', '`644` = المالك يكتب، والجميع يقرأ.', 'لا تستخدم `777` أبدًا لحل مشكلة قراءة.'], en: ['The web server runs as `www-data`.', '`644` = owner writes, everyone reads.', 'Never use `777` to fix a read problem.'] },
    warnIf: { when: { type: 'mode', path: '/var/www/html/index.html', mode: '777' }, ar: 'نجح الحل، لكن `777` تسمح لأي أحد بتعديل الصفحة. الأصح `644`.', en: 'It works, but `777` lets anyone change the page. `644` is right.' },
  },
  {
    id: 'disk-full', level: 2, icon: 'disk', par: 240,
    title: { ar: 'لا يمكن حفظ أي ملف', en: 'Nothing can be saved' },
    from: { ar: 'منى · قواعد البيانات', en: 'Mona · Databases' },
    ticket: { ar: 'التطبيق يتوقف كلما حاول حفظ تقرير، والرسالة تقول: No space left on device. لم نرفع أي بيانات كبيرة هذا الأسبوع.', en: 'The app stops whenever it saves a report: "No space left on device". We did not upload any big data this week.' },
    setup(vm) {
      vm.fs['/var/log/app'] = D('root')
      vm.fs['/var/log/app/debug.log'] = F('root', 0o644, 'DEBUG 2026-12-14 03:00:01 tile cache miss z=18 x=158322 y=108911\n'.repeat(3), { size: 32.1e9 })
      vm.fs['/var/log/app/app.log'] = F('root', 0o644, 'INFO service started\n')
    },
    goal: { type: 'diskBelow', pct: 85 },
    keep: { type: 'file', path: '/var/log/app/app.log' },
    hints: [
      { ar: 'ابدأ بمعرفة امتلاء القرص بصيغة مفهومة.', en: 'First see how full the disk is, in human units.', cmd: 'df -h' },
      { ar: 'القرص ممتلئ 100%. ابحث عن المجلد الأكبر داخل `/var/log`.', en: 'The disk is 100% full. Find the biggest folder inside `/var/log`.', cmd: 'du -h --max-depth=1 /var/log' },
      { ar: 'ملف سجل تصحيح واحد حجمه 32G. احذفه هو فقط، واترك `app.log`.', en: 'One debug log is 32G. Delete just that file and keep `app.log`.', cmd: 'sudo rm /var/log/app/debug.log' },
    ],
    learned: { ar: ['`df -h` يعرض امتلاء الأقراص.', '`du -h --max-depth=1` يكشف المجلد الأكبر.', 'سجلات التصحيح المنسية من أشهر أسباب امتلاء الخوادم.'], en: ['`df -h` shows how full disks are.', '`du -h --max-depth=1` finds the biggest folder.', 'Forgotten debug logs are a classic cause of full servers.'] },
  },
  {
    id: 'backup', level: 2, icon: 'cron', par: 180,
    title: { ar: 'النسخ الاحتياطي لا يعمل', en: 'The backup never runs' },
    from: { ar: 'كريم · مدير التسليم', en: 'Karim · Delivery manager' },
    ticket: { ar: 'أعددنا سكربت النسخ الاحتياطي `/opt/backup.sh` الأسبوع الماضي، ولم تُنشأ أي نسخة منذ ذلك اليوم. أرجو أن تجعله يعمل وأن تشغّله مرة الآن.', en: 'We set up `/opt/backup.sh` last week and no backup has been made since. Please make it work and run it once now.' },
    setup(vm) {
      vm.fs['/srv/backup'] = D('ahmed')
      vm.fs['/opt/backup.sh'] = F('ahmed', 0o644, '#!/bin/bash\ntar -czf /srv/backup/home.tar.gz /home/ahmed\necho "Backup done: /srv/backup/home.tar.gz"\n', { onRun: { '/srv/backup/home.tar.gz': 'tar archive\n' } })
    },
    goal: { type: 'all', of: [{ type: 'exec', path: '/opt/backup.sh' }, { type: 'file', path: '/srv/backup/home.tar.gz' }] },
    hints: [
      { ar: 'جرّب تشغيل السكربت بنفسك وانظر إلى الرسالة.', en: 'Try running the script yourself and read the message.', cmd: '/opt/backup.sh' },
      { ar: '«Permission denied» مع سكربت تعني غالبًا أنه غير قابل للتنفيذ. انظر إلى صلاحياته.', en: '"Permission denied" on a script usually means it is not executable. Check its permissions.', cmd: 'ls -l /opt/backup.sh' },
      { ar: 'أضف صلاحية التنفيذ ثم شغّله.', en: 'Add the execute bit, then run it.', cmd: 'chmod +x /opt/backup.sh && /opt/backup.sh' },
    ],
    partial: { when: { type: 'exec', path: '/opt/backup.sh' }, ar: 'أصبح السكربت قابلًا للتنفيذ. بقي أن تشغّله مرة لتُنشأ النسخة.', en: 'The script is executable now. Run it once to make the backup.' },
    learned: { ar: ['السكربت يحتاج الحرف `x` في صلاحياته ليعمل.', '`chmod +x` يضيف التنفيذ دون تغيير الباقي.', 'جرّب دائمًا تشغيل السكربت يدويًا قبل جدولته.'], en: ['A script needs the `x` bit to run.', '`chmod +x` adds execute without touching the rest.', 'Always run a script by hand before scheduling it.'] },
  },
  {
    id: 'new-admin', level: 3, icon: 'group', par: 180,
    title: { ar: 'الموظفة الجديدة لا تملك صلاحيات الإدارة', en: 'The new engineer has no admin rights' },
    from: { ar: 'سارة · فريق التسليم', en: 'Sara · Delivery team' },
    ticket: { ar: 'أنشأتم لي حسابًا باسم `sara` على الخادم، لكن كل أمر بـ `sudo` يرفض ويقول إنني لست في ملف sudoers. أحتاج صلاحيات الإدارة اليوم.', en: 'You created my account `sara` on the server, but every `sudo` command says I am not in the sudoers file. I need admin rights today.' },
    setup(vm) {
      vm.users.sara = { uid: 1001, groups: ['sara'], home: '/home/sara' }; vm.groups.sara = 1001
      vm.fs['/home/sara'] = D('sara', 0o750)
    },
    goal: { type: 'inGroup', user: 'sara', group: 'sudo' },
    hints: [
      { ar: 'اعرف إلى أي مجموعات تنتمي سارة الآن.', en: 'See which groups sara is in now.', cmd: 'groups sara' },
      { ar: 'على Ubuntu، من يدير الخادم هو عضو في مجموعة `sudo`. سارة ليست فيها.', en: 'On Ubuntu, admins are members of the `sudo` group. sara is not.', cmd: 'groups ahmed' },
      { ar: 'أضفها إلى المجموعة مع الحفاظ على مجموعاتها الحالية (`-aG`).', en: 'Add her to the group and keep her current groups (`-aG`).', cmd: 'sudo usermod -aG sudo sara' },
    ],
    learned: { ar: ['صلاحيات الإدارة على Ubuntu تأتي من مجموعة `sudo`.', '`-aG` تضيف دون أن تمحو المجموعات القديمة.', 'بدون `-a` يفقد المستخدم مجموعاته الأخرى.'], en: ['Admin rights on Ubuntu come from the `sudo` group.', '`-aG` adds without wiping the old groups.', 'Without `-a` the user loses their other groups.'] },
  },
]

export const mission = id => MISSIONS.find(m => m.id === id)

/** A fresh machine with this mission's fault on it. */
export function missionVM(m) {
  const vm = makeVM({ practice: true })
  m.setup(vm)
  vm.mission = m.id
  return vm
}

export const solved = (vm, m) => check(vm, m.goal) && (!m.keep || check(vm, m.keep))
export const partial = (vm, m) => (m.partial && !solved(vm, m) && check(vm, m.partial.when) ? m.partial : null)
export const warning = (vm, m) => (m.warnIf && check(vm, m.warnIf.when) ? m.warnIf : null)
export const brokeKeep = (vm, m) => !!m.keep && !check(vm, m.keep)

/** 100 points, −15 per hint, −10 per minute over par; stars: 3 = no hints and on time, 2 = ≤1 hint, 1 = solved. */
export function score(m, { hints, secs }) {
  const over = Math.max(0, Math.ceil((secs - m.par) / 60))
  const s = Math.max(10, 100 - hints * 15 - over * 10)
  const stars = hints === 0 && secs <= m.par ? 3 : hints <= 1 ? 2 : 1
  return { score: s, stars, secs, hints }
}

/** Run the solution on a copy (used by the tests and the "show me" button). */
export function selfTest() {
  return MISSIONS.map(m => {
    const vm = missionVM(m)
    const before = solved(vm, m)
    for (const h of m.hints) if (/^(sudo |chmod|\/opt)/.test(h.cmd) || h === m.hints[m.hints.length - 1]) run(vm, h.cmd)
    return { id: m.id, brokenAtStart: !before, solvedByHint3: solved(vm, m) }
  })
}
