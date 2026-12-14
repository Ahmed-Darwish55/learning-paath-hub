// Generates the "Contour" redesign mockup pages (static HTML) into ./pages
import fs from 'node:fs'
const OUT = new URL('./pages/', import.meta.url).pathname
fs.mkdirSync(OUT, { recursive: true })

/* ---------- icons (one stroke family, 1.75px) ---------- */
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7',
  tool: 'M14 6l4 4M3 21l7-7M14.5 3.5l6 6-3 3-6-6zM9 14l-2-2',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  play: 'M8 5v14l11-7z',
  chev: 'M15 6l-6 6 6 6',
  chevd: 'M6 9l6 6 6-6',
  back: 'M9 6l6 6-6 6',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  check: 'M5 12.5l4.5 4.5L19 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  term: 'M4 5h16v14H4zM8 10l3 2-3 2M13 15h4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z',
  cal: 'M4 6h16v15H4zM4 10h16M9 3v4M15 3v4',
  note: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6',
  glos: 'M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2zM9 8h5M9 12h5',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  task: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  db: 'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zM4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  server: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  net: 'M12 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 9v3M12 12l-6 3.5M12 12l6 3.5',
  share: 'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13',
  plus: 'M12 5v14M5 12h14',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM19 11a7 7 0 0 1-14 0M12 18v3',
  text: 'M4 7V5h16v2M9 19h6M12 5v14',
  bell: 'M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16zM10 21h4',
  team: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-3.5 3.8-5.5 7-5.5s6 2 7 5.5M17 11a3 3 0 1 0 0-6M22 21c-.6-2.5-2.2-4-4.5-4.7',
  cert: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 14 7 22l5-3 5 3-1.5-8',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  bot: 'M5 9h14v10H5zM12 5v4M9 13h.01M15 13h.01M9 16h6',
}
const ic = (n, s = 18, w = 1.75) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`
const ring = (pct, size = 44, sw = 4, label = pct + '%') => {
  const r = (size - sw) / 2, c = 2 * Math.PI * r
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="${sw}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--lime)" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c*pct/100} ${c}"/></svg><b>${label}</b></div>`
}

/* ---------- topographic contours (marching squares over a smooth field) ---------- */
function topo(W, H, seed = 1, step = 18, levels = 14) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const bumps = Array.from({ length: 7 }, () => ({ x: rnd() * W, y: rnd() * H, r: (0.18 + rnd() * 0.3) * Math.max(W, H), a: rnd() > .3 ? 1 : -.6 }))
  const f = (x, y) => bumps.reduce((v, b) => v + b.a * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r)), 0) + 0.06 * Math.sin(x / 90 + y / 140) + 0.04 * Math.cos(y / 70 - x / 200)
  const nx = Math.ceil(W / step) + 1, ny = Math.ceil(H / step) + 1
  const g = []; let mn = 1e9, mx = -1e9
  for (let j = 0; j < ny; j++) { g[j] = []; for (let i = 0; i < nx; i++) { const v = f(i * step, j * step); g[j][i] = v; mn = Math.min(mn, v); mx = Math.max(mx, v) } }
  let d = '', dMajor = ''
  for (let L = 1; L <= levels; L++) {
    const t = mn + (mx - mn) * L / (levels + 1)
    let seg = ''
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], e = g[j + 1][i]
      const pts = []
      const lerp = (p, q, x0, y0, x1, y1) => { const k = (t - p) / (q - p); return [(x0 + (x1 - x0) * k).toFixed(1), (y0 + (y1 - y0) * k).toFixed(1)] }
      const X = i * step, Y = j * step
      if ((a > t) !== (b > t)) pts.push(lerp(a, b, X, Y, X + step, Y))
      if ((b > t) !== (c > t)) pts.push(lerp(b, c, X + step, Y, X + step, Y + step))
      if ((c > t) !== (e > t)) pts.push(lerp(c, e, X + step, Y + step, X, Y + step))
      if ((e > t) !== (a > t)) pts.push(lerp(e, a, X, Y + step, X, Y))
      if (pts.length >= 2) seg += `M${pts[0]}L${pts[1]}`
      if (pts.length === 4) seg += `M${pts[2]}L${pts[3]}`
    }
    if (L % 4 === 0) dMajor += seg; else d += seg
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1"/><path d="${dMajor}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`
}
const BG = topo(1600, 1000, 7)

/* ---------- data ---------- */
const WEEKS = [
  ['أساسيات الأنظمة والشبكات', 'on', '10–15 ديسمبر'],
  ['قواعد البيانات ونظم المعلومات الجغرافية', 'lock', '16–21 ديسمبر', 2],
  ['البيانات المكانية ولوحات المعلومات', 'lock', '22–29 ديسمبر', 3],
  ['نشر الخرائط عبر الويب', 'lock', '30 ديسمبر – 5 يناير', 1],
  ['إدارة الخرائط والتطبيقات', 'lock', '6–12 يناير', 2],
  ['العمل الميداني والجودة والتسليم', 'lock', '13–19 يناير', 4],
  ['المشروع التطبيقي الختامي', 'lock', '20–29 يناير', 1],
]
const W1 = [
  ['أساسيات Ubuntu Linux Server', 'var(--lime)', '9/33', 'linux'],
  ['أساسيات شبكات الحاسوب', 'var(--sky)', 'قيد الإعداد', 'net'],
  ['مقدمة في Docker', 'var(--violet)', 'قيد الإعداد', 'box'],
  ['جلسة تعريفية: الصلاحيات والعمل الآمن', 'var(--amber)', 'جلسة مباشرة', 'bot'],
  ['المهمة العملية', 'var(--amber)', 'يراجعها مدير التسليم', 'task'],
]
const LINUX = [
  ['s1', 'مقدمة وتثبيت Ubuntu', [['1.1', 'مقدمة الكورس', 2, 1], ['1.2', 'ما هو الخادم؟', 9, 1], ['1.3', 'ما هو Linux؟', 6, 1], ['1.4', 'ما هو Ubuntu؟', 6, 1], ['1.5', 'تنزيل Ubuntu وتجهيز وسيط التثبيت', 16, 1], ['1.6', 'تثبيت Ubuntu Server', 18, 1], ['1.7', 'إضافي: Ubuntu بجوار Windows', 17, 1]]],
  ['s2', 'اليوم الأول: الأساسيات', [['2.1', 'الأمان 101: root و sudo', 8, 1], ['2.2', 'التنقّل: ls و cd و mkdir', 16, 1], ['2.3', 'قراءة الملفات وحيل الـ shell', 15, 2], ['2.4', 'التحكم في الناتج: grep و less', 8, 0], ['2.5', 'النسخ والنقل: mv و cp', 10, 0], ['2.6', 'إيقاف التشغيل: shutdown', 5, 0]]],
  ['s3', 'اليوم الثاني: إدارة النظام', []],
  ['s4', 'اليوم الثالث: خدمات حقيقية', []],
]

/* ---------- shell pieces ---------- */
function sidebar(ctx) {
  const inCourse = ctx.inCourse
  let tree = ''
  if (!inCourse) {
    tree += `<div class="sb-label">مسار التدريب</div>`
    WEEKS.forEach((w, i) => {
      tree += `<div class="wk ${w[1] === 'on' ? 'on' : ''}"><span class="c">${i + 1}</span><span class="ttl">${w[0]}</span>${w[1] === 'lock' ? `<span class="badge">${w[3]}</span><span class="lock">${ic('lock', 15)}</span>` : `<span class="lock">${ic('chevd', 15)}</span>`}</div>`
      if (i === 0) tree += `<div class="tree">${W1.map((c, k) => `<div class="leaf ${k === 0 && ctx.page === 'course' ? 'on' : ''}"><span class="d" style="background:${c[1]}"></span><span class="tx">${c[0]}<small>${k === 0 ? '' : c[2]}</small></span>${k === 0 ? `<span class="cnt">${c[2]}</span>` : ''}</div>`).join('')}</div>`
    })
  } else {
    tree += `<div class="wk" style="margin-top:4px"><span class="c" style="border-color:var(--lime);color:var(--lime-text)">${ic('back', 14)}</span><span class="ttl">أساسيات Ubuntu Linux Server<small class="faint" style="display:block;font-weight:400;font-size:11.5px">9 من 33 درسًا</small></span></div>`
    LINUX.slice(0, 2).forEach(s => {
      tree += `<div class="sb-label">القسم ${s[0].slice(1)} · ${s[1]}</div>`
      s[2].forEach(l => tree += `<div class="leaf o ${l[3] === 2 ? 'on' : ''}" style="padding-inline-start:10px"><span class="d" style="background:${l[3] === 1 ? 'var(--lime)' : l[3] === 2 ? 'var(--lime)' : 'var(--line-2)'};${l[3] === 2 ? 'box-shadow:0 0 0 4px var(--lime-soft)' : ''}"></span><span class="tx"><span class="mono" style="color:var(--ink-3);font-size:11.5px;margin-inline-end:6px">${l[0]}</span>${l[1]}</span><span class="cnt">${l[2]} د</span></div>`)
    })
    tree = tree.replace(/::before/, '')
  }
  return `<aside class="side"><div class="side-in">
  <div class="brand"><div class="brand-mark">${ic('map', 20, 2)}</div><div><b>Learning Hub</b><small>مسار Solution Engineer</small></div></div>
  <div class="search">${ic('search', 16)}<span>ابحث في الدروس والمصطلحات</span><kbd>⌘K</kbd></div>
  <div class="sb-prog">${ring(27, 46, 4)}<div class="t"><b class="num">9<span style="color:var(--ink-3);font-weight:400">/33</span></b><small>دروس مكتملة · سلسلة 4 أيام</small></div></div>
  <div class="sb-scroll">${tree}</div>
  <div class="sb-tools"><div class="h" style="padding-bottom:0"><span class="row" style="gap:8px">${ic('tool', 15)} الأدوات <span class="mono" style="font-weight:500">8</span></span>${ic('chev', 14)}</div></div>
  <div class="sb-me"><div class="ava">أد</div><div class="who">أحمد درويش<small>Solution Engineer</small></div><span class="ib">${ic(ctx.theme === 'dark' ? 'sun' : 'moon', 16)}</span><span class="ib">${ic('gear', 16)}</span></div>
