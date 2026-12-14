/* Files the Linux lessons point at, so every lesson command finds its file in both terminals.
   - The real Ubuntu image is a minimal debootstrap build: no rsyslog, so /var/log has no syslog or auth.log
     (journald only). Installing rsyslog would not help either: a fresh machine has almost nothing logged.
   - So we write realistic logs (and a few practice files) straight into the machine's file system when it opens
     (src/lib/realLinux.js), and the simulated "fast" terminal gets the very same files (src/lib/lab.js).
   - Logs are generated relative to the machine's own clock, so `tail` shows the last few minutes. */

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n, w = 2) => String(n).padStart(w, '0')
const stamp = d => `${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, ' ')} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32) }

const H = 'testserv'
/* kernel boot lines (the real ones a VM prints). Several contain "registered" for the grep lesson,
   and a couple of "error"/"Error" lines for the grep -i lesson. */
const KERNEL = [
  'Linux version 5.4.0-150-generic (buildd@lcy02-amd64-029) (gcc version 7.5.0 (Ubuntu 7.5.0-3ubuntu1~18.04)) #167~18.04.1-Ubuntu SMP',
  'Command line: rw root=host9p rootfstype=9p console=ttyS0 quiet',
  'BIOS-provided physical RAM map:',
  'DMI: Bochs Bochs, BIOS Bochs 01/01/2011',
  'Memory: 238340K/261624K available (8195K kernel code, 1061K rwdata)',
  'ACPI: Core revision 20190816',
  'clocksource: refined-jiffies: mask: 0xffffffff max_cycles: 0xffffffff',
  'NET: Registered protocol family 16',
  'ACPI: bus type PCI registered',
  'PCI: Using configuration type 1 for base access',
  'SCSI subsystem initialized',
  'usbcore: registered new interface driver usbfs',
  'usbcore: registered new interface driver hub',
  'usbcore: registered new device driver usb',
  'NET: Registered protocol family 2',
  'TCP established hash table entries: 2048 (order: 1, 8192 bytes, linear)',
  'Serial: 8250/16550 driver, 4 ports, IRQ sharing enabled',
  '00:05: ttyS0 at I/O 0x3f8 (irq = 4, base_baud = 115200) is a 16550A',
  'usbcore: registered new interface driver usbhid',
  'usbhid: USB HID core driver',
  'NET: Registered protocol family 10',
  'virtio-pci 0000:00:07.0: virtio_pci: leaving for legacy driver',
  '9pnet: Installing 9P2000 support',
  'floppy0: no floppy controllers found',
  'blk_update_request: I/O error, dev fd0, sector 0 op 0x0:(READ) flags 0x0 phys_seg 1 prio class 0',
  'Buffer I/O error on dev fd0, logical block 0, async page read',
  'random: crng init done',
  'EXT4-fs (sda1): mounted filesystem with ordered data mode. Opts: (null)',
  'audit: type=1400 audit(1797154580.112:2): apparmor="STATUS" operation="profile_load" name="/usr/sbin/rsyslogd"',
]
const BOOT_SYS = [
  ['systemd[1]', 'systemd 249.11-0ubuntu3.12 running in system mode (+PAM +AUDIT +SELINUX +APPARMOR +IMA +SMACK +SECCOMP)'],
  ['systemd[1]', 'Detected virtualization bochs.'],
  ['systemd[1]', 'Hostname set to <testserv>.'],
  ['systemd[1]', 'Started Journal Service.'],
  ['systemd[1]', 'Starting Load Kernel Modules...'],
  ['systemd-modules-load[142]', 'Failed to find module \'msr\''],
  ['systemd[1]', 'systemd-modules-load.service: Main process exited, code=exited, status=1/FAILURE'],
  ['systemd[1]', 'systemd-modules-load.service: Failed with result \'exit-code\'.'],
  ['systemd[1]', 'Failed to start Load Kernel Modules.'],
  ['systemd[1]', 'Started Remount Root and Kernel File Systems.'],
  ['systemd[1]', 'Starting Create System Users...'],
  ['systemd[1]', 'Finished Create System Users.'],
  ['systemd[1]', 'Reached target Local File Systems.'],
  ['systemd[1]', 'Starting Network Configuration...'],
  ['systemd-networkd[301]', 'lo: Link UP'],
  ['systemd-networkd[301]', 'eth0: Link UP'],
  ['systemd-networkd[301]', 'eth0: Gained carrier'],
  ['systemd[1]', 'Started Network Configuration.'],
  ['systemd[1]', 'Started Network Name Resolution.'],
  ['systemd-resolved[318]', 'Positive Trust Anchors:'],
  ['systemd-resolved[318]', 'Using system hostname \'testserv\'.'],
  ['systemd[1]', 'Started System Logging Service.'],
  ['rsyslogd[402]', 'imuxsock: Acquired UNIX socket \'/run/systemd/journal/syslog\' (fd 3) from systemd.  [v8.2112.0]'],
  ['rsyslogd[402]', '[origin software="rsyslogd" swVersion="8.2112.0" x-pid="402" x-info="https://www.rsyslog.com"] start'],
  ['systemd[1]', 'Started Regular background program processing daemon.'],
  ['cron[405]', '(CRON) INFO (pidfile fd = 3)'],
  ['cron[405]', '(CRON) INFO (Running @reboot jobs)'],
  ['systemd[1]', 'Starting OpenBSD Secure Shell server...'],
  ['systemd[1]', 'Started OpenBSD Secure Shell server.'],
  ['systemd[1]', 'Starting Dispatcher daemon for systemd-networkd...'],
  ['networkd-dispatcher[410]', 'ERROR:Unknown interface index 2 seen even after reload'],
  ['networkd-dispatcher[410]', 'WARNING:Unknown index 2 seen, reloading interface list'],
  ['systemd[1]', 'Started Dispatcher daemon for systemd-networkd.'],
  ['systemd-logind[412]', 'New seat seat0.'],
  ['systemd[1]', 'Started User Login Management.'],
  ['systemd[1]', 'Started Serial Getty on ttyS0.'],
  ['systemd[1]', 'Reached target Login Prompts.'],
  ['systemd[1]', 'Reached target Multi-User System.'],
  ['systemd[1]', 'Startup finished in 2.104s (kernel) + 6.871s (userspace) = 8.975s.'],
]
/* things a quiet server logs while it runs */
const IDLE = [
  ['systemd[1]', 'Starting Daily apt download activities...'],
  ['systemd[1]', 'apt-daily.service: Deactivated successfully.'],
  ['systemd[1]', 'Finished Daily apt download activities.'],
  ['systemd[1]', 'Starting Cleanup of Temporary Directories...'],
  ['systemd[1]', 'systemd-tmpfiles-clean.service: Deactivated successfully.'],
  ['systemd[1]', 'Finished Cleanup of Temporary Directories.'],
  ['systemd-timesyncd[333]', 'Timed out waiting for reply from 185.125.190.57:123 (ntp.ubuntu.com).'],
  ['systemd-resolved[318]', 'Using degraded feature set UDP instead of UDP+EDNS0 for DNS server 10.0.2.3.'],
  ['systemd[1]', 'Starting Message of the Day...'],
  ['50-motd-news[1204]', ' * Strictly confined Kubernetes makes edge and IoT secure. Learn how MicroK8s'],
  ['systemd[1]', 'motd-news.service: Deactivated successfully.'],
  ['systemd[1]', 'Finished Message of the Day.'],
  ['kernel', 'TCP: request_sock_TCP: Possible SYN flooding on port 22. Sending cookies.  Check SNMP counters.'],
  ['systemd[1]', 'Starting Refresh fwupd metadata and update motd...'],
  ['fwupdmgr[1377]', 'Failed to connect to daemon: Error calling StartServiceByName for org.freedesktop.fwupd'],
  ['systemd[1]', 'fwupd-refresh.service: Main process exited, code=exited, status=1/FAILURE'],
  ['systemd[1]', 'fwupd-refresh.service: Failed with result \'exit-code\'.'],
  ['systemd[1]', 'Failed to start Refresh fwupd metadata and update motd.'],
  ['systemd[1]', 'Starting Rotate log files...'],
  ['systemd[1]', 'logrotate.service: Deactivated successfully.'],
  ['systemd[1]', 'Finished Rotate log files.'],
  ['systemd[1]', 'Starting Discard unused blocks on filesystems from /etc/fstab...'],
  ['fstrim[1630]', '/: 0 B (0 bytes) trimmed on /dev/sda1'],
  ['systemd[1]', 'fstrim.service: Deactivated successfully.'],
  ['snapd[655]', 'stateengine.go:149: state ensure error: Get "https://api.snapcraft.io/api/v1/snaps/sections": dial tcp: lookup api.snapcraft.io: Temporary failure in name resolution'],
]
const IPS = ['45.12.3.9', '103.77.22.140', '61.177.172.13', '218.92.0.112', '141.98.11.29']
const BAD = ['admin', 'test', 'oracle', 'ubuntu', 'pi', 'user', 'ftpuser', 'postgres']

/** Builds /var/log/syslog, auth.log and kern.log. `end` = the machine's "now". */
export function buildLogs(end = new Date()) {
  const r = rng(20261214), syslog = [], auth = [], kern = []
  const T = new Date(end.getTime() - 26 * 3600e3) // a day and a bit of history
  let t = T.getTime(), uptime = 0.0
  const at = () => stamp(new Date(t))
  // boot
  for (const k of KERNEL) { uptime += r() * 0.09; const l = `${at()} ${H} kernel: [${uptime.toFixed(6).padStart(12, ' ')}] ${k}`; syslog.push(l); kern.push(l) }
  for (const [p, m] of BOOT_SYS) { t += Math.round(r() * 400); syslog.push(`${at()} ${H} ${p}: ${m}`) }
  auth.push(`${at()} ${H} systemd-logind[412]: New seat seat0.`)
  auth.push(`${at()} ${H} sshd[421]: Server listening on 0.0.0.0 port 22.`, `${at()} ${H} sshd[421]: Server listening on :: port 22.`)
  auth.push(`${at()} ${H} login[455]: pam_unix(login:session): session opened for user ahmed(uid=1000) by LOGIN(uid=0)`)
  auth.push(`${at()} ${H} systemd-logind[412]: New session 1 of user ahmed.`)
  // a day of running: hourly cron, idle noise, ssh attempts, sudo
  let pid = 1500, idle = 0
  while (t < end.getTime() - 4 * 60e3) {
    t += Math.round((6 + r() * 14) * 60e3)
    if (t >= end.getTime() - 4 * 60e3) break
    if (new Date(t).getUTCMinutes() < 20 && r() < 0.6) {
      const p = ++pid
      syslog.push(`${at()} ${H} CRON[${p}]: (root) CMD (   cd / && run-parts --report /etc/cron.hourly)`)
      auth.push(`${at()} ${H} CRON[${p}]: pam_unix(cron:session): session opened for user root(uid=0) by (uid=0)`, `${at()} ${H} CRON[${p}]: pam_unix(cron:session): session closed for user root`)
    }
    const roll = r()
    if (roll < 0.42) { const [p, m] = IDLE[idle++ % IDLE.length]; syslog.push(`${at()} ${H} ${p}: ${m}`) }
    else if (roll < 0.62) {
      const ip = IPS[Math.floor(r() * IPS.length)], u = BAD[Math.floor(r() * BAD.length)], p = ++pid, port = 30000 + Math.floor(r() * 30000)
      auth.push(`${at()} ${H} sshd[${p}]: Invalid user ${u} from ${ip} port ${port}`,
        `${at()} ${H} sshd[${p}]: pam_unix(sshd:auth): authentication failure; logname= uid=0 euid=0 tty=ssh ruser= rhost=${ip}`,
        `${at()} ${H} sshd[${p}]: Failed password for invalid user ${u} from ${ip} port ${port} ssh2`,
        `${at()} ${H} sshd[${p}]: Connection closed by invalid user ${u} ${ip} port ${port} [preauth]`)
      if (r() < 0.25) syslog.push(`${at()} ${H} kernel: [UFW BLOCK] IN=eth0 OUT= SRC=${ip} DST=10.0.2.15 PROTO=TCP SPT=${port} DPT=23 WINDOW=1024 SYN`)
    } else if (roll < 0.7) {
      const p = ++pid, port = 50000 + Math.floor(r() * 9000)
      auth.push(`${at()} ${H} sshd[${p}]: Accepted password for ahmed from 10.0.2.2 port ${port} ssh2`,
        `${at()} ${H} sshd[${p}]: pam_unix(sshd:session): session opened for user ahmed(uid=1000) by (uid=0)`,
        `${at()} ${H} systemd-logind[412]: New session ${p - 1400} of user ahmed.`)
      syslog.push(`${at()} ${H} systemd[1]: Started Session ${p - 1400} of User ahmed.`)
    } else if (roll < 0.78) {
      const c = ['/usr/bin/apt update', '/usr/bin/systemctl status ssh', '/usr/bin/cat /etc/sudoers', '/usr/bin/tail -n 50 /var/log/syslog'][Math.floor(r() * 4)]
      auth.push(`${at()} ${H} sudo:    ahmed : TTY=pts/0 ; PWD=/home/ahmed ; USER=root ; COMMAND=${c}`,
        `${at()} ${H} sudo: pam_unix(sudo:session): session opened for user root(uid=0) by ahmed(uid=1000)`,
        `${at()} ${H} sudo: pam_unix(sudo:session): session closed for user root`)
    } else {
      syslog.push(`${at()} ${H} systemd[1]: Starting Clean php session files...`, `${at()} ${H} systemd[1]: phpsessionclean.service: Deactivated successfully.`)
    }
  }
  // the last minutes: the session the learner is in right now
  t = end.getTime() - 3 * 60e3
  syslog.push(`${at()} ${H} systemd[1]: Started Serial Getty on ttyS0.`, `${at()} ${H} systemd[1]: Started Session 1 of User ahmed.`)
  auth.push(`${at()} ${H} login[455]: pam_unix(login:session): session opened for user ahmed(uid=1000) by LOGIN(uid=0)`)
  const j = a => a.join('\n') + '\n'
  return { syslog: j(syslog), auth: j(auth), kern: j(kern) }
}

const SMB = `#
# Sample configuration file for the Samba suite for Debian GNU/Linux.
#
# This is the main Samba configuration file. You should read the
# smb.conf(5) manual page in order to understand the options listed
# here. Samba has a huge number of configurable options most of which
# are not shown in this example
#

