from lib import *

F = {}

# ---- 3.1 date and time
F['l-3-1/c1'] = compare([
    {'c': 'date', 'ic': 'search', 'rows': [('يعرض التاريخ والوقت', 'Shows date and time'), ('لا', 'No')]},
    {'c': 'sudo date …', 'ic': 'edit', 'tone': 'hi', 'rows': [('يغيّرهما', 'Changes them'), ('نعم: التغيير يحتاج root', 'Yes: changing needs root')]},
], keys=[('ماذا يفعل', 'Does'), ('يحتاج sudo؟', 'Needs sudo?')],
   cap=('القاعدة في كل Linux: النظر لا يحتاج صلاحيات، والتغيير يحتاج root.', 'The rule across Linux: looking needs no rights, changing needs root.'))

F['l-3-1/c2'] = anatomy([
    ('08', ('MM: الشهر', 'MM: month'), ('أغسطس', 'August')),
    ('21', ('DD: اليوم', 'DD: day'), None, True),
    ('17', ('hh: الساعة (نظام 24)', 'hh: hour (24h)'), ('الخامسة عصرًا', '5 PM'), True),
    ('05', ('mm: الدقائق', 'mm: minutes'), None, True),
    ('1986', ('YYYY: السنة', 'YYYY: year'), None, True),
    ('.59', ('.ss: الثواني', '.ss: seconds'), ('النقطة إلزامية', 'The dot is required'), True),
], prompt='$ sudo date', cap=('أرقام متلاصقة بترتيب ثابت: شهر، يوم، ساعة، دقيقة، سنة، ثم نقطة والثواني.',
        'Digits run together in a fixed order: month, day, hour, minute, year, then a dot and seconds.'))

F['l-3-1/c3'] = routes([
    (('في الفيديو (2015)', 'In the video (2015)'), 'bad', [
        N(('ساعة السيرفر تتقدّم', 'The clock drifts ahead'), ('5–10 دقائق كل شهر أو شهرين', '5–10 min every month or two'), ic='clock'),
        N(('الحضور والانصراف خطأ', 'Attendance times wrong'), ic='warning', tone='bad'),
        N(('تضبطها يدويًا', 'Fix it by hand'), c='sudo date …', ic='edit')]),
    (('اليوم', 'Today'), 'hi', [
        N('NTP', ('يضبط الوقت من الإنترنت تلقائيًا', 'Sets the time from the internet'), ic='globe', tone='hi'),
        N(c='timedatectl', d=('الوقت + الـ time zone + حالة NTP', 'Time + time zone + NTP status'), ic='check-circle')]),
], cap=('وقت السيرفر يهم: السجلات والمهام المجدولة والحضور كلها تعتمد عليه.', 'Server time matters: logs, scheduled jobs and attendance all depend on it.'))

# ---- 3.2 users and groups 1
F['l-3-2/c1'] = flow([
    N(c='sudo adduser test1', ic='user'),
    N(('كلمة المرور مرتين', 'Password twice'), ('لا تظهر وأنت تكتب', 'Hidden as you type'), ic='key'),
    N(('بيانات اختيارية', 'Optional details'), ('Full Name، Room… Enter يتخطّى', 'Full Name, Room… Enter skips'), ic='edit'),
    N(c='Y', d=('Is the information correct?', 'Is the information correct?'), ic='check-circle', tone='hi'),
], cap=('adduser يسألك خطوة خطوة، وينشئ المستخدم ومجلد منزله.', 'adduser asks step by step, and creates the user and their home folder.'))

F['l-3-2/c2'] = tree(N('testgroup', ('الصلاحيات تُمنح هنا مرة واحدة', 'Permissions granted here, once'), ic='group', tone='hi', kids=[
    N('test1', ('يأخذ صلاحيات المجموعة', 'Gets the group\'s rights'), ic='user'),
    N('test2', ('الصلاحيات نفسها', 'The same rights'), ic='user'),
    N(('موظف جديد', 'A new hire'), ('تضيفه فقط، فيرث كل شيء', 'Just add them, they inherit it all'), ic='plus', tag=('جديد', 'New')),
]), cap=('sudo addgroup testgroup. المجموعات تنظّم المستخدمين حسب عملهم، فلا تضبط كل مستخدم من البداية.',
         'sudo addgroup testgroup. Groups organise users by job, so you never set up each user from scratch.'))

F['l-3-2/c3'] = compare([
    {'c': 'groups', 'ic': 'user', 'rows': [('مجموعاتك أنت فقط', 'Only your groups')]},
    {'c': 'groups test1', 'ic': 'user', 'rows': [('مجموعات test1', "test1's groups")]},
    {'c': 'cat /etc/group', 'ic': 'group', 'tone': 'hi', 'rows': [('كل مجموعات السيرفر', 'Every group on the server')]},
], cap=('خطأ شائع: groups لا يعرض كل مجموعات السيرفر. هو يطبع مجموعات مستخدم واحد.', 'Common mistake: groups does not list every group. It prints one user\'s groups.'))

