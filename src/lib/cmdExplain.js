/* What a Linux command does, in one short line (فصحى + English), plus why Linux refused it and how to fix it.
   Used by the floating terminal (components/FloatTerm.jsx) to explain every command the learner runs.
   Lines start with Arabic so the bidi guard keeps commands and paths in order. */
import { lessonsOf } from './data.js'
import { tokenize } from './lab.js'

const D = {
  pwd: ['يطبع المسار الكامل للمجلد الذي تقف فيه الآن.', 'Prints the full path of the folder you are in.'],
  ls: ['يعرض محتوى المجلد: الملفات والمجلدات.', 'Lists what is inside a folder.'],
  cd: ['ينقلك إلى مجلد آخر.', 'Moves you to another folder.'],
  mkdir: ['ينشئ مجلدًا جديدًا.', 'Creates a new folder.'],
  rmdir: ['يحذف مجلدًا بشرط أن يكون فارغًا.', 'Removes a folder, only if it is empty.'],
  touch: ['ينشئ ملفًا فارغًا، أو يحدّث وقت تعديل ملف موجود.', 'Creates an empty file, or updates a file’s time.'],
  cat: ['يعرض محتوى الملف كاملًا على الشاشة.', 'Prints the whole file to the screen.'],
  echo: ['يطبع النص الذي تكتبه بعده، ومع > يكتبه في ملف.', 'Prints text; with > it writes it into a file.'],
  rm: ['يحذف ملفًا نهائيًا، ومع -r يحذف مجلدًا بمحتواه.', 'Deletes a file for good; with -r a whole folder.'],
  cp: ['ينسخ ملفًا أو مجلدًا إلى مكان آخر.', 'Copies a file or folder.'],
  mv: ['ينقل ملفًا أو يغيّر اسمه.', 'Moves or renames a file.'],
  ln: ['ينشئ رابطًا (اختصارًا) يشير إلى ملف آخر.', 'Creates a link that points to another file.'],
  tree: ['يرسم شجرة المجلدات والملفات.', 'Draws the folder tree.'],
  head: ['يعرض أول أسطر الملف (10 أسطر افتراضيًا).', 'Shows the first lines of a file.'],
  tail: ['يعرض آخر أسطر الملف، مفيد لقراءة السجلات.', 'Shows the last lines of a file, handy for logs.'],
  wc: ['يعدّ الأسطر والكلمات والحروف.', 'Counts lines, words and characters.'],
  grep: ['يبحث عن كلمة داخل ملف أو داخل ناتج أمر.', 'Searches for text in a file or command output.'],
  find: ['يبحث عن ملفات بالاسم داخل شجرة المجلدات.', 'Finds files by name in a folder tree.'],
  chmod: ['يغيّر صلاحيات الملف: القراءة والكتابة والتنفيذ.', 'Changes read/write/execute permissions.'],
  chown: ['يغيّر مالك الملف ومجموعته.', 'Changes a file’s owner and group.'],
  whoami: ['يطبع اسم المستخدم الحالي.', 'Prints the current user name.'],
  id: ['يعرض رقم المستخدم ومجموعاته.', 'Shows the user id and groups.'],
  groups: ['يعرض المجموعات التي ينتمي إليها المستخدم.', 'Lists the groups a user belongs to.'],
  hostname: ['يطبع اسم الجهاز.', 'Prints the machine name.'],
  hostnamectl: ['يعرض اسم الجهاز ونظام التشغيل والـ kernel.', 'Shows host name, OS and kernel.'],
  uname: ['يعرض معلومات الـ kernel، ومع -a كل التفاصيل.', 'Shows kernel info; -a for everything.'],
  date: ['يعرض التاريخ والوقت الحاليين.', 'Shows the current date and time.'],
  timedatectl: ['يعرض الوقت والمنطقة الزمنية وحالة المزامنة.', 'Shows time, time zone and sync state.'],
  uptime: ['يعرض مدة تشغيل الجهاز ومتوسط الحمل.', 'Shows how long the machine has been up.'],
  df: ['يعرض المساحة المستخدمة والمتاحة على الأقراص.', 'Shows disk space used and free.'],
  free: ['يعرض الذاكرة المستخدمة والمتاحة.', 'Shows memory used and free.'],
  du: ['يعرض حجم مجلد أو ملف.', 'Shows how much space a folder uses.'],
  ps: ['يعرض العمليات التي تعمل الآن.', 'Lists running processes.'],
  top: ['يعرض العمليات واستهلاك المعالج والذاكرة لحظيًا.', 'Live view of processes, CPU and memory.'],
  ip: ['يعرض واجهات الشبكة وعناوين IP.', 'Shows network interfaces and IP addresses.'],
  ping: ['يختبر الاتصال بجهاز آخر عبر الشبكة.', 'Tests if another machine answers on the network.'],
  ss: ['يعرض المنافذ المفتوحة والاتصالات.', 'Shows open ports and connections.'],
  netstat: ['يعرض المنافذ المفتوحة (الأداة القديمة).', 'Shows open ports (the older tool).'],
  sudo: ['ينفّذ الأمر الذي بعده بصلاحيات root.', 'Runs the next command as root.'],
  su: ['يبدّل إلى مستخدم آخر.', 'Switches to another user.'],
  useradd: ['ينشئ مستخدمًا جديدًا (ومع -m ينشئ مجلده).', 'Creates a user (-m makes its home).'],
  adduser: ['ينشئ مستخدمًا جديدًا مع مجلده بأسئلة تفاعلية.', 'Creates a user with its home, interactively.'],
  usermod: ['يعدّل مستخدمًا، ومع -aG يضيفه إلى مجموعة.', 'Changes a user; -aG adds it to a group.'],
  userdel: ['يحذف مستخدمًا، ومع -r يحذف مجلده أيضًا.', 'Deletes a user; -r removes its home too.'],
  groupadd: ['ينشئ مجموعة جديدة.', 'Creates a new group.'],
  addgroup: ['ينشئ مجموعة جديدة.', 'Creates a new group.'],
  passwd: ['يغيّر كلمة المرور.', 'Changes a password.'],
  apt: ['يدير الحزم: update يحدّث القائمة، و install يثبّت برنامجًا.', 'Manages packages: update the list, install software.'],
  'apt-get': ['يدير الحزم: update يحدّث القائمة، و install يثبّت برنامجًا.', 'Manages packages: update the list, install software.'],
  dpkg: ['يعرض الحزم المثبّتة (dpkg -l).', 'Lists installed packages (dpkg -l).'],
  systemctl: ['يدير الخدمات: start و stop و status و enable.', 'Manages services: start, stop, status, enable.'],
  service: ['يدير الخدمات (الطريقة القديمة).', 'Manages services (the older way).'],
  journalctl: ['يعرض سجلات النظام.', 'Shows the system logs.'],
  history: ['يعرض الأوامر التي كتبتها من قبل.', 'Lists the commands you typed before.'],
  clear: ['يمسح الشاشة.', 'Clears the screen.'],
  man: ['يفتح دليل الأمر وشرح خياراته.', 'Opens the manual of a command.'],
  which: ['يعرض مكان ملف الأمر على القرص.', 'Shows where a command lives on disk.'],
  env: ['يعرض متغيرات البيئة.', 'Lists environment variables.'],
  export: ['يضبط متغير بيئة.', 'Sets an environment variable.'],
  nano: ['محرر نصوص بسيط داخل الـ terminal.', 'A simple text editor in the terminal.'],
  vim: ['محرر نصوص متقدم داخل الـ terminal.', 'An advanced text editor in the terminal.'],
  ssh: ['يتصل بجهاز بعيد ويفتح عليه terminal.', 'Connects to a remote machine.'],
  exit: ['يخرج من الجلسة أو من المستخدم الحالي.', 'Leaves the session or current user.'],
  help: ['يعرض الأوامر المتاحة في هذا الـ terminal.', 'Lists the commands this terminal knows.'],
}

