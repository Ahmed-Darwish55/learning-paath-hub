/* ============================================================================================================
 * «وضع التركيز» (Focus mode) — the lesson as something you play, not a page you scroll.
 * Opened from the lesson page; onExit brings the learner back to the full page.
 * The explanation runs like the words of a song: one idea at a time in the middle of the screen, lit as you read
 * it, the ideas you passed fading up and away, the next one waiting just below. It moves by itself at a reading
 * pace (or stops and waits for you), can read itself aloud, and every stop of the lesson ends with its question
 * right in the flow. Nothing of the old lesson is lost: commands, pictures, tips, the video at the right minute,
 * notes, the quiz, and the full lesson page are all one tap away.
 * ============================================================================================================ */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { Rich, toast, copyText } from '../components/ui.jsx'
import Agenda from '../components/Agenda.jsx'
import NotFound from '../views/NotFound.jsx'
import { lessonsOf, lessonUrl, atUrl, lessonNo } from '../lib/data.js'
import { isDone, doneKey } from '../lib/progress.js'
import { reduce, shake } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { ft, useFtAvailable } from '../lib/floatTerm.js'
import { droplets } from '../components/liquid/Liquid.jsx'
import { buildBeats, beatSecs, stopStarts } from './beats.js'
import Cover, { toneVars } from './Cover.jsx'
import { np, useNp } from './np.js'
import { PopSheet, Ring, PlayGlyph } from './kit.jsx'
import StopFigure from '../components/lesson/StopFigure.jsx'

const BASE = import.meta.env.BASE_URL || './'
const SPEEDS = [0.75, 1, 1.25, 1.5]
const coldStart = typeof performance !== 'undefined' ? performance.now() : 0

