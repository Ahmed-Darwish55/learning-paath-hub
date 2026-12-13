/* Ubuntu Server 14.04 installer, screen by screen, as it appears in the course video (lesson 1.6).
 * Every screen is data: what the real installer shows (English, word for word where the video shows it),
 * how it reacts to each choice (including the wrong ones: they behave like the real thing), and where it goes next.
 * The component (src/components/InstallSim.jsx) only draws these and moves the cursor. */

export const LANGS = [
  ['C', 'No localization'], ['Albanian', 'Shqip'], ['Arabic', 'عربي'], ['Asturian', 'Asturianu'], ['Basque', 'Euskara'],
  ['Belarusian', 'Беларуская'], ['Bosnian', 'Bosanski'], ['Bulgarian', 'Български'], ['Catalan', 'Català'],
  ['Chinese (Simplified)', '中文(简体)'], ['Chinese (Traditional)', '中文(繁體)'], ['Croatian', 'Hrvatski'], ['Czech', 'Čeština'],
  ['Danish', 'Dansk'], ['Dutch', 'Nederlands'], ['English', 'English'], ['Esperanto', 'Esperanto'], ['Estonian', 'Eesti'],
  ['Finnish', 'Suomi'], ['French', 'Français'], ['Galician', 'Galego'], ['German', 'Deutsch'], ['Greek', 'Ελληνικά'],
  ['Hebrew', 'עברית'], ['Hungarian', 'Magyar'], ['Icelandic', 'Íslenska'], ['Indonesian', 'Bahasa Indonesia'], ['Irish', 'Gaeilge'],
  ['Italian', 'Italiano'], ['Japanese', '日本語'], ['Kazakh', 'Қазақ'], ['Korean', '한국어'], ['Kurdish', 'Kurdî'], ['Latvian', 'Latviski'],
  ['Lithuanian', 'Lietuviškai'], ['Macedonian', 'Македонски'], ['Norwegian Bokmaal', 'Norsk bokmål'], ['Persian', 'فارسی'],
  ['Polish', 'Polski'], ['Portuguese', 'Português'], ['Portuguese (Brazil)', 'Português do Brasil'], ['Romanian', 'Română'],
  ['Russian', 'Русский'], ['Serbian', 'Српски'], ['Slovak', 'Slovenčina'], ['Slovenian', 'Slovenščina'], ['Spanish', 'Español'],
  ['Swedish', 'Svenska'], ['Thai', 'ภาษาไทย'], ['Turkish', 'Türkçe'], ['Ukrainian', 'Українська'], ['Vietnamese', 'Tiếng Việt']
]
const SHORT = ['Antigua and Barbuda', 'Australia', 'Botswana', 'Canada', 'Hong Kong', 'India', 'Ireland', 'New Zealand', 'Nigeria', 'Philippines', 'Singapore', 'South Africa', 'United Kingdom', 'United States', 'Zambia', 'Zimbabwe', 'other']
const REGIONS = {
  Africa: ['Algeria', 'Egypt', 'Ethiopia', 'Kenya', 'Libya', 'Morocco', 'Sudan', 'Tunisia'],
  Asia: ['Bahrain', 'Iraq', 'Jordan', 'Kuwait', 'Lebanon', 'Oman', 'Qatar', 'Saudi Arabia', 'Syria', 'United Arab Emirates', 'Yemen'],
  Europe: ['France', 'Germany', 'Italy', 'Netherlands', 'Spain', 'Sweden', 'Turkey'],
  'North America': ['Mexico', 'United States', 'Canada'],
}
export const TZ = {
  'United States': 'America/New_York', 'United Kingdom': 'Europe/London', Canada: 'America/Toronto', Australia: 'Australia/Sydney', India: 'Asia/Kolkata', Ireland: 'Europe/Dublin',
  Egypt: 'Africa/Cairo', 'Saudi Arabia': 'Asia/Riyadh', 'United Arab Emirates': 'Asia/Dubai', Kuwait: 'Asia/Kuwait', Qatar: 'Asia/Qatar', Jordan: 'Asia/Amman', Morocco: 'Africa/Casablanca',
  Germany: 'Europe/Berlin', France: 'Europe/Paris', Turkey: 'Europe/Istanbul'
}
const US_TZ = ['Eastern', 'Central', 'Mountain', 'Pacific', 'Alaska', 'Hawaii', 'Arizona', 'East Indiana', 'Samoa']
const KBD_COUNTRY = ['Albanian', 'Arabic', 'Armenian', 'Belarusian', 'Bosnian', 'Bulgarian', 'Chinese', 'Croatian', 'Czech', 'Danish', 'Dutch', 'English (UK)', 'English (US)', 'Estonian', 'French', 'German', 'Greek', 'Hungarian', 'Italian', 'Persian', 'Russian', 'Spanish', 'Turkish']
const KBD_LAYOUT = ['English (US)', 'English (US) - Cherokee', 'English (US) - English (Colemak)', 'English (US) - English (Dvorak)', 'English (US) - English (US, alternative international)', 'English (US) - English (US, international with dead keys)', 'English (US) - English (international AltGr dead keys)']
export const TASKS = ['OpenSSH server', 'DNS server', 'LAMP server', 'Mail server', 'PostgreSQL database', 'Print server', 'Samba file server', 'Tomcat Java server', 'Virtual Machine host', 'Manual package selection']
const RESERVED = ['root', 'daemon', 'bin', 'sys', 'sync', 'games', 'man', 'lp', 'mail', 'news', 'uucp', 'proxy', 'www-data', 'backup', 'list', 'irc', 'gnats', 'nobody', 'admin', 'sudo', 'adm', 'syslog']
export const DISK = 'SCSI3 (0,0,0) (sda) - 120.0 GB ATA Hitachi HTS54161'

