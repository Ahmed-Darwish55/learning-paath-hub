// Generates the "Contour" redesign mockup pages (static HTML) into ./pages
import fs from 'node:fs'
const OUT = new URL('./pages2/', import.meta.url).pathname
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
let THEME = 'dark'
const art = (n, cls = '', st = '') => `<img class="art ${cls}" style="${st}" src="../assets/${n}-${THEME}.webp" alt="">`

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
const ROBOT = `<svg class="robot" viewBox="0 0 80 92" aria-hidden="true"><ellipse cx="40" cy="88" rx="20" ry="3.5" fill="rgba(0,0,0,.35)"/><g class="rb-float"><line x1="40" y1="4" x2="40" y2="12" stroke="#cfd8d3" stroke-width="2.5" stroke-linecap="round"/><circle cx="40" cy="4" r="3.5" fill="#c6f432"/><rect x="14" y="12" width="52" height="36" rx="16" fill="#f4f7f5"/><rect x="20" y="18" width="40" height="23" rx="11" fill="#141a17"/><g class="rb-eyes"><rect x="27" y="24" width="9" height="11" rx="4.5" fill="#c6f432"/><rect x="44" y="24" width="9" height="11" rx="4.5" fill="#c6f432"/></g><path d="M20 58c0-6 9-9 20-9s20 3 20 9v8c0 8-9 13-20 13s-20-5-20-13z" fill="#eef2f0"/><circle cx="40" cy="63" r="8" fill="#141a17"/><circle class="rb-core" cx="40" cy="63" r="4.5" fill="#c6f432"/><rect x="8" y="54" width="7" height="18" rx="3.5" fill="#dfe6e2"/><rect x="65" y="54" width="7" height="18" rx="3.5" fill="#dfe6e2"/></g></svg>`
const TUX = `<svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="18" rx="9" ry="11" fill="#1a1f1d"/><ellipse cx="16" cy="20" rx="6" ry="8" fill="#f4f7f5"/><circle cx="13" cy="11" r="1.6" fill="#fff"/><circle cx="19" cy="11" r="1.6" fill="#fff"/><circle cx="13.3" cy="11.2" r=".8" fill="#000"/><circle cx="19.3" cy="11.2" r=".8" fill="#000"/><path d="M13.5 14h5l-2.5 2.6z" fill="#ffc861"/><ellipse cx="11" cy="29" rx="3.5" ry="1.6" fill="#ffc861"/><ellipse cx="21" cy="29" rx="3.5" ry="1.6" fill="#ffc861"/></svg>`
const gutter = `<div class="gutter"><span class="fab lime jelly-src">${ic('tool', 22)}<span class="jm"><b>الأدوات</b>${['cal','note','glos','term','map','chart'].map(n=>`<i>${ic(n,18)}</i>`).join('')}</span></span><span class="fab tux">${TUX}</span></div><div class="buddy">${ROBOT}<span class="bubble">تحتاج مساعدة في <b class="mono">&&</b>؟</span></div>`

function page(name, ctx, body, { crumbs = ['الرئيسية'], ptitle = '', psub = '', tab = 'home', pleft = 'menu', topRight = '' } = {}) {
  for (const theme of ['dark', 'light']) {
    THEME = theme
    const c = { ...ctx, theme, page: name }
    const html = `<!doctype html><html lang="ar" dir="rtl" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><link rel="stylesheet" href="../styles.css"><link rel="stylesheet" href="../v2.css"></head><body>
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

/* ================= PAGES v2 ================= */
const stat = (k, v, sub, extra = '') => `<div class="card stat rise">${extra}<div class="k">${k}</div><div class="v">${v}</div><div class="faint">${sub}</div></div>`
const gauge = (val, max, label) => { const p = val / max, a0 = Math.PI * .75, a1 = a0 + Math.PI * 1.5 * p, R = 62, cx = 80, cy = 80; const pt = a => [cx + R * Math.cos(a), cy + R * Math.sin(a)]; const [x0, y0] = pt(a0), [x1, y1] = pt(Math.PI * 2.25), [xe, ye] = pt(a1); return `<svg viewBox="0 0 160 140" class="gauge"><path d="M${x0} ${y0} A${R} ${R} 0 1 1 ${x1} ${y1}" fill="none" stroke="var(--surface-3)" stroke-width="12" stroke-linecap="round"/><path class="draw" d="M${x0} ${y0} A${R} ${R} 0 ${p > .66 ? 1 : 0} 1 ${xe} ${ye}" fill="none" stroke="url(#gg)" stroke-width="12" stroke-linecap="round"/><defs><linearGradient id="gg"><stop offset="0" stop-color="#7fe3b0"/><stop offset="1" stop-color="#c6f432"/></linearGradient></defs><text x="80" y="86" text-anchor="middle" font-family="IBM Plex Mono" font-size="30" font-weight="600" fill="var(--ink)">${val}</text><text x="80" y="106" text-anchor="middle" font-family="IBM Plex Sans Arabic" font-size="11" fill="var(--ink-3)">${label}</text></svg>` }

const spark2 = (vals, h = 150, goal = 45) => { const w = 700, mx = 60; const pts = vals.map((v, i) => [i * w / (vals.length - 1), h - 14 - v / mx * (h - 30)]); const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(''); const gy = h - 14 - goal / mx * (h - 30); return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px;overflow:visible"><defs><linearGradient id="gf2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6f432" stop-opacity=".35"/><stop offset="1" stop-color="#c6f432" stop-opacity="0"/></linearGradient></defs>${[0, 1, 2, 3].map(k => `<line x1="0" x2="${w}" y1="${14 + k * (h - 28) / 3}" y2="${14 + k * (h - 28) / 3}" stroke="var(--line)"/>`).join('')}<line x1="0" x2="${w}" y1="${gy}" y2="${gy}" stroke="var(--amber)" stroke-dasharray="6 6" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#gf2)"/><path class="draw" pathLength="100" d="${d}" fill="none" stroke="var(--lime)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--surface)" stroke="var(--lime)" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="row mono faint" style="justify-content:space-between;font-size:11.5px;margin-top:4px">${vals.map((_, i) => `<span>${5 + i}</span>`).join('')}</div>` }
const COURSES1 = [['أساسيات Ubuntu Linux Server', 'term', '#ffc861', 27, 'Cody Ray Miller · 5.5 ساعة', 'جاهز'], ['أساسيات شبكات الحاسوب', 'net', '#7fe3b0', 0, 'Udemy · 4.5 ساعة', 'قيد الإعداد'], ['مقدمة في Docker', 'box', '#7cc4ff', 0, 'Udemy · 2 ساعة', 'قيد الإعداد'], ['جلسة تعريفية: المنصة والعمل الآمن', 'note', '#ffc861', 0, 'Poula Mories', 'جلسة مباشرة'], ['المهمة العملية', 'task', '#c6f432', 20, 'يراجعها مدير التسليم', 'تسليم']]
const ccard = (x, i, locked) => `<div class="card cc v2 rise ${locked ? 'locked' : ''}" style="--cc:${x[2]}"><div class="cov2">${topo(400, 150, 19 + i * 9, 12, 9)}<span class="glow">${ic(x[1], 34, 1.6)}</span><span class="st ${x[5] === 'جاهز' ? 'ok' : x[5] === 'جلسة مباشرة' ? 'live' : ''}">${x[5]}</span></div><div class="bd"><h3>${x[0]}</h3><div class="faint">${x[4]}</div><div class="ft"><div class="bar"><i style="width:${x[3]}%"></i></div><span class="mono">${x[3]}%</span></div></div></div>`

// 1 HOME
page('01-home', {}, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 420, 3, 16, 12)}</div><div class="in hero-split">
  <div class="hs-txt">
    <div class="eyebrow">${ic('map', 15)} مسار تأهيل مهندس الحلول <span class="faint" style="font-weight:500">· الأسبوع 1 من 7</span></div>
    <h1 style="margin-top:10px">مساء الخير، أحمد</h1>
    <p class="muted" style="font-size:16px;margin-top:6px">بقي على الموعد النهائي <b class="mono" style="color:#fff">46</b> يومًا. أنت متقدّم على خطتك بيوم واحد.</p>
    <div class="resume"><span class="shine"></span><div class="t"><small>تابع رحلتك</small><b>قراءة الملفات وحيل الـ shell</b><div class="meta">Linux Server · الدرس <span class="mono">2.3</span> · المحطة <span class="mono">3/6</span> · <span class="mono">15</span> د</div></div><span class="orb">${ic('play', 24, 2.2)}</span></div>
  </div>
  <div class="hs-art">${art('journey', 'float')}<div class="you-here"><i></i>أنت هنا</div></div>
