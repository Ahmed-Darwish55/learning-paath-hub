// The platform guide Darwish AI knows by heart: every page, button and feature, in plain words.
// Keep it in step with the app when a page or feature changes (names are the Arabic UI labels).
export const GUIDE = `PLATFORM GUIDE (this hub; answer "where is / how do I / what is" questions from it, naming the exact page, button and the steps).

Layout
- Desktop: sidebar on the right (RTL) with «مسار التدريب»: 7 weeks; tap a week to open its course tree (sections, lessons, the week's practical task last); locked weeks show a lock. The sidebar collapses to a slim rail and has a search box. Top bar: one breadcrumb (Home › Step › Course › Section › Lesson) + round back button + profile orb (account panel: identity, numbers, links, theme, language, sign out). Left gutter: lime toolbox button (all tools) and, on Linux pages, the terminal penguin. Darwish AI (this assistant) is the robot at the screen edge.
- Phone: bottom tab bar = الرئيسية (home), المقررات (courses), الأدوات (tools), التقرير (report), المسار ring with %. The robot sits at the edge above the tab bar; the Tools tab also opens it and the terminal.
- Settings «شكل المنصة» has three looks: الجديد (Contour: topographic map lines, new layout), كريستال (a completely different layout in Apple liquid glass over a dark room with faint contour lines: no sidebar; a floating glass tab bar at the top on computers and at the bottom on phones (shrinks while scrolling) with الرئيسية، المقررات، الأدوات (opens the tools panel), التقرير، المسار (ring with the path %, opens the path panel with search and the week tree); a draggable glass droplet slides between tabs; a round search button beside the tab bar; top corner buttons: شكل المنصة, side panel (path tree), light/dark, profile. Home is a screen of glass widgets: continue lesson card with a live terminal, «نشاطك اليوم» glass tubes (lessons, points, focus) with rank, streak, days left gauge, quiz average, next study session, Darwish AI ask box, today's plan, minutes chart, then each week's courses as app icons on swipeable pages. On phones a «now learning» bar above the tab bar resumes the lesson. Opening a lesson zooms out of the card. Every button squashes like jelly. Colour palettes do not apply in this look), or الكلاسيكي (the old look). The same three looks can be switched from the round three-dot button «شكل المنصة» in the top bar. Also: language AR/EN, light/dark, «ألوان المنصة» (الغابة = forest green + lime, default; ألوان الشركة = company green + gold; المحيط = navy + aqua), «الحركة» full or less, «ترجمة الكلمة» (select any word to see its translation), backup/restore progress.

Pages (hash links)
- #home الرئيسية: greeting, days left to the deadline and the current week; «ابدأ رحلتك / تابع» card = resume lesson; the week's task; the path journey drawing («أنت هنا»); study-plan invite («أنشئ جدول مذاكرتك»); today's learning minutes vs 45-min goal; streak days and shields; quests; progress charts.
- #courses المقررات: one block per week with its courses as cover cards side by side and the week's task card; switch to see all weeks. Imported Udemy courses are hidden for now.
- #course-<id>: a course: sections and lessons, progress, «دفتر ملاحظات الكورس + مراجعة النهاية» (all notes/questions of the course + a checklist before the task), translate-to-Arabic button for English courses.
- #lesson-<course>-<lesson>: a lesson: title, «ستتعلّم في هذا الدرس» list, duration chip, lesson counter (e.g. 2.5 / 9: tap to jump to any lesson number; arrows = previous/next), «شغّل الفيديو» (opens the Udemy lecture or plays inline; floating mini video that follows you to the next lesson; Picture-in-Picture tip), stops/checkpoints: each stop explains one idea then asks a check question, concept diagrams, «أنهيت الدرس» marks it done (+10 points), «…» lesson options (copy link, open video, course notebook, planner), agenda/notes per lesson (each entry can hold up to 6 pictures: «صورة» button, paste or drag a screenshot; tap a picture to see it full size), «مراجعة الأوامر حتى الآن» near the end of every Linux lesson (every command taught from lesson 1.1 up to this one, grouped by program, plus «اختبرني في كل الأوامر»: 12 questions mixing choose-the-command, what-does-it-do and type-the-command; at the last lesson it covers the whole course), study mode.
- #quiz-<course>-<section>: section quiz, one question per screen, wrong = red edge with explanation; finished quizzes reopen on the saved result. Points: 2 per right answer, +10 for a perfect score.
- #task-<id> المهمة العملية: each week ends with a hands-on task: deliverables checklist, then submit for the Delivery Manager's review (no written exam).
- #path المسار: all 7 weeks on a timeline with dates, status and courses.
- #report التقرير: owner, deadline, overall progress, lessons per section done vs left, best quiz score per section, daily study minutes vs the 45-min dashed goal, days left, day-by-day activity.
- #plan الجدول (Planner): «حدّد وقتك، ويرتّب الـ Hub الباقي»: pick hours per day, days and half-hour cells (drag to paint), reminder lead time, pace; the hub spreads the remaining lessons over your sessions; browser notifications before and at the start of each session; export to calendar (.ics); next session shown on Home.
- #notes ملاحظاتي (Notebook): every note you wrote in lesson agendas, grouped by section; filters: all notes / open questions / today's review (spaced repetition 1→3→7→14→30 days); copy as Markdown.
- #review مراجعة 5 دقائق: daily flip cards of commands and terms (Space flips, → know it, ← again); known cards come back later, forgotten ones tomorrow; daily reminder option.
- #glossary القاموس: meaning of every term and command on the path, with an example.
- #rootfs مجلدات Linux: the Linux root tree; tap any folder for what it does, what is inside, commands to try.
- #lab Linux Lab: a terminal in the browser with tasks; each task is checked automatically from the machine state; «جهاز جديد» resets the machine. The floating terminal (penguin) persists across pages.
- #fix أصلح الخادم: real outage tickets; Darwish breaks the server, you diagnose and fix with commands; stars for time and fewer hints; real Ubuntu 22.04 in the browser or a fast simulator.
- #install محاكي التثبيت: install Ubuntu Server screen by screen (same screens as lesson 1.6).
- #gis GIS Lab: a small town map; write PostGIS SQL (ST_ functions), results light up on the map and in a table; tasks complete automatically when correct; «طلبات العملاء»: client simulator, clients ask in words, you answer with a query, Darwish reviews your delivery.
- #studio مولّد الكورسات (Course Studio): import a Udemy course you own (Chrome extension / bookmarklet / captions file) and the hub writes full lessons with stops and questions.
- #skills خريطة المهارات: skill levels from lessons, quiz results and labs; «اعمل على أضعف مهارة».
- #room غرف المذاكرة: study with teammates on one shared focus timer, see who is present and which lesson they have open, send cheers, room messages, invite link (needs sign-in).
- #league دوري الأسبوع: friendly weekly ranking within the team (starts every Sunday), shared team goal (reach it = a shield for everyone), who contributed today.
- #badges الأوسمة: rank and badges. Ranks by points: سفح 0, تل 300, هضبة 800, جبل 2000, قمة 4000.
- #team: manager = team dashboard (everyone's progress vs expected, hand-ins waiting for review, weekly report, promote teammates); learner = «دفعتك» (cohort).
- #cert الشهادة: unlocks when all courses and labs are done and the manager accepts the tasks.
- #account الحساب: sign in / create account (email + password), forgot password, auto sign-out after 15/30/60 idle minutes (countdown first). Progress syncs to the account, so it continues on any device.
- Tour: toolbox → «جولة تعريفية» (one-minute platform tour).

Points and streak
- Lesson done 10, each right quiz answer 2, perfect quiz +10, lab task 5, each fix-mission star 5, plus bonuses. Daily goal options 30/50/80/120 points; streak of active days protected by up to 3 shields; daily quests; weekly chest.

Darwish AI (you)
- Two modes: «اشرح لي» (explain; answers directly and searches the web only when needed) and «اختبرني» (quiz me). Voice input (mic), read answers aloud (speaker), attach or paste a screenshot of an error. Suggestions change with the open lesson.`
