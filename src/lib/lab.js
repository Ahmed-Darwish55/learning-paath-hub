/* A small Linux machine that runs in the browser: a virtual file system, users, groups, packages and services,
 * plus ~50 commands with the flags the course uses. Every command updates `vm`, and the lab checks read `vm`
 * after each command, so tasks tick themselves the moment the learner does them right. No network, no server. */

import { practiceFiles } from './practiceFiles.js'

const now = () => new Date().toISOString()
export function makeVM(setup = {}) {
  const vm = {
    user: 'ahmed', host: setup.host || 'testserv', cwd: '/home/ahmed', history: [], env: { HOME: '/home/ahmed', USER: 'ahmed', SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin' },
    users: { root: { uid: 0, groups: ['root'], home: '/root' }, ahmed: { uid: 1000, groups: ['ahmed', 'sudo'], home: '/home/ahmed' } },
    groups: { root: 0, sudo: 27, ahmed: 1000, 'www-data': 33, docker: 999 },
    pkgs: { 'openssh-server': '1:8.9p1', coreutils: '8.32', bash: '5.1' },
    services: { ssh: { active: true, enabled: true }, cron: { active: true, enabled: true } },
    fs: { '/': dir('root') },
    ran: [], sudoUsed: false, aptUpdated: false
  }
  ;['/bin', '/etc', '/home', '/home/ahmed', '/root', '/tmp', '/var', '/var/log', '/var/www', '/usr', '/usr/bin', '/opt', '/srv', '/etc/apt', '/etc/ssh'].forEach(p => mkdirp(vm, p, p.startsWith('/home/ahmed') ? 'ahmed' : 'root'))
  writeF(vm, '/etc/hostname', vm.host + '\n')
  writeF(vm, '/etc/os-release', 'NAME="Ubuntu"\nVERSION="22.04.4 LTS (Jammy Jellyfish)"\nID=ubuntu\nPRETTY_NAME="Ubuntu 22.04.4 LTS"\n')
  writeF(vm, '/etc/passwd', 'root:x:0:0:root:/root:/bin/bash\nahmed:x:1000:1000:Ahmed,,,:/home/ahmed:/bin/bash\n')
  writeF(vm, '/etc/ssh/sshd_config', '#Port 22\nPermitRootLogin prohibit-password\nPasswordAuthentication yes\n')
  writeF(vm, '/var/log/syslog', 'Dec 11 09:00:01 testserv CRON[812]: (root) CMD (run-parts /etc/cron.hourly)\nDec 11 09:12:44 testserv sshd[1023]: Accepted password for ahmed from 10.0.0.5 port 51122 ssh2\nDec 11 09:14:02 testserv kernel: [ 1201.33] EXT4-fs (sda1): mounted filesystem\nDec 11 09:20:17 testserv sshd[1101]: Failed password for invalid user admin from 45.12.3.9 port 40022 ssh2\nDec 11 09:20:19 testserv sshd[1101]: Failed password for invalid user admin from 45.12.3.9 port 40022 ssh2\n', 'root')
  writeF(vm, '/home/ahmed/.bashrc', '# ~/.bashrc\nalias ll="ls -alF"\n', 'ahmed')
  for (const [p, c] of Object.entries(setup.files || {})) { mkdirp(vm, parent(p), 'ahmed'); writeF(vm, p, c, 'ahmed') }
  for (const p of setup.dirs || []) mkdirp(vm, p, 'ahmed')
  vm.fs['/tmp'].mode = 0o1777 // everyone may write in /tmp, like a real system
  if (setup.practice) addPracticeFiles(vm, true)
  return vm
}

/** The files the Linux lessons point at (the same set the real Ubuntu gets, see practiceFiles.js): syslog,
    auth.log, smb.conf, test.txt ... Missing ones are added; with `logs` the old short syslog is replaced too. */
export function addPracticeFiles(vm, logs = false) {
  vm.groups.adm ??= 4
  if (vm.users.ahmed && !vm.users.ahmed.groups.includes('adm')) vm.users.ahmed.groups.splice(1, 0, 'adm')
  for (const f of practiceFiles()) {
    if (vm.fs[f.p] && !(logs && f.p.startsWith('/var/log/'))) continue
    mkdirp(vm, parent(f.p), f.owner)
    vm.fs[f.p] = f.dir ? { ...dir(f.owner, f.mode), group: f.group } : { t: 'f', owner: f.owner, group: f.group, mode: f.mode, content: f.c, mtime: now() }
  }
  vm.practice = 1
  return vm
}
function dir(owner, mode = 0o755) { return { t: 'd', owner, group: owner, mode, mtime: now() } }
const parent = p => p.replace(/\/[^/]+\/?$/, '') || '/'
const base = p => p.replace(/\/+$/, '').split('/').pop() || '/'

export function resolve(vm, p) {
  if (!p) return vm.cwd
  if (p === '~' || p.startsWith('~/')) p = vm.env.HOME + p.slice(1)
  const parts = (p.startsWith('/') ? p : vm.cwd + '/' + p).split('/')
  const out = []
  for (const s of parts) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s) }
  return '/' + out.join('/')
}
export const node = (vm, p) => vm.fs[p]
function mkdirp(vm, p, owner = vm.user) {
  const parts = p.split('/').filter(Boolean); let cur = ''
  for (const s of parts) { cur += '/' + s; if (!vm.fs[cur]) vm.fs[cur] = dir(owner) }
}
function writeF(vm, p, content, owner = vm.user, append = false) {
  const old = vm.fs[p]
  vm.fs[p] = { t: 'f', owner: old?.owner || owner, group: old?.group || owner, mode: old?.mode ?? 0o644, content: (append && old?.t === 'f' ? old.content : '') + content, mtime: now() }
}
/* file sizes: a file may carry a fake big `size` (a runaway log in a mission); otherwise its text length */
export const sizeOf = n => (n?.t === 'f' ? (n.size ?? (n.content || '').length) : 0)
const DISK = 40e9, BASE_USED = 7.9e9
export const diskUsed = vm => BASE_USED + Object.values(vm.fs).reduce((a, n) => a + (n.size || 0), 0)
const human = b => b >= 1e9 ? (b / 1e9).toFixed(b >= 1e10 ? 0 : 1) + 'G' : b >= 1e6 ? (b / 1e6).toFixed(b >= 1e7 ? 0 : 1) + 'M' : b >= 1e3 ? Math.round(b / 1e3) + 'K' : String(b)
const kids = (vm, p) => Object.keys(vm.fs).filter(k => k !== p && parent(k) === p).sort()
const fmtMode = n => { const x = n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : '-'; return x + [6, 3, 0].map(s => { const b = (n.mode >> s) & 7; return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-') }).join('') }
const isRoot = (vm, sudo) => sudo || vm.user === 'root'
function canWrite(vm, p, sudo) {
  if (isRoot(vm, sudo)) return true
  const d = vm.fs[p] ? p : parent(p); const n = vm.fs[d]
  return !!n && ((n.owner === vm.user && (n.mode & 0o200) > 0) || (n.mode & 0o002) > 0)
}

/** Split a command line: quotes, backslash escapes, &&, ;, | and > / >> redirects. */
export function tokenize(line) {
  const toks = []; let cur = '', q = null, had = false
  const push = () => { if (had) toks.push(cur); cur = ''; had = false }
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) { if (c === q) q = null; else cur += c; continue }
    if (c === '"' || c === "'") { q = c; had = true; continue }
    if (c === '\\' && i + 1 < line.length) { cur += line[++i]; had = true; continue }
    if (c === ' ' || c === '\t') { push(); continue }
    if (c === '&' && line[i + 1] === '&') { push(); toks.push({ op: '&&' }); i++; continue }
    if (c === ';') { push(); toks.push({ op: ';' }); continue }
    if (c === '|') { push(); toks.push({ op: '|' }); continue }
    if (c === '>') { push(); if (line[i + 1] === '>') { toks.push({ op: '>>' }); i++ } else toks.push({ op: '>' }); continue }
    cur += c; had = true
  }
  push(); return toks
}

const HELP = ['pwd', 'ls', 'cd', 'mkdir', 'rmdir', 'touch', 'cat', 'echo', 'rm', 'cp', 'mv', 'ln', 'tree', 'head', 'tail', 'wc', 'grep', 'find', 'chmod', 'chown', 'whoami', 'id', 'groups', 'hostname', 'hostnamectl', 'uname', 'date', 'uptime', 'df', 'free', 'du', 'ps', 'top', 'ip', 'ping', 'ss', 'sudo', 'su', 'useradd', 'adduser', 'usermod', 'userdel', 'groupadd', 'passwd', 'apt', 'apt-get', 'dpkg', 'systemctl', 'service', 'journalctl', 'curl', 'history', 'clear', 'man', 'which', 'env', 'export', 'nano', 'vim', 'exit', 'help']
export const COMMANDS = HELP

/** Run one full line. Returns { out: string[], clear?: boolean }. */
export function run(vm, line) {
  const trimmed = line.trim(); if (!trimmed) return { out: [] }
  vm.history.push(trimmed)
  const toks = tokenize(trimmed)
  // split by && / ;
  const chains = []; let cur = [], op = null
  for (const t of toks) { if (t?.op === '&&' || t?.op === ';') { chains.push({ toks: cur, op }); op = t.op; cur = [] } else cur.push(t) }
  chains.push({ toks: cur, op })
  const out = []; let ok = true, clear = false
  for (const c of chains) {
    if (c.op === '&&' && !ok) break
    const r = runPipeline(vm, c.toks)
    if (r.clear) { clear = true; out.length = 0 }
    out.push(...r.out); ok = r.ok
  }
  return { out, clear, ok }
}
function runPipeline(vm, toks) {
  const stages = [[]]; let redir = null
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (t?.op === '|') stages.push([])
    else if (t?.op === '>' || t?.op === '>>') { redir = { append: t.op === '>>', path: toks[++i] }; }
    else stages[stages.length - 1].push(t)
  }
  let input = null, res = { out: [], ok: true }
  for (const argv of stages) { res = exec(vm, argv, input); input = res.out.join('\n') }
  if (redir) {
    if (typeof redir.path !== 'string') return { out: ['bash: syntax error near unexpected token `newline\''], ok: false }
    const p = resolve(vm, redir.path)
    if (vm.fs[p]?.t === 'd') return { out: [`bash: ${redir.path}: Is a directory`], ok: false }
    if (!vm.fs[parent(p)]) return { out: [`bash: ${redir.path}: No such file or directory`], ok: false }
    if (!canWrite(vm, p, false)) return { out: [`bash: ${redir.path}: Permission denied`], ok: false }
    if (diskUsed(vm) >= DISK && res.out.length) return { out: [`bash: ${redir.path}: No space left on device`], ok: false }
    writeF(vm, p, res.out.length ? res.out.join('\n') + '\n' : '', vm.user, redir.append)
    return { out: [], ok: res.ok }
  }
  return res
}

