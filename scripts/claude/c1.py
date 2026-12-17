from clib import *

U = AC + 'claude-101/'

# ---------------------------------------------------------------- 1.1 catalogue of every free course
CATALOG = [
    # (slug, title, lessons, hours, track)
    ('claude-101', 'Claude 101', 13, '2.5', 'work'),
    ('introduction-to-claude-cowork', 'Introduction to Claude Cowork', 14, '2.5', 'work'),
    ('introduction-to-claude-tag', 'Introduction to Claude Tag', 11, '2.5', 'work'),
    ('building-effective-human-agent-teams', 'Building effective human-agent teams', 5, '0.75', 'work'),
    ('claude-code-101', 'Claude Code 101', 12, '1.5', 'dev'),
    ('claude-code-in-action', 'Claude Code in Action', 9, '1', 'dev'),
    ('introduction-to-agent-skills', 'Introduction to agent skills', 6, '1', 'dev'),
    ('introduction-to-subagents', 'Introduction to subagents', 4, '0.75', 'dev'),
    ('claude-platform-101', 'Claude Platform 101', 13, '1.5', 'dev'),
    ('building-with-the-claude-api', 'Building with the Claude API', 67, '9', 'dev'),
    ('tool-use-with-the-messages-api', 'Tool use with the Messages API', 9, '1.5', 'dev'),
    ('introduction-to-evals', 'Introduction to evals', 4, '1', 'dev'),
    ('introduction-to-model-context-protocol', 'Introduction to Model Context Protocol', 10, '1', 'dev'),
    ('model-context-protocol-advanced-topics', 'MCP: Advanced topics', 11, '1.5', 'dev'),
    ('claude-with-amazon-bedrock', 'Claude with Amazon Bedrock', 65, '8', 'dev'),
    ('claude-with-google-cloud-s-vertex-ai', 'Claude on Google Cloud', 66, '8.5', 'dev'),
    ('ai-native-sdlc-playbook', 'The AI-native SDLC playbook', 14, '1.5', 'dev'),
    ('ai-capabilities-and-limitations', 'AI capabilities and limitations', 13, '3.5', 'fluency'),
    ('ai-fluency-framework-foundations', 'AI Fluency: Framework and foundations', 14, '4', 'fluency'),
    ('ai-fluency-for-students', 'AI Fluency for students', 5, '3', 'fluency'),
    ('ai-fluency-for-educators', 'AI Fluency for educators', 4, '1.5', 'fluency'),
    ('teaching-ai-fluency', 'Teaching AI Fluency', 7, '4.5', 'fluency'),
    ('ai-fluency-for-k-12-educators', 'AI Fluency for pK-12 educators', 10, '3', 'fluency'),
    ('ai-fluency-for-pk-12-train-the-trainer', 'AI Fluency for pK-12 Train the Trainer', 4, '0.75', 'fluency'),
    ('ai-fluency-for-nonprofits', 'AI Fluency for nonprofits', 9, '4', 'fluency'),
    ('ai-fluency-for-small-businesses', 'AI Fluency for small businesses', 8, '3.5', 'fluency'),
    ('ai-fluency-for-builders', 'AI Fluency for builders', 9, '3', 'fluency'),
    ('ai-fluency-for-creative-work', 'AI Fluency for creative work', 8, '5', 'fluency'),
    ('ai-fluency-for-scientists', 'AI Fluency for Scientists (beta)', 40, '3', 'fluency'),
    ('deploying-claude-enterprise-with-confidence', 'Deploying Claude Enterprise with confidence', 14, '2.5', 'admin'),
]
GITHUB = [
    ('anthropic_api_fundamentals', 'Anthropic API fundamentals'),
    ('prompt_engineering_interactive_tutorial', 'Prompt engineering interactive tutorial'),
    ('real_world_prompting', 'Real world prompting'),
    ('prompt_evaluations', 'Prompt evaluations'),
    ('tool_use', 'Tool use'),
]
LINKS = [{'label': t, 'url': AC + s, 'kind': 'site'} for s, t, *_ in CATALOG] + \
        [{'label': 'GitHub · ' + t, 'url': GH + s, 'kind': 'site'} for s, t in GITHUB]

