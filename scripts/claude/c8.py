from clib import *

M1 = AC + 'introduction-to-model-context-protocol/'
M2 = AC + 'model-context-protocol-advanced-topics/'

l81 = L('cl-8-1', 'What MCP is and why it exists', 'ما MCP ولماذا وُجد', 20, M1 + 'introducing-mcp',
        ['المشكلة التي يحلها MCP', 'العميل والخادم', 'رحلة سؤال واحد عبر النظام كله'],
        ['بروتوكول MCP طبقة تواصل تعطي Claude السياق والأدوات دون كود تكامل متعب', 'خادم MCP واجهة لخدمة خارجية: أدوات وموارد وأوامر',
         'العميل جسر بين تطبيقك والخادم', 'محايد للنقل: stdio محليًا أو HTTP عن بُعد', 'الرسائل الأساسية: ListTools ثم CallTool'],
        [
            S('c1', ('المشكلة والحل', 'The problem and the fix'), [
                'تبني واجهة دردشة يسأل فيها المستخدم Claude عن بياناته في GitHub: «ما طلبات السحب المفتوحة في كل مستودعاتي؟». Claude يحتاج أدوات تصل إلى GitHub.',
                lst('بلا MCP:',
                    ('عدد هائل من الأدوات', 'مستودعات، وطلبات سحب، ومشكلات، ومشاريع، وأكثر.'),
                    ('أنت تكتب وتختبر وتصون', 'كل مخطط وكل دالة.')),
                lst('مع MCP:',
                    ('ينتقل العبء', 'تعريف الأدوات وتنفيذها ينتقلان من خادمك إلى خادم MCP متخصص.'),
                    ('خادم MCP لـ GitHub', 'يغلّف وظائف GitHub ويعرضها كأدوات قياسية، وتطبيقك يتصل به فقط.')),
            ], fig=compare([
                {'h': ('بلا MCP', 'Without MCP'), 'ic': 'warning', 'tone': 'bad', 'rows': [('تكتب كل أداة', 'You write every tool'), ('تصون كل تغيير في الـ API', 'You maintain every API change')]},
                {'h': ('مع MCP', 'With MCP'), 'ic': 'network', 'tone': 'hi', 'rows': [('تتصل بخادم جاهز', 'Connect to a ready server'), ('المزوّد يصونه', 'The provider maintains it')]},
            ]), q=Q('ما الذي ينقله MCP من خادمك إلى خادم متخصص؟', ['مفتاح API', 'تعريف الأدوات وتنفيذها', 'واجهة المستخدم'], 1)),
            S('c2', ('العميل والخادم', 'Client and server'), [
                lst('الأدوار:',
                    ('خادم MCP', 'واجهة لخدمة خارجية. يعرض أدوات وموارد وأوامر بشكل قياسي.'),
                    ('عميل MCP', 'جسر التواصل بين تطبيقك والخادم. يتولى تبادل الرسائل وتفاصيل البروتوكول.')),
                lst('محايد للنقل (transport agnostic):',
                    ('stdio', 'الأشيع: العميل والخادم على الجهاز نفسه عبر الإدخال والإخراج القياسيين.'),
                    ('HTTP وWebSockets', 'للخوادم البعيدة.')),
                lst('أهم الرسائل:',
                    ('ListToolsRequest / ListToolsResult', '«ما الأدوات التي تقدّمها؟»'),
                    ('CallToolRequest / CallToolResult', '«شغّل هذه الأداة بهذه المدخلات».')),
            ], fig=layers([
                N(('تطبيقك', 'Your app'), ('يتحدث مع Claude', 'Talks to Claude'), ic='laptop'),
                N(('عميل MCP', 'MCP client'), ('الجسر', 'The bridge'), ic='pipe', tone='hi'),
                N(('خادم MCP', 'MCP server'), ('أدوات، موارد، أوامر', 'Tools, resources, prompts'), ic='server'),
                N(('الخدمة الخارجية', 'Outside service'), ('GitHub مثلًا', 'e.g. GitHub'), ic='cloud'),
            ]), q=Q('ما النقل الأشيع حين يعمل العميل والخادم على الجهاز نفسه؟', ['stdio', 'البريد', 'FTP'], 0)),
            S('c3', ('رحلة سؤال', 'One query end to end'), [
                'المستخدم يسأل: «ما المستودعات التي أملكها؟»',
            ], fig=timeline([
                N(('السؤال يصل خادمك', 'Query reaches your server'), k='1'),
                N('ListTools', ('العميل يسأل الخادم عن أدواته', 'Client asks the server for tools'), k='2'),
                N(('السؤال + الأدوات إلى Claude', 'Query + tools to Claude'), k='3'),
                N(('Claude يطلب أداة', 'Claude asks for a tool'), ('get_repos', 'get_repos'), k='4', tone='hi'),
                N('CallTool', ('الخادم يستدعي GitHub ويعيد النتيجة', 'Server calls GitHub, returns result'), k='5'),
                N(('النتيجة إلى Claude', 'Result back to Claude'), k='6'),
                N(('الجواب للمستخدم', 'Answer to the user'), k='7'),
            ], cap=('خادمك لا يعرف شيئًا عن GitHub. العميل والخادم يتولّيان ذلك.', 'Your server knows nothing about GitHub.')),
              q=Q('من يقرّر استدعاء أداة get_repos؟', ['عميل MCP', 'Claude', 'GitHub'], 1)),
        ])

