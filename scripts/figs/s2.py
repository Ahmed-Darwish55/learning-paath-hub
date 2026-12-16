from lib import *

F = {}

# ---- 2.1 sudo and root
F['l-2-1/c1'] = compare([
    {'h': ('عادة Windows', 'The Windows habit'), 'ic': 'laptop', 'tone': 'bad', 'rows': [('الجميع Administrator', 'Everyone is Administrator'), ('بصلاحيات كاملة طوال الوقت', 'With full power all the time')]},
    {'h': ('الصحيح في Ubuntu', 'The Ubuntu way'), 'ic': 'shield', 'tone': 'hi', 'rows': [('لا أحد يدخل بـ root', 'Nobody logs in as root'), ('مستخدم عادي + sudo عند الحاجة', 'A normal user + sudo when needed')]},
], keys=[('من يملك كل شيء؟', 'Who holds full power?'), ('كيف تعمل يوميًا؟', 'How you work daily')],
   cap=('root (أو superuser) يستطيع فعل أي شيء على السيرفر، مثل Administrator في Windows. ولهذا لا تدخل به أبدًا.',
        'root (the superuser) can do anything on the server, like Administrator on Windows. That is exactly why you never log in as it.'))

F['l-2-1/c2'] = routes([
    (('الدخول بـ root', 'Logging in as root'), 'bad', [
        N('root', ic='user'), N(('أي كلمة مرور', 'Any password'), ic='key'), N(('مرفوض: root مقفل', 'Refused: root is locked'), ('ليس له كلمة مرور أصلًا', 'It has no password at all'), ic='lock', tone='bad')]),
    (('الطريق الصحيح', 'The right way'), 'hi', [
        N(('مستخدمك', 'Your user'), ('الذي أنشأته وقت التثبيت', 'Created during install'), ic='user'),
        N(('sudo + الأمر', 'sudo + the command'), c='sudo apt-get update', ic='shield'),
        N(('يُنفَّذ بصلاحيات root', 'Runs with root power'), ('لهذا الأمر فقط', 'For this command only'), ic='check-circle', tone='hi')]),
], cap=('root موجود لكنه مقفل. وعندما تحتاج صلاحياته، تستعيرها لأمر واحد بكتابة sudo قبله.',
        'root exists but is locked. When you need its power, borrow it for one command by putting sudo first.'))

F['l-2-1/c3'] = routes([
    (('لو كان لـ root كلمة مرور', 'If root had a password'), 'bad', [
        N(('أنت', 'You'), ('ترسل كلمة مرور root', 'Send the root password'), ic='laptop'),
        N(('مخترق في المنتصف', 'Man in the middle'), ('يلتقطها', 'Catches it'), ic='warning', tone='bad'),
        N(('يملك السيرفر كله', 'Owns the whole server'), ic='server', tone='bad')]),
    (('root مقفل + SSH مشفّر', 'root locked + encrypted SSH'), 'hi', [
        N(('أنت', 'You'), ('تدخل بمستخدمك', 'Log in as your user'), ic='laptop'),
        N(('لا شيء يُسرق', 'Nothing to steal'), ('root بلا كلمة مرور، والاتصال مشفّر', 'root has no password, the line is encrypted'), ic='lock'),
        N(('السيرفر آمن', 'Server stays safe'), ic='shield', tone='hi')]),
], cap=('المخترق يعرف أن root موجود على كل جهاز Linux. فإن لم يكن له كلمة مرور، فلا يوجد ما يُسرق.',
        'Attackers know every Linux box has root. If root has no password, there is nothing to steal.'))

F['l-2-1/c4'] = routes([
    (('تعمل بـ root طوال الوقت', 'Working as root all the time'), 'bad', [
        N(('خطأ كتابي', 'A typo'), ('أمر أو مسار خاطئ', 'Wrong command or path'), ic='edit'),
        N(('يُنفَّذ فورًا', 'Runs at once'), ic='play'),
        N(('النظام يتلف', 'System damaged'), ic='warning', tone='bad')]),
    (('تعمل بمستخدمك + sudo', 'Your user + sudo'), 'hi', [
        N(('الخطأ نفسه دون sudo', 'Same typo, no sudo'), ic='edit'),
        N(('مرفوض', 'Refused'), ('you need root privileges', 'you need root privileges'), ic='lock'),
        N(('تراجع الأمر', 'You re-check it'), ('هل أحتاج root فعلًا؟', 'Did I really need root?'), ic='check-circle', tone='hi')]),
], cap=('sudo يحميك من نفسك. وبعد كتابة كلمة المرور يتذكّرها نحو 15 دقيقة.',
        'sudo protects you from yourself. After you type your password it remembers it for about 15 minutes.'))

