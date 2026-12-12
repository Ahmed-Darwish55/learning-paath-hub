/* Floating "send to Learning Hub" pill on Udemy course pages. Liquid-glass capsule that stretches like jelly,
 * then turns into a live progress capsule (liquid fills it) while the hub reads the course. */
(() => {
  if (window.__lhPill) return
  window.__lhPill = true
  const T = {
    send: 'أرسل الكورس إلى المنصة', sub: 'Learning Hub · بضغطة واحدة', open: 'جارٍ فتح المنصة…', reading: 'جارٍ قراءة المحاضرات', done: 'وصل إلى المنصة', again: 'أرسله مرة أخرى', err: 'حدثت مشكلة، حاول مرة أخرى', cached: 'أُرسل من قبل · أرسله مرة أخرى'
  }
  const host = document.createElement('div')
  host.id = 'lh-pill-host'
  host.style.cssText = 'position:fixed;z-index:2147483646;inset-inline-start:22px;bottom:22px;'
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = `<style>
    :host{all:initial}
    .pill{--lime:#c6f24d;--night:#12201c;position:relative;display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border-radius:999px;cursor:pointer;
      font:600 14px/1.25 "IBM Plex Sans Arabic","Segoe UI",system-ui,sans-serif;color:#eef6e6;direction:rtl;text-align:right;user-select:none;
      background:linear-gradient(160deg,color-mix(in srgb,#1d3a31 88%,transparent),color-mix(in srgb,#0d1a16 92%,transparent));
      backdrop-filter:blur(18px) saturate(1.6);-webkit-backdrop-filter:blur(18px) saturate(1.6);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 rgba(0,0,0,.35),0 0 0 1px rgba(198,242,77,.28),0 18px 40px -12px rgba(0,0,0,.55);
      overflow:hidden;transform-origin:left bottom;border:0;outline:none}
    .pill:focus-visible{box-shadow:0 0 0 3px var(--lime),0 18px 40px -12px rgba(0,0,0,.55)}
    .orb{position:relative;flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;
      background:radial-gradient(circle at 35% 30%,#efffb8,var(--lime) 45%,#7fae1c);box-shadow:inset 0 -3px 6px rgba(0,0,0,.25),0 4px 14px -2px rgba(198,242,77,.55)}
    .orb svg{width:22px;height:22px;color:#172400}
    .txt{display:flex;flex-direction:column;gap:1px;min-width:0;position:relative;z-index:1}
    .txt b{font-weight:700;white-space:nowrap}
    .txt small{font-weight:500;font-size:12px;color:#b8cbb5;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis}
    .fill{position:absolute;inset:0;width:0;background:linear-gradient(90deg,rgba(198,242,77,.32),rgba(198,242,77,.14));pointer-events:none;transition:width .5s cubic-bezier(.2,.8,.2,1)}
    .fill::after{content:"";position:absolute;inset-block:0;inset-inline-end:-10px;width:20px;border-radius:50%;background:rgba(198,242,77,.35);filter:blur(6px);animation:wob 1.2s ease-in-out infinite}
    @keyframes wob{50%{transform:scaleY(.7) translateX(3px)}}
    .x{position:absolute;top:-8px;left:-8px;width:22px;height:22px;border-radius:50%;border:0;background:#0d1a16;color:#b8cbb5;font:700 12px/22px system-ui;cursor:pointer;opacity:0;transition:opacity .2s;box-shadow:0 0 0 1px rgba(198,242,77,.3)}
    .wrap:hover .x{opacity:1}
    .busy .orb svg{animation:spin 1.1s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    @media (prefers-reduced-motion:reduce){.fill::after,.busy .orb svg{animation:none}}
  </style>
  <div class="wrap"><button class="pill" type="button" aria-live="polite"><span class="fill"></span><span class="orb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg></span><span class="txt"><b></b><small></small></span></button><button class="x" type="button" aria-label="إخفاء">✕</button></div>`
  const pill = root.querySelector('.pill'), b = root.querySelector('b'), small = root.querySelector('small'), fill = root.querySelector('.fill')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const jelly = (k = 1) => !reduce && pill.animate([{ transform: 'scale(1,1)' }, { transform: `scale(${1 + 0.12 * k},${1 - 0.1 * k})` }, { transform: `scale(${1 - 0.05 * k},${1 + 0.06 * k})` }, { transform: 'scale(1.02,.99)' }, { transform: 'scale(1,1)' }], { duration: 650, easing: 'cubic-bezier(.2,.9,.3,1.2)' })
  const set = (big, sub, pct, busy) => { b.textContent = big; small.textContent = sub; fill.style.width = pct == null ? '0' : Math.round(pct * 100) + '%'; pill.classList.toggle('busy', !!busy) }

  let course = null, sent = false, hidden = sessionStorage.getItem('lh-pill-hide') === '1'
  const slugOf = () => { const m = /^\/course\/([^/]+)/.exec(location.pathname); return m && m[1] }
  const courseTitle = () => (document.querySelector('[data-purpose="course-header-title"], h1[data-purpose="lead-title"], h1') || {}).textContent?.trim() || ''

  async function show() {
    const slug = slugOf()
    if (!slug || hidden) { host.remove(); course = null; return }
    if (course?.slug === slug && host.isConnected) return
    course = { slug }; sent = false
    const { cached } = await chrome.runtime.sendMessage({ from: 'udemy', type: 'peek', slug }).catch(() => ({}))
    set(cached ? T.cached : T.send, courseTitle() || T.sub)
    if (!host.isConnected) {
      document.documentElement.appendChild(host)
      if (!reduce) pill.animate([{ transform: 'translateY(80px) scale(.4,.7)', opacity: 0, filter: 'blur(8px)' }, { transform: 'translateY(-6px) scale(1.06,.94)', opacity: 1, filter: 'blur(0)' }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.2,1.4,.4,1)' })
    }
    // gentle "look at me" bounce once, the first time on a course you have not sent yet
    if (!cached && !reduce) setTimeout(() => jelly(1.4), 1600)
  }

  pill.addEventListener('pointerenter', () => jelly(0.6))
  pill.addEventListener('click', async () => {
    if (!course || sent) return
    sent = true; jelly(1.6)
    set(T.open, courseTitle(), 0.04, true)
    await chrome.runtime.sendMessage({ from: 'udemy', type: 'send', course: { slug: course.slug, title: courseTitle() } }).catch(() => set(T.err, '', null))
  })
  root.querySelector('.x').addEventListener('click', e => { e.stopPropagation(); hidden = true; sessionStorage.setItem('lh-pill-hide', '1'); pill.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.3,.6) translateY(60px)', opacity: 0 }], { duration: 320, easing: 'ease-in' }).onfinish = () => host.remove() })

  chrome.runtime.onMessage.addListener(m => {
    if (m?.type !== 'job' || !m.job || !host.isConnected) return
    const j = m.job
    if (m.ev === 'done') { set(T.done, j.title, 1, false); jelly(1.2); sent = false; setTimeout(() => set(T.again, j.title, null), 6000); return }
    if (m.ev === 'error' || m.ev === 'cancelled') { set(T.err, j.title, null, false); sent = false; return }
    set(T.reading, `${j.read} / ${j.total} · ${j.title}`, j.total ? j.read / j.total : 0, true)
  })
  chrome.runtime.sendMessage({ from: 'udemy', type: 'hello' }).then(r => { if (r?.job) set(T.reading, `${r.job.read} / ${r.job.total}`, r.job.read / r.job.total, true) }).catch(() => {})

  show()
  let last = location.href
  setInterval(() => { if (location.href !== last) { last = location.href; show() } }, 800)
})()