l82 = L('cl-8-2', 'Build an MCP server: tools, resources, prompts', 'بناء خادم MCP: أدوات وموارد وأوامر', 45, M1 + 'defining-tools-with-mcp',
        ['تعريف أدوات بـ Python SDK', 'اختبار الخادم بالمفتّش (Inspector)', 'الموارد والأوامر', 'من يتحكم في كل عنصر'],
        ['المزخرف `@mcp.tool` يولّد المخطط من الدالة', 'الأمر `mcp dev` يفتح مفتّشًا في المتصفح لاختبار الخادم', 'الموارد مثل طلبات GET: بيانات لا أفعال',
         'الأوامر قوالب جاهزة يشغّلها المستخدم', 'الأدوات للنموذج، والموارد للتطبيق، والأوامر للمستخدم'],
        [
            S('c1', ('تعريف الأدوات', 'Defining tools'), [
                'مع Python SDK الرسمي لا تكتب مخططات JSON بيدك. تعرّف الأداة بمزخرف (decorator)، والـ SDK يتولى الباقي.',
                lst('مشروع المقرر: خادم إدارة مستندات',
                    ('إنشاء الخادم', '`mcp = FastMCP("DocumentMCP")` في سطر واحد.'),
                    ('أداة القراءة', 'دالة عليها `@mcp.tool`، باسم ووصف، ومعامل `doc_id` موصوف بـ `Field`.'),
                    ('أداة التعديل', 'تأخذ النص القديم والجديد وتستبدله.'),
                    ('الأخطاء', 'إن لم يوجد المستند ترفع خطأ واضحًا يقرؤه Claude.')),
                'ملاحظة من المقرر: الإصدار 2 من الـ SDK غيّر اسم FastMCP إلى MCPServer. المشروع يستخدم الإصدار 1.',
            ], fig=anatomy([
                ('@mcp.tool(name="read_doc_contents", description="...")', ('المزخرف', 'Decorator'), ('الاسم والوصف لـ Claude', 'Name and description')),
                ('def read_document(doc_id: str = Field(description="..."))', ('الدالة', 'Function'), ('أنواعها تصبح المخطط', 'Types become the schema')),
                ('return docs[doc_id]', ('النتيجة', 'Result'), ('تعود إلى Claude', 'Returned to Claude')),
            ]), q=Q('من يولّد مخطط JSON للأداة في Python SDK؟', ['أنت يدويًا', 'الـ SDK من المزخرف وأنواع الدالة', 'Claude'], 1)),
            S('c2', ('المفتّش', 'The server inspector'), [
                'تحتاج طريقة لاختبار الخادم دون ربطه بتطبيق كامل. الـ SDK فيه مفتّش يعمل في المتصفح.',
                lst('الخطوات:',
                    ('شغّله', '`mcp dev mcp_server.py`، فيطبع رابطًا محليًا.'),
                    ('اتصل', 'شغّل المفتاح على بطاقة خادمك حتى تصبح الحالة Connected.'),
                    ('اختبر', 'افتح تبويب Tools، واختر أداة، وأدخل معرّف مستند، ثم نفّذ.'),
                    ('تسلسل', 'عدّل مستندًا ثم اقرأه لتتأكد أن التعديل حدث.')),
            ], fig=flow([
                N('mcp dev', ('يشغّل المفتّش', 'Starts the inspector'), ic='terminal'),
                N(('اتصل', 'Connect'), ic='network'),
                N(('اختر أداة وأدخل قيمها', 'Pick a tool, fill inputs'), ic='edit'),
                N(('نفّذ وافحص النتيجة', 'Run and check'), ic='check-circle', tone='hi'),
            ]), q=Q('ما فائدة المفتّش؟', ['نشر الخادم', 'اختبار الأدوات دون تطبيق كامل', 'كتابة التوثيق'], 1)),
            S('c3', ('الموارد والأوامر', 'Resources and prompts'), [
                lst('الموارد (Resources):',
                    ('ما هي؟', 'تعرض بيانات للعميل، مثل معالجات GET في خادم HTTP. لجلب المعلومات لا لتنفيذ أفعال.'),
                    ('مثال المقرر', 'ذكر مستند بـ `@اسم_المستند`: مورد يعيد قائمة المستندات للإكمال التلقائي، ومورد يعيد محتوى مستند.'),
                    ('الفائدة', 'محتوى المستند يُحقن في الطلب مباشرة، فلا يحتاج Claude أداة ليجلبه.'),
                    ('نوعان', 'مباشر بعنوان ثابت، وقالب بعنوان فيه متغير مثل `docs://documents/{doc_id}`.')),
                lst('الأوامر (Prompts):',
                    ('ما هي؟', 'رسائل جاهزة مجرَّبة يعرّفها الخادم ويستخدمها العميل.'),
                    ('مثال', 'أمر `/format` يأخذ معرّف مستند ويطلب من Claude إعادة تنسيقه بـ Markdown.'),
                    ('لماذا؟', 'صاحب الخادم يعرف أفضل طلب لمجاله، فيكتبه ويختبره مرة للجميع.')),
            ], fig=compare([
                {'h': ('الموارد', 'Resources'), 'ic': 'database', 'rows': [('بيانات للقراءة', 'Data to read'), ('مثل GET', 'Like GET'), ('إكمال تلقائي وسياق', 'Autocomplete, context')]},
                {'h': ('الأوامر', 'Prompts'), 'ic': 'edit', 'tone': 'hi', 'rows': [('قوالب رسائل جاهزة', 'Ready message templates'), ('بمتغيرات', 'With variables'), ('تظهر كأوامر /', 'Show up as / commands')]},
            ]), q=Q('تريد قائمة المستندات للإكمال التلقائي في الواجهة. أي عنصر؟', ['أداة', 'مورد', 'أمر'], 1)),
            S('c4', ('من يتحكم في ماذا؟', 'Who controls each primitive'), [
                'الخلاصة الأهم في المقرر: كل عنصر يتحكم فيه جزء مختلف من نظامك.',
            ], fig=matrix([('من يتحكم؟', 'Controlled by'), ('متى تستخدمه؟', 'Use it to')], [
                (('الأدوات', 'Tools'), [('النموذج: Claude يقرّر متى يستدعيها', 'The model'), ('إعطاء Claude قدرات جديدة', 'Give Claude new abilities')], 'hi'),
                (('الموارد', 'Resources'), [('التطبيق: كودك يقرّر متى يجلبها', 'The app'), ('إدخال بيانات للواجهة أو السياق', 'Get data into UI or context')]),
                (('الأوامر', 'Prompts'), [('المستخدم: زر أو قائمة أو /', 'The user'), ('سير عمل جاهز يُشغَّل عند الطلب', 'Predefined workflows on demand')]),
            ], corner=('العنصر', 'Primitive'), cap=('في واجهة Claude: «أضف من Google Drive» مورد، وأزرار سير العمل تحت مربع الكتابة أوامر.', 'In Claude: "Add from Google Drive" is a resource; workflow buttons are prompts.')),
              q=Q('أي عنصر يتحكم فيه النموذج؟', ['الأدوات', 'الموارد', 'الأوامر'], 0)),
        ])

