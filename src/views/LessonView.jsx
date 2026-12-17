import { isContour } from '../components/contour/Topo.jsx'
import NotFound from './NotFound.jsx'
import { Suspense, useEffect, useState } from 'react'
import Loader from '../components/Loader.jsx'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Callout, CopyBtn, Rich, toast, copyText, Dur } from '../components/ui.jsx'
import { Blocks, Steps, Links } from '../components/Blocks.jsx'
import Terminal from '../components/Terminal.jsx'
import { Icon, conceptIcon } from '../icons/index.jsx'
import { JellyMenu, JellyItem } from '../components/JellyMenu.jsx'
import { lessonsOf, lessonUrl, atUrl } from '../lib/data.js'
import { Journey, journeyState } from '../components/lesson/Journey.jsx'
import ToolSetup from '../components/lesson/ToolSetup.jsx'
import { SimLauncher } from '../components/InstallSim.jsx'
import { NextUp } from '../components/lesson/Wayfinding.jsx'
import CmdReview from '../components/lesson/CmdReview.jsx'
import { isDone, doneKey } from '../lib/progress.js'
import { sceneFor } from '../scenes/index.js'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import LessonCounter from '../components/LessonCounter.jsx'
import Agenda from '../components/Agenda.jsx'
import { MobileStudyButton, StudyDock } from '../components/StudyDock.jsx'
import { focusMode } from '../player/focus.js'
import { openSide, follow, focusSide, closeSide, useStudyMode, isMobile } from '../lib/studyMode.js'