</div></aside>`
}
function topbar(crumbs, right = '') {
  const parts = crumbs.map((c, i) => `${i ? '<span class="sep">‹</span>' : ''}<span class="${i === crumbs.length - 1 ? 'cur' : ''}">${c}</span>`).join('')
  return `<header class="top"><div class="crumb">${crumbs.length > 1 ? `<span class="back">${ic('back', 16)}</span>` : `<span class="back" style="background:var(--lime);color:var(--lime-ink);border:0">${ic('home', 16)}</span>`}${parts}</div>${right}<span class="pill">${ic('search', 15)} <span>بحث</span> <kbd class="mono" style="font-size:11px;opacity:.7">⌘K</kbd></span><span class="ib" style="width:38px;height:38px;border-radius:12px">${ic('bell', 16)}</span></header>`
}
function phoneTop(title, sub, left = 'menu') {
  return `<div class="ptop"><span class="ib">${ic(left, 18)}</span><div class="ttl"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><span class="ib">${ic('search', 18)}</span><div class="ava" style="width:40px;height:40px">أد</div></div>`
}
function tabbar(active) {
  const t = [['home', 'home', 'الرئيسية'], ['courses', 'book', 'المقررات'], ['tools', 'tool', 'الأدوات'], ['report', 'chart', 'التقرير']]
  return `<nav class="tabbar">${t.map(x => `<span class="tab ${active === x[0] ? 'on' : ''}">${ic(x[1], 21)}${x[2]}</span>`).join('')}<span class="tab ${active === 'path' ? 'on' : ''}">${ring(27, 26, 3, '')}المسار</span></nav>`
}
const gutter = `<div class="gutter"><span class="fab lime">${ic('tool', 22)}</span><span class="fab">${ic('term', 22)}</span></div><div class="ai-orb"><span class="o">${ic('spark', 18, 2)}</span><span>Darwish AI<small>اسأل عن أي درس</small></span></div>`

function page(name, ctx, body, { crumbs = ['الرئيسية'], ptitle = '', psub = '', tab = 'home', pleft = 'menu', topRight = '' } = {}) {
  for (const theme of ['dark', 'light']) {
    const c = { ...ctx, theme, page: name }
    const html = `<!doctype html><html lang="ar" dir="rtl" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><link rel="stylesheet" href="../styles.css"></head><body>
