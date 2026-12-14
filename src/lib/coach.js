/* Darwish watching the terminal.
   After every command (quick or real Ubuntu) the coach reads the command, its output and the last few commands,
   and decides whether Darwish should speak: a typo, a missing sudo, a wrong path, a service that is down, the same
   error twice... Each tip is short فصحى + one command to try (one tap puts it on the prompt).
   The deeper "why" comes from Darwish AI (/api/chat, mode "terminal") when the learner asks for it. */
import { COMMANDS } from './lab.js'

const EXTRA = ['curl', 'wget', 'tar', 'sed', 'awk', 'less', 'more', 'nano', 'vim', 'ssh', 'scp', 'docker', 'psql', 'git', 'python3', 'ufw', 'kill', 'chgrp', 'locate', 'which', 'whereis', 'apt']
const ALL = [...new Set([...COMMANDS, ...EXTRA])]

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
export function nearest(word, list = ALL) {
  let best = null, bd = 9
  for (const c of list) { const x = lev(word, c); if (x < bd) { bd = x; best = c } }
  return bd <= (word.length > 4 ? 2 : 1) ? best : null
}

const first = line => line.trim().replace(/^sudo\s+/, '').split(/\s+/)[0] || ''

/**
 * @param {{line:string, ok:boolean, out:string, recent:Array<{line:string, ok:boolean}>, vm?:object}} e
 * @returns {null | {kind:'tip'|'stuck'|'nice', ar:string, en:string, try?:string}}
 */
export function coach({ line, ok, out = '', recent = [] }) {
  const l = line.trim(); if (!l) return null
  const cmd = first(l), text = String(out)
  const fails = recent.slice(-4).filter(r => !r.ok).length
  const sameAgain = recent.length >= 2 && !recent[recent.length - 2].ok && first(recent[recent.length - 2].line) === cmd && !ok

  if (!ok || /Permission denied|refused|Forbidden|No space left|not found|No such file/i.test(text)) {
    let t = null
    if (/command not found/.test(text)) {
      const near = nearest(cmd)
      t = near && near !== cmd
        ? { ar: `يبدو أنه خطأ إملائي: الأمر الصحيح هو \`${near}\`.`, en: `Looks like a typo: the command is \`${near}\`.`, try: l.replace(cmd, near) }
        : { ar: `الأمر \`${cmd}\` غير مثبّت أو غير موجود. ابحث عنه بـ \`apt search\` أو تأكد من كتابته.`, en: `\`${cmd}\` is not installed or does not exist. Search with \`apt search\` or check the spelling.`, try: `apt search ${cmd}` }
    } else if (/not in the sudoers|is not in the sudoers/.test(text)) {
      t = { ar: 'هذا المستخدم ليس عضوًا في مجموعة `sudo`، لذا لا يملك صلاحيات الإدارة.', en: 'This user is not in the `sudo` group, so it has no admin rights.', try: 'groups' }
    } else if (/(Permission denied|Operation not permitted|Interactive authentication required|are you root)/i.test(text) && !/^sudo\b/.test(l) && !/^\.?\//.test(cmd)) {
      t = { ar: 'هذا الأمر يغيّر شيئًا يملكه النظام، فيحتاج صلاحيات الإدارة. أعد تشغيله مع `sudo`.', en: 'This changes something the system owns, so it needs admin rights. Run it again with `sudo`.', try: 'sudo ' + l }
    } else if (/Permission denied/.test(text) && /^\.?\//.test(cmd)) {
      t = { ar: 'الملف موجود لكنه غير قابل للتنفيذ. انظر إلى صلاحياته: هل فيها الحرف `x`؟', en: 'The file exists but is not executable. Check its permissions: is there an `x`?', try: `ls -l ${cmd}` }
    } else if (/Connection refused|Failed to connect/.test(text)) {
      t = { ar: '«Connection refused» تعني أن لا خدمة تستمع على هذا المنفذ. تحقّق من خدمة الويب.', en: '"Connection refused" means nothing listens on that port. Check the web service.', try: 'systemctl status apache2' }
    } else if (/403|Forbidden/.test(text)) {
      t = { ar: 'الخطأ 403 يعني أن الخادم يعمل لكنه لا يستطيع قراءة الملف. افحص صلاحيات الملفات.', en: '403 means the server runs but cannot read the file. Check the file permissions.', try: 'ls -l /var/www/html' }
    } else if (/No space left/.test(text)) {
      t = { ar: 'القرص ممتلئ. ابدأ بمعرفة نسبة الامتلاء، ثم ابحث عن المجلد الأكبر.', en: 'The disk is full. See how full it is, then find the biggest folder.', try: 'df -h' }
    } else if (/No such file or directory/.test(text)) {
      t = { ar: 'المسار غير موجود من مكانك الحالي. اعرف أين أنت وما الذي حولك.', en: 'That path does not exist from where you are. Check where you are and what is around.', try: 'pwd && ls' }
    } else if (/could not be found/.test(text)) {
      t = { ar: 'لا توجد خدمة بهذا الاسم. اعرض الخدمات المتاحة.', en: 'There is no service with that name. List the services.', try: 'systemctl list-units --type=service' }
    } else if (/Unable to locate package|E: Could not/.test(text)) {
      t = { ar: 'قائمة الحزم قديمة أو الاسم غير صحيح. حدّث القائمة أولًا.', en: 'The package list is stale or the name is wrong. Update the list first.', try: 'sudo apt update' }
    }
    if (t && (sameAgain || fails >= 3)) return { kind: 'stuck', ...t, ar: t.ar + ' إن أردت، اسألني لأشرح السبب خطوة بخطوة.', en: t.en + ' Ask me and I will explain the reason step by step.' }
    if (t) return { kind: 'tip', ...t }
    if (fails >= 3) return { kind: 'stuck', ar: 'ثلاثة أخطاء متتالية. لا بأس، هذا طبيعي. اسألني وسأقرأ ما كتبتَه وأشرح السبب.', en: 'Three errors in a row. That is normal. Ask me and I will read what you typed and explain.' }
    return null
  }
  // good habits worth a word (rarely, so it stays special)
  if (/usermod\s+-aG/.test(l)) return { kind: 'nice', ar: 'أحسنت: `-aG` تضيف المجموعة دون أن تمحو القديمة.', en: 'Nice: `-aG` adds the group without wiping the old ones.' }
  if (/systemctl\s+enable/.test(l)) return { kind: 'nice', ar: 'أحسنت: `enable` تجعل الخدمة تعمل بعد كل إعادة تشغيل.', en: 'Nice: `enable` makes the service start after every reboot.' }
  return null
}

/** The transcript Darwish AI reads: last commands with a few lines of output each. */
export function transcript(entries, n = 8) {
  return entries.slice(-n).map(e => `$ ${e.line}\n${String(e.out || '').split('\n').slice(0, 8).join('\n')}${e.ok ? '' : '\n[exit: error]'}`).join('\n')
}