export default function LessonView({ data, store, route }) {
  const { t, p, lang } = useT()
  const c = data.courses[route.course]
  const all = c ? lessonsOf(c) : []
  const idx = all.findIndex(l => l.id === route.lesson)
  const l = all[idx]
  useEffect(() => { if (c && l) store.set('last', `#lesson-${c.id}-${l.id}`) }, [route.lesson])
  const study = useStudyMode()
  useEffect(() => { if (c && l) follow(lessonUrl(c, l)) }, [route.lesson])
  if (!l) return <NotFound />
  const done = isDone(store.state, c.id, l.id)
  const prev = all[idx - 1], next = all[idx + 1]
  const sec = l.section
  const Scene = c.generated ? null : sceneFor(l.id) // drawn scenes belong to the hand-written Linux lessons
  const secDone = sec.lessons.filter(x => isDone(store.state, c.id, x.id)).length
  const toggle = () => store.toggleDone(doneKey(c.id, l.id))
  const key = doneKey(c.id, l.id)
  const chapters = l.chapters || []
  const marks = store.state.ch?.[key] || {}
  const js = journeyState(chapters, marks)
  // Contour design: on wide screens the lesson notebook sits in the side rail (mock-up layout)
  const railAgenda = isContour() && typeof matchMedia !== 'undefined' && matchMedia('(min-width: 1240px)').matches
  const allDone = () => { if (!isDone(store.state, c.id, l.id)) store.toggleDone(key) }
  return <div className="view lesson-grid">
    <article className="stack" style={{ gap: 'var(--sp-6)' }}>
      <header className="lesson-head glass">
        <div className="row chips-row">
          <span className="chip lh-min"><Icon name="clock" size={14} /><span className="num">{l.min}</span> {t('minutes')}</span>
          {l.bonus && <span className="chip gold"><Icon name="sparkle" size={14} />{t('bonus')}</span>}
          <span className="spacer" />
          <LessonCounter lessons={sec.lessons} index={l.li} sec={c.sections.indexOf(sec) + 1} label={p({ ar: 'القسم', en: 'Section' }) + ' ' + (c.sections.indexOf(sec) + 1) + ' · ' + p(sec.title)} onGo={i => { const tgt = sec.lessons[i]; if (tgt) location.hash = `lesson-${c.id}-${tgt.id}` }} />
        </div>
        <h1 className="h1">{p({ ar: l.ar, en: l.title })}</h1>
        {lang !== 'en' && <p className="sub-en ltr">{l.title}</p>}
        {l.learn && <div className="learn"><b>{p({ ar: 'ستتعلّم في هذا الدرس', en: 'In this lesson you will learn' })}</b><ul>{p(l.learn).map((x, i) => <li key={i}><Icon name="check" size={14} /><span><Rich text={x} /></span></li>)}</ul></div>}
        {chapters.length > 0 && <p className="muted learn-meta num"><Icon name="path" size={14} />{l.min ? <span className="lh-min-m">{p({ ar: `${l.min} دقيقة · `, en: `${l.min} min · ` })}</span> : null}{p({ ar: `${chapters.length} محطات · في كل محطة شرح + سؤال أو تجربة`, en: `${chapters.length} stops · each has an explanation + a check or a try-it` })}{js.count > 0 && <> · <b>{p({ ar: `أنهيت ${js.count}`, en: `${js.count} done` })}</b></>}</p>}
        <div className="row actions">
          <LiquidButton color="ok" icon="check" label={t('markDone')} doneLabel={t('lessonDone')} done={done} onAction={toggle} />
          {isMobile()
            ? <MobileStudyButton url={lessonUrl(c, l)} lessonKey={doneKey(c.id, l.id)} label={c.read ? p({ ar: 'الدرس الأصلي', en: 'Source lesson' }) : p({ ar: 'شغّل الفيديو', en: 'Play video' })} />
            : <span onClickCapture={() => openSide(lessonUrl(c, l))}><LiquidButton color="info" icon={c.read ? 'external' : 'play'} label={c.read ? p({ ar: 'افتح الدرس الرسمي هنا', en: 'Open the official lesson here' }) : p({ ar: 'شغّل الفيديو هنا', en: 'Play video here' })} revert={900} /></span>}
          <button type="button" className="btn as-start" onClick={() => focusMode.set(true)} title={p({ ar: 'الدرس يُعرض فكرةً فكرة، ويُقرأ بصوت مسموع، والأسئلة عند كل محطة', en: 'The lesson plays one idea at a time, read aloud, with a question at each stop' })}><Icon name="focus" size={17} />{p({ ar: 'وضع التركيز', en: 'Focus mode' })}</button>
          <JellyMenu align="end" label={p({ ar: 'خيارات الدرس', en: 'Lesson options' })} trigger={({ ref, props, toggle: tg }) => <button ref={ref} type="button" className="ibtn round" aria-label="more" {...props} onClick={tg}><Icon name="more" /></button>}>
            <JellyItem icon="copy" onSelect={async () => { if (await copyText(location.href)) toast(t('copied')) }}>{p({ ar: 'انسخ رابط الدرس', en: 'Copy lesson link' })}</JellyItem>
            <JellyItem icon="external" as="a" href={lessonUrl(c, l)} rest-target="_blank">{c.read ? p({ ar: 'الدرس الرسمي في تبويب جديد', en: 'Official lesson in a new tab' }) : l.video ? p({ ar: 'افتح الفيديو', en: 'Open video' }) : t('openUdemy')}</JellyItem>
            <JellyItem icon="quiz" as="a" href={`#quiz-${c.id}-${sec.id}`} title={p(sec.title)}>{p({ ar: 'اختبار القسم', en: 'Section quiz' })}</JellyItem>
            <JellyItem icon="edit" as="a" href={'#notes-' + c.id}>{p({ ar: 'دفتر ملاحظات الكورس', en: 'Course notebook' })}</JellyItem>
            <JellyItem icon="calendar" as="a" href="#plan">{p({ ar: 'جدول المذاكرة', en: 'Study planner' })}</JellyItem>
          </JellyMenu>
        </div>
      </header>

      {study && <div className="study-bar glass" role="status">
        <span className="study-split" aria-hidden><i /><i /></span>
        <span className="stack" style={{ gap: 2, flex: 1, minWidth: 0 }}><b>{p({ ar: 'وضع المذاكرة مفعّل', en: 'Study mode is on' })}</b>
          <small className="muted">{p({ ar: 'الفيديو في نافذة صغيرة عائمة فوق المنصة، ويتغيّر تلقائيًا عند الانتقال إلى الدرس التالي.', en: 'The lecture plays in a small floating window and follows you to the next lesson.' })}</small>
          <small className="muted">{p({ ar: 'كي يبقى في الأعلى دائمًا: شغّل الفيديو، واضغط زر الوسائط في شريط Chrome، واختر Picture-in-Picture.', en: 'To keep it always on top: play the video, click the media button in Chrome’s toolbar, choose Picture-in-Picture.' })}</small></span>
        <button type="button" className="btn sm ghost" onClick={focusSide}><Icon name="play" size={15} />{p({ ar: 'أحضر الفيديو إلى الأمام', en: 'Bring video to front' })}</button>
        <button type="button" className="ibtn round" aria-label={p({ ar: 'أغلق', en: 'Close' })} onClick={closeSide}><Icon name="close" size={16} /></button>
      </div>}

      {Scene && <Suspense fallback={<Loader height={260} />}><Scene key={l.id} /></Suspense>}

      <Reveal k={l.id} className="stack" style={{ gap: 'var(--sp-6)' }}>
        {l.sim === 'ubuntu-install' && <SimLauncher />}
        {l.setup?.length > 0 && <ToolSetup ids={l.setup} tools={data.tools || {}} store={store} />}
        {chapters.length > 0
          ? <Journey key={"j" + l.id} chapters={chapters} marks={marks} onMark={(cid, v) => store.setChapter(key, cid, v)} onAllDone={allDone} urlAt={at => atUrl(c, l, at)} />
          : <section className="card prose"><div className="sec-h"><h2 className="h2"><Icon name="lesson" />{t('summary')}</h2></div><Blocks items={p(l.summary)} /></section>}
        {!l.setup && l.links?.length > 0 && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="download" />{p({ ar: 'روابط التنزيل', en: 'Download links' })}</h2></div><p className="muted">{p({ ar: 'اضغط الزر، وسيُفتح الموقع الرسمي في تبويب جديد.', en: 'Click a button to open the official site in a new tab.' })}</p><Links links={l.links} p={p} /></section>}
        {!chapters.length && l.steps?.length > 0 && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="task" />{p({ ar: 'الخطوات واحدة تلو الأخرى', en: 'Step by step' })}</h2><span className="chip">{l.steps.length} {p({ ar: 'خطوة', en: 'steps' })}</span></div><Steps steps={l.steps} p={p} /></section>}
        {l.points && <section className="card recap"><div className="sec-h"><h2 className="h2"><Icon name="bulb" />{chapters.length ? p({ ar: 'الخلاصة في سطور', en: 'Recap in a few lines' }) : t('keyPoints')}</h2></div><ul className="iconlist">{p(l.points).map((x, i) => <li key={i}><Icon name={conceptIcon(x)} size={18} /><span><Rich text={x} /></span></li>)}</ul></section>}
        {l.cmds && <section className="stack"><div className="sec-h"><h2 className="h2"><Icon name="terminal" />{chapters.length ? p({ ar: 'كل أوامر الدرس في مكان واحد', en: 'All the lesson commands in one place' }) : t('commands')}</h2></div><Terminal cmds={l.cmds} /></section>}
        {l.code && <div className="codewrap"><pre className="code">{l.code}</pre><div className="codewrap-btn"><CopyBtn text={l.code} /></div></div>}
        {!chapters.length && (l.story || l.work) && <div className="grid2">
          {l.story && <Callout kind="info" title={t('story')}><Rich text={p(l.story)} /></Callout>}
          {l.work && <Callout kind="warn" title={t('work')} icon="briefcase"><Rich text={p(l.work)} /></Callout>}
        </div>}
        {!chapters.length && l.tryIt && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="terminal" />{t('tryIt')}</h2></div><Steps steps={p(l.tryIt).map(x => ({ ar: x, en: x }))} p={p} /></section>}
        {c.id === 'linux' && <CmdReview key={'cr' + l.id} c={c} l={l} store={store} last={idx === all.length - 1} />}
        {!railAgenda && <Agenda key={l.id} entries={store.state.book[doneKey(c.id, l.id)] || []} title={p({ ar: l.ar, en: l.title })} subtitle={t('notesHint')} courseHref={'#notes-' + c.id}
          onAdd={e => store.addEntry(doneKey(c.id, l.id), e)} onUpdate={(id, patch) => store.updEntry(doneKey(c.id, l.id), id, patch)} onDelete={id => store.delEntry(doneKey(c.id, l.id), id)} />}
      </Reveal>
      <NextUp data={data} store={store} c={c} l={l} ready={!chapters.length || js.all || done} onBefore={() => { if (!chapters.length && !done) toggle() }} />
      {prev && <a className="prevlink" href={`#lesson-${c.id}-${prev.id}`}><Icon name="chevron" size={16} className="ic-back" />{t('prev')}: {p({ ar: prev.ar, en: prev.title })}</a>}
      <StudyDock lessonKey={doneKey(c.id, l.id)} title={p({ ar: l.ar, en: l.title })} minutes={l.min} done={done} onDone={() => { if (!done) toggle() }} />
    </article>
    <aside className="lesson-rail noprint">
      {railAgenda && <Agenda key={l.id} entries={store.state.book[doneKey(c.id, l.id)] || []} title={p({ ar: l.ar, en: l.title })} subtitle={t('notesHint')} courseHref={'#notes-' + c.id}
          onAdd={e => store.addEntry(doneKey(c.id, l.id), e)} onUpdate={(id, patch) => store.updEntry(doneKey(c.id, l.id), id, patch)} onDelete={id => store.delEntry(doneKey(c.id, l.id), id)} />}
      <div className="card" style={{ gap: 10 }}>
        <div className="sec-h"><b>{p(sec.title)}</b><span className="chip ok num">{secDone}/{sec.lessons.length}</span></div>
        <ol className="rail-list">{sec.lessons.map((x, i) => { const d = isDone(store.state, c.id, x.id), cur = x.id === l.id
          return <li key={x.id}><a href={`#lesson-${c.id}-${x.id}`} className={(cur ? 'cur' : '') + (d ? ' done' : '')} aria-current={cur ? 'page' : undefined}><span className="rail-n">{d ? <Icon name="check" size={14} /> : i + 1}</span><span>{p({ ar: x.ar, en: x.title })}</span><Dur min={x.min} /></a>
            {cur && chapters.length > 0 && <ol className="rail-stops">{chapters.map((ch, k) => <li key={ch.id} className={js.done[k] ? 'done' : k === js.cur ? 'cur' : ''}><a href={'#stop-' + ch.id} onClick={e => { e.preventDefault(); dispatchEvent(new CustomEvent('journey:jump', { detail: ch.id })) }}><i />{p(ch.t)}</a></li>)}</ol>}</li> })}</ol>
        {sec.quiz?.length > 0 && <a className="btn sm ghost" href={`#quiz-${c.id}-${sec.id}`}><Icon name="quiz" size={16} />{t('quiz')} · {sec.quiz.length}</a>}
      </div>
    </aside>
  </div>
}
