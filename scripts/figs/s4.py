from lib import *

F = {}

# ---- 4.1 RAID
F['l-4-1/c1'] = matrix([('السرعة', 'Speed'), ('الحماية', 'Protection'), ('سعة 2 × 1TB', 'Capacity of 2 × 1TB')], [
    ('RAID 0', ['y', 'n', '2TB']),
    ('RAID 1', [('مثل قرص واحد', 'Like one disk'), 'y', '1TB']),
    ('RAID 10', ['y', 'y', ('نصف المجموع (4 أقراص)', 'Half the total (4 disks)')], 'hi'),
], corner=('المستوى', 'Level'),
   cap=('RAID = Redundant Array of Inexpensive (أو Independent) Disks: أقراص مربوطة معًا تفعل ما لا يفعله قرص واحد. توجد مستويات أخرى، والكورس يركّز على 0 و1 و10.',
        'RAID = Redundant Array of Inexpensive (or Independent) Disks: disks tied together to do what one cannot. Other levels exist; the course covers 0, 1 and 10.'))

F['l-4-1/c2'] = disks([{'disks': [D('sdb', ['A1', 'A3', 'A5'], size='1TB'), D('sdc', ['A2', 'A4', 'A6'], size='1TB')]}],
    file=['A1', 'A2', 'A3', 'A4', 'A5', 'A6'], total=('volume واحد بسعة 2TB. قرصان يعملان معًا = أسرع', 'One 2TB volume. Two disks working at once = faster'),
    cap=('striping: لا يحمل أي قرص الملف كاملًا. يتعطّل قرص = يضيع كل شيء، ولهذا لا يعدّه بعضهم RAID حقيقيًا.',
         'Striping: no disk holds the whole file. Lose one disk = lose everything, which is why some say it is not real RAID.'))

F['l-4-1/c3'] = disks([{'disks': [D('sdb', ['A1', 'A2', 'A3'], size='1TB'), D('sdc', ['A1', 'A2', 'A3'], fail=True, size='1TB')]}],
    file=['A1', 'A2', 'A3'], total=('سعة 1TB فقط: الثاني نسخة طبق الأصل', 'Only 1TB: the second is an exact copy'),
    cap=('mirror: تعطّل sdc ولم يضِع شيء، فـ sdb فيه كل البيانات. ركّب قرصًا جديدًا، فيضيفه mdadm ويُجري sync.',
         'Mirror: sdc failed and nothing was lost; sdb has every block. Fit a new disk and mdadm adds it and syncs.'))

F['l-4-1/c4'] = matrix([('RAID 1', 'RAID 1'), ('backup', 'backup')], [
    (('قرص يتعطّل', 'A disk dies'), [('نعم، دون توقف', 'Yes, no downtime'), ('نعم، لكنها قد لا تكون أحدث نسخة', 'Yes, but maybe not the latest copy')]),
    (('حذفت ملفًا بالخطأ', 'You delete a file by mistake'), [('لا: يُحذف من القرصين', 'No: deleted on both disks'), ('نعم', 'Yes')]),
], corner=('ينقذك؟', 'Saves you?'),
   cap=('redundancy ليست backup. الخطة الصحيحة فيها الاثنان.', 'Redundancy is not backup. A good plan has both.'))
F['l-4-1/c4']['rows'][1]['v'][1] = 'y'

F['l-4-1/c5'] = disks([
    {'h': ('mirror 1', 'mirror 1'), 'disks': [D('sdb', ['A1', 'A3']), D('sdc', ['A1', 'A3'])]},
    {'h': ('mirror 2', 'mirror 2'), 'disks': [D('sdd', ['A2', 'A4']), D('sde', ['A2', 'A4'])]},
], file=['A1', 'A2', 'A3', 'A4'], total=('stripe فوق mirrors: سرعة RAID 0 + حماية RAID 1', 'A stripe over mirrors: RAID 0 speed + RAID 1 safety'),
    cap=('RAID 10 = 1+0. وقد يكون hardware (بطاقة) أو software (mdadm في الكورس). واستخدم أقراصًا متطابقة: الحجم والشركة والطراز.',
         'RAID 10 = 1+0. It can be hardware (a card) or software (mdadm here). Use matching disks: same size, maker and model.'))

