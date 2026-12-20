import { useT } from '../lib/i18n.jsx'
import { Suspense } from 'react'
import Loader from '../components/Loader.jsx'
import { Reveal, Ring, Callout, Notice, Dur } from '../components/ui.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import { Icon } from '../icons/index.jsx'
import { heroFor } from '../scenes/index.js'
import { courseStats, isDone, resumeLesson } from '../lib/progress.js'
import { useEffect } from 'react'
import CourseArt from '../components/studio/CourseArt.jsx'
import { isContour } from '../components/contour/Topo.jsx'
import { cover, hasCover } from '../components/tower/covers.js'
import { useImport, translateCourse } from '../lib/importer.js'
import { canTranslate } from '../lib/translate.js'

export default function CourseView({ data, store, route }) {
  const { t, p } = useT()
  const c = data.courses[route.course]
  const imp = useImport()
  useEffect(() => { if (!route.sec) return; const t = setTimeout(() => document.getElementById('sec-' + route.sec)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350); return () => clearTimeout(t) }, [route.sec])
  if (!c) return <p>404</p>
  const st = store.state, s = courseStats(c, st)
  const here = resumeLesson(data, st)
  const hereId = here && here.c.id === c.id ? here.l.id : null
  return <div className="view">
    {document.documentElement.dataset.skin === 'tower' && hasCover(c.id) && <span className="tw-chead-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: cover(c.id) }} />}
    <div className="card course-head" style={{ flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      {c.generated ? <CourseArt c={c} ratio={s.ratio} /> : <Ring value={s.ratio} />}
      {isContour() && <dl className="ct-cstats">
        <div><dt className="num">{s.done}<small>/{s.total}</small></dt><dd>{p({ ar: 'درسًا', en: 'lessons' })}</dd></div>
        {c.hours != null && <div><dt className="num">{c.hours}</dt><dd>{t('hours')}</dd></div>}
        <div><dt className="num">{c.sections.filter(x => x.quiz?.length).length}</dt><dd>{p({ ar: 'اختبارات', en: 'quizzes' })}</dd></div>
      </dl>}
      <div className="stack" style={{ flex: 1, gap: 6 }}>
        <h1 className="h1" dir="auto">{p(c.title)}</h1>
        <div className="row cv-meta"><span className="pill gold">{p(c.scope)}</span><small className="muted">{[c.provider, c.instructor].filter(Boolean).join(' · ')}{c.hours != null && <> · <span className="num">{c.hours}</span> {t('hours')}</>}</small></div>
        {c.intro && <p className="lead" dir="auto">{p(c.intro)}</p>}
        {(c.url || (isContour() && hereId)) && <div className="row">{isContour() && hereId && <a className="btn ct-pri" href={`#lesson-${c.id}-${hereId}`}><Icon name="play" size={16} />{p({ ar: 'تابع الدرس', en: 'Continue lesson' })} <span className="num">{here.l.si + 1}.{here.l.li + 1}</span></a>}{c.url && <LiquidButton size="sm" color="info" icon="external" label={t('openCourse')} href={c.url} target="_blank" revert={900} />}
          {c.auto && c.lang !== 'ar' && canTranslate() && (imp.trJob?.id === c.id ? <span className="chip num"><i className="st-spin" />{p({ ar: 'جارٍ الترجمة', en: 'Translating' })} {imp.trJob.done}/{imp.trJob.total}</span>
            : <LiquidButton size="sm" color="lime" icon="lang" label={p({ ar: 'ترجم المقرر إلى العربية', en: 'Translate to Arabic' })} onAction={() => translateCourse(c.id)} disabled={!!imp.trJob} />)}</div>}
        {c.loading && !c.sections.length && <p className="muted row" style={{ gap: 8 }}><i className="st-spin" />{p({ ar: 'جارٍ تحميل الدروس من حسابك…', en: 'Loading the lessons from your account…' })}</p>}
      </div>
    </div>
    {c.status !== 'ready' && <Notice id={'status-'+c.id} kind={c.status === 'session' ? 'info' : 'warn'} title={c.status === 'session' ? t('session') : t('soon')}>{p(c.scope)}</Notice>}
    {c.sections.length > 0 && <a className="card link nb-cta" href={'#notes-' + c.id}>
      <span className="nb-cta-ic"><Icon name="lesson" size={26} /></span>
      <span className="stack" style={{ gap: 2, flex: 1 }}><b>{p({ ar: 'دفتر ملاحظات الكورس + مراجعة النهاية', en: 'Course notebook + end-of-course review' })}</b><small className="muted">{p({ ar: 'كل ملاحظاتك وأسئلتك ومهامك مجمّعة، مع checklist قبل المهمة العملية.', en: 'All your notes, questions and to-dos, with a checklist before the hands-on task.' })}</small></span>
      <span className="chip num">{Object.entries(st.book || {}).filter(([k]) => k.endsWith('@' + c.id)).reduce((a, [, v]) => a + v.length, 0)}</span>
      <Icon name="chevron" size={18} className="ic-flip" />
    </a>}
    {c.sections.map((sec, si) => { const done = sec.lessons.filter(l => isDone(st, c.id, l.id)).length
      const Hero = c.generated ? null : heroFor(sec.id) // drawn heroes belong to the Linux course
      return <Reveal key={sec.id} className={'stack section-block' + (route.sec === sec.id ? ' focus' : '')} k={sec.id} id={'sec-' + sec.id}>
        {Hero && <Suspense fallback={<Loader height={200} />}><Hero /></Suspense>}
        <div className="sec-h"><div><span className="muted">{t('section')} {si + 1}</span><h2 className="h2">{p(sec.title)}</h2><p className="muted">{p(sec.summary)}</p></div>
          <div className="row"><span className="pill ok">{done}/{sec.lessons.length}</span>{sec.quiz?.length > 0 && <a className="btn sm ghost" href={`#quiz-${c.id}-${sec.id}`}>{t('quiz')} ({sec.quiz.length}){st.quiz[c.id + '-' + sec.id] ? ` · ${st.quiz[c.id + '-' + sec.id].best}/${sec.quiz.length}` : ''}</a>}</div></div>
        {sec.lessons.map((l, li) => <a key={l.id} className={'lrow' + (isDone(st, c.id, l.id) ? ' done' : '') + (l.id === hereId ? ' here' : '')} href={`#lesson-${c.id}-${l.id}`}>
          <span className={'chk' + (isDone(st, c.id, l.id) ? ' on' : '')}>{isDone(st, c.id, l.id) ? <Icon name="check" size={14} /> : li + 1}</span>
          <span className="t"><b dir="auto">{si + 1}.{li + 1} {p({ ar: l.ar, en: l.title })}</b><small dir="auto">{l.title}</small></span>
          <span className="row lr-end">{l.id === hereId && <span className="pill here-pill"><Icon name="map-pin" size={13} />{p({ ar: 'أنت هنا', en: 'You are here' })}</span>}{l.chapters?.length > 0 && <small className="muted num">{l.chapters.length} {p({ ar: 'محطات', en: 'stops' })}</small>}{l.bonus && <span className="pill gold">{t('bonus')}</span>}<Dur min={l.min} /></span>
        </a>)}
      </Reveal> })}
    {c.id === 'linux' && <a className="card link nb-cta exam-cta" href="#exam">
      <span className="nb-cta-ic"><Icon name="trophy" size={26} /></span>
      <span className="stack" style={{ gap: 2, flex: 1 }}><b>{p({ ar: 'الاختبار النهائي: إدارة خوادم Ubuntu', en: 'Final exam: Ubuntu Server administration' })}</b><small className="muted">{p({ ar: '34 مهمة عملية على خادم Ubuntu حقيقي، مبنية على LFCS و LPIC-1 و Linux+، مع شهادة عند النجاح.', en: '34 hands-on tasks on a real Ubuntu server, based on LFCS, LPIC-1 and Linux+, with a certificate when you pass.' })}</small></span>
      {st.exam?.best && <span className="chip num" dir="ltr">{st.exam.best.pct}%</span>}
      <Icon name="chevron" size={18} className="ic-flip" />
    </a>}
  </div>
}
