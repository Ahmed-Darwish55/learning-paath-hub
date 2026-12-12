import { useT } from '../../lib/i18n.jsx'
import { Icon } from '../../icons/index.jsx'
import { lessonsOf } from '../../lib/data.js'
import { isDone } from '../../lib/progress.js'
import { useTrail, goBack, routeInfo } from '../../lib/trail.js'

/** "You came from …" — a back chip that names the exact page the learner came from. */
export function BackChip({ data }) {
  const { p, lang } = useT()
  const prev = useTrail()
  if (!prev || prev === location.hash) return null
  const info = routeInfo(prev, data, lang)
  return <button type="button" className="backchip" onClick={goBack} title={p({ ar: 'عد إلى الصفحة التي كنت فيها', en: 'Back to where you were' })}>
    <span className="backchip-ic"><Icon name="chevron" size={15} className="ic-back" /></span>
    <span className="backchip-t"><small>{p({ ar: 'قادم من', en: 'You came from' })}</small><b><Icon name={info.icon} size={14} />{info.label}</b></span>
  </button>
}

/** Path step that contains a course ("Week 1 · Foundations"). */
export const stepOf = (data, cid) => data.hub.path.steps.find(s => s.courses.includes(cid))

/** "You are here": path step › course › section › lesson n of N — every level is a link. */
export function WhereAmI({ data, c, sec, lesson, extra }) {
  const { p } = useT()
  const step = stepOf(data, c.id)
  const si = c.sections.indexOf(sec)
  const items = [
    step && { href: '#path', icon: 'path', label: p({ ar: `الخطوة ${step.n}`, en: `Step ${step.n}` }), sub: p(step.title) },
    { href: '#course-' + c.id, icon: 'courses', label: p(c.title) },
    sec && { href: `#course-${c.id}~${sec.id}`, icon: 'folder', label: p({ ar: `القسم ${si + 1}`, en: `Section ${si + 1}` }), sub: p(sec.title) },
    lesson && { icon: 'lesson', label: p({ ar: `درس ${si + 1}.${lesson.li + 1}`, en: `Lesson ${si + 1}.${lesson.li + 1}` }), sub: p({ ar: `${lesson.li + 1} من ${sec.lessons.length} في القسم`, en: `${lesson.li + 1} of ${sec.lessons.length} in the section` }), cur: true },
    extra && { icon: extra.icon, label: extra.label, cur: true },
  ].filter(Boolean)
  return <nav className="whereami" aria-label={p({ ar: 'أين أنت', en: 'You are here' })}>
    <span className="wa-pin" aria-hidden><Icon name="map-pin" size={16} /></span>
    <ol>{items.map((x, i) => <li key={i} className={x.cur ? 'cur' : ''}>
      {i > 0 && <Icon name="chevron" size={12} className="wa-sep ic-flip" />}
      {x.href ? <a href={x.href} title={x.sub}><Icon name={x.icon} size={14} /><span>{x.label}</span></a>
        : <span aria-current="page"><Icon name={x.icon} size={14} /><span>{x.label}</span></span>}
    </li>)}</ol>
  </nav>
}

/** What comes after this lesson, in order: the next lesson → the section quiz → next section → the step's hands-on task. */
export function nextAfter(data, state, c, l) {
  const all = lessonsOf(c), i = all.findIndex(x => x.id === l.id)
  const sec = l.section, lastInSec = l.li === sec.lessons.length - 1
  if (lastInSec && sec.quiz?.length && !state.quiz[c.id + '-' + sec.id]) return { kind: 'quiz', href: `#quiz-${c.id}-${sec.id}`, sec }
  const nx = all[i + 1]
  if (nx) return { kind: lastInSec ? 'section' : 'lesson', href: `#lesson-${c.id}-${nx.id}`, l: nx }
  const step = stepOf(data, c.id)
  const ci = step ? step.courses.indexOf(c.id) : -1
  const nc = step && step.courses.slice(ci + 1).map(id => data.courses[id]).find(x => x?.sections?.length)
  if (nc) return { kind: 'course', href: '#course-' + nc.id, c: nc }
  if (step) return { kind: 'task', href: '#task-' + step.task, step }
  return { kind: 'home', href: '#home' }
}

/** Big "where to next" card at the bottom of every lesson. */
export function NextUp({ data, store, c, l, ready, onBefore }) {
  const { p, t } = useT()
  const nx = nextAfter(data, store.state, c, l)
  const label = {
    lesson: p({ ar: 'الدرس التالي', en: 'Next lesson' }),
    section: p({ ar: 'أنهيت هذا القسم. القسم التالي', en: 'Section finished. Next section' }),
    quiz: p({ ar: 'آخر درس في القسم. اختبر نفسك', en: 'Last lesson of the section. Test yourself' }),
    course: p({ ar: 'أنهيت الكورس. الكورس التالي', en: 'Course finished. Next course' }),
    task: p({ ar: 'أنهيت كورسات الخطوة. المهمة العملية', en: 'Step courses finished. Hands-on task' }),
    home: p({ ar: 'العودة إلى الرئيسية', en: 'Back home' }),
  }[nx.kind]
  const title = nx.l ? p({ ar: nx.l.ar, en: nx.l.title }) : nx.sec ? `${t('quiz')} · ${p(nx.sec.title)}` : nx.c ? p(nx.c.title) : nx.step ? p(nx.step.title) : ''
  const meta = nx.l ? [nx.l.section !== l.section && p(nx.l.section.title), `${nx.l.min} ${t('minutes')}`, nx.l.chapters?.length && p({ ar: `${nx.l.chapters.length} محطات`, en: `${nx.l.chapters.length} stops` })].filter(Boolean).join(' · ')
    : nx.sec ? p({ ar: `${nx.sec.quiz.length} سؤال · بعدها تتابع القسم التالي`, en: `${nx.sec.quiz.length} questions · then the next section` }) : ''
  const ic = { lesson: 'lesson', section: 'folder', quiz: 'quiz', course: 'courses', task: 'task', home: 'home' }[nx.kind]
  const all = lessonsOf(c), done = all.filter(x => isDone(store.state, c.id, x.id)).length
  return <section id="next-up" className={'nextup' + (ready ? ' ready' : '')}>
    <small className="nextup-eyebrow"><Icon name="arrow-right" size={14} className="ic-flip" />{p({ ar: 'إلى أين بعد ذلك؟', en: 'Where to next?' })}</small>
    <a className="nextup-card" href={nx.href} onClick={onBefore}>
      <span className="nextup-ic"><Icon name={ic} size={26} /></span>
      <span className="nextup-t"><small>{label}</small><b>{title}</b>{meta && <small className="muted">{meta}</small>}</span>
      <span className="nextup-go"><Icon name="chevron" size={22} className="ic-flip" /></span>
    </a>
    {!ready && <small className="muted nextup-hint"><Icon name="info" size={14} />{p({ ar: 'ما زالت هناك محطات لم تُنهها في هذا الدرس. يمكنك المتابعة، لكن الدرس لن يُحدَّد كمنجز.', en: 'Some stops in this lesson are not finished. You can still go on; the lesson will not be marked done.' })}</small>}
    <small className="muted nextup-course num">{p({ ar: `في الكورس: أُنجز ${done} من ${all.length} درس`, en: `In this course: ${done} of ${all.length} lessons done` })}</small>
  </section>
}