# ---- 4.2 RAID 1 with mdadm
F['l-4-2/c1'] = anatomy([
    ('sudo mdadm', ('أداة RAID', 'The RAID tool')),
    ('--create', ('أنشئ array جديدة', 'Create a new array')),
    ('/dev/md0', ('اسم الـ array', 'The array name'), ('قد تكون md127 أيضًا', 'Could also be md127')),
    ('--level=1', ('RAID 1', 'RAID 1')),
    ('--raid-devices=2', ('عدد الأقراص', 'Number of disks')),
    ('/dev/sdb1 /dev/sdc1', ('الـ partitions', 'The partitions')),
], cap=('بعد Continue? y، إذا ظهر mdadm: array /dev/md0 started فكل شيء على ما يرام.', 'After Continue? y, "mdadm: array /dev/md0 started" means all is well.'))

F['l-4-2/c2'] = layers([
    N(('file system: ext4', 'file system: ext4'), c='sudo mkfs.ext4 /dev/md0', tone='hi'),
    N(('/dev/md0: الـ array', '/dev/md0: the array'), ('State: active, resyncing', 'State: active, resyncing')),
    N(('الأقراص', 'The disks'), parts=[N(c='sdb1'), N(c='sdc1')]),
], top=('من الأعلى إلى الأسفل', 'Top to bottom'),
   cap=('file system واحد على md0، لا على كل partition. ويمكنك استخدام الـ array أثناء الـ sync. التفاصيل: mdadm --detail /dev/md0',
        'One file system on md0, not on each partition. You can use the array while it syncs. Details: mdadm --detail /dev/md0'))

F['l-4-2/c3'] = routes([
    (('ما جرّبه أولًا', 'What failed first'), 'bad', [
        N(c='sudo mdadm --detail --scan', d=('يعمل بصلاحيات root', 'Runs as root'), ic='shield'),
        N(c='>> mdadm.conf', d=('ينفّذه الـ shell الخاص بك، دون root', 'Done by YOUR shell, not root'), ic='user'),
        N('permission denied', ic='close', tone='bad')]),
    (('الحل الأنظف', 'The clean fix'), 'hi', [
        N(c='sudo mdadm --detail --scan', ic='shield'),
        N(c='| sudo tee -a', d=('tee يكتب بصلاحيات root', 'tee writes as root'), ic='pipe'),
        N(('ARRAY /dev/md0 في آخر الملف', 'ARRAY /dev/md0 at the end'), ic='check-circle', tone='hi')]),
], cap=('sudo يرفع الأمر الذي بعده فقط. أما >> فيُنفّذه الـ shell الخاص بك. ولهذا: | sudo tee -a. والهدف أن تعود الـ array بعد الـ reboot.',
        'sudo lifts only the command after it; >> is done by your own shell. Hence | sudo tee -a. The goal: the array returns after reboot.'))

F['l-4-2/c4'] = flow([
    N(('الجهاز يُقلع', 'Machine boots'), ic='play'),
    N('initramfs', ('أول ملفات يقرؤها النظام', 'The first files the system reads'), ic='package', tone='hi'),
    N(('يعرف md0 من البداية', 'Knows md0 from the start'), ic='raid'),
    N(('النظام جاهز', 'System ready'), ic='check-circle'),
], cap=('sudo update-initramfs -u يضيف إعدادات الـ array إلى هذه الملفات. خطوة ينساها كثيرون.', 'sudo update-initramfs -u puts the array settings into those files. A step many forget.'))

