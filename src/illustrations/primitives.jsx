// Illustration kit — flat-front 2.5D SVG primitives (DESIGN.md §4). All coordinates are SVG units inside a <Scene>.
// Colors come from CSS vars (--illu-*) so every primitive works in both themes.
// Build-in hooks: data-draw (strokes draw), data-fill (faces fade), data-pop (tags/LEDs pop). sceneBuild() in lib/motion.js animates them.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { packetTravel, ledBlink, halo as haloAnim, spin } from '../lib/motion.js'

export const C = {
  edge: 'var(--illu-edge)', body: 'var(--illu-body)', body2: 'var(--illu-body-2)', slot: 'var(--illu-slot)', glass: 'var(--illu-glass)',
  on: 'var(--illu-led-on)', ok: 'var(--illu-led-ok)', bad: 'var(--illu-led-bad)', shadow: 'var(--illu-shadow)',
  gold: 'var(--gold-hi)', green: 'var(--green)', blue: 'var(--blue)', red: 'var(--red)', sand: 'var(--sand)', text: 'var(--text)', muted: 'var(--muted)'
}
export const tone = t => ({ gold: C.gold, green: C.green, ok: C.ok, blue: C.blue, red: C.red, bad: C.bad, sand: C.sand, muted: C.muted }[t] || t || C.edge)
const S = 1.5 // stroke

/** Soft base shadow under a grounded object. */
export function Shadow({ x, y, w }) {
  return <ellipse cx={x + w / 2} cy={y} rx={w * 0.55} ry={6} fill={C.shadow} style={{ filter: 'blur(4px)' }} data-fill="" />
}

/** 2.5D box: front face + lighter top + darker side (light from top-left). */
export function Box3({ x, y, w, h, d = 6, r = 4, fill = C.body, side = C.body2, top, stroke = C.edge, children }) {
  return <g>
    <polygon points={`${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}`} fill={top || 'url(#illu-top)'} stroke={stroke} strokeWidth={S} strokeLinejoin="round" data-fill="" />
    <polygon points={`${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}`} fill={side} stroke={stroke} strokeWidth={S} strokeLinejoin="round" data-fill="" />
    <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth={S} data-draw="" />
    {children}
  </g>
}

/** Defs shared by all scenes (gradients). Rendered once by <Scene>. */
export function Defs() {
  return <defs>
    <linearGradient id="illu-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="var(--illu-body)" /></linearGradient>
    <linearGradient id="illu-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1f332d" /><stop offset="1" stopColor="#0b1512" /></linearGradient>
    <linearGradient id="illu-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3c64a" /><stop offset="1" stopColor="#B99C16" /></linearGradient>
    <linearGradient id="illu-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9ec0d4" /><stop offset="1" stopColor="#4E738A" /></linearGradient>
    <radialGradient id="illu-glow"><stop offset="0" stopColor="#e3c64a" stopOpacity=".55" /><stop offset="1" stopColor="#e3c64a" stopOpacity="0" /></radialGradient>
  </defs>
}

function Led({ cx, cy, state = 'on', r = 3 }) {
  const fill = { on: C.on, ok: C.ok, busy: C.on, danger: C.bad, bad: C.bad, off: C.slot }[state] || C.on
  return <g data-pop=""><circle cx={cx} cy={cy} r={r + 3} fill={state === 'off' ? 'none' : 'url(#illu-glow)'} /><circle cx={cx} cy={cy} r={r} fill={fill} className={state === 'busy' ? 'led-busy' : ''} /></g>
}

export const isAr = str => /[؀-ۿ]/.test(String(str ?? ''))
const PAD = 9

/** Measure an SVG <text> once fonts are ready; returns its length in user units. */
export function useTextLen(ref, deps, full) {
  const [len, setLen] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    const m = () => { try { if (full != null && el.lastChild?.nodeValue !== full) return; const l = el.getComputedTextLength(); if (l && Math.abs(l - len) > 0.5) setLen(l) } catch {} }
    m(); const t = setTimeout(m, 60)
    document.fonts?.ready?.then(m)
    return () => clearTimeout(t)
  }, deps)
  return len
}

/** Fit text into `max` user units: shrinks the font a little, then truncates with an ellipsis. */
export function FitText({ x, y, max, children, fontSize = 10, minSize = 8, ...rest }) {
  const str = String(children ?? '')
  const ref = useRef()
  const [state, setState] = useState({ txt: str, fs: fontSize })
  useLayoutEffect(() => { setState({ txt: str, fs: fontSize }) }, [str, fontSize])
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !max) return
    const run = () => {
      let { txt, fs } = state; let l
      try { l = el.getComputedTextLength() } catch { return }
      if (l <= max) return
      if (fs > minSize) { const nfs = Math.max(minSize, fs * max / l); setState({ txt, fs: nfs }); return }
      // truncate
      const keep = Math.max(1, Math.floor(txt.length * max / l) - 1)
      setState({ txt: txt.slice(0, keep).trimEnd() + '…', fs })
    }
    run(); document.fonts?.ready?.then(run)
  }, [state, max])
  const ar = isAr(str)
  return <text ref={ref} x={x} y={y} fontSize={state.fs} {...rest} fontFamily={ar ? 'var(--font)' : rest.fontFamily} style={{ direction: ar ? 'rtl' : 'ltr', ...(rest.style || {}) }}><title>{str}</title>{state.txt}</text>
}