# ---- 2.2 getting around
F['l-2-2/c1'] = flow([
    N(('اسم المستخدم', 'Username'), ('ثم Enter', 'then Enter'), ic='user'),
    N(('كلمة المرور', 'Password'), ('لا يظهر شيء وأنت تكتب. هذا طبيعي', 'Nothing shows as you type. Normal'), ic='key', tone='hi'),
    N(('أنت داخل', "You're in"), ('Last login · System load · Memory usage', 'Last login · System load · Memory usage'), ic='terminal'),
], cap=('عدم ظهور النجوم أو النقاط ميزة أمان: السيرفر يستقبل ما تكتبه حتى لو لم تره.',
        'No stars or dots on purpose: the server receives what you type even though you cannot see it.'))

F['l-2-2/c2'] = anatomy([
    ('cody', ('المستخدم الداخل', 'Who is logged in')),
    ('@testserv', ('اسم السيرفر (hostname)', 'The server name (hostname)'), None, True),
    (':~', ('أين تقف الآن. ~ = مجلد منزلك', 'Where you are. ~ = your home'), None, True),
    ('$', ('جاهز لاستقبال أمر', 'Ready for a command'), None, True),
], cap=('الـ prompt بوصلتك في Bash: يتغيّر الجزء بعد : كلما تنقّلت، فيخبرك دائمًا أين أنت.',
        'The prompt is your compass in Bash: the part after : changes as you move, so it always tells you where you are.'))

F['l-2-2/c3'] = flow([
    N(c='cd /', d=('جذر الشجرة: يصبح الـ prompt ‏:/$', 'The root: prompt becomes :/$'), ic='folder'),
    N(c='ls', d=('الأزرق = directories', 'Blue = directories'), ic='search'),
    N(c='cd etc', d=('يصبح ‏:/etc$', 'Prompt becomes :/etc$'), ic='folder'),
    N(c='cd ~', d=('يعيدك إلى منزلك من أي مكان', 'Back home from anywhere'), ic='home', tone='hi'),
], cap=('ls يعرض ما هنا، وcd يغيّر مكانك. وراقب الـ prompt بعد كل cd.', 'ls shows what is here, cd changes where you are. Watch the prompt after every cd.'))

F['l-2-2/c4'] = flow([
    N(c='mkdir newdir', d=('make directory: مجلد جديد', 'make directory: a new folder'), ic='plus'),
    N(('newdir فارغ', 'newdir is empty'), ic='folder'),
    N(c='rmdir newdir', d=('remove directory: يُحذف لأنه فارغ', 'remove directory: works because it is empty'), ic='close', tone='hi'),
], cap=('rmdir يحذف المجلد الفارغ فقط. والأسماء المختصرة (mkdir وrmdir) عادة في كل Linux.',
        'rmdir only removes an empty folder. Short names like mkdir and rmdir are normal all over Linux.'))

F['l-2-2/c5'] = flow([
    N(c='nano test2.txt', d=('يفتح الملف، وينشئه إن لم يوجد', 'Opens it, creates it if missing'), ic='file'),
    N(('اكتب', 'Type'), ic='edit'),
    N(c='Ctrl + O', d=('Write Out = حفظ', 'Write Out = save'), ic='download', tone='hi'),
    N(c='Enter', d=('تأكيد الاسم: Wrote 1 line', 'Confirm the name: Wrote 1 line')),
    N(c='Ctrl + X', d=('خروج', 'Exit'), ic='close'),
], cap=('في قائمة nano السفلية: ^ تعني Ctrl. ولا توجد كلمة Save، فالحفظ اسمه Write Out.',
        "In nano's bottom menu ^ means Ctrl. There is no Save: saving is called Write Out."))

F['l-2-2/c6'] = matrix([('ملف', 'A file'), ('مجلد فارغ', 'Empty folder'), ('مجلد فيه ملفات', 'Folder with files')], [
    ({'c': 'rm'}, ['y', 'n', 'n']),
    ({'c': 'rmdir'}, ['n', 'y', ('n', 'n')]),
    ({'c': 'rm -R'}, ['y', 'y', 'y'], 'hi'),
], corner=('يحذف؟', 'Deletes?'),
   cap=('rmdir يرفض: Directory not empty، وrm يرفض المجلد أصلًا. للمجلد الممتلئ تحتاج rm -R. وللرجوع خطوة: cd ..',
        'rmdir refuses: Directory not empty; rm refuses folders. A full folder needs rm -R. To step back: cd ..'))