F['l-4-2/c5'] = ladder([
    N(('لا يُفحص أبدًا وقت الـ boot', 'Never checked at boot'), k='0'),
    N(('partition النظام', 'The system partition'), k='1', d=('يُفحص أولًا', 'Checked first')),
    N(('أي قرص آخر، ومنه md0', 'Any other disk, md0 too'), k='2', tone='hi', d=('UUID=…  /mnt/raid  ext4  defaults  0  2', 'UUID=…  /mnt/raid  ext4  defaults  0  2')),
], cap=('آخر رقم في سطر fstab (pass). وdump قبله طريقة backup قديمة: اتركه 0. واحذف سطري sdb وsdc لأنهما صارا جزءًا من الـ array.',
        'The last number in an fstab line (pass). dump before it is an old backup method: leave 0. Remove the sdb and sdc lines: they are part of the array now.'))

F['l-4-2/c6'] = flow([
    N(c='mdadm --create', d=('1. أنشئ', '1. create'), ic='raid'),
    N(c='mkfs.ext4 /dev/md0', d=('2. file system', '2. file system'), ic='disk'),
    N(c='mdadm.conf', d=('3. احفظ الوصف', '3. save the description'), ic='file'),
    N(c='update-initramfs -u', d=('4. يعرفها مع الـ boot', '4. known at boot'), ic='refresh'),
    N(c='/mnt/raid + fstab', d=('5. مكان وسطر', '5. a place and a line'), ic='folder'),
    N(c='mount /dev/md0', d=('6. ركّب واستخدم', '6. mount and use'), ic='check-circle', tone='hi'),
], cap=('تابع الـ sync بـ cat /proc/mdstat (أو watch cat /proc/mdstat). كانت 7%، والـ array تعمل أثناءها.',
        'Follow the sync with cat /proc/mdstat (or watch …). It was at 7%, and the array works meanwhile.'))

# ---- 4.3 removing RAID
F['l-4-3/c1'] = flow([
    N(c='sudo umount /dev/md0', d=('فُكّ التركيب أولًا', 'Unmount first'), ic='folder'),
    N(c='df -h', d=('تأكد أن md0 اختفى', 'Check md0 is gone'), ic='search'),
    N(c='sudo mdadm --stop /dev/md0', d=('أوقف الـ array', 'Stop the array'), ic='shutdown'),
    N(c='sudo mdadm --remove /dev/md0', d=('أزِلها', 'Remove it'), ic='close', tone='hi'),
], cap=('الترتيب مهم: لا توقف array ما زالت مركّبة ويستخدمها النظام.', 'Order matters: never stop an array that is still mounted and in use.'))

F['l-4-3/c2'] = routes([
    (('إن تركت الختم', 'If you leave the stamp'), 'bad', [
        N(c='sdb1 + sdc1', d=('ما زال عليهما superblock', 'Still carry a superblock'), ic='disk'),
        N(('النظام يجمّع الـ array مجددًا', 'System re-assembles the array'), ic='warning', tone='bad')]),
    (('بعد zero-superblock', 'After zero-superblock'), 'hi', [
        N(c='sudo mdadm --zero-superblock /dev/sdb1 /dev/sdc1', ic='close'),
        N(('partitions عادية', 'Plain partitions'), ('حرّة للاستخدام', 'Free to reuse'), ic='check-circle', tone='hi')]),
], cap=('الـ superblock ختم صغير يقول «هذا الـ partition جزء من array». امسحه من كل قرص.', 'The superblock is a small stamp saying "this partition belongs to an array". Wipe it from each disk.'))

F['l-4-3/c3'] = matrix([('السطر الذي تحذفه', 'Line to delete'), ('إن تركته', 'If you leave it')], [
    ({'c': 'mdadm.conf'}, [{'c': 'ARRAY /dev/md0 …'}, ('يبحث عن array لم تعد موجودة', 'Looks for an array that is gone')]),
    ({'c': 'fstab'}, [{'c': 'UUID=… /mnt/raid …'}, ('قد يتوقف الـ boot بحثًا عنه', 'Boot may hang looking for it')], 'bad'),
], corner=('الملف', 'File'),
   cap=('الملفان: /etc/mdadm/mdadm.conf و /etc/fstab. ثم sudo update-initramfs -u كي تنسى ملفات الإقلاع الـ array أيضًا.', 'The files: /etc/mdadm/mdadm.conf and /etc/fstab. Then sudo update-initramfs -u so the boot files forget the array too.'))