F['l-3-2/c4'] = anatomy([
    ('cody', ('اسم المستخدم', 'Username'), ('أول شيء في كل سطر', 'First thing on each line')),
    (':x', ('كلمة المرور ليست هنا', 'No password here'), ('المشفّرة في /etc/shadow', 'The hash lives in /etc/shadow'), True),
    (':1000', ('UID: رقم المستخدم', 'UID: user number'), None, True),
    (':1000', ('GID: رقم مجموعته', 'GID: group number'), None, True),
    (':Cody,,,', ('الاسم الكامل', 'Full name'), None, True),
    (':/home/cody', ('مجلد المنزل', 'Home folder'), None, True),
    (':/bin/bash', ('الـ shell الافتراضي', 'Default shell'), ('Bash موجود في /bin', 'Bash lives in /bin'), True),
], prompt='/etc/passwd →', cap=('cat /etc/passwd = كل المستخدمين، سطر لكل واحد. واسمه passwd لأسباب تاريخية فقط.',
        'cat /etc/passwd = every user, one line each. It is called passwd only for historical reasons.'))

# ---- 3.3 users and groups 2
F['l-3-3/c1'] = compare([
    {'c': 'sudo passwd test1', 'ic': 'shield', 'tone': 'hi', 'rows': [('test1', 'test1'), ('لا، أبدًا', 'Never')]},
    {'c': 'passwd', 'ic': 'user', 'rows': [('أنت', 'You'), ('نعم', 'Yes')]},
], keys=[('كلمة مرور مَن؟', 'Whose password?'), ('يطلب القديمة؟', 'Asks for the old one?')],
   cap=('sudo لم يطلب كلمة المرور القديمة لـ test1. هذا مقدار قوة sudo، ولهذا لا نضيف أي أحد إلى مجموعته.',
        'sudo never asked for test1\'s old password. That is how powerful sudo is, so we add nobody to its group lightly.'))

F['l-3-3/c3'] = matrix([('المستخدم موجود؟', 'User exists?'), ('في المجموعة؟', 'In the group?')], [
    ({'c': 'sudo adduser test1 testi'}, ['y', 'y'], 'hi'),
    ({'c': 'sudo deluser test1 testi'}, ['y', 'n']),
    ({'c': 'sudo deluser test1'}, ['n', 'n'], 'bad'),
], corner=('بعد الأمر', 'After'),
   cap=('الأمر نفسه بكلمتين يتعامل مع المجموعة فقط. وبكلمة واحدة يتعامل مع المستخدم نفسه. تحقّق دائمًا بـ groups test1.',
        'The same command with two words acts on the group only; with one word it acts on the user. Check with groups test1.'))

F['l-3-3/c4'] = anatomy([
    ('sudo', ('صلاحيات root', 'root power')),
    ('adduser', ('أضف', 'add')),
    ('test1', ('المستخدم', 'The user')),
    ('sudo', ('المجموعة: sudo', 'The group: sudo'), ('تمنحه كل شيء، بحذر', 'Gives them everything, carefully')),
], cap=('لا تحتاج إلى لمس /etc/sudoers: الملف يسمح أصلًا لمجموعة sudo. وadduser/addgroup أسهل من useradd/groupadd.',
        'No need to touch /etc/sudoers: it already allows group sudo. adduser/addgroup are easier than useradd/groupadd.'))

# ---- 3.4 apt
F['l-3-4/c1'] = flow([
    N(c='sudo apt-get install yafc', ic='download'),
    N('Building dependency tree', ('يحسب ما يحتاجه البرنامج أيضًا', 'Works out what else it needs'), ic='package'),
    N(('Do you want to continue? Y', 'Do you want to continue? Y'), ('يعرض الحجم وينتظرك', 'Shows the size and waits'), ic='info'),
    N(('البرنامج + كل الـ dependencies', 'The program + every dependency'), ('libraries وheaders وبرامج أخرى', 'libraries, headers, other programs'), ic='check-circle', tone='hi'),
], cap=('apt يلاحق الـ dependencies بدلًا منك: كل ما يحتاجه البرنامج يُنزَّل ويُثبَّت معه.', 'apt chases dependencies for you: everything the program needs is downloaded and installed with it.'))

