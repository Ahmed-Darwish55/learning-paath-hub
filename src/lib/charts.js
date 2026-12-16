/* ---------------------------------------------------------------------------
   charts.js — pure ECharts option builders for the Report page.
   Every builder takes `{ tokens, lang }` (tokens from useChartTheme()).
   Colour rules (dataviz): one accent for "done/progress", --line for the
   remainder, gold only for targets/today, text always in text tokens.
--------------------------------------------------------------------------- */
import { lessonsOf } from './data.js'

/* ---------- helpers ---------- */
const DAY = 864e5
const pad = n => String(n).padStart(2, '0')
export const fmtDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = s => new Date(s + 'T00:00:00')
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / DAY)
const addDays = (s, n) => fmtDate(new Date(parse(s).getTime() + n * DAY))
const pick = (v, lang) => (v == null ? '' : typeof v === 'string' ? v : v[lang] ?? v.ar ?? v.en ?? '')
const L = (lang, ar, en) => (lang === 'ar' ? ar : en)
const doneKey = (courseId, lessonId) => lessonId + '@' + courseId

/** colour + alpha → rgba string. Accepts #rgb, #rrggbb, rgb()/rgba(). */
export function alpha(color, a) {
  if (!color) return `rgba(0,0,0,${a})`
  const c = color.trim()
  if (c[0] === '#') {
    const h = c.length === 4 ? c.slice(1).split('').map(x => x + x).join('') : c.slice(1, 7)
    const n = parseInt(h, 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
  }
  const m = c.match(/rgba?\(([^)]+)\)/)
  if (m) { const [r, g, b] = m[1].split(',').map(s => parseFloat(s)); return `rgba(${r},${g},${b},${a})` }
  return c
}

const AR_DAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const shortDate = (s, lang) => { const d = parse(s); return lang === 'ar' ? `${d.getDate()} ${AR_MONTHS[d.getMonth()]}` : `${EN_MONTHS[d.getMonth()]} ${d.getDate()}` }

const axisBase = tokens => ({
  axisLine: { lineStyle: { color: tokens.line } },
  axisTick: { show: false },
  axisLabel: { color: tokens.muted, fontSize: 12, fontFamily: tokens.font },
  splitLine: { lineStyle: { color: tokens.line, type: 'dashed' } },
  nameTextStyle: { color: tokens.muted, fontSize: 11 }
})
const legendBase = tokens => ({ bottom: 0, icon: 'roundRect', itemWidth: 12, itemHeight: 8, itemGap: 18, textStyle: { color: tokens.text2, fontSize: 12, fontFamily: tokens.font } })

/* ---------- derived data (exported so Report can reuse them in tables) ---------- */
/** minutes studied per date: { 'YYYY-MM-DD': minutes } across all courses */
export function minutesByDay(data, state) {
  const out = {}
  Object.values(data.courses).forEach(c => lessonsOf(c).forEach(l => {
    const d = state.done[doneKey(c.id, l.id)]
    if (d) out[d] = (out[d] || 0) + (Number(l.min) || 0)
  }))
  return out
}
/** lessons done per date */
export function lessonsByDay(state) {
  const out = {}
  Object.values(state.done || {}).forEach(d => { if (d) out[d] = (out[d] || 0) + 1 })
  return out
}
/** per-section rows: { sec, total, done, min, minDone, quiz } */
export function sectionRows(course, state) {
  return (course.sections || []).map(sec => {
    const q = state.quiz[course.id + '-' + sec.id]
    let done = 0, min = 0, minDone = 0
    sec.lessons.forEach(l => { const m = Number(l.min) || 0; min += m; if (state.done[doneKey(course.id, l.id)]) { done++; minDone += m } })
    return { sec, total: sec.lessons.length, done, min, minDone, quiz: q && q.total ? Math.round((q.best / q.total) * 100) : null, quizRaw: q || null }
  })
}

/* =========================================================================
   1. Sections stacked — horizontal: done vs remaining lessons per section
   ========================================================================= */