l11 = L('cl-1-1', 'Map of every free Anthropic course', 'خريطة مقررات Anthropic المجانية', 10, 'https://academy.claude.com/all',
        ['أين توجد مقررات Anthropic المجانية اليوم', 'المسارات الأربعة: العمل اليومي، والمطوّرون، والطلاقة، والمسؤولون',
         'كيف رتّبنا كل المقررات في أقسام هذا المقرر'],
        ['كل المقررات مجانية على academy.claude.com', 'انتقلت الأكاديمية من Skilljar إلى موقعها الجديد',
         'وعلى GitHub خمسة مقررات تفاعلية إضافية في anthropics/courses', 'هذا المقرر يجمعها كلها في 9 أقسام بالترتيب المنطقي'],
        [
            S('c1', ('أين تجد المقررات الرسمية؟', 'Where the official courses live'), [
                'تنشر Anthropic مقرراتها التعليمية مجانًا. تشرح كيف تعمل مع Claude وكيف تبني به.',
                lst('المصادر الرسمية مصدران:',
                    ('Claude Academy', 'موقع academy.claude.com. فيه 30 مقررًا بالفيديو والنص والاختبارات.'),
                    ('GitHub', 'المستودع anthropics/courses. فيه 5 مقررات على شكل Jupyter notebooks تكتب فيها الكود بنفسك.')),
                lst('ما الذي تغيّر؟',
                    ('Skilljar', 'كانت الأكاديمية على anthropic.skilljar.com.'),
                    ('الآن', 'انتقلت إلى academy.claude.com، وأي رابط قديم يحوّلك إليها.')),
                'معظم المقررات تنتهي باختبار، وبعضها يمنحك شارة إتمام (Completion badge).',
            ], fig=flow([
                N('Skilljar', ('الموقع القديم', 'Old site'), ic='globe', tone='bad'),
                N('Claude Academy', ('30 مقررًا مجانيًا', '30 free courses'), c='academy.claude.com', ic='lesson', tone='hi'),
                N('GitHub', ('5 مقررات تكتب فيها الكود', '5 hands-on notebooks'), c='anthropics/courses', ic='terminal'),
            ], via=[('انتقل إلى', 'moved to'), ('ومعه', 'plus')],
                cap=('مصدر واحد للتعلّم بالشرح، ومصدر للتطبيق بالكود، وكلاهما مجاني.', 'One place to learn by explanation, one to practise in code, both free.')),
              q=Q('أين توجد مقررات Claude Academy اليوم؟', ['anthropic.skilljar.com فقط', 'academy.claude.com', 'داخل تطبيق Claude فقط'], 1,
                  'انتقلت الأكاديمية إلى academy.claude.com، والرابط القديم يحوّل إليها.')),
            S('c2', ('المسارات الأربعة', 'The four tracks'), [
                'تقسّم الأكاديمية مقرراتها حسب ما تريد أن تفعله.',
                lst('المسارات:',
                    ('العمل مع Claude', 'للاستخدام اليومي: Claude 101 وCowork وClaude Tag.'),
                    ('المطوّرون', 'Claude Code والـ API والأدوات وMCP والتقييمات.'),
                    ('الطلاقة في الذكاء الاصطناعي', 'كيف تعمل مع أي ذكاء اصطناعي، وتعرف حدوده.'),
                    ('المسؤولون', 'نشر Claude داخل شركة كاملة.')),
                'مقررات الطلاقة لها نسخ لكل جمهور: الطلاب، والمعلمين، والمؤسسات غير الربحية، والشركات الصغيرة، والمبدعين، والعلماء.',
            ], fig=matrix([('مقررات', 'Courses'), ('لمن؟', 'For whom?')], [
                (('العمل مع Claude', 'Work with Claude'), ['4', ('كل موظف', 'Every worker')], 'hi'),
                (('المطوّرون', 'Developers'), ['13', ('من يكتب الكود', 'People who code')]),
                (('الطلاقة', 'AI Fluency'), ['12', ('أي شخص، ولكل جمهور نسخة', 'Anyone, one version per audience')]),
                (('المسؤولون', 'Admins'), ['1', ('من ينشر Claude في الشركة', 'Whoever rolls Claude out')]),
            ], corner=('المسار', 'Track'), cap=('ابدأ من المسار الذي يشبه عملك، ثم توسّع.', 'Start from the track that matches your work, then widen.')),
              q=Q('أي مسار يشرح كيف تعمل مع أي ذكاء اصطناعي وتعرف حدوده؟', ['المطوّرون', 'المسؤولون', 'الطلاقة في الذكاء الاصطناعي'], 2)),
            S('c3', ('كيف رتّبنا هذا المقرر', 'How this course is ordered'), [
                'جمعنا كل المقررات في 9 أقسام. كل قسم يبني على ما قبله.',
                lst('الترتيب:',
                    ('الأقسام 1 إلى 3', 'تعرّف على Claude، وكيف يعمل الذكاء الاصطناعي، والطلاقة فيه.'),
                    ('القسم 4', 'Claude في العمل الجماعي: Cowork وClaude Tag.'),
                    ('الأقسام 5 إلى 8', 'للمطوّرين: Claude Code، ثم الـ API، ثم كتابة الأوامر والتقييم، ثم MCP.'),
                    ('القسم 9', 'Claude في السحابة وفي المؤسسات.')),
                'في أسفل هذا الدرس تجد رابطًا مباشرًا لكل مقرر رسمي، كي تفتح المصدر متى أردت.',
            ], fig=timeline([
                N(('مدخل إلى Claude', 'Meet Claude'), ('الاستخدام اليومي', 'Everyday use'), k='1'),
                N(('كيف يعمل الذكاء الاصطناعي', 'How AI works'), ('القدرات والحدود', 'Capabilities and limits'), k='2'),
                N(('الطلاقة', 'Fluency'), ('إطار 4D', 'The 4D framework'), k='3'),
                N(('العمل الجماعي', 'Teamwork'), ('Cowork وTag', 'Cowork and Tag'), k='4'),
                N('Claude Code', ('البرمجة مع وكيل', 'Coding with an agent'), k='5', tone='hi'),
                N(('منصة المطوّرين', 'Developer platform'), ('API وأدوات', 'API and tools'), k='6'),
                N(('الأوامر والتقييم', 'Prompts and evals'), k='7'),
                N('MCP', ('ربط الأدوات', 'Connecting tools'), k='8'),
                N(('المؤسسات والسحابة', 'Enterprise and cloud'), k='9'),
            ], cap=('من الاستخدام اليومي إلى البناء على المنصة، خطوة بخطوة.', 'From everyday use to building on the platform, step by step.')),
              tip='لا تحتاج إلى كل الأقسام. إن لم تكن تكتب الكود، فالأقسام 1 إلى 4 تكفيك للعمل اليومي.',
              q=Q('أنت لا تكتب الكود، وتريد استخدام Claude في عملك اليومي. أي الأقسام تكفيك؟', ['الأقسام 1 إلى 4', 'الأقسام 5 إلى 8 فقط', 'القسم 9 فقط'], 0)),
        ], links=LINKS)