# ---- 4.4 Samba
F['l-4-4/c1'] = flow([
    N(('أجهزة Windows', 'Windows PCs'), ic='laptop'),
    N(('الشبكة', 'The network'), ic='network'),
    N(('Samba على Ubuntu', 'Samba on Ubuntu'), c='smbd + nmbd', ic='samba', tone='hi'),
    N(('المجلد المشترك', 'Shared folder'), c='/mnt/sdb', ic='folder'),
], cap=('Samba يجعل مجلدًا على سيرفر Ubuntu يظهر في Windows كأنه مجلد شبكة عادي. تحقّق أنه يعمل: systemctl status smbd',
        'Samba makes a folder on the Ubuntu server show up in Windows like any network folder. Check it runs: systemctl status smbd'))

F['l-4-4/c2'] = compare([
    {'c': '# comment', 'ic': 'info', 'rows': [('تعليق للقراءة', 'A note to read'), ('لا', 'None')]},
    {'c': '; browseable = yes', 'ic': 'edit', 'rows': [('إعداد معطّل يعرض القيمة الافتراضية', 'A disabled setting showing the default'), ('لا', 'None')]},
    {'c': 'browseable = yes', 'ic': 'check', 'tone': 'hi', 'rows': [('إعداد فعّال', 'An active setting'), ('نعم', 'Yes')]},
], keys=[('ما هو', 'What it is'), ('تأثيره', 'Effect')],
   cap=('معظم smb.conf معطّل. لا حاجة إلى كتابة إعداد قيمته الافتراضية تناسبك. وخذ نسخة .bak قبل التعديل.',
        'Most of smb.conf is switched off. No need to write a setting whose default suits you. Save a .bak before editing.'))

F['l-4-4/c3'] = flow([
    N(('مستخدم Linux موجود', 'An existing Linux user'), c='bob', ic='user'),
    N(c='sudo smbpasswd -a bob', d=('-a = add: كلمة مرور Samba', '-a = add: a Samba password'), ic='key', tone='hi'),
    N(c='sudo systemctl restart smbd', d=('طبّق التغييرات', 'Apply changes'), ic='refresh'),
    N(('يدخل من Windows', 'Signs in from Windows'), c='\\\\testserv\\hello', ic='laptop'),
], cap=('الـ share في smb.conf: ‏[hello] ثم path = /mnt/sdb. ولن يدخله أحد حتى تضيفه إلى Samba بـ smbpasswd.',
        'The share in smb.conf: [hello] then path = /mnt/sdb. Nobody gets in until you add them to Samba with smbpasswd.'))

F['l-4-4/c4'] = matrix([('يظهر في Network', 'Shows in Network'), ('يدخل بكتابة العنوان', 'Reachable by address')], [
    ({'c': 'browseable = yes'}, ['y', 'y'], 'hi'),
    ({'c': 'browseable = no'}, ['n', 'y']),
], cap=('browseable يخفي الـ share من القائمة فقط. ومن يعرف \\\\testserv\\hello ما زال يستطيع الوصول إليه.',
        'browseable only hides the share from the list. Anyone who knows \\\\testserv\\hello can still reach it.'))