l83 = L('cl-8-3', 'MCP advanced topics', 'MCP: موضوعات متقدمة', 40, M2 + 'sampling',
        ['ميزة Sampling: الخادم يطلب من العميل أن يستدعي Claude', 'إشعارات السجل والتقدم', 'ميزة Roots: مجلدات مسموحة', 'النقل: stdio وStreamableHTTP وثمن انعدام الحالة'],
        ['ميزة Sampling تنقل الكلفة والتعقيد إلى العميل', 'الدالتان `context.info` و`context.report_progress`', 'ميزة Roots تحدد المجلدات، والخادم نفسه يفرضها',
         'النقل stdio: مصافحة من ثلاث رسائل', 'الخيار `stateless_http` يسهّل التوسّع ويعطّل الطلبات من الخادم إلى العميل', 'تنبيه: مراجعة 2026-07-28 للمواصفة ألغت بعض هذه الميزات'],
        [
            S('c1', ('Sampling', 'Sampling'), [
                'خادم فيه أداة بحث تجلب مقالات من ويكيبيديا، ثم يحتاج تلخيصها في تقرير. من يستدعي Claude؟',
                lst('خياران:',
                    ('الخادم يستدعي Claude مباشرة', 'يحتاج مفتاح API خاصًا به، ومصادقة، وإدارة كلفة.'),
                    ('Sampling', 'الخادم يكتب الطلب ويسأل العميل: «هل تستدعي Claude لي؟». العميل متصل أصلًا، فيستدعيه ويعيد النص.')),
                lst('الفوائد:',
                    ('خادم أبسط', 'لا تكامل مباشر مع النماذج.'),
                    ('الكلفة على العميل', 'هو من يدفع ثمن الرموز.'),
                    ('بلا مفاتيح في الخادم', 'مهم للخوادم العامة.')),
            ], fig=flow([
                N(('الخادم أنهى عمله', 'Server did its work'), ('جلب المقالات', 'Fetched articles'), ic='server'),
                N(('طلب sampling', 'Sampling request'), ('إلى العميل', 'To the client'), ic='reply'),
                N(('العميل يستدعي Claude', 'Client calls Claude'), ic='sparkle', tone='hi'),
                N(('النص يعود إلى الخادم', 'Text returns to server'), ic='file'),
            ]), q=Q('في Sampling، من يدفع ثمن الرموز؟', ['الخادم', 'العميل', 'لا أحد'], 1)),
            S('c2', ('الإشعارات وRoots', 'Notifications and roots'), [
                lst('إشعارات السجل والتقدم:',
                    ('المشكلة', 'أداة طويلة تعمل والمستخدم لا يرى شيئًا، فلا يعرف هل تعمل أم توقفت.'),
                    ('الحل', 'في الأداة: `context.info()` لرسائل السجل، و`context.report_progress()` للتقدم.'),
                    ('في العميل', 'دوال callback تعرض الرسائل وشريط التقدم.')),
                lst('Roots:',
                    ('المشكلة', '«حوّل biking.mp4 إلى mov». Claude لا يعرف أين الملف، ولا يستطيع البحث في القرص كله.'),
                    ('الحل', 'Roots مجلدات تمنح الخادم الوصول إليها. Claude يستدعي list_roots، ثم يقرأ المجلدات المسموحة حتى يجد الملف.'),
                    ('الحدود', 'الخادم نفسه هو من يفرض البقاء داخل الـ roots.')),
            ], fig=flow([
                N(('حوّل biking.mp4', 'Convert biking.mp4'), ic='user'),
                N('list_roots', ('ما المجلدات المسموحة؟', 'Which folders are allowed?'), ic='folder'),
                N('read_dir', ('يبحث فيها عن الملف', 'Finds the file'), ic='search'),
                N(('أداة التحويل بالمسار الكامل', 'Convert with the full path'), ic='check-circle', tone='hi'),
            ]), q=Q('من يفرض بقاء الخادم داخل الـ roots؟', ['نظام التشغيل تلقائيًا', 'الخادم نفسه', 'Claude'], 1)),
            S('c3', ('النقل: stdio وStreamableHTTP', 'Transports'), [
                'كل تواصل MCP رسائل JSON. بعضها أزواج طلب ونتيجة، وبعضها إشعارات لا تنتظر ردًا.',
                lst('stdio:',
                    ('محلي', 'الخادم يقرأ من stdin ويكتب إلى stdout.'),
                    ('المصافحة', 'ثلاث رسائل: Initialize Request، ثم Initialize Result، ثم Initialized Notification.'),
                    ('اتجاهان', 'أي طرف يستطيع أن يبدأ رسالة.')),
                lst('StreamableHTTP:',
                    ('للخوادم البعيدة', 'عبر HTTP.'),
                    ('المشكلة', 'في HTTP العميل يبدأ الطلب بسهولة، أما الخادم فلا يستطيع أن يبدأ طلبًا إلى العميل.'),
                    ('الحل', 'اتصال SSE طويل يفتحه العميل بطلب GET، فيرسل الخادم عبره طلباته وإشعاراته.')),
            ], fig=compare([
                {'h': 'stdio', 'ic': 'terminal', 'rows': [('الجهاز نفسه', 'Same machine'), ('اتجاهان بسهولة', 'Two-way, easy'), ('كل الميزات تعمل', 'Every feature works')]},
                {'h': 'StreamableHTTP', 'ic': 'globe', 'tone': 'hi', 'rows': [('خادم بعيد', 'Remote server'), ('الخادم يحتاج SSE ليبدأ', 'Server needs SSE to initiate'), ('بعض الإعدادات تعطّل ميزات', 'Some settings break features')]},
            ]), q=Q('لماذا يحتاج StreamableHTTP اتصال SSE؟', ['ليصبح أسرع', 'ليستطيع الخادم إرسال طلبات وإشعارات إلى العميل', 'للتشفير'], 1)),
            S('c4', ('ثمن انعدام الحالة', 'The cost of stateless'), [
                'خادمك نجح وصار له آلاف العملاء. تشغّل عدة نسخ خلف موزّع أحمال. لكن العميل له اتصالان: GET SSE وطلبات POST، وقد يصل كل منهما إلى نسخة مختلفة.',
                lst('`stateless_http=True` يحل التنسيق، بثمن:',
                    ('بلا معرّف جلسة', 'الخادم لا يتتبّع العملاء.'),
                    ('بلا طلبات من الخادم إلى العميل', 'مسار GET SSE غير متاح.'),
                    ('بلا sampling', 'ولا إشعارات تقدم أو سجل.')),
                lst('`json_response=True`:',
                    ('رد JSON عادي', 'بدل البث، فتصل النتيجة النهائية فقط.')),
                'إن عمل تطبيقك محليًا بـ stdio ثم انكسر عند النشر بـ HTTP، فابدأ بفحص هذين الإعدادين.',
            ], fig=matrix([('عادي', 'Stateful'), ('stateless_http', 'stateless_http')], [
                (('التوسّع خلف موزّع أحمال', 'Scaling behind a load balancer'), ['~', 'y'], 'hi'),
                (('معرّف الجلسة', 'Session ID'), ['y', 'n']),
                (('Sampling', 'Sampling'), ['y', 'n']),
                (('إشعارات التقدم والسجل', 'Progress and logs'), ['y', 'n']),
            ], corner=('الميزة', 'Feature')),
              warn='المقرر يشرح MCP كما كان قبل مراجعة المواصفة بتاريخ 2026-07-28. تلك المراجعة تُلغي sampling والسجل وroots تدريجيًا، وتحذف المصافحة ومعرّفات الجلسة. كل ما في المقرر ما زال يعمل على الإصدار 1 من Python SDK.',
              q=Q('ما ثمن stateless_http=True؟', ['لا ثمن', 'تفقد sampling والإشعارات والطلبات من الخادم إلى العميل', 'يتوقف الخادم'], 1)),
        ])