export function sectionsStacked(course, state, { tokens, lang }) {
  const rows = sectionRows(course, state)
  const cats = rows.map(r => pick(r.sec.title, lang))
  const max = Math.max(1, ...rows.map(r => r.total))
  return {
    grid: { left: 8, right: 64, top: 8, bottom: 34, containLabel: true },
    legend: { ...legendBase(tokens), data: [L(lang, 'مكتمل', 'Done'), L(lang, 'متبقٍ', 'Remaining')] },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: alpha(tokens.text, 0.05) } },
      formatter: ps => {
        const r = rows[ps[0].dataIndex]
        return `<b>${cats[ps[0].dataIndex]}</b><br/>${L(lang, 'مكتمل', 'Done')}: <b>${r.done}</b> / ${r.total}<br/>${L(lang, 'الدقائق', 'Minutes')}: ${r.minDone} / ${r.min}`
      }
    },
    xAxis: { type: 'value', max, minInterval: 1, ...axisBase(tokens), name: L(lang, 'دروس', 'lessons'), nameLocation: 'end', nameGap: 8 },
    yAxis: { type: 'category', data: cats, inverse: true, ...axisBase(tokens), splitLine: { show: false }, axisLabel: { ...axisBase(tokens).axisLabel, color: tokens.text2, width: 150, overflow: 'truncate' } },
    series: [
      {
        name: L(lang, 'مكتمل', 'Done'), type: 'bar', stack: 'a', barWidth: 16,
        data: rows.map(r => r.done), itemStyle: { color: tokens.accent, borderRadius: [4, 0, 0, 4], borderColor: 'transparent', borderWidth: 1 },
        label: { show: true, position: 'insideLeft', formatter: p => (p.value ? p.value : ''), color: '#fff', fontSize: 11, fontWeight: 700 },
        emphasis: { focus: 'none' }
      },
      {
        name: L(lang, 'متبقٍ', 'Remaining'), type: 'bar', stack: 'a', barWidth: 16,
        data: rows.map(r => r.total - r.done), itemStyle: { color: alpha(tokens.text, 0.1), borderRadius: [0, 4, 4, 0] },
        label: { show: true, position: 'right', formatter: p => `${rows[p.dataIndex].done}/${rows[p.dataIndex].total}`, color: tokens.muted, fontSize: 11 },
        emphasis: { focus: 'none' }
      }
    ]
  }
}

/* =========================================================================
   2. Activity calendar — lessons done per day between path start and deadline
   ========================================================================= */
export function activityCalendar(state, start, end, { tokens, lang }) {
  const byDay = lessonsByDay(state)
  const data = []
  const n = dayDiff(start, end)
  for (let i = 0; i <= n; i++) { const d = addDays(start, i); data.push([d, byDay[d] || 0]) }
  const maxV = Math.max(1, ...data.map(x => x[1]))
  const ar = lang === 'ar'
  return {
    tooltip: { formatter: p => `<b>${shortDate(p.value[0], lang)}</b><br/>${p.value[1]} ${L(lang, 'درس', 'lessons')}` },
    visualMap: {
      type: 'piecewise', orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 14, itemHeight: 10, itemGap: 8,
      textStyle: { color: tokens.muted, fontSize: 11, fontFamily: tokens.font },
      pieces: [
        { value: 0, label: '0', color: alpha(tokens.text, 0.06) },
        { min: 1, max: 1, label: '1', color: alpha(tokens.accent, 0.35) },
        { min: 2, max: 3, label: '2–3', color: alpha(tokens.accent, 0.65) },
        { min: 4, label: '4+', color: tokens.accent }
      ],
      max: maxV
    },
    calendar: {
      top: 30, left: 44, right: 12, bottom: 44, cellSize: ['auto', 16], range: [start, end],
      orient: 'horizontal',
      splitLine: { show: false },
      itemStyle: { color: 'transparent', borderWidth: 2, borderColor: 'transparent' },
      dayLabel: { firstDay: ar ? 6 : 1, nameMap: ar ? AR_DAYS : 'en', color: tokens.muted, fontSize: 10, fontFamily: tokens.font, margin: 6 },
      monthLabel: { nameMap: ar ? AR_MONTHS : 'en', color: tokens.text2, fontSize: 12, fontFamily: tokens.font, margin: 8 },
      yearLabel: { show: false }
    },
    series: [{
      type: 'heatmap', coordinateSystem: 'calendar', data,
      itemStyle: { borderRadius: 3, borderWidth: 2, borderColor: 'transparent' },
      emphasis: { itemStyle: { borderColor: tokens.goldFill, borderWidth: 2 } }
    }]
  }
}

/* =========================================================================
   3. Quiz radar — best quiz % per section
   ========================================================================= */