const FIX = [
  [/(test1|copyme|moveme)'?:? (No such file|are the same file)|'(test1|copyme|moveme)' and/i, ['السبب: ملفات درس النسخ والنقل موجودة في المجلد ~/practice.', 'Why: the copy/move lesson files live in ~/practice.'], ['الحل: ادخل إليه أولًا بالأمر cd ~/practice ثم أعد الأمر.', 'Fix: go there first with cd ~/practice, then run it again.']],
  [/Permission denied|Operation not permitted|are you root|must be run as root/i, ['السبب: هذا الأمر يحتاج صلاحيات root.', 'Why: this needs root rights.'], ['الحل: أضف sudo في بداية الأمر.', 'Fix: put sudo in front.']],
  [/No such file or directory|does not exist|no such user/i, ['السبب: الاسم أو المسار غير موجود هنا.', 'Why: that name or path does not exist here.'], ['الحل: تأكّد بالأمر pwd ثم ls، أو اكتب المسار كاملًا.', 'Fix: check with pwd and ls, or type the full path.']],
  [/command not found/i, ['السبب: الأمر غير معروف أو به خطأ إملائي.', 'Why: unknown command or a typo.'], ['الحل: اكتب help لترى الأوامر المتاحة هنا.', 'Fix: type help to see what is available.']],
  [/Directory not empty/i, ['السبب: المجلد ليس فارغًا.', 'Why: the folder is not empty.'], ['الحل: احذفه مع محتواه بالأمر rm -r.', 'Fix: delete it with its contents: rm -r.']],
  [/Is a directory|omitting directory/i, ['السبب: هذا مجلد وليس ملفًا.', 'Why: that is a folder, not a file.'], ['الحل: أضف الخيار -r مع cp أو rm، أو ادخل إليه بالأمر cd.', 'Fix: add -r for cp/rm, or cd into it.']],
  [/Not a directory/i, ['السبب: هذا ملف وليس مجلدًا.', 'Why: that is a file, not a folder.'], ['الحل: استخدم cat لقراءته بدل cd.', 'Fix: use cat to read it instead of cd.']],
  [/File exists|already exists/i, ['السبب: الاسم مستخدم من قبل.', 'Why: that name is taken.'], ['الحل: اختر اسمًا آخر أو احذف القديم أولًا.', 'Fix: pick another name or remove the old one.']],
  [/missing (file )?operand|missing|usage|What manual page/i, ['السبب: الأمر ينقصه اسم أو مسار بعده.', 'Why: the command needs a name or path after it.'], ['الحل: اكتب الاسم بعد الأمر، مثل mkdir test.', 'Fix: add the name, e.g. mkdir test.']],
  [/not available in this lab|offline|keeps running/i, ['السبب: هذا الأمر لا يعمل داخل المتصفح.', 'Why: this one cannot run in the browser.'], ['الحل: جرّبه على السيرفر الحقيقي.', 'Fix: try it on the real server.']],
  [/Unable to locate package/i, ['السبب: اسم الحزمة غير صحيح أو القائمة قديمة.', 'Why: wrong package name or an old list.'], ['الحل: نفّذ sudo apt update ثم أعد المحاولة.', 'Fix: run sudo apt update, then retry.']],
  [/Authentication failure/i, ['السبب: حساب root مقفول في Ubuntu.', 'Why: root is locked on Ubuntu.'], ['الحل: استخدم sudo بدل su.', 'Fix: use sudo instead of su.']],
]

const norm = s => (s || '').trim().replace(/\s+/g, ' ')

/** Commands the course itself explains: { normalized line → {ar,en} }, current lesson first. */
export function courseCmds(course, lessonId) {
  const map = new Map()
  if (!course) return map
  const add = l => { for (const x of [...(l.cmds || []), ...(l.chapters || []).flatMap(c => c.cmds || [])]) if (x?.c && !map.has(norm(x.c))) map.set(norm(x.c), { ar: x.ar, en: x.en }) }
  const all = lessonsOf(course)
  const cur = all.find(l => l.id === lessonId); if (cur) add(cur)
  all.forEach(add)
  return map
}

/** Commands to offer as chips for the lesson on screen (unique, runnable first word). */
export function lessonChips(course, lessonId) {
  const l = course && lessonsOf(course).find(x => x.id === lessonId)
  if (!l) return []
  const seen = new Set(), out = []
  for (const x of [...(l.chapters || []).flatMap(c => c.cmds || []), ...(l.cmds || [])]) { const c = norm(x?.c); if (c && !seen.has(c) && !/[<>]{1}\w*[<>]/.test(c)) { seen.add(c); out.push({ c, ar: x.ar, en: x.en }) } }
  return out.slice(0, 14)
}

/** Explain one line that just ran. Returns { what: [ar,en][], fix: [ar,en][] }. */
export function explain(line, res, known) {
  const what = [], fix = []
  const fromCourse = known?.get(norm(line))
  if (fromCourse && (fromCourse.ar || fromCourse.en)) what.push(['من الدرس: ' + (fromCourse.ar || fromCourse.en), 'From the lesson: ' + (fromCourse.en || fromCourse.ar)])
  // every command in the chain / pipe, sudo unwrapped
  const toks = tokenize(line); let first = true, sudo = false
  const seen = new Set()
  for (const t of toks) {
    if (typeof t !== 'string') { first = true; if (t.op === '|') what.push(['الرمز | يمرّر ناتج الأمر الأول إلى الأمر الذي بعده.', '| sends the output of one command into the next.']); if (t.op === '>' ) what.push(['الرمز > يكتب الناتج في ملف ويستبدل محتواه.', '> writes the output into a file (overwrites).']); if (t.op === '>>') what.push(['الرمز >> يضيف الناتج إلى آخر الملف.', '>> appends the output to the file.']); if (t.op === '&&') what.push(['الرمز && ينفّذ الأمر التالي فقط إذا نجح الأول.', '&& runs the next one only if the first succeeded.']); continue }
    if (!first) continue
    if (t === 'sudo') { sudo = true; continue }
    first = false
    if (seen.has(t)) continue; seen.add(t)
    const d = D[t]
    if (d) what.push([`الأمر ${t}: ${d[0]}`, `${t}: ${d[1]}`])
  }
  if (sudo) what.push(['الكلمة sudo: نُفّذ الأمر بصلاحيات root (المدير).', 'sudo: ran it as root (admin).'])
  if (!res.ok) {
    const text = res.out.join('\n')
    const hit = FIX.find(([re]) => re.test(text))
    if (hit) fix.push(hit[1], hit[2])
    else fix.push(['رفض Linux الأمر: اقرأ رسالة الخطأ أعلاه.', 'Linux refused it: read the error above.'])
  } else if (!res.out.length && !res.clear && !what.length) {
    what.push(['نُفّذ الأمر بنجاح بلا ناتج، وهذا طبيعي في Linux.', 'Done with no output, which is normal in Linux.'])
  }
  return { what: what.slice(0, 5), fix }
}