<div class="topo">${BG}</div>
<div class="shell">${sidebar(c)}<main class="main">${topbar(crumbs, topRight)}${phoneTop(ptitle || crumbs[crumbs.length - 1], psub, pleft)}<div class="wrap">${typeof body === 'function' ? body(c) : body}</div></main></div>
${gutter}${tabbar(tab)}</body></html>`
    fs.writeFileSync(OUT + `${name}-${theme}.html`, html)
  }
}

/* ---------- signature: the route across the contours ---------- */
function route(h = 150) {
  // RTL: week 1 on the right, summit (final project) on the left
  const xs = [940, 800, 660, 520, 380, 240, 90], ys = [112, 84, 104, 66, 80, 46, 22]
  let d = `M${xs[0]} ${ys[0]}`
  for (let i = 1; i < xs.length; i++) { const mx = (xs[i - 1] + xs[i]) / 2; d += ` C${mx} ${ys[i - 1]} ${mx} ${ys[i]} ${xs[i]} ${ys[i]}` }
  const prog = `M${xs[0]} ${ys[0]} C${(xs[0] + xs[1]) / 2} ${ys[0]} ${(xs[0] + xs[1]) / 2} ${ys[1]} ${xs[1]} ${ys[1]}`
  const nodes = xs.map((x, i) => {
    const cur = i === 0, last = i === 6
    return `<g transform="translate(${x} ${ys[i]})">${cur ? `<circle r="20" fill="rgba(198,244,50,.12)"/><circle r="12" fill="#c6f432"/><text y="4.5" text-anchor="middle" font-family="IBM Plex Mono, IBM Plex Sans Arabic" font-weight="700" font-size="12" fill="#10200a">1</text>` : last ? `<circle r="14" fill="#16201a" stroke="#c6f432" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M-4 6V-7M-4 -7h9l-2 3.5 2 3.5h-9" fill="none" stroke="#c6f432" stroke-width="1.6" stroke-linejoin="round"/>` : `<circle r="10" fill="#16201a" stroke="rgba(255,255,255,.28)" stroke-width="1.5"/><text y="4" text-anchor="middle" font-family="IBM Plex Mono, IBM Plex Sans Arabic" font-size="10.5" fill="#9fb0a8">${i + 1}</text>`}
    <text y="${cur ? 40 : 32}" text-anchor="middle" font-family="IBM Plex Sans Arabic" font-size="${cur ? 13 : 11.5}" font-weight="${cur ? 700 : 500}" fill="${cur ? '#fff' : '#8a9a92'}">${['الأنظمة والشبكات', 'قواعد البيانات', 'البيانات المكانية', 'نشر الخرائط', 'إدارة التطبيقات', 'الميدان والتسليم', 'المشروع الختامي'][i]}</text></g>`
  }).join('')
  const rp = `<div class="route-p"><div class="ln"><i></i></div>${['الأنظمة','البيانات','المكانية','النشر','الإدارة','الميدان','الختامي'].map((t,i)=>`<div class="n ${i===0?'on':''} ${i===6?'end':''}"><span>${i===6?'⚑':i+1}</span>${i===0||i===6?t:''}</div>`).join('')}</div>`
  return rp + `<div class="route" style="height:${h}px"><svg viewBox="0 0 1000 150" preserveAspectRatio="xMidYMid meet"><path d="${d}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/><path d="${prog}" pathLength="100" stroke-dasharray="18 100" fill="none" stroke="#c6f432" stroke-width="3" stroke-linecap="round"/>${nodes}</svg></div>`
}
function cover(kind, seed, color) {
  const glyph = { linux: 'server', net: 'net', box: 'box', db: 'db', map: 'map', bot: 'bot', task: 'task', globe: 'globe' }[kind] || 'book'
  return `<div class="cov" style="background:linear-gradient(150deg, color-mix(in srgb, ${color} 22%, var(--surface-2)), var(--surface-2));color:color-mix(in srgb, ${color} 30%, transparent)">${topo(400, 130, seed, 12, 10)}<div style="position:absolute;inset-inline-end:18px;bottom:16px;width:54px;height:54px;border-radius:16px;display:grid;place-items:center;background:var(--surface);border:1px solid var(--line-2);color:${color};box-shadow:var(--shadow)">${ic(glyph, 26)}</div></div>`
}

/* ================= PAGES ================= */
// 1 HOME
page('01-home', {}, `
<section class="card hero"><div class="topo-h">${topo(1200, 360, 3, 16, 12)}</div><div class="in">
  <div class="eyebrow">${ic('map', 15)} مسار تأهيل مهندس الحلول <span class="faint" style="font-weight:500">· الأسبوع 1 من 7</span></div>
  <h1 style="margin-top:10px">مساء الخير، أحمد</h1>
  <p class="muted" style="font-size:16px;margin-top:6px">بقي على الموعد النهائي <b class="mono" style="color:#fff">46</b> يومًا. أنت متقدّم على خطتك بيوم واحد.</p>
  <div class="now"><span class="play">${ic('play', 24, 2)}</span><div class="t"><small>تابع من حيث توقفت</small><b>قراءة الملفات وحيل الـ shell</b><div class="meta">أساسيات Ubuntu Linux Server · الدرس <span class="mono">2.3</span> · <span class="mono">15</span> دقيقة</div></div><div class="hide-p">${ring(40, 52, 4)}</div></div>
  ${route()}
</div></section>
<div class="grid g4" style="margin-top:18px">
  <div class="card stat"><div class="k">دروس مكتملة</div><div class="v">9<small>/33</small></div><div class="bar"><i style="width:27%"></i></div></div>
  <div class="card stat"><div class="k">سلسلة الأيام</div><div class="v">4<small> أيام</small></div><div class="faint">أطول سلسلة: <span class="mono">6</span></div></div>
  <div class="card stat"><div class="k">وقت التعلّم اليوم</div><div class="v">38<small> د</small></div><div class="faint">الهدف: <span class="mono">60</span> دقيقة</div></div>
  <div class="card stat"><div class="k">متوسط الاختبارات</div><div class="v">86<small>%</small></div><div class="faint">آخر اختبار: <span class="mono">12/14</span></div></div>
</div>
<div class="grid g2" style="margin-top:18px;grid-template-columns:1.25fr 1fr">
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:14px"><h2>خطة اليوم</h2><span class="chip lime">${ic('clock', 13)} <span class="mono">39</span> دقيقة</span></div>
    ${[['2.3', 'قراءة الملفات وحيل الـ shell', '15 د · جارٍ الآن', 'cur'], ['2.4', 'التحكم في الناتج: grep و less', '8 د'], ['2.5', 'النسخ والنقل: mv و cp', '10 د'], ['✓', 'اختبار القسم 2', '6 أسئلة', 'q']].map(x => `<div class="li"><span class="n ${x[3] === 'cur' ? 'done' : ''}">${x[0]}</span><div class="t"><b>${x[1]}</b><small>${x[2]}</small></div><span class="go">${ic('chev', 18)}</span></div>`).join('')}
  </div>
  <div class="grid" style="gap:18px;align-content:start">
    <div class="card"><div class="row" style="justify-content:space-between"><h3>المهمة العملية للأسبوع 1</h3><span class="chip">${ic('task', 13)} يراجعها مدير التسليم</span></div><p class="faint" style="margin:8px 0 14px">جهّز خادم Ubuntu، أنشئ مستخدمًا بصلاحيات محدودة، وشغّل Docker مع حاوية اختبار.</p><div class="row"><div class="bar" style="flex:1"><i style="width:20%"></i></div><span class="mono faint">1/5</span></div></div>
    <div class="card" style="display:flex;gap:14px;align-items:center"><span class="sub" style="width:48px;height:48px;display:grid;place-items:center;color:var(--lime-text)">${ic('cal', 22)}</span><div style="flex:1"><h3>جلسة مباشرة غدًا</h3><p class="faint">الصلاحيات والعمل الآمن · <span class="mono">11:00</span> صباحًا</p></div><span class="chip live">مباشر</span></div>
  </div>
</div>
<div class="sec-h"><h2>مقررات الأسبوع</h2><span class="faint"><a>عرض كل المقررات ‹</a></span></div>
<div class="grid g3">
${[['أساسيات Ubuntu Linux Server', 'linux', 'var(--lime)', 27, '9/33 درسًا · 5.5 ساعة'], ['أساسيات شبكات الحاسوب', 'net', 'var(--sky)', 0, 'قيد الإعداد'], ['مقدمة في Docker', 'box', 'var(--violet)', 0, 'قيد الإعداد']].map((c, i) => `<div class="card cc">${cover(c[1], 11 + i * 7, c[2])}<div class="bd"><h3>${c[0]}</h3><div class="faint">${c[4]}</div><div class="ft"><div class="bar"><i style="width:${c[3]}%"></i></div><span class="mono">${c[3]}%</span></div></div></div>`).join('')}
</div>`, { crumbs: ['الرئيسية'], ptitle: 'Learning Hub', psub: 'الأسبوع 1 من 7', tab: 'home' })