</div></section>
<div class="grid" style="grid-template-columns:1.3fr 1fr;gap:18px;margin-top:18px">
  <div class="card next-sess rise"><span class="bell">${ic('bell', 22, 2)}</span><div style="flex:1"><div class="eyebrow" style="color:var(--ink-3)">الجلسة التالية</div><h3 style="font-size:17px">الثلاثاء، 15 ديسمبر · <span class="mono">20:00</span></h3><span class="chip" style="margin-top:6px">${ic('cal', 13)} الجدول</span></div><div class="cd">${[['57', 'ثانية'], ['34', 'دقيقة'], ['13', 'ساعة']].map(x => `<span><b class="mono">${x[0]}</b><small>${x[1]}</small></span>`).join('')}</div></div>
  <div class="card rise" style="display:flex;gap:14px;align-items:center"><div style="flex:1"><div class="k faint" style="font-weight:600">سلسلة الأيام</div><div class="mono" style="font-size:30px;font-weight:600">4 <small style="font-size:14px;color:var(--ink-3)">أيام</small></div><div class="streak">${['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((d, i) => `<i class="${i < 4 ? 'on' : i === 4 ? 'td' : ''}">${d}</i>`).join('')}</div></div><span class="flame">${ic('bolt', 26, 2)}</span></div>
</div>
<div class="grid g4" style="margin-top:18px">
  ${stat('دروس مكتملة', '9<small>/33</small>', '<div class="bar"><i style="width:27%"></i></div>')}
  ${stat('متوسط الاختبارات', '86<small>%</small>', 'آخر اختبار <span class="mono">12/14</span>')}
  ${stat('وقت التعلّم اليوم', '38<small> د</small>', 'الهدف <span class="mono">45</span> دقيقة')}
  ${stat('المهمة العملية', '1<small>/5</small>', 'يراجعها مدير التسليم')}
</div>
<div class="grid" style="grid-template-columns:1.25fr 1fr;gap:18px;margin-top:18px">
  <div class="card rise"><div class="row" style="justify-content:space-between;margin-bottom:14px"><h2>خطة اليوم</h2><span class="chip lime">${ic('clock', 13)} <span class="mono">39</span> دقيقة</span></div>
    ${[['2.3', 'قراءة الملفات وحيل الـ shell', '15 د · جارٍ الآن', 'cur'], ['2.4', 'التحكم في الناتج: grep و less', '8 د'], ['2.5', 'النسخ والنقل: mv و cp', '10 د'], [ic('flag', 15), 'اختبار القسم 2', '14 سؤالًا']].map(x => `<div class="li ${x[3] ? 'cur' : ''}"><span class="n ${x[3] === 'cur' ? 'done' : ''}">${x[0]}</span><div class="t"><b>${x[1]}</b><small>${x[2]}</small></div><span class="go">${ic('chev', 18)}</span></div>`).join('')}
  </div>
  <div class="card rise" style="text-align:center"><div class="row" style="justify-content:space-between"><h2>يوم متبقٍ</h2>${ic('cal', 18)}</div>${gauge(45, 50, 'يوم من 50')}<div class="faint">الموعد النهائي <span class="mono">29-01-2027</span></div></div>
</div>
<div class="card rise" style="margin-top:18px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2>دقائق المذاكرة كل يوم</h2><span class="chip">الهدف <span class="mono">45</span> دقيقة</span></div>${spark2([10, 25, 18, 42, 30, 55, 38, 20, 47, 38])}</div>
<div class="sec-h"><h2>مقررات الأسبوع</h2><span class="faint"><a>عرض المسار كاملًا ‹</a></span></div>
<div class="grid g3">${COURSES1.map((x, i) => ccard(x, i)).join('')}</div>`, { crumbs: ['الرئيسية'], ptitle: 'Learning Hub', psub: 'الأسبوع 1 من 7', tab: 'home' })

// 2 COURSES
const WEEKC = [
  [['أساسيات PostgreSQL', 'db', '#7cc4ff', 0, 'Penta-b', 'قيد الإعداد'], ['أساسيات QGIS', 'map', '#7fe3b0', 0, 'Penta-b', 'قيد الإعداد']],
  [['البيانات المكانية و PostGIS', 'globe', '#7fe3b0', 0, 'Penta-b', 'قيد الإعداد'], ['نمذجة البيانات', 'db', '#ffc861', 0, 'Penta-b', 'قيد الإعداد'], ['لوحات المعلومات', 'chart', '#b9a3ff', 0, 'Penta-b', 'قيد الإعداد']],
]
page('02-courses', {}, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 320, 5, 16, 10)}</div><div class="in">
  <div class="row" style="justify-content:space-between;align-items:start;flex-wrap:wrap;gap:12px"><div><div class="eyebrow">${ic('book', 15)} مسار تأهيل مهندس الحلول</div><h1 style="margin-top:6px">مقررات المسار</h1><p class="muted" style="margin-top:4px">كل أسبوع ومقرراته جنبًا إلى جنب. اضغط أي مقرر لتدخل إليه.</p></div>
  <div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip dk">${ic('check', 13)} المنجز <b class="mono">1/17</b></span><span class="chip dk">${ic('cal', 13)} الأسبوع الحالي <b class="mono">1</b></span></div></div>
</div>${route(110)}</section>
<div class="wk-band rise"><span class="c on">1</span><div style="flex:1"><h2>أساسيات الأنظمة والشبكات <span class="chip lime" style="vertical-align:4px">الأسبوع الحالي</span></h2><div class="faint"><span class="mono">10–15</span> ديسمبر · 5 مقررات</div></div>${ring(18, 52, 5)}</div>
<div class="grid g3">${COURSES1.map((x, i) => ccard(x, i)).join('')}</div>
${WEEKC.map((cs, w) => `<div class="wk-band rise"><span class="c">${w + 2}</span><div style="flex:1"><h2>${WEEKS[w + 1][0]}</h2><div class="faint"><span class="mono">${WEEKS[w + 1][2]}</span> · ${cs.length} مقررات · يُفتح بعد إنهاء الأسبوع ${w + 1}</div></div><span class="chip">${ic('lock', 13)} مقفل</span></div><div class="grid g3">${cs.map((x, i) => ccard(x, i + 5 + w * 3, 1)).join('')}</div>`).join('')}
`, { crumbs: ['الرئيسية', 'المقررات'], tab: 'courses', pleft: 'back' })

// 3 COURSE
page('03-course', { inCourse: true }, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 320, 13, 16, 12)}</div><div class="in" style="display:flex;gap:28px;align-items:center;flex-wrap:wrap">
  <div style="flex:1;min-width:260px"><div class="eyebrow">${ic('server', 15)} الأسبوع 1 · Udemy · Cody Ray Miller</div><h1 style="margin-top:8px">أساسيات Ubuntu Linux Server</h1>
  <p class="muted" style="margin-top:8px;max-width:580px">كورس للمبتدئين تمامًا. يبدأ من «ما هو الخادم؟» حتى خدمات حقيقية: SSH و Samba و Apache و RAID.</p>
  <div class="chip dk" style="margin-top:10px">المطلوب: الأقسام 1 إلى 4 فقط</div>
  <div class="row" style="margin-top:16px;flex-wrap:wrap"><span class="btn pri">${ic('play', 16, 2)} تابع الدرس 2.3</span><span class="btn dk">${ic('share', 16)} افتح الكورس على Udemy</span></div></div>
  <div style="display:flex;gap:22px;align-items:center">${ring(27, 104, 8, '27%').replace('<b>', '<b style="font-size:20px;color:#fff">')}<div style="display:grid;gap:8px;font-size:13px;color:#b9c6bf"><span><b class="mono" style="color:#fff">9/33</b> درسًا</span><span><b class="mono" style="color:#fff">5.5</b> ساعة</span><span><b class="mono" style="color:#fff">4</b> اختبارات</span></div></div>