F['l-2-2/c6']['rows'][1]['v'][2] = 'n'

F['l-2-2/c7'] = anatomy([
    ('rm', ('remove: احذف', 'remove: delete')),
    ('-R', ('option: recursive', 'option: recursive'), ('يدخل المجلد، يحذف كل ملف، ثم يحذف المجلد', 'Goes in, deletes every file, then the folder')),
    ('new', ('الهدف', 'The target'), ('المجلد بكل ما بداخله', 'The folder and everything inside')),
], cap=('لا توجد Recycle Bin: ما حذفه rm -R ذهب بلا رجعة. اقرأ الأمر مرتين قبل Enter.',
        'There is no Recycle Bin: what rm -R deletes is gone. Read the command twice before Enter.'))

F['l-2-2/c8'] = tree(N(c='/', d=('جذر الشجرة: cd /', 'The root: cd /'), ic='folder', kids=[
    N(c='etc', d=('cd /etc', 'cd /etc'), ic='folder'),
    N(c='home', ic='folder', kids=[
        N(c='cody', d=('منزلك = ~ : cd ~', 'Your home = ~ : cd ~'), ic='home', tone='hi', kids=[
            N(c='new', d=('أنت هنا. cd .. يعيدك إلى cody', 'You are here. cd .. takes you to cody'), ic='folder', tag=('أنت هنا', 'You')),
        ]),
    ]),
]), cap=('ls تعرض، وcd تتنقّل، وmkdir/rmdir تنشئ وتحذف، وnano تكتب، وrm/rm -R تحذف. استخدمها بحذر على سيرفر الشركة.',
         'ls shows, cd moves, mkdir/rmdir create and remove, nano writes, rm/rm -R delete. Use them carefully on a company server.'))

# ---- 2.3 reading files and shell tips
F['l-2-3/c1'] = ladder([
    N(c='/etc/kernel/postinst.d', k='0', d=('أنت هنا', 'You are here'), tone='hi'),
    N(c='/etc/kernel', k='..', d=('cd ..  خطوة واحدة', 'cd ..  one level')),
    N(c='/etc', k='../..', d=('cd ../..  خطوتان', 'cd ../..  two levels')),
    N(c='/', k='../../..', d=('cd ../../..  ثلاث: الجذر', 'cd ../../..  three: the root')),
], cap=('كل .. تعني «المجلد الذي فوقي». اربطها بـ / لتصعد عدة مستويات في أمر واحد.', 'Each .. means "the folder above me". Chain them with / to climb several levels at once.'))

F['l-2-3/c2'] = ladder([
    N(c='cd /etc/kernel/postinst.d', k='↑3', d=('الأقدم', 'Oldest')),
    N(c='cat test.txt', k='↑2'),
    N(c='ls', k='↑1', d=('آخر أمر كتبته', 'The last one you ran')),
    N(('السطر الحالي', 'Current line'), k='$', d=('↑ يصعد إلى الأقدم، و↓ يعود إلى الأحدث', '↑ goes older, ↓ comes back newer'), tone='hi'),
], cap=('يتذكّر الـ shell أوامرك. اجلب أمرًا سابقًا بـ ↑، وعدّله، ثم Enter.', 'The shell remembers your commands. Bring one back with ↑, edit it, then Enter.'))

F['l-2-3/c3'] = flow([
    N(c='cd pos  + TAB', d=('يُكمل بقدر ما يستطيع: post', 'Completes as far as it can: post'), ic='terminal'),
    N(('يتوقف', 'It stops'), ('خياران: postinst.d و postrm.d', 'Two choices: postinst.d, postrm.d'), ic='info'),
    N(c='+ i  + TAB', d=('حرف يحسم الخيار', 'One letter settles it'), ic='edit'),
    N(c='cd postinst.d', d=('اكتمل الاسم', 'Name completed'), ic='check-circle', tone='hi'),
], cap=('اكتب البداية واضغط TAB. إن توقف، فأضف حرفًا ثم TAB مرة أخرى.', 'Type the start and press TAB. If it stops, add a letter and TAB again.'))

