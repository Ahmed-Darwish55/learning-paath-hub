/* InstallSim — install Ubuntu Server 14.04 yourself, screen by screen, exactly as in the course video (lesson 1.6).
   - A monitor shows the real text installer (purple background, white dialogs, red cursor) driven by the keyboard
     (↑ ↓ ← → Tab Space Enter Esc) or by tapping; on phones an on-screen keypad does the same.
   - Every screen reacts like the real one, including wrong choices (no boot disk, invalid hostname, weak password…).
   - Beside it, a guide explains the current screen in فصحى, says what to pick, and can show the frame from the video.
   - It ends on the first boot: kernel lines, login, then a shell on YOUR new server (hostname, user, chosen software)
     running on the same simulated Linux as the Lab (src/lib/lab.js).
   Progress is saved on this device (learningHub.installSim). Deep link: #install-<stage> (e.g. #install-part). */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../icons/index.jsx'
import { screen, STAGES, STAGE_START, DEFAULTS, TASKS, bootLog } from '../lib/installSim.js'
import { COACH, WHY } from '../lib/installCoach.js'
import { makeVM, run, prompt as psPrompt } from '../lib/lab.js'

const KEY = 'learningHub.installSim'
const BASE = import.meta.env.BASE_URL
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s?.id ? s : null } catch { return null } }
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode */ } }
const stageIdx = st => Math.max(0, STAGES.findIndex(s => s.id === st))

/* buttons at the bottom of a dialog, as the real installer shows them */
function buttonsOf(sp) {
  const b = []
  if (sp.back && sp.kind !== 'check') b.push({ k: 'back', label: '<Go Back>' })
  if (sp.kind === 'yesno') b.push({ k: 'yes', label: '<Yes>' }, { k: 'no', label: '<No>' })
  if (sp.kind === 'input' || sp.kind === 'note' || sp.kind === 'check') b.push({ k: 'cont', label: '<Continue>' })
  return b
}
function freshUi(sp) {
  const btns = buttonsOf(sp)
  const btn = sp.kind === 'yesno' ? btns.findIndex(b => b.k === (sp.def === 0 ? 'yes' : 'no')) : sp.kind === 'note' ? btns.length - 1 : 0
  return { sel: sp.def ?? 0, btn: Math.max(0, btn), focus: ['yesno', 'note'].includes(sp.kind) ? 'btns' : 'body', val: sp.value ?? '', chk: [] }
}
function initial(start) {
  if (start && STAGE_START[start]) return { id: STAGE_START[start], ans: { ...DEFAULTS }, jumped: true }
  return load() || { id: 'off', ans: {} }
}