export function quizRadar(course, state, { tokens, lang }) {
  const rows = sectionRows(course, state)
  const indicator = rows.map(r => ({ name: pick(r.sec.title, lang), max: 100 }))
  const values = rows.map(r => r.quiz ?? 0)
  return {
    tooltip: { trigger: 'item', formatter: () => rows.map(r => `${pick(r.sec.title, lang)}: <b>${r.quiz == null ? '—' : r.quiz + '%'}</b>`).join('<br/>') },
    radar: {
      indicator: indicator.length >= 3 ? indicator : [...indicator, ...Array(3 - indicator.length).fill({ name: ' ', max: 100 })],
      radius: '62%', center: ['50%', '52%'], splitNumber: 4, alignTicks: false, shape: 'polygon',
      axisName: { color: tokens.text2, fontSize: 11, fontFamily: tokens.font, width: 110, overflow: 'break' },
      splitLine: { lineStyle: { color: tokens.line } },
      splitArea: { areaStyle: { color: [alpha(tokens.text, 0.02), 'transparent'] } },
      axisLine: { lineStyle: { color: tokens.line } }
    },
    series: [{
      type: 'radar', symbol: 'circle', symbolSize: 8,
      data: [{ value: values.length >= 3 ? values : [...values, ...Array(3 - values.length).fill(0)], name: L(lang, 'أفضل نتيجة', 'Best score') }],
      lineStyle: { color: tokens.accent, width: 2 },
      itemStyle: { color: tokens.accent, borderColor: '#fff', borderWidth: 2 },
      areaStyle: { color: alpha(tokens.accent, 0.18) },
      label: { show: true, formatter: p => (p.value ? p.value + '%' : ''), color: tokens.text, fontSize: 11, fontWeight: 700 }
    }]
  }
}

/* =========================================================================
   4. Minutes per day — line/area with dashed target
   ========================================================================= */
export function minutesPerDay(data, state, { tokens, lang, start, today, target = 45, compact = false }) {
  const byDay = minutesByDay(data, state)
  const dates = Object.keys(byDay).sort()
  const from = start || dates[0] || today
  const to = [today, dates[dates.length - 1]].filter(Boolean).sort().pop()
  const n = Math.max(13, dayDiff(from, to))
  const xs = [], ys = []
  for (let i = 0; i <= n; i++) { const d = addDays(from, i); xs.push(d); ys.push(byDay[d] || 0) }
  const maxY = Math.max(target, ...ys)
  return {
    grid: compact ? { left: 4, right: 30, top: 14, bottom: 2, containLabel: true } : { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: tokens.muted, type: 'dashed' } },
      formatter: ps => `<b>${shortDate(ps[0].axisValue, lang)}</b><br/>${ps[0].value} ${L(lang, 'دقيقة', 'min')} · ${L(lang, 'الهدف', 'target')} ${target}`
    },
    xAxis: { type: 'category', data: xs, boundaryGap: false, ...axisBase(tokens), splitLine: { show: false }, axisLabel: { ...axisBase(tokens).axisLabel, formatter: v => shortDate(v, lang), hideOverlap: true } },
    yAxis: { type: 'value', max: Math.ceil(maxY / 15) * 15, minInterval: 15, ...axisBase(tokens), axisLine: { show: false }, ...(compact ? { splitNumber: 2 } : { name: L(lang, 'دقيقة', 'min'), nameGap: 10 }) },
    series: [{
      type: 'line', data: ys.map(v => (v ? v : { value: 0, symbol: 'none' })), smooth: 0.2, showSymbol: true, showAllSymbol: true, symbol: 'circle', symbolSize: 8,
      lineStyle: { color: tokens.accent, width: 2 },
      itemStyle: { color: tokens.accent, borderColor: '#fff', borderWidth: 2 },
      areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: alpha(tokens.accent, 0.28) }, { offset: 1, color: alpha(tokens.accent, 0.02) }] } },
      emphasis: { focus: 'none' },
      markLine: {
        symbol: 'none', silent: true,
        lineStyle: { color: tokens.goldInk, type: 'dashed', width: 1.5 },
        label: { position: 'insideEndTop', formatter: `${L(lang, 'الهدف', 'target')} ${target}`, color: tokens.goldInk, fontSize: 11, fontWeight: 700, fontFamily: tokens.font },
        data: [{ yAxis: target }]
      }
    }]
  }
}

/* =========================================================================
   5. Days gauge — slim arc: days left vs total path length
   ========================================================================= */
