/* Client simulator for the GIS Lab: real-style requests from clients of a Solution Engineer.
   Each client sends a request in plain words (never SQL). The learner answers with a query on the live map and
   presses "Send to client". The answer is checked on the DATA (lib/gis.js checkTask), the client replies like a
   client would (happy, or exactly what is missing / extra), and Darwish reviews it like a manager.
   Follow-ups arrive one after another, like a real thread. */
import { query, checkTask, fmt, isGeom } from './gis.js'

export const CLIENTS = [
  {
    id: 'edu', icon: 'briefcase', tone: 'sky',
    org: { ar: 'إدارة التعليم في البلدية', en: 'Municipal Education Office' },
    who: { ar: 'م. ليلى · مخططة المدارس', en: 'Eng. Layla · School planner' },
    steps: [
      { id: 's1', ask: { ar: 'نخطط لحملة توعية مرورية في حي Wadi. أرسل لي المدارس الواقعة داخل الحي، مع عدد طلاب كل مدرسة.', en: 'We are planning a road-safety campaign in Wadi. Send me the schools inside the district, with each school’s students.' },
        answer: "SELECT s.name, s.students FROM schools s, districts d WHERE d.name = 'Wadi' AND ST_Within(s.geom, d.geom)",
        hint: { ar: 'اربط جدول schools بجدول districts، واستخدم ST_Within مع شرط على اسم الحي.', en: 'Join schools with districts, use ST_Within and filter on the district name.' },
        thanks: { ar: 'ممتاز، هذه هي القائمة التي احتجتها بالضبط.', en: 'Perfect, exactly the list I needed.' } },
      { id: 's2', ask: { ar: 'الميزانية تكفي المدارس الكبيرة فقط: التي يزيد طلابها على 350 في حي Wadi. أيّها؟', en: 'The budget only covers big schools: more than 350 students in Wadi. Which ones?' },
        answer: "SELECT s.name FROM schools s, districts d WHERE d.name = 'Wadi' AND ST_Within(s.geom, d.geom) AND s.students > 350",
        hint: { ar: 'استعلامك السابق نفسه، مع شرط إضافي على students.', en: 'Your previous query, plus one more condition on students.' },
        thanks: { ar: 'واضح. مدرسة واحدة فقط، سنبدأ بها.', en: 'Clear. Just one school, we start there.' } },
      { id: 's3', ask: { ar: 'سؤال أخير للمجلس البلدي: كم مدرسة في كل حي من أحياء المدينة؟', en: 'One last question for the council: how many schools are in each district?' },
        answer: "SELECT d.name, count(*) FROM districts d, schools s WHERE ST_Within(s.geom, d.geom) GROUP BY d.name",
        hint: { ar: 'اربط الجدولين بـ ST_Within، ثم استخدم count(*) مع GROUP BY على اسم الحي.', en: 'Join with ST_Within, then count(*) with GROUP BY on the district name.' },
        thanks: { ar: 'شكرًا جزيلًا، سأعرض هذا الجدول في الاجتماع.', en: 'Thank you, I will present this table at the meeting.' } },
    ],
  },
  {
    id: 'cd', icon: 'shield', tone: 'rose',
    org: { ar: 'الدفاع المدني', en: 'Civil Defence' },
    who: { ar: 'النقيب سامي · التخطيط للطوارئ', en: 'Capt. Sami · Emergency planning' },
    steps: [
      { id: 's1', ask: { ar: 'سنجري تمرين إخلاء. أحتاج المدارس التي تبعد 300 متر أو أقل عن مستشفى Central.', en: 'We are running an evacuation drill. I need the schools within 300 m of Central hospital.' },
        answer: "SELECT s.name FROM schools s, hospitals h WHERE h.name = 'Central' AND ST_DWithin(s.geom, h.geom, 300)",
        hint: { ar: 'ST_DWithin(a, b, 300) تعني «على بعد 300 متر أو أقل».', en: 'ST_DWithin(a, b, 300) means "within 300 metres".' },
        thanks: { ar: 'ممتاز، ثلاث مدارس. سنوزّع الفرق عليها.', en: 'Great, three schools. We will assign teams to them.' } },
      { id: 's2', ask: { ar: 'ارسم لي على الخريطة نطاق 300 متر حول كل مستشفى فيه أكثر من 100 سرير، مع اسم المستشفى.', en: 'Draw a 300 m zone around every hospital with more than 100 beds, with its name.' },
        answer: 'SELECT name, ST_Buffer(geom, 300) FROM hospitals WHERE beds > 100',
        hint: { ar: 'ST_Buffer(geom, 300) يرسم دائرة حول النقطة. أضف شرط beds > 100.', en: 'ST_Buffer(geom, 300) draws a circle around the point. Add beds > 100.' },
        thanks: { ar: 'رائع، الخريطة واضحة جدًا للفرق الميدانية.', en: 'Great, the map is very clear for the field teams.' } },
      { id: 's3', ask: { ar: 'ما أقرب مستشفى إلى مدرسة Al Rowad؟ وكم يبعد عنها بالمتر؟', en: 'Which hospital is closest to Al Rowad school, and how far is it in metres?' },
        answer: "SELECT h.name, ST_Distance(h.geom, s.geom) AS d FROM hospitals h, schools s WHERE s.name = 'Al Rowad' ORDER BY d LIMIT 1", ordered: true,
        hint: { ar: 'احسب ST_Distance لكل مستشفى، ثم ORDER BY المسافة و LIMIT 1.', en: 'Compute ST_Distance for every hospital, then ORDER BY distance and LIMIT 1.' },
        thanks: { ar: 'نحو 170 مترًا. ممتاز، هذا يطمئننا.', en: 'About 170 m. Great, that reassures us.' } },
    ],
  },
  {
    id: 'roads', icon: 'path', tone: 'amber',
    org: { ar: 'هيئة الطرق', en: 'Roads Authority' },
    who: { ar: 'م. خالد · عقود الصيانة', en: 'Eng. Khaled · Maintenance contracts' },
    steps: [
      { id: 's1', ask: { ar: 'نجهّز عقد صيانة. أرسل لي طول كل طريق رئيسي (main) بالمتر.', en: 'We are preparing a maintenance contract. Send the length in metres of every main road.' },
        answer: "SELECT name, ST_Length(geom) FROM roads WHERE kind = 'main'",
        hint: { ar: 'ST_Length(geom) يعطي طول الخط. صفِّ على kind.', en: 'ST_Length(geom) gives a line’s length. Filter on kind.' },
        thanks: { ar: 'تمام، الأرقام وصلت. سأحسب التكلفة عليها.', en: 'Got the numbers. I will price the contract on them.' } },
      { id: 's2', ask: { ar: 'دراسة ضوضاء: ما المدارس التي تبعد 100 متر أو أقل عن Ring Road؟', en: 'Noise study: which schools are within 100 m of the Ring Road?' },
        answer: "SELECT s.name FROM schools s, roads r WHERE r.name = 'Ring Road' AND ST_DWithin(s.geom, r.geom, 100)",
        hint: { ar: 'اربط schools بـ roads، وصفِّ على اسم الطريق، واستخدم ST_DWithin بمسافة 100.', en: 'Join schools with roads, filter on the road name, and use ST_DWithin 100.' },
        thanks: { ar: 'مدرستان فقط. سنضع حواجز صوتية أمامهما.', en: 'Only two schools. We will add noise barriers there.' } },
    ],
  },
]
export const client = id => CLIENTS.find(c => c.id === id)