F['l-3-4/c2'] = flow([
    N(c='apt-cache search ftp', d=('بحث فقط، دون sudo', 'Search only, no sudo'), ic='search'),
    N(('يبحث في وصف كل البرامج', 'Searches every description'), ic='package'),
    N(('اسم + سطر وصف', 'Name + one-line description'), c='yafc - Yet Another FTP Client', ic='info'),
    N(c='sudo apt-get install yafc', d=('ثبّت ما وجدته', 'Install what you found'), ic='download', tone='hi'),
], cap=('لا تعرف اسم البرنامج؟ ابحث بكلمة تصف عمله.', 'Do not know the program name? Search with a word that describes the job.'))

F['l-3-4/c3'] = routes([
    (('sudo apt-get update', 'sudo apt-get update'), None, [
        N(('الـ repositories', 'Repositories'), ic='cloud'),
        N(('القوائم على جهازك', 'The lists on your machine'), ('ما المتاح وبأي نسخة', 'What is available, which version'), ic='log', tone='hi')], [('تحديث القوائم فقط', 'refresh lists only')]),
    (('sudo apt-get upgrade', 'sudo apt-get upgrade'), None, [
        N(('القوائم المحدَّثة', 'The fresh lists'), ic='log'),
        N(('برامجك المثبّتة', 'Your installed programs'), ('ترتقي إلى أحدث نسخة', 'Move to the newest version'), ic='package', tone='hi')], [('ترقية البرامج', 'upgrade programs')]),
], cap=('update لا يثبّت شيئًا: يحدّث القوائم. ثم upgrade يرقّي ما عندك. الترتيب دائمًا: update ثم upgrade.',
        'update installs nothing: it refreshes the lists. Then upgrade moves your programs up. Always update, then upgrade.'))

F['l-3-4/c4'] = anatomy([
    ('#', ('comment', 'comment'), ('في أول السطر = apt يتجاهله', 'At line start = apt ignores it')),
    ('deb', ('نوع المصدر: برامج جاهزة', 'Source type: ready-made packages'), ('.deb مثل setup.exe في Windows', '.deb is like setup.exe on Windows')),
    ('http://archive.ubuntu.com/ubuntu', ('عنوان الـ repository', 'The repository address'), ('سيرفر عليه البرامج', 'A server full of packages')),
    ('trusty', ('اسم إصدار Ubuntu', 'Ubuntu release name')),
    ('main', ('القسم', 'Section')),
], prompt='/etc/apt/sources.list →', cap=('كل سطر = repository يقرأ منه apt. حذف # يفعّل مصدرًا، فلا تفعّل مصدرًا غير موثوق.',
        'Each line = a repository apt reads from. Removing # turns a source on, so never enable one you do not trust.'))

F['l-3-4/c5'] = matrix([('البرنامج', 'Program'), ('إعداداته', 'Its settings'), ('dependencies لا يحتاجها أحد', 'Unused dependencies')], [
    ({'c': 'apt-get remove'}, ['y', 'n', 'n']),
    ({'c': 'apt-get purge'}, ['y', 'y', 'n']),
    ({'c': 'apt autoremove'}, ['n', 'n', 'y'], 'hi'),
], corner=('يُزيل', 'Removes'),
   cap=('ولترقية Ubuntu نفسه إلى إصدار أحدث: sudo do-release-upgrade. وعلى السيرفرات اختر LTS دائمًا (تحديثات أمان نحو 5 سنوات).',
        'To upgrade Ubuntu itself: sudo do-release-upgrade. On servers always pick LTS (about 5 years of security updates).'))

# ---- 3.5 networking
F['l-3-5/c1'] = compare([
    {'c': 'eth0', 'ic': 'network', 'tone': 'hi', 'rows': [('سلكية (Ethernet)', 'Wired (Ethernet)'), ('inet addr = IP، و HWaddr = MAC', 'inet addr = IP, HWaddr = MAC')]},
    {'c': 'wlan0', 'ic': 'wifi', 'rows': [('wireless، إن وُجدت', 'Wireless, if present'), ('inet addr و HWaddr أيضًا', 'Also inet addr and HWaddr')]},
    {'c': 'lo', 'ic': 'refresh', 'tone': 'mute', 'rows': [('loopback: الجهاز يخاطب نفسه', 'loopback: talks to itself'), ('127.0.0.1، اتركها', '127.0.0.1, leave it')]},
], keys=[('البطاقة', 'Card'), ('ما تقرؤه', 'What you read')],
   cap=('ifconfig (أو ip a اليوم) يعرض بطاقات الشبكة، مثل ipconfig في Windows.', 'ifconfig (or ip a today) lists network cards, like ipconfig on Windows.'))