function flags(argv) {
  const f = new Set(), args = []
  for (const a of argv) { if (/^--?[a-zA-Z]/.test(a) && !/^-\d/.test(a)) { if (a.startsWith('--')) f.add(a.slice(2)); else for (const ch of a.slice(1)) f.add(ch) } else args.push(a) }
  return { f, args }
}
const E = (out, ok = false) => ({ out: [].concat(out), ok })
const O = out => ({ out: [].concat(out).filter(x => x != null), ok: true })

function exec(vm, argv, input, sudo = false) {
  if (!argv.length) return O([])
  const [cmd, ...rest] = argv
  vm.ran.push({ cmd, args: rest, sudo, at: Date.now() })
  const { f, args } = flags(rest)
  const need = (name) => E(`${cmd}: ${name}: Permission denied` + (vm.user !== 'root' ? '  (hint: sudo)' : ''))
  switch (cmd) {
    case 'help': return O(['Available commands:', HELP.join('  ')])
    case 'pwd': return O(vm.cwd)
    case 'whoami': return O(sudo ? 'root' : vm.user)
    case 'hostname': return O(vm.host)
    case 'hostnamectl': return O([` Static hostname: ${vm.host}`, ' Operating System: Ubuntu 22.04.4 LTS', '          Kernel: Linux 5.15.0-91-generic', '    Architecture: x86-64'])
    case 'uname': return O(f.has('a') ? `Linux ${vm.host} 5.15.0-91-generic #101-Ubuntu SMP x86_64 GNU/Linux` : f.has('r') ? '5.15.0-91-generic' : 'Linux')
    case 'date': return O(new Date().toString())
    case 'uptime': return O(' 10:42:07 up 3 days,  2:11,  1 user,  load average: 0.08, 0.04, 0.01')
    case 'clear': return { out: [], ok: true, clear: true }
    case 'history': return O(vm.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`))
    case 'env': return O(Object.entries(vm.env).map(([k, v]) => `${k}=${v}`))
    case 'export': { for (const a of args) { const [k, ...v] = a.split('='); if (k) vm.env[k] = v.join('=') } return O([]) }
    case 'exit': if (vm.prevUser) { vm.user = vm.prevUser; vm.prevUser = null; vm.cwd = vm.users[vm.user].home; return O('logout') } return O('(this lab keeps running — close the tab to leave)')
    case 'echo': return O(args.map(a => a.replace(/\$(\w+)/g, (_, k) => vm.env[k] ?? '')).join(' '))
    case 'which': return args.map(a => HELP.includes(a) ? `/usr/bin/${a}` : '').filter(Boolean).length ? O(args.filter(a => HELP.includes(a)).map(a => `/usr/bin/${a}`)) : E([], false)
    case 'man': return args[0] ? O([`${args[0].toUpperCase()}(1)                User Commands`, '', `NAME`, `       ${args[0]} — see the lesson notes for the flags used in this course.`, '', '(press q to quit — in this lab the page just returns)']) : E('What manual page do you want?')
    case 'nano': case 'vim': case 'vi': return E(`${cmd}: editors are not available in this lab. Use:  echo "text" > file   or   echo "more" >> file`)
    case 'cd': {
      const p = resolve(vm, args[0] || '~'); const n = vm.fs[p]
      if (!n) return E(`bash: cd: ${args[0]}: No such file or directory`)
      if (n.t !== 'd') return E(`bash: cd: ${args[0]}: Not a directory`)
      if (p === '/root' && !isRoot(vm, sudo)) return E('bash: cd: /root: Permission denied')
      vm.cwd = p; return O([])
    }
    case 'ls': {
      // simple globs (ls -d /etc/cron*): match names in that folder
      const glob = a => { if (!/[*?]/.test(a)) return [a]; const dirA = a.includes('/') ? a.slice(0, a.lastIndexOf('/') + 1) : ''; const rx = new RegExp('^' + base(a).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'); const hits = kids(vm, resolve(vm, dirA || '.')).map(base).filter(x => rx.test(x) && !x.startsWith('.')); return hits.length ? hits.map(x => dirA + x) : [a] }
      const targets = args.length ? args.flatMap(glob) : ['.']; const out = []
      for (const a of targets) {
        const p = resolve(vm, a); const n = vm.fs[p]
        if (!n) { out.push(`ls: cannot access '${a}': No such file or directory`); continue }
        if (p === '/root' && !isRoot(vm, sudo)) { out.push(`ls: cannot open directory '/root': Permission denied`); continue }
        let names = n.t === 'd' && !f.has('d') ? kids(vm, p).map(base) : [a]
        if (!f.has('a')) names = names.filter(x => !x.startsWith('.'))
        else if (n.t === 'd') names = ['.', '..', ...names]
        if (targets.length > 1 && !f.has('d')) out.push(a + ':')
        if (f.has('l')) {
          if (n.t === 'd') out.push(`total ${names.length * 4}`)
          for (const nm of names) {
            const cp = nm === '.' ? p : nm === '..' ? parent(p) : n.t === 'd' ? (p === '/' ? '' : p) + '/' + nm : p
            const k = vm.fs[cp] || n
            const raw = k.t === 'f' ? sizeOf(k) : 4096, size = f.has('h') ? human(raw) : raw
            out.push(`${fmtMode(k)} 1 ${k.owner.padEnd(5)} ${k.group.padEnd(5)} ${String(size).padStart(5)} Dec 11 10:4${(raw % 10)} ${nm}${k.t === 'l' ? ' -> ' + k.target : ''}`)
          }
        } else out.push(names.map(nm => { const cp = (p === '/' ? '' : p) + '/' + nm; return vm.fs[cp]?.t === 'd' ? nm + '/' : nm }).join('  '))
      }
      return O(out)
    }
    case 'tree': {
      const root = resolve(vm, args[0] || '.'); const out = [args[0] || '.']; let nd = 0, nf = 0
      const walk = (p, pre) => { const ks = kids(vm, p).filter(k => !base(k).startsWith('.')); ks.forEach((k, i) => { const last = i === ks.length - 1; out.push(pre + (last ? '└── ' : '├── ') + base(k)); if (vm.fs[k].t === 'd') { nd++; walk(k, pre + (last ? '    ' : '│   ')) } else nf++ }) }
      walk(root, ''); out.push('', `${nd} directories, ${nf} files`); return O(out)
    }
    case 'mkdir': {
      if (!args.length) return E('mkdir: missing operand')
      for (const a of args) {
        const p = resolve(vm, a)
        if (vm.fs[p]) { if (!f.has('p')) return E(`mkdir: cannot create directory '${a}': File exists`); continue }
        if (!vm.fs[parent(p)] && !f.has('p')) return E(`mkdir: cannot create directory '${a}': No such file or directory`)
        if (!canWrite(vm, parent(p), sudo)) return need(a)
        mkdirp(vm, p, sudo ? 'root' : vm.user)
      }
      return O([])
    }
    case 'rmdir': { for (const a of args) { const p = resolve(vm, a); if (!vm.fs[p]) return E(`rmdir: failed to remove '${a}': No such file or directory`); if (kids(vm, p).length) return E(`rmdir: failed to remove '${a}': Directory not empty`); delete vm.fs[p] } return O([]) }
    case 'touch': {
      if (!args.length) return E('touch: missing file operand')
      for (const a of args) { const p = resolve(vm, a); if (!vm.fs[parent(p)]) return E(`touch: cannot touch '${a}': No such file or directory`); if (!canWrite(vm, p, sudo)) return need(a); if (vm.fs[p]) vm.fs[p].mtime = now(); else writeF(vm, p, '', sudo ? 'root' : vm.user) }
      return O([])
    }
    case 'less': case 'more': // no pager here: show the whole text (like cat)
    case 'cat': {
      if (!args.length) return O(input != null ? input.split('\n') : [])
      const out = []
      for (const a of args) { const p = resolve(vm, a); const n = vm.fs[p]; if (!n) return E(`cat: ${a}: No such file or directory`); if (n.t === 'd') return E(`cat: ${a}: Is a directory`); if (n.mode === 0o600 && n.owner !== vm.user && !isRoot(vm, sudo)) return need(a); out.push(...n.content.replace(/\n$/, '').split('\n')) }
      return O(out)
    }
    case 'head': case 'tail': {
      let n = 10; const ai = rest.indexOf('-n'); if (ai >= 0) n = +rest[ai + 1] || 10
      const files = args.filter(a => !(ai >= 0 && a === rest[ai + 1]))
      const text = files.length ? (vm.fs[resolve(vm, files[0])]?.content ?? null) : input
      if (text == null) return E(`${cmd}: cannot open '${files[0]}' for reading: No such file or directory`)
      const lines = text.replace(/\n$/, '').split('\n'); return O(cmd === 'head' ? lines.slice(0, n) : lines.slice(-n))
    }
    case 'wc': {
      const text = args.length ? vm.fs[resolve(vm, args[0])]?.content : input
      if (text == null) return E(`wc: ${args[0]}: No such file or directory`)
      const l = (text.match(/\n/g) || []).length + (text && !text.endsWith('\n') ? 1 : 0), w = text.split(/\s+/).filter(Boolean).length
      return O(f.has('l') ? `${l}${args[0] ? ' ' + args[0] : ''}` : `${l} ${w} ${text.length}${args[0] ? ' ' + args[0] : ''}`)
    }
    case 'grep': {
      const [pat, ...files] = args; if (!pat) return E('Usage: grep [OPTION]... PATTERNS [FILE]...')
      const rx = new RegExp(pat.replace(/[.+?^${}()[\]\\]/g, m => (m === '.' ? '.' : '\\' + m)), f.has('i') ? 'i' : '')
      const src = files.length ? files.map(a => ({ a, n: vm.fs[resolve(vm, a)] })) : [{ a: '', n: { content: input || '' } }]
      const out = []
      for (const { a, n } of src) { if (!n) { out.push(`grep: ${a}: No such file or directory`); continue } n.content.split('\n').forEach((ln, i) => { if (rx.test(ln) !== f.has('v') && ln) out.push((files.length > 1 ? a + ':' : '') + (f.has('n') ? i + 1 + ':' : '') + ln) }) }
      return f.has('c') ? O(String(out.length)) : out.length ? O(out) : E([])
    }
    case 'find': {
      const start = resolve(vm, args[0] && !args[0].startsWith('-') ? args[0] : '.'); const ni = rest.indexOf('-name'); const ti = rest.indexOf('-type')
      const pat = ni >= 0 ? new RegExp('^' + rest[ni + 1].replace(/\./g, '\\.').replace(/\*/g, '.*') + '$') : null; const type = ti >= 0 ? rest[ti + 1] : null
      const rel = args[0] && !args[0].startsWith('-') ? args[0] : '.'
      const out = Object.keys(vm.fs).filter(k => (k === start || k.startsWith(start === '/' ? '/' : start + '/')) && (!pat || pat.test(base(k))) && (!type || vm.fs[k].t === type)).sort()
      return O(out.map(k => k === start ? rel : rel.replace(/\/$/, '') + k.slice(start === '/' ? 0 : start.length)))
    }
    case 'rm': {
      if (!args.length) return E('rm: missing operand')
      for (const a of args) {
        const p = resolve(vm, a); const n = vm.fs[p]
        if (!n) { if (f.has('f')) continue; return E(`rm: cannot remove '${a}': No such file or directory`) }
        if (p === '/' ) return E("rm: it is dangerous to operate recursively on '/'  (blocked in the lab)")
        if (n.t === 'd' && !f.has('r') && !f.has('R')) return E(`rm: cannot remove '${a}': Is a directory`)
        if (!canWrite(vm, parent(p), sudo)) return need(a)
        Object.keys(vm.fs).forEach(k => { if (k === p || k.startsWith(p + '/')) delete vm.fs[k] })
      }
      return O([])
    }
    case 'cp': case 'mv': {
      if (args.length < 2) return E(`${cmd}: missing destination file operand`)
      const dst = resolve(vm, args[args.length - 1])
      for (const a of args.slice(0, -1)) {
        const src = resolve(vm, a); const n = vm.fs[src]
        if (!n) return E(`${cmd}: cannot stat '${a}': No such file or directory`)
        if (n.t === 'd' && cmd === 'cp' && !f.has('r') && !f.has('R')) return E(`cp: -r not specified; omitting directory '${a}'`)
        const target = vm.fs[dst]?.t === 'd' ? (dst === '/' ? '' : dst) + '/' + base(src) : dst
        if (!vm.fs[parent(target)]) return E(`${cmd}: cannot create '${args[args.length - 1]}': No such file or directory`)
        if (!canWrite(vm, target, sudo)) return need(args[args.length - 1])
        for (const k of Object.keys(vm.fs)) if (k === src || k.startsWith(src + '/')) { vm.fs[target + k.slice(src.length)] = { ...vm.fs[k], mtime: now() }; if (cmd === 'mv') delete vm.fs[k] }
      }
      return O([])
    }
    case 'ln': {
      if (!f.has('s') || args.length < 2) return E('ln: this lab supports symbolic links:  ln -s TARGET LINK_NAME')
      const p = resolve(vm, args[1]); vm.fs[p] = { t: 'l', target: args[0], owner: vm.user, group: vm.user, mode: 0o777, mtime: now() }; return O([])
    }
    case 'chmod': {
      const [m, ...files] = args; if (!m || !files.length) return E('chmod: missing operand')
      for (const a of files) {
        const p = resolve(vm, a); const n = vm.fs[p]; if (!n) return E(`chmod: cannot access '${a}': No such file or directory`)
        if (n.owner !== vm.user && !isRoot(vm, sudo)) return E(`chmod: changing permissions of '${a}': Operation not permitted`)
        const targets = f.has('R') ? Object.keys(vm.fs).filter(k => k === p || k.startsWith(p + '/')) : [p]
        for (const k of targets) {
          if (/^[0-7]{3,4}$/.test(m)) vm.fs[k].mode = parseInt(m, 8)
          else { const r = /^([ugoa]*)([+\-=])([rwx]+)$/.exec(m); if (!r) return E(`chmod: invalid mode: '${m}'`); const who = r[1] || 'a'; let bits = 0; for (const c of r[3]) bits |= { r: 4, w: 2, x: 1 }[c]; let mask = 0; for (const w of who) mask |= { u: bits << 6, g: bits << 3, o: bits, a: (bits << 6) | (bits << 3) | bits }[w]; const cur = vm.fs[k].mode; vm.fs[k].mode = r[2] === '+' ? cur | mask : r[2] === '-' ? cur & ~mask : (cur & ~((who.includes('u') || who === 'a' ? 0o700 : 0) | (who.includes('g') || who === 'a' ? 0o70 : 0) | (who.includes('o') || who === 'a' ? 0o7 : 0))) | mask }
        }
      }
      return O([])
    }
    case 'chown': {
      const [spec, ...files] = args; if (!spec || !files.length) return E('chown: missing operand')
      if (!isRoot(vm, sudo)) return E(`chown: changing ownership of '${files[0]}': Operation not permitted  (hint: sudo)`)
      const [u, g] = spec.split(':'); if (u && !vm.users[u]) return E(`chown: invalid user: '${spec}'`)
      for (const a of files) { const p = resolve(vm, a); if (!vm.fs[p]) return E(`chown: cannot access '${a}': No such file or directory`); const targets = f.has('R') ? Object.keys(vm.fs).filter(k => k === p || k.startsWith(p + '/')) : [p]; targets.forEach(k => { if (u) vm.fs[k].owner = u; if (g) vm.fs[k].group = g }) }
      return O([])
    }
    case 'id': { const u = args[0] || (sudo ? 'root' : vm.user); const x = vm.users[u]; if (!x) return E(`id: '${u}': no such user`); return O(`uid=${x.uid}(${u}) gid=${x.uid}(${u}) groups=${x.groups.map(g => `${vm.groups[g] ?? 0}(${g})`).join(',')}`) }
    case 'groups': { const u = args[0] || vm.user; const x = vm.users[u]; return x ? O((args[0] ? u + ' : ' : '') + x.groups.join(' ')) : E(`groups: '${u}': no such user`) }
    case 'sudo': {
      if (!rest.length) return E('usage: sudo command')
      if (!vm.users[vm.user].groups.includes('sudo') && vm.user !== 'root') return E(`${vm.user} is not in the sudoers file.  This incident will be reported.`)
      vm.sudoUsed = true
      if (rest[0] === '-i' || rest[0] === 'su') { vm.prevUser = vm.user; vm.user = 'root'; vm.cwd = '/root'; return O([]) }
      return exec(vm, rest, input, true)
    }
    case 'su': { const u = args[0] || 'root'; if (u === 'root') return E('su: Authentication failure  (root is locked on Ubuntu — use sudo)'); if (!vm.users[u]) return E(`su: user ${u} does not exist`); vm.prevUser = vm.user; vm.user = u; vm.cwd = vm.users[u].home; return O([]) }
    case 'useradd': case 'adduser': {
      if (!isRoot(vm, sudo)) return E(`${cmd}: Permission denied.  (hint: sudo ${cmd} ${args.join(' ')})`)
      const u = args[args.length - 1]; if (!u || u.startsWith('-')) return E(`${cmd}: missing user name`)
      if (vm.users[u]) return E(`${cmd}: user '${u}' already exists`)
      const uid = 1000 + Object.keys(vm.users).length; vm.users[u] = { uid, groups: [u], home: '/home/' + u }; vm.groups[u] = uid
      if (cmd === 'adduser' || f.has('m')) { mkdirp(vm, '/home/' + u, u); Object.assign(vm.fs['/home/' + u], { owner: u, group: u }) }
      const gi = rest.indexOf('-G'); if (gi >= 0) rest[gi + 1].split(',').forEach(g => vm.groups[g] != null && vm.users[u].groups.push(g))
      return O(cmd === 'adduser' ? [`Adding user \`${u}' ...`, `Adding new group \`${u}' (${uid}) ...`, `Creating home directory \`/home/${u}' ...`, 'Copying files from `/etc/skel\' ...', 'passwd: password updated successfully'] : [])
    }
    case 'userdel': { if (!isRoot(vm, sudo)) return need(args[0]); const u = args[args.length - 1]; if (!vm.users[u]) return E(`userdel: user '${u}' does not exist`); delete vm.users[u]; if (f.has('r')) Object.keys(vm.fs).forEach(k => { if (k === '/home/' + u || k.startsWith('/home/' + u + '/')) delete vm.fs[k] }); return O([]) }
    case 'groupadd': { if (!isRoot(vm, sudo)) return need(args[0]); const g = args[0]; if (!g) return E('groupadd: missing group name'); if (vm.groups[g] != null) return E(`groupadd: group '${g}' already exists`); vm.groups[g] = 1000 + Object.keys(vm.groups).length; return O([]) }
    case 'usermod': {
      if (!isRoot(vm, sudo)) return E('usermod: Permission denied.  (hint: sudo)')
      const gi = rest.findIndex(a => a === '-aG' || a === '-G' || a === '-a'); const u = rest[rest.length - 1]
      if (!vm.users[u]) return E(`usermod: user '${u}' does not exist`)
      const gl = rest[rest.findIndex(a => a === '-aG' || a === '-G') + 1]; if (gi < 0 || !gl) return E('usermod: this lab supports:  usermod -aG GROUP USER')
      for (const g of gl.split(',')) { if (vm.groups[g] == null) return E(`usermod: group '${g}' does not exist`); if (!vm.users[u].groups.includes(g)) vm.users[u].groups.push(g) }
      if (!rest.includes('-aG') && !rest.includes('-a')) return O(['(warning: without -a the user would LEAVE every other group — always use -aG)'])
      return O([])
    }
    case 'passwd': return O(['New password: ', 'Retype new password: ', 'passwd: password updated successfully'])
    case 'apt': case 'apt-get': {
      const sub = args[0]
      if (sub === 'list' || sub === 'search' || sub === 'show') return O(Object.entries(vm.pkgs).map(([p, v]) => `${p}/jammy ${v} amd64 [installed]`))
      if (!isRoot(vm, sudo)) return E(['E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)', 'E: Unable to acquire the dpkg frontend lock, are you root?'])
      if (sub === 'update') { vm.aptUpdated = true; return O(['Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease', 'Get:2 http://security.ubuntu.com/ubuntu jammy-security InRelease [110 kB]', 'Fetched 110 kB in 1s (98.1 kB/s)', 'Reading package lists... Done']) }
      if (sub === 'upgrade') return O(['Reading package lists... Done', 'Calculating upgrade... Done', '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.'])
      if (sub === 'install') {
        const ps = args.slice(1); if (!ps.length) return E('E: no package given')
        const out = ['Reading package lists... Done', 'Building dependency tree... Done']
        for (const p of ps) { if (vm.pkgs[p]) { out.push(`${p} is already the newest version.`); continue } if (!/^[a-z0-9.+-]+$/.test(p)) return E(`E: Unable to locate package ${p}`); vm.pkgs[p] = '2.4.52'; out.push(`Setting up ${p} (2.4.52-1ubuntu4) ...`); const svc = { apache2: 'apache2', nginx: 'nginx', 'openssh-server': 'ssh', samba: 'smbd', 'docker.io': 'docker', postgresql: 'postgresql' }[p]; if (svc) vm.services[svc] = { active: true, enabled: false }; if (p === 'apache2') { mkdirp(vm, '/var/www/html', 'root'); writeF(vm, '/var/www/html/index.html', '<h1>Apache2 Ubuntu Default Page</h1>\n', 'root') } }
        if (!vm.aptUpdated) out.push('(tip: run  sudo apt update  first on a real server)')
        return O(out)
      }
      if (sub === 'remove' || sub === 'purge') { for (const p of args.slice(1)) delete vm.pkgs[p]; return O(['Removing ... Done']) }
      return E(`E: Invalid operation ${sub || ''}`)
    }
    case 'dpkg': { if (f.has('l')) return O(Object.entries(vm.pkgs).map(([p, v]) => `ii  ${p.padEnd(22)} ${v.padEnd(12)} amd64`)); return E('dpkg: use  dpkg -l') }
    case 'systemctl': case 'service': {
      let [a, b] = args; if (cmd === 'service') [a, b] = [b, a]
      const name = (b || '').replace(/\.service$/, '')
      if (a === 'list-units' || a === '--type=service') return O(Object.entries(vm.services).map(([n, s]) => `${(n + '.service').padEnd(24)} loaded ${s.active ? 'active   running' : 'inactive dead'}`))
      const s = vm.services[name]
      if (!s) return E(`Unit ${name}.service could not be found.`)
      if (a === 'status') return O([`● ${name}.service`, `     Loaded: loaded (/lib/systemd/system/${name}.service; ${s.enabled ? 'enabled' : 'disabled'})`, `     Active: ${s.active ? 'active (running)' : 'inactive (dead)'} since Thu 2026-12-11 10:12:01`])
      if (a === 'is-active') return s.active ? O('active') : E('inactive')
      if (!isRoot(vm, sudo)) return E(`Failed to ${a} ${name}.service: Interactive authentication required.  (hint: sudo)`)
      if (a === 'start' || a === 'restart' || a === 'reload') s.active = true
      else if (a === 'stop') s.active = false
      else if (a === 'enable') s.enabled = true
      else if (a === 'disable') s.enabled = false
      else return E(`Unknown command verb ${a}.`)
      return O(a === 'enable' ? [`Created symlink /etc/systemd/system/multi-user.target.wants/${name}.service.`] : [])
    }
    case 'journalctl': return O(vm.fs['/var/log/syslog'].content.trim().split('\n').slice(f.has('n') ? -5 : 0))
    case 'ps': return O(['    PID TTY          TIME CMD', '      1 ?        00:00:02 systemd', ...Object.entries(vm.services).filter(([, s]) => s.active).map(([n], i) => `  ${String(800 + i * 37).padStart(5)} ?        00:00:00 ${n}`), '   1311 pts/0    00:00:00 bash', '   1420 pts/0    00:00:00 ps'])
    case 'top': return O(['top - 10:42:07 up 3 days, load average: 0.08, 0.04, 0.01', 'Tasks:  96 total,   1 running,  95 sleeping', '%Cpu(s):  1.3 us,  0.4 sy, 98.1 id', 'MiB Mem :   3931.2 total,   2101.4 free', '(snapshot — press q in a real terminal)'])
    case 'df': { const u = Math.min(DISK, diskUsed(vm)), pct = Math.round(u / DISK * 100); return O(['Filesystem      Size  Used Avail Use% Mounted on', `/dev/sda1        40G  ${human(u).padStart(4)}  ${human(Math.max(0, DISK - u)).padStart(4)}  ${String(pct).padStart(3)}% /`, 'tmpfs           1.9G     0  1.9G   0% /dev/shm']) }
    case 'free': return O(['               total        used        free      shared  buff/cache   available', 'Mem:           3.8Gi       1.1Gi       2.0Gi        12Mi       740Mi       2.5Gi', 'Swap:          2.0Gi          0B       2.0Gi'])
    case 'du': {
      // du -sh PATH...   or   du -h --max-depth=1 PATH  (one line per sub-folder, biggest problem easy to spot)
      const tot = p => Object.keys(vm.fs).filter(k => k === p || k.startsWith(p === '/' ? '/' : p + '/')).reduce((a, k) => a + sizeOf(vm.fs[k]) + (vm.fs[k].t === 'd' ? 4096 : 0), 0)
      const fmt = b => (f.has('h') ? human(b) : String(Math.ceil(b / 1024)))
      const deep = rest.some(a => /^--max-depth=1$|^-d1?$/.test(a)) || f.has('d')
      const roots = args.filter(a => !/^\d+$/.test(a)); if (!roots.length) roots.push('.')
      const out = []
      for (const a of roots) {
        const p = resolve(vm, a); if (!vm.fs[p]) { out.push(`du: cannot access '${a}': No such file or directory`); continue }
        if (deep && vm.fs[p].t === 'd') for (const k of kids(vm, p).filter(k => vm.fs[k].t === 'd')) out.push(`${fmt(tot(k))}\t${k}`)
        out.push(`${fmt(tot(p))}\t${a}`)
      }
      return O(out)
    }
    case 'curl': case 'wget': {
      // the web server check: is apache running, and can it (www-data = "others") read the page?
      const url = args.find(a => /^(https?:\/\/)?(localhost|127\.0\.0\.1|testserv)/.test(a))
      if (!url) return E(`${cmd}: this lab is offline: try  curl http://localhost`)
      const web = vm.services.apache2 || vm.services.nginx
      if (!web?.active) return E(`curl: (7) Failed to connect to localhost port 80 after 0 ms: Connection refused`)
      const page = vm.fs['/var/www/html/index.html']
      if (!page) return E(['<h1>404 Not Found</h1>'])
      if (!((page.mode & 0o004) || page.owner === 'www-data')) return E(['<!DOCTYPE HTML>', '<title>403 Forbidden</title>', '<h1>Forbidden</h1>', "<p>You don't have permission to access this resource.</p>"])
      return O(page.content.trim().split('\n'))
    }
    case 'ip': return O(['1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536', '    inet 127.0.0.1/8 scope host lo', '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500', '    link/ether 08:00:27:4e:66:a1 brd ff:ff:ff:ff:ff:ff', '    inet 10.0.0.21/24 brd 10.0.0.255 scope global eth0'])
    case 'ping': { const h = args[0]; if (!h) return E('ping: usage error: Destination address required'); return O([`PING ${h} (10.0.0.1) 56(84) bytes of data.`, ...[1, 2, 3].map(i => `64 bytes from ${h}: icmp_seq=${i} ttl=64 time=0.${30 + i * 7} ms`), '', `--- ${h} ping statistics ---`, '3 packets transmitted, 3 received, 0% packet loss']) }
    case 'ss': case 'netstat': return O(['Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port', ...Object.entries(vm.services).filter(([, s]) => s.active).map(([n]) => ({ ssh: 22, apache2: 80, nginx: 80, postgresql: 5432, smbd: 445 }[n])).filter(Boolean).map(p => `tcp   LISTEN 0      128          0.0.0.0:${p}          0.0.0.0:*`)])
    case 'ssh': return E(`ssh: connect to host ${args[0] || '?'} port 22: this lab is offline (use it on the real testing server)`)
    default: {
      // ./script.sh or /opt/backup.sh: runs only when it has the x bit (the real reason scripts "do nothing")
      if (cmd.includes('/')) {
        const p = resolve(vm, cmd), n = vm.fs[p]
        if (!n) return E(`bash: ${cmd}: No such file or directory`)
        if (n.t === 'd') return E(`bash: ${cmd}: Is a directory`)
        if (!(n.mode & 0o111)) return E(`bash: ${cmd}: Permission denied`)
        const say = (n.content.match(/^echo\s+"?([^"\n]*)"?\s*$/m) || [])[1]
        if (n.onRun) for (const [k, v] of Object.entries(n.onRun)) writeF(vm, k, v, n.owner)
        return O(say ? say : [])
      }
      return E(`${cmd}: command not found`)
    }
  }
}

