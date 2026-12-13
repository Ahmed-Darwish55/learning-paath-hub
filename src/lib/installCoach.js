/* What the guide beside the simulated screen says, in فصحى. One entry per learning stage (what this screen is,
 * what to pick and why), plus notes for the screens you only reach by a wrong or unusual choice. */
export const COACH = {
  boot: {
    what: { ar: ['الجهاز مطفأ، والفلاشة أو الـ CD داخله.', 'عند التشغيل تظهر شاشة الـ BIOS لثوانٍ قليلة.', 'في هذه الثواني اضغط F12 لتفتح الـ Boot Menu.'], en: ['The machine is off, with the USB stick or CD inside.', 'On power-on the BIOS screen shows for a few seconds.', 'Press F12 during those seconds to open the Boot Menu.'] },
    pick: { ar: 'CD/DVD Drive أو USB HDD', en: 'CD/DVD Drive or USB HDD' },
    why: { ar: ['القرص الصلب فارغ، فلا يوجد عليه نظام يُقلع منه.', 'إن فاتك F12 سيُقلع من القرص الصلب ويفشل.'], en: ['The hard disk is empty, there is no system to boot.', 'Miss F12 and it boots from the disk and fails.'] },
  },
  menu: {
    what: { ar: ['هذه قائمة الفلاشة نفسها.', 'تتحرك بالأسهم، وتختار بزر Enter.'], en: ['This is the menu of the install stick itself.', 'Move with the arrows, confirm with Enter.'] },
    pick: { ar: 'Install Ubuntu Server', en: 'Install Ubuntu Server' },
    why: { ar: ['Check disc يفحص سلامة الفلاشة فقط.', 'Test memory يفحص الذاكرة RAM.', 'Rescue لإصلاح نظام مثبت من قبل.'], en: ['Check disc only tests the stick.', 'Test memory tests the RAM.', 'Rescue repairs a system that is already installed.'] },
  },
  lang: {
    what: { ar: ['من هنا يبدأ برنامج التثبيت النصي.', 'لا توجد فأرة: الأسهم للتنقل، وEnter للاختيار.'], en: ['The text installer starts here.', 'No mouse: arrows to move, Enter to choose.'] },
    pick: { ar: 'English', en: 'English' },
    why: { ar: ['اللغة الإنجليزية أسهل في البحث عن أي خطأ لاحقًا.', 'وهي اللغة نفسها التي يستخدمها المدرّس.'], en: ['English makes any later error easy to search.', 'It is also what the instructor uses.'] },
  },
  loc: {
    what: { ar: ['الدولة تحدد المنطقة الزمنية (time zone) واللغة المحلية (locale).'], en: ['The country sets the time zone and the locale.'] },
    pick: { ar: 'United States، أو other ثم دولتك', en: 'United States, or other then your country' },
    why: { ar: ['مصر ليست في القائمة المختصرة.', 'اختر other ثم Africa ثم Egypt إن أردت توقيت القاهرة.'], en: ['Egypt is not on the short list.', 'Choose other, then Africa, then Egypt for Cairo time.'] },
  },
  kbd: {
    what: { ar: ['يسأل: هل يكتشف تخطيط لوحة المفاتيح بنفسه؟', 'الاكتشاف يطلب منك ضغط عدة مفاتيح.'], en: ['It asks whether to detect the keyboard layout.', 'Detection makes you press several keys.'] },
    pick: { ar: 'No ثم English (US) مرتين', en: 'No, then English (US) twice' },
    why: { ar: ['الاختيار من القائمة أسرع وأدق.'], en: ['Picking from the list is faster and exact.'] },
  },
  net: {
    what: { ar: ['وجد البرنامج بطاقتي شبكة.', 'eth0 = كابل.', 'wlan0 = Wi-Fi.'], en: ['The installer found two network cards.', 'eth0 = cable.', 'wlan0 = Wi-Fi.'] },
    pick: { ar: 'eth0', en: 'eth0' },
    why: { ar: ['الكابل أثبت، ويأخذ عنوان IP من الـ DHCP تلقائيًا.', 'مع wlan0 سيطلب اسم الشبكة وكلمة مرورها.'], en: ['Cable is more stable and gets an IP from DHCP.', 'wlan0 asks for the network name and its key.'] },
  },
  host: {
    what: { ar: ['الـ hostname هو اسم السيرفر على الشبكة.', 'كلمة واحدة: حروف وأرقام وشرطة فقط.'], en: ['The hostname is the server name on the network.', 'One word: letters, digits and dashes only.'] },
    pick: { ar: 'testserv (مثل المدرّس)', en: 'testserv (like the instructor)' },
    why: { ar: ['المسافة أو الرموز ترفضها الشاشة برسالة خطأ.', 'جرّب ذلك لترى الخطأ الحقيقي.'], en: ['A space or a symbol gets a real error.', 'Try it to see the error.'] },
  },
  user: {
    what: { ar: ['اسمك الكامل أولًا، ثم اسم المستخدم الذي ستدخل به.', 'هذا المستخدم يستعمل sudo بدلًا من root.'], en: ['Your full name first, then the username you log in with.', 'This user uses sudo instead of root.'] },
    pick: { ar: 'اسم مستخدم بحروف صغيرة، مثل ahmed', en: 'A lower-case username, like ahmed' },
    why: { ar: ['يبدأ بحرف صغير، دون مسافات.', 'الأسماء المحجوزة مثل root وadmin مرفوضة.'], en: ['Starts with a lower-case letter, no spaces.', 'Reserved names like root and admin are refused.'] },
  },
  pass: {
    what: { ar: ['كلمة المرور تُكتب مرتين للتأكد.', 'الحروف تظهر نجومًا.'], en: ['The password is typed twice to verify it.', 'Characters show as stars.'] },
    pick: { ar: '8 أحرف أو أكثر: كبيرة وصغيرة ورقم ورمز', en: '8+ chars: upper, lower, digit, symbol' },
    why: { ar: ['هذه تجربة فقط، فلا تكتب كلمة مرورك الحقيقية.', 'ستحتاجها بعد قليل لتسجيل الدخول.'], en: ['This is a simulation: never type your real password.', 'You will need it to log in at the end.'] },
  },
  enc: {
    what: { ar: ['تشفير مجلد home يحمي الملفات إن سُرق الجهاز.', 'ثم يضبط الساعة من الإنترنت ويسألك عن المنطقة الزمنية.'], en: ['Encrypting home protects files if the machine is stolen.', 'Then it sets the clock and asks about the time zone.'] },
    pick: { ar: 'No، ثم Yes للمنطقة الزمنية', en: 'No, then Yes for the time zone' },
    why: { ar: ['على السيرفر لا نحتاج هذا التشفير في الكورس.'], en: ['A course server does not need it.'] },
  },
  part: {
    what: { ar: ['أخطر شاشة في التثبيت: طريقة تقسيم القرص.', 'Guided = البرنامج يقسّم لك تلقائيًا.', 'LVM = أقسام يمكن تكبيرها لاحقًا.'], en: ['The most dangerous screen: how to partition the disk.', 'Guided = the installer partitions for you.', 'LVM = volumes you can grow later.'] },
    pick: { ar: 'Guided - use entire disk', en: 'Guided - use entire disk' },
    why: { ar: ['اختار المدرّس LVM، وكلاهما صحيح.', 'Manual للمحترفين، وإن أنهيته دون قسم / سيظهر خطأ.'], en: ['The instructor chose LVM; both are fine.', 'Manual is for experts; finishing without / gives an error.'] },
  },
  disk: {
    what: { ar: ['اختر القرص الذي سيُمسح ويُثبَّت عليه النظام.', 'هنا قرص واحد: sda بحجم 120 GB.'], en: ['Pick the disk that will be wiped and used.', 'One disk here: sda, 120 GB.'] },
    pick: { ar: 'SCSI3 (0,0,0) (sda)', en: 'SCSI3 (0,0,0) (sda)' },
    why: { ar: ['لم يُمسح شيء بعد. المسح يحدث فقط بعد Write changes.'], en: ['Nothing is erased yet. Erasing happens after Write changes.'] },
  },
  write: {
    what: { ar: ['التحذير الأخير قبل المسح.', 'يعرض الأقسام التي ستُنشأ: ext4 للنظام، وswap.'], en: ['The last warning before erasing.', 'It lists what will be created: ext4 for the system, and swap.'] },
    pick: { ar: 'Yes', en: 'Yes' },
    why: { ar: ['الاختيار الافتراضي هنا No عمدًا.', 'انقل المؤشر إلى Yes بالسهم ثم Enter.', 'بعد Yes لا تراجع.'], en: ['The default here is No on purpose.', 'Move to Yes with the arrow, then Enter.', 'There is no undo after Yes.'] },
  },
  proxy: {
    what: { ar: ['الـ proxy وسيط للوصول إلى الإنترنت في بعض الشركات.'], en: ['A proxy is a middle server some companies use for internet.'] },
    pick: { ar: 'اتركه فارغًا ثم Continue', en: 'Leave it blank, then Continue' },
    why: { ar: ['اكتب شيئًا غير صحيح لترى الخطأ الحقيقي.'], en: ['Type something wrong to see the real error.'] },
  },
  upd: {
    what: { ar: ['كيف يُحدَّث السيرفر بعد التثبيت؟'], en: ['How should the server be updated later?'] },
    pick: { ar: 'Install security updates automatically', en: 'Install security updates automatically' },
    why: { ar: ['تحديثات الأمان تلقائيًا تحمي السيرفر دون تدخل منك.', 'Landscape خدمة مدفوعة من Canonical.'], en: ['Automatic security updates keep the server safe.', 'Landscape is a paid Canonical service.'] },
  },
  soft: {
    what: { ar: ['اختر البرامج التي تُثبَّت مع النظام.', 'Space يضع علامة [*].', 'Enter يكمل التثبيت.'], en: ['Pick the software to install with the system.', 'Space marks [*].', 'Enter continues.'] },
    pick: { ar: 'حدّد OpenSSH ثم Samba', en: 'Mark OpenSSH, then Samba' },
    why: { ar: ['OpenSSH كي تدخل إلى السيرفر عن بُعد.', 'خطأ شائع: الضغط على Enter قبل التحديد بـ Space.', 'جرّب الأوامر في النهاية: ستجد ssh يعمل فقط إن حدّدته.'], en: ['OpenSSH lets you connect remotely.', 'Common mistake: Enter before marking with Space.', 'At the end, ssh only runs if you marked it.'] },
  },
  grub: {
    what: { ar: ['الـ GRUB برنامج الإقلاع الذي يشغّل Linux.', 'يُثبَّت على الـ master boot record للقرص الأول.'], en: ['GRUB is the boot loader that starts Linux.', 'It goes on the master boot record of the first disk.'] },
    pick: { ar: 'Yes', en: 'Yes' },
    why: { ar: ['إن اخترت No سيطلب مسار القرص، مثل /dev/sda.'], en: ['Choose No and it asks for a device, like /dev/sda.'] },
  },
  finish: {
    what: { ar: ['انتهى التثبيت.', 'انزع الفلاشة أو الـ CD، وإلا سيبدأ التثبيت من جديد.'], en: ['Installation is complete.', 'Remove the stick or CD, or the install starts again.'] },
    pick: { ar: 'Continue', en: 'Continue' },
    why: { ar: ['سيُعاد تشغيل الجهاز.'], en: ['The machine reboots.'] },
  },
  boot1: {
    what: { ar: ['الأسطر الكثيرة رسائل الـ kernel وهو يتعرّف على العتاد. هذا طبيعي.', 'ثم يطلب login.'], en: ['The many lines are kernel messages detecting hardware. Normal.', 'Then it asks you to log in.'] },
    pick: { ar: 'اكتب اسم المستخدم، ثم كلمة المرور', en: 'Type your username, then your password' },
    why: { ar: ['كلمة المرور لا تظهر أثناء الكتابة، ولا حتى نجوم.', 'بعد الدخول جرّب: hostname و whoami و ls و sudo apt update.'], en: ['The password does not show while typing, not even stars.', 'Then try: hostname, whoami, ls, sudo apt update.'] },
  },
}

