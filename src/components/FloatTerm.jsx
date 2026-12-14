/* FloatTerm — a terminal that floats with you through the Linux lessons.
   - The penguin shows on Linux pages (Linux course, its lessons and quizzes, the Linux folders map); elsewhere the
     terminal opens from the toolbox (event "hub:term").
   - The dark button at the bottom IS the window: it grows in place into a draggable terminal (Apple jelly),
     its face stays as the window header (+ ✕), and closing runs the exact reverse back into the button.
   - Same simulated Ubuntu as the Lab (src/lib/lab.js): stateful, real errors, Tab completion, history.
   - Every command is explained under the output (what it does, and why Linux refused it + how to fix it).
   - The machine is saved on this device, so files you make stay there between lessons. */
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { Icon } from '../icons/index.jsx'
import { run, complete, prompt } from '../lib/lab.js'
import { ft, loadMachine, saveMachine, newMachine } from '../lib/floatTerm.js'
import { explain, courseCmds, lessonChips } from '../lib/cmdExplain.js'
import { sfx } from '../lib/sfx.js'
import { genie } from '../lib/genie.js'
import { RealTerm, onCommand, typeText, focusTerm, refit } from './realTermLazy.js'
import { linuxAvailable, resetLinux, holdLinux, startLinux, send as sendLinux } from '../lib/realLinux.js'
import { coach, transcript } from '../lib/coach.js'
import { mission as findMission, missionVM, solved, partial, warning, brokeKeep, score, MISSIONS } from '../lib/missions.js'
import { REAL_MISSIONS, realMission, stageMission, stageDone, disk } from '../lib/realMissions.js'
import { aiStatus, ask } from '../lib/ai.js'
import { MiniMd } from './Buddy.jsx'

const MODE_KEY = 'learningHub.ftMode'
let realOk = null // is the real Ubuntu image deployed here? (checked once)

const POS_KEY = 'learningHub.ftPos', EX_KEY = 'learningHub.ftExplain'
const ERR = /^(E:|bash:|.*: (Permission denied|No such file|command not found|Operation not permitted|invalid|cannot|failed|missing|Directory not empty|Is a directory|Not a directory|Authentication failure|connect to host))/
const isPhone = () => !matchMedia('(min-width: 900px)').matches
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export const isLinuxPage = (route, data) => {
  if (route.view === 'rootfs') return true
  if (!['lesson', 'course', 'quiz'].includes(route.view) || !route.course) return false
  const c = data.courses[route.course]
  return route.course === 'linux' || /linux|ubuntu/i.test([c?.title, c?.scope].filter(Boolean).join(' '))
}

export default function FloatTerm({ data, route, hidden, store }) {
  // Ahmed (14 Dec): the penguin stays on the side for every Linux page; everywhere else it is tucked away and the
  // terminal opens from the toolbox (desktop tools button, phone Tools tab). The window itself lives across pages.
  const linux = isLinuxPage(route, data)
  useEffect(() => { ft.setAvailable(linux && !hidden); return () => ft.setAvailable(false) }, [linux, hidden])
  const course = linux && route.course ? data.courses[route.course] : (data.courses.linux || null)
  return <FloatTermInner course={course} lessonId={linux && route.view === 'lesson' ? route.lesson : null} linux={linux} hidden={hidden} store={store} />
}

