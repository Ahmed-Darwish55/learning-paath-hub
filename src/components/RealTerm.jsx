/* RealTerm — the screen of the real Ubuntu (src/lib/realLinux.js), drawn with xterm.js.
   One terminal per tab: it keeps its screen when the floating window closes or the page changes.
   Reports every command the learner runs (line + what Linux printed) so the window can explain it. */
import { useEffect, useRef, useState } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { useT } from '../lib/i18n.jsx'
import { startLinux, onOutput, onStatus, send } from '../lib/realLinux.js'

let term = null, fit = null, holder = null, opened = false, sized = ''
const cmdSubs = new Set()
let pendingCmd = null, outSince = ''

const strip = s => s.replace(/\x1b\][^\x07]*(\x07|\x1b\\)/g, '').replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '').replace(/\x1b[()][A-Z0-9]/g, '').replace(/\r/g, '')
const atPrompt = () => { const b = term.buffer.active; const l = b.getLine(b.baseY + b.cursorY)?.translateToString(true) || ''; return /[$#] ?$/.test(l) && b.type === 'normal' }

/** The command typed on screen row `y` (follows wrapped rows; strips the prompt). */
function lineAt(y) {
  const b = term.buffer.active
  while (y > 0 && b.getLine(y)?.isWrapped) y--
  let text = b.getLine(y)?.translateToString(true) || ''
  for (let k = y + 1; b.getLine(k)?.isWrapped; k++) text += b.getLine(k).translateToString(true)
  const m = /^.*?@[^:]*:[^$#]*[$#] (.*)$/.exec(text)
  return m ? m[1].trim() : '' // no prompt on that row: the learner typed into a running program, not the shell
}

function ensureTerm() {
  if (term) return
  holder = document.createElement('div'); holder.className = 'rt-holder'
  term = new Terminal({
    fontFamily: '"IBM Plex Mono", ui-monospace, "SF Mono", Consolas, monospace', fontSize: matchMedia('(min-width: 900px)').matches ? 13.5 : 12.5, lineHeight: 1.2,
    cursorBlink: true, cursorStyle: 'bar', scrollback: 3000, allowProposedApi: false, convertEol: false,
    theme: { background: '#00000000', foreground: '#e9efec', cursor: '#c6f24d', cursorAccent: '#12201c', selectionBackground: '#c6f24d55',
      black: '#1c2a26', red: '#ff8a7a', green: '#c6f24d', yellow: '#f2d16b', blue: '#7cc4ff', magenta: '#d4a6ff', cyan: '#7fe0d0', white: '#e9efec',
      brightBlack: '#5d7069', brightRed: '#ffb4a9', brightGreen: '#dcff73', brightYellow: '#ffe08a', brightBlue: '#a6d8ff', brightMagenta: '#e6c8ff', brightCyan: '#a8f0e4', brightWhite: '#ffffff' },
    allowTransparency: true,
  })
  fit = new FitAddon(); term.loadAddon(fit)
  const dec = new TextDecoder()
  onOutput(a => { term.write(a); if (pendingCmd) outSince += dec.decode(a, { stream: true }) })
  term.onData(d => {
    if (d === '\r' && term.buffer.active.type === 'normal') {
      // read the line once Linux has echoed everything typed (fast typing or paste arrives later than the keys)
      const b = term.buffer.active, y = b.baseY + b.cursorY, tok = {}
      pendingCmd = tok; outSince = ''
      setTimeout(() => { const line = lineAt(y); if (line && pendingCmd === tok) setTimeout(() => finishCmd(tok, line), 1100); else if (pendingCmd === tok) pendingCmd = null }, 200)
    }
    send(d)
  })
}
function finishCmd(tok, line) {
  if (pendingCmd !== tok) return
  const out = strip(outSince).split('\n').map(s => s.trimEnd()).filter(s => s && !/@[^:]+:[^$#]*[$#]\s*$/.test(s) && s.trim() !== line)
  pendingCmd = null
  const bad = /(command not found|Permission denied|No such file or directory|Operation not permitted|cannot |^E: |Unable to locate package|invalid option|missing (file )?operand|Is a directory|Not a directory|Directory not empty|are you root|Failed to|not permitted)/im.test(out.join('\n'))
  cmdSubs.forEach(f => f(line, { ok: !bad, out, clear: /^clear\b/.test(line) }))
}
export function onCommand(f) { cmdSubs.add(f); return () => cmdSubs.delete(f) }

/** Fit the screen to its box and tell Linux the new size (only at the prompt, so nothing lands inside nano). */
export function refit() {
  if (!term || !opened || !holder.isConnected) return
  try { fit.fit() } catch { return }
  const s = term.cols + 'x' + term.rows
  if (s !== sized && atPrompt()) {
    sized = s
    // tell Linux the new size, then wipe the echoed command line(s) so the screen stays clean
    const b = term.buffer.active, promptLen = (b.getLine(b.baseY + b.cursorY)?.translateToString(true) || '').length
    const base = ` stty cols ${term.cols} rows ${term.rows};printf '\\e[%dA\\e[J' `
    let n = 1; for (let k = 0; k < 3; k++) n = Math.ceil((promptLen + 1 + base.length + String(n).length) / term.cols)
    const cmd = base + n
    send(cmd + '\r')
  }
}
export const typeText = t => { if (term) { term.focus(); send(t) } }
export const focusTerm = () => term?.focus()

export default function RealTerm() {
  const { p } = useT()
  const box = useRef(null)
  const [st, setSt] = useState({ phase: 'idle', progress: 0 })
  useEffect(() => onStatus(setSt), [])
  useEffect(() => {
    ensureTerm()
    const el = box.current
    el.appendChild(holder)
    if (!opened) { term.open(holder); opened = true }
    let first = !sized
    startLinux().then(() => {
      requestAnimationFrame(() => {
        refit()
        if (first) { first = false; setTimeout(() => { sized = ''; try { fit.fit() } catch {} sized = term.cols + 'x' + term.rows; send(` stty cols ${term.cols} rows ${term.rows}; clear\r`) }, 60) }
        term.focus()
      })
    }).catch(() => {})
    const ro = new ResizeObserver(() => refit()); ro.observe(el)
    return () => { ro.disconnect(); if (holder.parentNode === el) el.removeChild(holder) }
  }, [])
  return <div className="rt">
    <div ref={box} className="rt-box" dir="ltr" onClick={() => term?.focus()} />
    {st.phase !== 'ready' && <div className="rt-boot" role="status">
      <div className="rt-boot-card">
        <b>{st.phase === 'error' ? p({ ar: 'تعذّر تشغيل Ubuntu', en: 'Could not start Ubuntu' }) : p({ ar: 'جارٍ تشغيل Ubuntu حقيقي…', en: 'Starting a real Ubuntu…' })}</b>
        {st.phase === 'error'
          ? <small>{p({ ar: 'تحقق من الاتصال ثم أعد فتح النافذة. يمكنك استخدام الوضع السريع الآن.', en: 'Check your connection and reopen the window. You can use quick mode now.' })}</small>
          : <>
            <span className="rt-bar"><i style={{ transform: `scaleX(${Math.max(0.04, st.progress || 0)})` }} /></span>
            <small>{p({ ar: 'في أول مرة فقط يُنزَّل الجهاز (نحو 22 ميغابايت)، ثم يفتح فورًا.', en: 'The first time only, the machine downloads (about 22 MB); then it opens at once.' })}</small>
          </>}
      </div>
    </div>}
  </div>
}
