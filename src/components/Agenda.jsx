/* Agenda — a planner-style notebook page for one lesson.
 * Visual: spiral binding, ruled paper with a margin line, desk-calendar date block, physical index tabs per kind.
 * Motion: the page drops from the binder (3D hinge + bounce), new entries are "inked" in (3D flip + marker sweep),
 * deleted entries tear away (fold + collapse), tabs and kind chips jelly-bounce. All menus use JellyMenu (Apple morph). */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Seg from './Seg.jsx'
import gsap from 'gsap'
import { Icon } from '../icons/index.jsx'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Rich, toast } from './ui.jsx'
import { LiquidButton, droplets } from './liquid/Liquid.jsx'
import { JellyMenu, JellyItem, JellyDivider, JellyPopover, useJelly } from './JellyMenu.jsx'
import { addImage, dropImage, useImage, imageFiles, MAX_IMGS } from '../lib/noteImages.js'
import { KINDS, kindOf, startReview, timeOf, dayOf } from '../lib/notebook.js'

const KCOL = { note: '#5ccf9b', key: '#e3c64a', question: '#3fae86', todo: '#22c37a' }

export function KindDot({ k, size = 30, done }) {
  const kd = kindOf(k)
  return <span className={'ag-dot k-' + k + (done ? ' done' : '')} style={{ width: size, height: size }} aria-hidden><Icon name={done ? 'check' : kd.icon} size={Math.round(size * 0.55)} accent="none" /></span>
}

/** Press squish — a card gives under the finger and springs back (Apple-style). */
function squish(ev) {
  if (reduce() || ev.target.closest('button, a, textarea, input, [role=menu]')) return
  const el = ev.currentTarget
  gsap.killTweensOf(el)
  gsap.to(el, { scale: 0.975, duration: 0.12, ease: 'power2.out' })
  const up = () => { gsap.to(el, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)', clearProps: 'transform' }); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
}

/** A picture inside an entry. Tapping it turns the thumbnail itself into the big view (jelly morph, mid-screen). */
function Big({ id, alt }) {
  const v = useImage(id), { close } = useJelly()
  return <figure className="ag-big">
    {v ? <img src={v.src} alt={alt} /> : <span className="ag-img-wait" />}
    <button type="button" className="ibtn round ag-big-x" onClick={close} aria-label="close"><Icon name="close" size={18} accent="none" /></button>
  </figure>
}
function Thumb({ id, alt, onRemove, zoom = true }) {
  const v = useImage(id)
  const pic = v ? <img src={v.src} alt="" draggable={false} /> : <span className="ag-img-wait" aria-hidden />
  return <span className="ag-thumb">
    {zoom
      ? <JellyPopover width={Math.min(980, (typeof window !== 'undefined' ? window.innerWidth : 980) - 24)} side="center" align="center" label={alt} className="ag-big-pop"
          trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="ag-thumb-b" {...props} onClick={toggle} aria-label={alt}>{pic}</button>}>
          <Big id={id} alt={alt} />
        </JellyPopover>
      : <span className="ag-thumb-b">{pic}</span>}
    {onRemove && <button type="button" className="ag-thumb-x" onClick={onRemove} aria-label="remove"><Icon name="close" size={12} accent="none" /></button>}
  </span>
}
export function Pics({ ids, onRemove, zoom, label }) {
  if (!ids?.length) return null
  return <div className={'ag-pics n' + Math.min(ids.length, 3)}>{ids.map((id, i) => <Thumb key={id} id={id} zoom={zoom} alt={label + ' ' + (i + 1)} onRemove={onRemove ? () => onRemove(id) : undefined} />)}</div>
}
/** Hidden file input + the visible button that opens it. */
function PicButton({ onFiles, label, compact }) {
  const inp = useRef()
  return <>
    <input ref={inp} type="file" accept="image/*" multiple hidden onChange={ev => { onFiles(imageFiles(ev.target.files)); ev.target.value = '' }} />
    <button type="button" className={'ag-pic-btn' + (compact ? ' sm' : '')} onClick={() => inp.current?.click()} aria-label={label}><Icon name="image" size={18} accent="none" />{!compact && <span>{label}</span>}</button>
  </>
}
/** Shared picture state for the compose box and the edit box: adds files (shrunk), paste and drop. */
function usePics(initial = []) {
  const { p } = useT()
  const [ids, setIds] = useState(initial)
  const [busy, setBusy] = useState(0)
  const take = async files => {
    const room = MAX_IMGS - ids.length
    if (!files.length) return
    if (room <= 0) { toast(p({ ar: `الحد الأقصى ${MAX_IMGS} صور لكل ملاحظة`, en: `Up to ${MAX_IMGS} pictures per entry` })); return }
    const list = files.slice(0, room); setBusy(b => b + list.length)
    for (const f of list) {
      try { const id = await addImage(f); setIds(x => [...x, id]) } catch { toast(p({ ar: 'تعذّر فتح هذه الصورة', en: 'Could not open this picture' })) }
      setBusy(b => b - 1)
    }
  }
  const onPaste = ev => { const f = imageFiles([...(ev.clipboardData?.items || [])].map(i => i.kind === 'file' ? i.getAsFile() : null)); if (f.length) { ev.preventDefault(); take(f) } }
  const onDrop = ev => { const f = imageFiles(ev.dataTransfer?.files); if (f.length) { ev.preventDefault(); take(f) } }
  return { ids, setIds, busy, take, onPaste, onDrop }
}

