import Loader from './Loader.jsx'
import { useEffect, useRef, useState } from 'react'

/* ---------------------------------------------------------------------------
   Chart — thin React wrapper around Apache ECharts (lazy-loaded, tree-shaken).
   <Chart option={...} height={260} ariaLabel="…" onEvents={{ click: fn }} />
   - loads echarts/core + only the charts/components we use, on first mount
   - canvas renderer, dirty-rect, ResizeObserver, dispose on unmount
   - re-applies `option` with notMerge, re-themes when <html data-theme> flips
   - font from --font, tooltips confined (RTL-safe), aria enabled
--------------------------------------------------------------------------- */

const TOKEN_NAMES = ['accent', 'accent-fill', 'gold-fill', 'gold-ink', 'text', 'text-2', 'muted', 'line', 'bad', 'info', 'font', 'mono']
const camel = s => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())

/** Read the semantic colour/font tokens the charts need from :root. */
export function readTokens() {
  const out = {}
  if (typeof document === 'undefined') { TOKEN_NAMES.forEach(n => (out[camel(n)] = '')); return out }
  const cs = getComputedStyle(document.documentElement)
  TOKEN_NAMES.forEach(n => { out[camel(n)] = cs.getPropertyValue('--' + n).trim() })
  // Contour design: data series use its lime (light theme: a deeper lime that reads on white)
  const ct = cs.getPropertyValue('--ct-chart').trim(); if (ct) out.accent = ct
  out.theme = document.documentElement.getAttribute('data-theme') || 'light'
  out.dir = document.documentElement.getAttribute('dir') || 'rtl'
  return out
}

/** Subscribe to the current theme tokens; updates when data-theme / dir / class on <html> changes. */
export function useChartTheme() {
  const [tokens, setTokens] = useState(readTokens)
  useEffect(() => {
    const el = document.documentElement
    let raf = 0
    const sync = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setTokens(readTokens())) }
    const mo = new MutationObserver(sync)
    mo.observe(el, { attributes: true, attributeFilter: ['data-theme', 'data-design', 'data-skin', 'dir', 'class', 'style'] })
    // fonts can arrive after first paint; one late sync keeps text metrics right
    if (document.fonts?.ready) document.fonts.ready.then(sync).catch(() => {})
    return () => { mo.disconnect(); cancelAnimationFrame(raf) }
  }, [])
  return tokens
}

let echartsPromise
function loadECharts() {
  if (!echartsPromise) {
    echartsPromise = Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers')
    ]).then(([core, charts, comps, renderers]) => {
      core.use([
        charts.BarChart, charts.LineChart, charts.PieChart, charts.HeatmapChart, charts.GaugeChart, charts.RadarChart,
        comps.GridComponent, comps.TooltipComponent, comps.LegendComponent, comps.VisualMapComponent,
        comps.CalendarComponent, comps.TitleComponent, comps.RadarComponent, comps.MarkLineComponent, comps.AriaComponent,
        renderers.CanvasRenderer
      ])
      return core
    })
  }
  return echartsPromise
}

function withDefaults(option, tokens) {
  if (!option) return option
  return {
    backgroundColor: 'transparent',
    animationDuration: 700,
    animationEasing: 'cubicOut',
    aria: { enabled: true, ...(option.aria || {}) },
    ...option,
    textStyle: { fontFamily: tokens.font || 'sans-serif', color: tokens.text, ...(option.textStyle || {}) },
    tooltip: option.tooltip === false ? undefined : {
      confine: true,
      appendToBody: false,
      backgroundColor: tokens.theme === 'dark' ? 'rgba(20,35,31,.96)' : 'rgba(255,255,255,.97)',
      borderColor: tokens.line,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: tokens.text, fontFamily: tokens.font || 'sans-serif', fontSize: 13 },
      extraCssText: `direction:${tokens.dir || 'rtl'};text-align:start;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.14)`,
      ...(option.tooltip || {})
    }
  }
}

export default function Chart({ option, height = 260, ariaLabel, onEvents, className, style }) {
  const hostRef = useRef(null)
  const chartRef = useRef(null)
  const eventsRef = useRef(onEvents)
  const tokens = useChartTheme()
  const [ready, setReady] = useState(false)
  eventsRef.current = onEvents

  // init once; dispose on unmount
  useEffect(() => {
    let alive = true, ro
    loadECharts().then(echarts => {
      if (!alive || !hostRef.current) return
      const inst = echarts.init(hostRef.current, null, { renderer: 'canvas', useDirtyRect: true })
      chartRef.current = inst
      const names = ['click', 'dblclick', 'mouseover', 'mouseout', 'legendselectchanged', 'datazoom']
      names.forEach(n => inst.on(n, params => { const fn = eventsRef.current && eventsRef.current[n]; if (fn) fn(params, inst) }))
      ro = new ResizeObserver(() => { if (chartRef.current && !chartRef.current.isDisposed()) chartRef.current.resize() })
      ro.observe(hostRef.current)
      setReady(true)
    }).catch(err => console.error('[Chart] echarts failed to load', err))
    return () => {
      alive = false
      ro && ro.disconnect()
      if (chartRef.current) { chartRef.current.dispose(); chartRef.current = null }
    }
  }, [])

  // (re)apply option when it or the theme changes
  useEffect(() => {
    const inst = chartRef.current
    if (!ready || !inst || inst.isDisposed() || !option) return
    inst.setOption(withDefaults(option, tokens), { notMerge: true, lazyUpdate: true })
  }, [ready, option, tokens])

  // keep canvas crisp when printing (print media changes layout width)
  useEffect(() => {
    const before = () => chartRef.current && !chartRef.current.isDisposed() && chartRef.current.resize()
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', before)
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', before) }
  }, [])

  return (
    <div className="chart-wrap" style={{ position: 'relative', width: '100%' }}>
      <div
        ref={hostRef}
        className={className}
        role="img"
        aria-label={ariaLabel}
        style={{ width: '100%', height, minHeight: height, direction: 'ltr', opacity: ready ? 1 : 0, transition: 'opacity .4s', ...style }}
      />
      {!ready && <div style={{ position: 'absolute', inset: 0 }}><Loader height={height} /></div>}
    </div>
  )
}