#======================= Global Settings =======================

[global]

## Browsing/Identification ###

# Change this to the workgroup/NT-domain name your Samba server will part of
   workgroup = WORKGROUP

# server string is the equivalent of the NT Description field
   server string = %h server (Samba, Ubuntu)

#### Networking ####

;   interfaces = 127.0.0.0/8 eth0
;   bind interfaces only = yes

#### Debugging/Accounting ####

   log file = /var/log/samba/log.%m
   max log size = 1000
   logging = file
   panic action = /usr/share/samba/panic-action %d

####### Authentication #######

   server role = standalone server
   obey pam restrictions = yes
   unix password sync = yes
   passwd program = /usr/bin/passwd %u
   pam password change = yes
   map to guest = bad user

#======================= Share Definitions =======================

[printers]
   comment = All Printers
   browseable = no
   path = /var/spool/samba
   printable = yes
   guest ok = no
   read only = yes
   create mask = 0700

[print$]
   comment = Printer Drivers
   path = /var/lib/samba/printers
   browseable = yes
   read only = yes
   guest ok = no
`
const NETPLAN = `# This is the network config written by 'subiquity'
network:
  ethernets:
    eth0:
      dhcp4: true
  version: 2
`
const IFACES = `# interfaces(5) file used by ifup(8) and ifdown(8)
# Ubuntu 22.04 uses netplan (/etc/netplan/); this file is kept for the older lessons.
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet dhcp
`
const GRUB = `# If you change this file, run 'update-grub' afterwards to update
# /boot/grub/grub.cfg.
# For full documentation of the options in this file, see:
#   info -f grub -n 'Simple configuration'