# ---------------------------------------------------------------- 1.2 what is Claude + first conversation
l12 = L('cl-1-2', 'What is Claude? Your first conversation', 'ما هو Claude؟ وأول محادثة معه', 20, U + 'what-is-claude',
        ['ما الذي يميّز Claude عن روبوت المحادثة العادي', 'المبادئ التي صُمّم عليها (Constitutional AI)',
         'أجزاء الطلب الجيد الثلاثة', 'كيف تضيف ملفات وأدوات إلى المحادثة'],
        ['تعامل مع Claude كشريك تفكير، لا كروبوت أسئلة وأجوبة', 'نافذة السياق 200K token، وتصل إلى 1M في بعض الخطط',
         'الطلب الجيد: هيّئ الموقف، حدّد المهمة، اذكر القواعد', 'الملفات والأدوات تعطي Claude سياقك الحقيقي'],
        [
            S('c1', ('Claude شريك تفكير', 'A thinking partner'), [
                'Claude مساعد ذكاء اصطناعي من Anthropic للعمل والحياة.',
                lst('ما الذي يميّزه؟',
                    ('Constitutional AI', 'تدريب على مبادئ مكتوبة: يتجنّب المخرجات المؤذية والتمييزية، ويرفض المساعدة في ما هو غير قانوني.'),
                    ('أكثر من روبوت محادثة', 'يلخّص، ويبحث، ويكتب معك، ويجيب، ويبرمج.'),
                    ('قابل للتوجيه', 'يتقبّل توجيهك في الأسلوب والنبرة والسلوك.')),
                lst('أين تجده؟',
                    ('الويب وسطح المكتب والهاتف', 'محادثاتك ومشاريعك وتفضيلاتك متزامنة بين الأجهزة.'),
                    ('الخطط', 'Free وPro وMax وUltra وTeam وEnterprise.')),
            ], fig=compare([
                {'h': ('روبوت محادثة عادي', 'A plain chatbot'), 'ic': 'reply', 'rows': [('سؤال ثم جواب', 'Question, answer'), ('ينتهي عند الرد', 'Stops at the reply'), ('لا يعرف عملك', 'Does not know your work')]},
                {'h': ('Claude', 'Claude'), 'ic': 'sparkle', 'tone': 'hi', 'rows': [('يفكّر معك في مشكلة كبيرة', 'Thinks a big problem through with you'), ('يكتب ويحلّل ويبرمج ويبني', 'Writes, analyses, codes, builds'), ('يقرأ ملفاتك وأدواتك حين تسمح', 'Reads your files and tools when you allow')]},
            ], keys=[('طريقة العمل', 'How it works'), ('ما يقدّمه', 'What it delivers'), ('السياق', 'Context')],
                cap=('الفرق ليس في الإجابة، بل في الشراكة: أنت تحضر الخبرة، وClaude يحضر الذكاء.', 'You bring the expertise, Claude brings the intelligence.')),
              q=Q('ما اسم أسلوب التدريب الذي يجعل Claude يلتزم بمبادئ مكتوبة؟', ['Constitutional AI', 'Fine-tuning عشوائي', 'Web search'], 0)),
            S('c2', ('ما الذي يجيده Claude؟', 'What Claude is good at'), [
                lst('أمثلة من المقرر الرسمي:',
                    ('الكتابة', 'منشورات ورسائل وتقارير، وتعدّلها معه حتى يظهر صوتك.'),
                    ('البحث والتحليل', 'ارفع مستندات كثيرة، وسيربط بينها ويستخرج الخلاصة.'),
                    ('البرمجة', 'من أقوى قدراته في مهام البرمجة الحقيقية.')),
                lst('لماذا يستطيع قراءة مستندات طويلة؟',
                    ('نافذة السياق', 'تتسع لأكثر من 200K token، أي نحو 500 صفحة.'),
                    ('حتى 1M token', 'متاحة في خطط Pro وMax وUltra وTeam وEnterprise مع النماذج التي تدعمها.')),
            ], fig=bars([
                N(('نافذة السياق العادية', 'Standard context window'), ('نحو 500 صفحة', 'About 500 pages'), v=20, val='200K'),
                N(('النافذة الكبرى', 'Largest window'), ('في الخطط المدفوعة والنماذج الداعمة', 'Paid plans, supported models'), v=100, val='1M', tone='hi'),
            ], cap=('Token: قطعة صغيرة من النص، أقل من كلمة في المتوسط.', 'Token: a small piece of text, under a word on average.')),
              q=Q('كم صفحة تقريبًا تتسع لها نافذة سياق من 200K token؟', ['نحو 50 صفحة', 'نحو 500 صفحة', 'نحو 5000 صفحة'], 1)),
            S('c3', ('أجزاء الطلب الجيد', 'The three parts of a good prompt'), [
                'كل تعامل مع Claude يبدأ بطلب (prompt). كلّمه كما تكلّم زميلًا في العمل: بشكل طبيعي ومختصر.',
                lst('قبل أن تكتب، فكّر في ثلاثة أشياء:',
                    ('هيّئ الموقف', 'ما دورك؟ وما هدفك؟ وما السياق الذي يجب أن يعرفه؟'),
                    ('حدّد المهمة', 'ما الفعل الذي تريده: يكتب، أم يحلّل، أم يبني؟'),
                    ('اذكر القواعد', 'الأسلوب، والنبرة، والشكل، وأمثلة ترفقها.')),
            ], fig=anatomy([
                ('هذا لعرض تقديمي للمستثمرين عن تطبيق بث جديد.', ('هيّئ الموقف', 'Set the stage'), ('السياق والهدف', 'Context and objective')),
                ('حلّل سوق تطبيقات البث المستقلة واذكر الفرص.', ('حدّد المهمة', 'Define the task'), ('الفعل المطلوب بتفاصيله', 'The action, with details')),
                ('استخدم بحثًا حديثًا مع المصادر، واكتبه كتقرير مهني.', ('اذكر القواعد', 'Specify rules'), ('المصادر والشكل', 'Sources and format')),
            ], cap=('هذا مثال المقرر الرسمي: ثلاث جمل، وكل جملة تؤدي دورًا.', 'The official example: three sentences, each with one job.')),
              q=Q('«اكتبه كتقرير مهني مع المصادر». إلى أي جزء من الطلب تنتمي هذه الجملة؟', ['هيّئ الموقف', 'حدّد المهمة', 'اذكر القواعد'], 2)),
            S('c4', ('أضف سياقك: الملفات والأدوات', 'Add your context: files and tools'), [
                lst('طريقتان لتعطي Claude ما يعرفه زملاؤك:',
                    ('ارفع ملفاتك', 'مستندات الشركة أو المشروع. يقرأ PDF وCSV وDocs وغيرها.'),
                    ('فعّل الأدوات', 'من قائمة البحث والأدوات، مثل web search للمعلومات الحديثة.')),
                lst('ثم حسّن الرد بالمتابعة:',
                    ('رسالة متابعة', 'اطلب التعديل بدل أن تبدأ من الصفر.'),
                    ('كن محددًا', 'قل ما الذي أعجبك وما الذي تريد تغييره.')),
            ], fig=flow([
                N(('طلبك', 'Your prompt'), ic='edit'),
                N(('ملفاتك', 'Your files'), ('PDF · CSV · Docs', 'PDF · CSV · Docs'), ic='file'),
                N(('الأدوات', 'Tools'), ('web search مثلًا', 'e.g. web search'), ic='globe'),
                N(('رد مخصّص لك', 'A tailored answer'), ic='sparkle', tone='hi'),
            ], cap=('كلما أضفت سياقًا حقيقيًا، اقترب الرد من حاجتك.', 'The more real context you add, the closer the answer gets.')),
              q=Q('تريد أرقامًا حديثة من هذا الأسبوع. ماذا تفعّل؟', ['web search', 'لا شيء، فهو يعرف كل شيء', 'وضع داكن'], 0,
                  'معرفة النموذج متوقفة عند تاريخ تدريبه، والبحث يجلب الجديد.')),
        ])