</div></section>
<div class="card nb-strip rise">${art('book', '', 'width:64px;transform:rotate(-6deg)')}<div style="flex:1"><h3>دفتر ملاحظات الكورس + مراجعة النهاية</h3><p class="faint">كل ملاحظاتك وأسئلتك ومهامك مجمّعة، مع قائمة مراجعة قبل المهمة العملية.</p></div><span class="mono chip">12</span>${ic('chev', 18)}</div>
${LINUX.map((s, si) => `<div class="card sec rise"><div class="sec-art">${art('sec' + (si + 1))}</div><div class="sec-bd"><div class="row" style="flex-wrap:wrap;gap:8px"><span class="faint">القسم ${si + 1}</span><h2 style="flex:1">${s[1]}</h2><span class="chip">${ic('flag', 13)} اختبر نفسك (${[8, 14, 9, 7][si]})</span><span class="chip mono">${[7, 2, 0, 0][si]}/${[7, 9, 9, 7][si]}</span></div>
${(si < 2 ? s[2].slice(0, si === 0 ? 2 : 4) : []).map(l => `<div class="li" style="padding:11px 14px"><span class="n ${l[3] === 1 ? 'done' : ''}" style="${l[3] === 2 ? 'border:1.5px solid var(--lime);color:var(--lime-text)' : ''}">${l[3] === 1 ? ic('check', 15, 2.4) : l[0]}</span><div class="t"><b style="font-size:14px">${l[0]} ${l[1]}</b><small style="direction:ltr;display:block;text-align:right">${{ '1.1': 'Course Introduction', '1.2': 'What is a computer server?', '2.1': "Security 101: 'sudo' and the 'root' user", '2.2': 'Getting Around (ls, cd, mkdir, nano, rm)', '2.3': 'Reading Files & Shell Navigation Tips', '2.4': 'Managing output (grep, less, |)' }[l[0]] || ''}</small></div>${l[3] === 2 ? '<span class="chip lime">أنت هنا</span>' : ''}<span class="faint">${[5, 6, 4][l[2] % 3]} محطات</span><span class="mono faint">${l[2]} د</span></div>`).join('')}
${si >= 2 ? `<div class="faint" style="padding:4px">${ic('chevd', 14).replace('<svg', '<svg style="display:inline;vertical-align:-2px"')} اعرض ${[0, 0, 9, 7][si]} دروس</div>` : ''}</div></div>`).join('')}
`, { crumbs: ['الرئيسية', 'الأسبوع 1', 'أساسيات Ubuntu Linux Server'], ptitle: 'Linux Server', psub: 'الأسبوع 1', tab: 'courses', pleft: 'back' })

// 4 LESSON
page('04-lesson', { inCourse: true }, c => `
<div class="lesson-grid"><article class="reading" style="max-width:none">
  <div class="card rise" style="padding:22px 24px"><div class="row" style="flex-wrap:wrap;gap:8px"><span class="chip lime"><span class="mono">2.3</span> · القسم 2 · اليوم الأول</span><span class="chip">${ic('clock', 13)} <span class="mono">15</span> دقيقة</span><span class="chip">6 محطات · في كل محطة شرح + سؤال أو تجربة</span></div>
  <h1 style="margin:14px 0 4px">قراءة الملفات وحيل الـ shell</h1><p class="faint" style="direction:ltr;text-align:right">Reading Files &amp; Shell Navigation Tips (TAB, cat, &amp;&amp;, "", \\)</p>
  <div class="sub" style="margin-top:16px;padding:14px 16px"><h3 style="margin-bottom:8px">ستتعلّم في هذا الدرس</h3><div class="grid g2" style="gap:6px 20px">${['TAB يكمل الأسماء بدلًا منك', 'cat يعرض الملف دون فتحه', 'السهم للأعلى يعيد الأوامر السابقة', '&& تشغّل عدة أوامر في سطر'].map(x => `<div class="row" style="gap:8px;font-size:14px"><span style="color:var(--lime-text)">${ic('check', 16, 2.2)}</span>${x}</div>`).join('')}</div></div>
  <div class="row" style="margin-top:16px;gap:8px;flex-wrap:wrap"><span class="btn pri">${ic('check', 16, 2.2)} أنهيت الدرس</span><span class="btn">${ic('play', 16, 2)} شغّل الفيديو هنا</span><span class="btn jelly-src icon">${ic('dots', 18, 2.6)}<span class="jm down"><span>${ic('note', 16)} أضف ملاحظة</span><span>${ic('spark', 16)} اسأل Darwish AI</span><span>${ic('term', 16)} افتح الطرفية</span><span>${ic('share', 16)} افتح على Udemy</span></span></span></div></div>
  <div class="stepper rise">${['ترجع عدة خطوات', 'السهم للأعلى', 'TAB يكمل', 'cat: اقرأ', '&&: عدة أوامر', 'أسماء بمسافات'].map((s, i) => `<div class="sp ${i < 2 ? 'done' : i === 2 ? 'on' : ''}"><span>${i < 2 ? ic('check', 13, 3) : i + 1}</span><b>${s}</b><small class="mono">${['0:00', '1:41', '2:45', '4:24', '7:03', '9:17'][i]}</small></div>`).join('')}</div>
  <div class="card rise demo" style="padding:0;overflow:hidden"><div style="padding:18px 22px 0"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><span class="faint">المحطة 3 من 6</span><h2>TAB: دع الـ shell يكمل عنك</h2></div><div class="seg"><span class="on">TAB</span><span>history ↑</span><span>&&</span><span>"quotes"</span></div></div></div>${art('tabdemo', '', 'width:100%;display:block;margin-top:-6px')}</div>
  <div class="card rise" style="padding:18px 20px;margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h3>${ic('spark', 16).replace('<svg', '<svg style="display:inline;vertical-align:-3px;color:var(--lime-text)"')} سؤال سريع قبل أن تتابع</h3><span class="chip">1 من 1</span></div><p style="font-size:15px;margin-bottom:12px">أنت في <span class="mono">/etc/kernel/postinst.d</span> وكتبت <span class="mono">cd ../..</span> أين ستكون؟</p><div class="grid g3" style="gap:8px"><div class="opt"><span class="k">أ</span><span class="mono">/etc/kernel</span></div><div class="opt sel"><span class="k">ب</span><span class="mono">/etc</span></div><div class="opt"><span class="k">ج</span><span class="mono">/</span></div></div></div>
  <div class="card rise" style="margin-top:16px"><h2 style="margin-bottom:12px">${ic('flag', 18).replace('<svg', '<svg style="display:inline;vertical-align:-3px;color:var(--lime-text)"')} الخلاصة في سطور</h2><div class="grid g3 sumgrid">${[['TAB', 'يكمل الأسماء، ومرتين يعرض الخيارات'], ['↑', 'يعيد آخر أمر من history'], ['cat', 'يعرض الملف للقراءة فقط'], ['&&', 'الثاني يعمل فقط إذا نجح الأول'], ['../..', 'يرجع مستويين'], ['"..."', 'لأسماء فيها مسافات']].map(x => `<div class="sub" style="padding:12px 14px"><b class="mono" style="color:var(--lime-text);direction:ltr;display:block;text-align:right">${x[0]}</b><span class="faint">${x[1]}</span></div>`).join('')}</div></div>
  <div class="term rise"><div class="h"><i></i><i></i><i></i><span>كل أوامر الدرس · انسخ الكل</span></div><pre><span class="p">$</span> cd ../..