const HOSTNAME_OK = v => /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(v)
const country = a => a.country || 'United States'

/** Each screen: kind + what it shows + go(value, answers) → next id (or [id, patch-to-answers]). `st` = learning stage (see STAGES). */
export function screen(id, a) {
  switch (id) {
    /* ---------- the machine itself ---------- */
    case 'off': return { kind: 'off', st: 'boot' }
    case 'post': return { kind: 'post', st: 'boot', go: k => k === 'f12' ? 'biosmenu' : 'nodisk' }
    case 'nodisk': return { kind: 'black', st: 'boot', lines: ['Reboot and Select proper Boot device', 'or Insert Boot Media in selected Boot device and press a key_'], go: () => 'post', why: 'nodisk' }
    case 'floppy': return { kind: 'black', st: 'boot', lines: ['Floppy disk(s) fail (40)', '', 'Press F1 to Resume_'], go: () => 'post', why: 'floppy' }
    case 'pxe': return { kind: 'black', st: 'boot', lines: ['Intel(R) Boot Agent GE v1.3.21', 'Copyright (C) 1997-2008, Intel Corporation', '', 'CLIENT MAC ADDR: 00 1B 38 4A 2C 7E  GUID: 4C4C4544-0036-5910-8031-B4C04F4D3258', 'DHCP...|', 'PXE-E51: No DHCP or proxyDHCP offers were received.', '', 'PXE-M0F: Exiting Intel Boot Agent.', '', 'Press any key to reboot_'], go: () => 'post', why: 'pxe' }
    case 'biosmenu': return {
      kind: 'bios', st: 'boot',
      items: ['1. Floppy Disk Drive', '2. Drive0: Hitachi HTS541612J9SA00', '3. CD/DVD Drive', '4. USB HDD: Kingston DataTraveler 3.0', '5. NETWORK: B02 D00 Yukon PXE'], def: 0,
      go: i => [ 'floppy', 'nodisk', 'iso', 'iso', 'pxe' ][i], save: i => ({ media: i === 3 ? 'usb' : 'cd' })
    }
    case 'iso': return {
      kind: 'iso', st: 'menu',
      items: ['Install Ubuntu Server', 'Multiple server install with MAAS', 'Check disc for defects', 'Test memory', 'Boot from first hard disk', 'Rescue a broken system'], def: 0,
      go: i => ['p-boot', 'maas', 'p-check', 'memtest', 'nodisk', 'rescue'][i]
    }
    case 'maas': return note('menu', '[!] Install with MAAS', ['MAAS (Metal as a Service) turns this machine into a cloud region and rack controller that deploys other servers over the network.', 'It needs a network with other servers to manage. For a single server choose "Install Ubuntu Server" instead.'], () => 'iso', { back: 'iso' })
    case 'rescue': return note('menu', '[!] Rescue mode', ['This system is in rescue mode. The installer will now ask a few basic questions, then give you a shell on an existing installation so you can repair it.', '', 'There is no installed system on this disk yet, so there is nothing to rescue.'], () => 'iso', { back: 'iso' })
    case 'p-check': return { kind: 'progress', st: 'menu', title: 'Checking integrity', steps: ['Checking the CD-ROM...', 'Checking ./pool/main/l/linux/linux-image-4.4.0-31-generic_4.4.0-31.50~14.04.1_amd64.deb', 'Checking ./pool/main/o/openssh/openssh-server_6.6p1-2ubuntu2.7_amd64.deb', 'Checking ./dists/trusty/Release'], dur: 4200, go: () => 'checkok' }
    case 'checkok': return note('menu', '[!] Check the integrity of the CD-ROM', ['Integrity test successful', '', 'The CD-ROM integrity test was successful. The CD-ROM is valid.'], () => 'iso')
    case 'memtest': return { kind: 'memtest', st: 'menu', go: () => 'post' }
    case 'p-boot': return { kind: 'progress', st: 'menu', title: 'Loading', bare: true, steps: ['Loading /install/vmlinuz', 'Loading /install/initrd.gz', 'Starting the installer...'], dur: 1800, go: () => 'lang' }

    /* ---------- language, location, keyboard ---------- */
    case 'lang': return {
      kind: 'list', st: 'lang', title: '[!!] Select a language', two: true,
      text: ['Choose the language to be used for the installation process. The selected language will also be the default language for the installed system.'],
      prompt: 'Language:', items: LANGS.map(([e, n]) => [e, n]), def: LANGS.findIndex(l => l[0] === 'English'), back: 'iso',
      go: i => ['loc', { language: LANGS[i][0] }]
    }
    case 'loc': return {
      kind: 'list', st: 'loc', title: '[!!] Select your location',
      text: ['The selected location will be used to set your time zone and also for example to help select the system locale. Normally this should be the country where you live.', 'This is a shortlist of locations based on the language you selected. Choose "other" if your location is not listed.'],
      prompt: 'Country, territory or area:', items: SHORT, def: SHORT.indexOf('United States'), back: 'lang',
      go: i => SHORT[i] === 'other' ? 'region' : ['kbd', { country: SHORT[i], locale: 'en_US.UTF-8' }]
    }
    case 'region': {
      const r = Object.keys(REGIONS)
      return { kind: 'list', st: 'loc', title: '[!!] Select your location', text: ['Listed are locations for: other. Use the <Go Back> option to select a different continent or region if your location is not listed.'], prompt: 'Continent or region:', items: r, def: 0, back: 'loc', go: i => ['country', { region: r[i] }] }
    }
    case 'country': {
      const c = REGIONS[a.region || 'Africa']
      return { kind: 'list', st: 'loc', title: '[!!] Select your location', text: ['Listed are locations for: ' + (a.region || 'Africa') + '. Use the <Go Back> option to select a different continent or region if your location is not listed.'], prompt: 'Country, territory or area:', items: c, def: 0, back: 'region', go: i => ['locale', { country: c[i] }] }
    }
    case 'locale': {
      const l = ['Antigua and Barbuda - en_AG.UTF-8', 'Australia - en_AU.UTF-8', 'Botswana - en_BW.UTF-8', 'Canada - en_CA.UTF-8', 'Hong Kong - en_HK.UTF-8', 'India - en_IN', 'Ireland - en_IE.UTF-8', 'New Zealand - en_NZ.UTF-8', 'Nigeria - en_NG', 'Philippines - en_PH.UTF-8', 'Singapore - en_SG.UTF-8', 'South Africa - en_ZA.UTF-8', 'United Kingdom - en_GB.UTF-8', 'United States - en_US.UTF-8', 'Zambia - en_ZM', 'Zimbabwe - en_ZW.UTF-8']
      return { kind: 'list', st: 'loc', title: '[!] Configure locales', text: [`There is no locale defined for the combination of language and country you have selected. You can now select your preference from the locales available for the selected language. The locale that will be used is listed in the second column.`], prompt: 'Country to base default locale settings on:', items: l, def: 13, back: 'country', go: i => ['kbd', { locale: l[i].split(' - ')[1] }] }
    }
    case 'kbd': return yesno('kbd', '[!] Configure the keyboard', ['You can try to have your keyboard layout detected by pressing a series of keys. If you do not want to do this, you will be able to select your keyboard layout from a list.'], 'Detect keyboard layout?', 1, y => y ? 'kdet1' : 'kbdc', 'loc')
    case 'kdet1': return { kind: 'detect', st: 'kbd', title: '[!] Configure the keyboard', text: ['Please press one of the following keys:'], keys: 'z  ж  ζ', go: () => 'kdet2', back: 'kbd' }
    case 'kdet2': return yesno('kbd', '[!] Configure the keyboard', ['Is the following key present on your keyboard?', '', '        ü'], '', 1, () => 'kdet3', 'kbd')
    case 'kdet3': return note('kbd', '[!] Configure the keyboard', ['Keyboard layout detection complete', '', 'Based on the keys you pressed, your keyboard layout appears to be "us". If this is not correct, you can go back and select your layout from the full list instead.', '', 'Detected keyboard layout: us'], () => ['p-net', { kbd: 'English (US)' }], { back: 'kbd' })
    case 'kbdc': return { kind: 'list', st: 'kbd', title: '[!] Configure the keyboard', text: ['The layout of keyboards varies per country, with some countries having multiple common layouts. Please select the country of origin for the keyboard of this computer.'], prompt: 'Country of origin for the keyboard:', items: KBD_COUNTRY, def: KBD_COUNTRY.indexOf('English (US)'), back: 'kbd', go: i => ['kbdl', { kbdc: KBD_COUNTRY[i] }] }
    case 'kbdl': {
      const l = a.kbdc && a.kbdc !== 'English (US)' ? [a.kbdc, a.kbdc + ' - ' + a.kbdc + ' (legacy)', a.kbdc + ' - ' + a.kbdc + ' (phonetic)'] : KBD_LAYOUT
      return { kind: 'list', st: 'kbd', title: '[!] Configure the keyboard', text: ['Please select the layout matching the keyboard for this machine.'], prompt: 'Keyboard layout:', items: l, def: 0, back: 'kbdc', go: i => ['p-net', { kbd: l[i] }] }
    }

    /* ---------- network ---------- */
    case 'p-net': return { kind: 'progress', st: 'net', title: 'Detecting network hardware', steps: ['Loading additional components', 'Retrieving ethdetect', 'Detecting network hardware', 'Loading module e1000e for Marvell Technology Group Ltd.'], dur: 2600, go: () => 'net' }
    case 'net': {
      const it = ['eth0: Marvell Technology Group Ltd. 88E8055 PCI-E Gigabit Ethernet Controller', 'wlan0: Qualcomm Atheros AR242x / AR542x Wireless Network Adapter (PCI-Express) (wireless)']
      return { kind: 'list', st: 'net', title: '[!!] Configure the network', text: ['Your system has multiple network interfaces. Choose the one to use as the primary network interface during the installation. If possible, the first connected network interface found has been selected.'], prompt: 'Primary network interface:', items: it, def: 0, back: 'kbd', go: i => i ? ['essid', { nic: 'wlan0' }] : ['p-dhcp', { nic: 'eth0' }] }
    }
    case 'essid': return input('net', '[!] Configure the network', ['wlan0 is a wireless network interface. Please enter the name (the ESSID) of the wireless network you would like wlan0 to use. If you would like to use any available network, leave this field blank.'], 'Wireless ESSID for wlan0:', '', v => ['wtype', { essid: v }], 'net')
    case 'wtype': return { kind: 'list', st: 'net', title: '[!] Configure the network', text: ['Choose WEP/Open if the network is open or secured with WEP. Choose WPA/WPA2 if the network is protected with WPA/WPA2 PSK (Pre-Shared Key).'], prompt: 'Wireless network type for wlan0:', items: ['WEP/Open Network', 'WPA/WPA2 PSK'], def: 1, back: 'essid', go: i => i ? 'wpa' : 'wep' }
    case 'wep': return input('net', '[!] Configure the network', ['If applicable, please enter the WEP security key for the wireless device wlan0. There are two ways to do this:', 'If your WEP key is in the format "nnnn-nnnn-nn", "nn:nn:nn:nn:nn:nn:nn:nn", or "nnnnnnnn", where n is a number, just enter it as it is into this field.', 'If there is no WEP key for your network, leave this field blank.'], 'WEP key for wireless device wlan0:', '', () => 'p-dhcp', 'wtype')
    case 'wpa': return input('net', '[!] Configure the network', ['You need to specify a WPA/WPA2 passphrase for the wireless network. This should be between 8 and 63 characters long.'], 'WPA/WPA2 passphrase for wireless device wlan0:', '', v => v.length < 8 || v.length > 63 ? 'wpabad' : 'p-dhcp', 'wtype', { pw: true })
    case 'wpabad': return note('net', '[!!] Configure the network', ['Invalid passphrase', '', 'The WPA/WPA2 PSK passphrase was either too long (more than 64 characters) or too short (less than 8 characters).'], () => 'wpa')
    case 'p-dhcp': return { kind: 'progress', st: 'net', title: 'Configuring the network with DHCP', steps: ['Configuring the network with DHCP', 'This may take some time.', 'Received address 192.168.1.20 from 192.168.1.1'], dur: 2400, go: () => 'host' }
    case 'host': return input('host', '[!] Configure the network', ['Please enter the hostname for this system.', 'The hostname is a single word that identifies your system to the network. If you don\'t know what your hostname should be, consult your network administrator. If you are setting up your own home network, you can make something up here.'], 'Hostname:', a.host || 'ubuntu', v => HOSTNAME_OK(v) ? ['p-users', { host: v }] : 'hostbad', 'net')
    case 'hostbad': return note('host', '[!!] Configure the network', ['The name you provided is not valid.', '', 'A valid hostname may contain only the numbers 0-9, upper and lowercase letters (A-Z and a-z), and the minus sign. It must be at most 63 characters long, and may not begin or end with a minus sign.'], () => 'host')
    case 'p-users': return { kind: 'progress', st: 'host', title: 'Loading additional components', steps: ['Retrieving user-setup-udeb', 'Retrieving clock-setup', 'Setting up the clock'], dur: 1400, go: () => 'fullname' }

    /* ---------- user + password ---------- */
    case 'fullname': return input('user', '[!!] Set up users and passwords', ['A user account will be created for you to use instead of the root account for non-administrative activities.', 'Please enter the real name of this user. This information will be used for instance as default origin for emails sent by this user as well as any program which displays or uses the user\'s real name. Your full name is a reasonable choice.'], 'Full name for the new user:', a.fullname || '', v => ['username', { fullname: v }], 'host')
    case 'username': {
      const d = (a.fullname || '').trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9]/g, '') || ''
      return input('user', '[!!] Set up users and passwords', ['Select a username for the new account. Your first name is a reasonable choice. The username should start with a lower-case letter, which can be followed by any combination of numbers and more lower-case letters.'], 'Username for your account:', a.user || d, v => !/^[a-z][-a-z0-9_]*$/.test(v) ? 'userbad' : RESERVED.includes(v) ? 'userres' : ['pass', { user: v }], 'fullname')
    }
    case 'userbad': return note('user', '[!!] Set up users and passwords', ['Invalid username', '', 'The username you entered is invalid. Note that usernames must start with a lower-case letter, which can be followed by any combination of numbers and more lower-case letters, and must be no more than 32 characters long.'], () => 'username')
    case 'userres': return note('user', '[!!] Set up users and passwords', ['Reserved username', '', 'The username you entered (' + (a._last || '') + ') is reserved for use by the system. Please select a different one.'], () => 'username')
    case 'pass': return input('pass', '[!!] Set up users and passwords', ['A good password will contain a mixture of letters, numbers and punctuation and should be changed at regular intervals.'], 'Choose a password for the new user:', '', v => !v ? 'passempty' : ['pass2', { pw: v }], 'username', { pw: true })
    case 'passempty': return note('pass', '[!!] Set up users and passwords', ['Empty password', '', 'You entered an empty password, which is not allowed. Please choose a non-empty password.'], () => 'pass')
    case 'pass2': return input('pass', '[!!] Set up users and passwords', ['Please enter the same user password again to verify you have typed it correctly.'], 'Re-enter password to verify:', '', v => v !== a.pw ? 'passdiff' : a.pw.length < 8 ? 'weak' : 'enc', 'pass', { pw: true })
    case 'passdiff': return note('pass', '[!!] Set up users and passwords', ['Password input error', '', 'The two passwords you entered were not the same. Please try again.'], () => ['pass', { pw: '' }])
    case 'weak': return yesno('pass', '[!] Set up users and passwords', ['You entered a password that consists of less than eight characters, which is considered too weak. You should choose a stronger password.'], 'Use weak password?', 1, y => y ? 'enc' : 'pass', 'pass')
    case 'enc': return yesno('enc', '[!] Set up users and passwords', ['You may configure your home directory for encryption, such that any files stored there remain private even if your computer is stolen.', 'The system will seamlessly mount your encrypted home directory each time you login and automatically unmount when you log out of all active sessions.'], 'Encrypt your home directory?', 1, y => ['p-clock', { encHome: y }], 'pass')

    /* ---------- clock ---------- */
    case 'p-clock': return { kind: 'progress', st: 'enc', title: 'Configuring the clock', steps: ['Getting the time from a network time server...', 'Setting the clock'], dur: 1800, go: () => 'tz' }
    case 'tz': {
      const z = TZ[country(a)] || 'America/New_York'
      const nice = country(a) === 'United States' ? 'Eastern' : z
      return yesno('enc', '[!] Configure the clock', [`Based on your present physical location, your time zone is ${nice}.`, 'If this is not correct, you can select from a full list of time zones instead.'], 'Is this time zone correct?', 0, y => y ? ['p-disk', { tz: nice }] : 'tzlist', 'enc')
    }
    case 'tzlist': {
      const l = country(a) === 'United States' ? US_TZ : [TZ[country(a)] || 'UTC', 'UTC']
      return { kind: 'list', st: 'enc', title: '[!] Configure the clock', text: ['If the desired time zone is not listed, then please go back to the step "Choose language" and select a country that uses the desired time zone (the country where you live or are located).'], prompt: 'Select your time zone:', items: l, def: 0, back: 'tz', go: i => ['p-disk', { tz: l[i] }] }
    }

    /* ---------- disks ---------- */
    case 'p-disk': return { kind: 'progress', st: 'part', title: 'Detecting disks and all other hardware', steps: ['Detecting hardware, please wait...', 'Loading module ahci', 'Starting up the partitioner', 'Scanning disks...'], dur: 2200, go: () => 'part' }
    case 'part': {
      const it = ['Guided - use entire disk', 'Guided - use entire disk and set up LVM', 'Guided - use entire disk and set up encrypted LVM', 'Manual']
      return { kind: 'list', st: 'part', title: '[!!] Partition disks', text: ['The installer can guide you through partitioning a disk (using different standard schemes) or, if you prefer, you can do it manually. With guided partitioning you will still have a chance later to review and customise the results.', 'If you choose guided partitioning for an entire disk, you will next be asked which disk should be used.'], prompt: 'Partitioning method:', items: it, def: 1, back: 'tz', go: i => i === 3 ? ['manual', { scheme: 'manual' }] : ['disk', { scheme: ['plain', 'lvm', 'crypt'][i] }] }
    }
    case 'manual': {
      const it = ['Guided partitioning', 'Configure iSCSI volumes', ' ', DISK, ' ', 'Undo changes to partitions', 'Finish partitioning and write changes to disk']
      return { kind: 'list', st: 'part', title: '[!!] Partition disks', text: ['This is an overview of your currently configured partitions and mount points. Select a partition to modify its settings (file system, mount point, etc.), a free space to create partitions, or a device to initialize its partition table.'], items: it, def: 0, back: 'part', go: i => i === 0 ? 'part' : i === 6 ? 'noroot' : i === 3 ? 'newtable' : 'manual' }
    }
    case 'newtable': return yesno('part', '[!] Partition disks', ['You have selected an entire device to partition. If you proceed with creating a new partition table on the device, then all current partitions will be removed.', 'Note that you will be able to undo this operation later if you wish.'], 'Create new empty partition table on this device?', 1, () => 'manual', 'manual')
    case 'noroot': return note('part', '[!!] Partition disks', ['No root file system is defined.', '', 'Please correct this from the partitioning menu.'], () => 'manual')
    case 'disk': return { kind: 'list', st: 'disk', title: '[!!] Partition disks', text: ['Note that all data on the disk you select will be erased, but not before you have confirmed that you really want to make the changes.'], prompt: 'Select disk to partition:', items: [DISK], def: 0, back: 'part', go: () => a.scheme === 'plain' ? 'write' : 'lvmwrite' }
    case 'lvmwrite': return yesno('disk', '[!] Partition disks', ['Before the Logical Volume Manager can be configured, the current partitioning scheme has to be written to disk. These changes cannot be undone.', 'After the Logical Volume Manager is configured, no additional changes to the partitioning scheme of disks containing physical volumes are allowed during the installation. Please decide if you are satisfied with the current partitioning scheme before continuing.', '', 'The partition tables of the following devices are changed:', '   ' + DISK.split(' - ')[0]], 'Write the changes to disks and configure LVM?', 1, y => y ? (a.scheme === 'crypt' ? 'p-erase' : 'lvmsize') : 'part', 'disk')
    case 'p-erase': return { kind: 'progress', st: 'disk', title: 'Partition disks', steps: ['Erasing data on SCSI3 (0,0,0), partition #5 (sda)...'], dur: 3000, skip: true, go: () => 'cryptpw' }
    case 'cryptpw': return input('disk', '[!!] Partition disks', ['You need to choose a passphrase to encrypt SCSI3 (0,0,0), partition #5 (sda).', 'The overall strength of the encryption depends strongly on this passphrase, so you should take care to choose a passphrase that is not easy to guess.', 'A good passphrase should contain a mixture of letters, numbers and punctuation. Passphrases are recommended to have a length of 20 or more characters.'], 'Encryption passphrase:', '', v => v ? ['lvmsize', { crypt: v }] : 'cryptempty', 'disk', { pw: true })
    case 'cryptempty': return note('disk', '[!!] Partition disks', ['Empty passphrase', '', 'You entered an empty passphrase, which is not allowed. Please choose a non-empty passphrase.'], () => 'cryptpw')
    case 'lvmsize': return input('disk', '[!] Partition disks', ['You may use the whole volume group for guided partitioning, or part of it. If you use only part of it, or if you add more disks later, then you will be able to grow logical volumes later using the LVM tools, so using a smaller part of the volume group at installation time may offer more flexibility.', 'The minimum size of the selected partitioning recipe is 1.8 GB (or 1%); please note that the packages you choose to install may require more space than this. The maximum available size is 119.8 GB.', 'Hint: "max" can be used as a shortcut to specify the maximum size, or enter a percentage (e.g. "20%") to use that percentage of the maximum size.'], 'Amount of volume group to use for guided partitioning:', '119.8 GB', v => /^(max|\d+(\.\d+)?\s*(GB|MB|%))$/i.test(v.trim()) ? ['write', { lvsize: v }] : 'lvmbad', 'disk')
    case 'lvmbad': return note('disk', '[!!] Partition disks', ['Invalid input', '', 'The size entered is invalid. Use a number followed by GB, MB or %, or "max".'], () => 'lvmsize')
    case 'write': {
      const lvm = a.scheme === 'lvm' || a.scheme === 'crypt'
      const parts = lvm
        ? ['   LVM VG ' + (a.host || 'ubuntu') + '-vg, LV root as ext4', '   LVM VG ' + (a.host || 'ubuntu') + '-vg, LV swap_1 as swap', '   partition #1 of SCSI3 (0,0,0) (sda) as ext2']
        : ['   partition #1 of SCSI3 (0,0,0) (sda) as ext4', '   partition #5 of SCSI3 (0,0,0) (sda) as swap']
      return yesno('write', '[!!] Partition disks', ['If you continue, the changes listed below will be written to the disks. Otherwise, you will be able to make further changes manually.', 'WARNING: This will destroy all data on any partitions you have removed as well as on the partitions that are going to be formatted.', '', 'The partition tables of the following devices are changed:', '   SCSI3 (0,0,0) (sda)', '', 'The following partitions are going to be formatted:', ...parts], 'Write the changes to disks?', 1, y => y ? 'p-base' : 'part', 'disk')
    }
    case 'p-base': return { kind: 'progress', st: 'write', title: 'Installing the system', steps: ['Creating ext4 file system for / in partition #1 of SCSI3 (0,0,0) (sda)...', 'Creating swap space in partition #5 of SCSI3 (0,0,0) (sda)...', 'Retrieving Release file', 'Extracting base-files...', 'Unpacking libc6...', 'Unpacking bash...', 'Installing the base system', 'Configuring coreutils...', 'Selecting the kernel to install...', 'Installing the kernel: linux-generic', 'Installing the kernel - unpacking initramfs-tools'], dur: 7000, skip: true, go: () => 'proxy' }

    /* ---------- apt, updates, software ---------- */
    case 'proxy': return input('proxy', '[!] Configure the package manager', ['If you need to use a HTTP proxy to access the outside world, enter the proxy information here. Otherwise, leave this blank.', 'The proxy information should be given in the standard form of "http://[[user][:pass]@]host[:port]/".'], 'HTTP proxy information (blank for none):', '', v => !v.trim() || /^https?:\/\/\S+$/.test(v.trim()) ? ['p-apt', { proxy: v.trim() }] : 'proxybad', 'write')
    case 'proxybad': return note('proxy', '[!!] Configure the package manager', ['Bad archive mirror', '', 'An error has been detected while trying to use the specified Ubuntu archive mirror through the proxy "' + (a._last || '') + '". The proxy must look like http://host:port/.'], () => 'proxy')
    case 'p-apt': return { kind: 'progress', st: 'proxy', title: 'Configuring apt', steps: ['Scanning the mirror...', 'Retrieving file 1 of 5', 'Retrieving file 3 of 5', 'Retrieving file 5 of 5', 'Running tasksel...'], dur: 2600, go: () => 'upd' }
    case 'upd': {
      const it = ['No automatic updates', 'Install security updates automatically', 'Manage system with Landscape']
      return { kind: 'list', st: 'upd', title: '[!] Configuring tasksel', text: ['Applying updates on a frequent basis is an important part of keeping your system secure.', 'By default, updates need to be applied manually using package management tools. Alternatively, you can choose to have this system automatically download and install security updates, or you can choose to manage this system over the web as part of a group of systems using Canonical\'s Landscape service.'], prompt: 'How do you want to manage upgrades on this system?', items: it, def: 0, go: i => ['p-tasksel', { updates: it[i] }] }
    }
    case 'p-tasksel': return { kind: 'progress', st: 'upd', title: 'Select and install software', steps: ['Retrieving file 1 of 3', 'Retrieving file 3 of 3'], dur: 1400, go: () => 'soft' }
    case 'soft': return { kind: 'check', st: 'soft', title: '[!] Software selection', text: ['At the moment, only the core of the system is installed. To tune the system to your needs, you can choose to install one or more of the following predefined collections of software.'], prompt: 'Choose software to install:', items: TASKS, go: sel => [sel.includes(2) ? 'mysql' : sel.includes(3) ? 'postfix' : 'p-soft', { tasks: sel }] }
    case 'mysql': return input('soft', '[!] Configuring mysql-server-5.5', ['While not mandatory, it is highly recommended that you set a password for the MySQL administrative "root" user.', 'If this field is left blank, the value will not be changed.'], 'New password for the MySQL "root" user:', '', () => (a.tasks || []).includes(3) ? 'postfix' : 'p-soft', null, { pw: true })
    case 'postfix': {
      const it = ['No configuration', 'Internet Site', 'Internet with smarthost', 'Satellite system', 'Local only']
      return { kind: 'list', st: 'soft', title: '[!] Postfix Configuration', text: ['Please select the mail server configuration type that best meets your needs.', ' Internet Site: Mail is sent and received directly using SMTP.', ' Local only: The only delivered mail is the mail for local users. There is no network.'], prompt: 'General type of mail configuration:', items: it, def: 1, go: () => 'mailname' }
    }
    case 'mailname': return input('soft', '[!] Postfix Configuration', ['The "mail name" is the domain name used to "qualify" _ALL_ mail addresses without a domain name.'], 'System mail name:', (a.host || 'ubuntu') + '.local', () => 'p-soft', 'postfix')
    case 'p-soft': {
      const pk = { 0: 'openssh-server', 1: 'bind9', 2: 'apache2 mysql-server php5', 3: 'postfix dovecot-core', 4: 'postgresql-9.3', 5: 'cups', 6: 'samba', 7: 'tomcat7', 8: 'qemu-kvm libvirt-bin' }
      const names = (a.tasks || []).flatMap(t => (pk[t] || '').split(' ').filter(Boolean))
      return { kind: 'progress', st: 'soft', title: 'Select and install software', steps: ['Retrieving file 1 of 64', ...names.map(n => 'Unpacking ' + n + '...'), ...names.slice(0, 3).map(n => 'Setting up ' + n + '...'), 'Running tasksel...', 'Cleaning up...'], dur: 3000 + names.length * 500, skip: true, go: () => 'grub' }
    }

    /* ---------- boot loader + finish ---------- */
    case 'grub': return yesno('grub', '[!] Install the GRUB boot loader on a hard disk', ['It seems that this new installation is the only operating system on this computer. If so, it should be safe to install the GRUB boot loader to the master boot record of your first hard drive.', 'Warning: If the installer failed to detect another operating system that is present on your computer, modifying the master boot record will make that operating system temporarily unbootable, though GRUB can be manually configured later to boot it.'], 'Install the GRUB boot loader to the master boot record?', 0, y => y ? ['p-grub', { grub: '/dev/sda' }] : 'grubdev', 'soft')
    case 'grubdev': return input('grub', '[!] Install the GRUB boot loader on a hard disk', ['You need to make the newly installed system bootable, by installing the GRUB boot loader on a bootable device. The usual way to do this is to install GRUB on the master boot record of your first hard drive. If you prefer, you can install GRUB elsewhere on the drive, or to another drive, or even to a USB stick.'], 'Device for boot loader installation:', '', v => /^\/dev\/[a-z]+\d*$/.test(v.trim()) ? ['p-grub', { grub: v.trim() }] : 'grubbad', 'grub')
    case 'grubbad': return note('grub', '[!!] Install the GRUB boot loader on a hard disk', ['Invalid device name', '', 'The path you entered is not a valid device name. Use the form /dev/sda (the first disk) or /dev/sdb (the second one).'], () => 'grubdev')
    case 'p-grub': return { kind: 'progress', st: 'grub', title: 'Installing GRUB boot loader', steps: ['Looking for other operating systems...', 'Running "grub-install ' + (a.grub || '/dev/sda') + '"...', 'Running "update-grub"...'], dur: 2400, go: () => 'complete' }
    case 'complete': return note('finish', '[!!] Finish the installation', ['Installation complete', 'Installation is complete, so it is time to boot into your new system. Make sure to remove the installation media (CD-ROM, floppies), so that you boot into the new system rather than restarting the installation.'], () => 'p-finish', { back: 'grub', center0: true })
    case 'p-finish': return { kind: 'progress', st: 'finish', title: 'Finishing the installation', steps: ['Configuring network settings...', 'Saving debug logs...', 'Unmounting file systems...', 'Unmounting and ejecting CD-ROM...', 'Requesting system reboot'], dur: 3200, go: () => 'console' }
    case 'console': return { kind: 'console', st: 'boot1' }
    default: return { kind: 'black', st: 'boot', lines: ['?'], go: () => 'off' }
  }
}