# ---------------------------------------------------------------- 1.3 better results
l13 = L('cl-1-3', 'Getting better results', 'الحصول على نتائج أفضل', 10, U + 'getting-better-results',
        ['أكثر خمس مشكلات شيوعًا وحلولها', 'عقلية التكرار والتحسين', 'معنى الطلاقة في الذكاء الاصطناعي'],
        ['رد عام = ينقصه سياق', 'لا يلتزم بالشكل = أرِه مثالًا', 'معلومة واثقة وخاطئة = تحقّق بنفسك',
         'الطلب الأول بداية محادثة، لا طلب نهائي', 'إن انحرفت المحادثة، ابدأ محادثة جديدة بطلب أوضح'],
        [
            S('c1', ('خمس مشكلات وحلولها', 'Five common problems'), [
                'سيأتيك رد لم تتوقعه. هذا طبيعي، وهو فرصة لتحسين طريقتك.',
                lst('قاعدة واحدة تجمعها:',
                    ('Claude لا يقرأ أفكارك', 'كل ما لم تقله، سيخمّنه.')),
            ], fig=matrix([('السبب', 'Why'), ('جرّب', 'Try this')], [
                (('الرد عام جدًا', 'Too generic'), [('لا سياق عن حالتك', 'No context about you'), ('اذكر الجمهور والدور والقيود', 'Name audience, role, limits')]),
                (('طويل أو قصير', 'Wrong length'), [('يخمّن الطول', 'It guesses the length'), ('«فقرتان» أو «أقل من 100 كلمة»', '"Two paragraphs" / "under 100 words"')]),
                (('لم يلتزم بالشكل', 'Ignored the format'), [('فهم ماذا، لا كيف', 'Got what, not how'), ('أرِه مثالًا للشكل', 'Show an example')]),
                (('معلومة واثقة وخاطئة', 'Confident but wrong'), [('يولّد نصًا معقولًا', 'It generates plausible text'), ('تحقّق، واطلب المصادر', 'Verify, ask for sources')], 'bad'),
                (('النبرة غير مناسبة', 'Wrong tone'), [('مهني ولطيف افتراضيًا', 'Helpful-professional default'), ('صف النبرة بكلمات بسيطة', 'Describe the tone plainly')]),
            ], corner=('المشكلة', 'Problem'), cap=('معظم المشكلات تُحل بإضافة ما لم تقله في الطلب.', 'Most fixes are adding what you left unsaid.')),
              q=Q('طلبت جدولًا فجاءك نص طويل. ما أنسب حل؟', ['أعد الطلب نفسه بقوة أكبر', 'أرِه مثالًا للشكل الذي تريده', 'غيّر النموذج فورًا'], 1)),
            S('c2', ('عقلية التكرار', 'The iteration mindset'), [
                'طلبك الأول نادرًا ما يعطي نتيجة كاملة، ولا بأس بذلك.',
                lst('ماذا يفعل المستخدمون الماهرون؟',
                    ('المسودة الأولى بداية', 'راجع ما الذي نجح وما الذي لم ينجح، ثم حسّن.'),
                    ('ملاحظة محددة', '«احذف أول فقرتين واجعل الخاتمة عملية» أفضل من «اختصر».'),
                    ('اعرف متى تبدأ من جديد', 'إن انحرفت المحادثة، فمحادثة جديدة بطلب أوضح أسرع.')),
            ], fig=flow([
                N(('اطلب', 'Ask'), ic='edit'), N(('راجع', 'Review'), ic='search'),
                N(('ملاحظة محددة', 'Specific feedback'), ic='reply'), N(('نتيجة أفضل', 'Better result'), ic='check', tone='hi'),
            ], via=[None, None, None], cap=('المحادثة حلقة: كل دورة تقرّبك من المطلوب.', 'A conversation is a loop; each turn gets you closer.')),
              q=Q('أي ملاحظة أفضل لتحسين مسودة؟', ['«غير جيد، أعد المحاولة»', '«اختصر»', '«احذف أول فقرتين واجعل الخاتمة تطلب إجراءً»'], 2)),
            S('c3', ('ما هي الطلاقة في الذكاء الاصطناعي؟', 'What AI Fluency means'), [
                'الطلاقة (AI Fluency) هي قدرتك على التعاون مع الذكاء الاصطناعي بطريقة فعّالة وكفؤة وأخلاقية وآمنة.',
                lst('لماذا تهمّك الآن؟',
                    ('تبقى صالحة', 'الحيل تتغيّر مع كل نموذج، أما هذه المهارات فتبقى.'),
                    ('لها مقرر كامل', 'سنشرحه في القسم 3 من هذا المقرر.')),
                lst('وكيف تعرف أن Claude يناسب عملك؟',
                    ('التقييم (Eval)', 'جرّبه على أمثلة حقيقية من عملك، وقارن بما تعرف أنه صحيح.')),
            ], fig=layers([
                N(('فعّالة', 'Effective'), ('تصل إلى نتيجة جيدة', 'Gets a good result')),
                N(('كفؤة', 'Efficient'), ('بأقل وقت وجهد', 'With less time and effort')),
                N(('أخلاقية', 'Ethical'), ('بصدق وشفافية', 'Honest and transparent')),
                N(('آمنة', 'Safe'), ('بلا ضرر لك أو لغيرك', 'No harm to you or others'), tone='hi'),
            ], cap=('الطلاقة = أربع صفات معًا، لا السرعة وحدها.', 'Fluency is all four qualities together, not just speed.')),
              q=Q('أي صفة ليست من صفات الطلاقة الأربع؟', ['فعّالة', 'آمنة', 'سريعة الكتابة'], 2)),
        ])