F['l-3-5/c2'] = decide(N(c='ping google.com', ic='globe'), [
    N(('متصل', 'Connected'), ('time=… ms = الزمن حتى السيرفر', 'time=… ms = round trip'), ic='check-circle', tone='hi', cond=('سطور تظهر فيها time=', 'Lines with time= appear')),
    N(('غير متصل', 'Not connected'), ('راجع البطاقة والشبكة', 'Check the card and the network'), ic='warning', tone='bad', cond=('لا رد', 'No reply')),
], cap=('ping لا يتوقف وحده: Ctrl+C. أو حدّد العدد: ping -c 4 google.com', 'ping never stops by itself: Ctrl+C. Or set a count: ping -c 4 google.com'))

F['l-3-5/c3'] = flow([
    N(c='sudo nano /etc/hostname', d=('ملف فيه الاسم فقط', 'Holds just the name'), ic='file'),
    N(('عدّل الاسم واحفظ', 'Change it, save'), ic='edit'),
    N(c='sudo reboot', ic='refresh'),
    N(c='cody@gis-srv:~$', d=('الاسم الجديد بعد @', 'New name after @'), ic='terminal', tone='hi'),
], cap=('الـ hostname هو اسم السيرفر على الشبكة. والطريقة الحديثة دون reboot: sudo hostnamectl set-hostname gis-srv',
        'The hostname is the server\'s name on the network. Modern way, no reboot: sudo hostnamectl set-hostname gis-srv'))

F['l-3-5/c4'] = compare([
    {'h': 'dhcp', 'ic': 'router', 'rows': [('الـ router يمنح IP تلقائيًا', 'The router hands out an IP'), {'c': 'iface eth0 inet dhcp'}, ('أجهزة المستخدمين', 'User machines')]},
    {'h': 'static', 'ic': 'map-pin', 'tone': 'hi', 'rows': [('أنت تكتب الـ IP يدويًا', 'You type the IP yourself'), {'c': 'iface eth0 inet static\naddress 192.168.1.50\nnetmask 255.255.255.0\ngateway 192.168.1.1'}, ('السيرفرات: عنوان لا يتغيّر', 'Servers: an address that never moves')]},
], keys=[('من يعطي الـ IP', 'Who sets the IP'), ('في الملف', 'In the file'), ('مناسب لـ', 'Good for')],
   cap=('auto eth0 = شغّلها مع الـ boot. inet = IPv4 (وinet6 = IPv6). وللـ wireless: wpa-ssid وwpa-psk.',
        'auto eth0 = bring it up at boot. inet = IPv4 (inet6 = IPv6). For wireless: wpa-ssid and wpa-psk.'))

F['l-3-5/c5'] = flow([
    N(c='sudo ifdown eth0', d=('البطاقة تتوقف', 'The card goes down'), ic='shutdown'),
    N(c='sudo ifup eth0', d=('تعمل من جديد', 'It comes back up'), ic='refresh'),
    N(('IP جديد من DHCP', 'Fresh IP from DHCP'), ic='network', tone='hi'),
], cap=('مثل ipconfig /release ثم /renew في Windows: مفيد عندما ينقطع الإنترنت دون سبب.', 'Like ipconfig /release then /renew on Windows: handy when the network drops for no reason.'))

F['l-3-5/c6'] = compare([
    {'h': ('في الفيديو (2015)', 'In the video (2015)'), 'tone': 'mute', 'rows': [{'c': '/etc/network/interfaces'}, {'c': 'eth0'}, {'c': 'ifdown / ifup'}]},
    {'h': ('Ubuntu 24.04', 'Ubuntu 24.04'), 'tone': 'hi', 'rows': [{'c': '/etc/netplan/*.yaml'}, {'c': 'enp0s3'}, {'c': 'netplan try / apply'}]},
], keys=[('ملف الإعدادات', 'Config file'), ('اسم البطاقة', 'Card name'), ('للتطبيق', 'To apply')],
   cap=('netplan try يجرّب التغيير ويتراجع عنه تلقائيًا إذا انقطع اتصالك، فلا تُغلق الباب على نفسك.',
        'netplan try tests a change and rolls it back if you lose the connection, so you never lock yourself out.'))

# ---- 3.6 permissions 1
F['l-3-6/c1'] = anatomy([
    ('-rw-rw-r--', ('الصلاحيات', 'Permissions')),
    ('1', ('عدد الروابط', 'Link count')),
    ('cody', ('الـ owner', 'Owner'), ('المستخدم الذي يملك الملف', 'The user who owns it')),
    ('root', ('الـ group', 'Group'), ('المجموعة التي تملكه', 'The group that owns it')),
    ('22', ('الحجم بالـ bytes', 'Size in bytes')),
    ('Mar 13 22:40', ('آخر تعديل', 'Last changed')),
    ('test.txt', ('الاسم', 'Name')),
], prompt='$ ls -l →', cap=('ls -l = long format: كل ما تحتاج إلى معرفته عن الملف في سطر واحد.', 'ls -l = long format: everything about a file on one line.'))