F['l-4-4/c5'] = compare([
    {'c': 'guest ok = yes', 'ic': 'user', 'tone': 'bad', 'rows': [('أي أحد، دون كلمة مرور (nobody)', 'Anyone, no password (nobody)'), ('قراءة فقط', 'Read only')]},
    {'c': 'guest ok = yes\nwriteable = yes', 'ic': 'edit', 'rows': [('أي أحد', 'Anyone'), ('قراءة وكتابة', 'Read and write')]},
    {'c': 'guest ok = no\nwriteable = yes\nvalid users = bob liam', 'ic': 'lock', 'tone': 'hi', 'tag': ('للعمل', 'For work'), 'rows': [('bob وliam فقط، بكلمة مرور', 'Only bob and liam, with a password'), ('قراءة وكتابة', 'Read and write')]},
], keys=[('من يدخل', 'Who gets in'), ('ماذا يفعل', 'What they can do')],
   cap=('writeable = yes هو read only = no نفسه بالعكس: اختر واحدًا. والنتيجة: دخل liam وكتب ملف liam was here.',
        'writeable = yes is read only = no in reverse: pick one. Result: liam signed in and wrote "liam was here".'))

F['l-4-4/c6'] = compare([
    {'c': 'hide unreadable = no', 'ic': 'folder', 'rows': [('يرى lost+found و777.txt', 'Sees lost+found and 777.txt'), ('يرفض عندما يحاول فتحها', 'Refused when opening them')]},
    {'c': 'hide unreadable = yes', 'ic': 'shield', 'tone': 'hi', 'rows': [('لا يراها أصلًا', 'Does not see them at all'), ('لا شيء يُفتح خطأً', 'Nothing to try')]},
], keys=[('ما يراه المستخدم في Windows', 'What the Windows user sees'), ('عند الفتح', 'On opening')],
   cap=('مثال قسم الحسابات: الآخرون لا يُمنعون من الفتح فقط، بل لا يرون الملفات. جرّبه: chmod 000 فيختفي الملف في اللحظة نفسها.',
        'Think of Accounts: others are not just blocked, they never see the files. Try chmod 000 and the file vanishes at once.'))

# ---- 4.5 cron
F['l-4-5/c2'] = ladder([
    N(c='/etc/cron.hourly', k=('ساعة', 'hour'), d=('كل script هنا يعمل كل ساعة', 'Every script here runs hourly')),
    N(c='/etc/cron.daily', k=('يوم', 'day')),
    N(c='/etc/cron.weekly', k=('أسبوع', 'week')),
    N(c='/etc/cron.monthly', k=('شهر', 'month')),
], cap=('ضع script في المجلد المناسب ويعمل وحده. وكل ما فيها يعمل بصلاحيات root، فاحذر.', 'Drop a script in the right folder and it runs by itself. Everything there runs as root, so be careful.'))

F['l-4-5/c3'] = compare([
    {'c': 'crontab -e', 'ic': 'user', 'tone': 'hi', 'tag': ('الافتراضي', 'Default'), 'rows': [('جدولك أنت', 'Your own table'), ('صلاحياتك', 'Your rights'), ('أي مهمة لا تحتاج root', 'Anything that does not need root')]},
    {'c': 'sudo crontab -e', 'ic': 'shield', 'rows': [('جدول root', "root's table"), ('root: كل شيء', 'root: everything'), ('ما يحتاج root فعلًا فقط', 'Only what truly needs root')]},
], keys=[('الجدول', 'Table'), ('تعمل المهمة بصلاحيات', 'Job runs with'), ('ضع فيه', 'Put in it')],
   cap=('crontab -l يعرض جدولك. والمهمة في جدول مستخدم عادي أكثر أمانًا ونظافة.', 'crontab -l shows your table. A job in a normal user\'s table is safer and cleaner.'))

F['l-4-5/c4'] = matrix([('المعنى', 'Means'), ('صحيح؟', 'Right?')], [
    ({'c': '* * * * *  service ssh start'}, [('كل دقيقة، إلى الأبد', 'Every minute, forever'), 'n'], 'bad'),
    ({'c': '* * * * 1  …'}, [('كل دقيقة طوال يوم الاثنين', 'Every minute all Monday'), 'n'], 'bad'),
    ({'c': '0 6 * * 1  service ssh restart'}, [('كل اثنين الساعة 6:00 صباحًا', 'Mondays at 6:00 AM'), 'y'], 'hi'),
], cap=('الخانات الخمس: دقيقة (0–59)، ساعة (0–23)، يوم الشهر، الشهر، يوم الأسبوع (0 = الأحد). و* = أي قيمة، فانتبه لما تتركه نجمة.',
        'Five fields: minute (0–59), hour (0–23), day of month, month, weekday (0 = Sunday). * = any value, so mind what you leave as *.'))