const nameOf = row => row.values.map(v => (isGeom(v) ? null : v)).find(v => typeof v === 'string') ?? fmt(row.values[0])

/** Check a delivery against the client's need. → { ok, missing:[], extra:[], note } */
export function deliver(step, sql) {
  let res; try { res = query(sql) } catch (e) { return { ok: false, error: e.message } }
  const ok = checkTask(step, res)
  if (ok) return { ok, res }
  const ref = query(step.answer)
  const want = ref.rows.map(nameOf), got = res.rows.map(nameOf)
  const missing = want.filter(x => !got.includes(x)), extra = [...new Set(got.filter(x => !want.includes(x)))]
  const sameNames = !missing.length && !extra.length
  return { ok, res, missing, extra, count: [res.rows.length, ref.rows.length], cols: [res.cols.length, ref.cols.length], sameNames }
}

/** What the client writes back when the delivery is not right (no SQL, plain client words). */
export function complaint(r, p) {
  if (r.error) return p({ ar: 'لم يصلني شيء. يبدو أن الاستعلام لم يعمل أصلًا.', en: 'Nothing arrived. It looks like the query did not run.' })
  const L = []
  if (r.missing.length) L.push(p({ ar: `ينقصني: ${r.missing.slice(0, 4).join('، ')}.`, en: `Missing: ${r.missing.slice(0, 4).join(', ')}.` }))
  if (r.extra.length) L.push(p({ ar: `وصلني ما لم أطلبه: ${r.extra.slice(0, 4).join('، ')}.`, en: `I got things I did not ask for: ${r.extra.slice(0, 4).join(', ')}.` }))
  if (!L.length) L.push(r.count[0] !== r.count[1]
    ? p({ ar: `أتوقع ${r.count[1]} صفًا، ووصلني ${r.count[0]}. هل هناك تكرار؟`, en: `I expect ${r.count[1]} rows and got ${r.count[0]}. Any duplicates?` })
    : p({ ar: 'الأسماء صحيحة، لكن الأرقام أو الأعمدة ليست ما طلبته.', en: 'The names are right, but the numbers or columns are not what I asked for.' }))
  return L.join(' ')
}