F['l-3-6/c2'] = compare([
    {'c': '-rw-r--r--', 'ic': 'file', 'rows': [('- = ملف عادي', '- = a regular file')]},
    {'c': 'drwxr-xr-x', 'ic': 'folder', 'tone': 'hi', 'rows': [('d = directory، ويظهر بلون مختلف', 'd = directory, shown in another colour')]},
], cap=('انظر إلى الخانة الأولى فقط لتعرف النوع، قبل أي صلاحية.', 'Look at the first character alone to know the type, before any permission.'))

F['l-3-6/c3'] = matrix([('على الملف', 'On a file'), ('على المجلد', 'On a folder')], [
    ({'c': 'r', 'h': ('read', 'read')}, [('ترى المحتوى', 'See the content'), ('ترى ما بداخله', 'List what is inside')]),
    ({'c': 'w', 'h': ('write', 'write')}, [('تعدّل', 'Change it'), ('تضيف وتحذف فيه', 'Add and delete in it')]),
    ({'c': 'x', 'h': ('execute', 'execute')}, [('تشغّله (برنامج أو script)', 'Run it (program/script)'), ('تدخله بـ cd', 'Enter it with cd')]),
    ({'c': '-'}, [('الصلاحية غير موجودة', 'Permission missing'), ('الصلاحية غير موجودة', 'Permission missing')]),
], cap=('الحروف نفسها، لكن معناها على المجلد مختلف: x على المجلد تعني أنك تستطيع دخوله.', 'Same letters, different meaning on a folder: x on a folder means you may enter it.'))

F['l-3-6/c4'] = anatomy([
    ('-', ('النوع', 'Type'), ('ملف عادي', 'Regular file')),
    ('rw-', ('owner: صاحب الملف', 'owner'), ('يقرأ ويعدّل', 'Reads and writes'), True),
    ('rw-', ('group: المجموعة المالكة (root)', 'group: the owning group (root)'), ('يقرأ ويعدّل', 'Reads and writes'), True),
    ('r--', ('others: بقية الناس', 'others: everyone else'), ('يقرأ فقط', 'Read only'), True),
], cap=('بعد الحرف الأول: 9 خانات = 3 فئات × 3 صلاحيات، دائمًا بالترتيب owner ثم group ثم others.',
        'After the first character: 9 slots = 3 sets × 3 rights, always owner, then group, then others.'))

F['l-3-6/c5'] = ladder([
    N(c='rwx', k='7', d=('4+2+1: يقرأ ويعدّل ويشغّل', '4+2+1: read, write, run'), tone='hi'),
    N(c='rw-', k='6', d=('4+2: يقرأ ويعدّل', '4+2: read, write')),
    N(c='r-x', k='5', d=('4+1: يقرأ ويشغّل', '4+1: read, run')),
    N(c='r--', k='4', d=('يقرأ فقط', 'read only')),
    N(c='---', k='0', d=('لا شيء', 'nothing'), tone='bad'),
], cap=('r=4 وw=2 وx=1، اجمعها لكل فئة. وثلاثة أرقام = owner ثم group ثم others: ‏664 = rw-rw-r--',
        'r=4, w=2, x=1: add them per set. Three digits = owner, group, others: 664 = rw-rw-r--'))

# ---- 3.7 permissions 2
F['l-3-7/c1'] = anatomy([
    ('chmod', ('change mode: غيّر الصلاحيات', 'change mode')),
    ('6', ('owner = rw-', 'owner = rw-')),
    ('6', ('group = rw-', 'group = rw-'), None, True),
    ('4', ('others = r--', 'others = r--'), None, True),
    ('test.txt', ('الملف', 'The file')),
], cap=('chmod 777 يعطي الجميع كل شيء (والملف يصبح أخضر). أعده بـ 664 وتحقّق دائمًا بـ ls -l.',
        'chmod 777 gives everyone everything (the file turns green). Put it back with 664 and always check with ls -l.'))

F['l-3-7/c2'] = ladder([
    N(c='-rwxrwxrwx', k='777', d=('الكل يفعل كل شيء', 'Everyone can do everything'), tone='bad', tag=('الأقل أمانًا', 'Least safe')),
    N(c='-rw-rw-r--', k='664', d=('owner وgroup يعدّلان، والباقون يقرؤون', 'owner and group write, others read')),
    N(c='-rwx------', k='700', d=('لي وحدي: لا قراءة حتى للآخرين', 'Mine only: others cannot even read'), tone='hi', tag=('الأكثر أمانًا', 'Safest')),
], cap=('كل صفر يغلق الباب على فئة كاملة. 700 = الـ owner كل شيء، والمجموعة والباقون لا شيء.', 'Every 0 shuts out a whole set. 700 = owner everything, group and others nothing.'))