# ---------------------------------------------------------------- 1.4 three shapes of work
l14 = L('cl-1-4', 'How you work with Claude on your desktop', 'ثلاثة أشكال للعمل مع Claude', 10, U + 'claude-desktop-app-chat-cowork-code',
        ['الفرق بين العمل دورًا بدور، وتسليم المهمة، والبرمجة', 'كيف تعرف الشكل المناسب قبل أن تبدأ', 'أين يوجد كل شكل في تطبيق سطح المكتب'],
        ['دورًا بدور = Chat: القيمة في الحوار نفسه', 'تسليم المهمة = Cowork: تصف النتيجة ويعود بها', 'البرمجة = Claude Code داخل الكود', 'في التجربة الجديدة: الشكلان الأولان في أي محادثة'],
        [
            S('c1', ('الأشكال الثلاثة', 'The three shapes'), [
                'تطبيق Claude لسطح المكتب هو مقرّ عملك معه. والعمل فيه ثلاثة أشكال، ومعرفة الشكل الذي أنت فيه هي المهارة كلها.',
                lst('الأشكال:',
                    ('دورًا بدور', 'تسأل، ويجيب، وتوجّه، ويعدّل. التفكير يحدث في الحوار.'),
                    ('تسليم العمل', 'تصف نتيجة كاملة، فيخطّط وينفّذ ويعود بها. أنت تراجع الخطة والنتيجة.'),
                    ('بناء البرمجيات', 'Claude Code يعمل داخل الكود: يقرأ ويكتب ويختبر ويشغّل الأوامر.')),
            ], fig=compare([
                {'h': ('دورًا بدور', 'Turn by turn'), 'ic': 'reply', 'tag': 'Chat', 'rows': [('في الحوار نفسه', 'In the exchange'), ('أنت، في كل دور', 'You, every turn'), ('عصف أفكار، تعديل، سؤال سريع', 'Brainstorm, edit, quick question')]},
                {'h': ('تسليم العمل', 'Hand it off'), 'ic': 'briefcase', 'tag': 'Cowork', 'tone': 'hi', 'rows': [('في النتيجة النهائية', 'In the finished result'), ('أنت تراجع الخطة والنتيجة', 'You review plan and output'), ('تقرير من 6 مصادر، مهمة كل اثنين', 'A report from 6 sources, a Monday task')]},
                {'h': ('البرمجة', 'Build software'), 'ic': 'terminal', 'tag': 'Code', 'rows': [('في الكود الذي يعمل', 'In working code'), ('المطوّر', 'The developer'), ('ميزة، إصلاح خطأ، اختبارات', 'A feature, a bug fix, tests')]},
            ], keys=[('أين القيمة؟', 'Where is the value?'), ('من يوجّه؟', 'Who steers?'), ('أمثلة', 'Examples')],
                cap=('الشكلان الأولان لمعظم الموظفين، والثالث مساحة المطوّرين.', 'Most people live in the first two; the third is for developers.')),
              q=Q('تريد تقريرًا منسقًا من ستة مصادر بينما تعمل على شيء آخر. أي شكل؟', ['دورًا بدور', 'تسليم العمل', 'البرمجة'], 1)),
            S('c2', ('كيف تختار قبل أن تبدأ', 'Choosing before you start'), [
                lst('اختر «دورًا بدور» عندما:',
                    ('الجواب يغيّر سؤالك التالي', 'لا تستطيع كتابة الطلب كله مسبقًا لأنك لا تعرفه بعد.'),
                    ('تريد البقاء في العمل', 'تكتب وتعدّل وتفكّر بصوت عال.'),
                    ('المهمة سريعة', 'سؤال أو إعادة صياغة، أصغر من أن تُجهّز كمهمة.')),
                lst('واختر «تسليم العمل» عندما:',
                    ('تعرف النتيجة', 'ملخص جاهز، أو ملف بصيغة معينة، أو مهمة تتكرر.'),
                    ('المهمة متعددة الخطوات', 'جمع ومقارنة وكتابة وتنسيق.')),
            ], fig=decide(N(('هل تعرف شكل النتيجة النهائية الآن؟', 'Do you know the finished result now?')), [
                N(('حوار دورًا بدور', 'Work turn by turn'), ('فكّر معه حتى يتضح', 'Think it through together'), cond=('لا', 'No'), ic='reply'),
                N(('سلّمه المهمة', 'Hand it off'), ('صفها واتركه يعمل', 'Describe it and let it run'), cond=('نعم', 'Yes'), ic='briefcase', tone='hi'),
                N('Claude Code', ('العمل داخل مستودع كود', 'Work inside a code repo'), cond=('نعم، وهي كود', 'Yes, and it is code'), ic='terminal'),
            ], cap=('السؤال الحاسم: هل الطلب واضح بما يكفي لأن تكتبه مرة واحدة؟', 'The deciding question: can you write the whole request once?')),
              q=Q('تعصف أفكارًا لحملة، وكل رد يفتح سؤالًا جديدًا. ما الشكل الأنسب؟', ['دورًا بدور', 'تسليم العمل', 'Claude Code'], 0)),
            S('c3', ('أين تجد كل شكل في التطبيق؟', 'Where each lives in the app'), [
                lst('في مربع الرسالة في محادثة جديدة:',
                    ('إن رأيت Chat وCowork', 'الحوار في Chat، والمهام المسلَّمة في Cowork.'),
                    ('إن لم ترهما', 'لديك تجربة Claude الجديدة: الشكلان في أي محادثة، وتسلّم العمل بوصف المهمة.'),
                    ('البرمجة', 'في تبويب Code.')),
                lst('ملاحظات مهمة:',
                    ('تسليم العمل', 'يحتاج إلى خطة مدفوعة.'),
                    ('المجلدات المحلية والمتصفح', 'تحتاج إلى أن يبقى تطبيق سطح المكتب مفتوحًا.'),
                    ('Team وEnterprise', 'المسؤول في شركتك يحدد ما هو متاح.')),
            ], fig=tree(N(('تطبيق Claude لسطح المكتب', 'Claude desktop app'), ic='laptop', kids=[
                N(('مربع الرسالة', 'Message box'), ic='edit', kids=[
                    N('Chat', ('دورًا بدور', 'Turn by turn')),
                    N('Cowork', ('تسليم العمل', 'Hand work off'), tone='hi')]),
                N(('تبويب Code', 'Code tab'), ('بناء البرمجيات', 'Building software'), ic='terminal'),
            ])), q=Q('لا ترى خيار Cowork في مربع الرسالة على خطة Pro. ماذا يعني ذلك غالبًا؟', ['أنك لا تستطيع تسليم أي عمل', 'أن لديك تجربة Claude الجديدة، فتسلّم العمل بوصفه في أي محادثة', 'أن التطبيق معطّل'], 1)),
        ])