/** Screens you reach by a wrong or unusual choice: what just happened. */
export const WHY = {
  nodisk: { ar: ['أقلع الجهاز من القرص الصلب، والقرص فارغ.', 'الحل: أعد التشغيل واضغط F12 بسرعة، ثم اختر CD أو USB.'], en: ['It booted from the empty hard disk.', 'Fix: restart, press F12 in time, then pick CD or USB.'] },
  floppy: { ar: ['لا يوجد قرص مرن (Floppy) في الجهاز.', 'أعد التشغيل واختر CD أو USB.'], en: ['There is no floppy drive in this machine.', 'Restart and pick CD or USB.'] },
  pxe: { ar: ['PXE يعني الإقلاع من الشبكة، ولا يوجد سيرفر إقلاع على الشبكة.', 'أعد التشغيل واختر CD أو USB.'], en: ['PXE boots from the network, and there is no boot server.', 'Restart and pick CD or USB.'] },
  memtest: { ar: ['هذا فحص الذاكرة RAM، ويستمر حتى توقفه.', 'اضغط Esc للخروج، وسيُعاد تشغيل الجهاز.'], en: ['This is the RAM test; it runs until you stop it.', 'Press Esc to leave; the machine restarts.'] },
  maas: { ar: ['MAAS لإدارة عدة سيرفرات معًا، وليس لسيرفر واحد.'], en: ['MAAS manages many servers, not a single one.'] },
  rescue: { ar: ['وضع الإصلاح لنظام مثبت من قبل. القرص فارغ، فلا شيء لإصلاحه.'], en: ['Rescue repairs an installed system. The disk is empty.'] },
  hostbad: { ar: ['الاسم فيه مسافة أو رمز غير مسموح.', 'المسموح: حروف وأرقام وشرطة -، وليس في البداية أو النهاية.'], en: ['The name has a space or a symbol.', 'Allowed: letters, digits and -, not at the start or end.'] },
  userbad: { ar: ['اسم المستخدم يجب أن يبدأ بحرف صغير.', 'دون مسافات ودون حروف كبيرة.'], en: ['A username must start with a lower-case letter.', 'No spaces and no capitals.'] },
  userres: { ar: ['هذا الاسم محجوز للنظام نفسه، مثل root.', 'اختر اسمًا آخر.'], en: ['This name is reserved by the system, like root.', 'Pick another one.'] },
  passempty: { ar: ['لا يقبل البرنامج كلمة مرور فارغة.'], en: ['An empty password is not allowed.'] },
  passdiff: { ar: ['كتبت كلمتين مختلفتين. سيطلبها من جديد مرتين.'], en: ['The two entries differ. It asks for both again.'] },
  weak: { ar: ['كلمة المرور أقل من 8 أحرف، فهي ضعيفة.', 'الأفضل: No، ثم اكتب كلمة أقوى.'], en: ['Under 8 characters is weak.', 'Better: No, then type a stronger one.'] },
  wpabad: { ar: ['كلمة مرور الـ Wi-Fi يجب أن تكون بين 8 و63 حرفًا.'], en: ['A Wi-Fi passphrase must be 8 to 63 characters.'] },
  manual: { ar: ['هذا التقسيم اليدوي للمحترفين.', 'الأسهل: اختر Guided partitioning لتعود إلى القائمة السابقة.'], en: ['This is manual partitioning, for experts.', 'Easier: choose Guided partitioning to go back.'] },
  noroot: { ar: ['لم تحدد قسمًا يُركَّب عليه / (جذر النظام)، فلا يمكن المتابعة.'], en: ['No partition is mounted at /, so it cannot go on.'] },
  lvmwrite: { ar: ['مع LVM يكتب جدول الأقسام الآن، ثم يسأل عن الحجم.', 'الحجم الافتراضي هو القرص كله، اتركه كما هو.'], en: ['With LVM it writes the partition table now, then asks the size.', 'The default is the whole disk; keep it.'] },
  cryptpw: { ar: ['مع encrypted LVM يجب كتابة عبارة تشفير عند كل إقلاع.'], en: ['Encrypted LVM asks for this passphrase at every boot.'] },
  proxybad: { ar: ['الـ proxy يجب أن يكون بالشكل http://host:port/ أو فارغًا.'], en: ['A proxy must look like http://host:port/ or be blank.'] },
  grubdev: { ar: ['اكتب مسار القرص الذي سيُثبَّت عليه GRUB، مثل /dev/sda.'], en: ['Type the device for GRUB, like /dev/sda.'] },
  grubbad: { ar: ['هذا ليس اسم قرص صحيح. القرص الأول اسمه /dev/sda.'], en: ['Not a valid device. The first disk is /dev/sda.'] },
  kdet1: { ar: ['اضغط أحد المفاتيح الظاهرة كما هو على لوحتك.'], en: ['Press one of the keys shown, as on your keyboard.'] },
  locale: { ar: ['لا يوجد locale إنجليزي خاص بدولتك، فاختر United States.'], en: ['There is no English locale for your country; pick United States.'] },
}