F['l-3-7/c3'] = anatomy([
    ('sudo', ('ضروري', 'Required'), ('أنت تعطي الملف لشخص آخر', 'You hand the file to someone else')),
    ('chown', ('change owner', 'change owner')),
    ('cody', ('المالك الجديد', 'New owner')),
    (':cody', ('والمجموعة الجديدة (اختياري)', 'And the new group (optional)'), None, True),
    ('test.txt', ('الملف', 'The file')),
], cap=('sudo chown root test.txt يجعل root هو المالك. ومع :group تغيّر الاثنين في أمر واحد.', 'sudo chown root test.txt makes root the owner. With :group you change both at once.'))

F['l-3-7/c4'] = decide(N(('هل الملف ملكك؟', 'Do you own the file?'), ic='file'), [
    N(('دون sudo', 'No sudo needed'), c='chmod / chgrp cody', d=('لمجموعة أنت فيها', 'To a group you are in'), ic='check-circle', tone='hi', cond=('نعم', 'Yes')),
    N(('تحتاج sudo', 'You need sudo'), c='sudo chown / chgrp', ic='shield', cond=('لا', 'No')),
], cap=('في الفيديو: بعد أن أعاد المدرّس الملف لنفسه بـ sudo chown، استطاع chgrp cody دون sudo.',
        'In the video: once the instructor took the file back with sudo chown, chgrp cody worked without sudo.'))

# ---- 3.8 ACL
F['l-3-8/c1'] = compare([
    {'h': ('الخانات التسع', 'The 9 slots'), 'ic': 'permissions', 'rows': [('owner واحد', 'one owner'), ('group واحدة', 'one group'), ('others', 'others')]},
    {'h': 'ACL', 'ic': 'group', 'tone': 'hi', 'rows': [('الثلاثة كما هي', 'the same three'), ('+ liam: rwx', '+ liam: rwx'), ('+ amy: r ، + group gis', '+ amy: r, + group gis')]},
], cap=('ACL = Access Control List: صلاحيات لمستخدم بعينه أو مجموعة بعينها على الملف نفسه. مفيدة مع Samba.',
        'ACL = Access Control List: rights for one named user or group on the same file. Useful with Samba.'))

F['l-3-8/c2'] = layers([
    N(c='# owner: cody', d=('صاحب الملف', 'Owner')),
    N(c='user::rwx', d=('صلاحيات الـ owner', "Owner's rights")),
    N(c='user:liam:rwx', d=('مستخدم بالاسم (إن أُضيف)', 'A named user (if added)'), tone='hi'),
    N(c='group::---', d=('المجموعة المالكة', 'Owning group')),
    N(c='mask::rwx', d=('السقف', 'The ceiling')),
    N(c='other::r--', d=('الباقون', 'Everyone else')),
], top=('getfacl test36', 'getfacl test36'),
   cap=('getfacl يقرأ القائمة سطرًا سطرًا: :: بلا اسم = الفئات الأصلية، ومع اسم = إضافات الـ ACL.',
        'getfacl lists it line by line: :: with no name = the classic sets; with a name = ACL extras.'))

F['l-3-8/c3'] = flow([
    N(c='group::rwx', d=('المجموعة مسموح لها كل شيء', 'Group allowed everything'), ic='group'),
    N(c='mask::---', d=('السقف صفر', 'Ceiling is zero'), ic='lock', tone='bad'),
    N(c='#effective:---', d=('liam: cat → permission denied', 'liam: cat → permission denied'), ic='close', tone='bad'),
], via=[('يمرّ عبر', 'passes'), ('=', '=')],
   cap=('الفعلي = الأقل بين الصلاحية والـ mask. والـ mask يُعاد حسابه عندما تضيف مستخدمًا (أضاف amy بـ rwx فعاد rwx).',
        'Effective = the lower of the entry and the mask. The mask is recalculated when you add a user (adding amy rwx raised it again).'))

F['l-3-8/c4'] = anatomy([
    ('setfacl', ('set file ACL', 'set file ACL')),
    ('-m', ('modify: أضف أو عدّل', 'modify: add or change')),
    ('u', ('user (وg = group)', 'user (g = group)')),
    (':amy', ('الاسم', 'The name'), None, True),
    (':r', ('الصلاحيات', 'The rights'), ('قراءة فقط: فتحت nano لكن الحفظ رُفض', 'Read only: nano opened, saving was denied'), True),
    ('test36', ('الملف', 'The file')),
], cap=('u:liam:rwx يعطي liam كل شيء. وu:liam:- يُفرغ صلاحياته لكنه يبقى في القائمة.', 'u:liam:rwx gives liam everything. u:liam:- empties his rights but keeps him listed.'))