export function daysGauge(daysLeft, totalDays, { tokens, lang }) {
  const total = Math.max(1, totalDays)
  const left = Math.max(0, Math.min(total, daysLeft))
  return {
    tooltip: { formatter: () => `${left} / ${total} ${L(lang, 'يوم', 'days')}` },
    series: [{
      type: 'gauge', startAngle: 210, endAngle: -30, min: 0, max: total, radius: '96%', center: ['50%', '62%'],
      progress: { show: true, width: 10, roundCap: true, itemStyle: { color: tokens.accent } },
      axisLine: { roundCap: true, lineStyle: { width: 10, color: [[1, alpha(tokens.text, 0.08)]] } },
      pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
      anchor: { show: false },
      title: { show: true, offsetCenter: [0, '28%'], color: tokens.muted, fontSize: 12, fontFamily: tokens.font },
      detail: { valueAnimation: true, offsetCenter: [0, '-6%'], color: tokens.text, fontSize: 34, fontWeight: 800, fontFamily: tokens.font, formatter: v => Math.round(v) },
      data: [{ value: left, name: L(lang, `يوم متبقٍ من ${total}`, `days left of ${total}`) }]
    }]
  }
}

/* =========================================================================
   6. Steps timeline — Gantt-like bars for the 7 steps with a "today" line
   ========================================================================= */
export function stepsTimeline(steps, today, { tokens, lang, doneIds = [], currentId = null }) {
  const start = steps[0].start
  const end = steps[steps.length - 1].end
  const span = dayDiff(start, end) + 1
  const names = steps.map(s => `${s.n}. ${pick(s.title, lang)}`)
  const offsets = steps.map(s => dayDiff(start, s.start))
  const lens = steps.map(s => dayDiff(s.start, s.end) + 1)
  const todayX = Math.min(span, Math.max(0, dayDiff(start, today)))
  const status = s => (doneIds.includes(s.id) ? 'done' : s.id === currentId ? 'current' : today > s.end ? 'late' : 'next')
  const colorOf = s => ({ done: tokens.accent, current: tokens.goldFill, late: alpha(tokens.bad, 0.75), next: alpha(tokens.text, 0.12) })[status(s)]
  const statusLabel = s => ({ done: L(lang, 'منجزة', 'Done'), current: L(lang, 'الحالية', 'Current'), late: L(lang, 'متأخرة', 'Overdue'), next: L(lang, 'قادمة', 'Upcoming') })[status(s)]
  return {
    grid: { left: 8, right: 88, top: 26, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: alpha(tokens.text, 0.05) } },
      formatter: ps => { const i = ps[0].dataIndex, s = steps[i]; return `<b>${names[i]}</b><br/>${shortDate(s.start, lang)} → ${shortDate(s.end, lang)} · ${lens[i]} ${L(lang, 'يوم', 'days')}<br/>${statusLabel(s)}` }
    },
    xAxis: {
      type: 'value', min: 0, max: span, interval: 7, ...axisBase(tokens),
      axisLabel: { ...axisBase(tokens).axisLabel, formatter: v => shortDate(addDays(start, v), lang), hideOverlap: true }
    },
    yAxis: { type: 'category', data: names, inverse: true, ...axisBase(tokens), splitLine: { show: false }, axisLabel: { ...axisBase(tokens).axisLabel, color: tokens.text2, width: 190, overflow: 'truncate' } },
    series: [
      { type: 'bar', stack: 't', data: offsets, itemStyle: { color: 'transparent' }, silent: true, barWidth: 14, emphasis: { disabled: true }, tooltip: { show: false } },
      {
        type: 'bar', stack: 't', barWidth: 14,
        data: steps.map((s, i) => ({ value: lens[i], itemStyle: { color: colorOf(s), borderRadius: 4 } })),
        label: { show: true, position: 'right', formatter: p => statusLabel(steps[p.dataIndex]), color: tokens.muted, fontSize: 11, fontFamily: tokens.font },
        emphasis: { focus: 'none' },
        markLine: {
          symbol: 'none', silent: true, animation: false,
          lineStyle: { color: tokens.goldInk, type: 'dashed', width: 1.5 },
          label: { position: 'end', rotate: 0, distance: 6, formatter: L(lang, 'اليوم', 'today'), color: tokens.goldInk, fontSize: 11, fontWeight: 700, fontFamily: tokens.font },
          data: [{ xAxis: todayX }]
        }
      }
    ]
  }
}