# ---------------------------------------------------------------- 1.5 projects, artifacts, skills
l15 = L('cl-1-5', 'Projects, artifacts and skills', 'المشاريع والـ Artifacts والـ Skills', 40, U + 'introduction-to-projects',
        ['متى تستخدم Project وكيف تكتب تعليماته', 'ما هو الـ Artifact وأنواعه: Design وSlides وDocs', 'ما هي الـ Skills وكيف تفعّلها'],
        ['المشروع (Project): مساحة لها معرفة وتعليمات دائمة', 'الناتج المستقل (Artifact): تعدّله وتشاركه', 'المهارة (Skill): حزمة خبرة يحمّلها Claude عند الحاجة',
         'الـ Skills تحتاج إلى خيار Create and edit files'],
        [
            S('c1', ('المشاريع (Projects)', 'Projects'), [
                'المشروع مساحة مستقلة لها محادثاتها ومعرفتها وإعداداتها.',
                lst('أهم ميزاته:',
                    ('معرفة المشروع', 'ترفع المستندات مرة واحدة، فيأخذها Claude في الحسبان في كل محادثة داخله.'),
                    ('مساحة أكبر', 'إذا كثرت المعرفة، يستخدم المشروع RAG تلقائيًا ليجلب ما يحتاجه منها.'),
                    ('التعليمات', 'النبرة، ومستوى الخبرة، وشكل الرد، تنطبق على كل محادثة في المشروع.'),
                    ('المشاركة', 'في خطط Team وEnterprise تشارك المشروع مع زملائك.')),
                lst('الإنشاء في ثلاث خطوات:',
                    ('1', 'New Project، ثم اسم.'), ('2', 'وصف لما تريد تحقيقه.'), ('3', 'Create Project، ثم أضف التعليمات والملفات.')),
            ], fig=layers([
                N(('محادثات المشروع', 'Project chats'), ('كل محادثة جديدة ترث ما تحتها', 'Every new chat inherits what is below')),
                N(('تعليمات المشروع', 'Project instructions'), ('النبرة، الخبرة، الشكل', 'Tone, expertise, format'), tone='hi'),
                N(('معرفة المشروع', 'Project knowledge'), ('مستنداتك، ومع الحجم الكبير RAG', 'Your documents; RAG when large')),
            ], top=('ما تراه', 'What you see'), bottom=('ما يعرفه Claude دائمًا', 'What Claude always knows'),
                cap=('اكتب السياق مرة واحدة، واستفد منه في كل محادثة.', 'Write the context once, use it in every chat.')),
              q=Q('فريق التسويق يريد أن يكتب الجميع بأسلوب العلامة نفسه. ما الأنسب؟', ['محادثة واحدة طويلة', 'Project مشترك فيه دليل الأسلوب كتعليمات ومعرفة', 'نسخ الدليل في كل رسالة'], 1)),
            S('c2', ('الـ Artifacts: نواتج تعيش خارج المحادثة', 'Artifacts'), [
                'الـ Artifact هو الناتج نفسه: مستند، أو عرض، أو تصميم، أو لوحة، أو نموذج أولي. يظهر في نافذة بجانب المحادثة جاهزًا للاستخدام.',
                lst('ثلاث أدوات للنواتج الأكثر شيوعًا:',
                    ('Claude Design', 'صفحات ونماذج واجهات. تعدّل على اللوحة مباشرة.'),
                    ('Claude Slides', 'عروض تقديمية كاملة، وتُصدَّر إلى PowerPoint أو Google Slides أو PDF.'),
                    ('Claude Docs', 'مستندات حيّة تكتبها مع Claude وزملائك في الوقت نفسه.')),
                lst('ثلاث طرق للتعديل:',
                    ('مباشرة', 'تعدّل بنفسك.'), ('بتعليق', 'على جزء محدد.'), ('بالطلب', 'في المحادثة.')),
                'كل ما تصنعه يُحفظ في تبويب Artifacts، فتعود إليه وتشاركه لاحقًا.',
            ], fig=flow([
                N(('المحادثة', 'The conversation'), ('حيث تصنع', 'Where you create'), ic='reply'),
                N('Artifact', ('مستند، عرض، تصميم', 'Doc, deck, design'), ic='file', tone='hi'),
                N(('تبويب Artifacts', 'Artifacts tab'), ('حيث تعيش نواتجك', 'Where outputs live'), ic='folder'),
                N(('المشاركة', 'Sharing'), ('تحدد من يرى ومن يعدّل', 'Who can view or edit'), ic='group'),
            ], cap=('اطلب «أنشئه كـ Artifact» عندما تريد شيئًا يقف وحده.', 'Say "create this as an artifact" for anything that stands on its own.')),
              q=Q('أين يُحفظ الـ Artifact بعد أن تغلق المحادثة؟', ['يُحذف', 'في تبويب Artifacts', 'في البريد'], 1)),
            S('c3', ('الـ Skills: حزم خبرة', 'Skills'), [
                'الـ Skill مجلد فيه تعليمات وسكربتات وموارد، يحمّله Claude عندما تحتاجه المهمة، كي ينفّذها بالطريقة نفسها كل مرة.',
                lst('نوعان:',
                    ('Skills من Anthropic', 'إنشاء ملفات Excel وWord وPowerPoint وPDF. تعمل تلقائيًا.'),
                    ('Skills مخصّصة', 'تكتبها أنت أو شركتك: دليل العلامة، شكل محضر الاجتماع، خطوات تحليل.')),
                lst('التفعيل:',
                    ('Settings ثم Capabilities', 'فعّل Create and edit files، لأن الـ Skills تعمل في بيئة تنفيذ آمنة.'),
                    ('Team وEnterprise', 'المالك في الشركة يتحكّم في هذا الخيار.')),
            ], fig=compare([
                {'h': ('Skills من Anthropic', 'Anthropic skills'), 'ic': 'package', 'rows': [('Anthropic', 'Anthropic'), ('ملفات Office وPDF', 'Office files and PDF'), ('تلقائيًا', 'Automatically')]},
                {'h': ('Skills مخصّصة', 'Custom skills'), 'ic': 'edit', 'tone': 'hi', 'rows': [('أنت أو شركتك', 'You or your org'), ('أي عمل متكرر: علامة، محضر، تحليل', 'Any repeated work'), ('عندما يطابق الطلب وصفها', 'When a request matches it')]},
            ], keys=[('من يكتبها؟', 'Who writes it?'), ('لماذا؟', 'For what?'), ('متى تعمل؟', 'When does it run?')],
                cap=('لا تحتاج غالبًا إلى استدعاء الـ Skill بالاسم: Claude يختارها حسب طلبك.', 'You rarely call a skill by name: Claude picks it from your request.')),
              q=Q('ما الخيار الذي يجب تفعيله كي تعمل الـ Skills؟', ['Create and edit files', 'Dark mode', 'Incognito'], 0)),
        ])