F['l-3-8/c5'] = compare([
    {'c': 'setfacl -m u:liam:-', 'ic': 'lock', 'rows': [('في القائمة بلا صلاحيات', 'Listed, no rights')]},
    {'c': 'setfacl -x u:liam', 'ic': 'user', 'rows': [('أُزيل من القائمة', 'Removed from the list')]},
    {'c': 'setfacl -b', 'ic': 'close', 'tone': 'hi', 'rows': [('تُحذف كل الـ ACL', 'All ACL entries gone')]},
], cap=('قوية لكنها مربكة: يغادر مستخدمون وتبقى صلاحياتهم معلّقة. إن لم تحتجها فلا تستخدمها، إلا مع Samba.',
        'Powerful but confusing: users leave and their rights linger. If you do not need ACLs, skip them, except with Samba.'))

# ---- 3.9 filesystem 1
F['l-3-9/c1'] = flow([
    N(('القرص موصول', 'Disk plugged in'), ('attached: df لا يراه', 'attached: df cannot see it'), ic='disk', tone='mute'),
    N(('مربوط بمجلد', 'Tied to a folder'), ('mount', 'mount'), ic='folder'),
    N(('mounted', 'mounted'), ('تقرأ وتكتب، وdf -h يراه', 'Read/write, df -h shows it'), ic='check-circle', tone='hi'),
], cap=('مثل ذاكرة USB بعد eject: ما زالت في الجهاز لكنها غير متاحة. df -h يعرض المركّب فقط، بأرقام GB وMB.',
        'Like a USB stick after eject: still plugged in, not usable. df -h lists mounted ones only, in GB and MB.'))

F['l-3-9/c2'] = tree(N(c='/dev', d=('كل الأقراص هنا', 'Every disk lives here'), ic='folder', kids=[
    N(c='sda', d=('القرص الأول 120GB: عليه Ubuntu', 'First disk, 120GB: Ubuntu'), ic='disk', kids=[N(c='sda1', d=('النظام', 'The system')), N(c='sda5', d=('swap', 'swap'))]),
    N(c='sdb', d=('القرص الثاني (USB)', 'Second disk (USB)'), ic='usb', kids=[N(c='sdb1', d=('أول partition على sdb', 'First partition on sdb'), tone='hi')]),
    N(c='sdc', d=('القرص الثالث (USB)', 'Third disk (USB)'), ic='usb', kids=[N(c='sdc1')]),
]), cap=('sdb = القرص كله، وsdb1 = جزء منه. والـ partition مثل ستارة تقسّم غرفة كبيرة. ‏lsblk يرسم هذه الشجرة.',
         'sdb = the whole disk, sdb1 = a slice of it. A partition is like a curtain splitting a room. lsblk draws this tree.'))

F['l-3-9/c3'] = flow([
    N(c='sudo fdisk /dev/sdb', d=('افتح القرص', 'Open the disk'), ic='disk'),
    N(c='d', d=('احذف partition', 'Delete a partition'), ic='close'),
    N(c='n', d=('جديد: Enter على كل سؤال', 'New: Enter for each default'), ic='plus'),
    N(c='w', d=('اكتب التغييرات. دونها لا يحدث شيء', 'Write changes. Nothing happens without it'), ic='check-circle', tone='hi'),
], cap=('كل ما تفعله داخل fdisk مسودة حتى تضغط w. وq تخرج دون حفظ، وm للمساعدة.', 'Everything in fdisk is a draft until w. q quits without saving, m shows help.'))

F['l-3-9/c4'] = compare([
    {'c': 'fdisk', 'ic': 'disk', 'rows': [('أبسط', 'Simpler'), ('Linux فقط', 'Just "Linux"'), ('لا يعرف GPT القديم منه', 'Old versions lack GPT')]},
    {'c': 'parted', 'ic': 'gear', 'tone': 'hi', 'rows': [('أقوى: select ثم print', 'Stronger: select, then print'), ('نوع الـ FS: ext4', 'The FS type: ext4'), ('نعم: الـ partition table من نوع GPT', 'Yes: GPT partition table')]},
], keys=[('الاستخدام', 'Use'), ('ما يعرضه عن النوع', 'Type it shows'), ('أكبر من 2TB', 'Over 2TB')],
   cap=('parted ← print all مثل fdisk -l، لكنه يخبرك بنوع الـ file system. وquit للخروج.', 'parted → print all is like fdisk -l but names the file system type. quit to leave.'))