function FloatTermInner({ course, lessonId, linux, hidden, store }) {
  const { p, lang } = useT()
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState('closed') // closed | opening | open | closing
  const fab = useRef(null), win = useRef(null), body = useRef(null), input = useRef(null)
  const m = useRef(loadMachine())
  const [lines, setLines] = useState(() => m.current.lines.length ? m.current.lines : [{ k: 'sys', text: 'Ubuntu 22.04.4 LTS · testserv · type "help"' }])
  const [cmd, setCmd] = useState('')
  const [hIdx, setHIdx] = useState(-1)
  const [last, setLast] = useState(null)
  const [exOn, setExOn] = useState(() => localStorage.getItem(EX_KEY) !== 'off')
  const [mode, setMode] = useState(() => localStorage.getItem(MODE_KEY) || 'real')
  const [hasReal, setHasReal] = useState(realOk)
  useEffect(() => { if (realOk === null) linuxAvailable().then(v => { realOk = v; setHasReal(v) }) }, [])
  /* ---------- Darwish watching + "Fix the server" missions ---------- */
  const log = useRef([]) // last commands of this session: { line, ok, out }
  const [tip, setTip] = useState(null) // what Darwish says about the last command (coach / hint / mission)
  const [ai, setAi] = useState(null) // { busy, text, err } Darwish AI's longer answer
  const [ms, setMs] = useState(null) // { m, vm, start, hints, done, r, lines }
  const msRef = useRef(null); msRef.current = ms
  const aiCtl = useRef(null)
  const real = ms ? !!ms.m.real && hasReal === true : mode === 'real' && hasReal === true
  const pickMode = m => { setMode(m); localStorage.setItem(MODE_KEY, m) }
  const focusIn = () => (real ? focusTerm() : input.current?.focus({ preventScroll: true }))
  const [arm, setArm] = useState(false) // "new machine" asks once more before wiping
  const known = useMemo(() => courseCmds(course, lessonId), [course, lessonId])
  const chips = useMemo(() => lessonChips(course, lessonId), [course, lessonId])
  useEffect(() => onCommand((line, res) => { setLast({ line, ok: res.ok, ...explain(line, res, known) }); watch(line, res.ok !== false, res.out || '') }), [known])
  const pending = useRef(null)
  const vm = ms?.vm || m.current.vm
  const ps = prompt(vm)

  /* ---------- geometry: the window always lands in the middle of the screen ---------- */
  const [big, setBig] = useState(false)
  const target = useCallback((large = big) => {
    const vw = innerWidth, vh = window.visualViewport?.height || innerHeight
    if (isPhone()) {
      large = large || !!msRef.current // a mission needs the room: ticket + terminal + Darwish
      const w = vw - 20, h = Math.min(Math.round(vh * (large ? 0.86 : 0.62)), large ? vh - 20 : 540)
      return { left: 10, top: Math.max(10, Math.round((vh - h) / 2)), width: w, height: h }
    }
    let s = null; try { s = JSON.parse(localStorage.getItem(POS_KEY) || 'null') } catch {}
    const w = large ? vw - 80 : clamp(s?.width || 680, 380, vw - 24), h = large ? vh - 80 : clamp(s?.height || 460, 280, vh - 24)
    return { left: Math.round((vw - w) / 2), top: Math.round((vh - h) / 2), width: w, height: h }
  }, [big])
  const savePos = () => { if (isPhone() || !win.current || big) return; const r = win.current.getBoundingClientRect(); try { localStorage.setItem(POS_KEY, JSON.stringify({ width: r.width, height: r.height })) } catch {} }

  /* ---------- open: the window flies out of the penguin and unfurls like cloth (reverse genie + ripple) ---------- */
  const doOpen = () => { if (open) return; sfx.whoosh?.(); setOpen(true); setPhase('opening') }
  useLayoutEffect(() => {
    if (phase !== 'opening' || !win.current) return
    const el = win.current, t = target()
    const done = () => { setPhase('open'); focusIn(); setTimeout(refit, 50); if (pending.current) { const c = pending.current; pending.current = null; runLine(c) } }
    gsap.set(el, { ...t, borderRadius: 18, opacity: 1, visibility: 'hidden' })
    if (reduce()) { gsap.set(el, { visibility: 'visible' }); done(); return }
    let alive = true
    const release = holdLinux()
    genie(el, fab.current.getBoundingClientRect(), { open: true, duration: 720, wave: isPhone() ? 7 : 12 }).then(() => {
      release()
      if (!alive) return
      gsap.set(el, { visibility: 'visible' })
      // the cloth settles: a soft overshoot, like fabric landing flat
      gsap.fromTo(el, { scaleX: 1.025, scaleY: 0.975, transformPerspective: 1200, rotationX: 4 }, { scaleX: 1, scaleY: 1, rotationX: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' })
      done()
    })
    return () => { alive = false; release() }
  }, [phase])

  /* ---------- minimise / close: the exact macOS genie back into the penguin ---------- */
  const doClose = () => {
    if (phase !== 'open') return
    sfx.back?.()
    const el = win.current
    savePos(); setPhase('closing')
    if (reduce()) { setOpen(false); setPhase('closed'); return }
    gsap.killTweensOf(el); gsap.set(el, { clearProps: 'transform' })
    const icon = fab.current.getBoundingClientRect()
    const release = holdLinux()
    requestAnimationFrame(() => {
      const run = genie(el, icon, { duration: isPhone() ? 560 : 640 })
      el.style.visibility = 'hidden'
      run.then(() => {
        release()
        setOpen(false); setPhase('closed')
        if (fab.current) gsap.fromTo(fab.current, { scale: 1.22 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)', clearProps: 'scale' })
      })
    })
  }
  const toggleBig = () => {
    if (phase !== 'open') return
    const t = target(!big); setBig(!big)
    gsap.to(win.current, { ...t, duration: 0.55, ease: 'expo.out' })
    gsap.fromTo(win.current, { scaleX: 1, scaleY: 1 }, { keyframes: [{ scaleX: 1.02, scaleY: 0.98, duration: 0.12 }, { scaleX: 1, scaleY: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' }], clearProps: 'scale' })
  }

  /* ---------- drag by the header (with a light 3D lean while moving) ---------- */
  const onDragStart = e => {
    if (phase !== 'open' || e.button > 0 || e.target.closest('button, .ft-lights')) return
    const el = win.current, r = el.getBoundingClientRect()
    const dx = e.clientX - r.left, dy = e.clientY - r.top
    let lx = e.clientX, ly = e.clientY
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.3, ease: 'power3.out' }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.3, ease: 'power3.out' })
    el.classList.add('drag'); e.currentTarget.setPointerCapture?.(e.pointerId)
    const move = ev => {
      const vh = window.visualViewport?.height || innerHeight
      gsap.set(el, { left: clamp(ev.clientX - dx, 8 - r.width * 0.6, innerWidth - r.width * 0.4), top: clamp(ev.clientY - dy, 8, vh - 56) })
      ry(clamp((ev.clientX - lx) * 0.6, -9, 9)); rx(clamp(-(ev.clientY - ly) * 0.5, -7, 7)); lx = ev.clientX; ly = ev.clientY
    }
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up)
      el.classList.remove('drag')
      const b = el.getBoundingClientRect(), vh = window.visualViewport?.height || innerHeight
      gsap.to(el, { rotationX: 0, rotationY: 0, left: clamp(b.left, 8, innerWidth - b.width - 8), top: clamp(b.top, 8, vh - b.height - 8), duration: 0.7, ease: 'elastic.out(1, 0.55)', onComplete: savePos })
    }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  const onResizeStart = e => {
    e.preventDefault(); e.stopPropagation()
    const el = win.current, r = el.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, rtl = document.documentElement.dir === 'rtl'
    const move = ev => {
      const dw = (ev.clientX - sx) * (rtl ? -1 : 1)
      const w = clamp(r.width + dw, 380, innerWidth - 16), h = clamp(r.height + ev.clientY - sy, 280, innerHeight - r.top - 8)
      gsap.set(el, { width: w, height: h, left: rtl ? r.right - w : r.left })
    }
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); savePos() }
    addEventListener('pointermove', move); addEventListener('pointerup', up)
  }
  // phone keyboard: keep the window above it
  useEffect(() => {
    const vv = window.visualViewport; if (!vv || phase !== 'open') return
    const fit = () => { const el = win.current; if (!el) return; const r = el.getBoundingClientRect(); const room = vv.height - 8; if (r.bottom > room) gsap.to(el, { top: Math.max(8, room - r.height), height: Math.min(r.height, room - 8), duration: 0.25 }) }
    vv.addEventListener('resize', fit); return () => vv.removeEventListener('resize', fit)
  }, [phase])

  /* Darwish reads every command (both machines), and in a mission the platform checks the machine itself */
  function watch(line, ok, out) {
    const e = { line: line.trim(), ok, out: String(out) }
    if (!e.line) return
    log.current = [...log.current, e].slice(-30)
    aiCtl.current?.abort(); setAi(null)
    let t = coach({ ...e, recent: log.current })
    const cur = msRef.current
    if (cur && cur.m.real) { setTip(t); if (!cur.done && !cur.prep) { lastKey.current = ''; checkReal(); setTimeout(checkReal, 900) } return }
    if (cur && !cur.done) {
      const mm = cur.m
      if (solved(cur.vm, mm)) {
        const r = score(mm, { hints: cur.hints, secs: Math.round((Date.now() - cur.start) / 1000) })
        store?.setFix?.(mm.id, r)
        setMs({ ...cur, done: true, r }); sfx.chime?.()
        const w = warning(cur.vm, mm)
        t = w ? { kind: 'warn', ar: w.ar, en: w.en } : null
      } else if (brokeKeep(cur.vm, mm)) {
        t = { kind: 'warn', ar: 'انتبه: حذفتَ ملفًا كان يجب أن يبقى. في خادم حقيقي قد يكون هذا سجلًا يحتاجه الفريق. ابدأ المهمة من جديد.', en: 'Careful: you deleted a file that had to stay. On a real server the team may need it. Restart the mission.' }
      } else { const pt = partial(cur.vm, mm); if (pt) t = { kind: 'nice', ar: pt.ar, en: pt.en } }
    }
    setTip(t)
  }
  /* real Ubuntu missions: the platform reads the machine's disk (9p) — after each command and every few seconds,
     since installs keep working after the prompt returns and file contents land with the kernel's writeback */
  const lastKey = useRef('')
  async function checkReal() {
    const cur = msRef.current; if (!cur || !cur.m.real || cur.done || cur.prep) return
    let r = {}
    try { const emu = await startLinux(); r = await cur.m.check(disk(emu.fs9p)) } catch { return }
    const now = msRef.current; if (now !== cur && (now?.m !== cur.m || now?.done)) return
    if (r.solved) {
      const res = score(cur.m, { hints: now.hints, secs: Math.round((Date.now() - now.start) / 1000) })
      store?.setFix?.(cur.m.id, res)
      setMs({ ...now, done: true, r: res }); sfx.chime?.(); setTip(null); lastKey.current = ''
      return
    }
    const t = r.broke ? { kind: 'warn', ar: 'انتبه: حذفتَ ملفًا كان يجب أن يبقى. في خادم حقيقي قد يحتاجه الفريق. ابدأ المهمة من جديد.', en: 'Careful: you deleted a file that had to stay. On a real server the team may need it. Restart the mission.' }
      : r.warn ? { kind: 'warn', ...r.warn } : r.partial ? { kind: 'nice', ...r.partial } : null
    const k = t ? t.kind + t.en : ''
    if (k && k !== lastKey.current) setTip(t)
    lastKey.current = k
  }
  useEffect(() => { if (!ms?.m.real || ms.done || ms.prep) return; const t = setInterval(checkReal, 3000); return () => clearInterval(t) }, [ms?.m, ms?.done, ms?.prep])
  const tryCmd = c => { if (!c) return; if (real) { typeText(c); focusTerm() } else { setCmd(c); input.current?.focus({ preventScroll: true }) } }
  const askDarwish = async () => {
    aiCtl.current?.abort(); const ctl = new AbortController(); aiCtl.current = ctl
    setAi({ busy: true, text: '' })
    const st = await aiStatus()
    if (ctl.signal.aborted) return
    if (!st.ai) { setAi({ busy: false, err: p({ ar: 'Darwish AI غير متاح الآن. التلميح أعلاه كتبه Darwish من قواعده الخاصة.', en: 'Darwish AI is offline right now. The tip above comes from Darwish’s own rules.' }) }); return }
    const cur = msRef.current
    const context = [{ title: 'terminal', text: transcript(log.current) || '(no commands yet)' }]
    if (cur && !cur.done) context.push({ title: 'mission', text: `Ticket: ${cur.m.ticket.en}\nThe learner is troubleshooting. Give ONE next diagnostic step and why. Do NOT give the full fix.` })
    try {
      await ask({ mode: 'terminal', lang, lessonTitle: cur ? cur.m.title.en : undefined, context, signal: ctl.signal,
        question: lang === 'ar' ? 'اقرأ آخر ما كتبتُه في الـ Terminal: ماذا حدث؟ ولماذا؟ وما الخطوة التالية؟' : 'Read my last terminal commands: what happened, why, and what next?',
        onToken: (_, all) => setAi({ busy: true, text: all }) })
      setAi(a => ({ ...a, busy: false }))
    } catch (e) { if (!ctl.signal.aborted) setAi({ busy: false, err: p({ ar: 'تعذّر الوصول إلى Darwish AI. حاول مرة أخرى.', en: 'Could not reach Darwish AI. Try again.' }) }) }
  }
  const startMission = id => {
    const mm = findMission(id) || realMission(id); if (!mm) return
    if (isPhone() && phase === 'open' && win.current) requestAnimationFrame(() => win.current && gsap.to(win.current, { ...target(true), duration: 0.45, ease: 'expo.out' }))
    aiCtl.current?.abort(); setAi(null); log.current = []
    const keep = msRef.current ? msRef.current.lines : lines
    if (mm.real) {
      lastKey.current = ''
      if (hasReal === false) { setTip({ kind: 'warn', ar: 'Ubuntu الحقيقي غير متاح على هذا الموقع الآن. جرّب مهام الجهاز السريع.', en: 'Real Ubuntu is not available on this site right now. Try the quick machine missions.' }); return }
      const tok = {}
      setMs({ m: mm, vm: null, start: Date.now(), hints: 0, done: false, lines: keep, prep: tok })
      setTip(null)
      startLinux().then(async emu => {
        const st = stageMission(emu.fs9p, mm)
        sendLinux('\x03'); await new Promise(r => setTimeout(r, 150)); sendLinux(st.cmd + '\r')
        for (let i = 0; i < 150 && !stageDone(emu.fs9p, st); i++) await new Promise(r => setTimeout(r, 200))
        const cur = msRef.current; if (cur?.prep !== tok) return
        setMs({ ...cur, prep: null, start: Date.now() })
        setTip({ kind: 'mission', ar: 'الخادم جاهز ومعطّل فعلًا. اقرأ التذكرة وافحص بنفسك: كل أمر هنا حقيقي، والمنصة تقرأ قرص الخادم بعد كل خطوة.', en: 'The server is ready and really broken. Read the ticket and inspect: every command here is real, and the platform reads the server disk after each step.' })
        setTimeout(focusTerm, 100)
      }).catch(() => { setMs(null); setTip({ kind: 'warn', ar: 'تعذّر تشغيل Ubuntu الحقيقي. تحقق من الاتصال ثم حاول مجددًا.', en: 'Could not start the real Ubuntu. Check your connection and try again.' }) })
      return
    }
    setMs({ m: mm, vm: missionVM(mm), start: Date.now(), hints: 0, done: false, lines: keep })
    setLines([{ k: 'sys', text: `ssh ahmed@portal-srv · ${mm.title.en}` }])
    setTip({ kind: 'mission', ar: 'اقرأ التذكرة، ثم افحص الخادم بنفسك. سأراقب كل أمر، والمنصة ستتحقق من الخادم بعد كل خطوة.', en: 'Read the ticket, then inspect the server yourself. I watch every command, and the platform checks the server after each step.' })
    setCmd('')
  }
  const endMission = () => {
    const cur = msRef.current; if (!cur) return
    setMs(null); setTip(null); setAi(null); log.current = []
    setLines(cur.lines?.length ? cur.lines : [{ k: 'sys', text: 'Ubuntu 22.04.4 LTS · testserv' }])
  }
  const takeHint = () => {
    const cur = msRef.current; if (!cur || cur.done) return
    // skip hints whose step the learner already did (their command was run), so a hint never repeats their own move
    const ran = new Set(log.current.map(e => e.line.replace(/\s+/g, ' ')))
    if (cur.hints >= cur.m.hints.length) return
    let i = cur.step || 0
    while (i < cur.m.hints.length - 1 && ran.has(cur.m.hints[i].cmd)) i++
    const h = cur.m.hints[i]
    setMs({ ...cur, hints: cur.hints + 1, step: i + 1 })
    setTip({ kind: 'hint', n: i + 1, ar: h.ar, en: h.en, try: h.cmd })
  }
  const nextMission = () => { const L = ms?.m.real ? REAL_MISSIONS : MISSIONS; const i = L.findIndex(x => x.id === ms?.m.id); const nx = L[(i + 1) % L.length]; startMission(nx.id) }
  // the missions page (and anything else) starts a mission: open the window if needed, then begin
  useEffect(() => {
    const on = e => { const id = String(e.detail || ''); if (phase !== 'open') doOpen(); startMission(id) }
    addEventListener('hub:mission', on); return () => removeEventListener('hub:mission', on)
  })
  const [clock, setClock] = useState(0)
  useEffect(() => { if (!ms || ms.done) return; const t = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(t) }, [ms])
  const secs = ms ? Math.round(((ms.done ? ms.start + (ms.r?.secs || 0) * 1000 : clock || Date.now()) - ms.start) / 1000) : 0
  const mmss = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

  /* ---------- the terminal ---------- */
  const exec = line => {
    const r = run(vm, line)
    const out = r.out.map(text => ({ k: ERR.test(text) ? 'err' : 'out', text }))
    setLines(ls => { const next = [...(r.clear ? [] : ls), { k: 'in', p: ps, text: line }, ...out].slice(-300); if (!msRef.current) saveMachine(vm, next); return next })
    if (line.trim()) { setLast({ line: line.trim(), ok: r.ok !== false, ...explain(line, r, known) }); if (r.ok === false) sfx.thud?.(); watch(line, r.ok !== false, r.out.join('\n')) }
  }
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = body.current.scrollHeight }, [lines, last, exOn])
  // ▶ next to a lesson command: open (if needed) and run it here
  useEffect(() => {
    const on = e => { const c = String(e.detail || '').trim(); if (!c) return; if (phase === 'open') { runLine(c); focusIn() } else { pending.current = c; doOpen() } }
    addEventListener('ft:run', on); return () => removeEventListener('ft:run', on)
  })
  // phones: the penguin is not parked over the page any more; the Tools tab opens the terminal ("hub:term")
  useEffect(() => {
    const on = () => { if (phase !== 'open') doOpen(); else focusIn() }
    addEventListener('hub:term', on); return () => removeEventListener('hub:term', on)
  })
  useEffect(() => { const k = e => { if (e.key === 'Escape' && phase === 'open' && win.current?.contains(document.activeElement)) doClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  const onKey = e => {
    if (e.key === 'Enter') { e.preventDefault(); const v = cmd; setCmd(''); setHIdx(-1); exec(v); return }
    if (e.key === 'Tab') { e.preventDefault(); const r = complete(vm, cmd); if (r.hits.length > 1 && r.line === cmd) setLines(ls => [...ls, { k: 'in', p: ps, text: cmd }, { k: 'out', text: r.hits.join('  ') }]); setCmd(r.line); return }
    if (e.key === 'ArrowUp') { e.preventDefault(); const h = vm.history; if (!h.length) return; const i = hIdx < 0 ? h.length - 1 : Math.max(0, hIdx - 1); setHIdx(i); setCmd(h[i]); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); const h = vm.history; if (hIdx < 0) return; const i = hIdx + 1; if (i >= h.length) { setHIdx(-1); setCmd('') } else { setHIdx(i); setCmd(h[i]) } return }
    if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]) }
  }
  const runLine = c => (real ? typeText(c + '\r') : exec(c))
  const reset = () => {
    if (!arm) { setArm(true); setTimeout(() => setArm(false), 2600); return }
    setArm(false); setLast(null)
    if (msRef.current) { startMission(msRef.current.m.id); return }
    if (real) { resetLinux().then(() => setTimeout(() => typeText(' clear\r'), 200)); return }
    m.current = newMachine()
    setLines([{ k: 'sys', text: lang === 'ar' ? 'جهاز جديد: كل الملفات عادت إلى البداية.' : 'Fresh machine: everything is back to the start.' }])
  }
  const toggleEx = () => setExOn(v => { localStorage.setItem(EX_KEY, v ? 'off' : 'on'); return !v })
  const SEQ = { Tab: '\t', '↑': '\x1b[A', '↓': '\x1b[B', '←': '\x1b[D', '→': '\x1b[C', Esc: '\x1b', 'Ctrl+C': '\x03', 'Ctrl+X': '\x18', 'Ctrl+O': '\x0f', '&&': ' && ' }
  const key = k => { if (real) { typeText(SEQ[k] ?? k); return }
     if (k === 'Tab') onKey({ key: 'Tab', preventDefault() {} }); else if (k === '↑') onKey({ key: 'ArrowUp', preventDefault() {} }); else if (k === '↓') onKey({ key: 'ArrowDown', preventDefault() {} }); else setCmd(c => c + (k === '&&' ? ' && ' : k)); input.current?.focus({ preventScroll: true }) }

  const label = p({ ar: 'الـ Terminal', en: 'Terminal' })

  return <>
    <button ref={fab} type="button" className={'ft-peng' + (open ? ' running' : '') + (!linux && !open ? ' away' : '') + (hidden ? ' hid' : '')} onClick={() => (phase === 'open' ? doClose() : doOpen())} aria-expanded={open}
      aria-label={p({ ar: 'الـ Terminal: جرّب أي أمر دون مغادرة الدرس', en: 'Terminal: try any command without leaving the lesson' })} title={p({ ar: 'الـ Terminal', en: 'Terminal' })}>
      <Penguin />
    </button>
    {open && <section ref={win} className={'ft-win ' + phase + (big ? ' big' : '')} role="dialog" aria-label={label} onClick={e => { if (!e.target.closest('button, a, .ft-chips, .ft-ex') && !getSelection()?.toString()) focusIn() }}>
      <header className="ft-head" onPointerDown={onDragStart} onDoubleClick={e => { if (!e.target.closest('button, .ft-lights')) toggleBig() }}>
        <span className="ft-lights" dir="ltr">
          <button type="button" className="ft-l red" onClick={doClose} aria-label={p({ ar: 'أغلق', en: 'Close' })} title={p({ ar: 'أغلق', en: 'Close' })}><svg viewBox="0 0 10 10"><path d="M3 3l4 4M7 3l-4 4" /></svg></button>
          <button type="button" className="ft-l yellow" onClick={doClose} aria-label={p({ ar: 'صغّر إلى البطريق', en: 'Minimise' })} title={p({ ar: 'صغّر', en: 'Minimise' })}><svg viewBox="0 0 10 10"><path d="M2.5 5h5" /></svg></button>
          <button type="button" className="ft-l green" onClick={toggleBig} aria-label={p({ ar: 'كبّر', en: 'Zoom' })} title={big ? p({ ar: 'الحجم العادي', en: 'Normal size' }) : p({ ar: 'كبّر', en: 'Zoom' })}><svg viewBox="0 0 10 10"><path d="M3 6.8V3h3.8zM7 3.2V7H3.2z" /></svg></button>
        </span>
        <span className="ft-face"><span className="ft-glyph" aria-hidden><Penguin /></span><span className="ft-name">{label}<i className="ft-caret" aria-hidden /></span></span>
        <span className="ft-sub">{p({ ar: 'جرّب أي أمر أثناء الدرس', en: 'Try any command while you read' })}</span>
        <span className="ft-sp" />
        <span className="ft-acts">
          {hasReal && !ms && <span className="ft-mode" role="radiogroup" aria-label={p({ ar: 'نوع الجهاز', en: 'Machine' })}>
            <button type="button" role="radio" aria-checked={real} className={real ? 'on' : ''} onClick={() => pickMode('real')} title={p({ ar: 'Ubuntu حقيقي: كل الأوامر تعمل', en: 'Real Ubuntu: every command works' })}>{p({ ar: 'حقيقي', en: 'Real' })}</button>
            <button type="button" role="radio" aria-checked={!real} className={!real ? 'on' : ''} onClick={() => pickMode('sim')} title={p({ ar: 'سريع: محاكاة فورية لأوامر الكورس', en: 'Quick: instant simulation of the course commands' })}>{p({ ar: 'سريع', en: 'Quick' })}</button>
          </span>}
          <button type="button" className={'ft-ib' + (exOn ? ' on' : '')} onClick={toggleEx} aria-pressed={exOn} title={p({ ar: 'اشرح كل أمر', en: 'Explain every command' })}><Icon name="bulb" size={16} /><span>{p({ ar: 'الشرح', en: 'Explain' })}</span></button>
          <button type="button" className={'ft-ib' + (arm ? ' warn' : '')} onClick={reset} title={p({ ar: 'جهاز جديد: يمحو كل الملفات', en: 'Fresh machine: wipes every file' })}><Icon name="undo" size={16} /><span>{arm ? p({ ar: 'متأكد؟', en: 'Sure?' }) : p({ ar: 'جهاز جديد', en: 'New machine' })}</span></button>
        </span>
      </header>
      {ms && <MissionBar ms={ms} secs={secs} mmss={mmss} onHint={takeHint} onEnd={endMission} p={p} />}
      {!ms && chips.length > 0 && <div className="ft-chips ft-rv">
        <span className="ft-chips-t">{p({ ar: 'أوامر الدرس', en: 'Lesson commands' })}</span>
        <div className="ft-chips-row" dir="ltr">{chips.map(c => <button key={c.c} type="button" className="ft-chip" title={p({ ar: c.ar, en: c.en }) || ''} onClick={() => { if (real) typeText(c.c); else { setCmd(c.c); input.current?.focus({ preventScroll: true }) } }}>{c.c}</button>)}</div>
      </div>}
      {real ? <div className="fx-rtw"><Suspense fallback={<div className="ft-body" dir="ltr" />}><RealTerm /></Suspense>
        {ms?.prep && <div className="fx-prep" role="status"><div className="fx-prep-c">
          <span className="dw-face think" aria-hidden><i /><i /></span>
          <b>{p({ ar: 'Darwish يُجهّز الخادم…', en: 'Darwish is preparing the server…' })}</b>
          <span className="fx-prep-bar" aria-hidden><i /></span>
          <small>{p({ ar: 'يُعطّل شيئًا حقيقيًا على Ubuntu. ثوانٍ قليلة.', en: 'Breaking something real on Ubuntu. A few seconds.' })}</small>
        </div></div>}
      </div> : <div ref={body} className="ft-body ft-rv" dir="ltr" role="log" aria-live="polite">
        {lines.slice(-150).map((l, i) => l.k === 'in'
          ? <div key={i} className="ft-ln in"><span className="ps">{l.p}</span> <span>{l.text}</span></div>
          : <div key={i} className={'ft-ln ' + l.k}>{l.text || ' '}</div>)}
        <label className="ft-ln in ft-input"><span className="ps">{ps}</span>
          <input ref={input} value={cmd} onChange={e => setCmd(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoComplete="off" autoCorrect="off" enterKeyHint="go" aria-label={p({ ar: 'اكتب أمرًا', en: 'Type a command' })} />
        </label>
      </div>}
      {(tip || ai) && <DarwishSays tip={tip} ai={ai} onTry={tryCmd} onAsk={askDarwish} lang={lang} p={p} />}
      {ms?.done && <MissionDone ms={ms} mmss={mmss} onNext={nextMission} onEnd={endMission} p={p} lang={lang} />}
      {exOn && !ms && <div className="ft-ex ft-rv" aria-live="polite">
        {last ? <>
          <div className="ft-ex-h"><code dir="ltr">{last.line}</code><span className={'ft-pill ' + (last.ok ? 'ok' : 'bad')}><Icon name={last.ok ? 'check' : 'close'} size={12} />{last.ok ? p({ ar: 'نُفّذ', en: 'Done' }) : p({ ar: 'مرفوض', en: 'Refused' })}</span></div>
          <ul>{last.what.map((x, i) => <li key={'w' + i}>{lang === 'ar' ? x[0] : x[1]}</li>)}{last.fix.map((x, i) => <li key={'f' + i} className={i ? 'fix' : 'why'}>{lang === 'ar' ? x[0] : x[1]}</li>)}</ul>
        </> : <p className="ft-ex-empty"><Icon name="bulb" size={14} />{p({ ar: 'اكتب أي أمر واضغط Enter، وسيظهر شرحه هنا.', en: 'Type any command and press Enter: its explanation shows here.' })}</p>}
      </div>}
      <div className="ft-keys ft-rv" dir="ltr">{(real ? ['Tab', '↑', '↓', 'Ctrl+C', 'Ctrl+X', 'Ctrl+O', 'Esc', '|', '~', '/', '-'] : ['Tab', '↑', '↓', '|', '>', '~', '/', '-', '&&']).map(k => <button key={k} type="button" onClick={() => key(k)}>{k}</button>)}</div>
      <span className="ft-grip" onPointerDown={onResizeStart} aria-hidden />
    </section>}
  </>
}

/** The ticket on top of the window during a "Fix the server" mission: who asked, what is broken, the clock, hints. */
function MissionBar({ ms, secs, mmss, onHint, onEnd, p }) {
  const m = ms.m, left = Math.min(m.hints.length - ms.hints, m.hints.length - (ms.step || 0))
  return <div className="fx-bar ft-rv" role="region" aria-label={p({ ar: 'المهمة', en: 'Mission' })}>
    <div className="fx-tk">
      <span className="fx-av" aria-hidden>{p(m.from).trim()[0]}</span>
      <div className="fx-tx">
        <div className="fx-top"><b>{p(m.title)}</b>{m.real && <span className="fx-badge-real" dir="ltr">Ubuntu</span>}<span className="fx-from">{p(m.from)}</span></div>
        <p>{p(m.ticket).split('`').map((x, i) => i % 2 ? <code key={i} dir="ltr">{x}</code> : x)}{m.note && <small className="fx-tnote"> {p(m.note)}</small>}</p>
      </div>
    </div>
    <div className="fx-acts">
      <span className={'fx-clock num' + (secs > m.par && !ms.done ? ' over' : '')} dir="ltr" title={p({ ar: 'الوقت المستهدف', en: 'Target time' }) + ' ' + mmss(m.par)}><Icon name="clock" size={13} />{mmss(secs)}</span>
      {!ms.done && <button type="button" className="fx-hint" onClick={onHint} disabled={left <= 0} title={p({ ar: 'كل تلميح يخصم 15 نقطة', en: 'Each hint costs 15 points' })}><Icon name="bulb" size={14} />{p({ ar: 'تلميح', en: 'Hint' })}<i className="num">{left > 0 ? '−15' : '0'}</i></button>}
      <button type="button" className="fx-end" onClick={onEnd}>{p({ ar: 'إنهاء المهمة', en: 'End mission' })}</button>
    </div>
  </div>
}

/** Darwish's line under the terminal: a small visor face that "watched" the command, the tip, one command to try,
    and "Ask Darwish" for the full why from Darwish AI. */
function DarwishSays({ tip, ai, onTry, onAsk, lang, p }) {
  const ref = useRef(null)
  useLayoutEffect(() => { if (ref.current && !reduce()) gsap.fromTo(ref.current, { y: 8, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' }) }, [tip, ai?.busy === true && ai?.text === ''])
  const say = tip ? (lang === 'ar' ? tip.ar : tip.en) : ''
  const label = { tip: p({ ar: 'لاحظتُ شيئًا', en: 'I noticed' }), stuck: p({ ar: 'دعني أساعدك', en: 'Let me help' }), nice: p({ ar: 'أحسنت', en: 'Nice' }), warn: p({ ar: 'انتبه', en: 'Careful' }), hint: p({ ar: `تلميح ${tip?.n || ''}`, en: `Hint ${tip?.n || ''}` }), mission: p({ ar: 'المهمة بدأت', en: 'Mission started' }) }[tip?.kind] || 'Darwish'
  return <div ref={ref} className={'dw-says ft-rv k-' + (tip?.kind || 'ai')} aria-live="polite">
    <span className={'dw-face' + (ai?.busy ? ' think' : '')} aria-hidden><i /><i /></span>
    <div className="dw-body">
      <div className="dw-h"><b dir="ltr">Darwish</b><span>{label}</span></div>
      {say && <p className="dw-t">{say.split('`').map((x, i) => i % 2 ? <code key={i} dir="ltr">{x}</code> : x)}</p>}
      {ai && (ai.err ? <p className="dw-err">{ai.err}</p> : <div className="dw-ai">{ai.text ? <MiniMd text={ai.text} /> : <span className="dw-dots" aria-label={p({ ar: 'يفكّر', en: 'Thinking' })}><i /><i /><i /></span>}</div>)}
      <div className="dw-row">
        {tip?.try && <button type="button" className="dw-try" onClick={() => onTry(tip.try)} title={p({ ar: 'ضعه في سطر الأوامر', en: 'Put it on the prompt' })}><Icon name="play" size={12} /><code dir="ltr">{tip.try}</code></button>}
        {!ai?.busy && <button type="button" className="dw-ask" onClick={onAsk}><Icon name="sparkle" size={14} />{ai?.text ? p({ ar: 'اشرح مرة أخرى', en: 'Explain again' }) : p({ ar: 'اسأل Darwish: لماذا؟', en: 'Ask Darwish: why?' })}</button>}
      </div>
    </div>
  </div>
}

/** Solved: the platform checked the server itself. Stars fly in, score, time, hints, and what this taught. */
function MissionDone({ ms, mmss, onNext, onEnd, p, lang }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current; if (!el || reduce()) return
    const tl = gsap.timeline()
    tl.fromTo(el, { y: 24, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.5)' })
      .fromTo(el.querySelectorAll('.fx-star.on'), { scale: 0, rotation: -120, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.6, stagger: 0.16, ease: 'back.out(2.6)' }, '-=0.2')
      .fromTo(el.querySelector('.fx-score'), { innerText: 0 }, { innerText: ms.r.score, duration: 0.8, snap: { innerText: 1 }, ease: 'power2.out' }, '-=0.5')
    return () => tl.kill()
  }, [])
  const m = ms.m
  return <div ref={ref} className="fx-done ft-rv" role="status">
    <div className="fx-stars" role="img" aria-label={p({ ar: `${ms.r.stars} من 3 نجوم`, en: `${ms.r.stars} of 3 stars` })}>{[1, 2, 3].map(i => <svg key={i} className={'fx-star' + (i <= ms.r.stars ? ' on' : '')} viewBox="0 0 24 24" aria-hidden><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>)}</div>
    <h3>{p({ ar: 'تم إصلاح الخادم', en: 'Server fixed' })}</h3>
    <p className="fx-sub">{p({ ar: 'تحققت المنصة من الخادم نفسه، لا من الأوامر التي كتبتها.', en: 'The platform checked the server itself, not the words you typed.' })}</p>
    <div className="fx-nums">
      <span><b className="fx-score num">{ms.r.score}</b><small>{p({ ar: 'نقطة', en: 'points' })}</small></span>
      <span><b className="num" dir="ltr">{mmss(ms.r.secs)}</b><small>{p({ ar: 'الوقت', en: 'time' })}</small></span>
      <span><b className="num">{ms.r.hints}</b><small>{p({ ar: 'تلميحات', en: 'hints' })}</small></span>
    </div>
    <div className="fx-done-acts">
      <button type="button" className="btn primary" onClick={onNext}>{p({ ar: 'المهمة التالية', en: 'Next mission' })}</button>
      <button type="button" className="btn" onClick={onEnd}>{p({ ar: 'عُد إلى جهازي', en: 'Back to my machine' })}</button>
    </div>
    <ul className="fx-learn" aria-label={p({ ar: 'ما تعلّمته', en: 'What you learned' })}>{(lang === 'ar' ? m.learned.ar : m.learned.en).map((x, i) => <li key={i}>{x.split('`').map((y, j) => j % 2 ? <code key={j} dir="ltr">{y}</code> : y)}</li>)}</ul>
  </div>
}

/** Small penguin outline (the Linux mascot idea), drawn with one green stroke. */
function Penguin() {
  return <svg className="ft-tux" viewBox="0 0 32 32" aria-hidden="true">
    <path className="tx-body" d="M16 3.6c-3.9 0-6 3.1-6 7.2 0 2-.6 3.4-1.8 5.2-1.5 2.2-2.8 4.7-2.8 7.2 0 2.5 1.5 3.9 3.3 3.9.9 0 1.8-.4 2.5-.9 1.4.9 3 1.3 4.8 1.3s3.4-.4 4.8-1.3c.7.5 1.6.9 2.5.9 1.8 0 3.3-1.4 3.3-3.9 0-2.5-1.3-5-2.8-7.2-1.2-1.8-1.8-3.2-1.8-5.2 0-4.1-2.1-7.2-6-7.2z" />
    <path className="tx-belly" d="M12.4 18.2c0-2.5 1.6-4.3 3.6-4.3s3.6 1.8 3.6 4.3v3.4c0 2.1-1.6 3.6-3.6 3.6s-3.6-1.5-3.6-3.6z" />
    <g className="tx-eyes"><circle cx="13.9" cy="9.3" r="1.05" /><circle cx="18.1" cy="9.3" r="1.05" /></g>
    <path className="tx-beak" d="M14.3 11.7h3.4L16 13.5z" />
    <path className="tx-wing" d="M10.2 15.2c-1.9 1.5-3 3.9-2.7 6.3M21.8 15.2c1.9 1.5 3 3.9 2.7 6.3" />
    <path className="tx-feet" d="M9.2 27.5c-1.6.5-3.1.3-3.8-.7M22.8 27.5c1.6.5 3.1.3 3.8-.7" />
  </svg>
}