// 2 COURSES
page('02-courses', {}, `
<div class="row" style="justify-content:space-between;align-items:end;margin-bottom:18px"><div><div class="eyebrow">${ic('book', 15)} المقررات <span class="faint" style="font-weight:500">· 17 مقررًا في 7 أسابيع</span></div><h1 style="margin-top:6px">المقررات</h1></div><div class="seg hide-p"><span class="on">مسار التدريب</span><span>مقرراتي من Udemy</span></div></div>
<section class="card hero" style="margin-bottom:22px"><div class="topo-h">${topo(1200, 260, 5, 16, 10)}</div><div class="in" style="padding-bottom:12px"><div class="row" style="justify-content:space-between"><b style="color:#fff">خريطة الرحلة</b><span class="mono" style="color:#9fb0a8;font-size:12.5px">10 ديسمبر ← 29 يناير</span></div>${route(140)}</div></section>
${[0, 1].map(wi => `
<div class="card" style="margin-bottom:18px">
  <div class="row" style="gap:14px;margin-bottom:16px"><span class="c" style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font:700 16px 'IBM Plex Mono';${wi === 0 ? 'background:var(--lime);color:var(--lime-ink)' : 'border:1.5px solid var(--line-2);color:var(--ink-3)'}">${wi + 1}</span><div style="flex:1"><h2>${WEEKS[wi][0]}</h2><div class="faint"><span class="mono">${WEEKS[wi][2]}</span> · ${wi === 0 ? 'الأسبوع الحالي' : 'يُفتح بعد إنهاء الأسبوع 1'}</div></div>${wi === 0 ? ring(18, 52, 5) : `<span class="chip">${ic('lock', 13)} مقفل</span>`}</div>
  <div class="grid g3">${(wi === 0 ? [['أساسيات Ubuntu Linux Server', 'linux', 'var(--lime)', 27, '9/33 درسًا'], ['أساسيات شبكات الحاسوب', 'net', 'var(--sky)', 0, 'قيد الإعداد'], ['مقدمة في Docker', 'box', 'var(--violet)', 0, 'قيد الإعداد']] : [['أساسيات PostgreSQL', 'db', 'var(--sky)', 0, '42 درسًا'], ['QGIS للمبتدئين', 'map', 'var(--mint)', 0, '28 درسًا'], ['المهمة العملية', 'task', 'var(--amber)', 0, 'يراجعها مدير التسليم']]).map((c, i) => `<div class="card cc flat" style="${wi ? 'opacity:.72' : ''}">${cover(c[1], 31 + i * 5 + wi * 13, c[2])}<div class="bd"><h3>${c[0]}</h3><div class="faint">${c[4]}</div><div class="ft"><div class="bar"><i style="width:${c[3]}%"></i></div><span class="mono">${c[3]}%</span></div></div></div>`).join('')}</div>
</div>`).join('')}
`, { crumbs: ['الرئيسية', 'المقررات'], tab: 'courses', pleft: 'back' })

// 3 COURSE
page('03-course', { inCourse: true }, `
<section class="card hero"><div class="topo-h">${topo(1200, 320, 13, 16, 12)}</div><div class="in" style="display:flex;gap:28px;align-items:center;flex-wrap:wrap">
  <div style="flex:1;min-width:260px"><div class="eyebrow">${ic('server', 15)} الأسبوع 1 · Udemy · Cody Ray Miller</div><h1 style="margin-top:8px">أساسيات Ubuntu Linux Server</h1>
  <p class="muted" style="margin-top:8px;max-width:560px">من «ما هو الخادم؟» حتى تشغيل خدمات حقيقية: SSH و Samba و Apache و RAID.</p>
  <div class="row" style="margin-top:18px;flex-wrap:wrap"><span class="btn pri">${ic('play', 16, 2)} تابع الدرس 2.3</span><span class="btn" style="background:rgba(255,255,255,.06);color:#fff;border-color:rgba(255,255,255,.14)">${ic('note', 16)} دفتر الملاحظات</span></div></div>
  <div style="display:flex;gap:22px;align-items:center">${ring(27, 104, 8, '27%').replace('<b>', '<b style="font-size:20px;color:#fff">')}<div style="display:grid;gap:8px;font-size:13px;color:#b9c6bf"><span><b class="mono" style="color:#fff">9/33</b> درسًا</span><span><b class="mono" style="color:#fff">5.5</b> ساعة</span><span><b class="mono" style="color:#fff">4</b> أقسام · <b class="mono" style="color:#fff">4</b> اختبارات</span></div></div>
</div></section>
<div class="grid" style="grid-template-columns:1fr 300px;gap:18px;margin-top:18px">
<div>
${LINUX.map((s, si) => `<div class="card" style="margin-bottom:14px;padding:18px"><div class="row" style="margin-bottom:${s[2].length ? 12 : 0}px"><span class="mono" style="font-size:12px;color:var(--ink-3)">القسم ${si + 1}</span><h3 style="flex:1">${s[1]}</h3><span class="mono faint">${s[2].filter(l => l[3] === 1).length}/${s[2].length || 9}</span>${ic(s[2].length ? 'chevd' : 'chev', 16)}</div>
${s[2].slice(0, si === 0 ? 3 : 6).map(l => `<div class="li" style="padding:11px 14px"><span class="n ${l[3] === 1 ? 'done' : ''}" style="${l[3] === 2 ? 'border:1.5px solid var(--lime);color:var(--lime-text)' : ''}">${l[3] === 1 ? ic('check', 15, 2.4) : l[0]}</span><div class="t"><b style="font-size:14px">${l[1]}</b></div>${l[3] === 2 ? '<span class="chip lime">جارٍ الآن</span>' : ''}<span class="mono faint">${l[2]} د</span></div>`).join('')}
${si === 0 ? `<div class="faint" style="padding:10px 4px 0">+ 4 دروس مكتملة · اختبار القسم <span class="mono">8/8</span></div>` : ''}
${si === 1 ? `<div class="li" style="padding:11px 14px;border-style:dashed"><span class="n">${ic('flag', 15)}</span><div class="t"><b style="font-size:14px">اختبار القسم 2</b><small>6 أسئلة · سؤال واحد في كل شاشة</small></div></div>` : ''}
</div>`).join('')}
</div>
<div class="grid hide-p" style="align-content:start;gap:14px">
  <div class="card"><h3 style="margin-bottom:6px">ما المطلوب منك</h3><div class="kv"><span>الأقسام</span><b>1 إلى 4</b></div><div class="kv"><span>الاختبارات</span><b>4</b></div><div class="kv"><span>المهمة</span><b>خادم يعمل</b></div></div>
  <div class="card"><h3 style="margin-bottom:10px">أدوات هذا المقرر</h3>${[['term', 'طرفية Linux حقيقية'], ['server', 'مهام الخادم'], ['glos', 'مصطلحات المقرر']].map(t => `<div class="li" style="padding:10px 12px"><span class="n">${ic(t[0], 16)}</span><div class="t"><b style="font-size:13.5px">${t[1]}</b></div></div>`).join('')}</div>
</div></div>`, { crumbs: ['الرئيسية', 'الأسبوع 1', 'أساسيات Ubuntu Linux Server'], ptitle: 'Linux Server', psub: 'الأسبوع 1', tab: 'courses', pleft: 'back' })

