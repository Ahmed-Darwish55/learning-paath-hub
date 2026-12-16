from lib import *

F = {}

F['l-1-1/c2'] = flow([
    N(('تجهيز التثبيت', 'Prepare the installer'), ('فلاشة أو CD عليها Ubuntu Server', 'A USB stick or CD with Ubuntu Server'), ic='usb'),
    N(('التثبيت', 'Install'), ('Ubuntu Server على الجهاز', 'Ubuntu Server on the machine'), ic='download'),
    N(('الـ shell', 'The shell'), ('تتنقّل بالأوامر الأساسية', 'Move around with basic commands'), ic='terminal'),
    N(('الخدمات', 'Services'), ('Apache · Samba · mdadm · SSH', 'Apache · Samba · mdadm · SSH'), ic='server', tone='hi'),
], cap=('كل مرحلة تبني على التي قبلها: لن تشغّل خدمة على سيرفر لم تثبّته ولم تتعلّم التنقّل فيه.',
        'Each stage builds on the one before: you cannot run a service on a server you have not installed and cannot move around in.'))

F['l-1-2/c1'] = compare([
    {'h': ('الحاسوب المحمول', 'Laptop'), 'ic': 'laptop', 'tone': 'bad', 'rows': [('لا يطرد الحرارة جيدًا', 'Poor at getting rid of heat'), ('تُبطّئه الشركة عمدًا (throttling)', 'Slowed on purpose (throttling)'), ('لا يصلح، ولا حتى file server منزلي', 'No, not even a home file server')]},
    {'h': ('الـ desktop العادي', 'Ordinary desktop'), 'ic': 'cpu', 'rows': [('مقبول', 'Acceptable'), ('عادي', 'Normal'), ('file server بسيط لمستخدمين قليلين', 'A simple file server for few users')]},
    {'h': ('السيرفر', 'Server'), 'ic': 'server', 'tone': 'hi', 'rows': [('مصمَّم ليعمل ساخنًا طوال الوقت', 'Built to run hot all the time'), ('ثابت تحت الضغط', 'Steady under load'), ('نعم، هذا عمله', 'Yes, it is its job')]},
], keys=[('الحرارة', 'Heat'), ('المعالج تحت الضغط', 'CPU under load'), ('يصلح سيرفرًا؟', 'Fit to be a server?')],
   cap=('السيرفر يستقبل البيانات ويرسلها طوال اليوم فيسخن، والجهاز الذي لم يُصمَّم لذلك يتباطأ أو يتعطّل.',
        'A server moves data all day and gets hot; a machine not built for that slows down or breaks.'))

F['l-1-2/c2'] = compare([
    {'h': ('معالج الـ desktop', 'Desktop CPU'), 'ic': 'laptop', 'rows': [('البرامج التي تراها: الواجهة والرسوميات', 'What you see: the interface and graphics'), ('غالبًا فيه معالج رسوميات', 'Often has graphics built in'), ('نوافذ وفأرة', 'Windows and a mouse')]},
    {'h': ('معالج السيرفر', 'Server CPU'), 'ic': 'server', 'tone': 'hi', 'rows': [('بيانات كثيرة تدخل وتخرج بسرعة', 'Lots of data in and out, fast'), ('لا يحتاج إلى رسوميات', 'Needs no graphics'), ('شاشة سوداء وأوامر تكتبها', 'A black screen and typed commands')]},
], keys=[('مصمَّم لـ', 'Built for'), ('الرسوميات', 'Graphics'), ('ما تراه أمامك', 'What you face')],
   cap=('لا يوجد GUI على السيرفر: كل ما تفعله ستكتبه أمرًا.', 'There is no GUI on a server: everything you do, you type.'))

F['l-1-2/c3'] = routes([
    (('File server: بنك بيانات في المنتصف', 'File server: a data bank in the middle'), None, [
        N(('الموظفون', 'Staff'), ('عدة أشخاص معًا', 'Several people at once'), ic='group'),
        N(('File server', 'File server'), ('يحفظ ويقرأ حسب صلاحيتك', 'Saves and reads by your permission'), ic='server', tone='hi'),
        N(('الملفات المشتركة', 'Shared files'), ic='folder')], [('يحفظ / يقرأ', 'save / read'), ('', '')]),
    (('Web server: تطلب فيرد', 'Web server: you ask, it answers'), None, [
        N(('أنت', 'You'), c='google.com', ic='laptop'),
        N(('سيرفر Google', "Google's server"), ic='server', tone='hi'),
        N(('الصفحة ترجع إليك', 'The page comes back'), ic='globe')], [('طلب عبر الإنترنت', 'request over the internet'), ('الرد', 'reply')]),
    (('Mail server: من سيرفر إلى سيرفر', 'Mail server: server to server'), None, [
        N(('جهازك', 'Your computer'), ic='envelope'),
        N(('الـ mail server الخاص بك', 'Your mail server'), ic='server'),
        N(('الـ mail server الخاص به', "Your friend's mail server"), ic='server'),
        N(('صديقك يسحبها', 'Your friend pulls it'), ic='user')]),
], cap=('السيرفر جهاز يخدمك: أنت تطلب، وهو يرد. ما يتغيّر بين الأنواع هو ما الذي يرده.',
        'A server serves you: you ask, it answers. What changes between types is what it answers with.'))