<span class="p">$</span> cat /etc/os-release
<span class="p">$</span> mkdir reports <span class="p">&amp;&amp;</span> cd reports
<span class="p">$</span> cd "Folder Name"</pre></div>
  <div class="next-card rise"><span class="ib" style="width:46px;height:46px;border-radius:14px">${ic('book', 20)}</span><div style="flex:1"><span class="faint">الدرس التالي</span><h3>التحكم في الناتج: grep و less و pipe</h3><span class="faint mono">2.4 · 8 د</span></div><span class="btn pri">${ic('chev', 16)}</span></div>
</article>
<aside class="rail"><div class="spiral rise">${art('binder', '', 'width:100%;display:block;margin-bottom:-10px;position:relative;z-index:2')}<div class="page"><div class="date"><small>ديسمبر</small><b class="mono">15</b><small>الثلاثاء</small></div><div class="eyebrow" style="color:var(--ink-3)">أجندة الدرس</div><h3 style="margin:2px 0 10px">قراءة الملفات وحيل الـ shell</h3><div class="ntabs">${['ملاحظة', 'نقطة مهمة', 'سؤال', 'مهمة'].map((t, i) => `<span class="${i === 0 ? 'on' : ''}">${t}</span>`).join('')}</div><div class="lined">أكتب الفكرة بأسلوبك…</div><div class="row" style="gap:6px;margin-top:10px"><span class="chip">${ic('mic', 13)} بصوتك</span><span class="chip">+ إضافة</span></div></div></div>
<div class="card" style="padding:16px;margin-top:14px"><div class="toc-h">محطات الدرس</div><div class="stops">${['ترجع عدة خطوات', 'السهم للأعلى', 'TAB يكمل', 'cat: اقرأ', '&&: عدة أوامر', 'أسماء بمسافات'].map((s, i) => `<div class="stop ${i < 2 ? 'done' : i === 2 ? 'on' : ''}"><span class="m">${i < 2 ? ic('check', 12, 3) : i + 1}</span>${s}</div>`).join('')}</div></div></aside></div>`,
  { crumbs: ['الرئيسية', 'الأسبوع 1', 'Linux Server', 'القسم 2'], ptitle: 'قراءة الملفات وحيل الـ shell', psub: 'الدرس 2.3 · المحطة 3/6', tab: 'courses', pleft: 'back', topRight: `<span class="pill">${ring(33, 26, 3, '')}<span class="mono" style="color:var(--lime-text)">2.3</span> · <b>3</b>/6</span>` })
// 5 QUIZ
page('05-quiz', { inCourse: true }, c => `
<div class="qz">
  <div class="card hero rise" style="margin-bottom:18px"><div class="topo-h">${topo(900, 200, 9, 14, 9)}</div><div class="in" style="display:flex;align-items:center;gap:18px;padding:22px 26px">${ring(29, 74, 7, '4/14').replace('<b>', '<b style="color:#fff;font-size:14px">')}<div style="flex:1"><div class="eyebrow">${ic('flag', 15)} اختبر نفسك</div><h2 style="color:#fff;margin-top:2px">اليوم الأول: الأساسيات</h2><span style="color:#9fb0a8;font-size:13px">أفضل نتيجة سابقة: <b class="mono" style="color:#fff">—</b> · المطلوب <b class="mono" style="color:#fff">80%</b></span></div></div></div>
  <div class="qz-track">${Array.from({ length: 14 }, (_, i) => `<i class="${i < 2 ? 'ok' : i === 2 ? 'bad' : i === 3 ? 'cur' : ''}"></i>`).join('')}</div>
  <div class="card rise qcard" style="padding:28px">
    <div class="row" style="gap:8px"><span class="chip">صح أم خطأ</span><span class="chip">السؤال كما ورد في الكورس</span></div>
    <h2 style="font-size:24px;margin:14px 0 22px;line-height:1.5">المستخدم <span class="mono">root</span> مقفل افتراضيًا في Ubuntu، فلا يمكنك تسجيل الدخول به ولا استخدام <span class="mono">su</span>.</h2>
    <div class="grid g2 keep" style="gap:10px"><div class="opt big sel"><span class="k">${ic('check', 18, 2.6)}</span>صحيح</div><div class="opt big"><span class="k">${ic('plus', 18, 2.6).replace('<svg', '<svg style="transform:rotate(45deg)"')}</span>خطأ</div></div>
    <div class="explain pop"><b style="color:var(--lime-text)">إجابة صحيحة</b><p class="muted" style="margin-top:4px">Ubuntu يقفل حساب root ويعتمد على sudo. هذا يمنع الدخول المباشر بأعلى صلاحية.</p><span class="chip" style="margin-top:8px">${ic('book', 13)} راجع الدرس 2.1</span></div>
    <div class="confetti">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${i * 40}ms;--c:${['#c6f432', '#7fe3b0', '#ffc861', '#7cc4ff'][i % 4]}"></i>`).join('')}</div>
  </div>
  <div class="row" style="justify-content:space-between;margin-top:18px"><span class="btn ghost">${ic('back', 16)} السابق</span><span class="btn pri">السؤال التالي ${ic('chev', 16)}</span></div>