function note(st, title, text, go, extra = {}) { return { kind: 'note', st, title, text, go, back: extra.back, ...extra } }
function yesno(st, title, text, prompt, def, go, back) { return { kind: 'yesno', st, title, text, prompt, def, go: i => go(i === 0), back } }
function input(st, title, text, prompt, value, go, back, extra = {}) { return { kind: 'input', st, title, text, prompt, value, go, back, ...extra } }

/** Learning stages: one per lesson stop, in order, each with the matching frame from the course video. */
export const STAGES = [
  { id: 'boot', ch: 'c1', img: 'img/linux/install/01-boot-menu.webp', t: { ar: 'الإقلاع', en: 'Boot' } },
  { id: 'menu', ch: 'c1', img: 'img/linux/install/02-install-menu.webp', t: { ar: 'قائمة Ubuntu', en: 'Ubuntu menu' } },
  { id: 'lang', ch: 'c2', img: 'img/linux/install/03-language.webp', t: { ar: 'اللغة', en: 'Language' } },
  { id: 'loc', ch: 'c2', img: 'img/linux/install/04-location.webp', t: { ar: 'الدولة', en: 'Location' } },
  { id: 'kbd', ch: 'c2', img: 'img/linux/install/05-keyboard.webp', t: { ar: 'لوحة المفاتيح', en: 'Keyboard' } },
  { id: 'net', ch: 'c3', img: 'img/linux/install/06-network.webp', t: { ar: 'الشبكة', en: 'Network' } },
  { id: 'host', ch: 'c4', img: 'img/linux/install/07-hostname.webp', t: { ar: 'اسم الجهاز', en: 'Hostname' } },
  { id: 'user', ch: 'c4', img: 'img/linux/install/08-fullname.webp', t: { ar: 'المستخدم', en: 'User' } },
  { id: 'pass', ch: 'c4', img: 'img/linux/install/09-password.webp', t: { ar: 'كلمة المرور', en: 'Password' } },
  { id: 'enc', ch: 'c5', img: 'img/linux/install/10-encrypt-home.webp', t: { ar: 'التشفير والوقت', en: 'Encrypt & clock' } },
  { id: 'part', ch: 'c6', img: 'img/linux/install/11-partition-method.webp', t: { ar: 'التقسيم', en: 'Partitioning' } },
  { id: 'disk', ch: 'c6', img: 'img/linux/install/12-select-disk.webp', t: { ar: 'القرص', en: 'Disk' } },
  { id: 'write', ch: 'c7', img: 'img/linux/install/13-write-changes.webp', t: { ar: 'الكتابة على القرص', en: 'Write changes' } },
  { id: 'proxy', ch: 'c8', img: 'img/linux/install/14-proxy.webp', t: { ar: 'Proxy', en: 'Proxy' } },
  { id: 'upd', ch: 'c8', img: 'img/linux/install/15-updates.webp', t: { ar: 'التحديثات', en: 'Updates' } },
  { id: 'soft', ch: 'c9', img: 'img/linux/install/16-software.webp', t: { ar: 'البرامج', en: 'Software' } },
  { id: 'grub', ch: 'c10', img: null, t: { ar: 'GRUB', en: 'GRUB' } },
  { id: 'finish', ch: 'c10', img: 'img/linux/install/18-complete.webp', t: { ar: 'الإنهاء', en: 'Finish' } },
  { id: 'boot1', ch: 'c10', img: 'img/linux/install/19-first-boot.webp', t: { ar: 'أول تشغيل', en: 'First boot' } },
]
/** First screen of each stage, for deep links (#install-host) and the stage strip. */
export const STAGE_START = { boot: 'off', menu: 'iso', lang: 'lang', loc: 'loc', kbd: 'kbd', net: 'net', host: 'host', user: 'fullname', pass: 'pass', enc: 'enc', part: 'part', disk: 'disk', write: 'write', proxy: 'proxy', upd: 'upd', soft: 'soft', grub: 'grub', finish: 'complete', boot1: 'console' }
/** Answers that a jump to a later stage fills in, so every later screen has what it needs. */
export const DEFAULTS = { media: 'usb', language: 'English', country: 'United States', locale: 'en_US.UTF-8', kbd: 'English (US)', nic: 'eth0', host: 'testserv', fullname: 'Ahmed Darwish', user: 'ahmed', pw: 'Ub!ntu2024', encHome: false, tz: 'Eastern', scheme: 'plain', proxy: '', updates: 'Install security updates automatically', tasks: [0, 6], grub: '/dev/sda' }