F['l-2-3/c4'] = compare([
    {'c': 'cat test.txt', 'ic': 'search', 'tone': 'hi', 'tag': ('للقراءة', 'To read'), 'rows': [('قراءة فقط', 'Read only'), ('مستحيل', 'Impossible'), ('قراءة الملفات والـ logs', 'Reading files and logs')]},
    {'c': 'nano test.txt', 'ic': 'edit', 'rows': [('قراءة وكتابة', 'Read and write'), ('ممكن، وسيسألك: Save modified buffer?', 'Possible: asks "Save modified buffer?"'), ('التعديل فقط', 'Editing only')]},
], keys=[('الوضع', 'Mode'), ('أن تُتلف الملف بالخطأ', 'Damage it by accident'), ('استخدمه في', 'Use it for')],
   cap=('cat = concatenate: يطبع الملف على الشاشة دون أن يلمسه. فتح ملف في nano لمجرد قراءته عادة سيئة.',
        'cat = concatenate: prints the file without touching it. Opening a file in nano just to read it is a bad habit.'))

F['l-2-3/c5'] = anatomy([
    ('cat test.txt', ('الأمر الأول', 'First command'), ('يطبع الملف', 'Prints the file')),
    ('&&', ('ثم', 'then'), ('عندما ينتهي الأول، ابدأ الثاني', 'When the first ends, start the next')),
    ('cd /', ('الأمر الثاني', 'Second command'), ('ينقلك إلى الجذر', 'Moves you to the root')),
], cap=('&& تربط عدة أوامر في سطر واحد، فتُنفَّذ بالترتيب.', '&& chains several commands on one line; they run in order.'))

F['l-2-3/c6'] = compare([
    {'c': 'cd Folder Number Two', 'tone': 'bad', 'ic': 'close', 'rows': [('يفشل: يراه 3 كلمات', 'Fails: sees 3 words')]},
    {'c': 'cd "Folder Number Two"', 'tone': 'hi', 'ic': 'check', 'rows': [('التنصيص = اسم واحد', 'Quotes = one name')]},
    {'c': 'cd Folder\\ Number\\ Two', 'tone': 'hi', 'ic': 'check', 'rows': [('\\ قبل كل مسافة', '\\ before each space')]},
    {'c': 'cd Fol + TAB', 'tone': 'hi', 'ic': 'check', 'tag': ('الأسهل', 'Easiest'), 'rows': [('يضع الـ \\ بنفسه', 'Adds the \\ for you')]},
], cap=('المسافة تفصل بين الكلمات في الـ shell. فإذا كانت جزءًا من الاسم، فأخبره بذلك.',
        'In the shell a space separates words. If it is part of a name, you must say so.'))

# ---- 2.4 output
F['l-2-4/c1'] = tree(N(c='/', ic='folder', kids=[
    N(c='var', d=('أشياء تتغيّر باستمرار', 'Things that keep changing'), ic='folder', kids=[
        N(c='log', d=('سجلات النظام والخدمات', 'System and service logs'), ic='log', kids=[
            N(c='syslog', d=('السجل العام للنظام', 'The general system log'), ic='file', tone='hi'),
        ]),
    ]),
]), cap=('عندما يحدث شيء غريب على السيرفر، فالإجابة غالبًا في /var/log.', 'When something odd happens on a server, the answer is usually in /var/log.'))

F['l-2-4/c2'] = ladder([
    N(('12 مارس', '12 March'), k='…', d=('اختفى: الـ terminal لا يحتفظ بكل السطور', 'Gone: the terminal keeps only so many lines'), tone='bad'),
    N(('13 مارس', '13 March'), k='↑', d=('أبعد ما وصل إليه التمرير', 'As far as scrolling reached')),
    N(('…', '…'), k='·'),
    N(('آخر سطر', 'Last line'), k='$', d=('ما تراه الآن', 'What you see now'), tone='hi'),
], cap=('قد تظن أنك رأيت الملف كله وأنت لم ترَ أوله. الحل: pager يقسّم النص إلى صفحات.',
        'You may think you saw the whole file when you never saw its start. Fix: a pager that splits text into pages.'))

F['l-2-4/c3'] = compare([
    {'c': 'less', 'ic': 'check', 'tone': 'hi', 'tag': ('استخدمه', 'Use it'), 'rows': [('من أول الملف', 'From the first line'), ('Page Up / Page Down', 'Page Up / Page Down'), ('q', 'q')]},
    {'c': 'more', 'ic': 'close', 'rows': [('من أول الملف', 'From the first line'), ('إلى الأسفل فقط بـ Enter', 'Down only, with Enter'), ('q', 'q')]},
], keys=[('يبدأ', 'Starts'), ('التنقّل', 'Moving'), ('الخروج', 'Quit')],
   cap=('cat syslog | less: يفتح السجل صفحة صفحة. و«less is more»؟ لا: less أفضل.', 'cat syslog | less opens the log page by page. "less is more"? No: less is better.'))