GRUB_DEFAULT=0
GRUB_TIMEOUT_STYLE=hidden
GRUB_TIMEOUT=0
GRUB_DISTRIBUTOR=\`lsb_release -i -s 2> /dev/null || echo Debian\`
GRUB_CMDLINE_LINUX_DEFAULT="quiet splash"
GRUB_CMDLINE_LINUX=""

# Uncomment to disable graphical terminal (grub-pc only)
#GRUB_TERMINAL=console

# Uncomment if you don't want GRUB to pass "root=UUID=xxx" parameter to Linux
#GRUB_DISABLE_LINUX_UUID=true
`
const SUDOERS = `#
# This file MUST be edited with the 'visudo' command as root.
#
Defaults\tenv_reset
Defaults\tmail_badpass
Defaults\tsecure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
Defaults\tuse_pty

# User privilege specification
root\tALL=(ALL:ALL) ALL

# Members of the admin group may gain root privileges
%admin ALL=(ALL) ALL

# Allow members of group sudo to execute any command
%sudo\tALL=(ALL:ALL) ALL

@includedir /etc/sudoers.d
`
const GROUP = 'root:x:0:\ndaemon:x:1:\nbin:x:2:\nsys:x:3:\nadm:x:4:ahmed\ntty:x:5:\ndisk:x:6:\nlp:x:7:\nmail:x:8:\nnews:x:9:\nuucp:x:10:\nman:x:12:\nproxy:x:13:\nkmem:x:15:\ndialout:x:20:\ncdrom:x:24:\nsudo:x:27:ahmed\naudio:x:29:\nwww-data:x:33:\nbackup:x:34:\noperator:x:37:\nlist:x:38:\nirc:x:39:\nsrc:x:40:\nshadow:x:42:\nutmp:x:43:\nvideo:x:44:\nsasl:x:45:\nplugdev:x:46:\nstaff:x:50:\ngames:x:60:\nusers:x:100:\nnogroup:x:65534:\nsystemd-journal:x:101:\nsystemd-network:x:102:\nsystemd-resolve:x:103:\nssh:x:104:\ndocker:x:999:\nahmed:x:1000:\n'
const SOURCES = `deb http://archive.ubuntu.com/ubuntu jammy main restricted universe multiverse
deb http://archive.ubuntu.com/ubuntu jammy-updates main restricted universe multiverse
deb http://archive.ubuntu.com/ubuntu jammy-backports main restricted universe multiverse
deb http://security.ubuntu.com/ubuntu jammy-security main restricted universe multiverse
`
const MDADM = `# mdadm.conf
#
# !NB! Run update-initramfs -u after updating this file.
# !NB! This will ensure that initramfs has an uptodate copy.
#
# Please refer to mdadm.conf(5) for information about this file.
#

# by default (built-in), scan all partitions (/proc/partitions) and all
# containers for MD superblocks. alternatively, specify devices to scan, using
# wildcards if desired.
#DEVICE partitions containers

# automatically tag new arrays as belonging to the local system
HOMEHOST <system>

# instruct the monitoring daemon where to send mail alerts
MAILADDR root

# definitions of existing MD arrays
`
const CRONTAB = `# /etc/crontab: system-wide crontab
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

# m h dom mon dow user\tcommand
17 *\t* * *\troot    cd / && run-parts --report /etc/cron.hourly
25 6\t* * *\troot\ttest -x /usr/sbin/anacron || ( cd / && run-parts --report /etc/cron.daily )
47 6\t* * 7\troot\ttest -x /usr/sbin/anacron || ( cd / && run-parts --report /etc/cron.weekly )
52 6\t1 * *\troot\ttest -x /usr/sbin/anacron || ( cd / && run-parts --report /etc/cron.monthly )
#
`
const TEST = `Hello from testserv.
This is test.txt, a small practice file.
Try: cat test.txt, chmod 664 test.txt, ls -l test.txt
`