/** Label chip. anchor: 'middle' (default), 'start', 'end'. Width is measured from the rendered text and the chip is kept inside the viewBox. */
export function Tag({ x, y, text, tone: t = 'neutral', mono = false, anchor = 'middle', size = 12, pop = true, max, solid = false }) {
  const str = String(text ?? '')
  const ar = isAr(str)
  const tref = useRef()
  const len = useTextLen(tref, [str, size, mono], str)
  const est = Math.max(28, str.length * (mono ? 7.2 : ar ? 6.8 : 6.6) + 18)
  let w = len ? len + PAD * 2 : est
  let shown = str
  if (max && len && len + PAD * 2 > max) { const keep = Math.max(2, Math.floor(str.length * (max - PAD * 2) / len) - 1); shown = str.slice(0, keep).trimEnd() + '…'; w = max }
  else if (max && w > max) w = max
  let x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x
  // keep inside the scene (viewBox width/height known once mounted)
  const svg = tref.current?.ownerSVGElement
  const vw = svg?.viewBox?.baseVal?.width || 640, vh = svg?.viewBox?.baseVal?.height || 320
  if (x0 + w > vw - 2) x0 = vw - 2 - w
  if (x0 < 2) x0 = 2
  let y0 = y - 11; if (y0 + 22 > vh - 1) y0 = vh - 23; if (y0 < 1) y0 = 1
  const fills = { neutral: ['var(--glass-solid-2)', C.text, 'var(--line)'], gold: ['var(--gold-soft)', 'var(--gold-ink)', 'var(--gold-line)'], green: ['var(--accent-soft)', 'var(--accent)', 'var(--accent-line)'], blue: ['var(--info-soft)', 'var(--info)', 'var(--info-line)'], red: ['var(--bad-soft)', 'var(--bad)', 'var(--bad-line)'], dark: [C.slot, '#e9efec', C.slot] }
  const [bg, ink, br] = fills[t] || fills.neutral
  return <g {...(pop ? { 'data-pop': '' } : {})}>
    {solid && <rect x={x0} y={y0} width={w} height={22} rx={7} fill="var(--bg)" />}
    <rect x={x0} y={y0} width={w} height={22} rx={7} fill={bg} stroke={br} strokeWidth="1" />
    <text ref={tref} x={x0 + w / 2} y={y0 + 15} textAnchor="middle" fontSize={size} fontWeight="600" fill={ink} fontFamily={ar ? 'var(--font)' : mono ? 'var(--mono)' : 'var(--font)'} style={{ direction: ar ? 'rtl' : 'ltr' }} ><title>{str}</title>{shown}</text>
  </g>
}