// 4 LESSON
page('04-lesson', { inCourse: true }, `
<div class="lesson-grid"><article class="reading">
  <div class="row" style="flex-wrap:wrap;gap:8px"><span class="chip lime"><span class="mono">2.3</span> · القسم 2</span><span class="chip">${ic('clock', 13)} <span class="mono">15</span> دقيقة</span><span class="chip">المحطة <span class="mono">3/6</span></span></div>
  <h1 style="margin:14px 0 6px">قراءة الملفات وحيل الـ shell</h1>
  <p class="faint" style="direction:ltr;text-align:right;font-family:'IBM Plex Mono';font-size:12.5px">Reading Files &amp; Shell Navigation Tips</p>
  <div class="card flat" style="margin-top:20px;padding:18px 20px"><h3 style="margin-bottom:10px">ستتعلّم في هذا الدرس</h3><div class="grid g2" style="gap:8px 20px">${['TAB يكمل الأسماء بدلًا منك', 'cat يعرض الملف دون فتحه', 'السهم للأعلى يعيد الأوامر السابقة', '&& تشغّل عدة أوامر في سطر'].map(x => `<div class="row" style="gap:8px;font-size:14px"><span style="color:var(--lime-text)">${ic('check', 16, 2.2)}</span>${x}</div>`).join('')}</div></div>
  <h2>المحطة 3 · تشغيل عدة أوامر بـ &&</h2>
  <p>عندما تكتب أمرين بينهما <code class="mono">&&</code> فإن الـ shell ينفّذ الأمر الثاني فقط إذا نجح الأول. هذا يحميك من تنفيذ خطوة على مجلد غير موجود.</p>
  <div class="term"><div class="h"><i></i><i></i><i></i><span>ahmed@testserv: ~</span></div><pre><span class="p">$</span> mkdir reports <span class="p">&amp;&amp;</span> cd reports
<span class="p">$</span> pwd
/home/ahmed/reports
<span class="c"># mkdir succeeded, so cd ran</span></pre></div>
  <div class="callout"><span style="color:var(--lime-text)">${ic('spark', 20)}</span><div><b>قاعدة سريعة</b><p class="muted">استخدم <span class="mono">&&</span> عندما تعتمد الخطوة الثانية على نجاح الأولى. استخدم <span class="mono">;</span> عندما تريد التنفيذ في كل الأحوال.</p></div></div>
  <div class="card flat" style="padding:18px 20px;margin-top:8px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h3>سؤال المحطة</h3><span class="chip">1 من 1</span></div><p style="font-size:15px;margin-bottom:12px">ماذا يحدث إذا فشل <span class="mono">mkdir</span> في المثال السابق؟</p><div class="opt sel"><span class="k">أ</span>لا يُنفَّذ الأمر cd</div><div class="opt"><span class="k">ب</span>يُنفَّذ cd في المجلد الحالي</div></div>
  <div class="next-bar"><span class="btn ghost hide-p">${ic('back', 16)} المحطة السابقة</span><span class="faint show-p" style="padding-inline-start:6px">المحطة <span class="mono">3/6</span></span><span class="btn pri">المحطة التالية ${ic('chev', 16)}</span></div>
</article>
<aside class="rail"><div class="card" style="padding:18px"><div class="toc-h">محطات الدرس</div><div class="stops">${['استخدام TAB', 'الأمر cat', 'تشغيل عدة أوامر بـ &&', 'سجل الأوامر', 'الأسماء ذات المسافات', 'ملخّص وسؤال'].map((s, i) => `<div class="stop ${i < 2 ? 'done' : i === 2 ? 'on' : ''}"><span class="m">${i < 2 ? ic('check', 12, 3) : i + 1}</span>${s}</div>`).join('')}</div>
<div class="divider"></div><span class="btn sm" style="width:100%">${ic('play', 14, 2)} شغّل الفيديو هنا</span><span class="btn sm ghost" style="width:100%;margin-top:6px">${ic('note', 14)} أضف ملاحظة</span></div></aside></div>`,
  { crumbs: ['الرئيسية', 'الأسبوع 1', 'Linux Server', 'القسم 2'], ptitle: 'قراءة الملفات وحيل الـ shell', psub: 'الدرس 2.3 · المحطة 3/6', tab: 'courses', pleft: 'back', topRight: `<span class="pill"><span class="mono" style="color:var(--lime-text)">2.3</span> · <b>3</b>/6</span>` })

// 5 QUIZ
page('05-quiz', { inCourse: true }, `
<div class="qz">
  <div class="row" style="justify-content:space-between"><div><div class="eyebrow">${ic('flag', 15)} اختبار القسم 2</div><h2 style="margin-top:4px">اليوم الأول: الأساسيات</h2></div><span class="mono" style="font-size:22px;font-weight:600">4<span style="color:var(--ink-3)">/14</span></span></div>
  <div class="qz-track">${Array.from({ length: 14 }, (_, i) => `<i class="${i < 2 ? 'ok' : i === 2 ? 'bad' : i === 3 ? 'cur' : ''}"></i>`).join('')}</div>
  <div class="card" style="padding:28px">
    <span class="chip">صح أم خطأ</span>
    <h2 style="font-size:24px;margin:14px 0 22px;line-height:1.5">المستخدم <span class="mono">root</span> مقفل افتراضيًا في Ubuntu، فلا يمكنك تسجيل الدخول به ولا استخدام <span class="mono">su</span>.</h2>
    <div class="opt sel"><span class="k">أ</span>صحيح</div>
    <div class="opt"><span class="k">ب</span>خطأ</div>
    <div class="explain"><b style="color:var(--lime-text)">${ic('check', 15, 2.4).replace('<svg', '<svg style="display:inline;vertical-align:-3px"')} إجابة صحيحة</b><p class="muted" style="margin-top:4px">Ubuntu يقفل حساب root ويعتمد على sudo. هذا يمنع الدخول المباشر بأعلى صلاحية.</p></div>
  </div>
  <div class="row" style="justify-content:space-between;margin-top:18px"><span class="btn ghost">${ic('back', 16)} السابق</span><span class="btn pri">السؤال التالي ${ic('chev', 16)}</span></div>
</div>`, { crumbs: ['الرئيسية', 'Linux Server', 'اختبار القسم 2'], ptitle: 'اختبار القسم 2', psub: 'السؤال 4 من 14', tab: 'courses', pleft: 'back' })