</div>`, { crumbs: ['الرئيسية', 'Linux Server', 'اختبار القسم 2'], ptitle: 'اختبار القسم 2', psub: 'السؤال 4 من 14', tab: 'courses', pleft: 'back' })

// 6 TASK (real deliverables)
page('06-task', {}, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 260, 21, 16, 10)}</div><div class="in" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:260px"><div class="eyebrow">${ic('task', 15)} المهمة العملية · الأسبوع 1</div><h1 style="margin-top:8px">تسليم الأسبوع الأول</h1><p class="muted" style="margin-top:6px">ملف (zip، pdf، docx، png) أو رابط أو إجابة مكتوبة، حتى <span class="mono">25MB</span>. يراجعه مدير التسليم.</p></div>${ring(20, 96, 8, '1/5').replace('<b>', '<b style="font-size:18px;color:#fff">')}</div></section>
<div class="warn rise">${ic('lock', 18, 2)} يُمنع وضع أي password أو token أو key في التسليم.</div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:18px">
<div class="card rise"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>المطلوب تسليمه</h2><span class="chip mono">1/5</span></div>${[['Environment card لبيئة الـ testing', 'الأجهزة، والـ Docker services و image tags، وطريقة الاتصال، والتأكد من أن كل service تعمل، وأماكن الـ logs.', 1], ['Screenshot: GeoServer يعمل في Docker', '', 0], ['Screenshot: PostGIS يعمل في Docker', '', 0], ['Screenshot: صفحة GeoServer مفتوحة من الـ testing server', '', 0], ['Step notes: ملاحظاتك خطوة بخطوة', '', 0]].map(x => `<label class="li chk"><span class="cb ${x[2] ? 'on' : ''}">${x[2] ? ic('check', 14, 3) : ''}</span><div class="t"><b>${x[0]}</b>${x[1] ? `<small>${x[1]}</small>` : ''}</div></label>`).join('')}
<div class="slide"><span class="knob">${ic('chev', 18, 2.4)}</span>اسحب لتأكيد التسليم</div></div>
<div class="card rise"><h2>Environment card</h2><p class="faint" style="margin:4px 0 12px">املأها من السيرفر الحقيقي. الأمر تحت كل خانة يجلب المعلومة.</p>${[['اسم البيئة', 'testing', ''], ['الأجهزة (OS و IP و hostname)', 'test-app-01  10.x.x.x  Ubuntu 22.04', 'hostnamectl ; ip a'], ['طريقة الاتصال', 'VPN → ssh <user>@<host>', 'ssh'], ['الـ Docker services و image tags و ports', 'geoserver  kartoza/geoserver:2.24.1  8080', "docker ps --format '{{.Names}}'"]].map(x => `<div class="fld"><b>${x[0]}</b><div class="inp mono">${x[1]}</div>${x[2] ? `<code class="mono">$ ${x[2]}</code>` : ''}</div>`).join('')}<div class="row" style="margin-top:12px;gap:8px"><span class="btn">${ic('note', 16)} نسخ المعاينة</span><span class="btn pri">${ic('share', 16)} سلّم إلى المدير</span></div></div></div>`,
  { crumbs: ['الرئيسية', 'الأسبوع 1', 'المهمة العملية'], tab: 'courses', pleft: 'back' })

// 7 REPORT
const heat = () => { let s = ''; for (let r = 0; r < 7; r++) { s += `<div class="hm-r"><span>${['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'][r]}</span>`; for (let w = 0; w < 8; w++) { const v = w < 1 ? 0 : w === 1 ? ((r * 7 + w) % 5) : w === 2 && r < 2 ? 3 : 0; s += `<i class="l${v}"></i>` } s += '</div>' } return s }
page('07-report', {}, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 260, 31, 16, 10)}</div><div class="in" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:260px"><div class="eyebrow">${ic('chart', 15)} تقرير جاهز تنسخه وترسله أو تطبعه</div><h1 style="margin-top:6px">تقرير التقدّم</h1><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px"><span class="chip dk">صاحب التقرير: أحمد درويش</span><span class="chip dk">المسار: مهندس الحلول</span><span class="chip lime">الموعد النهائي <span class="mono">29-01-2027</span></span></div><div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap"><span class="btn pri">${ic('share', 16)} شارك</span><span class="btn dk">${ic('note', 16)} PDF</span><span class="btn dk">${ic('note', 16)} نسخة Markdown</span></div></div>${ring(8, 110, 9, '8%').replace('<b>', '<b style="font-size:22px;color:#fff">')}</div></section>
<div class="grid g4" style="margin-top:18px">${stat('يوم متبقٍ', '45', '10% من المسار')}${stat('دروس مكتملة', '9<small>/33</small>', '<span class="mono">132</span> دقيقة')}${stat('متوسط الاختبارات', '86<small>%</small>', 'من <span class="mono">2</span> اختبار')}${stat('أيام متتالية', '4', '<div class="streak sm">' + Array.from({ length: 7 }, (_, i) => `<i class="${i < 4 ? 'on' : ''}"></i>`).join('') + '</div>')}</div>
<div class="grid" style="grid-template-columns:1.6fr 1fr;gap:18px;margin-top:18px"><div class="card rise"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2>دقائق المذاكرة يوميًا</h2><span class="chip">الهدف <span class="mono">45</span> د</span></div>${spark2([0, 10, 25, 18, 42, 30, 55, 38, 47, 38])}</div>
<div class="card rise" style="text-align:center"><h2 style="text-align:start">الأيام المتبقية</h2>${gauge(45, 50, 'يوم من 50')}</div></div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:18px;margin-top:18px">
<div class="card rise"><h2 style="margin-bottom:12px">الدروس في كل قسم</h2>${[['مقدمة وتثبيت Ubuntu', 7, 7], ['اليوم الأول: الأساسيات', 2, 9], ['اليوم الثاني: إدارة النظام', 0, 10], ['اليوم الثالث: خدمات حقيقية', 0, 7]].map(x => `<div style="margin:10px 0"><div class="row" style="justify-content:space-between;font-size:13.5px"><span>${x[0]}</span><span class="mono faint">${x[1]}/${x[2]}</span></div><div class="bar" style="height:9px;margin-top:5px"><i style="width:${x[1] / x[2] * 100}%"></i></div></div>`).join('')}</div>
<div class="card rise"><h2 style="margin-bottom:12px">نشاطك يومًا بيوم</h2><div class="heat">${heat()}</div><div class="row faint" style="gap:6px;margin-top:10px;font-size:12px">أقل <i class="hk l0"></i><i class="hk l1"></i><i class="hk l2"></i><i class="hk l3"></i><i class="hk l4"></i> أكثر</div></div></div>
<div class="card rise" style="margin-top:18px"><h2 style="margin-bottom:12px">خطوات المسار على الوقت</h2><div class="gantt">${WEEKS.map((w, i) => `<div class="gr"><span>${i + 1}. ${w[0]}</span><div class="gt"><i class="${i === 0 ? 'gnow' : ''}" style="inset-inline-start:${[0, 12, 24, 40, 52, 64, 76][i]}%;width:${[11, 11, 15, 11, 11, 11, 22][i]}%"></i></div></div>`).join('')}<div class="gtoday" style="inset-inline-start:calc(34% + 9%)"><span>اليوم</span></div></div></div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:18px;margin-top:18px"><div class="card rise"><h2 style="margin-bottom:10px">حالة مهمة التسليم</h2>${['Environment card لبيئة الـ testing', 'Screenshot: GeoServer يعمل في Docker', 'Screenshot: PostGIS يعمل في Docker', 'Screenshot: صفحة GeoServer من الـ testing server', 'Step notes'].map((x, i) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line);font-size:14px"><span class="cb sm ${i === 0 ? 'on' : ''}">${i === 0 ? ic('check', 12, 3) : ''}</span>${x}</div>`).join('')}</div>
<div class="card rise"><div class="row" style="justify-content:space-between"><h2>نسخة نصية للتقرير</h2><span class="btn sm">${ic('note', 14)} انسخ</span></div><pre class="md mono"># تقرير تقدّم: مسار تأهيل مهندس الحلول
- التقدّم الكلي: 8% (9/33)
- الخطوة الحالية: 1 · أساسيات الأنظمة والشبكات
- الموعد النهائي: 29-01-2027 (45 يومًا)
## Ubuntu Linux Server · 9/33
- [x] مقدمة الكورس
- [x] ما هو الخادم؟</pre></div></div>`,
  { crumbs: ['الرئيسية', 'التقرير'], tab: 'report' })
