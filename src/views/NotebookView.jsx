/* Notebook — every agenda entry of a course (or all courses) in one place:
 * 3D book hero, spaced-review flash cards, a course-end review checklist, grouped entries, export/print. */
import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { Reveal, Count, Rich, toast } from '../components/ui.jsx'
import Seg from '../components/Seg.jsx'
import { LiquidButton, LiquidSearch, droplets } from '../components/liquid/Liquid.jsx'
import { Entry } from '../components/Agenda.jsx'
import { KINDS, kindOf, courseBook, flatAll, flatCourse, stats, dueList, remembered, again, courseReview, toMarkdown, download } from '../lib/notebook.js'
import { doneKey } from '../lib/progress.js'

function Book3D({ title, sub }) {
  const ref = useRef(), wrap = useRef()
  useEffect(() => {
    const b = ref.current, w = wrap.current; if (!b || !w || reduce()) return
    const base = document.dir === 'rtl' ? 28 : -28
    gsap.fromTo(b, { rotateY: base * 3, rotateX: 30, y: 40, opacity: 0 }, { rotateY: base, rotateX: 10, y: 0, opacity: 1, duration: 1.4, ease: 'elastic.out(1, 0.6)' })
    const ry = gsap.quickTo(b, 'rotateY', { duration: 0.8, ease: 'power3.out' }), rx = gsap.quickTo(b, 'rotateX', { duration: 0.8, ease: 'power3.out' })
    const move = e => { const r = w.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; ry(base + x * 40); rx(10 - y * 24) }
    const leave = () => { ry(base); rx(10) }
    const host = w.closest('.nb-hero') || w
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave)
    const idle = gsap.to(b, { y: -8, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.4 })
    return () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); idle.kill() }
  }, [])
  return <div className="nb-book-wrap" ref={wrap} aria-hidden>
    <div className="nb-book" ref={ref}>
      <div className="nb-face nb-front"><span className="nb-ic"><Icon name="lesson" size={34} accent="none" /></span><span className="nb-lbl">{title}<small>{sub}</small></span></div>
      <div className="nb-face nb-back" /><div className="nb-spine" /><div className="nb-pages" />
    </div>
    <div className="nb-shadow" />
  </div>
}

function FlashCard({ item, onGrade }) {
  const { p } = useT()
  const [flip, setFlip] = useState(false)
  const ref = useRef()
  const kd = kindOf(item.e.k)
  const grade = (ok, ev) => {
    ev.stopPropagation()
    const el = ref.current
    if (ok) droplets(ev.currentTarget, '#22c37a', 4)
    if (!el || reduce()) { onGrade(ok); return }
    gsap.to(el, { x: (ok ? 1 : -1) * 60 * (document.dir === 'rtl' ? -1 : 1), rotate: ok ? 6 : -6, opacity: 0, scale: 0.9, duration: 0.45, ease: 'back.in(1.6)', onComplete: () => onGrade(ok) })
  }
  return <div ref={ref} className={'fc' + (flip ? ' flip' : '')} role="button" tabIndex={0} aria-label={p({ ar: 'اقلب البطاقة', en: 'Flip card' })} onClick={() => setFlip(f => !f)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlip(f => !f) } }}>
    <div className="fc-face front">
      <span className="from"><Icon name={kd.icon} size={14} /> {p({ ar: kd.ar, en: kd.en })} · {p(item.c.title)}</span>
      <div className="q">{p({ ar: item.l.ar, en: item.l.title })}</div>
      <span className="fc-tap"><Icon name="undo" size={14} />{p({ ar: 'تذكّر ما كتبته هنا… ثم اقلب البطاقة', en: 'Recall what you wrote… then flip' })}</span>
    </div>
    <div className="fc-face back">
      <span className="from">{p({ ar: 'ملاحظتك', en: 'Your note' })}</span>
      <div className="q"><Rich text={item.e.text} /></div>
      <div className="row">
        <button type="button" className="btn sm ok" onClick={e => grade(true, e)}><Icon name="check" size={16} />{p({ ar: 'أتذكّرها', en: 'Remembered' })}</button>
        <button type="button" className="btn sm ghost" onClick={e => grade(false, e)}><Icon name="undo" size={16} />{p({ ar: 'أحتاج إلى مراجعتها مجددًا', en: 'Again' })}</button>
      </div>
    </div>
  </div>
}