/**
 * Every file and folder to add. `sim: true` = only the simulated terminal needs it (the real Ubuntu has its own).
 * Folders come before the files inside them. mode is octal permission bits; uid/gid are numeric
 * (0 root, 4 adm, 1000 ahmed) and owner/group are the names the simulated terminal uses.
 */
export function practiceFiles(end = new Date()) {
  const L = buildLogs(end)
  const A = { uid: 1000, gid: 1000, owner: 'ahmed', group: 'ahmed' }
  const R = { uid: 0, gid: 0, owner: 'root', group: 'root' }
  const LOG = { uid: 0, gid: 4, owner: 'root', group: 'adm', mode: 0o640 } // like Ubuntu: readable by the adm group (ahmed is in it)
  return [
    { p: '/var/log/syslog', c: L.syslog, ...LOG },
    { p: '/var/log/auth.log', c: L.auth, ...LOG },
    { p: '/var/log/kern.log', c: L.kern, ...LOG },
    // system files the real Ubuntu already has; only the simulated terminal needs them (sim: true)
    { p: '/etc/sudoers', c: SUDOERS, ...R, mode: 0o440, sim: true },
    { p: '/etc/group', c: GROUP, ...R, mode: 0o644, sim: true },
    { p: '/etc/apt/sources.list', c: SOURCES, ...R, mode: 0o644, sim: true },
    { p: '/etc/kernel/postinst.d', dir: true, ...R, mode: 0o755, sim: true },
    { p: '/etc/kernel/postinst.d/initramfs-tools', c: '#!/bin/sh -e\n# update the initramfs for each new kernel\n', ...R, mode: 0o755, sim: true },
    { p: '/etc/mdadm/mdadm.conf', c: MDADM, ...R, mode: 0o644, sim: true },
    { p: '/etc/crontab', c: CRONTAB, ...R, mode: 0o644, sim: true },
    ...['cron.d', 'cron.daily', 'cron.hourly', 'cron.monthly', 'cron.weekly'].map(d => ({ p: '/etc/' + d, dir: true, ...R, mode: 0o755, sim: true })),
    { p: '/mnt', dir: true, ...R, mode: 0o755, sim: true },
    { p: '/proc/mdstat', c: 'Personalities : \nunused devices: <none>\n', ...R, mode: 0o444, sim: true },
    { p: '/etc/samba', dir: true, ...R, mode: 0o755 },
    { p: '/etc/samba/smb.conf', c: SMB, ...R, mode: 0o644 },
    { p: '/etc/netplan', dir: true, ...R, mode: 0o755 },
    { p: '/etc/netplan/00-installer-config.yaml', c: NETPLAN, ...R, mode: 0o600 },
    { p: '/etc/network', dir: true, ...R, mode: 0o755 },
    { p: '/etc/network/interfaces', c: IFACES, ...R, mode: 0o644 },
    { p: '/etc/default', dir: true, ...R, mode: 0o755 },
    { p: '/etc/default/grub', c: GRUB, ...R, mode: 0o644 },
    // practice files used by the lessons (test.txt, test36, script.sh ...)
    { p: '/home/ahmed/test.txt', c: TEST, ...A, mode: 0o644 },
    { p: '/home/ahmed/test36', c: 'ACL practice file\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/script.sh', c: '#!/bin/bash\necho "Hello from script.sh"\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/old.txt', c: 'rename me with: mv old.txt new.txt\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/file', c: 'chown practice file\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/New folder (2)', dir: true, ...A, mode: 0o755 },
    { p: '/home/ahmed/New folder (2)/notes.txt', c: 'You made it into a folder with spaces in its name.\n', ...A, mode: 0o644 },
    // copy/move lesson: these start in ~/practice and get copied or moved to ~
    { p: '/home/ahmed/practice', dir: true, ...A, mode: 0o755 },
    { p: '/home/ahmed/practice/test1', c: 'copy me with: cp test1 ~\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/practice/moveme', c: 'move me with: mv moveme ~\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/practice/copyme', dir: true, ...A, mode: 0o755 },
    { p: '/home/ahmed/practice/copyme/a.txt', c: 'first file inside copyme\n', ...A, mode: 0o644 },
    { p: '/home/ahmed/practice/copyme/b.txt', c: 'second file inside copyme\n', ...A, mode: 0o644 },
  ]
}