# ---------------------------------------------------------------- 1.6 connectors, research, other surfaces
l16 = L('cl-1-6', 'Connectors, Research and other ways to work', 'الموصلات والبحث المعمّق وطرق أخرى للعمل', 40, U + 'connecting-your-tools',
        ['ما هي الموصلات (Connectors) وعلاقتها بـ MCP', 'متى تستخدم Research بدل البحث العادي', 'واجهات أخرى: Claude Code وClaude Tag وClaude in Chrome وMicrosoft 365'],
        ['الموصل يجعل Claude يقرأ أدواتك ويتصرّف فيها بإذنك', 'بروتوكول MCP مثل منفذ USB-C للذكاء الاصطناعي', 'نوعان: موصلات ويب، وإضافات سطح المكتب',
         'البحث المعمّق (Research): خطوات متعددة مع مصادر، ويستغرق دقائق', 'لكل مكان عمل نسخة من Claude: الطرفية، Slack، المتصفح، Office'],
        [
            S('c1', ('الموصلات (Connectors)', 'Connectors'), [
                'معظم عملك خارج المحادثة: جدول الأرقام، وسلسلة البريد، ومتتبّع المهام. الموصل يجعل Claude يصل إليها مباشرة.',
                lst('ما الذي يضيفه الموصل؟',
                    ('القراءة', 'يبحث في ملفاتك ويقرأ المستندات ويحلّل البيانات.'),
                    ('الأفعال', 'ينشئ ويحدّث وينفّذ في التطبيق، حسب ما يسمح به الموصل وصلاحياتك.')),
                lst('نوعان:',
                    ('موصلات الويب', 'خدمات سحابية: Google Drive وNotion وSlack وAsana وغيرها.'),
                    ('إضافات سطح المكتب', 'تعمل على جهازك عبر تطبيق Claude: ملفات وتطبيقات محلية.')),
                'خلفها جميعًا معيار مفتوح اسمه MCP. يشبّهه المقرر بمنفذ USB-C: منفذ واحد يتصل بكل شيء.',
            ], fig=routes([
                (('موصل ويب', 'Web connector'), None, [N('Claude', ic='sparkle'), N('MCP', tone='hi'), N(('خدمة سحابية', 'A cloud service'), ('Drive · Notion · Slack', 'Drive · Notion · Slack'), ic='cloud')]),
                (('إضافة سطح المكتب', 'Desktop extension'), None, [N('Claude', ic='sparkle'), N('MCP', tone='hi'), N(('ملفات وتطبيقات جهازك', 'Files and apps on your computer'), ic='laptop')]),
            ], cap=('عملك على الإنترنت = موصل ويب. عملك على جهازك = إضافة سطح المكتب.', 'Work online: web connector. Work on your machine: desktop extension.')),
              warn='الموصل يفتح لـ Claude بيانات حقيقية. امنحه أقل صلاحية تحتاجها المهمة، ويمكنك فصله في أي وقت.',
              q=Q('ملفاتك على جهازك، لا على الإنترنت. أي نوع موصل تحتاج؟', ['موصل ويب', 'إضافة سطح المكتب', 'لا يمكن ذلك'], 1)),
            S('c2', ('البحث المعمّق (Research)', 'Research for deep dives'), [
                'Research يحوّل Claude من مساعد يجيب إلى باحث منهجي.',
                lst('كيف يعمل؟',
                    ('وكيل يبحث', 'يجري بحثًا بعد بحث، وكل بحث يبني على ما قبله.'),
                    ('يخطّط أولًا', 'يعمل مع Thinking: يقسّم سؤالك الكبير إلى أجزاء.'),
                    ('مصادر قابلة للتحقق', 'كل معلومة مع مصدرها.'),
                    ('يستغرق وقتًا', 'دقائق أو أكثر، وقد يمرّ على مئات المصادر.')),
                'متاح في الخطط المدفوعة فقط.',
            ], fig=compare([
                {'h': ('web search', 'Web search'), 'ic': 'search', 'rows': [('معلومة سريعة محددة', 'A quick specific fact'), ('بحث أو بحثان', 'One or two lookups'), ('ثوانٍ', 'Seconds'), ('سعر سهم اليوم، عنوان شركة', 'Today\'s stock price')]},
                {'h': ('Research', 'Research'), 'ic': 'globe', 'tone': 'hi', 'rows': [('تقرير شامل من مصادر كثيرة', 'A full multi-source report'), ('بحوث متتالية تبني على بعضها', 'Chained searches'), ('دقائق أو أكثر', 'Minutes or more'), ('تحليل منافسين، تخطيط إطلاق منتج', 'Competitor analysis, launch planning')]},
            ], keys=[('متى؟', 'When?'), ('كيف يبحث؟', 'How?'), ('الوقت', 'Time'), ('مثال', 'Example')]),
              q=Q('تريد مقارنة خمسة موردين بتقرير فيه مصادر. ماذا تستخدم؟', ['web search', 'Research', 'Artifact فارغ'], 1)),
            S('c3', ('طرق أخرى للعمل مع Claude', 'Other ways to work'), [
                'Claude ذكاء واحد، وclaude.ai طريقة واحدة فقط للوصول إليه.',
                lst('أماكن أخرى يعمل فيها:',
                    ('Claude Code', 'في الطرفية والمحرر والمتصفح: يفهم الكود وينفّذ الأوامر.'),
                    ('Claude Tag', 'داخل Slack: اذكره في أي سلسلة رسائل.'),
                    ('Claude Design', 'من وصف أو رسم إلى نموذج واجهة يعمل.'),
                    ('Claude for Microsoft 365', 'داخل Word وExcel وPowerPoint وOutlook.'),
                    ('Claude in Chrome', 'يقرأ صفحات الويب وينقر فيها، للأدوات التي ليس لها موصل.')),
            ], fig=matrix([('أين يعمل؟', 'Where?'), ('مثال', 'Example')], [
                ('Claude Code', [('الطرفية والمحرر', 'Terminal and IDE'), ('أصلح هذا الخطأ وشغّل الاختبارات', 'Fix this bug, run tests')]),
                ('Claude Tag', [('Slack', 'Slack'), ('لخّص هذه السلسلة', 'Summarise this thread')]),
                ('Claude Design', [('المحادثة وتبويب Artifacts', 'Chat and Artifacts'), ('صفحة هبوط من رسم', 'A landing page from a sketch')]),
                ('Microsoft 365', [('Word · Excel · PowerPoint · Outlook', 'Word · Excel · PowerPoint · Outlook'), ('أصلح خطأ #REF! في الجدول', 'Fix the #REF! error')]),
                ('Claude in Chrome', [('المتصفح', 'The browser'), ('اسحب الأرقام من لوحة داخلية', 'Pull numbers from an internal dashboard')], 'hi'),
            ], corner=('الأداة', 'Surface'), cap=('اختر المكان الذي يوجد فيه عملك أصلًا.', 'Pick the place where the work already lives.')),
              q=Q('نظام داخلي في شركتك ليس له API ولا موصل، ويعمل في المتصفح. ما الأنسب؟', ['Claude in Chrome', 'Claude Slides', 'Project'], 0)),
        ])