export default function NotebookView({ data, store, route }) {
  const { p, t, lang } = useT()
  const st = store.state
  const ready = Object.values(data.courses).filter(c => c.sections?.length)
  const [cid, setCid] = useState(route.course && data.courses[route.course] ? route.course : 'all')
  const [kf, setKf] = useState('all')
  const [q, setQ] = useState('')
  const course = cid === 'all' ? null : data.courses[cid]
  const flat = useMemo(() => (course ? flatCourse(course, st) : flatAll(data, st)), [course, st.book])
  const s = stats(flat)
  const due = dueList(flat)
  const rv = course ? courseReview(course, st) : null
  const match = e => (kf === 'all' || e.k === kf) && (!q || e.text.toLowerCase().includes(q.toLowerCase()))
  const books = (course ? [course] : ready).map(c => ({ c, secs: courseBook(c, st).map(x => ({ ...x, lessons: x.lessons.map(y => ({ ...y, entries: y.entries.filter(match) })).filter(y => y.entries.length) })).filter(x => x.lessons.length) })).filter(b => b.secs.length)
  const shownCount = books.reduce((a, b) => a + b.secs.reduce((x, s2) => x + s2.lessons.reduce((y, l) => y + l.entries.length, 0), 0), 0)
  const changeCourse = v => { setCid(v); history.replaceState(null, '', v === 'all' ? '#notes' : '#notes-' + v) }
  const md = () => (course ? [course] : ready).map(c => toMarkdown(c, st, p, lang)).join('\n\n---\n\n')
  const grade = (item, ok) => { store.updEntry(item.key, item.e.id, { rv: ok ? remembered(item.e.rv) : again() }); toast(ok ? p({ ar: 'حسنًا. ستظهر مرة أخرى بعد مدة أطول', en: 'Nice. It comes back later' }) : p({ ar: 'ستظهر لك مرة أخرى غدًا', en: 'You will see it again tomorrow' })) }

  return <Reveal className="view">
    <section className="nb-hero glass">
      <div className="stack" style={{ gap: 10 }}>
        <span className="eyebrow"><Icon name="lesson" size={16} />{p({ ar: 'دفتر الملاحظات', en: 'Notebook' })}</span>
        <h1 className="h1 display">{course ? p(course.title) : p({ ar: 'كل ملاحظاتك في مكان واحد', en: 'All your notes in one place' })}</h1>
        <p className="lead">{p({ ar: 'الملاحظات التي كتبتها في أجندة كل درس، مجمّعة حسب القسم. راجعها، وصدّرها، واستخدمها قبل المهمة العملية.', en: 'Everything you wrote in each lesson agenda, grouped by section. Review it, export it, use it before the hands-on task.' })}</p>
        <div className="nb-kpis">
          <div className="nb-kpi"><b><Count to={s.total} /></b><span>{p({ ar: 'كل الملاحظات', en: 'All entries' })}</span></div>
          <div className="nb-kpi" style={{ '--kc': '#e3c64a' }}><b><Count to={s.key} /></b><span>{p({ ar: 'نقاط مهمة', en: 'Key points' })}</span></div>
          <div className="nb-kpi" style={{ '--kc': '#3fae86' }}><b><Count to={s.openQ} /></b><span>{p({ ar: 'أسئلة مفتوحة', en: 'Open questions' })}</span></div>
          <div className="nb-kpi" style={{ '--kc': '#22c37a' }}><b><Count to={s.openTodo} /></b><span>{p({ ar: 'مهام مفتوحة', en: 'Open to-dos' })}</span></div>
          <div className="nb-kpi" style={{ '--kc': '#ff4d6d' }}><b><Count to={due.length} /></b><span>{p({ ar: 'مراجعة اليوم', en: 'Due for review' })}</span></div>
        </div>
      </div>
      <Book3D title={course ? p(course.title) : p({ ar: 'دفتر المسار', en: 'Path notebook' })} sub={`${s.total} ${p({ ar: 'ملاحظة', en: 'entries' })}`} />
    </section>

    <div className="nb-filter">
      <Seg value={cid} onChange={changeCourse} ariaLabel="course" items={[{ id: 'all', label: p({ ar: 'كل الكورسات', en: 'All courses' }) }, ...ready.map(c => ({ id: c.id, label: p(c.title) }))]} />
      <div className="row">
        <LiquidButton size="sm" color="violet" icon="copy" copy={md} label={p({ ar: 'انسخ Markdown', en: 'Copy Markdown' })} doneLabel={t('copied')} />
        <LiquidButton size="sm" color="info" icon="download" label={p({ ar: 'نزّل ملفًا', en: 'Download .md' })} revert={900} onAction={() => download(`notebook-${cid}.md`, md(), 'text/markdown')} />
        <button type="button" className="btn sm ghost" onClick={() => print()}><Icon name="print" size={16} />{p({ ar: 'اطبع', en: 'Print' })}</button>
      </div>
    </div>

    {due.length > 0 && <section className="card">
      <div className="sec-h"><h2 className="h2"><Icon name="calendar" />{p({ ar: 'مراجعة اليوم', en: 'Review today' })}</h2><span className="chip bad num">{due.length}</span></div>
      <p className="muted">{p({ ar: 'مراجعة متباعدة: كلما تذكّرت الملاحظة، تتباعد المرة التالية أكثر. 1 ثم 3 ثم 7 ثم 14 ثم 30 يومًا.', en: 'Spaced review: each time you remember, the next review moves further out. 1, 3, 7, 14, then 30 days.' })}</p>
      <div className="nb-review">{due.slice(0, 6).map(item => <FlashCard key={item.e.id} item={item} onGrade={ok => grade(item, ok)} />)}</div>
    </section>}

    <div className="nb-cols">
    {rv && <section className="card">
      <div className="sec-h"><h2 className="h2"><Icon name="trophy" />{p({ ar: 'مراجعة نهاية الكورس', en: 'End-of-course review' })}</h2><span className="chip num">{rv.ls.length - rv.notDone.length}/{rv.ls.length}</span></div>
      <p className="muted">{p({ ar: 'قبل المهمة العملية، تأكد من هذه النقاط، فسيسألك المراجِع عنها.', en: 'Before the hands-on task, check these. Your reviewer will ask about them.' })}</p>
      <ul className="nb-check">
        <li className={rv.notDone.length ? 'warn' : 'ok'}><span className="st"><Icon name={rv.notDone.length ? 'clock' : 'check'} size={20} /></span><span><b>{p({ ar: 'الدروس', en: 'Lessons' })}</b><small>{rv.notDone.length ? p({ ar: `متبقٍ ${rv.notDone.length} درس`, en: `${rv.notDone.length} lessons left` }) : p({ ar: 'أنهيت كل الدروس', en: 'All lessons done' })}</small></span>{rv.notDone[0] && <a className="btn sm ghost" href={`#lesson-${course.id}-${rv.notDone[0].id}`}>{t('open')}</a>}</li>
        <li className={rv.weakQuiz.length ? 'warn' : 'ok'}><span className="st"><Icon name="quiz" size={20} /></span><span><b>{p({ ar: 'الاختبارات (80% أو أكثر)', en: 'Quizzes (80%+)' })}</b><small>{rv.weakQuiz.length ? rv.weakQuiz.map(x => p(x.s.title)).join(' · ') : p({ ar: 'كلها فوق 80%', en: 'All above 80%' })}</small></span>{rv.weakQuiz[0] && <a className="btn sm ghost" href={`#quiz-${course.id}-${rv.weakQuiz[0].s.id}`}>{t('quiz')}</a>}</li>
        <li className={rv.st.openQ ? 'warn' : 'ok'}><span className="st"><Icon name="group" size={20} /></span><span><b>{p({ ar: 'أسئلة للـ buddy', en: 'Questions for your buddy' })}</b><small>{rv.st.openQ ? p({ ar: `${rv.st.openQ} سؤال ما زال مفتوحًا. اسأل عنها ${data.hub.path.mentor}`, en: `${rv.st.openQ} open. Ask ${data.hub.path.mentor}` }) : p({ ar: 'لا توجد أسئلة مفتوحة', en: 'No open questions' })}</small></span></li>
        <li className={rv.st.openTodo ? 'warn' : 'ok'}><span className="st"><Icon name="task" size={20} /></span><span><b>{p({ ar: 'المهام العملية', en: 'Hands-on to-dos' })}</b><small>{rv.st.openTodo ? p({ ar: `${rv.st.openTodo} مهمة متبقية`, en: `${rv.st.openTodo} still open` }) : p({ ar: 'اكتمل كل شيء', en: 'All done' })}</small></span></li>
        <li className={rv.noNotes.length > rv.ls.length / 2 ? 'warn' : 'ok'}><span className="st"><Icon name="edit" size={20} /></span><span><b>{p({ ar: 'تغطية الملاحظات', en: 'Note coverage' })}</b><small>{p({ ar: `${rv.ls.length - rv.noNotes.length} من ${rv.ls.length} درس لها ملاحظات`, en: `${rv.ls.length - rv.noNotes.length} of ${rv.ls.length} lessons have notes` })}</small></span></li>
      </ul>
    </section>}

    <section className="card">
      <div className="sec-h"><h2 className="h2"><Icon name="edit" />{p({ ar: 'الملاحظات حسب القسم', en: 'Entries by section' })}</h2>
        <LiquidSearch value={q} onChange={setQ} placeholder={p({ ar: 'ابحث في ملاحظاتك', en: 'Search your notes' })} count={shownCount} countLabel={t('matches')} />
      </div>
      <Seg value={kf} onChange={setKf} size="sm" ariaLabel="kind" items={[{ id: 'all', label: p({ ar: 'الكل', en: 'All' }), count: s.total }, ...KINDS.map(k => ({ id: k.id, label: p({ ar: k.ar, en: k.en }), count: s[k.id] || 0 }))]} />
      {books.length === 0 && <div className="ag-empty" style={{ color: 'var(--text)' }}><b>{p({ ar: 'لا توجد ملاحظات هنا بعد', en: 'No entries here yet' })}</b><span className="muted">{p({ ar: 'افتح أي درس واكتب في الأجندة الموجودة أسفل الشرح.', en: 'Open any lesson and write in the agenda below the summary.' })}</span></div>}
      {books.map(({ c, secs }) => <div key={c.id} className="nb-course">
        {!course && <h3 className="h2" style={{ fontSize: 'var(--fs-xl)' }}>{p(c.title)}</h3>}
        {secs.map(({ sec, si, lessons }) => <div key={sec.id} className="nb-sec">
          <div className="nb-sec-h"><span className="n">{si + 1}</span><b>{p(sec.title)}</b></div>
          {lessons.map(({ l, li, entries }) => { const key = doneKey(c.id, l.id)
            return <div key={l.id} className="nb-lesson">
              <a href={`#lesson-${c.id}-${l.id}`}><span className="num" dir="ltr">{si + 1}.{li + 1}</span>{p({ ar: l.ar, en: l.title })}<Icon name="chevron" size={16} className="ic-flip" /></a>
              <ol className="ag-list">{entries.map(e => <Entry key={e.id} e={e} compact onUpdate={patch => store.updEntry(key, e.id, patch)} onDelete={() => store.delEntry(key, e.id)} />)}</ol>
            </div> })}
        </div>)}
      </div>)}
    </section>
    </div>
  </Reveal>
}