F['l-2-4/c4'] = flow([
    N(c='cat syslog', d=('كل السطور', 'Every line'), ic='file'),
    N(c='grep register', d=('يمرّ على كل سطر', 'Checks each line'), ic='search', tone='hi'),
    N(('السطور التي فيها register فقط', 'Only lines with register'), ('والكلمة ملوّنة', 'With the word highlighted'), ic='check-circle'),
], via=['|', ('يُظهر', 'shows')],
   cap=('تعرف ما تبحث عنه؟ grep. وتريد رؤية كل شيء؟ less. واختصار: grep -i error syslog.',
        'Know what you are looking for? grep. Need to see everything? less. Shortcut: grep -i error syslog.'))

F['l-2-4/c5'] = routes([
    (('&&: واحد ثم الآخر', '&&: one, then the other'), None, [
        N(c='cat test.txt', d=('ناتجه إلى الشاشة', 'Output to the screen'), ic='terminal'),
        N(c='cd /', d=('يبدأ بعد انتهاء الأول', 'Starts after the first ends'), ic='terminal')], [('ينتهي، ثم', 'ends, then')]),
    (('| pipe: أنبوب بين أمرين', '| pipe: a tube between two'), 'hi', [
        N(c='cat syslog', d=('يصبّ النص', 'Pours the text'), ic='file'),
        N(c='grep register', d=('يستقبله قبل الشاشة', 'Catches it before the screen'), ic='search', tone='hi'),
        N(('الشاشة', 'Screen'), ('الناتج المفلتر فقط', 'Only the filtered result'), ic='laptop')], [('الناتج يدخل', 'output flows in'), ('', '')]),
], cap=('&& أمران مستقلان بالترتيب. أما | فيأخذ ناتج الأول ويُدخله في الثاني مباشرة.',
        '&& runs two independent commands in order. | feeds the first one\'s output straight into the second.'))

# ---- 2.5 mv cp rsync
F['l-2-5/c1'] = anatomy([
    ('mv', ('move: انقل', 'move')),
    ('moveme', ('الشيء', 'The thing'), ('ملف أو مجلد، بالطريقة نفسها', 'A file or a folder, same way')),
    ('~', ('الوجهة', 'Where to'), ('المنزل هنا. والأصل يختفي من مكانه', 'Home here. The original leaves its place')),
], cap=('mv الشيء الوجهة. وإذا كانت الوجهة اسمًا جديدًا في المكان نفسه فهي إعادة تسمية: mv old.txt new.txt',
        'mv thing destination. If the destination is a new name in the same place, it is a rename: mv old.txt new.txt'))

F['l-2-5/c2'] = matrix([('الأصل يبقى؟', 'Original stays?'), ('ملف', 'File'), ('مجلد', 'Folder')], [
    ({'c': 'mv'}, ['n', 'y', 'y']),
    ({'c': 'cp'}, ['y', 'y', 'n']),
    ({'c': 'cp -R'}, ['y', 'y', 'y'], 'hi'),
], cap=('cp على مجلد يرفض: omitting directory. أضف -R (recursive) كما في rm -R.',
        'cp on a folder refuses: omitting directory. Add -R (recursive), as with rm -R.'))

F['l-2-5/c3'] = anatomy([
    ('rsync', ('ينسخ مثل cp، لكنه يخبرك بما يحدث', 'Copies like cp, but tells you what is happening')),
    ('-a', ('archive', 'archive'), ('ينسخ كل شيء ويحافظ على الصلاحيات والتواريخ', 'Copies everything, keeps permissions and dates')),
    ('v', ('verbose', 'verbose'), ('يكتب اسم كل ملف', 'Prints each file name'), True),
    ('z', ('compression', 'compression'), ('يضغط أثناء النقل', 'Compresses while sending'), True),
    ('P', ('Progress', 'Progress'), ('النسبة والسرعة لكل ملف', 'Percent and speed per file'), True),
    ('copyme', ('المصدر', 'Source')),
    ('~', ('الوجهة', 'Destination')),
], cap=('cp صامت حتى ينتهي. مع البيانات الكبيرة استخدم rsync -avzP لترى kB/s والوقت والنسبة.',
        'cp is silent until done. For big data use rsync -avzP to see kB/s, time and percent.'))

F['l-2-5/c4'] = matrix([('أسماء الملفات', 'File names'), ('السرعة والنسبة', 'Speed and %')], [
    ({'c': 'rsync -avzP'}, ['y', 'y'], 'hi'),
    ({'c': 'rsync -avz'}, ['y', 'n']),
    ({'c': 'rsync -az'}, ['n', 'n']),
    ({'c': 'cp'}, ['n', 'n']),
], corner=('ماذا ترى؟', 'What you see'),
   cap=('احذف option فيختفي ما يعرضه. نسخ عادي: cp. بيانات كبيرة: rsync -avzP.', 'Drop an option and its output disappears. Everyday copy: cp. Big data: rsync -avzP.'))