export default function InstallSim({ start }) {
  const { p, isAr } = useT()
  const [sim, setSim] = useState(() => initial(start))
  const sp = useMemo(() => screen(sim.id, sim.ans), [sim.id, sim.ans])
  const [ui, setUi] = useState(() => freshUi(sp))
  const [ref, setRef] = useState(false)          // "show the frame from the video"
  const [fast, setFast] = useState(false)        // skip waiting on progress screens
  const scr = useRef(), mon = useRef(), coach = useRef(), inputRef = useRef()
  useEffect(() => { save(sim) }, [sim])
  useEffect(() => { if (start && STAGE_START[start]) { const s = { id: STAGE_START[start], ans: { ...DEFAULTS, ...sim.ans }, jumped: true }; setSim(s); setUi(freshUi(screen(s.id, s.ans))) } }, [start]) // eslint-disable-line

  const goTo = useCallback((next, patch) => {
    if (!next) return
    const [id, add] = Array.isArray(next) ? next : [next, null]
    setSim(s => { const ans = { ...s.ans, ...(patch || {}), ...(add || {}) }; const n = { ...s, id, ans }; setUi(freshUi(screen(id, ans))); return n })
  }, [])
  const goBack = useCallback(() => { if (sp.back) { sfx.back(); goTo(sp.back) } }, [sp, goTo])

  /* ---- the one place every key and tap ends up ---- */
  const press = useCallback(k => {
    const btns = buttonsOf(sp)
    const items = sp.items || []
    const blank = i => typeof items[i] === 'string' && !items[i].trim()
    const move = d => setUi(u => { let s = u.sel; do { s = Math.max(0, Math.min(items.length - 1, s + d)) } while (blank(s) && s > 0 && s < items.length - 1); return { ...u, sel: s, focus: 'body' } })
    const choose = i => { sfx.key(); const n = sp.go(i, sim.ans); goTo(n, sp.save ? sp.save(i) : null) }
    const submit = () => {
      if (sp.kind === 'input') { sfx.key(); goTo(sp.go(ui.val, sim.ans), { _last: ui.val }) }
      else if (sp.kind === 'check') { sfx.key(); goTo(sp.go([...ui.chk].sort((a, b) => a - b), sim.ans)) }
      else if (sp.kind === 'list' || sp.kind === 'iso' || sp.kind === 'bios') choose(ui.sel)
      else { sfx.key(); goTo(sp.go(0, sim.ans)) }
    }
    const act = () => {
      if (ui.focus === 'body' || !btns.length) return submit()
      const b = btns[ui.btn]
      if (!b) return
      if (b.k === 'back') return goBack()
      if (b.k === 'yes') { sfx.key(); return goTo(sp.go(0, sim.ans)) }
      if (b.k === 'no') { sfx.key(); return goTo(sp.go(1, sim.ans)) }
      return submit()
    }
    switch (sp.kind) {
      case 'off': if (k === 'power') { sfx.latch(); goTo('post') } return
      case 'post': if (k === 'f12') { sfx.key(); goTo('biosmenu') } return
      case 'black': if (k) { sfx.key(); goTo(sp.go()) } return
      case 'memtest': if (k === 'esc') { sfx.back(); goTo('post') } return
      case 'detect': if (k === 'esc') return goBack(); if (k === 'detectkey' || k === 'enter') { sfx.key(); goTo(sp.go()) } return
      case 'progress': case 'console': return
    }
    if (k === 'up') return items.length && move(-1)
    if (k === 'down') return items.length && move(1)
    if (k === 'pgup') return items.length && move(-10)
    if (k === 'pgdn') return items.length && move(10)
    if (k === 'esc') return goBack()
    if (k === 'tab' || k === 'right' || k === 'left') {
      if (!btns.length) return
      const bodyFocusable = ['list', 'input', 'check'].includes(sp.kind)
      setUi(u => {
        if (k === 'tab') { // forward: list/field → first button → … → back to the list/field
          if (u.focus === 'body') return { ...u, focus: 'btns', btn: 0 }
          if (u.btn < btns.length - 1) return { ...u, btn: u.btn + 1 }
          return bodyFocusable ? { ...u, focus: 'body' } : { ...u, btn: 0 }
        }
        if (u.focus === 'body' && sp.kind !== 'yesno') return u
        const d = k === 'right' ? 1 : -1
        return { ...u, focus: 'btns', btn: Math.max(0, Math.min(btns.length - 1, u.btn + d)) }
      })
      sfx.key(); return
    }
    if (k === 'space') {
      if (sp.kind === 'check' && ui.focus === 'body') { sfx.key(); setUi(u => ({ ...u, chk: u.chk.includes(u.sel) ? u.chk.filter(x => x !== u.sel) : [...u.chk, u.sel] })); return }
      if (ui.focus === 'btns') return act()
      return
    }
    if (k === 'enter') return act()
  }, [sp, ui, sim.ans, goTo, goBack])

  /* keyboard: only while the monitor has focus (so the page keeps its own keys) */
  const onKey = e => {
    if (sp.kind === 'console') return // the console has its own input
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Tab: 'tab', Enter: 'enter', ' ': 'space', Escape: 'esc', F12: 'f12', PageUp: 'pgup', PageDown: 'pgdn' }
    let k = map[e.key]
    if (sp.kind === 'input' && e.target === inputRef.current && (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return // typing
    if (sp.kind === 'black' && e.key.length === 1) k = 'any'
    if (sp.kind === 'detect' && /^[zжζ]$/i.test(e.key)) k = 'detectkey'
    if (sp.kind === 'post' && (e.key === 'F12' || e.key.toLowerCase() === 'b')) k = 'f12'
    if (!k) return
    e.preventDefault(); e.stopPropagation(); press(k)
  }
  const focusScreen = () => { if (sp.kind === 'input') inputRef.current?.focus({ preventScroll: true }); else scr.current?.focus({ preventScroll: true }) }
  useEffect(() => { if (sim.id !== 'off' && sp.kind !== 'console') focusScreen() }, [sim.id]) // eslint-disable-line

  /* POST: a few seconds to press F12, then it boots from the (empty) disk, like a real PC */
  const [postLeft, setPostLeft] = useState(0)
  useEffect(() => {
    if (sp.kind !== 'post') return
    let left = 60; setPostLeft(left)
    const t = setInterval(() => { left -= 1; setPostLeft(left); if (left <= 0) { clearInterval(t); goTo('nodisk') } }, 100)
    return () => clearInterval(t)
  }, [sim.id]) // eslint-disable-line

  /* progress screens fill on their own */
  const [prog, setProg] = useState(0)
  useEffect(() => {
    if (sp.kind !== 'progress') return
    let v = 0; setProg(0)
    const dur = fast ? 600 : sp.dur || 2000
    const t = setInterval(() => { v = Math.min(1, v + 60 / dur * (0.6 + Math.random() * 0.8)); setProg(v); if (v >= 1) { clearInterval(t); setTimeout(() => goTo(sp.go(0, sim.ans)), 260) } }, 60)
    return () => clearInterval(t)
  }, [sim.id, fast]) // eslint-disable-line

  /* power on / reboot: CRT-style turn on */
  useLayoutEffect(() => {
    const el = scr.current; if (!el || reduce()) return
    if (sim.id === 'post' || sim.id === 'console') {
      gsap.fromTo(el.querySelector('.is-crt'), { scaleY: 0.006, scaleX: 0.6, filter: 'brightness(4)' }, { scaleY: 1, scaleX: 1, filter: 'brightness(1)', duration: 0.55, ease: 'expo.out', clearProps: 'all' })
    }
  }, [sim.id])

  /* the guide: jelly swap when the stage changes */
  const stage = STAGES[stageIdx(sp.st)]
  const lastStage = useRef(stage.id)
  useLayoutEffect(() => {
    if (lastStage.current === stage.id || !coach.current || reduce()) { lastStage.current = stage.id; return }
    lastStage.current = stage.id
    gsap.fromTo(coach.current, { scaleX: 0.94, scaleY: 1.05, opacity: 0.4 }, { scaleX: 1, scaleY: 1, opacity: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)', clearProps: 'transform,opacity' })
    gsap.from(coach.current.querySelectorAll('.isc-line'), { opacity: 0, y: 8, stagger: 0.05, duration: 0.35, ease: 'power2.out', clearProps: 'all' })
  }, [stage.id])

  /* light 3D: the monitor leans a little toward the pointer */
  useEffect(() => {
    const el = mon.current; if (!el || reduce() || matchMedia('(pointer: coarse)').matches) return
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' })
    gsap.set(el, { transformPerspective: 1400 })
    const mv = e => { const r = el.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 4); rx(-((e.clientY - r.top) / r.height - 0.5) * 3) }
    const lv = () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: 1, ease: 'elastic.out(1, 0.5)' })
    el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', lv)
    return () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', lv) }
  }, [])

  /* keep the current stage visible in the strip (scroll the strip only, never the page) */
  const strip = useRef()
  useEffect(() => {
    const box = strip.current, li = box?.querySelector('li.on'); if (!li) return
    const target = li.offsetLeft - box.clientWidth / 2 + li.offsetWidth / 2
    box.scrollTo({ left: target, behavior: reduce() ? 'auto' : 'smooth' })
  }, [sp.st])

  const restart = () => { sfx.whoosh(); const s = { id: 'off', ans: {} }; setSim(s); setUi(freshUi(screen('off', {}))); setRef(false) }
  const jump = st => { const id = STAGE_START[st]; const ans = { ...DEFAULTS, ...sim.ans }; sfx.ping(); setSim({ id, ans, jumped: true }); setUi(freshUi(screen(id, ans))) }
  const full = () => { const el = mon.current?.closest('.isim'); if (!document.fullscreenElement) el?.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.() }

  const c = COACH[stage.id] || COACH.boot
  const why = WHY[sim.id]
  const si = stageIdx(sp.st)

  return <div className="isim" dir={isAr ? 'rtl' : 'ltr'}>
    {/* stage strip: where you are in the whole install */}
    <ol ref={strip} className="isim-strip" aria-label={p({ ar: 'مراحل التثبيت', en: 'Install stages' })}>
      {STAGES.map((s, i) => <li key={s.id} className={i < si ? 'done' : i === si ? 'on' : ''}>
        <button type="button" onClick={() => jump(s.id)} title={p(s.t)}><span className="num">{i < si ? '✓' : i + 1}</span><span className="isim-st">{p(s.t)}</span></button>
      </li>)}
    </ol>

    <div className="isim-grid">
      <div className="isim-mon-wrap">
        <div className="isim-mon" ref={mon}>
          <div className="isim-bezel">
            <div ref={scr} className={'is-screen k-' + sp.kind + (sim.id === 'off' ? ' is-off' : '')} tabIndex={0} onKeyDown={onKey} onClick={e => { if (e.target === e.currentTarget || e.target.classList.contains('is-crt')) focusScreen() }}
              role="application" aria-label={p({ ar: 'شاشة التثبيت. استخدم الأسهم وTab وSpace وEnter', en: 'Installer screen. Use arrows, Tab, Space and Enter' })}>
              <div className="is-crt">
                <Screen sp={sp} id={sim.id} ui={ui} setUi={setUi} press={press} ans={sim.ans} prog={prog} postLeft={postLeft} inputRef={inputRef} goTo={goTo} restart={restart} />
              </div>
              {ref && stage.img && <img className="is-ref" src={BASE + stage.img} alt="" />}
              <i className="is-glare" aria-hidden="true" />
            </div>
          </div>
          <div className="isim-chin"><span className={'isim-led' + (sim.id !== 'off' ? ' on' : '')} /><span className="isim-brand">LAB-PC</span>
            <button type="button" className="isim-pwr" onClick={() => sim.id === 'off' ? press('power') : restart()} title={p({ ar: 'زر التشغيل', en: 'Power' })} aria-label={p({ ar: 'زر التشغيل', en: 'Power' })}><Icon name="shutdown" size={14} /></button>
          </div>
        </div>
        <div className="isim-stand" aria-hidden="true"><i /><b /></div>
        {sp.kind !== 'off' && sp.kind !== 'console' && <Keypad kind={sp.kind} press={press} p={p} />}
      </div>

      <aside className="isim-coach card" ref={coach}>
        <header className="isc-h">
          <span className="isc-n num">{si + 1}<small>/{STAGES.length}</small></span>
          <span className="stack" style={{ gap: 0 }}><small className="muted">{p({ ar: 'المرحلة', en: 'Stage' })}</small><b>{p(stage.t)}</b></span>
          {stage.img && <button type="button" className={'isc-ref' + (ref ? ' on' : '')} onClick={() => { sfx.ping(); setRef(r => !r) }}><Icon name="play" size={14} />{ref ? p({ ar: 'أخفِ شاشة الفيديو', en: 'Hide video frame' }) : p({ ar: 'قارن بشاشة الفيديو', en: 'Compare with the video' })}</button>}
        </header>
        {why && <div className="isc-why isc-line"><Icon name="warning" size={16} /><div><b>{p({ ar: 'ماذا حدث؟', en: 'What happened?' })}</b>{p(why).map((x, i) => <span key={i}>{x}</span>)}</div></div>}
        <ul className="isc-what">{p(c.what).map((x, i) => <li key={i} className="isc-line">{x}</li>)}</ul>
        <div className="isc-pick isc-line"><small>{p({ ar: 'اختر', en: 'Pick' })}</small><b>{p(c.pick)}</b></div>
        <ul className="isc-why2">{p(c.why).map((x, i) => <li key={i} className="isc-line"><Icon name="bulb" size={14} />{x}</li>)}</ul>
        <div className="isc-keys isc-line">
          <span><kbd>↑</kbd><kbd>↓</kbd>{p({ ar: 'تنقّل', en: 'move' })}</span>
          <span><kbd>Tab</kbd>{p({ ar: 'إلى الأزرار', en: 'to buttons' })}</span>
          <span><kbd>Space</kbd>{p({ ar: 'تحديد', en: 'mark' })}</span>
          <span><kbd>Enter</kbd>{p({ ar: 'تنفيذ', en: 'activate' })}</span>
          <span><kbd>Esc</kbd>{p({ ar: 'رجوع', en: 'go back' })}</span>
        </div>
        <footer className="isc-f">
          {sp.kind === 'progress' && sp.dur > 2500 && <button type="button" className="btn sm ghost" onClick={() => setFast(f => !f)}><Icon name="clock" size={14} />{fast ? p({ ar: 'السرعة العادية', en: 'Normal speed' }) : p({ ar: 'تسريع الانتظار', en: 'Speed up waiting' })}</button>}
          <button type="button" className="btn sm ghost" onClick={restart}><Icon name="refresh" size={14} />{p({ ar: 'ابدأ من جديد', en: 'Start over' })}</button>
          <button type="button" className="btn sm ghost" onClick={full}><Icon name="collapse" size={14} />{p({ ar: 'ملء الشاشة', en: 'Full screen' })}</button>
          <a className="btn sm ghost" href={'#lesson-linux-l-1-6'}><Icon name="lesson" size={14} />{p({ ar: 'الدرس 1.6', en: 'Lesson 1.6' })}</a>
        </footer>
      </aside>
    </div>
  </div>
}