/** Darwish's manager review of the SQL itself (rules; the AI review goes deeper when available). */
export function review(sql, r, p) {
  const n = []
  if (/select\s+\*/i.test(sql)) n.push(p({ ar: 'تجنّب SELECT * مع العملاء: أرسل الأعمدة التي طلبوها فقط.', en: 'Avoid SELECT * for clients: send only the columns they asked for.' }))
  if (/st_distance\s*\([^)]*\)\s*[<>]=?/i.test(sql)) n.push(p({ ar: 'للبحث «ضمن مسافة» استخدم ST_DWithin: أوضح وأسرع مع الفهارس من ST_Distance < x.', en: 'For "within a distance" prefer ST_DWithin: clearer and index-friendly vs ST_Distance < x.' }))
  if (/\bfrom\s+\w+\s*,\s*\w+\s*(where|$)/i.test(sql)) n.push(p({ ar: 'استخدم أسماء مختصرة للجداول (schools s) ليسهل قراءة الشروط.', en: 'Give tables short aliases (schools s) so conditions read easily.' }))
  if (r && !r.ok && r.res) {
    if (r.cols[0] < r.cols[1]) n.push(p({ ar: `الطلب يحتاج ${r.cols[1]} أعمدة، وأرسلت ${r.cols[0]}. اقرأ الطلب مرة أخرى: ما المعلومة الناقصة؟`, en: `The request needs ${r.cols[1]} columns; you sent ${r.cols[0]}. Re-read it: what info is missing?` }))
    if (r.extra.length && !/st_\w+\s*\(/i.test(sql)) n.push(p({ ar: 'وصلت عناصر زائدة لأن الاستعلام بلا شرط مكاني. فكّر: أي دالة ST_ تحصر النتيجة بالمكان المطلوب؟', en: 'Extra features arrived because there is no spatial condition. Which ST_ function limits the result to the place asked?' }))
  }
  if (r?.ok && !n.length) n.push(p({ ar: 'استعلام نظيف وواضح. هكذا تُسلَّم الطلبات.', en: 'Clean, clear query. That is how requests are delivered.' }))
  return n
}

/** Stars for one request: first delivery right and no hint = 3; one miss or hint = 2; else 1. */
export const stars = ({ misses, hint }) => (misses === 0 && !hint ? 3 : misses + (hint ? 1 : 0) <= 1 ? 2 : 1)