# ---- 2.6 shutdown
F['l-2-6/c1'] = anatomy([
    ('sudo', ('صلاحيات root', 'root power'), ('الإطفاء يحتاج إليها', 'Shutting down needs it')),
    ('shutdown', ('الأمر', 'The command')),
    ('-h', ('halt', 'halt'), ('أطفئ تمامًا. دونه قد يذهب إلى single-user', 'Power off fully. Without it, may go to single-user')),
    ('now', ('الوقت', 'When'), ('الآن', 'Right now')),
], cap=('-h يضمن أن الجهاز يُطفأ فعلًا ولا يعود للعمل.', '-h makes sure the machine really powers off and stays off.'))

F['l-2-6/c2'] = timeline([
    N(('تكتب الأمر', 'You type it'), c='sudo shutdown -h +10 "…"', k=('الآن', 'Now'), d=('تظهر الرسالة لكل المتصلين', 'Every logged-in user sees the message')),
    N(('المستخدمون يحفظون عملهم', 'Users save their work'), k=('خلال 10 دقائق', 'Next 10 min'), d=('going down for halt in X minutes', 'going down for halt in X minutes')),
    N(('الجهاز يُطفأ', 'Machine powers off'), k='+10', tone='hi'),
], cap=('التأجيل مع رسالة لطف بمن يعمل على السيرفر. ومع now لا يهم كثيرًا لأنه غالبًا لا أحد متصل.',
        'A delay with a message is a courtesy to people on the server. With now it matters less: usually nobody is on.'))

F['l-2-6/c3'] = compare([
    {'c': 'now', 'ic': 'clock', 'rows': [('فورًا', 'Immediately')]},
    {'c': '+10', 'ic': 'clock', 'rows': [('بعد 10 دقائق', 'In 10 minutes')]},
    {'c': '17:00', 'ic': 'calendar', 'rows': [('الخامسة عصرًا بتوقيت السيرفر (نظام 24 ساعة)', '5 PM server time (24-hour clock)')]},
    {'c': 'sudo shutdown -c', 'ic': 'undo', 'tone': 'hi', 'rows': [('يلغي الإطفاء المجدول', 'Cancels a scheduled shutdown')]},
], cap=('الوقت يأتي بعد -h: الآن، أو بعد دقائق، أو في ساعة محدّدة. وللإلغاء -c (أو Ctrl+C إن كان ينتظر أمامك).',
        'The time comes after -h: now, in N minutes, or at a set hour. Cancel with -c (or Ctrl+C if it is waiting in front of you).'))

F['l-2-6/c4'] = matrix([('يُطفئ', 'Powers off'), ('يعمل من جديد', 'Starts again')], [
    ({'c': 'shutdown -h', 'h': ('halt', 'halt')}, ['y', 'n']),
    ({'c': 'shutdown -r', 'h': ('reboot', 'reboot')}, ['y', 'y'], 'hi'),
    ({'c': 'reboot'}, ['y', 'y']),
], cap=('أمر واحد تحفظه: shutdown، ثم -h أو -r، ثم الوقت والرسالة. وreboot ينفّذ shutdown -r داخليًا.',
        'One command to remember: shutdown, then -h or -r, then time and message. reboot runs shutdown -r for you.'))

# ---- 2.7 runlevels
F['l-2-7/c1'] = ladder([
    N(('halt: الجهاز مُطفأ', 'halt: powered off'), k='0', tone='bad'),
    N(('single-user mode', 'single-user mode'), k='1 / S', d=('المسؤول وحده، مثل Safe Mode في Windows', 'Admin only, like Windows Safe Mode')),
    N(('الوضع العادي', 'Normal mode'), k='2', d=('كل المستخدمين وكل الخدمات', 'All users, all services'), tone='hi', tag=('Ubuntu', 'Ubuntu')),
    N(('مثل 2 في Ubuntu', 'Same as 2 on Ubuntu'), k='3–5', d=('أوضاع أخرى في توزيعات أخرى', 'Other modes on other distros')),
    N(('reboot', 'reboot'), k='6', d=('يُطفئ ثم يعمل', 'Off, then on again')),
], cap=('runlevel = وضع تشغيل الجهاز. كل رقم يحدّد الخدمات التي تعمل. واليوم حلّت محلّها systemd targets.',
        'A runlevel is a running mode: each number decides which services run. Today systemd targets replace them.'))