SECTION = SEC('cs8', 'Model Context Protocol', 'بروتوكول MCP: ربط Claude بالأدوات والبيانات',
              'من مقرري Introduction to Model Context Protocol وModel Context Protocol: Advanced topics.',
              [l81, l82, l83], [
                  ('ما المشكلة التي يحلها MCP؟', ['سرعة النموذج', 'عبء كتابة وصيانة كود التكامل مع الخدمات', 'حجم نافذة السياق'], 1, 'ينقل العبء إلى خادم متخصص.'),
                  ('ما العناصر الثلاثة التي يعرضها خادم MCP؟', ['أدوات وموارد وأوامر', 'ملفات وصور وفيديو', 'مفاتيح وجلسات ورموز'], 0, 'Tools وResources وPrompts.'),
                  ('من يتحكم في الموارد (Resources)؟', ['النموذج', 'التطبيق', 'المستخدم'], 1, 'كود تطبيقك يقرّر متى يجلبها.'),
                  ('ما Sampling؟', ['اختيار عيّنة بيانات', 'الخادم يطلب من العميل أن يستدعي النموذج نيابة عنه', 'ضغط الرسائل'], 1, 'الكلفة والمفتاح عند العميل.'),
                  ('ما مصافحة stdio؟', ['رسالة واحدة', 'Initialize Request ثم Initialize Result ثم Initialized Notification', 'لا مصافحة'], 1, 'ثلاث رسائل بالترتيب.'),
              ])
