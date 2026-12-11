import { Suspense, useEffect, useState } from 'react'
import Loader from '../components/Loader.jsx'
import { useT } from '../lib/i18n.jsx'
import { Reveal, Callout, CopyBtn, Rich, toast, copyText } from '../components/ui.jsx'
import { Blocks, Steps, Links } from '../components/Blocks.jsx'
import Terminal from '../components/Terminal.jsx'
import { Icon, conceptIcon } from '../icons/index.jsx'
import { JellyMenu, JellyItem, JellyDivider } from '../components/JellyMenu.jsx'
import { lessonsOf, lessonUrl } from '../lib/data.js'
import { isDone, doneKey } from '../lib/progress.js'
import { sceneFor } from '../scenes/index.js'
import { LiquidButton, LiquidStepper } from '../components/liquid/Liquid.jsx'
import Agenda from '../components/Agenda.jsx'
import { MobileStudyButton, StudyDock } from '../components/StudyDock.jsx'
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
  if (!l) return <p>404</p>
  const done = isDone(store.state, c.id, l.id)
  const prev = all[idx - 1], next = all[idx + 1]
  const sec = l.section
  const Scene = sceneFor(l.id)
  const secDone = sec.lessons.filter(x => isDone(store.state, c.id, x.id)).length
  const toggle = () => store.toggleDone(doneKey(c.id, l.id))
  return <div className="view lesson-grid">
    <article className="stack" style={{ gap: 'var(--sp-6)' }}>
      <header className="lesson-head glass">
        <div className="row chips-row">
          <span className="chip"><Icon name="clock" size={14} /><span className="num">{l.min}</span> {t('minutes')}</span>
          {l.bonus && <span className="chip gold"><Icon name="sparkle" size={14} />{t('bonus')}</span>}
          <span className="spacer" />
          <LiquidStepper value={l.li + 1} min={1} max={sec.lessons.length} label={p(sec.title)} format={v => `${v} / ${sec.lessons.length}`} onChange={v => { const tgt = sec.lessons[v - 1]; if (tgt) location.hash = `lesson-${c.id}-${tgt.id}` }} />
        </div>
        <h1 className="h1">{p({ ar: l.ar, en: l.title })}</h1>
        {lang !== 'en' && <p className="sub-en ltr">{l.title}</p>}
        <div className="row actions">
          <LiquidButton color="ok" icon="check" label={t('markDone')} doneLabel={t('lessonDone')} done={done} onAction={toggle} />
          {isMobile()
            ? <MobileStudyButton url={lessonUrl(c, l)} lessonKey={doneKey(c.id, l.id)} label={p({ ar: 'شغّل الفيديو', en: 'Play video' })} />
            : <span onClickCapture={() => openSide(lessonUrl(c, l))}><LiquidButton color="info" icon="play" label={p({ ar: 'شغّل الفيديو هنا', en: 'Play video here' })} revert={900} /></span>}
          <JellyMenu align="end" label={p({ ar: 'خيارات الدرس', en: 'Lesson options' })} trigger={({ ref, props, toggle: tg }) => <button ref={ref} type="button" className="ibtn round" aria-label="more" {...props} onClick={tg}><Icon name="more" /></button>}>
            <JellyItem icon="copy" onSelect={async () => { if (await copyText(location.href)) toast(t('copied')) }}>{p({ ar: 'انسخ لينك الدرس', en: 'Copy lesson link' })}</JellyItem>
            <JellyItem icon="external" as="a" href={lessonUrl(c, l)} rest-target="_blank">{t('openUdemy')}</JellyItem>
            <JellyItem icon="quiz" as="a" href={`#quiz-${c.id}-${sec.id}`}>{t('quiz')} · {p(sec.title)}</JellyItem>
            <JellyItem icon="edit" as="a" href={'#notes-' + c.id}>{p({ ar: 'دفتر ملاحظات الكورس', en: 'Course notebook' })}</JellyItem>
            <JellyItem icon="calendar" as="a" href="#plan">{p({ ar: 'جدول المذاكرة', en: 'Study planner' })}</JellyItem>
            <JellyDivider />
            <JellyItem icon="check-circle" checked={done} onSelect={toggle}>{t('markDone')}</JellyItem>
          </JellyMenu>
        </div>
      </header>

      {study && <div className="study-bar glass" role="status">
        <span className="study-split" aria-hidden><i /><i /></span>
        <span className="stack" style={{ gap: 2, flex: 1, minWidth: 0 }}><b>{p({ ar: 'وضع المذاكرة شغال', en: 'Study mode is on' })}</b>
          <small className="muted">{p({ ar: 'الفيديو في شباك صغير عايم فوق المنصة، وبيتغير لوحده لما تروح للدرس الجاي.', en: 'The lecture plays in a small floating window and follows you to the next lesson.' })}</small>
          <small className="muted">{p({ ar: 'عشان يفضل فوق دايمًا: شغّل الفيديو، ودوس على زرار الميديا في شريط Chrome، واختار Picture-in-Picture.', en: 'To keep it always on top: play the video, click the media button in Chrome’s toolbar, choose Picture-in-Picture.' })}</small></span>
        <button type="button" className="btn sm ghost" onClick={focusSide}><Icon name="play" size={15} />{p({ ar: 'هات الفيديو قدّام', en: 'Bring video to front' })}</button>
        <button type="button" className="ibtn round" aria-label={p({ ar: 'اقفل', en: 'Close' })} onClick={closeSide}><Icon name="close" size={16} /></button>
      </div>}

      {Scene && <Suspense fallback={<Loader height={260} />}><Scene key={l.id} /></Suspense>}

      <Reveal k={l.id} className="stack" style={{ gap: 'var(--sp-6)' }}>
        <section className="card prose"><div className="sec-h"><h2 className="h2"><Icon name="lesson" />{t('summary')}</h2></div><Blocks items={p(l.summary)} /></section>
        {l.links?.length > 0 && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="download" />{p({ ar: 'لينكات التحميل', en: 'Download links' })}</h2></div><p className="muted">{p({ ar: 'اضغط الزرار، هيفتح الموقع الرسمي في تاب جديدة.', en: 'Click a button to open the official site in a new tab.' })}</p><Links links={l.links} p={p} /></section>}
        {l.steps?.length > 0 && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="task" />{p({ ar: 'الخطوات واحدة واحدة', en: 'Step by step' })}</h2><span className="chip">{l.steps.length} {p({ ar: 'خطوة', en: 'steps' })}</span></div><Steps steps={l.steps} p={p} /></section>}
        {l.points && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="bulb" />{t('keyPoints')}</h2></div><ul className="iconlist">{p(l.points).map((x, i) => <li key={i}><Icon name={conceptIcon(x)} size={18} /><span><Rich text={x} /></span></li>)}</ul></section>}
        {l.cmds && <section className="stack"><div className="sec-h"><h2 className="h2"><Icon name="terminal" />{t('commands')}</h2></div><Terminal cmds={l.cmds} /></section>}
        {l.code && <div className="codewrap"><pre className="code">{l.code}</pre><div className="codewrap-btn"><CopyBtn text={l.code} /></div></div>}
        {(l.story || l.work) && <div className="grid2">
          {l.story && <Callout kind="info" title={t('story')}><Rich text={p(l.story)} /></Callout>}
          {l.work && <Callout kind="warn" title={t('work')} icon="briefcase"><Rich text={p(l.work)} /></Callout>}
        </div>}
        {l.tryIt && <section className="card"><div className="sec-h"><h2 className="h2"><Icon name="terminal" />{t('tryIt')}</h2></div><Steps steps={p(l.tryIt).map(x => ({ ar: x, en: x }))} p={p} /></section>}
        <Agenda key={l.id} entries={store.state.book[doneKey(c.id, l.id)] || []} title={p({ ar: l.ar, en: l.title })} subtitle={t('notesHint')} courseHref={'#notes-' + c.id}
          onAdd={e => store.addEntry(doneKey(c.id, l.id), e)} onUpdate={(id, patch) => store.updEntry(doneKey(c.id, l.id), id, patch)} onDelete={id => store.delEntry(doneKey(c.id, l.id), id)} />
      </Reveal>
      <div className="navpair">
        {prev ? <a className="btn ghost nav-prev" title={p({ ar: prev.ar, en: prev.title })} href={`#lesson-${c.id}-${prev.id}`}><Icon name="chevron" size={18} className="ic-flip" style={{ transform: 'scaleX(-1)' }} /><span className="nav-prev-t">{t('prev')}: {p({ ar: prev.ar, en: prev.title })}</span></a> : <span />}
        {next ? <LiquidButton color="lime" icon="chevron" label={t('markDone') + ' · ' + t('next')} href={`#lesson-${c.id}-${next.id}`} onAction={() => { if (!done) toggle() }} /> : <LiquidButton color="gold" icon="quiz" label={t('quiz')} href={`#quiz-${c.id}-${sec.id}`} />}
      </div>
      <StudyDock lessonKey={doneKey(c.id, l.id)} title={p({ ar: l.ar, en: l.title })} minutes={l.min} done={done} onDone={() => { if (!done) toggle() }} />
    </article>
    <aside className="lesson-rail noprint">
      <div className="card" style={{ gap: 10 }}>
        <div className="sec-h"><b>{p(sec.title)}</b><span className="chip ok num">{secDone}/{sec.lessons.length}</span></div>
        <ol className="rail-list">{sec.lessons.map((x, i) => { const d = isDone(store.state, c.id, x.id), cur = x.id === l.id
          return <li key={x.id}><a href={`#lesson-${c.id}-${x.id}`} className={(cur ? 'cur' : '') + (d ? ' done' : '')} aria-current={cur ? 'page' : undefined}><span className="rail-n">{d ? <Icon name="check" size={14} /> : i + 1}</span><span>{p({ ar: x.ar, en: x.title })}</span><small className="num">{x.min}′</small></a></li> })}</ol>
        {sec.quiz?.length > 0 && <a className="btn sm ghost" href={`#quiz-${c.id}-${sec.id}`}><Icon name="quiz" size={16} />{t('quiz')} · {sec.quiz.length}</a>}
      </div>
    </aside>
  </div>
}