/** Kernel messages for the first boot (the black screen with many lines in the video). */
export function bootLog(a) {
  const h = a.host || 'ubuntu'
  const L = [
    '[    0.000000] Initializing cgroup subsys cpuset', '[    0.000000] Linux version 4.4.0-31-generic (buildd@lgw01-16) (gcc version 4.8.4 (Ubuntu 4.8.4-2ubuntu1~14.04.3) ) #50~14.04.1-Ubuntu SMP',
    '[    0.000000] Command line: BOOT_IMAGE=/boot/vmlinuz-4.4.0-31-generic root=UUID=6c1f... ro', '[    0.000000] KERNEL supported cpus:', '[    0.000000]   Intel GenuineIntel',
    '[    0.000000] e820: BIOS-provided physical RAM map:', '[    0.000000] DMI: FUJITSU LIFEBOOK E780/FJNBB06, BIOS 1.13 07/09/2010', '[    0.231004] smpboot: CPU0: Intel(R) Core(TM) i5 CPU M 520 @ 2.40GHz',
    '[    0.512344] ACPI: Interpreter enabled', '[    1.204411] e1000e: Intel(R) PRO/1000 Network Driver - 3.2.6-k', '[    2.503276] sdhci: Secure Digital Host Controller Interface driver',
    '[    2.532779] sdhci-pci 0000:08:03.2: SDHCI controller found [1217:7120] (rev 2)', '[    2.586819] ahci 0000:00:1f.2: AHCI 0001.0100 32 slots 4 ports 1.5 Gbps 0x5 impl SATA mode',
    '[    2.716757] ata3: SATA max UDMA/133 abar m1024@0xf0644000 port 0xf0644500 irq 44', '[    3.200055] ata3: SATA link up 1.5 Gbps (SStatus 113 SControl 300)',
    '[    3.242410] ata3.00: ATA-7: Hitachi HTS541612J9SA00, SBDOC7JP, max UDMA/100', '[    3.255626] ata3.00: 234441648 sectors, multi 16: LBA48 NCQ (depth 31/32), AA',
    '[    3.326381] sd 2:0:0:0: [sda] 234441648 512-byte logical blocks: (120 GB/111 GiB)', '[    3.368311] sd 2:0:0:0: [sda] Write cache: enabled, read cache: enabled, doesn\'t support DPO or FUA',
    '[    3.406324]  sda: sda1 sda2 < sda5 >', '[    3.409599] sd 2:0:0:0: [sda] Attached SCSI disk', '[    3.649320] input: AlpsPS/2 ALPS GlidePoint as /devices/platform/i8042/serio4/input/input11',
    '[    4.012233] EXT4-fs (sda1): mounted filesystem with ordered data mode. Opts: (null)', ' * Starting Mount filesystems on boot                                   [ OK ]',
    ' * Starting Signal sysvinit that the rootfs is mounted                  [ OK ]', ' * Starting configure network device                                    [ OK ]',
    ...((a.tasks || []).includes(0) ? [' * Starting OpenSSH server                                              [ OK ]'] : []),
    ...((a.tasks || []).includes(6) ? [' * Starting SMB/CIFS File Server                                        [ OK ]'] : []),
    ' * Starting system logging daemon                                      [ OK ]', ' * Starting regular background program processing daemon               [ OK ]',
    '', `Ubuntu 14.04.5 LTS ${h} tty1`, ''
  ]
  return L
}