// 6 TASK
page('06-task', {}, `
<section class="card hero"><div class="topo-h">${topo(1200, 260, 21, 16, 10)}</div><div class="in"><div class="eyebrow">${ic('task', 15)} المهمة العملية · الأسبوع 1</div><h1 style="margin-top:8px">جهّز خادمًا آمنًا وشغّل Docker</h1><p class="muted" style="margin-top:6px">لا يوجد اختبار مكتوب. يراجع مدير التسليم ما تسلّمه ويعطيك ملاحظاته.</p><div class="row" style="margin-top:16px;gap:8px;flex-wrap:wrap"><span class="chip" style="background:rgba(255,255,255,.07);color:#dfe8e3;border-color:rgba(255,255,255,.12)">${ic('clock', 13)} التسليم: <span class="mono">15 ديسمبر</span></span><span class="chip" style="background:rgba(255,255,255,.07);color:#dfe8e3;border-color:rgba(255,255,255,.12)">${ic('user', 13)} المراجع: مدير التسليم</span></div></div></section>
<div class="grid" style="grid-template-columns:1fr 320px;gap:18px;margin-top:18px">
<div class="card"><h2 style="margin-bottom:14px">الخطوات</h2>${[['ثبّت Ubuntu Server على جهاز افتراضي', 1], ['أنشئ مستخدمًا جديدًا وامنحه sudo', 2], ['اقفل الدخول بكلمة المرور عبر SSH', 0], ['ثبّت Docker وشغّل الحاوية hello-world', 0], ['اكتب تقريرًا قصيرًا بما فعلته', 0]].map((s, i) => `<div class="li"><span class="n ${s[1] === 1 ? 'done' : ''}" style="${s[1] === 2 ? 'border:1.5px solid var(--lime);color:var(--lime-text)' : ''}">${s[1] === 1 ? ic('check', 15, 2.4) : i + 1}</span><div class="t"><b>${s[0]}</b><small>${s[1] === 1 ? 'تم' : s[1] === 2 ? 'جارٍ الآن · الدرس 2.8 يشرحها' : 'الأمر في الطرفية'}</small></div>${s[1] === 2 ? `<span class="btn sm">${ic('term', 14)} افتح الطرفية</span>` : ''}</div>`).join('')}</div>
<div class="grid" style="align-content:start;gap:14px"><div class="card"><h3>التسليم</h3><div class="sub" style="margin-top:12px;padding:22px;text-align:center;border-style:dashed"><span style="color:var(--ink-3);display:inline-block">${ic('share', 26)}</span><p class="faint" style="margin-top:6px">اسحب لقطات الشاشة أو التقرير هنا</p></div><span class="btn pri" style="width:100%;margin-top:12px">أرسل للمراجعة</span></div>
<div class="card"><div class="row" style="gap:10px"><span class="ai-orb" style="position:static;padding:0;height:auto;border:0;box-shadow:none;background:none"><span class="o">${ic('spark', 16, 2)}</span></span><div><h3>Darwish AI يراجع أولًا</h3><p class="faint">مراجعة مبدئية قبل مدير التسليم.</p></div></div></div></div></div>`,
  { crumbs: ['الرئيسية', 'الأسبوع 1', 'المهمة العملية'], tab: 'courses', pleft: 'back' })