F['l-2-7/c2'] = anatomy([
    ('N', ('الـ runlevel السابق', 'Previous runlevel'), ('N = None: لم يتغيّر منذ التشغيل', 'N = None: no change since boot')),
    ('2', ('الـ runlevel الحالي', 'Current runlevel'), ('الوضع العادي', 'Normal mode')),
], prompt='$ runlevel →', cap=('الأمر runlevel يطبع قيمتين: السابق ثم الحالي.', 'runlevel prints two values: previous, then current.'))

F['l-2-7/c3'] = timeline([
    N(c='sudo telinit 1', k='1', d=('ينتقل إلى single-user', 'Switches to single-user')),
    N(('انقطع SSH', 'SSH dropped'), k='2', d=('لا شبكة ولا مستخدمين آخرين في 1', 'No network, no other users in 1'), tone='bad'),
    N(c='telinit 2', k='3', d=('من الجهاز نفسه، فتوقف عن الاستجابة', 'From the console; it froze'), tone='bad'),
    N(('hard reboot', 'hard reboot'), k='4', d=('أُطفئ بالقوة', 'Forced power-off'), tone='bad'),
], cap=('telinit يرمي الجهاز إلى الوضع مباشرة دون خطوات الإطفاء. للإطفاء وإعادة التشغيل استخدم shutdown دائمًا.',
        'telinit jumps straight to a mode, skipping the shutdown steps. To power off or restart, always use shutdown.'))

F['l-2-7/c4'] = matrix([('الشبكة', 'Network'), ('مستخدمون كثيرون', 'Many users')], [
    (('الوضع 1: الافتراضي', '1: default'), ['n', 'n']),
    (('الوضع 2: الافتراضي', '2: default'), ['y', 'y'], 'hi'),
    (('الوضع 3 بعد تعديلك', '3, customised'), ['y', 'n']),
    (('الوضع 4 بعد تعديلك', '4, customised'), ['n', 'y']),
], corner='runlevel',
   cap=('الـ runlevel مثل preset: تقول للجهاز «في هذا الوضع شغّل هذه الخدمات». المدرّس لم يعدّلها قط.',
        'A runlevel is a preset: "in this mode, run these services". The instructor never had to change them.'))

# ---- 2.8 sudo su sudoers
F['l-2-8/c1'] = flow([
    N(c='sudo …', d=('تطلب صلاحيات root', 'You ask for root power'), ic='shield'),
    N(('كلمة مرورك أنت', 'YOUR password'), ('يتأكد أنك أنت، لا شخص على جهازك', 'Proves it is you, not someone at your desk'), ic='key'),
    N(('هل أنت في مجموعة sudo؟', 'Are you in group sudo?'), ('يقرأ /etc/sudoers', 'Checks /etc/sudoers'), ic='group'),
    N(('يُنفَّذ بصلاحيات root', 'Runs as root'), ic='check-circle', tone='hi'),
], cap=('لا تكتب أبدًا كلمة مرور root، فليس له كلمة مرور. sudo يثق بك لأن مجموعتك مسموح لها.',
        'You never type a root password; root has none. sudo trusts you because your group is allowed.'))

F['l-2-8/c2'] = anatomy([
    ('%sudo', ('مجموعة sudo', 'The sudo group'), ('% تعني مجموعة لا مستخدمًا', '% means a group, not a user')),
    ('ALL=', ('على أي جهاز', 'On any host')),
    ('(ALL:ALL)', ('بصفة أي مستخدم وأي مجموعة', 'As any user and any group'), None, True),
    ('ALL', ('أي أمر', 'Any command')),
], cap=('السطر يقول: أي عضو في مجموعة sudo يشغّل أي أمر بصلاحيات root. والقاعدة الذهبية: امنح كل مستخدم ما يحتاجه فقط.',
        'The line says: any member of group sudo may run any command as root. Golden rule: give each user only what they need.'))
F['l-2-8/c2']['parts'][2]['join'] = True