/* ---------------------------------------------------------------- read aloud */
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
let voices = []
const loadVoices = () => { voices = synth?.getVoices?.() || [] }
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices) }
const voiceFor = lang => voices.find(v => v.lang?.toLowerCase().startsWith(lang === 'ar' ? 'ar' : 'en'))
const beatText = b => b.k === 'item' ? `${b.t}. ${b.d}` : b.k === 'stop' ? b.text : b.k === 'check' ? b.q : b.k === 'tip' || b.k === 'warn' || b.k === 'work' || b.k === 'p' || b.k === 'lead' ? b.text : b.k === 'img' ? b.cap : b.k === 'fig' ? (b.fig.cap ? (b.fig.cap[document.documentElement.lang === 'en' ? 'en' : 'ar'] || '') : '') : ''
const clean = s => String(s || '').replace(/`/g, '')

export default function Player({ data, store, route, onExit }) {
  const { p, lang } = useT()
  const c = data.courses[route.course]
  const all = c ? lessonsOf(c) : []
  const idx = all.findIndex(x => x.id === route.lesson)
  const l = all[idx]
  if (!l) return <NotFound />
  return <PlayerInner key={c.id + l.id} data={data} store={store} c={c} l={l} all={all} idx={idx} p={p} lang={lang} onExit={onExit} />
}

function PlayerInner({ data, store, c, l, all, idx, p, lang, onExit }) {
  const key = doneKey(c.id, l.id)
  const beats = useMemo(() => buildBeats(c, l, lang), [c, l, lang])
  const stops = useMemo(() => stopStarts(beats), [beats])
  const saved = np.get()
  const resume = saved.c === c.id && saved.l === l.id && saved.beat < beats.length
  const [i, setI] = useState(resume ? saved.beat : 0)
  const autoplay = !!onExit || performance.now() - coldStart > 2500 || !!np.from
  const [playing, setPlaying] = useState(resume ? (saved.playing || autoplay) : autoplay)
  const nps = useNp()
  const speed = nps.speed || 1, voice = !!nps.voice
  const [answers, setAnswers] = useState({}) // beat index → chosen option
  const marks = store.state.ch?.[key] || {}
  const done = isDone(store.state, c.id, l.id)
  const next = all[idx + 1], prev = all[idx - 1]
  const b = beats[i]
  const secs = beatSecs(b, lang) / speed
  const waits = !isFinite(secs)
  const curStop = [...stops].reverse().find(s => s.i <= i) || stops[0]
  const chapter = (l.chapters || []).find(ch => ch.id === curStop?.ch)

  /* keep the shared «now playing» in step, so the mini player shows this lesson everywhere */
  useEffect(() => {
    np.set({ c: c.id, l: l.id, beat: i, total: beats.length, playing, title: p({ ar: l.ar, en: l.title }), course: p(c.title), chapter: curStop?.text || '', icon: c.icon, no: lessonNo(l.si, l.li) })
  }, [i, playing, lang])
  useEffect(() => { store.set('last', `#lesson-${c.id}-${l.id}`) }, [])
  // the mini player's buttons reach the player through the shared state
  useEffect(() => np.sub(s => { if (s.c === c.id && s.l === l.id && s.playing !== playingRef.current) setPlaying(s.playing) }), [])
  const playingRef = useRef(playing); playingRef.current = playing

  /* ---------------------------------------------------------------- marks */
  const markStop = useCallback(chId => { if (chId && chId !== 'all' && chId !== '_end' && !marks[chId]) store.setChapter(key, chId, 'ok') }, [marks, key])
  const gated = beats.filter(x => x.k === 'check')
  const openChecks = gated.filter(x => !marks[x.ch] && answers[x.i] !== x.a)
  const finish = useCallback(() => {
    if (done) return
    if (openChecks.length) return
    beats.forEach(x => { if (x.last && x.k !== 'check') markStop(x.ch) })
    store.toggleDone(key)
  }, [done, openChecks.length, beats])

  /* ---------------------------------------------------------------- moving between beats */
  const go = useCallback((n, how) => {
    const k = Math.max(0, Math.min(beats.length - 1, n))
    if (k === i) return
    if (k > i && beats[i].last && beats[i].k !== 'check') markStop(beats[i].ch)
    if (how !== 'auto') sfx.ping()
    setI(k)
  }, [i, beats, markStop])
  useEffect(() => { if (b.k === 'end') finish() }, [i])

  /* the clock: a beat stays for its reading time, then the next one rises. Pausing keeps the remainder. */
  const left = useRef(null), started = useRef(0), tmr = useRef()
  useEffect(() => { left.current = null }, [i, speed])
  useEffect(() => {
    clearTimeout(tmr.current)
    if (!playing || waits) return
    if (voice && synth && beatText(b)) return // the voice decides when the line ends
    const ms = left.current ?? secs * 1000
    started.current = performance.now()
    tmr.current = setTimeout(() => go(i + 1, 'auto'), ms)
    return () => { clearTimeout(tmr.current); left.current = Math.max(0, ms - (performance.now() - started.current)) }
  }, [playing, i, secs, waits, voice])

  /* read aloud */
  useEffect(() => {
    if (!synth) return
    synth.cancel()
    if (!voice || !playing) return
    const t = clean(beatText(b)); if (!t) return
    const u = new SpeechSynthesisUtterance(t)
    const v = voiceFor(lang); if (v) u.voice = v
    u.lang = lang === 'ar' ? 'ar-SA' : 'en-US'; u.rate = Math.min(1.6, 0.95 * speed)
    u.onend = () => { if (playingRef.current && !waits) go(i + 1, 'auto') }
    synth.speak(u)
    return () => { u.onend = null; synth.cancel() }
  }, [voice, playing, i, speed, lang])
  useEffect(() => () => synth?.cancel(), [])

  /* ---------------------------------------------------------------- the words column follows the current line */
  const lyr = useRef(), col = useRef()
  const center = useCallback((instant) => {
    const box = lyr.current, cl = col.current; if (!box || !cl) return
    const el = cl.querySelector(`[data-i="${i}"]`); if (!el) return
    const anchor = box.clientHeight * (innerWidth < 900 ? 0.3 : 0.36)
    box.style.setProperty('--lyr-h', box.clientHeight + 'px')
    const tall = el.classList.contains('ly-fig') && el.offsetHeight > box.clientHeight * 0.5
    const y = tall ? box.clientHeight * 0.13 - el.offsetTop : anchor - el.offsetTop - Math.min(el.offsetHeight, box.clientHeight * 0.5) / 2
    if (instant || reduce()) gsap.set(cl, { y }); else gsap.to(cl, { y, duration: 0.95, ease: 'expo.out', overwrite: 'auto' })
  }, [i])
  useLayoutEffect(() => { center(!col.current?.dataset.ready); if (col.current) col.current.dataset.ready = '1' }, [i, center])
  useEffect(() => { const r = () => center(true); addEventListener('resize', r); return () => removeEventListener('resize', r) }, [center])

  /* swipe / wheel over the words steps through them */
  useEffect(() => {
    const box = lyr.current; if (!box) return
    let acc = 0, lock = 0, y0 = null
    /* a tall drawing scrolls inside itself first; the step happens once it reaches its end */
    const inner = (e, d) => { const sc = e.target.closest?.('.ly-fig.cur .sf'); return !!sc && sc.scrollHeight > sc.clientHeight + 2 && (d > 0 ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2 : sc.scrollTop > 2) }
    const step = d => { const now = performance.now(); if (now - lock < 260) return; lock = now; go(i + d) }
    const wheel = e => { if (inner(e, e.deltaY)) return; e.preventDefault(); acc += e.deltaY; if (Math.abs(acc) > 40) { step(acc > 0 ? 1 : -1); acc = 0 } }
    const ts = e => { y0 = e.touches[0].clientY }
    const tm = e => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (inner(e, -dy)) { y0 = e.touches[0].clientY; return } if (Math.abs(dy) > 46) { step(dy < 0 ? 1 : -1); y0 = e.touches[0].clientY } e.preventDefault() }
    const te = () => { y0 = null }
    box.addEventListener('wheel', wheel, { passive: false }); box.addEventListener('touchstart', ts, { passive: true }); box.addEventListener('touchmove', tm, { passive: false }); box.addEventListener('touchend', te)
    return () => { box.removeEventListener('wheel', wheel); box.removeEventListener('touchstart', ts); box.removeEventListener('touchmove', tm); box.removeEventListener('touchend', te) }
  }, [go, i])

  /* keyboard: space, arrows, escape */
  useEffect(() => {
    const k = e => {
      if (document.querySelector('.pl-pop') || e.target.closest('input,textarea,[contenteditable]')) return
      if (e.key === ' ') { e.preventDefault(); setPlaying(v => !v) }
      else if (e.key === 'ArrowDown' || e.key === 'j') go(i + 1)
      else if (e.key === 'ArrowUp' || e.key === 'k') go(i - 1)
      else if (e.key === 'Escape') collapse()
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [i, go])

  /* ---------------------------------------------------------------- grow out of the mini player / fold back into it */
  const root = useRef()
  useLayoutEffect(() => {
    const el = root.current; if (!el) return
    const r = np.from; np.from = null
    if (reduce()) return
    if (r) {
      const W = innerWidth, H = innerHeight
      gsap.fromTo(el, { clipPath: `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round 28px)` },
        { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.7, ease: 'expo.inOut', clearProps: 'clipPath' })
      gsap.fromTo(el.querySelectorAll('.np-top, .np-ctrl, .np-art'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.25, ease: 'power3.out', stagger: 0.05, clearProps: 'all' })
    } else {
      gsap.fromTo(el, { opacity: 0, scale: 1.02 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out', clearProps: 'opacity,transform' }) // not 'all': that would also wipe the course colours in the inline style
    }
  }, [])
  const collapse = () => {
    const el = root.current
    // back to the page underneath (the one the learner came from), or to the course when the lesson was opened by link
    const leave = () => { np.collapsing = true; if (np.depth > 0) history.back(); else location.hash = '#course-' + c.id }
    if (onExit) { // Focus mode: fade back to the full lesson page underneath
      setPlaying(false)
      if (!el || reduce()) return onExit()
      return gsap.to(el, { opacity: 0, scale: 1.02, duration: 0.4, ease: 'power2.in', onComplete: onExit })
    }
    if (!el || reduce()) return leave()
    const W = innerWidth, H = innerHeight
    const mw = Math.min(W - 24, 560), mh = 62, left = (W - mw) / 2, top = H - mh - (W < 900 ? 96 : 26)
    gsap.to(el, { clipPath: `inset(${top}px ${W - left - mw}px ${H - top - mh}px ${left}px round 31px)`, duration: 0.55, ease: 'expo.inOut', onComplete: leave })
    gsap.to(el.querySelectorAll('.np-lyrics, .np-top, .np-ctrl, .np-art'), { opacity: 0, duration: 0.3, ease: 'power2.in' })
  }

  /* ---------------------------------------------------------------- answers */
  const answer = (bt, k, el) => {
    if (answers[bt.i] === bt.a) return
    setAnswers(a => ({ ...a, [bt.i]: k }))
    if (k === bt.a) {
      sfx.chime(); droplets(el, '#4be3b5', 4)
      store.setChapter(key, bt.ch, 'ok')
      setTimeout(() => { setPlaying(true); go(bt.i + 1, 'auto') }, 1100)
    } else { sfx.back(); shake(el) }
  }

  const prog = beats.length > 1 ? i / (beats.length - 1) : 0
  const stopOf = n => stops.findIndex(s => s.i > n) - 1
  const curStopN = (() => { const k = stopOf(i); return k < 0 ? stops.length - 1 : k })()
  /* arriving at a stop: its dot on the line lights up and grows, and a small card names the stop */
  const asks = useMemo(() => new Set(beats.filter(x => x.k === 'check').map(x => x.ch)), [beats])
  const [arrive, setArrive] = useState(0)
  const lastStop = useRef(curStopN)
  useEffect(() => {
    if (lastStop.current === curStopN) return
    lastStop.current = curStopN
    setArrive(a => a + 1)
    const t = setTimeout(() => setArrive(0), 2600)
    return () => clearTimeout(t)
  }, [curStopN])
  const videoHref = chapter?.at ? atUrl(c, l, chapter.at) : lessonUrl(c, l)
  const canRun = useFtAvailable()

  const line = (x, n) => {
    const st = n === i ? 'cur' : n < i ? 'past' : n === i + 1 ? 'next' : 'far'
    const dist = Math.min(4, Math.abs(n - i))
    const cls = `ly ly-${x.k} ${st}`
    const style = { '--d': dist, '--dur': (isFinite(beatSecs(x, lang)) ? beatSecs(x, lang) / speed : 0) + 's' }
    const tap = () => { if (n !== i) { go(n); if (!playing) setPlaying(true) } }
    const runBar = n === i && !waits && <i className="ly-run" key={'r' + i + speed} />
    switch (x.k) {
      case 'stop': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}>
        <span className="ly-stop-n num">{x.n}<small>/{x.of}</small></span>
        <span className="ly-stop-t">{x.text}</span>{x.at && <span className="ly-at num" dir="ltr">{x.at}</span>}</div>
      case 'p': case 'lead': return <p key={n} data-i={n} className={cls} style={style} onClick={tap}><span className="ly-txt"><Rich text={x.text} /></span>{runBar}</p>
      case 'item': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}>
        <b className="ly-term" dir="auto">{x.t}</b><span className="ly-txt"><Rich text={x.d} /></span>{runBar}</div>
      case 'tip': case 'warn': case 'work': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}>
        <span className="ly-badge"><Icon name={x.k === 'tip' ? 'bulb' : x.k === 'warn' ? 'warning' : 'briefcase'} size={16} accent="none" />{x.k === 'tip' ? p({ ar: 'لمسة', en: 'Tip' }) : x.k === 'warn' ? p({ ar: 'انتبه', en: 'Careful' }) : p({ ar: 'في عملنا', en: 'At work' })}</span>
        <span className="ly-txt"><Rich text={x.text} /></span>{runBar}</div>
      case 'img': return <figure key={n} data-i={n} className={cls} style={style} onClick={tap}><img src={BASE + x.src} alt={x.cap} loading="lazy" />{x.cap && <figcaption><Rich text={x.cap} /></figcaption>}{runBar}</figure>
      case 'fig': return <div key={n} data-i={n} className={cls + ' ly-fig'} style={style} onClick={tap}><StopFigure fig={x.fig} />{runBar}</div>
      case 'shots': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}><div className="ly-shots">{x.shots.map((s, k) => <figure key={k}><img src={BASE + s.src} alt={s.cap} loading="lazy" />{s.cap && <figcaption><span className="num">{k + 1}</span> <Rich text={s.cap} /></figcaption>}</figure>)}</div>{runBar}</div>
      case 'cmds': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}>
        <span className="ly-badge"><Icon name="terminal" size={16} accent="none" />{p({ ar: 'جرّب بنفسك', en: 'Try it yourself' })}</span>
        <ul className="ly-cmds">{x.cmds.map((m, k) => <li key={k}><code dir="ltr">{m.c}</code><span>{p(m)}</span>
          <button type="button" className="lg-btn xs" onClick={async e => { e.stopPropagation(); if (await copyText(m.c)) toast(p({ ar: 'نُسخ الأمر', en: 'Copied' })) }} aria-label={p({ ar: 'انسخ', en: 'Copy' })}><Icon name="copy" size={14} accent="none" /></button>
          {canRun && !m.danger && <button type="button" className="lg-btn xs" onClick={e => { e.stopPropagation(); ft.run(m.c) }} aria-label={p({ ar: 'شغّله في الطرفية', en: 'Run in terminal' })}><Icon name="play" size={13} accent="none" /></button>}</li>)}</ul>{runBar}</div>
      case 'deep': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}>
        <span className="ly-badge"><Icon name="sparkle" size={16} accent="none" />{x.what === 'sim' ? p({ ar: 'محاكاة تفاعلية', en: 'Interactive simulator' }) : p({ ar: 'خريطة تفاعلية', en: 'Interactive map' })}</span>
        <span className="ly-txt">{p({ ar: 'هذه المحطة فيها تجربة تفاعلية كاملة. افتحها في صفحة الدرس الكاملة، ثم ارجع وتابع من هنا.', en: 'This stop has a full interactive piece. Open it on the full lesson page, then come back and carry on here.' })}</span>
        {n === i && <span className="ly-acts"><button type="button" className="lg-cap tint" onClick={e => { e.stopPropagation(); (onExit ? onExit() : np.set({ page: key })) }}><Icon name="lesson" size={16} accent="none" />{p({ ar: 'افتح الصفحة الكاملة', en: 'Open the full page' })}</button>
          <button type="button" className="lg-cap" onClick={e => { e.stopPropagation(); setPlaying(true); go(n + 1) }}>{p({ ar: 'تابع', en: 'Continue' })}</button></span>}</div>
      case 'do': return <div key={n} data-i={n} className={cls} style={style} onClick={tap}>
        <span className="ly-badge"><Icon name="task" size={16} accent="none" />{p({ ar: 'نفّذها الآن', en: 'Do it now' })}</span>
        <span className="ly-txt"><Rich text={x.task} /></span>
        {n === i && <span className="ly-acts"><button type="button" className="lg-cap tint" onClick={e => { e.stopPropagation(); sfx.chime(); droplets(e.currentTarget, '#4be3b5'); setPlaying(true); go(n + 1) }}><Icon name="check" size={16} accent="none" />{p({ ar: 'نفّذتها، تابع', en: 'Done, continue' })}</button></span>}</div>
      case 'check': { const got = answers[n], ok = got === x.a || (marks[x.ch] && got == null)
        return <div key={n} data-i={n} className={cls + (ok ? ' ok' : '')} style={style} onClick={tap}>
          <span className="ly-badge"><Icon name="quiz" size={16} accent="none" />{ok ? p({ ar: 'أحسنت', en: 'Nice' }) : p({ ar: 'سؤال المحطة', en: 'Quick check' })}</span>
          <span className="ly-q"><Rich text={x.q} /></span>
          <span className="ly-opts">{(x.o || []).map((o, k) => <button key={k} type="button" disabled={n !== i}
            className={'lg-cap opt' + (got === k ? (k === x.a ? ' right' : ' wrong') : '') + (ok && k === x.a ? ' right' : '')}
            onClick={e => { e.stopPropagation(); answer(x, k, e.currentTarget) }}><span className="opt-k num">{k + 1}</span><Rich text={o} /></button>)}</span>
          {got != null && got !== x.a && <small className="ly-why">{x.hint || p({ ar: 'قريب. اقرأ السطور فوق مرة ثانية وجرّب.', en: 'Close. Read the lines above again and try.' })}</small>}
          {ok && x.why && <small className="ly-why good"><Rich text={x.why} /></small>}
        </div> }
      case 'end': return <div key={n} data-i={n} className={cls} style={style}>
        <End c={c} l={l} next={next} done={done} open={openChecks} beats={beats} p={p} playing={playing} active={n === i}
          onJump={k => go(k)} onNext={() => { if (next) { np.from = null; location.hash = `#lesson-${c.id}-${next.id}` } }} points={x.points} />
      </div>
    }
  }

  const togglePlay = () => { sfx.ping(); if (waits && !playing) { setPlaying(true); return } setPlaying(v => !v) }

  return <div ref={root} className={'np' + (playing ? ' is-playing' : '') + (waits ? ' is-waiting' : '')} style={toneVars(c.id)}>
    <div className="np-amb" aria-hidden><i className="a" /><i className="b" /><i className="c" /></div>
    <header className="np-top">
      <button type="button" className="lg-btn" onClick={collapse} aria-label={onExit ? p({ ar: 'أغلق وضع التركيز', en: 'Close Focus mode' }) : p({ ar: 'صغّر المشغّل', en: 'Minimise the player' })}><Icon name={onExit ? 'close' : 'chevron'} size={20} accent="none" className={onExit ? '' : 'ic-down'} /></button>
      <a className="np-now" href={'#course-' + c.id}>
        <Cover c={c} size={44} round={12} playing={playing} />
        <span><b dir="auto">{p({ ar: l.ar, en: l.title })}</b><small>{p(c.title)} · <span className="num">{lessonNo(l.si, l.li)}</span></small></span>
      </a>
      <PopSheet width={360} title={p({ ar: l.ar, en: l.title })} trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="lg-btn" {...props} onClick={toggle} aria-label={p({ ar: 'خيارات', en: 'Options' })}><Icon name="more" size={20} accent="none" /></button>}>{close => <>
      <div className="pl-menu">
        <button type="button" className="pl-row" onClick={() => { close(); (onExit ? onExit() : np.set({ page: key })) }}><Icon name="lesson" size={20} accent="none" /><span className="pl-row-t">{p({ ar: 'الدرس كاملًا في صفحة', en: 'The full lesson page' })}<small>{p({ ar: 'الرسومات والمحاكاة وكل الأوامر والخطوات', en: 'Drawings, simulators, every command and step' })}</small></span></button>
        <a className="pl-row" href={videoHref} target="_blank" rel="noreferrer"><Icon name="play" size={20} accent="none" /><span className="pl-row-t">{c.read ? p({ ar: 'افتح الدرس الرسمي', en: 'Open the official lesson' }) : l.video ? p({ ar: 'افتح الفيديو', en: 'Open the video' }) : p({ ar: 'افتح المحاضرة في Udemy', en: 'Open the lecture on Udemy' })}<small>{chapter?.at ? p({ ar: 'من دقيقة هذه المحطة', en: 'At this stop’s minute' }) : ''}</small></span></a>
        <a className="pl-row" href={`#quiz-${c.id}-${l.section.id}`}><Icon name="quiz" size={20} accent="none" /><span className="pl-row-t">{p({ ar: 'اختبار القسم', en: 'Section quiz' })}<small>{p(l.section.title)}</small></span></a>
        <a className="pl-row" href={'#notes-' + c.id}><Icon name="edit" size={20} accent="none" /><span className="pl-row-t">{p({ ar: 'دفتر ملاحظات الكورس', en: 'Course notebook' })}</span></a>
        <a className="pl-row" href="#plan"><Icon name="calendar" size={20} accent="none" /><span className="pl-row-t">{p({ ar: 'جدول المذاكرة', en: 'Study planner' })}</span></a>
        <button type="button" className="pl-row" onClick={async () => { if (await copyText(location.href)) toast(p({ ar: 'نُسخ رابط الدرس', en: 'Link copied' })); close() }}><Icon name="copy" size={20} accent="none" /><span className="pl-row-t">{p({ ar: 'انسخ رابط الدرس', en: 'Copy lesson link' })}</span></button>
        <button type="button" className="pl-row" onClick={() => { store.toggleDone(key); close() }}><Icon name="check-circle" size={20} accent="none" /><span className="pl-row-t">{done ? p({ ar: 'أعِد الدرس غير مكتمل', en: 'Mark as not done' }) : p({ ar: 'علّم الدرس كمكتمل', en: 'Mark as done' })}</span></button>
        {prev && <a className="pl-row" href={`#lesson-${c.id}-${prev.id}`}><Icon name="arrow-right" size={20} accent="none" className="ic-back-arrow" /><span className="pl-row-t">{p({ ar: 'الدرس السابق', en: 'Previous lesson' })}<small dir="auto">{p({ ar: prev.ar, en: prev.title })}</small></span></a>}
      </div>
      </>}</PopSheet>
    </header>

    <aside className="np-art">
      <Cover c={c} className="np-cover" playing={playing} round={30} />
      <div className="np-art-t">
        <span className={'np-kicker num' + (arrive > 0 ? ' lit' : '')} key={'k' + curStopN}>{p({ ar: 'المحطة', en: 'Stop' })} {curStopN + 1}/{stops.length}</span>
        <h1 dir="auto">{p({ ar: l.ar, en: l.title })}</h1>
        <p className="np-ch" dir="auto">{curStop?.text}</p>
      </div>
    </aside>

    <main ref={lyr} className="np-lyrics" aria-live="polite">
      <div ref={col} className="np-col">{beats.map(line)}</div>
    </main>

    <footer className="np-ctrl glx">
      <div className="np-scrub" role="slider" aria-label={p({ ar: 'التقدّم في الدرس', en: 'Lesson progress' })} aria-valuemin={0} aria-valuemax={beats.length - 1} aria-valuenow={i}
        onClick={e => { const r = e.currentTarget.getBoundingClientRect(); let f = (e.clientX - r.left) / r.width; if (document.dir === 'rtl') f = 1 - f; const n = Math.round(f * (beats.length - 1)); const s = [...stops].reverse().find(s => s.i <= n); go(s && n - s.i < 3 ? s.i : n) }}>
        <span className="np-track"><i style={{ '--v': prog }} /></span>
        {stops.map((s, k) => <span key={s.i} className={'np-mark' + (marks[s.ch] ? ' done' : '') + (k < curStopN ? ' passed' : '') + (k === curStopN ? ' cur' : '') + (asks.has(s.ch) ? ' q' : '') + (k === curStopN && b.k === 'check' ? ' ask' : '')} style={{ '--x': s.i / Math.max(1, beats.length - 1) }} title={s.text}>
          {k === curStopN && arrive > 0 && <i className="np-ripple" key={arrive} />}
        </span>)}
      </div>
      {arrive > 0 && <div className="np-arrive" key={arrive} aria-hidden="true"><span className="num">{p({ ar: 'المحطة', en: 'Stop' })} {curStopN + 1}</span><b dir="auto">{curStop?.text}</b>{asks.has(curStop?.ch) && <small><Icon name="quiz" size={13} accent="none" />{p({ ar: 'فيها سؤال', en: 'Has a question' })}</small>}</div>}
      <div className="np-times"><span className="num">{p({ ar: 'فكرة', en: 'Idea' })} {i + 1}/{beats.length}</span><span dir="auto" className="np-times-ch">{curStop?.text}</span><span className="num"><Icon name="clock" size={12} accent="none" /> {l.min} {p({ ar: 'د', en: 'min' })}</span></div>
      <div className="np-btns">
        <button type="button" className="lg-btn ghost" onClick={() => np.set({ speed: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] })} aria-label={p({ ar: 'سرعة العرض', en: 'Speed' })}><b className="num">{speed}×</b></button>
        <button type="button" className="lg-btn big" onClick={() => go(curStop && i > curStop.i ? curStop.i : (stops[curStopN - 1]?.i ?? 0))} aria-label={p({ ar: 'المحطة السابقة', en: 'Previous stop' })}><Icon name="chevron" size={22} accent="none" className="ic-prev2" /><Icon name="chevron" size={22} accent="none" className="ic-prev2 b" /></button>
        <button type="button" className={'lg-btn play' + (waits ? ' wait' : '')} onClick={togglePlay} aria-label={playing ? p({ ar: 'إيقاف مؤقت', en: 'Pause' }) : p({ ar: 'تشغيل', en: 'Play' })}><PlayGlyph playing={playing && !waits} size={30} /></button>
        <button type="button" className="lg-btn big" onClick={() => go(stops[curStopN + 1]?.i ?? beats.length - 1)} aria-label={p({ ar: 'المحطة التالية', en: 'Next stop' })}><Icon name="chevron" size={22} accent="none" className="ic-next2" /><Icon name="chevron" size={22} accent="none" className="ic-next2 b" /></button>
        <button type="button" className={'lg-btn ghost' + (voice ? ' on' : '')} disabled={!synth} onClick={() => { const v = !voice; np.set({ voice: v }); if (v) { setPlaying(true); toast(p({ ar: 'سأقرأ لك كل فكرة بصوت مسموع', en: 'I will read each idea aloud' })) } }} aria-pressed={voice} aria-label={p({ ar: 'اقرأ لي', en: 'Read to me' })}><Icon name="speaker" size={20} accent="none" /></button>
      </div>
      <div className="np-row2">
        <a className="lg-cap" href={videoHref} target="_blank" rel="noreferrer"><Icon name="play" size={15} accent="none" />{p({ ar: 'الفيديو', en: 'Video' })}{chapter?.at && <span className="num" dir="ltr">{chapter.at}</span>}</a>
        <PopSheet width={420} title={p({ ar: 'محطات الدرس', en: 'Lesson stops' })} trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="lg-cap" {...props} onClick={toggle}><Icon name="lesson" size={15} accent="none" />{p({ ar: 'المحطات', en: 'Stops' })}</button>}>{close => <>
      <ol className="pl-list">{stops.map((s, k) => <li key={s.i}><button type="button" className={'pl-row' + (k === curStopN ? ' cur' : '')} onClick={() => { close(); go(s.i); setPlaying(true) }}>
        <span className={'pl-dot' + (marks[s.ch] ? ' done' : '')}>{marks[s.ch] ? <Icon name="check" size={14} accent="none" /> : <b className="num">{k + 1}</b>}</span>
        <span className="pl-row-t" dir="auto">{s.text}</span>{s.at && <span className="num muted" dir="ltr">{s.at}</span>}</button></li>)}</ol>
        </>}</PopSheet>
        <PopSheet width={560} className="pl-pop-notes" title={p({ ar: 'ملاحظات الدرس', en: 'Lesson notes' })} trigger={({ ref, props, toggle }) => <button ref={ref} type="button" className="lg-cap" {...props} onClick={toggle}><Icon name="edit" size={15} accent="none" />{p({ ar: 'ملاحظاتي', en: 'My notes' })}{(store.state.book[key] || []).length > 0 && <span className="num pl-count">{store.state.book[key].length}</span>}</button>}>
      <Agenda entries={store.state.book[key] || []} title={p({ ar: l.ar, en: l.title })} subtitle={p({ ar: 'اكتب سؤالًا أو ملاحظة أو مهمة. تُحفظ مع الدرس وتظهر في دفتر الكورس.', en: 'Write a question, note or to-do. Saved with the lesson and in the course notebook.' })} courseHref={'#notes-' + c.id}
        onAdd={e => store.addEntry(key, e)} onUpdate={(id, patch) => store.updEntry(key, id, patch)} onDelete={id => store.delEntry(key, id)} />
        </PopSheet>
      </div>
    </footer>

  </div>
}