/* ------------------------------------------------------------------ on-screen keys (phones, and anyone without a keyboard) */
function Keypad({ kind, press, p }) {
  const keys = kind === 'post' ? [['f12', 'F12', true]]
    : kind === 'black' ? [['enter', p({ ar: 'أي مفتاح', en: 'Any key' }), true]]
    : kind === 'memtest' ? [['esc', 'Esc', true]]
    : kind === 'progress' ? []
    : [['esc', 'Esc'], ['tab', 'Tab'], ['up', '↑'], ['down', '↓'], ['left', '←'], ['right', '→'], ...(kind === 'check' ? [['space', 'Space']] : []), ['enter', 'Enter', true]]
  if (!keys.length) return null
  const tap = (e, k) => {
    e.preventDefault()
    const b = e.currentTarget
    if (!reduce()) gsap.fromTo(b, { scaleX: 1.12, scaleY: 0.86 }, { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)', clearProps: 'transform' })
    press(k)
  }
  return <div className="isim-keys ltr" role="toolbar" aria-label={p({ ar: 'مفاتيح', en: 'Keys' })}>
    {keys.map(([k, l, main]) => <button key={k} type="button" className={'isk' + (main ? ' main' : '') + (k === 'f12' ? ' pulse' : '')} onPointerDown={e => tap(e, k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') tap(e, k) }}>{l}</button>)}
  </div>
}

/* ------------------------------------------------------------------ what the monitor shows */
function Screen({ sp, id, ui, setUi, press, ans, prog, postLeft, inputRef, goTo, restart }) {
  const listRef = useRef()
  useEffect(() => { // keep the cursor row visible inside long lists
    const box = listRef.current; if (!box) return
    const row = box.children[ui.sel]; if (!row) return
    const top = row.offsetTop, bot = top + row.offsetHeight
    if (top < box.scrollTop) box.scrollTop = top
    else if (bot > box.scrollTop + box.clientHeight) box.scrollTop = bot - box.clientHeight
  }, [ui.sel, id])
  const pick = i => { if (ui.sel === i && ui.focus === 'body') press('enter'); else setUi(u => ({ ...u, sel: i, focus: 'body' })) }

  switch (sp.kind) {
    case 'off': return <div className="is-offmsg"><button type="button" className="is-power" aria-label="Power" onClick={() => press('power')}><Icon name="shutdown" size={30} /></button><span>Power</span></div>
    case 'post': return <div className="is-post">
      <div className="is-post-logo">LAB<span>·</span>PC</div>
      <div className="is-post-info">Intel(R) Core(TM) i5 CPU M 520 @ 2.40GHz · Memory Test: 4194304K OK<br />SATA Port 0: Hitachi HTS541612J9SA00 · SATA Port 1: MATSHITA DVD-RAM UJ8A0</div>
      <div className="is-post-keys"><span>&lt;F2&gt; Setup</span><span className="hot">&lt;F12&gt; Boot Menu</span></div>
      <i className="is-post-bar" style={{ width: (postLeft / 60) * 100 + '%' }} />
    </div>
    case 'black': return <pre className="is-black">{sp.lines.join('\n')}<span className="is-cur" /></pre>
    case 'bios': return <div className="is-biosbg">
      <div className="is-bios">
        <div className="is-bios-t"><span>BootMenu</span><b>✕</b></div>
        <div className="is-bios-q"><Icon name="disk" size={16} />Select your Boot Device and press OK.</div>
        <ul className="is-bios-l" role="listbox">{sp.items.map((x, i) => <li key={i} className={ui.sel === i ? 'sel' : ''} onClick={() => pick(i)} role="option" aria-selected={ui.sel === i}>{x}</li>)}</ul>
        <div className="is-bios-b"><button type="button" onClick={() => press('enter')}>OK</button><button type="button" onClick={() => goTo('nodisk')}>Cancel</button></div>
      </div>
    </div>
    case 'iso': return <div className="is-iso">
      <div className="is-iso-logo">ubuntu<i /></div>
      <ul role="listbox">{sp.items.map((x, i) => <li key={i} className={ui.sel === i ? 'sel' : ''} onClick={() => pick(i)} role="option" aria-selected={ui.sel === i}>{x}</li>)}</ul>
      <div className="is-iso-f">F1 Help&nbsp; F2 Language&nbsp; F3 Keymap&nbsp; F4 Modes&nbsp; F5 Accessibility&nbsp; F6 Other Options</div>
    </div>
    case 'memtest': return <MemTest />
    case 'console': return <Console ans={ans} restart={restart} />
    case 'progress': {
      const step = sp.steps[Math.min(sp.steps.length - 1, Math.floor(prog * sp.steps.length))]
      return <div className="is-di"><div className="is-dlg is-prog">
        <div className="is-title">{sp.title}</div>
        <div className="is-bar"><i style={{ width: Math.round(prog * 100) + '%' }} /><span>{Math.round(prog * 100)}%</span></div>
        <div className="is-pmsg">{step}</div>
      </div></div>
    }
  }

  const btns = buttonsOf(sp)
  const Btns = () => <div className={'is-btns' + (btns.length === 1 && sp.kind === 'check' ? ' center' : '')}>
    {btns.map((b, i) => <button key={b.k} type="button" tabIndex={-1} className={'is-btn b-' + b.k + (ui.focus === 'btns' && ui.btn === i ? ' sel' : '')}
      onClick={() => { setUi(u => ({ ...u, focus: 'btns', btn: i })); requestAnimationFrame(() => press('enter')) }}>{b.label}</button>)}
  </div>
  return <div className="is-di">
    <div className={'is-dlg k-' + sp.kind}>
      <div className="is-title">{sp.title}</div>
      <div className="is-body">
        {sp.text?.map((t, i) => <p key={i} className={(sp.center0 && i === 0 ? 'c ' : '') + (!t ? 'gap' : '')}>{t}</p>)}
        {sp.kind === 'detect' && <div className="is-detect">{sp.keys.split(/\s+/).map(k => <button key={k} type="button" tabIndex={-1} onClick={() => press('detectkey')}>{k}</button>)}</div>}
        {sp.prompt && <p className="is-prompt">{sp.prompt}</p>}
        {sp.kind === 'list' && <ul ref={listRef} className={'is-list' + (sp.two ? ' two' : '') + (sp.items.length > 12 ? ' tall' : '')} role="listbox">
          {sp.items.map((x, i) => <li key={i} className={(ui.sel === i ? 'sel' + (ui.focus === 'body' ? '' : ' dim') : '') + (typeof x === 'string' && !x.trim() ? ' blank' : '')} onClick={() => pick(i)} role="option" aria-selected={ui.sel === i}>
            {Array.isArray(x) ? <><span>{x[0]}</span><span className="dash">-</span><span dir="auto">{x[1]}</span></> : x}
          </li>)}
        </ul>}
        {sp.kind === 'check' && <ul ref={listRef} className="is-check" role="listbox" aria-multiselectable="true">
          {sp.items.map((x, i) => <li key={i} className={ui.sel === i && ui.focus === 'body' ? 'sel' : ''} onClick={() => { if (ui.sel === i) press('space'); else setUi(u => ({ ...u, sel: i, focus: 'body' })) }} role="option" aria-selected={ui.chk.includes(i)}>
            <span className="box">[{ui.chk.includes(i) ? '*' : ' '}]</span> {x}
          </li>)}
        </ul>}
        {sp.kind === 'input' && <div className={'is-field' + (ui.focus === 'body' ? ' on' : '')}>
          <input ref={inputRef} className="ltr" type={sp.pw ? 'password' : 'text'} value={ui.val} spellCheck={false} autoComplete="off" autoCapitalize="off" dir="ltr"
            onChange={e => { setUi(u => ({ ...u, val: e.target.value, focus: 'body' })); sfx.key() }} onFocus={() => setUi(u => ({ ...u, focus: 'body' }))} />
          <span className="is-field-v" aria-hidden="true">{sp.pw ? '*'.repeat(ui.val.length) : ui.val}<i className="is-cur" /></span>
        </div>}
      </div>
      <Btns />
    </div>
    <div className="is-help">{sp.kind === 'check' ? '<Tab> moves; <Space> selects; <Enter> activates buttons' : '<Tab> moves; <Space> selects; <Enter> activates buttons'}</div>
  </div>
}

function MemTest() {
  const [t, setT] = useState(0)
  useEffect(() => { const i = setInterval(() => setT(x => x + 1), 120); return () => clearInterval(i) }, [])
  const pct = t % 100, test = Math.floor(t / 100) % 9
  return <pre className="is-mem">{`Memtest86+ 5.01        | Pass ${String(pct).padStart(3)}% ${'#'.repeat(pct / 5)}
Intel Core i5 M 520    | Test ${String((t * 3) % 100).padStart(3)}% ${'#'.repeat(((t * 3) % 100) / 5)}
L1 Cache:   32K        | Test #${test}  [Moving inversions, random pattern]
L2 Cache:  256K        | Testing: 2048K - 3840M  3840M of 3840M
L3 Cache: 3072K        | Pattern:   ${(0x9a3c5e7f + t * 2654435761 >>> 0).toString(16)}
Memory  : 3840M        |
------------------------------------------------------------------------
 WallTime   Cached  RsvdMem   MemMap   Cache  ECC  Test  Pass  Errors
 0:00:${String(Math.floor(t / 8) % 60).padStart(2, '0')}    3840M      52K    e820      on  off   Std     0       0
------------------------------------------------------------------------



(ESC)exit  (c)configuration  (SP)scroll_lock  (CR)scroll_unlock`}</pre>
}

/* ------------------------------------------------------------------ first boot: kernel lines → login → your server */
function osMachine(ans) {
  const user = ans.user || 'ahmed', host = ans.host || 'ubuntu'
  const vm = makeVM({ host })
  if (user !== 'ahmed') { // the lab machine ships with "ahmed": rename everything to the user created in the installer
    const fs = {}
    for (const [k, v] of Object.entries(vm.fs)) {
      const nk = k.replace(/^\/home\/ahmed(?=\/|$)/, '/home/' + user)
      fs[nk] = { ...v, owner: v.owner === 'ahmed' ? user : v.owner, group: v.group === 'ahmed' ? user : v.group }
    }
    vm.fs = fs; vm.users = { root: vm.users.root, [user]: { ...vm.users.ahmed, home: '/home/' + user, groups: [user, 'sudo'] } }
    vm.groups = { ...vm.groups, [user]: 1000 }; delete vm.groups.ahmed
    vm.user = user; vm.cwd = '/home/' + user; vm.env = { ...vm.env, HOME: '/home/' + user, USER: user }
  }
  const put = (p, c) => { vm.fs[p] = { t: 'f', owner: 'root', group: 'root', mode: 0o644, content: c, mtime: new Date().toISOString() } }
  put('/etc/os-release', 'NAME="Ubuntu"\nVERSION="14.04.5 LTS, Trusty Tahr"\nID=ubuntu\nPRETTY_NAME="Ubuntu 14.04.5 LTS"\nVERSION_ID="14.04"\n')
  put('/etc/hostname', host + '\n')
  put('/etc/passwd', `root:x:0:0:root:/root:/bin/bash\n${user}:x:1000:1000:${ans.fullname || user},,,:/home/${user}:/bin/bash\n`)
  const tasks = ans.tasks || []
  vm.pkgs = { coreutils: '8.21', bash: '4.3' }; vm.services = { cron: { active: true, enabled: true } }
  if (tasks.includes(0)) { vm.pkgs['openssh-server'] = '1:6.6p1-2ubuntu2'; vm.services.ssh = { active: true, enabled: true } }
  if (tasks.includes(6)) { vm.pkgs.samba = '2:4.3.11'; vm.services.smbd = { active: true, enabled: true } }
  if (tasks.includes(2)) { vm.pkgs.apache2 = '2.4.7'; vm.pkgs['mysql-server'] = '5.5.62'; vm.services.apache2 = { active: true, enabled: true }; vm.services.mysql = { active: true, enabled: true } }
  if (tasks.includes(1)) { vm.pkgs.bind9 = '1:9.9.5'; vm.services.bind9 = { active: true, enabled: true } }
  if (tasks.includes(5)) { vm.pkgs.cups = '1.7.2'; vm.services.cups = { active: true, enabled: true } }
  if (tasks.includes(4)) { vm.pkgs['postgresql-9.3'] = '9.3.24'; vm.services.postgresql = { active: true, enabled: true } }
  return vm
}

function Console({ ans, restart }) {
  const { p } = useT()
  const log = useMemo(() => bootLog(ans), [ans])
  const [n, setN] = useState(0)                     // boot lines shown
  const [phase, setPhase] = useState('boot')        // boot → login → pass → shell
  const [lines, setLines] = useState([])
  const [val, setVal] = useState('')
  const [who, setWho] = useState('')
  const vmRef = useRef(null), box = useRef(), inp = useRef()
  const host = ans.host || 'ubuntu'
  useEffect(() => {
    if (phase !== 'boot') return
    if (n >= log.length) { setLines(log); setPhase('login'); return }
    const t = setTimeout(() => setN(x => x + 1), n < 3 ? 160 : 45 + Math.random() * 70)
    return () => clearTimeout(t)
  }, [n, phase, log])
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [n, lines, phase])
  useEffect(() => { if (phase !== 'boot') inp.current?.focus({ preventScroll: true }) }, [phase])

  const ps = () => psPrompt(vmRef.current)
  const enter = () => {
    const v = val; setVal('')
    if (phase === 'login') { setWho(v.trim()); setLines(l => [...l, `${host} login: ${v}`]); setPhase('pass'); return }
    if (phase === 'pass') {
      setLines(l => [...l, 'Password: '])
      if (who === (ans.user || '') && v === (ans.pw || '')) {
        sfx.chime()
        vmRef.current = osMachine(ans)
        const tasks = ans.tasks || []
        setLines(l => [...l, '', 'Welcome to Ubuntu 14.04.5 LTS (GNU/Linux 4.4.0-31-generic x86_64)', '', ' * Documentation:  https://help.ubuntu.com/', '', '  System information as of ' + new Date().toUTCString(), '', '  System load:  0.08              Processes:           92', '  Usage of /:   1.4% of 115.11GB  Users logged in:     0', '  Memory usage: 3%                IP address for eth0: 192.168.1.20', '  Swap usage:   0%', '', ...(tasks.includes(0) ? [] : ['  (OpenSSH server was not selected: "ssh" is not installed)', '']), 'The programs included with the Ubuntu system are free software;', 'the exact distribution terms for each program are described in the', 'individual files in /usr/share/doc/*/copyright.', '', 'Ubuntu comes with ABSOLUTELY NO WARRANTY, to the extent permitted by', 'applicable law.', ''])
        setPhase('shell')
        try { localStorage.setItem(KEY + '.done', '1') } catch { /* ignore */ }
      } else {
        sfx.thud()
        setTimeout(() => setLines(l => [...l, '', 'Login incorrect']), 300)
        setPhase('login')
      }
      return
    }
    // shell
    const vm = vmRef.current
    const line = v.trim()
    const head = `${ps()} ${v}`
    if (/^(exit|logout)$/.test(line)) { setLines(l => [...l, head, 'logout', '', `Ubuntu 14.04.5 LTS ${host} tty1`, '']); setPhase('login'); return }
    if (/^(sudo\s+)?(reboot|shutdown\s+-r\s+now)$/.test(line)) { setLines([]); setN(0); setPhase('boot'); return }
    if (/^(sudo\s+)?(poweroff|halt|shutdown(\s+-h)?\s+now)$/.test(line)) { setLines(l => [...l, head, '', 'The system is going down for power off NOW!']); setTimeout(restart, 1400); return }
    if (/^uname\b/.test(line)) { setLines(l => [...l, head, /-r/.test(line) ? '4.4.0-31-generic' : /-a/.test(line) ? `Linux ${host} 4.4.0-31-generic #50~14.04.1-Ubuntu SMP x86_64 x86_64 x86_64 GNU/Linux` : 'Linux']); return }
    if (/^lsb_release\b/.test(line)) { setLines(l => [...l, head, 'No LSB modules are available.', 'Distributor ID:\tUbuntu', 'Description:\tUbuntu 14.04.5 LTS', 'Release:\t14.04', 'Codename:\ttrusty']); return }
    if (/^ssh\b/.test(line) && !vm.pkgs['openssh-server']) { setLines(l => [...l, head, 'The program \'ssh\' is currently not installed. You can install it by typing:', 'sudo apt-get install openssh-client']); return }
    const r = run(vm, v)
    setLines(l => r.clear ? [] : [...l, head, ...r.out])
  }
  const key = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); enter() } else if (phase === 'boot') e.preventDefault() }
  const cur = phase === 'login' ? `${host} login: ` : phase === 'pass' ? 'Password: ' : phase === 'shell' ? ps() + ' ' : ''
  const shown = phase === 'boot' ? log.slice(0, n) : lines
  return <div className="is-con" ref={box} onClick={() => inp.current?.focus({ preventScroll: true })}>
    <pre>{shown.join('\n')}{phase !== 'boot' && <>{'\n'}{cur}<span>{phase === 'pass' ? '' : val}</span><i className="is-cur" /></>}</pre>
    {phase !== 'boot' && <input ref={inp} className="is-con-in" value={val} onChange={e => setVal(e.target.value)} onKeyDown={key} type={phase === 'pass' ? 'password' : 'text'} autoCapitalize="off" autoComplete="off" spellCheck={false} aria-label={phase === 'login' ? 'login' : phase === 'pass' ? 'Password' : p({ ar: 'اكتب أمرًا', en: 'Type a command' })} />}
    {phase === 'shell' && <div className="is-con-tip">{p({ ar: 'أنت الآن داخل السيرفر الذي ثبّتّه. جرّب: hostname و whoami و ls -la و sudo apt update', en: 'You are on the server you just installed. Try: hostname, whoami, ls -la, sudo apt update' })}</div>}
  </div>
}

/* ------------------------------------------------------------------ the card in lesson 1.6 that opens the simulator */
export function SimLauncher() {
  const { p } = useT()
  const done = (() => { try { return localStorage.getItem(KEY + '.done') === '1' } catch { return false } })()
  const saved = load()
  const ref = useRef()
  const [row, setRow] = useState(1)
  useEffect(() => { if (reduce()) return; let k = 0; const seq = [1, 0, 1, 2]; const t = setInterval(() => setRow(seq[++k % seq.length]), 800); return () => clearInterval(t) }, [])
  const where = saved && saved.id !== 'off' ? STAGES[stageIdx(screen(saved.id, saved.ans || {}).st)] : null
  return <section className="card isl" ref={ref}>
    <div className="isl-mon" aria-hidden="true" dir="ltr"><div className="isl-scr"><div className="isl-dlg"><span className="isl-t">[!!] Partition disks</span>{[0, 1, 2].map(i => <i key={i} className={'isl-row' + (row === i ? ' sel' : '')} />)}</div></div></div>
    <div className="isl-tx">
      <small className="eyebrow">{p({ ar: 'محاكاة تفاعلية', en: 'Interactive simulation' })}</small>
      <h2 className="h2">{p({ ar: 'ثبّت Ubuntu Server بنفسك', en: 'Install Ubuntu Server yourself' })}</h2>
      <ul>
        <li>{p({ ar: 'الشاشات نفسها التي في الفيديو، بالترتيب نفسه.', en: 'The same screens as the video, in the same order.' })}</li>
        <li>{p({ ar: 'تتحكم بلوحة المفاتيح كأنك أمام السيرفر.', en: 'Drive it with the keyboard, as if at the server.' })}</li>
        <li>{p({ ar: 'الاختيار الخاطئ يعطي الخطأ الحقيقي، مع شرح الحل.', en: 'Wrong choices give the real error, with the fix.' })}</li>
        <li>{p({ ar: 'في النهاية تدخل إلى سيرفرك وتجرّب الأوامر.', en: 'At the end you log in to your server and run commands.' })}</li>
      </ul>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <a className="btn lime" href="#install"><Icon name="play" size={16} />{where ? p({ ar: 'تابع من: ', en: 'Resume at: ' }) + p(where.t) : p({ ar: 'ابدأ التثبيت', en: 'Start installing' })}</a>
        {done && <span className="chip ok"><Icon name="check" size={14} />{p({ ar: 'أكملتها من قبل', en: 'Completed before' })}</span>}
      </div>
    </div>
  </section>
}