F['l-4-5/c5'] = anatomy([
    ('55', ('m: الدقيقة', 'm: minute')),
    ('17', ('h: الساعة', 'h: hour'), ('الخامسة عصرًا. لو كتبت 5 فهي الخامسة فجرًا', '5 PM. Writing 5 would mean 5 AM')),
    ('*', ('dom: أي يوم في الشهر', 'dom: any day of month')),
    ('*', ('mon: أي شهر', 'mon: any month')),
    ('5', ('dow: الجمعة', 'dow: Friday')),
    ('cp -R /home/cody/original /mnt/backup/cody', ('الأمر', 'The command'), ('backup للمجلد', 'Back up the folder')),
], cap=('الشركة تُغلق في الخامسة، فالـ backup كل جمعة في 5:55 عصرًا، حتى لو كنت في إجازة.', 'The office shuts at 5, so the backup runs every Friday at 5:55 PM, even while you are on leave.'))

# ---- 4.6 SSH
F['l-4-6/c1'] = flow([
    N(('جهازك', 'Your computer'), ('PuTTY أو terminal', 'PuTTY or a terminal'), ic='laptop'),
    N('SSH', ('اتصال مشفّر، port 22', 'Encrypted, port 22'), ic='ssh', tone='hi'),
    N(('السيرفر', 'The server'), c='systemctl status ssh', ic='server'),
], cap=('سُجّلت الدورة كلها عبر SSH من Windows. ويُثبَّت مع Ubuntu إذا اخترت OpenSSH وقت التثبيت.',
        'The whole course was recorded over SSH from Windows. It comes with Ubuntu if you ticked OpenSSH at install.'))

F['l-4-6/c2'] = anatomy([
    ('ssh', ('البرنامج', 'The program'), ('من PowerShell أو Mac أو Linux', 'From PowerShell, Mac or Linux')),
    ('cody', ('المستخدم', 'User')),
    ('@192.168.1.50', ('السيرفر: IP أو hostname', 'Server: IP or hostname'), None, True),
], cap=('في PuTTY: Host Name = السيرفر، Port = 22، Connection type = SSH، ثم Open.', 'In PuTTY: Host Name = the server, Port = 22, Connection type = SSH, then Open.'))

F['l-4-6/c3'] = routes([
    (('الاتصال الطبيعي', 'A normal connection'), 'hi', [
        N(('أنت', 'You'), ic='laptop'),
        N(('البصمة نفسها', 'Same host key'), ('يتذكّرها جهازك من أول مرة', 'Remembered since the first time'), ic='key'),
        N(('السيرفر الحقيقي', 'The real server'), ic='server', tone='hi')]),
    (('man-in-the-middle', 'man-in-the-middle'), 'bad', [
        N(('أنت', 'You'), ic='laptop'),
        N(('سيرفر مزيّف', 'A fake server'), ('بصمة مختلفة', 'A different key'), ic='warning', tone='bad'),
        N(('SSH يحذّرك', 'SSH warns you'), ('الرد الآمن الوحيد: Cancel', 'The only safe answer: Cancel'), ic='shield')]),
], cap=('إذا تغيّرت البصمة ولم تُعِد تثبيت النظام أو تغيّر المفتاح، فهناك خطأ ما. لا تكتب كلمة المرور.',
        'If the key changed and you did not reinstall or replace it, something is wrong. Do not type your password.'))