F['l-1-2/c4'] = bars([
    N(('File servers', 'File servers'), ('بسيطة وقوية وتستخدمها كل الشركات', 'Simple, powerful, every company uses them'), v=100, val=('الأكثر', 'Most'), tone='hi'),
    N(('Web servers', 'Web servers'), v=60, val=('ثانيًا', 'Second')),
    N(('Mail servers', 'Mail servers'), ('ستحتاجها أحيانًا', 'You will need them sometimes'), v=22, val=('قليلًا', 'A little')),
], cap=('السيرفر: جهاز مصمَّم خصيصًا للتعامل مع البيانات الداخلة والخارجة، بطريقة تختلف عن جهازك الشخصي.',
        'Server: a machine built specifically to handle data coming in and going out, unlike a personal computer.'))

F['l-1-2/c5'] = bars([
    N(('قرص عادي', 'Ordinary disk'), ('جرّبه المدرّس في سيرفر', 'The instructor tried one in a server'), v=20, val=('≈ سنتان', '≈ 2 years'), tone='bad'),
    N(('NAS drive', 'NAS drive'), ('مثل Western Digital Red', 'e.g. Western Digital Red'), v=100, val=('5–10 سنوات', '5–10 years'), tone='hi'),
], cap=('قرص السيرفر يدور طوال الوقت، فاختر قرصًا مصمَّمًا لذلك. واليوم يكثر الـ SSD لأنه بلا أجزاء متحركة.',
        'A server disk spins all the time, so pick one built for it. Today SSDs are common too: no moving parts.'))

F['l-1-3/c1'] = layers([
    N(('البرامج', 'Programs'), ('ما تستخدمه أنت', 'What you use')),
    N(('نظام التشغيل', 'Operating system'), parts=[N('Windows'), N('macOS'), N('Linux', tone='hi')], tone='hi'),
    N(('العتاد', 'Hardware'), ('المعالج والذاكرة والقرص', 'CPU, memory, disk')),
], cap=('Linux نظام تشغيل مثل Windows وmacOS: البرنامج الأساسي الذي يشغّل الجهاز، ويشبه Unix في طريقة عمله.',
        'Linux is an operating system like Windows and macOS: the base program that runs the machine, Unix-like in how it works.'))

F['l-1-3/c2'] = timeline([
    N(('Unix', 'Unix'), ('Bell Labs. مغلق وعليه براءات', 'Bell Labs. Closed and patented'), k=('أوائل السبعينيات', 'Early 1970s')),
    N(('Minix', 'Minix'), ('أنشأه Andrew Tanenbaum. ‏Unix-like', 'By Andrew Tanenbaum. Unix-like'), k='1987'),
    N(('Linux', 'Linux'), ('Linus Torvalds، استوحاه من Minix', 'Linus Torvalds, inspired by Minix'), k='1991', tone='hi'),
], cap=('استُلهم كل واحد من الذي قبله، لكن Linux لا يحتوي على أي سطر من كود Unix أو Minix.',
        'Each was inspired by the one before, but Linux contains no line of Unix or Minix code.'))

F['l-1-3/c3'] = flow([
    N(('أنت', 'You'), ('تكتب أمرًا', 'Type a command'), c='ls', ic='user'),
    N(('الـ shell', 'The shell'), ('الوسيط: يترجم أمرك', 'The middleman: translates it'), ic='shell', tone='hi'),
    N(('الكمبيوتر', 'The computer'), ('ينفّذ بلغته هو', 'Runs it in its own language'), ic='cpu'),
], via=[('يرسل', 'sends'), ('يترجم', 'translates')],
   cap=('الكمبيوتر لا يفهم كلامنا. بلا واجهة، أنت تتكلم معه مباشرة عبر الـ shell، فتفهم ما يفعله فعلًا.',
        'The computer does not understand our words. With no GUI you speak to it through the shell, so you see what it really does.'))