/* ---------------------------------------------------------------- the last beat: recap, done, and what plays next */
function End({ c, l, next, done, open, beats, p, playing, active, onJump, onNext, points }) {
  const [cancel, setCancel] = useState(false)
  const auto = active && done && next && !cancel
  useEffect(() => { setCancel(false) }, [l.id])
  useEffect(() => { if (!auto || !playing) return; const t = setTimeout(onNext, 8000); return () => clearTimeout(t) }, [auto, playing])
  return <div className="ly-endbox">
    {done ? <div className="ly-done"><Ring v={1} size={64} stroke={6}><Icon name="check" size={26} accent="none" /></Ring>
      <div><b>{p({ ar: 'أنهيت الدرس', en: 'Lesson finished' })}</b><small>{p({ ar: '+10 نقاط أُضيفت إلى يومك', en: '+10 points added to your day' })}</small></div></div>
      : open.length > 0 && <div className="ly-open"><b>{p({ ar: `بقي ${open.length === 1 ? 'سؤال واحد' : open.length === 2 ? 'سؤالان' : open.length + ' أسئلة'} لتُكمل الدرس`, en: `${open.length} question${open.length > 1 ? 's' : ''} left to finish the lesson` })}</b>
        <span className="ly-acts">{open.map(x => <button key={x.i} type="button" className="lg-cap" onClick={() => onJump(x.i)}><Icon name="quiz" size={15} accent="none" />{p({ ar: 'المحطة', en: 'Stop' })} <span className="num">{(beats.filter(b => b.k === 'stop').findIndex(s => s.ch === x.ch)) + 1}</span></button>)}</span></div>}
    {points?.length > 0 && <div className="ly-recap"><span className="ly-badge"><Icon name="bulb" size={16} accent="none" />{p({ ar: 'الخلاصة', en: 'Recap' })}</span>
      <ul>{points.map((x, k) => <li key={k}><Rich text={x} /></li>)}</ul></div>}
    {next && <button type="button" className={'ly-next glx' + (auto ? ' counting' : '') + (playing ? '' : ' paused')} onClick={onNext}>
      <Cover c={c} size={52} round={14} />
      <span className="ly-next-t"><small>{p({ ar: 'التالي', en: 'Up next' })} · <span className="num">{lessonNo(next.si, next.li)}</span></small><b dir="auto">{p({ ar: next.ar, en: next.title })}</b></span>
      <span className="ly-next-go">{auto ? <span className="ly-count" aria-hidden><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" /></svg></span> : null}<Icon name="play" size={18} accent="none" /></span>
    </button>}
    {auto && <button type="button" className="lg-cap ly-stay" onClick={() => setCancel(true)}>{p({ ar: 'ابقَ هنا', en: 'Stay here' })}</button>}
    {!next && <a className="lg-cap tint" href={'#course-' + c.id}><Icon name="trophy" size={16} accent="none" />{p({ ar: 'آخر درس في الكورس. افتح صفحة الكورس', en: 'Last lesson of the course. Open the course' })}</a>}
  </div>
}