F['l-4-6/c4'] = ladder([
    N(('root + كلمة مرور', 'root + password'), k='✕', d=('الاسم معروف للجميع، وينقصهم كلمة المرور فقط', 'Everyone knows the name; only the password is missing'), tone='bad', tag=('الأخطر', 'Worst')),
    N(('مستخدمك + كلمة مرور', 'Your user + password'), k='~', d=('ثم sudo عند الحاجة', 'Then sudo when needed')),
    N(('مستخدمك + key', 'Your user + key'), k='✓', d=('لا توجد كلمة مرور تُسرق', 'No password to steal'), tone='hi', tag=('الأفضل', 'Best')),
], cap=('ssh-keygen ينشئ المفتاح على جهازك، وssh-copy-id يرسله إلى السيرفر. وتأكد من PermitRootLogin في sshd_config.',
        'ssh-keygen makes the key on your machine, ssh-copy-id sends it to the server. Check PermitRootLogin in sshd_config.'))

# ---- 4.7 Apache
F['l-4-7/c1'] = flow([
    N(c='sudo apt-get update', d=('حدّث القوائم أولًا', 'Refresh the lists first'), ic='refresh'),
    N(c='sudo apt-get install apache2', d=('apache2 وليس apache', 'apache2, not apache'), ic='download'),
    N(('Apache يعمل فورًا', 'Apache runs at once'), ('web server: الأشهر في العالم', 'The most used web server'), ic='apache', tone='hi'),
], cap=('Apache موجود على Windows وMac وLinux وUnix، ومعظم سيرفرات الويب تعمل به.', 'Apache runs on Windows, Mac, Linux and Unix; most web servers use it.'))

F['l-4-7/c2'] = flow([
    N(('المتصفح', 'Browser'), c='http://10.0.0.15', ic='globe'),
    N('Apache', ('يستقبل الطلب', 'Takes the request'), ic='apache'),
    N(c='/var/www/html/index.html', d=('يقرأ الصفحة', 'Reads the page'), ic='file'),
    N('It works!', ('Apache2 Ubuntu Default Page', 'Apache2 Ubuntu Default Page'), ic='check-circle', tone='hi'),
], cap=('اعرف الـ IP بـ ip a ثم افتحه في المتصفح. ومن خارج الشبكة تحتاج port forwarding على الـ router.',
        'Find the IP with ip a and open it in a browser. From outside your network you need port forwarding on the router.'))

F['l-4-7/c3'] = tree(N(c='/var/www/html/index.html', d=('الصفحة الافتراضية', 'The default page'), ic='file', kids=[
    N(c='<head>', d=('غير ظاهر للزائر', 'Not shown to the visitor'), kids=[
        N(c="<title>Cody's Web Page</title>", d=('اسم التبويب', 'The tab name'), tone='hi'),
    ]),
    N(c='<body>', d=('المحتوى الظاهر', 'What the visitor sees'), kids=[
        N(c='<h1>My Awesome Web Page :)</h1>', d=('العنوان في الصفحة', 'The heading on the page'), tone='hi'),
    ]),
]), cap=('عدّل بـ sudo nano واحفظ، ثم refresh: يظهر التغيير فورًا. و/var/www لا يوجد إلا بعد تثبيت Apache.',
         'Edit with sudo nano, save, refresh: the change shows at once. /var/www only exists once Apache is installed.'))

F['l-4-7/c4'] = matrix([('ماذا يفعل', 'Does'), ('الصفحة متاحة بعده', 'Page up after')], [
    ({'c': 'status'}, [('يعمل أم لا', 'Running or not'), '~']),
    ({'c': 'stop'}, [('يوقف Apache', 'Stops Apache'), 'n'], 'bad'),
    ({'c': 'start'}, [('يشغّله', 'Starts it'), 'y']),
    ({'c': 'restart'}, [('stop ثم start: بعد أي تعديل في الإعدادات', 'stop + start: after any config change'), 'y'], 'hi'),
], corner=('sudo systemctl … apache2', 'sudo systemctl … apache2'),
   cap=('الاسم apache2 في كل الأوامر، لا apache.', 'The name is apache2 in every command, never apache.'))