/** Tab completion: commands for the first word, paths after that. */
export function complete(vm, line) {
  const m = /(\S*)$/.exec(line); const word = m[1]; const first = !line.trim().includes(' ')
  if (first) { const hits = HELP.filter(c => c.startsWith(word)); return { hits, line: hits.length === 1 ? line.slice(0, line.length - word.length) + hits[0] + ' ' : line } }
  const slash = word.lastIndexOf('/'); const dirPart = slash >= 0 ? word.slice(0, slash + 1) : ''; const stem = word.slice(slash + 1)
  const d = resolve(vm, dirPart || '.')
  const hits = kids(vm, d).map(base).filter(n => n.startsWith(stem) && (stem.startsWith('.') || !n.startsWith('.')))
  if (hits.length === 1) { const full = (d === '/' ? '' : d) + '/' + hits[0]; return { hits, line: line.slice(0, line.length - word.length) + dirPart + hits[0] + (vm.fs[full].t === 'd' ? '/' : ' ') } }
  let pre = stem; if (hits.length > 1) { pre = hits.reduce((a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i) }) }
  return { hits, line: line.slice(0, line.length - word.length) + dirPart + pre }
}

/** Evaluate one task check against the VM. */
export function check(vm, c) {
  const n = c.path ? vm.fs[resolve(vm, c.path)] : null
  switch (c.type) {
    case 'cwd': return vm.cwd === c.path
    case 'dir': return n?.t === 'd'
    case 'file': return n?.t === 'f'
    case 'missing': return !n
    case 'contains': return n?.t === 'f' && n.content.includes(c.text)
    case 'mode': return !!n && (n.mode & 0o777) === parseInt(c.mode, 8)
    case 'exec': return !!n && (n.mode & 0o100) > 0
    case 'readable': return !!n && ((n.mode & 0o004) > 0 || n.owner === c.by)
    case 'diskBelow': return diskUsed(vm) / DISK * 100 < c.pct
    case 'not': return !check(vm, c.of)
    case 'owner': return !!n && n.owner === c.owner && (!c.group || n.group === c.group)
    case 'link': return n?.t === 'l'
    case 'user': return !!vm.users[c.user] && (!c.home || !!vm.fs['/home/' + c.user])
    case 'group': return vm.groups[c.group] != null
    case 'inGroup': return !!vm.users[c.user]?.groups.includes(c.group)
    case 'pkg': return !!vm.pkgs[c.pkg]
    case 'svc': return !!vm.services[c.svc] && (c.active == null || vm.services[c.svc].active === c.active) && (c.enabled == null || vm.services[c.svc].enabled === c.enabled)
    case 'ran': return vm.ran.some(r => r.cmd === c.cmd && (!c.arg || r.args.join(' ').includes(c.arg)) && (!c.sudo || r.sudo))
    case 'aptUpdated': return vm.aptUpdated
    case 'all': return c.of.every(x => check(vm, x))
    default: return false
  }
}
export const prompt = vm => `${vm.user}@${vm.host}:${vm.cwd === vm.users[vm.user]?.home ? '~' : vm.cwd.startsWith(vm.users[vm.user]?.home + '/') ? '~' + vm.cwd.slice(vm.users[vm.user].home.length) : vm.cwd}${vm.user === 'root' ? '#' : '$'}`