F['l-3-9/c5'] = layers([
    N(('mount point', 'mount point'), ('الدرس التالي: تربطه بمجلد', 'Next lesson: tie it to a folder'), tone='mute'),
    N(('file system: ext4', 'file system: ext4'), c='sudo mkfs.ext4 /dev/sdb1', tone='hi'),
    N(('partition: sdb1', 'partition: sdb1'), c='fdisk'),
    N(('القرص: /dev/sdb', 'Disk: /dev/sdb'), ('العتاد', 'The hardware')),
], top=('يُبنى من الأسفل إلى الأعلى', 'Built from the bottom up'),
   cap=('الـ partition وحده لا يحمل ملفات: يحتاج file system. وmkfs يمسح كل ما عليه، ولهذا يحتاج sudo.',
        'A partition alone cannot hold files: it needs a file system. mkfs wipes everything on it, hence sudo.'))

# ---- 3.10 filesystem 2
F['l-3-10/c1'] = tree(N(c='/', ic='folder', kids=[
    N(c='mnt', d=('المكان المعتاد لمجلدات التركيب', 'The usual home for mount points'), ic='folder', kids=[
        N(c='sdb', d=('سيُربط به sdb1', 'Will hold sdb1'), ic='folder', tone='hi'),
        N(c='sdc', d=('سيُربط به sdc1', 'Will hold sdc1'), ic='folder', tone='hi'),
    ]),
]), cap=('sudo mkdir /mnt/sdb /mnt/sdc: مجلدات فارغة الآن، وتصبح «بابًا» إلى القرص بعد التركيب.',
         'sudo mkdir /mnt/sdb /mnt/sdc: empty for now; after mounting each becomes a door into its disk.'))

F['l-3-10/c2'] = anatomy([
    ('sudo', ('صلاحيات root', 'root power')),
    ('mount', ('ركّب', 'attach')),
    ('-t ext3', ('نوع الـ file system', 'File system type'), ('تعرفه من parted ← print all', 'Find it with parted → print all')),
    ('/dev/sdb1', ('الـ partition', 'The partition')),
    ('/mnt/sdb', ('المجلد', 'The folder'), ('بعدها cd /mnt/sdb = أنت داخل القرص', 'Then cd /mnt/sdb = you are on the disk')),
], cap=('بعد التركيب يظهر في df -h، وما تنشئه داخل /mnt/sdb يُكتب على القرص نفسه.', 'Once mounted it shows in df -h, and whatever you create in /mnt/sdb lands on that disk.'))

F['l-3-10/c3'] = flow([
    N(('أنت داخل /mnt/sdb', 'You are in /mnt/sdb'), ic='folder'),
    N(c='sudo umount /dev/sdb1', d=('device is busy', 'device is busy'), ic='close', tone='bad'),
    N(c='cd /', d=('اخرج من المجلد', 'Step out of it'), ic='home'),
    N(c='sudo umount /dev/sdb1', d=('نجح: المجلد فارغ الآن', 'Done: the folder is empty now'), ic='check-circle', tone='hi'),
], cap=('الأمر umount بلا n. وأعد التركيب فتعود الملفات كما هي.', 'The command is umount, no n. Mount again and the files are back.'))

F['l-3-10/c4'] = compare([
    {'c': '/dev/sdb1', 'ic': 'disk', 'tone': 'bad', 'rows': [('قد يتبدّل', 'Can change'), ('إذا غيّرت ترتيب الأقراص', 'If you reorder the disks')]},
    {'c': 'UUID=3f2a…', 'ic': 'key', 'tone': 'hi', 'rows': [('ثابت دائمًا', 'Never changes'), ('رقم فريد لكل partition', 'Unique per partition')]},
], keys=[('الاسم', 'The name'), ('لماذا', 'Why')],
   cap=('sudo blkid يعرض الـ UUID لكل partition. استخدمه في fstab بدل الاسم.', 'sudo blkid shows each partition\'s UUID. Use it in fstab instead of the name.'))

F['l-3-10/c5'] = anatomy([
    ('UUID=xxxx-xxxx', ('file system', 'file system'), ('أي partition', 'Which partition')),
    ('/mnt/sdb', ('mount point', 'mount point')),
    ('ext3', ('type', 'type'), ('نسيه المدرّس أولًا', 'The instructor forgot it at first')),
    ('defaults', ('options', 'options')),
    ('0', ('dump', 'dump')),
    ('2', ('pass', 'pass'), ('ترتيب الفحص وقت الـ boot (1 للنظام فقط)', 'Check order at boot (1 = system only)')),
], prompt='/etc/fstab →', cap=('سطر واحد = تركيب تلقائي مع كل boot. وبعده يكفي sudo mount /dev/sdb1، وجرّب sudo mount -a قبل الـ reboot.',
        'One line = automatic mount at every boot. Then sudo mount /dev/sdb1 is enough; test with sudo mount -a before rebooting.'))