F['l-1-3/c4'] = compare([
    {'h': 'Linus', 'ic': 'user', 'rows': [('اسم الشخص: صاحب النظام', 'The person who made it'), ('«لينوس»', '"LEE-nus"')]},
    {'h': 'Linux', 'ic': 'kernel', 'tone': 'hi', 'rows': [('اسم النظام', 'The system'), ('«لينكس»', '"LIN-ux"')]},
], keys=[('ما هو', 'What it is'), ('النطق', 'Say it')],
   cap=('قال Linus Torvalds نفسه إن النطق الصحيح للنظام هو «لينكس».', 'Linus Torvalds himself said the system is pronounced "LIN-ux".'))

F['l-1-3/c5'] = matrix([('قديمًا (السبعينيات والثمانينيات)', 'Then (70s–80s)'), ('اليوم', 'Today')], [
    (('تقرأ الكود', 'Read the code'), ['y', 'y']),
    (('تعدّل فيه', 'Change it'), ['n', 'y']),
    (('توزّع نسختك', 'Share your version'), ['n', 'y']),
], corner=('open source يعني', 'open source means'),
   cap=('open source اليوم = تقرأ + تعدّل + توزّع، مجانًا. ولهذا بنى الناس نسخًا كثيرة من Linux.',
        'Open source today = read + change + share, for free. That is why so many versions of Linux exist.'))

F['l-1-4/c1'] = layers([
    N(('البرامج', 'Programs'), ('Apache وSamba و…', 'Apache, Samba, …')),
    N(('الـ shell', 'The shell'), ('حيث تكتب الأوامر', 'Where you type')),
    N(('الـ kernel', 'The kernel'), ('قلب النظام: يتعامل مع العتاد مباشرة', 'The heart: talks to the hardware directly'), tone='hi'),
    N(('العتاد', 'Hardware'), ('المعالج والذاكرة والأقراص', 'CPU, memory, disks')),
], cap=('الـ kernel هو الجزء الذي يتكلم مع العتاد. وكل ما فوقه يمرّ عبره.', 'The kernel is the part that talks to the hardware; everything above goes through it.'))

F['l-1-4/c2'] = tree(N(('الـ kernel = الأساسات', 'The kernel = the foundation'), ('واحد ومفتوح للجميع', 'One, open to everyone'), ic='kernel', tone='hi', kids=[
    N(('Debian', 'Debian'), ('بيت بناه فريق', 'A house one team built'), ic='home'),
    N(('Fedora', 'Fedora'), ('بيت آخر بتصميم آخر', 'Another house, another design'), ic='home'),
    N(('Arch', 'Arch'), ('بيت ثالث مختلف تمامًا', 'A third, totally different'), ic='home'),
]), cap=('الـ distribution (أو distro أو flavor) هي البيت المبني فوق الأساسات نفسها. وكلها Linux.',
         'A distribution (distro, flavour) is a house built on the same foundation. All of them are Linux.'))

F['l-1-4/c3'] = flow([
    N(('Linux kernel', 'Linux kernel'), ('الأساس', 'The base'), ic='kernel'),
    N(('Debian', 'Debian'), ('توزيعة بُنيت فوق الـ kernel', 'A distro built on the kernel'), ic='package'),
    N(('Ubuntu', 'Ubuntu'), ('Debian محسَّن، مجاني بالكامل', 'An improved Debian, fully free'), ic='server', tone='hi'),
], via=[('بُني عليه', 'built on'), ('حُسِّن منه', 'improved into')],
   cap=('Ubuntu (أوبونتو) أحد أبناء Debian، واشتهر لأنه مشروع open source مُدار جيدًا.',
        'Ubuntu ("oo-BOON-too") is a child of Debian, popular because it is a well-run open-source project.'))

F['l-1-4/c4'] = tree(N('Ubuntu', ('الأب', 'The parent'), ic='server', tone='hi', kids=[
    N('Lubuntu', ('خفيف للأجهزة القديمة', 'Light, for old machines')),
    N('Xubuntu', ('بواجهة Xfce', 'With the Xfce desktop')),
    N('Kubuntu', ('بواجهة KDE', 'With the KDE desktop')),
]), cap=('السلسلة كاملة: Linux kernel ← Debian ← Ubuntu ← نسخ Ubuntu. وكل ذلك بفضل الـ open source.',
         'The whole chain: Linux kernel → Debian → Ubuntu → Ubuntu flavours, all thanks to open source.'))