// 8 PLANNER (Contour week grid + the original add-time page, clock and green board)
const weekGrid = () => `<div class="week">
<div></div>${[['السبت', 13], ['الأحد', 14], ['الإثنين', 15, 1], ['الثلاثاء', 16], ['الأربعاء', 17], ['الخميس', 18], ['الجمعة', 19]].map((d, i) => `<div class="dh ${d[2] ? 'today' : ''} ${i > 2 ? 'x' : ''}">${d[0]}<b>${d[1]}</b></div>`).join('')}
${['19', '20', '21'].map((h, r) => `<div class="hr">${h}:00</div>` + Array.from({ length: 7 }, (_, c) => {
  const cls = c > 2 ? ' x' : ''
  const m = { '1,0': ['l', 'Linux 1.6–1.7', '20:00 · 35 د'], '1,1': ['l', 'Linux 2.1–2.2', '20:00 · 24 د'], '1,2': ['l', 'Linux 2.3–2.5', '20:00 · 33 د'], '1,3': ['l', 'Linux 2.6–2.9', '20:00'], '2,3': ['a', 'جلسة مباشرة', '21:00'], '1,4': ['s', 'الشبكات 1.1', '20:00'], '1,5': ['v', 'Docker 1.1', '20:00'] }[r + ',' + c]
  return m ? `<div class="blk ${m[0]}${cls}">${m[1]}<small>${m[2]}</small></div>` : (c === 6 ? `<div class="slot rest${cls}">${ic('moon', 14)}</div>` : `<div class="slot${cls}"></div>`)
}).join('')).join('')}</div>`
page('08-planner', {}, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 380, 41, 16, 11)}</div><div class="in hero-split">
  <div class="hs-txt"><div class="eyebrow">${ic('cal', 15)} جدول المذاكرة</div><h1 style="margin-top:8px">حدّد وقتك، ويرتّب الـ Hub الباقي</h1><p class="muted" style="margin-top:8px;max-width:460px">اختر ساعاتك اليومية، والأيام، والأوقات. نوزّع الدروس المتبقية على مواعيدك ونضع تنبيهات على الهاتف والكمبيوتر.</p><span class="chip lime pulse" style="margin-top:14px;height:34px;padding:0 14px">الجلسة التالية · الثلاثاء 15 ديسمبر · <span class="mono">20:00</span> · 2 س</span></div>
  <div class="hs-art board3d">${art('weekboard')}</div></div></section>
<div class="grid" style="grid-template-columns:1.5fr 1fr;gap:18px;margin-top:18px">
<div class="card rise">
  <div class="step-h"><span class="sn">1</span><h2>كم ساعة في اليوم؟</h2><div class="stepper-n">${ic('back', 16)}<b class="mono">2</b> س في اليوم${ic('chev', 16)}</div></div>
  <div class="step-h"><span class="sn">2</span><h2>أي أيام؟</h2><span class="chip">6 أيام</span></div>
  <div class="days">${[['ح', 'الأحد'], ['ن', 'الإثنين'], ['ث', 'الثلاثاء'], ['ر', 'الأربعاء'], ['خ', 'الخميس'], ['ج', 'الجمعة', 0], ['س', 'السبت']].map(d => `<span class="${d[2] === 0 ? '' : 'on'}"><b>${d[0]}</b><small>${d[1]}</small></span>`).join('')}</div>
  <div class="step-h"><span class="sn">3</span><h2>أي ساعات؟</h2><span class="chip lime mono">2 س / 2 س</span></div>
  <p class="faint" style="margin:-4px 0 10px">اسحب على المربعات لتلوين وقتك. كل مربع نصف ساعة.</p>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${[['sun', 'الصباح الباكر 06:00'], ['task', 'بعد العمل 18:00'], ['moon', 'مساءً 21:00']].map(x => `<span class="chip">${ic(x[0], 13)} ${x[1]}</span>`).join('')}<span class="chip">حذف</span></div>
  <div class="tgrid2">${[['الصباح', 'sun', [5, 6, 7, 8, 9, 10, 11]], ['الظهر والعصر', 'task', [12, 13, 14, 15, 16, 17]], ['مساءً', 'moon', [18, 19, 20, 21, 22, 23]]].map(g => `<div class="tg"><span class="tl">${ic(g[1], 14)} ${g[0]}</span><div class="cells">${g[2].map(h => `<div class="hc"><small class="mono">${String(h).padStart(2, '0')}</small><i class="${h === 20 || h === 21 ? 'on' : ''}"></i><i class="${h === 20 || h === 21 ? 'on' : ''}"></i></div>`).join('')}</div></div>`).join('')}</div>
</div>
<div class="grid" style="gap:18px;align-content:start">
  <div class="card rise" style="text-align:center">${art('dial', 'spin-in', 'width:min(230px,80%);margin:0 auto;display:block')}<span class="chip lime mono" style="margin-top:8px">20:00 → 22:00</span></div>
  <div class="card rise"><div class="row"><span class="tile-ic">${ic('bell', 18, 2)}</span><div style="flex:1"><h3>نبّهني قبلها بـ</h3><small class="faint">تنبيه قبل الجلسة وتنبيه عند بدايتها</small></div></div><div class="slider"><i style="width:55%"></i><b class="mono">10 د</b></div><div class="seg" style="width:100%;display:flex;margin-top:10px">${['5 د', '10 د', '15 د', '30 د'].map((x, i) => `<span style="flex:1" class="${i === 1 ? 'on' : ''}">${x}</span>`).join('')}</div></div>
  <div class="card rise"><div class="row"><span class="tile-ic">${ic('clock', 18, 2)}</span><div style="flex:1"><h3>سرعة المذاكرة</h3><small class="faint">فيديو + ملاحظات + تجربة</small></div></div><div class="row faint" style="margin-top:10px;font-size:13px">فيديو <div class="bar" style="flex:1"><i style="width:40%;background:var(--ink-3)"></i></div><span class="mono">1 د</span></div><div class="row faint" style="font-size:13px;margin-top:6px">مذاكرة <div class="bar" style="flex:1"><i style="width:62%"></i></div><span class="mono">1.5 د</span></div><div class="seg" style="width:100%;display:flex;margin-top:10px">${['×1', '×1.5', '×2'].map((x, i) => `<span style="flex:1" class="${i === 1 ? 'on' : ''}">${x}</span>`).join('')}</div></div>