// 7 REPORT
const spark = (vals, h = 140) => { const w = 600, mx = Math.max(...vals); const pts = vals.map((v, i) => [i * w / (vals.length - 1), h - 10 - v / mx * (h - 30)]); const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(''); return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px"><defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6f432" stop-opacity=".35"/><stop offset="1" stop-color="#c6f432" stop-opacity="0"/></linearGradient></defs>${[0, 1, 2, 3].map(k => `<line x1="0" x2="${w}" y1="${10 + k * (h - 20) / 3}" y2="${10 + k * (h - 20) / 3}" stroke="var(--line)"/>`).join('')}<path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#gf)"/><path d="${d}" fill="none" stroke="var(--lime)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${pts.map((p, i) => i === pts.length - 1 ? `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--lime)" stroke="var(--surface)" stroke-width="3"/>` : '').join('')}</svg>` }
page('07-report', {}, `
<div class="row" style="justify-content:space-between;align-items:end;margin-bottom:18px;flex-wrap:wrap"><div><div class="eyebrow">${ic('chart', 15)} تقرير التقدّم <span class="faint" style="font-weight:500">· 14 ديسمبر 2026</span></div><h1 style="margin-top:6px">تقرير التقدّم</h1></div><div class="row"><span class="btn">${ic('share', 16)} شارك التقرير</span><span class="btn pri hide-p">${ic('note', 16)} PDF</span></div></div>
<div class="grid g4"><div class="card stat"><div class="k">المسار مكتمل</div><div class="v">8<small>%</small></div><div class="bar"><i style="width:8%"></i></div></div><div class="card stat"><div class="k">أيام متبقية</div><div class="v">46</div><div class="faint">الموعد النهائي <span class="mono">29-01-2027</span></div></div><div class="card stat"><div class="k">ساعات التعلّم</div><div class="v">6.4<small> س</small></div><div class="faint">هذا الأسبوع <span class="mono">+2.1</span></div></div><div class="card stat"><div class="k">متوسط الاختبارات</div><div class="v">86<small>%</small></div><div class="faint">من <span class="mono">2</span> اختبار</div></div></div>
<div class="grid" style="grid-template-columns:1.6fr 1fr;gap:18px;margin-top:18px">
<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>دقائق التعلّم يوميًا</h2><div class="seg"><span class="on">أسبوع</span><span>شهر</span></div></div>${spark([10, 25, 18, 42, 30, 55, 38])}<div class="row mono faint" style="justify-content:space-between;margin-top:6px;font-size:11.5px">${['8', '9', '10', '11', '12', '13', '14'].map(d => `<span>${d}</span>`).join('')}</div></div>
<div class="card"><h2 style="margin-bottom:10px">حسب المقرر</h2>${[['Linux Server', 27, 'var(--lime)'], ['الشبكات', 0, 'var(--sky)'], ['Docker', 0, 'var(--violet)'], ['المهمة العملية', 20, 'var(--amber)']].map(c => `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row" style="justify-content:space-between;font-size:13.5px;margin-bottom:6px"><span class="row" style="gap:8px"><i style="width:9px;height:9px;border-radius:50%;background:${c[2]}"></i>${c[0]}</span><span class="mono">${c[1]}%</span></div><div class="bar"><i style="width:${c[1]}%;background:${c[2]}"></i></div></div>`).join('')}</div></div>
<div class="card" style="margin-top:18px"><h2 style="margin-bottom:12px">الأسابيع السبعة</h2><div class="grid keep" style="grid-template-columns:repeat(7,1fr);gap:8px">${WEEKS.map((w, i) => `<div class="sub" style="padding:12px;text-align:center;${i === 0 ? 'border-color:var(--lime)' : ''}"><div class="mono" style="font-size:20px;font-weight:600;${i === 0 ? 'color:var(--lime-text)' : 'color:var(--ink-3)'}">${i + 1}</div><div class="faint hide-p" style="font-size:11.5px;line-height:1.4;margin-top:4px">${w[0]}</div><div class="mono" style="font-size:11px;margin-top:6px;color:var(--ink-3)">${i === 0 ? '18%' : '—'}</div></div>`).join('')}</div></div>`,
  { crumbs: ['الرئيسية', 'التقرير'], tab: 'report' })

// 8 PLANNER
page('08-planner', {}, `
<div class="row" style="justify-content:space-between;align-items:end;margin-bottom:18px;flex-wrap:wrap;gap:12px"><div><div class="eyebrow">${ic('cal', 15)} جدول المذاكرة</div><h1 style="margin-top:6px">أسبوعك</h1></div><div class="row"><div class="seg"><span>يوم</span><span class="on">أسبوع</span></div><span class="btn pri">${ic('plus', 16)} أضف جلسة</span></div></div>
<div class="grid" style="grid-template-columns:1fr 290px;gap:18px">
<div class="card" style="padding:18px"><div class="week">
<div></div>${[['السبت', 13], ['الأحد', 14, 1], ['الإثنين', 15], ['الثلاثاء', 16], ['الأربعاء', 17], ['الخميس', 18], ['الجمعة', 19]].map((d, i) => `<div class="dh ${d[2] ? 'today' : ''} ${i > 2 ? 'x' : ''}">${d[0]}<b>${d[1]}</b></div>`).join('')}
${['09', '10', '11', '19', '20', '21'].map((h, r) => `<div class="hr">${h}:00</div>` + Array.from({ length: 7 }, (_, c) => {
  const cls = c > 2 ? ' x' : ''
  const m = { '0,1': ['l', 'Linux 2.3', '09:00 · 15 د'], '1,1': ['l', 'Linux 2.4–2.5', '10:00 · 18 د'], '2,2': ['a', 'جلسة مباشرة', '11:00'], '3,0': ['l', 'Linux 2.1', '19:00'], '3,3': ['s', 'الشبكات 1.1', '19:00'], '4,4': ['v', 'Docker 1.1', '20:00'], '3,5': ['a', 'المهمة العملية', '19:00'], '0,0': ['l', 'Linux 1.6', '09:00'] }[r + ',' + c]
  return m ? `<div class="blk ${m[0]}${cls}">${m[1]}<small>${m[2]}</small></div>` : `<div class="slot${cls}"></div>`
}).join('')).join('')}
</div></div>
<div class="grid" style="align-content:start;gap:14px"><div class="card"><h3>تذكير على هاتفك</h3><p class="faint" style="margin:6px 0 12px">يصلك إشعار قبل كل جلسة بـ <span class="mono">10</span> دقائق.</p><div class="row" style="justify-content:space-between"><span>الإشعارات</span><span class="tog on"></span></div></div>
<div class="card"><h3 style="margin-bottom:8px">هذا الأسبوع</h3><div class="kv"><span>جلسات</span><b class="mono">8</b></div><div class="kv"><span>دقائق مخطّطة</span><b class="mono">210</b></div><div class="kv"><span>على المسار</span><b style="color:var(--lime-text)">نعم، متقدّم بيوم</b></div></div></div></div>`,
  { crumbs: ['الرئيسية', 'جدول المذاكرة'], tab: 'tools', pleft: 'back' })

// 9 GLOSSARY
page('09-glossary', {}, `
<div style="margin-bottom:18px"><div class="eyebrow">${ic('glos', 15)} المصطلحات <span class="faint" style="font-weight:500">· 64 مصطلحًا</span></div><h1 style="margin-top:6px">المصطلحات</h1></div>
<div class="card" style="padding:16px;margin-bottom:18px"><div class="search" style="margin:0 0 12px;height:48px;font-size:15px">${ic('search', 18)}<span>ابحث بالعربية أو الإنجليزية</span></div><div class="az">${['الكل', 'A', 'C', 'D', 'G', 'L', 'N', 'P', 'R', 'S', 'U'].map((l, i) => `<span class="${i === 0 ? 'on' : ''}" style="${i === 0 ? 'width:auto;padding:0 12px;font-family:IBM Plex Sans Arabic' : ''}">${l}</span>`).join('')}</div></div>
<div class="grid g3">${[['sudo', 'تنفيذ بصلاحية المدير', 'يشغّل أمرًا واحدًا بصلاحيات root دون تسجيل الدخول به.', 'Linux'], ['Shell', 'الصدفة', 'البرنامج الذي يقرأ الأوامر التي تكتبها وينفّذها.', 'Linux'], ['Container', 'الحاوية', 'تطبيق معزول يحمل كل ما يحتاجه ليعمل في أي مكان.', 'Docker'], ['IP Address', 'عنوان IP', 'رقم يحدّد كل جهاز داخل الشبكة.', 'الشبكات'], ['PostGIS', 'امتداد مكاني', 'يضيف أنواع البيانات الجغرافية إلى PostgreSQL.', 'قواعد البيانات'], ['GeoServer', 'خادم الخرائط', 'ينشر الطبقات الجغرافية كخدمات ويب.', 'نشر الخرائط']].map(g => `<div class="card gl"><div class="row" style="justify-content:space-between"><h3>${g[0]}</h3><span class="chip">${g[3]}</span></div><div class="ar">${g[1]}</div><p>${g[2]}</p></div>`).join('')}</div>`,
  { crumbs: ['الرئيسية', 'المصطلحات'], tab: 'tools', pleft: 'back' })

// 10 NOTEBOOK
page('10-notebook', { inCourse: true }, `
<div class="row" style="justify-content:space-between;align-items:end;margin-bottom:18px;flex-wrap:wrap;gap:12px"><div><div class="eyebrow">${ic('note', 15)} دفتر الملاحظات · Linux Server</div><h1 style="margin-top:6px">ملاحظاتي</h1></div><div class="row"><span class="btn">${ic('mic', 16)} ملاحظة صوتية</span><span class="btn pri">${ic('plus', 16)} ملاحظة</span></div></div>
<div class="grid" style="grid-template-columns:1fr 300px;gap:18px"><div class="grid" style="gap:14px">
${[['2.3 · المحطة 3', 'الأمر الثاني بعد <mark>&&</mark> لا يعمل إلا إذا نجح الأول. استخدمه مع mkdir ثم cd.'], ['2.1 · المحطة 2', 'Ubuntu يقفل حساب root. أستخدم <mark>sudo</mark> لكل أمر يحتاج صلاحية.'], ['1.6 · تثبيت', 'اخترت تشفير مجلد المنزل. كلمة المرور محفوظة في مدير كلمات المرور.']].map(n => `<div class="card note"><div class="q"><span class="chip lime" style="height:24px"><span class="mono">${n[0]}</span></span><span>منذ ساعتين</span></div><p>${n[1]}</p></div>`).join('')}
</div><div class="card" style="align-self:start"><h3 style="margin-bottom:10px">مراجعة النهاية</h3><p class="faint" style="margin-bottom:12px">قائمة جاهزة قبل المهمة العملية.</p>${['أعرف الفرق بين su و sudo', 'أستخدم && و ; بشكل صحيح', 'أقرأ ملفًا بـ cat و less'].map((x, i) => `<div class="row" style="padding:8px 0;font-size:14px;gap:10px"><span class="n" style="width:22px;height:22px;border-radius:7px;display:grid;place-items:center;${i < 2 ? 'background:var(--lime);color:var(--lime-ink)' : 'border:1.5px solid var(--line-2)'}">${i < 2 ? ic('check', 13, 3) : ''}</span>${x}</div>`).join('')}</div></div>`,
  { crumbs: ['الرئيسية', 'Linux Server', 'دفتر الملاحظات'], tab: 'tools', pleft: 'back' })

// 11 TOOLS
page('11-tools', {}, `
<div style="margin-bottom:18px"><div class="eyebrow">${ic('tool', 15)} الأدوات</div><h1 style="margin-top:6px">الأدوات والمختبرات</h1></div>
<div class="grid g2" style="margin-bottom:18px">
<div class="card" style="padding:0;overflow:hidden"><div class="term" style="margin:0;border:0;border-radius:0;box-shadow:none"><div class="h"><i></i><i></i><i></i><span>ubuntu-lab: ~</span></div><pre style="min-height:120px"><span class="p">ahmed@lab:~$</span> sudo docker run hello-world
Hello from Docker!
<span class="p">ahmed@lab:~$</span> <span style="background:#c6f432;color:#0a0f0d">&nbsp;</span></pre></div><div style="padding:18px"><h3>طرفية Linux حقيقية</h3><p class="faint">Ubuntu كامل يعمل داخل المتصفح. Darwish يراقب ويساعدك.</p></div></div>
<div class="card" style="padding:0;overflow:hidden"><div style="height:154px;position:relative;background:linear-gradient(150deg,color-mix(in srgb,var(--mint) 18%,var(--surface-2)),var(--surface-2));color:color-mix(in srgb,var(--mint) 35%,transparent)">${topo(600, 160, 44, 12, 12)}${[[120, 60], [300, 96], [430, 48]].map(p => `<span style="position:absolute;left:${p[0]}px;top:${p[1]}px;width:14px;height:14px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 6px var(--lime-soft)"></span>`).join('')}</div><div style="padding:18px"><h3>مختبر GIS</h3><p class="faint">عملاء يسألون وأنت تجيب بـ SQL على الخريطة.</p></div></div></div>
<div class="grid g4">${[['cal', 'جدول المذاكرة', '8 جلسات'], ['note', 'دفتر الملاحظات', '12 ملاحظة'], ['glos', 'المصطلحات', '64 مصطلحًا'], ['server', 'مهام الخادم', '3 من 9'], ['team', 'الفريق', '4 زملاء'], ['cert', 'الشهادات', '0'], ['spark', 'استوديو الدروس', 'Darwish AI'], ['chart', 'التقرير', '8%']].map(t => `<div class="card" style="padding:18px"><span class="sub" style="width:44px;height:44px;display:grid;place-items:center;color:var(--lime-text)">${ic(t[0], 22)}</span><h3 style="margin-top:12px">${t[1]}</h3><div class="faint mono" style="font-family:inherit">${t[2]}</div></div>`).join('')}</div>`,
  { crumbs: ['الرئيسية', 'الأدوات'], tab: 'tools' })

// 12 SETTINGS
page('12-settings', {}, `
<div style="margin-bottom:18px"><div class="eyebrow">${ic('gear', 15)} الإعدادات</div><h1 style="margin-top:6px">الإعدادات</h1></div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:18px">
<div class="card"><h2 style="margin-bottom:4px">المظهر</h2>
<div class="set-row"><span class="ic">${ic('moon', 18)}</span><div class="t"><b>السمة</b><small>تتبع النظام أو تختارها بنفسك</small></div><div class="seg"><span>فاتح</span><span class="on">داكن</span><span>تلقائي</span></div></div>
<div class="set-row"><span class="ic">${ic('globe', 18)}</span><div class="t"><b>اللغة</b><small>لغة الواجهة والدروس</small></div><div class="seg"><span class="on">العربية</span><span>English</span></div></div>
<div class="set-row" style="flex-wrap:wrap"><span class="ic">${ic('spark', 18)}</span><div class="t"><b>ألوان المنصة</b><small>لون التمييز في كل الصفحات</small></div><div class="row" style="gap:8px"><span class="sw on"><i style="background:#c6f432"></i></span><span class="sw"><i style="background:#7fe3b0"></i></span><span class="sw"><i style="background:#7cc4ff"></i></span></div></div>
<div class="set-row"><span class="ic">${ic('text', 18)}</span><div class="t"><b>حجم الخط</b><small>للقراءة الطويلة</small></div><div class="seg"><span>ص</span><span class="on">م</span><span>ك</span></div></div></div>
<div class="card"><h2 style="margin-bottom:4px">التعلّم</h2>
<div class="set-row"><span class="ic">${ic('bell', 18)}</span><div class="t"><b>تذكير المذاكرة</b><small>قبل كل جلسة بـ 10 دقائق</small></div><span class="tog on"></span></div>
<div class="set-row"><span class="ic">${ic('search', 18)}</span><div class="t"><b>ترجمة الكلمة عند تحديدها</b><small>عربي ↔ إنجليزي مع شرح قصير</small></div><span class="tog on"></span></div>
<div class="set-row"><span class="ic">${ic('bot', 18)}</span><div class="t"><b>Darwish AI</b><small>يظهر زر المساعد في كل صفحة</small></div><span class="tog on"></span></div>
<div class="set-row"><span class="ic">${ic('bolt', 18)}</span><div class="t"><b>تقليل الحركة</b><small>إيقاف الحركات غير الضرورية</small></div><span class="tog"></span></div></div></div>
<div class="card" style="margin-top:18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div class="ava" style="width:52px;height:52px;font-size:17px">أد</div><div style="flex:1"><h3>أحمد درويش</h3><p class="faint">الحساب متزامن على كل أجهزتك</p></div><span class="btn">تسجيل الخروج</span></div>`,
  { crumbs: ['الرئيسية', 'الإعدادات'], tab: 'tools', pleft: 'back' })

console.log('ok', fs.readdirSync(OUT).length)