/** The image is a minimal Ubuntu without rsyslog, so /var/log has no syslog/auth.log, and the lessons' practice
    files (test.txt, smb.conf, ...) are not there either. realLinux.js calls this with the emulator's 9p file system
    right after the saved state loads, before the learner types anything (the guest dropped its caches before the state was
    saved, so it reads these fresh). Runs again after "new machine", because restoring the state restores the disk. */
export function seedFs(fs) {
  if (!fs) return
  try {
    // the machine's clock is the one saved in the state, not today: date the logs against it
    const clock = ['/home/ahmed/.cache', '/home/ahmed/.sudo_as_admin_successful', '/var/log/wtmp']
      .map(p => fs.SearchPath(p).id).filter(id => id >= 0).map(id => fs.inodes[id].mtime || 0)
    const now = Math.max(0, ...clock) || Math.floor(Date.now() / 1000)
    const enc = new TextEncoder()
    for (const f of practiceFiles(new Date(now * 1000))) {
      if (f.sim) continue
      const at = fs.SearchPath(f.p)
      if (at.id >= 0 || at.parentid < 0) continue // already there (never overwrite), or no parent folder
      const name = f.p.slice(f.p.lastIndexOf('/') + 1)
      let id
      if (f.dir) id = fs.CreateDirectory(name, at.parentid)
      else { id = fs.CreateFile(name, at.parentid); const data = enc.encode(f.c); fs.inodes[id].size = data.length; fs.set_data(id, data) }
      const n = fs.inodes[id]
      n.uid = f.uid; n.gid = f.gid
      n.mode = (n.mode & ~0o7777) | f.mode
      n.mtime = n.ctime = n.atime = now - 60
    }
  } catch (err) { console.warn('[linux] could not add the practice files', err) }
}