</div></div>
<div class="card rise" style="margin-top:18px;padding:18px"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>أسبوعك</h2><div class="seg"><span>يوم</span><span class="on">أسبوع</span></div></div>${weekGrid()}</div>
<div class="card rise" style="margin-top:18px"><div class="row" style="justify-content:space-between"><h2>${ic('flag', 18).replace('<svg', '<svg style="display:inline;vertical-align:-3px;color:var(--lime-text)"')} متى ستنتهي؟</h2><span class="chip lime">قبل الموعد النهائي بـ <span class="mono">32</span> يومًا</span></div><div class="runway"><div class="rt"><i></i><span class="fin" style="inset-inline-start:42%"><b>28 ديسمبر</b></span><span class="dl"></span></div><div class="row faint" style="justify-content:space-between;font-size:12px"><span>اليوم</span><span>29 يناير · الموعد النهائي</span></div></div><div class="grid g4" style="gap:10px;margin-top:14px">${[['20', 'ساعة مذاكرة متبقية'], ['78', 'ساعة في جدولك حتى الموعد'], ['39', 'يوم مذاكرة'], ['31 د', 'المطلوب يوميًا لتلحق']].map(x => `<div class="sub" style="padding:12px;text-align:center"><b class="mono" style="font-size:24px">${x[0]}</b><div class="faint">${x[1]}</div></div>`).join('')}</div></div>
<div class="sec-h"><h2>الجلسات التالية</h2><span class="chip">الدروس موزّعة تلقائيًا</span></div>
<div class="grid g3">${[['الثلاثاء، 15 ديسمبر', ['1.1 مقدمة الكورس', '1.2 ما هو الخادم؟', '1.3 ما هو Linux؟']], ['الأربعاء، 16 ديسمبر', ['2.1 الأمان 101', '2.2 التنقّل', '2.3 قراءة الملفات']], ['الخميس، 17 ديسمبر', ['2.4 grep و less', '2.5 النسخ والنقل', '2.8 الصلاحيات']]].map((d, i) => `<div class="card rise sess ${i === 0 ? 'cur2' : ''}"><div class="row" style="justify-content:space-between"><b>${d[0]}</b><span class="mono faint">20:00 · 2 س</span></div>${d[1].map(l => `<div class="row faint" style="padding:6px 0;border-bottom:1px solid var(--line);font-size:13.5px">${ic('book', 14)} ${l}</div>`).join('')}</div>`).join('')}</div>
<div class="sec-h"><h2>${ic('bell', 18).replace('<svg', '<svg style="display:inline;vertical-align:-3px"')} دع الهاتف والكمبيوتر يذكّرانك</h2></div>
<div class="grid g4">${[['cal', 'ملف تقويم بالتنبيهات', '39 جلسة مكتوبة · iPhone و Outlook', 'نزّل ملف التقويم', 1], ['globe', 'Google Calendar', 'موعد يتكرر في أيام جدولك', 'أضف 20:00'], ['bell', 'إشعارات من الـ Hub', 'تعمل والموقع مفتوح', 'مفعّلة'], ['server', 'ثبّت الـ Hub كتطبيق', 'أيقونة على الشاشة وإشعارات', 'ثبّت']].map(x => `<div class="card rise rem ${x[4] ? 'best' : ''}">${x[4] ? '<span class="chip lime" style="position:absolute;top:-12px;inset-inline-start:16px">الأقوى</span>' : ''}<span class="tile-ic">${ic(x[0], 20, 2)}</span><h3 style="margin-top:10px">${x[1]}</h3><p class="faint" style="margin:4px 0 12px">${x[2]}</p><span class="btn sm ${x[4] ? 'pri' : ''}">${x[3]}</span></div>`).join('')}</div>`,
  { crumbs: ['الرئيسية', 'جدول المذاكرة'], tab: 'tools', pleft: 'back' })

// 9 GLOSSARY
page('09-glossary', {}, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 220, 51, 16, 9)}</div><div class="in"><div class="eyebrow">${ic('glos', 15)} القاموس</div><h1 style="margin-top:6px">القاموس</h1><p class="muted">معنى كل مصطلح وكل أمر في المسار، مع مثال ورابط للدرس.</p>
<div class="row" style="gap:10px;margin-top:14px;flex-wrap:wrap"><div class="seg dk"><span class="on">المصطلحات <b class="mono">56</b></span><span>ورقة الأوامر <b class="mono">30</b></span></div><div class="search dk" style="margin:0;flex:1;min-width:220px;height:44px">${ic('search', 17)}<span>ابحث بالعربية أو الإنجليزية</span><kbd>/</kbd></div></div></div></section>
<div class="gl-wrap"><div class="gl-rail">${['S', 'C', 'D', 'H', 'K', 'L', 'P', 'R'].map((l, i) => `<span class="${i === 0 ? 'on' : ''}">${l}</span>`).join('')}</div>
<div class="grid g3" style="flex:1">${[['server', 'خادم', 'جهاز يقدّم خدمة لأجهزة أخرى.', 'مقدمة وتثبيت Ubuntu'], ['sudo', 'تنفيذ بصلاحية المدير', 'ينفّذ أمرًا بصلاحية root باستخدام كلمة مرورك.', 'اليوم الأول'], ['shell / Bash', 'الصدفة', 'البرنامج الذي تكتب فيه الأوامر.', 'اليوم الأول'], ['pipe ( | )', 'أنبوب', 'يمرّر مخرجات أمر إلى أمر آخر.', 'اليوم الأول'], ['kernel', 'النواة', 'قلب نظام Linux الذي يدير العتاد.', 'مقدمة وتثبيت Ubuntu'], ['LVM', 'إدارة الأقراص المنطقية', 'طريقة مرنة لتقسيم الأقراص.', 'مقدمة وتثبيت Ubuntu']].map(g => `<div class="card gl rise"><div class="row" style="justify-content:space-between"><h3>${g[0]}</h3><span class="chip">${g[3]}</span></div><div class="ar">${g[1]}</div><p>${g[2]}</p><span class="btn sm" style="margin-top:10px">${ic('play', 13, 2)} افتح الدرس</span></div>`).join('')}</div></div>`,
  { crumbs: ['الرئيسية', 'القاموس'], tab: 'tools', pleft: 'back' })

// 10 NOTEBOOK
page('10-notebook', { inCourse: true }, c => `
<section class="card hero rise"><div class="topo-h">${topo(1200, 300, 61, 16, 10)}</div><div class="in" style="display:flex;gap:26px;align-items:center;flex-wrap:wrap">${art('book', 'book3d', 'width:150px')}<div style="flex:1;min-width:260px"><div class="eyebrow">${ic('book', 15)} دفتر الملاحظات</div><h1 style="margin-top:6px">أساسيات Ubuntu Linux Server</h1><p class="muted" style="margin-top:6px">الملاحظات التي كتبتها في أجندة كل درس، مجمّعة حسب القسم. راجعها وصدّرها قبل المهمة العملية.</p>
<div class="kpis">${[['12', 'كل الملاحظات', 'var(--lime)'], ['3', 'نقاط مهمة', 'var(--amber)'], ['2', 'أسئلة مفتوحة', 'var(--sky)'], ['1', 'مهام مفتوحة', 'var(--mint)'], ['4', 'مراجعة اليوم', 'var(--danger)']].map(k => `<div style="--k:${k[2]}"><b class="mono">${k[0]}</b><small>${k[1]}</small></div>`).join('')}</div></div></div></section>
<div class="row" style="justify-content:space-between;margin:18px 0;flex-wrap:wrap;gap:10px"><div class="seg"><span>كل الكورسات</span><span class="on">Ubuntu Linux Server</span></div><div class="row" style="gap:8px"><span class="btn sm">${ic('note', 14)} انسخ Markdown</span><span class="btn sm">${ic('share', 14)} نزّل ملفًا</span><span class="btn sm">${ic('note', 14)} اطبع</span></div></div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:18px">
<div class="card rise"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>${ic('flag', 18).replace('<svg', '<svg style="display:inline;vertical-align:-3px;color:var(--lime-text)"')} مراجعة نهاية الكورس</h2><span class="chip mono">9/33</span></div><p class="faint" style="margin-bottom:10px">قبل المهمة العملية، تأكد من هذه النقاط. سيسألك المراجع عنها.</p>${[['clock', 'الدروس', 'متبقٍ 24 درسًا', 'افتح'], ['flag', 'الاختبارات (80% أو أكثر)', 'مقدمة وتثبيت Ubuntu · اليوم الأول', 'اختبر نفسك'], ['team', 'أسئلة لـ Darwish AI', 'سؤالان مفتوحان', ''], ['task', 'المهام العملية', '1 من 5', ''], ['note', 'تغطية الملاحظات', '6 من 33 درسًا لها ملاحظات', '']].map(x => `<div class="li"><span class="n" style="color:var(--lime-text)">${ic(x[0], 16)}</span><div class="t"><b>${x[1]}</b><small>${x[2]}</small></div>${x[3] ? `<span class="btn sm">${x[3]}</span>` : ''}</div>`).join('')}</div>
<div class="card rise"><div class="row" style="justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:8px"><h2>${ic('note', 18).replace('<svg', '<svg style="display:inline;vertical-align:-3px;color:var(--lime-text)"')} الملاحظات حسب القسم</h2><div class="search" style="margin:0;height:38px;width:200px">${ic('search', 15)}<span>ابحث في ملاحظاتك</span></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">${[['الكل', 12], ['ملاحظة', 6], ['نقطة مهمة', 3], ['سؤال', 2], ['مهمة', 1]].map((t, i) => `<span class="chip ${i === 0 ? 'lime' : ''}">${t[0]} <b class="mono">${t[1]}</b></span>`).join('')}</div>
${[['2.3 · المحطة 3', 'نقطة مهمة', 'الأمر الثاني بعد <mark>&&</mark> لا يعمل إلا إذا نجح الأول.', 'var(--amber)'], ['2.1 · المحطة 2', 'ملاحظة', 'Ubuntu يقفل حساب root. أستخدم <mark>sudo</mark> لكل أمر يحتاج صلاحية.', 'var(--lime)'], ['1.6 · التثبيت', 'سؤال', 'هل أحتاج تشفير مجلد المنزل على خادم الاختبار؟', 'var(--sky)']].map(n => `<div class="note2" style="--k:${n[3]}"><div class="q"><span class="chip" style="height:22px"><span class="mono">${n[0]}</span></span><span style="color:${n[3]};font-weight:600">${n[1]}</span><span>منذ ساعتين</span></div><p>${n[2]}</p></div>`).join('')}</div></div>`,
  { crumbs: ['الرئيسية', 'Linux Server', 'دفتر الملاحظات'], tab: 'tools', pleft: 'back' })