F['l-2-8/c3'] = compare([
    {'c': 'sudo cmd', 'ic': 'shield', 'tone': 'hi', 'rows': [('كلمة مرورك', 'Your own'), ('أمر واحد بصلاحيات root', 'One command as root'), ('تلقائيًا', 'Automatic')]},
    {'c': 'su test1', 'ic': 'user', 'rows': [('كلمة مرور test1', "test1's"), ('تصبح test1 كاملًا', 'You become test1'), ('exit', 'exit')]},
    {'c': 'su / su root', 'ic': 'lock', 'tone': 'bad', 'rows': [('لا توجد', 'There is none'), ('Authentication failure', 'Authentication failure'), ('—', '—')]},
], keys=[('كلمة مرور مَن؟', 'Whose password?'), ('النتيجة', 'Result'), ('الرجوع', 'Back')],
   cap=('su = substitute user. وإذا حاول test1 استخدام sudo: test1 is not in the sudoers file. والأمر groups يوضّح السبب.',
        'su = substitute user. When test1 tries sudo: "test1 is not in the sudoers file". The groups command shows why.'))

F['l-2-8/c4'] = routes([
    (('التعديل بـ nano', 'Editing with nano'), 'bad', [
        N(('سطر خاطئ', 'One bad line'), ic='edit'),
        N(('يُحفظ كما هو', 'Saved as is'), ic='download'),
        N(('sudo يتعطّل للجميع', 'sudo breaks for everyone'), ('ولا يوجد root تدخل به', 'And no root to log in with'), ic='lock', tone='bad')]),
    (('التعديل بـ visudo', 'Editing with visudo'), 'hi', [
        N(('سطر خاطئ', 'One bad line'), ic='edit'),
        N(('يفحص الملف قبل الحفظ', 'Checks before saving'), ic='search'),
        N(('يرفض ويُريك الخطأ', 'Refuses and shows the error'), ic='shield', tone='hi')]),
], cap=('ملف sudoers يُعدَّل بـ sudo visudo فقط، كما هو مكتوب في أوله.', 'The sudoers file is edited only with sudo visudo, as its first line says.'))

# ---- 2.9 help
F['l-2-9/c1'] = layers([
    N('NAME', ('df: report file system disk space usage', 'df: report file system disk space usage'), tone='hi'),
    N('SYNOPSIS', ('شكل الأمر: df [OPTION]… [FILE]…', 'How to write it: df [OPTION]… [FILE]…')),
    N('DESCRIPTION / OPTIONS', ('كل option وما يفعله، مثل -h = human-readable', 'Every option, e.g. -h = human-readable')),
    N(('q', 'q'), ('للخروج من الدليل', 'Quit the manual')),
], top=('صفحة man df من الأعلى', 'man df, from the top'),
   cap=('لا توجد checkbox على السيرفر: الـ options هي الأزرار، وman يعرّفك بها.', 'There are no checkboxes on a server: options are the buttons, and man shows you them.'))

F['l-2-9/c2'] = flow([
    N(c='man rsync', ic='book' if False else 'lesson'),
    N(c='/', d=('ابدأ البحث', 'Start a search'), ic='search'),
    N(c='progress + Enter', d=('الكلمة', 'The word')),
    N(c='n', d=('النتيجة التالية', 'Next match'), tone='hi'),
    N(c='q', d=('خروج', 'Quit'), ic='close'),
], cap=('الـ manuals فيها أمثلة وقائمة كل الـ options. ابحث داخلها بدل التمرير.', 'Manuals include examples and every option. Search inside instead of scrolling.'))

F['l-2-9/c3'] = compare([
    {'c': 'man cat', 'ic': 'lesson', 'rows': [('الدليل الكامل مع الأمثلة', 'Full manual with examples'), ('عندما تريد الفهم', 'When you want to understand')]},
    {'c': 'cat --help', 'ic': 'info', 'tone': 'hi', 'rows': [('ملخص سريع في الـ terminal', 'Quick summary in the terminal'), ('عندما تريد option بسرعة', 'When you need an option fast')]},
], keys=[('ما تحصل عليه', 'What you get'), ('متى', 'When')],
   cap=('بعض البرامج تقبل -help وأخرى --help. جرّب --help أولًا، فهو الأشهر.', 'Some programs take -help, others --help. Try --help first: it is the common one.'))

F['l-2-9/c4'] = flow([
    N(('اقرأ رسالة الخطأ', 'Read the error'), ('cat يقول: Try cat --help', 'cat says: Try cat --help'), ic='warning'),
    N(c='--help', d=('الملخص', 'The summary'), ic='info'),
    N(c='man', d=('الدليل الكامل', 'The full manual'), ic='lesson', tone='hi'),
], via=[('ثم', 'then'), ('ثم', 'then')],
   cap=('لا تحتاج إلى حفظ كل option. إذا عرفت كيف تصل إلى المساعدة، تعرف ماذا يفعل الأمر عندما تحتاجه.',
        'You do not need to memorise every option. If you know how to reach help, you learn a command on the fly.'))
