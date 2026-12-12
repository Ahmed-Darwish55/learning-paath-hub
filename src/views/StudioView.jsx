import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Notice, toast, CopyBtn } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import { LiquidButton, droplets } from '../components/liquid/Liquid.jsx'
import { BOOKMARKLET, parseInput, offlineSection, assemble, slugId } from '../lib/studio.js'
import { aiStatus, generateSection } from '../lib/ai.js'
import { publishCourse, useAccount, deleteCourseCloud } from '../lib/cloud.js'
import { forget } from '../lib/courseStore.js'
import { download } from '../lib/notebook.js'
import { reduce } from '../lib/motion.js'
import AutoImport from '../components/studio/AutoImport.jsx'
import { useImport } from '../lib/importer.js'

const STEPS = [{ ar: 'المصدر', en: 'Source' }, { ar: 'الأقسام', en: 'Sections' }, { ar: 'التوليد', en: 'Generate' }, { ar: 'النشر', en: 'Publish' }]

export default function StudioView({ data, store }) {
  const { p, lang } = useT()
  const acc = useAccount()
  const [step, setStep] = useState(0)
  const [ai, setAi] = useState(null)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [src, setSrc] = useState(null)
  const [pick, setPick] = useState({})
  const [run, setRun] = useState([]) // per section: idle | busy | ok | err
  const [out, setOut] = useState([])
  const [course, setCourse] = useState(null)
  const [drag, setDrag] = useState(false)
  const stage = useRef(), bm = useRef(), abort = useRef()
  useEffect(() => { aiStatus().then(setAi) }, [])
  useEffect(() => { bm.current?.setAttribute('href', BOOKMARKLET) }, [step])
  const first = useRef(true)
  useLayoutEffect(() => { const el = stage.current; if (first.current) { first.current = false; return } if (!el || reduce()) return; gsap.fromTo(el, { opacity: 0, x: (document.dir === 'rtl' ? -1 : 1) * 30, filter: 'blur(8px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out', clearProps: 'filter,transform' }) }, [step])
  const mine = Object.values(store.state.custom || {})
  const imp = useImport()
  const [manual, setManual] = useState(false)

  const read = async () => {
    try {
      const r = await parseInput({ files, text, title, url })
      if (!r.sections.length || !r.sections.some(s => s.lectures.some(l => l.text))) { toast(p({ ar: 'لا يوجد نص للمحاضرات', en: 'No lecture text found' })); return }
      setSrc(r); if (!title && r.course.title) setTitle(r.course.title); if (!url && r.course.url) setUrl(r.course.url)
      setPick(Object.fromEntries(r.sections.map((_, i) => [i, true]))); setStep(1)
    } catch (e) { toast(String(e.message || e)) }
  }
  const generate = async () => {
    const secs = src.sections.filter((_, i) => pick[i])
    setRun(secs.map(() => 'idle')); setOut([]); setStep(2)
    abort.current = new AbortController()
    const res = []
    for (let i = 0; i < secs.length; i++) {
      setRun(r => r.map((x, j) => (j === i ? 'busy' : x)))
      const s = secs[i], lectures = s.lectures.filter(l => l.text)
      let g
      try { g = ai?.ai ? await generateSection({ courseTitle: title, section: s.title, lectures, lang, signal: abort.current.signal }) : await new Promise(r => setTimeout(() => r(offlineSection({ ...s, lectures }, i)), 650)) }
      catch (e) { if (abort.current.signal.aborted) return; g = offlineSection({ ...s, lectures }, i); toast(p({ ar: 'قسم أُنشئ كمسودة دون AI: ', en: 'Section drafted without AI: ' }) + s.title) }
      if (typeof g.title === 'string') g.title = { ar: g.title, en: g.title }
      res.push(g); setOut([...res])
      setRun(r => r.map((x, j) => (j === i ? 'ok' : x)))
    }
    const c = assemble({ id: slugId(title), title: title || 'Course', url, sections: res, draft: !ai?.ai })
    setCourse(c); setTimeout(() => setStep(3), 500)
  }
  const openInHub = () => { store.saveCustom(course); toast(p({ ar: 'أُضيف الكورس إلى المنصة', en: 'Course added to the hub' })); setTimeout(() => { location.hash = '#course-' + course.id }, 400) }
  const share = async () => { store.saveCustom(course); const r = await publishCourse(course); toast(r.ok ? p({ ar: 'يستطيع الفريق رؤيته الآن', en: 'Shared with your team' }) : r.error) }
  const lessonsN = course ? course.sections.reduce((a, s) => a + s.lessons.length, 0) : 0
  const quizN = course ? course.sections.reduce((a, s) => a + s.quiz.length, 0) : 0

  return <Reveal className="view">
    <FeatureHero art="studio" icon="sparkle" eyebrow={p({ ar: 'مولّد الكورسات', en: 'Course Studio' })} badge={ai == null ? '…' : ai.ai ? 'AI' : p({ ar: 'مسودة', en: 'Draft' })}
      title={p({ ar: 'من Udemy إلى كورس كامل في المنصة، تلقائيًا', en: 'From Udemy to a full hub course, by itself' })}
      lead={p({ ar: 'اختر كورسًا من حسابك. تقرأ المنصة كل محاضرة وتكتب درسًا بمحطات وأسئلة، وأنت ترى كل ما يحدث.', en: 'Pick a course from your account. The hub reads every lecture and writes a lesson with stops and checks, live.' })} />

    <AutoImport store={store} />

    {!imp.job && <details className="card st-manual" open={manual || step > 0} onToggle={e => setManual(e.currentTarget.open)}>
    <summary><Icon name="file" size={18} /><b>{p({ ar: 'طرق أخرى (يدوية): ملف captions أو نص', en: 'Other ways (manual): a captions file or text' })}</b><Icon name="chevron" size={16} className="st-manual-chev" /></summary>
    <ol className="st-steps" aria-label="steps">{STEPS.map((s, i) => <li key={i} className={i < step ? 'done' : i === step ? 'cur' : ''}><span className="st-n">{i < step ? <Icon name="check" size={14} /> : i + 1}</span>{p(s)}</li>)}</ol>

    <div ref={stage}>
      {step === 0 && <section className="card st-card">
        <div className="grid2">
          <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'اسم الكورس', en: 'Course title' })}</b><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Docker for the Absolute Beginner" dir="auto" /></label>
          <label className="stack" style={{ gap: 4 }}><b>{p({ ar: 'رابط الكورس', en: 'Course link' })}</b><input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.udemy.com/course/…" dir="ltr" /></label>
        </div>
        <div className="st-ways">
          <div className="st-way">
            <span className="st-way-n">1</span>
            <b>{p({ ar: 'اجلب النص من Udemy بضغطة', en: 'Grab the text from Udemy in one click' })}</b>
            <ul className="st-howto">
              <li>{p({ ar: 'اسحب هذا الزر إلى شريط الـ bookmarks.', en: 'Drag this button to your bookmarks bar.' })}</li>
              <li>{p({ ar: 'افتح الكورس على Udemy وأنت مسجّل الدخول.', en: 'Open the course on Udemy while signed in.' })}</li>
              <li>{p({ ar: 'اضغط على الـ bookmark. سيُنزَّل ملف JSON.', en: 'Click the bookmark. A JSON file downloads.' })}</li>
              <li>{p({ ar: 'أفلت الملف في المربع المجاور.', en: 'Drop that file in the box next to it.' })}</li>
            </ul>
            <a ref={bm} className="st-bm" onClick={e => { e.preventDefault(); toast(p({ ar: 'اسحبه إلى شريط الـ bookmarks', en: 'Drag it to the bookmarks bar' })) }} draggable><Icon name="sparkle" size={16} accent="none" />Hub · Grab captions</a>
            <span className="muted st-note">{p({ ar: 'يقرأ الـ captions من حسابك أنت فقط، ولا يرفع أي شيء إلى أي مكان.', en: 'Reads captions from your own account only; uploads nothing.' })}</span>
          </div>
          <label className={'st-drop' + (drag ? ' on' : '') + (files.length ? ' has' : '')} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); setFiles([...e.dataTransfer.files]) }}>
            <input type="file" multiple accept=".json,.vtt,.srt,.txt" onChange={e => setFiles([...e.target.files])} hidden />
            <span className="st-drop-ic"><Icon name="download" size={30} /></span>
            <b>{files.length ? files.map(f => f.name).join('، ').slice(0, 80) : p({ ar: 'أفلت الملف هنا', en: 'Drop the file here' })}</b>
            <small className="muted">.json · .vtt · .srt · .txt</small>
          </label>
        </div>
        <details className="st-paste"><summary>{p({ ar: 'أو الصق النص يدويًا', en: 'Or paste the text yourself' })}</summary>
          <p className="muted">{p({ ar: 'اكتب # قبل اسم القسم و ## قبل اسم كل محاضرة.', en: 'Use # before a section title and ## before each lecture title.' })}</p>
          <textarea rows={8} value={text} onChange={e => setText(e.target.value)} dir="ltr" placeholder={'# Section 1: Introduction\n## What is Docker?\nIn this lecture we…'} />
        </details>
        <div className="row"><LiquidButton color="lime" icon="chevron" label={p({ ar: 'تابع', en: 'Continue' })} disabled={!files.length && !text.trim()} onAction={read} revert={900} /></div>
      </section>}

      {step === 1 && src && <section className="card st-card">
        <div className="sec-h"><h2 className="h2">{p({ ar: 'اختر الأقسام', en: 'Pick the sections' })}</h2><span className="muted">{p({ ar: 'مثل "الأقسام 1–4" في المسار', en: 'e.g. “sections 1–4” in your path' })}</span></div>
        <div className="st-secs">
          {src.sections.map((s, i) => { const n = s.lectures.filter(l => l.text).length; return <label key={i} className={'st-sec' + (pick[i] ? ' on' : '')}>
            <input type="checkbox" checked={!!pick[i]} onChange={() => setPick(o => ({ ...o, [i]: !o[i] }))} />
            <span className="st-sec-n num">{i + 1}</span>
            <span className="stack" style={{ gap: 0, minWidth: 0 }}><b dir="auto">{s.title}</b><small className="muted">{s.lectures.length} {p({ ar: 'محاضرة', en: 'lectures' })} · {n} {p({ ar: 'لها نص', en: 'with text' })}</small></span>
          </label> })}
        </div>
        {!ai?.ai && <Notice id="studio-noai" kind="warn" title={p({ ar: 'الـ AI غير متصل', en: 'AI is not connected' })}>{p({ ar: 'سنُخرج مسودة بسيطة من النص، دون ترجمة أو أسئلة. عند إضافة مفتاح Claude على Vercel ستخرج ملخصات كاملة بالعربية الفصحى.', en: 'You will get a simple draft without translation or quizzes. Add the Claude key on Vercel for full summaries.' })}</Notice>}
        <div className="row"><button type="button" className="btn ghost" onClick={() => setStep(0)}>{p({ ar: 'رجوع', en: 'Back' })}</button>
          <LiquidButton color="lime" icon="sparkle" label={p({ ar: `أنشئ ${Object.values(pick).filter(Boolean).length} أقسام`, en: `Generate ${Object.values(pick).filter(Boolean).length} sections` })} disabled={!Object.values(pick).some(Boolean)} onAction={generate} /></div>
      </section>}

      {step === 2 && <section className="card st-card">
        <h2 className="h2">{p({ ar: 'جارٍ كتابة الملخصات…', en: 'Writing the notes…' })}</h2>
        <div className="st-pipe">
          {src.sections.filter((_, i) => pick[i]).map((s, i) => <div key={i} className={'st-job ' + (run[i] || 'idle')}>
            <span className="st-job-ic">{run[i] === 'ok' ? <Icon name="check" size={16} /> : run[i] === 'busy' ? <i className="st-spin" /> : <b className="num">{i + 1}</b>}</span>
            <span className="stack" style={{ gap: 0, minWidth: 0, flex: 1 }}><b dir="auto">{s.title}</b><small className="muted">{run[i] === 'ok' && out[i] ? `${out[i].lessons.length} ${p({ ar: 'دروس', en: 'lessons' })} · ${out[i].quiz.length} ${p({ ar: 'أسئلة', en: 'questions' })}` : run[i] === 'busy' ? p({ ar: 'قيد العمل…', en: 'Working…' }) : p({ ar: 'بالانتظار', en: 'Waiting' })}</small></span>
            <i className="st-job-bar" />
          </div>)}
        </div>
        <button type="button" className="btn ghost sm" onClick={() => { abort.current?.abort(); setStep(1) }}>{p({ ar: 'إلغاء', en: 'Cancel' })}</button>
      </section>}

      {step === 3 && course && <section className="card st-card">
        <div className="st-result">
          <span className="st-res-ic" ref={el => el && droplets(el, '#c6f24d', 4)}><Icon name="check" size={30} /></span>
          <span className="stack" style={{ gap: 2 }}><h2 className="h2" dir="auto">{p(course.title)}</h2><span className="muted">{course.sections.length} {p({ ar: 'أقسام', en: 'sections' })} · {lessonsN} {p({ ar: 'درس', en: 'lessons' })} · {quizN} {p({ ar: 'سؤال', en: 'questions' })}</span></span>
          {course.draft && <span className="chip gold">{p({ ar: 'مسودة', en: 'Draft' })}</span>}
        </div>
        <div className="st-preview">
          {course.sections.map(s => <details key={s.id} className="st-pv-sec" open={s.id === 's1'}><summary><b dir="auto">{p(s.title)}</b><span className="chip sm">{s.lessons.length}</span></summary>
            {s.lessons.map(l => <div key={l.id} className="st-pv-l"><b dir="auto">{p({ ar: l.ar, en: l.title })}</b><ul>{(p(l.summary) || []).slice(0, 3).map((x, k) => <li key={k} dir="auto">{typeof x === 'string' ? x : x.lead}</li>)}</ul>{l.cmds?.length > 0 && <div className="row" style={{ gap: 6 }}>{l.cmds.slice(0, 4).map(c => <code key={c.c} className="c" dir="ltr">{c.c}</code>)}</div>}</div>)}
          </details>)}
        </div>
        <div className="row">
          <LiquidButton color="lime" icon="play" label={p({ ar: 'افتحه في المنصة', en: 'Open in the hub' })} onAction={openInHub} />
          {acc.user && <LiquidButton color="info" icon="group" label={p({ ar: 'شاركه مع الفريق', en: 'Share with the team' })} onAction={share} revert={1400} />}
          <button type="button" className="btn ghost" onClick={() => download(course.id + '.json', JSON.stringify(course, null, 1), 'application/json')}><Icon name="download" size={16} />JSON</button>
          <button type="button" className="btn ghost" onClick={() => { setStep(0); setFiles([]); setText(''); setCourse(null) }}>{p({ ar: 'كورس آخر', en: 'Another course' })}</button>
        </div>
        <p className="muted">{p({ ar: 'كي يصبح رسميًا للجميع: نزّل الـ JSON وضعه في public/data/courses وأضفه إلى hub.json.', en: 'To make it official for everyone: put the JSON in public/data/courses and list it in hub.json.' })}</p>
      </section>}
    </div>
    </details>}

    {mine.length > 0 && <section className="card">
      <h2 className="h2">{p({ ar: 'كورساتك المُنشأة', en: 'Your generated courses' })}</h2>
      <div className="st-mine">{mine.map(c => <div key={c.id} className="st-mine-row"><span className="lab-ic tone-violet"><Icon name="sparkle" size={18} /></span><a href={'#course-' + c.id} className="stack" style={{ gap: 0, flex: 1, minWidth: 0 }}><b dir="auto">{p(c.title)}</b><small className="muted">{c.stub ? p(c.scope || { ar: '', en: '' }) : `${c.sections?.length || 0} ${p({ ar: 'أقسام', en: 'sections' })}`}{c.draft ? ' · ' + p({ ar: 'مسودة', en: 'draft' }) : ''}</small></a>
        <LiquidButton size="sm" color="danger" icon="close" hold={800} label={p({ ar: 'حذف', en: 'Delete' })} onAction={() => { store.delCustom(c.id); if (c.stub) { forget(c.id); deleteCourseCloud(c.id) } }} /></div>)}</div>
    </section>}
  </Reveal>
}