/** Tower server (w×h) or 1U unit (120×28). state: on | off | busy | danger. */
export function Server({ x, y, w = 110, h = 140, variant = 'tower', state = 'on', label, leds = 4, bays = 3, accent, badge, onClick, selected }) {
  const ref = useRef()
  useEffect(() => { if (state !== 'busy' || !ref.current) return; const tw = ledBlink(ref.current.querySelectorAll('.led-busy')); return () => tw?.kill() }, [state])
  const inter = onClick ? { onClick, style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onClick() } : {}
  if (variant === '1u') {
    const uh = 28
    return <g ref={ref} {...inter} className={selected ? 'illu-sel' : ''}>
      <Box3 x={x} y={y} w={w} h={uh} d={5} r={3} stroke={accent ? C.gold : C.edge}>
        <rect x={x + 8} y={y + 7} width={w * 0.38} height={uh - 14} rx={2} fill={C.slot} data-fill="" />
        <rect x={x + 12 + w * 0.38} y={y + 7} width={w * 0.2} height={uh - 14} rx={2} fill={C.slot} data-fill="" />
        <Led cx={x + w - 14} cy={y + uh / 2} state={state} r={2.5} />
        <Led cx={x + w - 26} cy={y + uh / 2} state={state === 'off' ? 'off' : 'ok'} r={2.5} />
      </Box3>
      {label && <Tag x={x + w / 2} y={y + uh + 16} text={label} mono tone={accent ? 'gold' : 'neutral'} />}
    </g>
  }
  const bayH = 14, bay0 = y + 18
  return <g ref={ref} {...inter} className={selected ? 'illu-sel' : ''}>
    <Shadow x={x} y={y + h + 4} w={w} />
    {state === 'danger' && <circle cx={x + w / 2} cy={y + h / 2} r={w * 0.9} fill="url(#illu-glow)" style={{ filter: 'hue-rotate(-45deg)' }} data-fill="" />}
    <Box3 x={x} y={y} w={w} h={h} d={8} r={6} stroke={accent ? C.gold : C.edge}>
      {Array.from({ length: bays }).map((_, i) => <g key={i}>
        <rect x={x + 10} y={bay0 + i * (bayH + 6)} width={w - 20} height={bayH} rx={3} fill={C.slot} data-fill="" />
        <rect x={x + 14} y={bay0 + i * (bayH + 6) + 5} width={14} height={4} rx={2} fill={C.body2} />
        <circle cx={x + w - 18} cy={bay0 + i * (bayH + 6) + bayH / 2} r={2} fill={state === 'off' ? C.body2 : i === 0 && state === 'danger' ? C.bad : C.ok} />
      </g>)}
      <g>{Array.from({ length: leds }).map((_, i) => <Led key={i} cx={x + 16 + i * 12} cy={y + h - 34} state={state === 'busy' ? 'busy' : state === 'off' ? 'off' : state === 'danger' ? (i % 2 ? 'bad' : 'off') : 'ok'} r={2.6} />)}</g>
      <Led cx={x + w - 16} cy={y + h - 34} state={state === 'off' ? 'off' : state === 'danger' ? 'bad' : 'on'} r={3.5} />
      <g stroke={C.body2} strokeWidth="2">{[0, 1, 2, 3].map(i => <line key={i} x1={x + 12} x2={x + w - 12} y1={y + h - 20 + i * 4} y2={y + h - 20 + i * 4} />)}</g>
    </Box3>
    {badge && <g data-pop=""><circle cx={x + w} cy={y} r={14} fill="url(#illu-gold)" stroke={C.edge} strokeWidth="1" /><text x={x + w} y={y + 4.5} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1a1a12">{badge}</text></g>}
    {label && <Tag x={x + w / 2} y={y + h + 26} text={label} mono tone={accent ? 'gold' : 'neutral'} />}
  </g>
}

/** Rack: frame with N 1U units; `lit` = indices that are on, `labels` optional per unit. */
export function Rack({ x, y, units = 6, lit = [], labels = [], w = 140, label, busy = [] }) {
  const uh = 30, pad = 10, h = units * uh + pad * 2 + 10
  return <g>
    <Shadow x={x} y={y + h + 4} w={w} />
    <Box3 x={x} y={y} w={w} h={h} d={8} r={6} fill={C.body2}>
      <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx={4} fill={C.slot} data-fill="" />
      {Array.from({ length: units }).map((_, i) => <g key={i}>
        <Server variant="1u" x={x + pad} y={y + pad + 6 + i * uh} w={w - pad * 2} state={busy.includes(i) ? 'busy' : lit.includes(i) ? 'on' : 'off'} accent={lit.includes(i) && labels[i] === '*'} />
        {labels[i] && labels[i] !== '*' && <text x={x + pad + 6} y={y + pad + 6 + i * uh + 19} fontSize="9" fontFamily="var(--mono)" fill={C.on} data-fill="">{labels[i]}</text>}
      </g>)}
    </Box3>
    {label && <Tag x={x + w / 2} y={y + h + 26} text={label} mono />}
  </g>
}

/** Laptop with a screen variant: prompt | browser | login | blank | custom(children). */
export function Laptop({ x, y, w = 120, label, screen = 'prompt', tone: t = 'neutral', children, accent, lines = ['$ ssh ahmed@testserv', 'Welcome to Ubuntu'] }) {
  const h = w * 0.62, sx = x + 8, sy = y + 6, sw = w - 16, sh = h - 14
  return <g>
    <Shadow x={x - 10} y={y + h + 14} w={w + 20} />
    <rect x={x} y={y} width={w} height={h} rx={6} fill={C.body} stroke={accent ? C.gold : C.edge} strokeWidth={S} data-draw="" />
    <rect x={sx} y={sy} width={sw} height={sh} rx={3} fill="url(#illu-screen)" data-fill="" />
    {screen === 'prompt' && <g fontFamily="var(--mono)" fontSize="7.5" fill="#e9efec" data-fill="">{lines.slice(0, 4).map((l, i) => <text key={i} x={sx + 6} y={sy + 12 + i * 10} style={{ direction: 'ltr' }}>{l}</text>)}<rect x={sx + 6} y={sy + 14 + Math.min(lines.length, 4) * 10 - 8} width={5} height={8} fill={C.gold} className="blink" /></g>}
    {screen === 'browser' && <g data-fill=""><rect x={sx + 4} y={sy + 4} width={sw - 8} height={9} rx={3} fill="#e9efec" /><text x={sx + 9} y={sy + 11} fontSize="6.5" fontFamily="var(--mono)" fill="#35594f" style={{ direction: 'ltr' }}>{lines[0] || 'http://testserv'}</text><rect x={sx + 4} y={sy + 17} width={sw - 8} height={sh - 22} rx={2} fill="#f6f8f6" /><rect x={sx + 10} y={sy + 23} width={sw * 0.5} height={4} rx={2} fill="#4D7F71" /><rect x={sx + 10} y={sy + 31} width={sw * 0.7} height={3} rx={1.5} fill="#cfdad5" /><rect x={sx + 10} y={sy + 37} width={sw * 0.6} height={3} rx={1.5} fill="#cfdad5" /></g>}
    {screen === 'login' && <g data-fill=""><text x={sx + sw / 2} y={sy + 16} textAnchor="middle" fontSize="7" fontFamily="var(--mono)" fill="#e9efec" style={{ direction: 'ltr' }}>testserv login:</text><rect x={sx + 12} y={sy + 22} width={sw - 24} height={8} rx={2} fill="#e9efec" opacity=".9" /><rect x={sx + 12} y={sy + 34} width={sw - 24} height={8} rx={2} fill="#e9efec" opacity=".5" /></g>}
    {children}
    <path d={`M${x - 12},${y + h + 2} h${w + 24} l-6,8 h${-(w + 12)} z`} fill={C.body2} stroke={C.edge} strokeWidth={S} data-draw="" />
    <rect x={x + w / 2 - 14} y={y + h + 2} width={28} height={3} rx={1.5} fill={C.slot} />
    {label && <Tag x={x + w / 2} y={y + h + 30} text={label} tone={t} />}
  </g>
}

/** HDD slab. partitions: [{label,pct,tone}] drawn as a strip below. */
export function Disk({ x, y, w = 90, label, pct, dead, partitions, mounted, tone: t, accent, onClick, selected, dashed }) {
  const h = w * 0.72
  const inter = onClick ? { onClick, style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onClick() } : {}
  return <g {...inter} className={selected ? 'illu-sel' : ''} opacity={dead ? 0.7 : 1}>
    <Shadow x={x} y={y + h + 4} w={w} />
    <Box3 x={x} y={y} w={w} h={h} d={6} r={5} stroke={dead ? C.bad : accent ? C.gold : t ? tone(t) : C.edge} fill={dashed ? 'none' : C.body}>
      {dashed && <rect x={x} y={y} width={w} height={h} rx={5} fill="none" stroke={C.edge} strokeDasharray="5 4" strokeWidth={S} />}
      <circle cx={x + w * 0.42} cy={y + h * 0.5} r={h * 0.3} fill={C.slot} stroke={C.body2} strokeWidth="3" data-fill="" />
      <circle cx={x + w * 0.42} cy={y + h * 0.5} r={h * 0.08} fill={dead ? C.bad : C.on} />
      <path d={`M${x + w * 0.42},${y + h * 0.5} l${h * 0.26},${-h * 0.14}`} stroke={C.body2} strokeWidth="3" strokeLinecap="round" />
      <Led cx={x + w - 12} cy={y + h - 12} state={dead ? 'bad' : 'ok'} r={2.5} />
      {dead && <g stroke={C.bad} strokeWidth="3" strokeLinecap="round" data-pop=""><line x1={x + 10} y1={y + 10} x2={x + w - 10} y2={y + h - 10} /><line x1={x + w - 10} y1={y + 10} x2={x + 10} y2={y + h - 10} /></g>}
      {pct != null && <g><rect x={x + 8} y={y + h - 9} width={w - 28} height={4} rx={2} fill={C.slot} /><rect x={x + 8} y={y + h - 9} width={(w - 28) * Math.min(1, pct)} height={4} rx={2} fill={pct > 0.9 ? C.bad : C.ok} data-fill="" /></g>}
    </Box3>
    {partitions && <g>{(() => { let acc = 0; return partitions.map((pt, i) => { const px = x + acc * w; acc += pt.pct; return <g key={i} data-pop=""><rect x={px} y={y + h + 12} width={pt.pct * w - 2} height={10} rx={3} fill={tone(pt.tone || 'green')} opacity=".9" /><text x={px + (pt.pct * w) / 2} y={y + h + 34} textAnchor="middle" fontSize="9" fontFamily="var(--mono)" fill={C.text}>{pt.label}</text></g> }) })()}</g>}
    {mounted && <g data-pop=""><rect x={x + w - 6} y={y - 10} width={26} height={20} rx={5} fill={C.on} stroke={C.edge} /><path d={`M${x + w - 1},${y - 3} h7 l2,2 h8 v8 h-17z`} fill="#1a1a12" /></g>}
    {label && <Tag x={x + w / 2} y={y + h + (partitions ? 48 : 24)} text={label} mono tone={accent ? 'gold' : dead ? 'red' : 'neutral'} />}
  </g>
}

/** Connector between two points with optional animated packets. kind: lan | wan | usb | sata | plain. */
export function Link({ from, to, kind = 'lan', packets = 0, dir = 1, color, dashed, label, curve = 'auto', dur = 1.6, off = false, width = 2.5, labelTone }) {
  const ref = useRef(), gref = useRef()
  const [x1, y1] = from, [x2, y2] = to
  const d = curve === 'straight' ? `M${x1},${y1} L${x2},${y2}` : Math.abs(y1 - y2) < 2 ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`
  const col = off ? C.muted : color ? tone(color) : { lan: C.green, wan: C.blue, usb: C.sand, sata: C.sand, plain: C.edge }[kind]
  useEffect(() => {
    if (!packets || off || !ref.current || !gref.current) return
    const tws = [...gref.current.children].map((n, i) => packetTravel(n, ref.current, { dur, delay: i * (dur / packets), dir: dir === 'both' ? (i % 2 ? -1 : 1) : dir }))
    return () => tws.forEach(t => t?.kill())
  }, [packets, dir, off, dur, d])
  const pcol = dir === -1 ? C.gold : color ? tone(color) : kind === 'wan' ? C.blue : C.gold
  return <g>
    <path d={d} fill="none" stroke={col} strokeWidth={width + 2} opacity=".18" />
    <path ref={ref} d={d} fill="none" stroke={col} strokeWidth={width} strokeDasharray={dashed || off ? '6 5' : undefined} strokeLinecap="round" data-draw="" />
    {off && <g data-pop=""><circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r={9} fill="var(--bad-soft)" stroke={C.bad} /><path d={`M${(x1 + x2) / 2 - 4},${(y1 + y2) / 2 - 4} l8,8 m0,-8 l-8,8`} stroke={C.bad} strokeWidth="2" /></g>}
    <g ref={gref}>{Array.from({ length: off ? 0 : packets }).map((_, i) => <g key={i}><circle r={7} fill={dir === 'both' && i % 2 ? C.gold : pcol} opacity=".25" /><circle r={4} fill={dir === 'both' && i % 2 ? C.gold : pcol} /></g>)}</g>
    {label && <Tag x={(x1 + x2) / 2} y={Math.min(y1, y2) - 16} text={label} tone={labelTone || (kind === 'wan' ? 'blue' : 'neutral')} mono />}
  </g>
}

export function Cloud({ x, y, w = 110, label, tone: t = 'blue' }) {
  const h = w * 0.55
  return <g>
    <path d={`M${x + w * 0.22},${y + h} a${h * 0.32},${h * 0.32} 0 0 1 ${w * 0.02},${-h * 0.62} a${h * 0.4},${h * 0.4} 0 0 1 ${w * 0.5},${-h * 0.2} a${h * 0.35},${h * 0.35} 0 0 1 ${w * 0.26},${h * 0.82} z`} fill={t === 'blue' ? 'url(#illu-blue)' : C.body} stroke={C.edge} strokeWidth={S} strokeLinejoin="round" data-draw="" opacity=".95" />
    {label && <text x={x + w / 2} y={y + h * 0.72} textAnchor="middle" fontSize="12" fontWeight="700" fill={t === 'blue' ? '#f3f1e8' : C.text} fontFamily="var(--font)" data-fill="">{label}</text>}
  </g>
}

/** Terminal window drawn in SVG. lines: [{t, kind:'cmd'|'out'|'err'|'ok'}] */
export function TermWin({ x, y, w = 260, h = 120, lines = [], title = 'ahmed@testserv', cursor = true, fontSize = 10 }) {
  const cid = 'tw' + Math.round(x) + '-' + Math.round(y) + '-' + Math.round(w)
  return <g>
    <defs><clipPath id={cid}><rect x={x} y={y} width={w} height={h} rx={8} /></clipPath></defs>
    <rect x={x} y={y} width={w} height={h} rx={8} fill={C.slot} stroke={C.edge} strokeWidth={S} data-draw="" />
    <rect x={x} y={y} width={w} height={18} rx={8} fill="#2a3a34" data-fill="" /><rect x={x} y={y + 10} width={w} height={8} fill="#2a3a34" />
    <circle cx={x + 12} cy={y + 9} r={3} fill="#A8483D" /><circle cx={x + 22} cy={y + 9} r={3} fill="#B99C16" /><circle cx={x + 32} cy={y + 9} r={3} fill="#4D7F71" />
    <FitText x={x + 40 + (w - 48) / 2} y={y + 12.5} max={w - 52} textAnchor="middle" fontSize={8} minSize={7} fontFamily="var(--mono)" fill="#cdd6d1">{title}</FitText>
    <g fontFamily="var(--mono)" fontSize={fontSize} style={{ direction: 'ltr' }} clipPath={`url(#${cid})`}>
      {lines.map((l, i) => { const ln = typeof l === 'string' ? { t: l, kind: 'out' } : l; const fill = { cmd: '#e9efec', out: '#8fbcae', err: '#e39a90', ok: '#e3c64a' }[ln.kind || 'out']; return <FitText key={i} x={x + 10} y={y + 32 + i * (fontSize + 4)} max={w - 20} fontSize={fontSize} minSize={Math.max(7, fontSize - 2)} fontFamily="var(--mono)" fill={fill} data-fill="">{(ln.kind === 'cmd' ? '$ ' : '') + ln.t}</FitText> })}
      {cursor && <rect x={x + 10 + (lines.length ? 0 : 0)} y={y + 24 + lines.length * (fontSize + 4)} width={6} height={fontSize + 1} fill={C.gold} className="blink" />}
    </g>
  </g>
}

export function FileDoc({ x, y, w = 44, name, perm, tone: t = 'neutral', open, lines = 3, accent }) {
  const h = w * 1.25
  return <g>
    <path d={`M${x},${y} h${w * 0.68} l${w * 0.32},${w * 0.32} v${h - w * 0.32} h${-w} z`} fill={C.body} stroke={accent ? C.gold : C.edge} strokeWidth={S} strokeLinejoin="round" data-draw="" />
    <path d={`M${x + w * 0.68},${y} v${w * 0.32} h${w * 0.32}`} fill={C.body2} stroke={C.edge} strokeWidth={S} strokeLinejoin="round" />
    {Array.from({ length: lines }).map((_, i) => <rect key={i} x={x + 8} y={y + h * 0.45 + i * 9} width={w - 16 - (i === lines - 1 ? 10 : 0)} height={3} rx={1.5} fill={C.body2} data-fill="" />)}
    {name && <Tag x={x + w / 2} y={y + h + 16} text={name} mono tone={t} />}
    {perm && <Tag x={x + w / 2} y={y + h + 38} text={perm} mono tone="dark" size={10} />}
  </g>
}

export function FolderBox({ x, y, w = 60, name, open, tone: t = 'neutral', accent, count }) {
  const h = w * 0.72
  return <g>
    <path d={`M${x},${y + 8} v${h - 8} a4,4 0 0 0 4,4 h${w - 8} a4,4 0 0 0 4,-4 v${-(h - 20)} a4,4 0 0 0 -4,-4 h${-w * 0.45} l-6,-7 h${-w * 0.45} a4,4 0 0 0 -4,4z`} fill={open ? C.body2 : C.body} stroke={accent ? C.gold : C.edge} strokeWidth={S} strokeLinejoin="round" data-draw="" />
    {open && <path d={`M${x + 4},${y + h + 4} l6,${-h * 0.5} h${w - 4} l-6,${h * 0.5} z`} fill={C.body} stroke={C.edge} strokeWidth={S} strokeLinejoin="round" data-fill="" />}
    {count != null && <g data-pop=""><circle cx={x + w} cy={y + 8} r={10} fill="url(#illu-gold)" stroke={C.edge} /><text x={x + w} y={y + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a1a12">{count}</text></g>}
    {name && <Tag x={x + w / 2} y={y + h + 20} text={name} mono tone={t} />}
  </g>
}

export function Padlock({ x, y, locked = true, tone: t = 'gold', size = 36 }) {
  const w = size, h = size * 0.75
  return <g>
    <path d={`M${x + w * 0.25},${y} v${-h * 0.4} a${w * 0.25},${w * 0.25} 0 0 1 ${w * 0.5},0 v${locked ? h * 0.4 : h * 0.15}`} fill="none" stroke={C.edge} strokeWidth={S + 1} strokeLinecap="round" data-draw="" style={{ transformOrigin: `${x + w * 0.25}px ${y}px`, transform: locked ? 'none' : 'rotate(-28deg)', transition: 'transform .4s var(--ease-spring)' }} />
    <rect x={x} y={y} width={w} height={h} rx={6} fill={locked ? 'url(#illu-gold)' : C.body} stroke={C.edge} strokeWidth={S} data-draw="" />
    <circle cx={x + w / 2} cy={y + h / 2} r={3} fill={locked ? '#1a1a12' : C.edge} />
  </g>
}

export function KeyIcon({ x, y, size = 30, tone: t = 'gold' }) {
  return <g data-pop="">
    <circle cx={x + size * 0.25} cy={y} r={size * 0.25} fill={t === 'gold' ? 'url(#illu-gold)' : C.body} stroke={C.edge} strokeWidth={S} />
    <circle cx={x + size * 0.25} cy={y} r={size * 0.09} fill={C.slot} />
    <path d={`M${x + size * 0.5},${y} h${size * 0.5} v${size * 0.18} m${-size * 0.16},${-size * 0.18} v${size * 0.13}`} fill="none" stroke={C.edge} strokeWidth={S + 1.5} strokeLinecap="round" />
  </g>
}

export function ShieldMark({ x, y, state = 'ok', size = 40 }) {
  const col = { ok: C.ok, warn: C.gold, bad: C.bad }[state]
  return <g data-pop="">
    <path d={`M${x},${y - size * 0.5} l${size * 0.42},${size * 0.16} v${size * 0.3} c0,${size * 0.3} -${size * 0.2},${size * 0.5} -${size * 0.42},${size * 0.62} c-${size * 0.22},-${size * 0.12} -${size * 0.42},-${size * 0.32} -${size * 0.42},-${size * 0.62} v${-size * 0.3} z`} fill={col} opacity=".9" stroke={C.edge} strokeWidth={S} strokeLinejoin="round" />
    {state === 'ok' && <path d={`M${x - size * 0.16},${y} l${size * 0.12},${size * 0.12} l${size * 0.22},${-size * 0.24}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
    {state === 'warn' && <text x={x} y={y + 6} textAnchor="middle" fontSize={size * 0.5} fontWeight="800" fill="#1a1a12">!</text>}
    {state === 'bad' && <path d={`M${x - size * 0.13},${y - size * 0.13} l${size * 0.26},${size * 0.26} m0,${-size * 0.26} l${-size * 0.26},${size * 0.26}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
  </g>
}

export function Gear({ x, y, r = 18, spinning, tone: t = 'neutral' }) {
  const ref = useRef()
  useEffect(() => { if (!spinning) return; const tw = spin(ref.current, { dur: 5 }); return () => tw?.kill() }, [spinning])
  const teeth = Array.from({ length: 8 }).map((_, i) => { const a = (i / 8) * Math.PI * 2; return `M${x + Math.cos(a) * r * 0.8},${y + Math.sin(a) * r * 0.8} L${x + Math.cos(a) * r * 1.15},${y + Math.sin(a) * r * 1.15}` }).join(' ')
  return <g ref={ref}>
    <path d={teeth} stroke={C.edge} strokeWidth="6" strokeLinecap="round" />
    <circle cx={x} cy={y} r={r * 0.82} fill={t === 'gold' ? 'url(#illu-gold)' : C.body} stroke={C.edge} strokeWidth={S} data-draw="" />
    <circle cx={x} cy={y} r={r * 0.3} fill={C.slot} />
  </g>
}

/** Person badge. role: user | root | admin | ghost */
export function Person({ x, y, name, role = 'user', size = 44, active, onClick, selected }) {
  const r = size / 2
  const inter = onClick ? { onClick, style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onClick() } : {}
  const col = role === 'root' ? 'url(#illu-gold)' : role === 'ghost' ? C.body2 : C.sand
  return <g {...inter} className={selected ? 'illu-sel' : ''}>
    {active && <circle cx={x} cy={y} r={r + 6} fill="none" stroke={C.gold} strokeWidth="2" strokeDasharray="4 4" className="rotating" />}
    <circle cx={x} cy={y} r={r} fill={C.body} stroke={active || role === 'root' ? C.gold : C.edge} strokeWidth={S} data-draw="" />
    <circle cx={x} cy={y - r * 0.2} r={r * 0.3} fill={col} stroke={C.edge} strokeWidth="1" data-fill="" />
    <path d={`M${x - r * 0.55},${y + r * 0.72} a${r * 0.55},${r * 0.55} 0 0 1 ${r * 1.1},0`} fill={col} stroke={C.edge} strokeWidth="1" data-fill="" />
    {role === 'root' && <g data-pop=""><path d={`M${x - 9},${y - r + 4} l4,-7 5,5 5,-5 4,7 z`} fill="url(#illu-gold)" stroke={C.edge} strokeWidth="1" /></g>}
    {name && <Tag x={x} y={y + r + 16} text={name} mono tone={role === 'root' ? 'gold' : 'neutral'} />}
  </g>
}

export function ClockFace({ x, y, r = 24, h = 10, m = 10, running, label }) {
  const ref = useRef()
  useEffect(() => { if (!running) return; const tw = spin(ref.current, { dur: 4 }); return () => tw?.kill() }, [running])
  const ha = ((h % 12) / 12) * 360 + (m / 60) * 30, ma = (m / 60) * 360
  return <g>
    <circle cx={x} cy={y} r={r} fill={C.body} stroke={C.edge} strokeWidth={S} data-draw="" />
    {[0, 90, 180, 270].map(a => <line key={a} x1={x + Math.sin(a * Math.PI / 180) * (r - 5)} y1={y - Math.cos(a * Math.PI / 180) * (r - 5)} x2={x + Math.sin(a * Math.PI / 180) * (r - 2)} y2={y - Math.cos(a * Math.PI / 180) * (r - 2)} stroke={C.edge} strokeWidth="2" />)}
    <line x1={x} y1={y} x2={x + Math.sin(ha * Math.PI / 180) * r * 0.5} y2={y - Math.cos(ha * Math.PI / 180) * r * 0.5} stroke={C.edge} strokeWidth="2.5" strokeLinecap="round" />
    <g ref={ref} style={{ transformOrigin: `${x}px ${y}px` }}><line x1={x} y1={y} x2={x + Math.sin(ma * Math.PI / 180) * r * 0.75} y2={y - Math.cos(ma * Math.PI / 180) * r * 0.75} stroke={C.gold} strokeWidth="2" strokeLinecap="round" /></g>
    <circle cx={x} cy={y} r={2.5} fill={C.edge} />
    {label && <Tag x={x} y={y + r + 16} text={label} mono />}
  </g>
}

export function GlobeMark({ x, y, r = 22 }) {
  return <g>
    <circle cx={x} cy={y} r={r} fill="url(#illu-blue)" stroke={C.edge} strokeWidth={S} data-draw="" />
    <ellipse cx={x} cy={y} rx={r * 0.4} ry={r} fill="none" stroke="#f3f1e8" strokeWidth="1.2" opacity=".8" />
    <line x1={x - r} y1={y} x2={x + r} y2={y} stroke="#f3f1e8" strokeWidth="1.2" opacity=".8" />
    <path d={`M${x - r * 0.85},${y - r * 0.45} q${r * 0.85},${r * 0.2} ${r * 1.7},0`} fill="none" stroke="#f3f1e8" strokeWidth="1" opacity=".6" />
  </g>
}

/** Router / switch box with antennas. */
export function Router({ x, y, w = 90, label, ports = 4, wifi }) {
  const h = 24
  return <g>
    <Shadow x={x} y={y + h + 4} w={w} />
    {wifi && <g stroke={C.blue} strokeWidth="2" fill="none" data-draw=""><path d={`M${x + w - 14},${y - 10} a10,10 0 0 1 14,0`} /><path d={`M${x + w - 19},${y - 15} a17,17 0 0 1 24,0`} /></g>}
    <Box3 x={x} y={y} w={w} h={h} d={5} r={4}>
      {Array.from({ length: ports }).map((_, i) => <rect key={i} x={x + 10 + i * 14} y={y + 8} width={9} height={8} rx={1.5} fill={C.slot} data-fill="" />)}
      <Led cx={x + w - 12} cy={y + h / 2} state="ok" r={2.5} />
      <line x1={x + 12} y1={y} x2={x + 12} y2={y - 16} stroke={C.edge} strokeWidth="2.5" strokeLinecap="round" />
      <line x1={x + w - 22} y1={y} x2={x + w - 22} y2={y - 16} stroke={C.edge} strokeWidth="2.5" strokeLinecap="round" />
    </Box3>
    {label && <Tag x={x + w / 2} y={y + h + 22} text={label} mono tone="blue" />}
  </g>
}

export function PackageBox({ x, y, size = 40, label, tone: t = 'neutral', accent, ghost }) {
  const s = size
  return <g opacity={ghost ? 0.45 : 1}>
    <Box3 x={x} y={y} w={s} h={s * 0.8} d={6} r={3} stroke={accent ? C.gold : C.edge} fill={accent ? 'var(--gold-soft)' : C.body}>
      <line x1={x + s / 2} y1={y} x2={x + s / 2} y2={y + s * 0.8} stroke={C.body2} strokeWidth="3" />
      <rect x={x + s * 0.3} y={y + s * 0.3} width={s * 0.4} height={s * 0.22} rx={2} fill={C.body2} data-fill="" />
    </Box3>
    {label && <Tag x={x + s / 2} y={y + s * 0.8 + 20} text={label} mono tone={accent ? 'gold' : t} />}
  </g>
}

/** Fat arrow with label, from → to (horizontal or vertical). */
export function Arrow({ from, to, label, tone: t = 'neutral', dashed }) {
  const [x1, y1] = from, [x2, y2] = to
  const a = Math.atan2(y2 - y1, x2 - x1)
  const hx = x2 - Math.cos(a) * 10, hy = y2 - Math.sin(a) * 10
  const col = tone(t === 'neutral' ? 'edge' : t)
  return <g>
    <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={col === 'edge' ? C.edge : col} strokeWidth="2.5" strokeDasharray={dashed ? '6 5' : undefined} strokeLinecap="round" data-draw="" />
    <path d={`M${x2},${y2} l${-Math.cos(a - 0.5) * 12},${-Math.sin(a - 0.5) * 12} m${Math.cos(a - 0.5) * 12},${Math.sin(a - 0.5) * 12} l${-Math.cos(a + 0.5) * 12},${-Math.sin(a + 0.5) * 12}`} fill="none" stroke={col === 'edge' ? C.edge : col} strokeWidth="2.5" strokeLinecap="round" />
    {label && <Tag x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 16} text={label} tone={t === 'neutral' ? 'neutral' : t} />}
  </g>
}

/** Pulsing halo around a point (current / active). */
export function Halo({ x, y, r = 20 }) {
  const ref = useRef()
  useEffect(() => { const tw = haloAnim(ref.current); return () => tw?.kill() }, [])
  return <circle ref={ref} cx={x} cy={y} r={r} fill="none" stroke={C.gold} strokeWidth="2" opacity=".7" style={{ transformOrigin: `${x}px ${y}px` }} />
}

/** Simple slab for stacks (OS layers etc.). */
export function Slab({ x, y, w = 200, h = 34, label, sub, tone: t = 'neutral', accent, onClick, selected, icon }) {
  const inter = onClick ? { onClick, style: { cursor: 'pointer' }, tabIndex: 0, role: 'button', onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && onClick() } : {}
  const fill = selected ? 'var(--gold-soft)' : t === 'dark' ? C.slot : t === 'green' ? 'var(--accent-soft)' : t === 'blue' ? 'var(--info-soft)' : C.body
  return <g {...inter}>
    <Box3 x={x} y={y} w={w} h={h} d={8} r={6} fill={fill} stroke={selected || accent ? C.gold : C.edge}>
      <FitText x={x + w / 2} y={y + h / 2 + (sub ? 0 : 5)} max={w - 16} textAnchor="middle" fontSize={13} minSize={10} fontWeight="700" fill={t === 'dark' ? '#e9efec' : C.text} fontFamily="var(--font)" data-fill="">{label}</FitText>
      {sub && <FitText x={x + w / 2} y={y + h / 2 + 13} max={w - 16} textAnchor="middle" fontSize={10} minSize={8} fill={t === 'dark' ? '#8fbcae' : C.muted} fontFamily="var(--mono)" data-fill="">{sub}</FitText>}
    </Box3>
  </g>
}

/** USB stick. */
export function Usb({ x, y, label, accent }) {
  return <g>
    <rect x={x} y={y} width={54} height={22} rx={5} fill={accent ? 'url(#illu-gold)' : C.body} stroke={C.edge} strokeWidth={S} data-draw="" />
    <rect x={x + 54} y={y + 5} width={16} height={12} rx={1} fill={C.body2} stroke={C.edge} strokeWidth={S} />
    <rect x={x + 58} y={y + 8} width={3} height={2} fill={C.slot} /><rect x={x + 58} y={y + 12} width={3} height={2} fill={C.slot} />
    <Led cx={x + 10} cy={y + 11} state="ok" r={2.5} />
    {label && <Tag x={x + 35} y={y + 38} text={label} mono tone={accent ? 'gold' : 'neutral'} />}
  </g>
}