SECTION = SEC('cs1', 'Meet Claude (Claude 101)', 'مدخل إلى Claude',
              'من مقرر Claude 101: ما هو Claude، وكيف تكتب له، وأين تعمل معه، وكيف تبني مشاريع ونواتج وتربط أدواتك.',
              [l11, l12, l13, l14, l15, l16], [
                  ('ما الأجزاء الثلاثة للطلب الجيد في Claude 101؟', ['هيّئ الموقف، حدّد المهمة، اذكر القواعد', 'التحية، السؤال، الشكر', 'النموذج، الحرارة، الطول'], 0, 'هذا تقسيم المقرر الرسمي لكل طلب.'),
                  ('ما الذي يحفظه الـ Project ويطبّقه على كل محادثة داخله؟', ['المعرفة والتعليمات', 'كلمة المرور', 'سجل المتصفح'], 0, 'معرفة المشروع وتعليماته تؤخذ في الحسبان في كل محادثة.'),
                  ('بماذا يشبّه المقرر بروتوكول MCP؟', ['منفذ USB-C', 'قرص صلب', 'لوحة مفاتيح'], 0, 'منفذ واحد قياسي يتصل بأدوات كثيرة.'),
                  ('متى تفضّل web search على Research؟', ['لتقرير شامل', 'لمعلومة سريعة محددة', 'لتحليل المنافسين'], 1, 'Research للعمق، والبحث العادي للمعلومة السريعة.'),
                  ('جاءك رد واثق بمعلومة خاطئة. ما الصواب؟', ['تصدّقه لأنه واثق', 'تتحقق بنفسك وتطلب المصادر', 'تغلق التطبيق'], 1, 'الثقة في الأسلوب لا تعني صحة المعلومة.'),
              ])