F['l-1-5/c1'] = compare([
    {'h': 'CD / DVD', 'ic': 'disk', 'rows': [('قارئ أقراص', 'A disc drive'), ('نادر اليوم', 'Rare today')]},
    {'h': ('فلاشة USB', 'USB stick'), 'ic': 'usb', 'rows': [('أي جهاز فيه منفذ USB', 'Any machine with USB'), ('الخيار الشائع', 'The usual choice')]},
    {'h': 'VirtualBox', 'ic': 'laptop', 'tone': 'hi', 'tag': ('الأسهل', 'Easiest'), 'rows': [('ملف الـ ISO فقط', 'Just the ISO file'), ('جهاز وهمي آمن على جهازك', 'A safe virtual machine on your PC')]},
], keys=[('تحتاج إلى', 'You need'), ('اليوم', 'Today')],
   cap=('الـ installation media هو الوسيط الذي يُقلع منه الجهاز ليبدأ التثبيت.', 'Installation media is what the machine boots from to start installing.'))

F['l-1-5/c5'] = decide(N(('هل في جهازك قارئ CD؟', 'Does your machine have a CD drive?'), ic='disk'), [
    N(('استخدم الفلاشة', 'Use the USB stick'), ('أي جهاز فيه USB', 'Any machine with USB'), ic='usb', cond=('لا', 'No')),
    N(('اختر الأسهل لك', 'Pick the easier one'), ('الاثنان يعملان', 'Both work'), ic='check-circle', cond=('نعم، والاثنان متاحان', 'Yes, both available')),
    N(('فلاشة أو VirtualBox', 'USB or VirtualBox'), ('الـ CD نادر جدًا', 'CDs are very rare'), ic='laptop', tone='hi', cond=('اليوم', 'Today')),
], cap=('وإذا فتح Windows نافذة الحرق عندما تضع CD فارغًا، فاضغط Cancel: سنحرق بـ InfraRecorder.',
        'If Windows pops up its burning window for a blank CD, press Cancel: we burn with InfraRecorder.'))

F['l-1-6/c11'] = flow([
    N('Language', ('English', 'English')),
    N('Keyboard', ('English (US)', 'English (US)')),
    N(('Type of install', 'Type of install'), ('Ubuntu Server (ليس minimized)', 'Ubuntu Server (not minimized)')),
    N('Network', ('IP تلقائي من DHCP', 'Automatic IP from DHCP')),
    N('Proxy', ('فارغ', 'Empty')),
    N('Mirror', ('اتركه كما هو', 'Leave as is')),
    N('Storage', ('Use an entire disk', 'Use an entire disk'), tone='hi', tag=('انتبه', 'Careful')),
    N('Profile', ('الاسم، اسم السيرفر، المستخدم، كلمة المرور', 'Name, server name, user, password')),
    N('Ubuntu Pro', ('Skip for now', 'Skip for now')),
    N('SSH', ('حدّد Install OpenSSH server', 'Tick Install OpenSSH server'), tone='hi', tag=('الأهم', 'Key')),
    N('Featured snaps', ('لا تختر شيئًا', 'Pick nothing')),
    N('Reboot now', ('ثم login', 'Then log in')),
], cap=('الشاشات في 24.04 بترتيب آخر، لكن الأفكار نفسها: انتبه لشاشة Storage، ولا تنسَ OpenSSH.',
        'Ubuntu 24.04 orders the screens differently, but the ideas are the same: be careful on Storage, and tick OpenSSH.'))

F['l-1-7/c1'] = flow([
    N(('Backup', 'Backup'), ('خطأ في التقسيم قد يمسح بياناتك', 'A partition mistake can wipe data'), ic='download', tone='hi'),
    N(('UEFI أم Legacy؟', 'UEFI or Legacy?'), ('انظر إلى BIOS Mode', 'Check BIOS Mode'), c='msinfo32', ic='info'),
    N(('BitLocker', 'BitLocker'), ('Suspend، واحفظ الـ recovery key', 'Suspend it, keep the recovery key'), c='manage-bde -status', ic='lock'),
    N(('Fast Startup', 'Fast Startup'), ('أوقفه من Power Options', 'Turn it off in Power Options'), ic='shutdown'),
], cap=('dual boot = نظامان على القرص نفسه، تختار بينهما عند كل تشغيل. جهّز Windows بهذه الخطوات الأربع قبل أي تقسيم.',
        'Dual boot = two systems on one disk, you pick at every start. Prepare Windows with these four steps before any partitioning.'))