/** One entry card (used by the lesson agenda and the course notebook). */
export function Entry({ e, onUpdate, onDelete, compact, extra }) {
  const { p, lang } = useT()
  const li = useRef(), ansBox = useRef()
  const [edit, setEdit] = useState(false)
  const [txt, setTxt] = useState(e.text)
  const ep = usePics(e.imgs || [])
  const [answering, setAnswering] = useState(false)
  const [ans, setAns] = useState(e.ans || '')
  const kd = kindOf(e.k)
  const isQ = e.k === 'question'
  const checkable = e.k === 'todo' || isQ
  const toggleDone = ev => {
    const btn = ev.currentTarget
    if (!reduce()) gsap.fromTo(btn, { scale: 0.7 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' })
    if (!e.done) droplets(btn, KCOL[e.k], 3)
    onUpdate({ done: !e.done })
  }
  const remove = () => {
    const el = li.current
    const done = () => { (e.imgs || []).forEach(dropImage); onDelete() }
    if (!el || reduce()) { done(); return }
    gsap.timeline({ onComplete: done })
      .to(el, { rotateX: -75, y: -6, opacity: 0, transformOrigin: '50% 0%', duration: 0.38, ease: 'power2.in' })
      .to(el, { height: 0, paddingBlock: 0, borderWidth: 0, duration: 0.28, ease: 'power2.inOut' }, '-=0.08')
  }
  const save = () => {
    const v = txt.trim(); if (!v && !ep.ids.length) return
    ;(e.imgs || []).filter(id => !ep.ids.includes(id)).forEach(dropImage)
    onUpdate({ text: v, imgs: ep.ids.length ? ep.ids : null }); setEdit(false)
  }
  const cancelEdit = () => { ep.ids.filter(id => !(e.imgs || []).includes(id)).forEach(dropImage); ep.setIds(e.imgs || []); setTxt(e.text); setEdit(false) }
  const picLabel = p({ ar: 'صورة', en: 'Picture' })
  const openAnswer = () => { setAns(e.ans || ''); setAnswering(true) }
  const saveAns = () => {
    const v = ans.trim(); onUpdate({ ans: v || null, done: !!v }); setAnswering(false)
    if (v) requestAnimationFrame(() => { const b = ansBox.current; if (b && !reduce()) gsap.fromTo(b, { height: 0, opacity: 0, y: -8 }, { height: 'auto', opacity: 1, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.7)', clearProps: 'all' }) })
  }
  return <li ref={li} className={'ag-e k-' + e.k + (e.done ? ' is-done' : '') + (e.pin ? ' is-pin' : '') + (compact ? ' compact' : '')} data-id={e.id} style={{ '--kc': KCOL[e.k] }}>
    <div className="ag-card" onPointerDown={squish}>
      {e.pin && <span className="ag-tape" aria-hidden />}
      <div className="ag-row">
        {checkable
          ? <button type="button" className="ag-check" aria-pressed={!!e.done} aria-label={p({ ar: e.done ? 'أعِدها مفتوحة' : 'حدّدها كمنجزة', en: e.done ? 'Reopen' : 'Mark done' })} onClick={toggleDone}><KindDot k={e.k} done={e.done} size={34} /></button>
          : <KindDot k={e.k} size={34} />}
        <div className="ag-meta">
          <b className="ag-kind">{p({ ar: kd.ar, en: kd.en })}</b>
          <span className="ag-when num" dir="ltr">{timeOf(e.at)} · {dayOf(e.at, lang)}</span>
        </div>
        <JellyMenu align="end" width={190} label={p({ ar: 'خيارات الملاحظة', en: 'Entry options' })} trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="ibtn round ag-more" aria-label="more" {...props} onClick={toggle}><Icon name="more" size={18} /></button>}>
          <JellyItem icon="edit" onSelect={() => { setTxt(e.text); ep.setIds(e.imgs || []); setEdit(true) }}>{p({ ar: 'تعديل', en: 'Edit' })}</JellyItem>
          {isQ && <JellyItem icon="reply" onSelect={openAnswer}>{p({ ar: e.ans ? 'عدّل الإجابة' : 'اكتب الإجابة', en: e.ans ? 'Edit answer' : 'Write the answer' })}</JellyItem>}
          <JellyItem icon="flag" checked={!!e.pin} onSelect={() => onUpdate({ pin: !e.pin })}>{p({ ar: e.pin ? 'إلغاء التثبيت' : 'ثبّتها في الأعلى', en: e.pin ? 'Unpin' : 'Pin to top' })}</JellyItem>
          <JellyItem icon="calendar" checked={!!e.rv} onSelect={() => { onUpdate({ rv: e.rv ? null : startReview() }); toast(p(e.rv ? { ar: 'أُزيلت من المراجعة', en: 'Removed from review' } : { ar: 'ستظهر لك للمراجعة غدًا', en: 'You will review it tomorrow' })) }}>{p({ ar: e.rv ? 'أزلها من المراجعة' : 'أضفها إلى المراجعة', en: e.rv ? 'Remove from review' : 'Add to review' })}</JellyItem>
          {checkable && <JellyItem icon="check-circle" checked={!!e.done} onSelect={() => onUpdate({ done: !e.done })}>{p({ ar: 'منجزة', en: 'Done' })}</JellyItem>}
          <JellyDivider />
          <JellyItem icon="warning" tone="danger" onSelect={remove}>{p({ ar: 'حذف', en: 'Delete' })}</JellyItem>
        </JellyMenu>
      </div>
      {edit
        ? <div className="ag-edit" onDragOver={ev => ev.preventDefault()} onDrop={ep.onDrop}><textarea value={txt} rows={3} autoFocus onPaste={ep.onPaste} onChange={ev => setTxt(ev.target.value)} onKeyDown={ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) save(); if (ev.key === 'Escape') cancelEdit() }} />
            <Pics ids={ep.ids} zoom={false} label={picLabel} onRemove={id => ep.setIds(x => x.filter(y => y !== id))} />
            <div className="row"><button type="button" className="btn sm" onClick={save} disabled={ep.busy > 0}><Icon name="check" size={16} />{p({ ar: 'احفظ', en: 'Save' })}</button><button type="button" className="btn sm ghost" onClick={cancelEdit}>{p({ ar: 'إلغاء', en: 'Cancel' })}</button><PicButton compact onFiles={ep.take} label={p({ ar: 'أضف صورة', en: 'Add picture' })} /></div></div>
        : <>{e.text && <p className="ag-txt"><Rich text={e.text} /></p>}<Pics ids={e.imgs} label={picLabel} /></>}
      {(e.pin || e.rv || extra) && <div className="ag-tags">
        {e.pin && <span className="ag-tag pin"><Icon name="flag" size={12} accent="none" />{p({ ar: 'مثبّتة', en: 'Pinned' })}</span>}
        {e.rv && <span className="ag-tag rv"><Icon name="calendar" size={12} accent="none" />{p({ ar: 'مراجعة', en: 'Review' })} <span className="num" dir="ltr">{e.rv.due.slice(5)}</span></span>}
        {extra}
      </div>}
      {isQ && !answering && e.ans && <div className="ag-ans" ref={ansBox}><span className="ag-ans-l"><Icon name="reply" size={14} accent="none" />{p({ ar: 'الإجابة', en: 'Answer' })}</span><p><Rich text={e.ans} /></p></div>}
      {isQ && answering && <div className="ag-ans editing"><textarea value={ans} rows={2} autoFocus placeholder={p({ ar: 'الإجابة التي عرفتها …', en: 'The answer you found …' })} onChange={ev => setAns(ev.target.value)} onKeyDown={ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) saveAns(); if (ev.key === 'Escape') setAnswering(false) }} />
          <div className="row"><button type="button" className="btn sm" onClick={saveAns}><Icon name="check" size={16} />{p({ ar: 'احفظ الإجابة', en: 'Save answer' })}</button><button type="button" className="btn sm ghost" onClick={() => setAnswering(false)}>{p({ ar: 'إلغاء', en: 'Cancel' })}</button></div></div>}
      {isQ && !answering && !e.ans && !edit && <button type="button" className="ag-ans-cta" onClick={openAnswer}><Icon name="reply" size={15} accent="none" />{p({ ar: 'عرفت الإجابة؟ اكتبها هنا', en: 'Found the answer? Write it here' })}</button>}
    </div>
  </li>
}