// 11 TOOLS
page('11-tools', {}, c => `
<div style="margin-bottom:18px"><div class="eyebrow">${ic('tool', 15)} الأدوات</div><h1 style="margin-top:6px">الأدوات والمختبرات</h1></div>
<div class="grid g2" style="margin-bottom:18px">
<div class="card rise" style="padding:0;overflow:hidden"><div class="term" style="margin:0;border:0;border-radius:0;box-shadow:none"><div class="h"><i></i><i></i><i></i><span>ubuntu-lab: ~</span></div><pre style="min-height:120px"><span class="p">ahmed@lab:~$</span> sudo docker run hello-world
Hello from Docker!
<span class="p">ahmed@lab:~$</span> <span class="caret">&nbsp;</span></pre></div><div style="padding:18px;display:flex;gap:12px;align-items:center"><span class="fab tux" style="width:46px;height:46px">${TUX}</span><div><h3>طرفية Linux حقيقية</h3><p class="faint">Ubuntu كامل داخل المتصفح. Darwish يراقب ويساعدك.</p></div></div></div>
<div class="card rise" style="padding:0;overflow:hidden"><div style="height:154px;position:relative;background:linear-gradient(150deg,color-mix(in srgb,var(--mint) 18%,var(--surface-2)),var(--surface-2));color:color-mix(in srgb,var(--mint) 35%,transparent)">${topo(600, 160, 44, 12, 12)}${[[120, 60], [300, 96], [430, 48]].map((p, i) => `<span class="pin" style="left:${p[0]}px;top:${p[1]}px;animation-delay:${i * 300}ms"></span>`).join('')}</div><div style="padding:18px"><h3>مختبر GIS</h3><p class="faint">عملاء يسألون وأنت تجيب بـ SQL على الخريطة.</p></div></div></div>
<div class="grid g4">${[['cal', 'جدول المذاكرة', '8 جلسات'], ['note', 'دفتر الملاحظات', '12 ملاحظة'], ['glos', 'القاموس', '56 مصطلحًا'], ['server', 'مهام الخادم', '3 من 9'], ['team', 'الفريق', '4 زملاء'], ['cert', 'الشهادات', '0'], ['spark', 'استوديو الدروس', 'Darwish AI'], ['chart', 'التقرير', '8%']].map(t => `<div class="card rise tool-t"><span class="tile-ic">${ic(t[0], 22)}</span><h3 style="margin-top:12px">${t[1]}</h3><div class="faint">${t[2]}</div></div>`).join('')}</div>`,
  { crumbs: ['الرئيسية', 'الأدوات'], tab: 'tools' })

// 12 SETTINGS
page('12-settings', {}, c => `
<div style="margin-bottom:18px"><div class="eyebrow">${ic('gear', 15)} الإعدادات</div><h1 style="margin-top:6px">الإعدادات</h1><p class="faint">اللغة، والمظهر، وألوان المنصة، ونسخ تقدّمك احتياطيًا.</p></div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:18px">
<div class="card rise"><h2 style="margin-bottom:4px">المظهر</h2>
<div class="set-row"><span class="ic">${ic('globe', 18)}</span><div class="t"><b>اللغة</b></div><div class="seg"><span class="on">عربي</span><span>English</span></div></div>
<div class="set-row"><span class="ic">${ic('moon', 18)}</span><div class="t"><b>المظهر</b><small>فتح بدائرة تكبر من الزر</small></div><div class="seg"><span>نهاري</span><span class="on">ليلي</span></div></div>
<div class="set-row" style="display:block"><div class="row" style="gap:14px"><span class="ic">${ic('spark', 18)}</span><div class="t"><b>ألوان المنصة</b><small>اختر المجموعة المريحة لعينيك</small></div></div><div class="grid g3 keep" style="gap:8px;margin-top:12px">${[['الغابة', 'أخضر داكن + ليموني', '#1f4d3a', '#c6f432', 1], ['ألوان الشركة', 'أخضر الشركة + ذهبي', '#2a5a4a', '#f2c14e'], ['المحيط', 'كحلي + أكوا', '#1d4f6e', '#5ee0d8']].map(p => `<div class="pal ${p[4] ? 'on' : ''}"><span class="sw2"><i style="background:${p[2]}"></i><i style="background:${p[3]}"></i></span><b>${p[0]}</b><small>${p[1]}</small></div>`).join('')}</div></div>
<div class="set-row"><span class="ic">${ic('bolt', 18)}</span><div class="t"><b>حركة أقل</b><small>يوقف الحركات الكبيرة. مريح للاستخدام اليومي الطويل.</small></div><div class="seg"><span class="on">كاملة</span><span>أقل</span></div></div>
<div class="set-row"><span class="ic">${ic('search', 18)}</span><div class="t"><b>ترجمة الكلمة عند تحديدها</b><small>الإنجليزية إلى العربية والعكس</small></div><span class="tog on"></span></div></div>
<div class="grid" style="gap:18px;align-content:start">
<div class="card rise"><div class="row" style="justify-content:space-between"><h2>تصدير التقدّم</h2><span class="btn sm">${ic('note', 14)} انسخ</span></div><p class="faint" style="margin:4px 0 10px">انسخ هذا النص واحفظه. يمكنك استرجاعه على أي جهاز.</p><pre class="md mono" style="max-height:110px">{ "version": 1, "done": { "linux": 9 },
  "quiz": { "s1": 8 }, "notes": 12 }</pre></div>
<div class="card rise"><h2>استرجاع التقدّم</h2><div class="inp mono" style="height:64px;margin:10px 0"></div><span class="btn sm">${ic('share', 14)} استرجع</span></div>
<div class="card rise danger"><h2>احذف كل التقدّم</h2><p class="faint" style="margin:4px 0 12px">لا يمكن التراجع إلا إذا كنت قد صدّرت نسخة.</p><span class="hold">${ic('lock', 15, 2)} اضغط مطوّلًا للحذف<i></i></span></div></div></div>`,
  { crumbs: ['الرئيسية', 'الإعدادات'], tab: 'tools', pleft: 'back' })

console.log('ok v2', fs.readdirSync(OUT).length)