/** Animate freshly inserted entries (ink-in) — call with the list element and the new id. */
function inkIn(listEl, id) {
  const el = listEl?.querySelector(`[data-id="${id}"]`); if (!el || reduce()) return
  gsap.timeline()
    .fromTo(el, { rotateX: 70, y: -18, opacity: 0, transformOrigin: '50% 0%' }, { rotateX: 0, y: 0, opacity: 1, duration: 0.7, ease: 'elastic.out(1, 0.6)', clearProps: 'transform,opacity' })
    .fromTo(el, { '--ink': 0 }, { '--ink': 1, duration: 0.6, ease: 'power2.out' }, 0.1)
    .to(el, { '--ink': 0, duration: 0.8, ease: 'power1.in' }, 1.3)
}

export default function Agenda({ entries = [], onAdd, onUpdate, onDelete, title, subtitle, courseHref }) {
  const { p, lang } = useT()
  const [kind, setKind] = useState('note')
  const [filter, setFilter] = useState('all')
  const [txt, setTxt] = useState('')
  const cp = usePics([])
  const page = useRef(), list = useRef(), chips = useRef(), lastNew = useRef(null), tabs = useRef()
  const now = new Date()
  const counts = useMemo(() => Object.fromEntries(KINDS.map(k => [k.id, entries.filter(e => e.k === k.id).length])), [entries])
  const shown = useMemo(() => [...entries].filter(e => filter === 'all' || e.k === filter).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || String(b.at).localeCompare(String(a.at))), [entries, filter])
  const kd = kindOf(kind)

  // page drops from the binder (3D hinge)
  useLayoutEffect(() => {
    const el = page.current; if (!el || reduce()) return
    const tw = gsap.fromTo(el, { rotateX: -24, y: -10, opacity: 0.4, transformOrigin: '50% 0%' }, { rotateX: 0, y: 0, opacity: 1, duration: 1.1, ease: 'elastic.out(1, 0.55)', clearProps: 'transform,opacity' })
    return () => tw.kill()
  }, [])
  // cards cascade in on first paint (3D flip from the binder)
  useLayoutEffect(() => {
    const l = list.current; if (!l || reduce()) return
    const tw = gsap.fromTo(l.children, { rotateX: -38, y: -14, opacity: 0, transformOrigin: '50% 0%' }, { rotateX: 0, y: 0, opacity: 1, duration: 0.8, ease: 'elastic.out(1, 0.7)', stagger: 0.06, delay: 0.25, clearProps: 'transform,opacity' })
    return () => tw.kill()
  }, [])
  // voice dictation (Web Speech API) — Chrome/Edge/Safari incl. iPhone + Android
  const [listening, setListening] = useState(false)
  const rec = useRef(null), base = useRef('')
  const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null
  useEffect(() => () => rec.current?.abort?.(), [])
  const dictate = () => {
    if (listening) { rec.current?.stop(); return }
    if (!SR) return
    const r = new SR(); rec.current = r
    r.lang = lang === 'ar' ? 'ar-EG' : 'en-US'; r.interimResults = true; r.continuous = true
    base.current = txt ? txt.replace(/\s*$/, ' ') : ''
    r.onresult = ev => { let out = ''; for (let i = 0; i < ev.results.length; i++) out += ev.results[i][0].transcript; setTxt(base.current + out) }
    r.onend = () => setListening(false)
    r.onerror = ev => { setListening(false); if (ev.error === 'not-allowed') toast(p({ ar: 'يجب السماح باستخدام الميكروفون من المتصفح', en: 'Allow the microphone in the browser' })) }
    try { r.start(); setListening(true) } catch { setListening(false) }
  }
  useLayoutEffect(() => { if (lastNew.current) { inkIn(list.current, lastNew.current); lastNew.current = null } }, [entries])

  const pickTab = (id, ev) => {
    setFilter(id)
    if (ev && !reduce()) gsap.fromTo(ev.currentTarget, { x: 0 }, { keyframes: [{ x: lang === 'ar' ? -6 : 6, duration: 0.12, ease: 'power2.out' }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' }] })
    if (list.current && !reduce()) gsap.fromTo(list.current.children, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.03, ease: 'power2.out', clearProps: 'opacity,transform' })
  }
  const add = () => {
    const v = txt.trim(); if ((!v && !cp.ids.length) || cp.busy) return
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    lastNew.current = id
    onAdd({ id, k: kind, text: v, ...(cp.ids.length ? { imgs: cp.ids } : {}) })
    setTxt(''); cp.setIds([])
    if (filter !== 'all' && filter !== kind) setFilter('all')
    if (listening) rec.current?.stop()
  }

  return <section className={'agenda' + (entries.length ? '' : ' ag-none')} aria-label={p({ ar: 'أجندة الدرس', en: 'Lesson agenda' })}>
    <Seg className={'ag-fseg f-' + filter} size="sm" ariaLabel={p({ ar: 'تصفية', en: 'Filter' })} value={filter} onChange={id => pickTab(id)}
      items={[{ id: 'all', icon: 'lesson', label: p({ ar: 'الكل', en: 'All' }), count: entries.length }, ...KINDS.map(k => ({ id: k.id, icon: k.icon, label: p({ ar: k.ar, en: k.en }), count: counts[k.id] }))]} />
    <div className="ag-tabs" ref={tabs} role="tablist" aria-label={p({ ar: 'تصفية ملاحظاتك', en: 'Filter your notes' })}>
      <span className="ag-tabs-l">{p({ ar: 'اعرض من ملاحظاتك', en: 'Show from your notes' })}</span>
      <button type="button" role="tab" aria-selected={filter === 'all'} title={p({ ar: 'كل ما كتبته في هذا الدرس', en: 'Everything you wrote in this lesson' })} className={'ag-tab all' + (filter === 'all' ? ' on' : '')} onClick={e => pickTab('all', e)}><Icon name="lesson" size={15} accent="none" /><span>{p({ ar: 'الكل', en: 'All' })}</span><b className="num">{entries.length}</b></button>
      {KINDS.map(k => <button key={k.id} type="button" role="tab" aria-selected={filter === k.id} title={p({ ar: 'اعرض فقط: ' + k.ar, en: 'Show only: ' + k.en })} aria-label={p({ ar: k.ar, en: k.en })} className={'ag-tab k-' + k.id + (filter === k.id ? ' on' : '')} style={{ '--kc': KCOL[k.id] }} onClick={e => pickTab(k.id, e)}><Icon name={k.icon} size={15} accent="none" /><span>{p({ ar: k.ar, en: k.en })}</span><b className="num">{counts[k.id]}</b></button>)}
    </div>
    <div className="ag-page" ref={page}>
      <div className="ag-binder" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</div>
      <header className="ag-head">
        <div className="ag-date" aria-hidden>
          <span className="ag-date-top">{now.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long' })}</span>
          <b className="num">{now.getDate()}</b>
          <span className="ag-date-bot">{now.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long' })}</span>
        </div>
        <div className="ag-title">
          <span className="eyebrow"><Icon name="edit" size={15} />{p({ ar: 'أجندة الدرس', en: 'Lesson agenda' })}</span>
          <h2 className="h2">{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        {courseHref && <a className="btn sm ghost ag-book-link" href={courseHref}><Icon name="lesson" size={16} />{p({ ar: 'دفتر الكورس كله', en: 'Whole course notebook' })}</a>}
      </header>

      <div className="ag-compose" style={{ '--kc': KCOL[kind] }} onDragOver={ev => ev.preventDefault()} onDrop={cp.onDrop}>
        <Seg className={'ag-kseg k-' + kind} ariaLabel={p({ ar: 'نوع الملاحظة', en: 'Entry type' })} value={kind} onChange={setKind}
          items={KINDS.map(k => ({ id: k.id, icon: k.icon, label: p({ ar: k.ar, en: k.en }) }))} />
        <div className="ag-input">
          <textarea rows={2} value={txt} onPaste={cp.onPaste} placeholder={p({ ar: kd.hintAr, en: kd.hintEn }) + ' …'} aria-label={p({ ar: 'اكتب الملاحظة', en: 'Write the entry' })}
            onChange={e => setTxt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add() }} />
          <Pics ids={cp.ids} zoom={false} label={p({ ar: 'صورة', en: 'Picture' })} onRemove={id => { dropImage(id); cp.setIds(x => x.filter(y => y !== id)) }} />
          {cp.busy > 0 && <span className="ag-pic-busy muted"><i className="ag-img-wait" aria-hidden />{p({ ar: 'تجهيز الصورة…', en: 'Preparing the picture…' })}</span>}
          <div className="ag-actions">
          <PicButton onFiles={cp.take} label={p({ ar: 'صورة', en: 'Picture' })} />
          {SR && <button type="button" className={'ag-mic' + (listening ? ' on' : '')} aria-pressed={listening} aria-label={p({ ar: listening ? 'أوقف التسجيل' : 'اكتب بصوتك', en: listening ? 'Stop dictation' : 'Dictate' })} onClick={dictate}>
            <i className="ag-mic-wave" aria-hidden /><i className="ag-mic-wave w2" aria-hidden /><Icon name="mic" size={18} accent="none" /><span>{listening ? p({ ar: 'أستمع إليك…', en: 'Listening…' }) : p({ ar: 'بصوتك', en: 'Voice' })}</span></button>}
          <LiquidButton size="sm" color={{ note: 'info', key: 'gold', question: 'violet', todo: 'ok' }[kind]} icon="plus" label={p({ ar: 'إضافة', en: 'Add' })} doneLabel={p({ ar: 'أُضيفت', en: 'Added' })} revert={700} disabled={(!txt.trim() && !cp.ids.length) || cp.busy > 0} onAction={add} />
          </div>
        </div>
        <small className="muted ag-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> {p({ ar: 'للإضافة السريعة', en: 'to add quickly' })} · {p({ ar: 'الصق صورة أو اسحبها إلى هنا', en: 'Paste or drop a picture here' })}</small>
      </div>

      {shown.length
        ? <ol className="ag-list" ref={list}>{shown.map(e => <Entry key={e.id} e={e} onUpdate={patch => onUpdate(e.id, patch)} onDelete={() => onDelete(e.id)} />)}</ol>
        : <div className="ag-empty">
            <svg viewBox="0 0 160 110" width="160" height="110" aria-hidden className="ag-empty-art">
              <rect x="22" y="14" width="96" height="80" rx="8" className="pa" />
              <path d="M34 34h70M34 48h70M34 62h52M34 76h40" className="ln" />
              <path d="M116 22l22-10 6 12-22 10z" className="pen" /><path d="M116 22l-6 14 12-2" className="pen" />
              <circle cx="130" cy="84" r="12" className="dot" /><path d="M125 84l4 4 7-8" className="ck" />
            </svg>
            <b>{filter === 'all' ? p({ ar: 'الصفحة ما زالت فارغة', en: 'This page is still empty' }) : p({ ar: 'لا يوجد شيء من هذا النوع', en: 'Nothing of this type yet' })}</b>
            <span className="muted">{p({ ar: 'اختر النوع واكتب أول سطر. كل شيء يُحفظ على جهازك.', en: 'Pick a type and write the first line. Everything is saved on this device.' })}</span>
          </div>}
    </div>
  </section>
}
