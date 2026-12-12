/* Learning Hub · Udemy Importer — background service worker.
 * Talks to the hub (through bridge.js) and to Udemy (with YOUR signed-in session, inside your browser).
 * Nothing here stores or sends your Udemy password; the hub only receives lecture titles and caption text. */

const HUB_DEFAULT = 'https://learning-paath-hub.vercel.app/'
const API = 'https://www.udemy.com/api-2.0/'
const HUB_MATCH = ['https://learning-paath-hub.vercel.app/*', 'http://localhost/*', 'http://127.0.0.1/*']
const sleep = ms => new Promise(r => setTimeout(r, ms))

const hubs = new Set()        // open hub pages (ports from bridge.js)
const ready = new WeakSet()   // hub pages whose importer is listening (signed in)
const pills = new Set()       // Udemy tabs showing the floating pill
let job = null                // { id, cancel }
let mode = null               // 'direct' (fetch from here) | 'tab' (fetch inside a Udemy tab)
let ownTab = null             // a Udemy tab we opened ourselves (closed when done)

/* ------------------------------------------------------------------ messaging */
function toHubs(m) { for (const p of hubs) if (ready.has(p)) try { p.postMessage(m) } catch {} }
function toPills(m) { for (const t of pills) chrome.tabs.sendMessage(t, m).catch(() => pills.delete(t)) }
function emit(m) { toHubs(m); if (/^(meta|lecture|done|error|cancelled)$/.test(m.type)) toPills(pillState(m)) }
let pillJob = null
function pillState(m) {
  if (m.type === 'meta') pillJob = { courseId: m.course.id, title: m.course.title, total: m.total, read: 0 }
  if (m.type === 'lecture' && pillJob) pillJob.read++
  return { type: 'job', job: pillJob, ev: m.type }
}

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'hub') return
  hubs.add(port)
  try { chrome.storage.local.set({ hubUrl: new URL(port.sender.url).origin + '/' }) } catch {}
  port.onDisconnect.addListener(() => hubs.delete(port))
  port.onMessage.addListener(m => onHub(port, m).catch(e => port.postMessage({ type: 'error', code: 'bug', message: String(e?.message || e) })))
})

async function onHub(port, m) {
  switch (m.type) {
    case 'ready': {
      ready.add(port)
      port.postMessage({ type: 'hello', version: chrome.runtime.getManifest().version })
      const { pending } = await chrome.storage.session.get('pending')
      if (pending) { await chrome.storage.session.remove('pending'); port.postMessage({ type: 'start', ...pending }) }
      return
    }
    case 'status': return port.postMessage({ type: 'status', udemy: await status(m.deep) })
    case 'courses': return port.postMessage({ type: 'courses', list: await courses() })
    case 'import': return runImport(m)
    case 'cancel': if (job) job.cancel = true; return
    case 'login': return login(port)
  }
}

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.from !== 'udemy') return
  if (m.type === 'hello') { pills.add(sender.tab.id); reply({ job: pillJob && job ? pillJob : null }); return }
  if (m.type === 'send') { sendToHub(m.course).then(reply); return true }
  if (m.type === 'peek') { chrome.storage.local.get('c:' + m.slug).then(x => reply({ cached: !!x['c:' + m.slug] })); return true }
})
chrome.tabs.onRemoved.addListener(id => { pills.delete(id); if (id === ownTab) ownTab = null })

/* The floating pill on Udemy asked to import this course: open (or focus) the hub and hand it the course. */
async function sendToHub(course) {
  const tabs = await chrome.tabs.query({ url: HUB_MATCH })
  const live = [...hubs].find(p => ready.has(p))
  if (live) { live.postMessage({ type: 'start', ...course }); const t = live.sender.tab; if (t) { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }) } return { ok: true } }
  await chrome.storage.session.set({ pending: course })
  if (tabs[0]) { await chrome.tabs.update(tabs[0].id, { active: true, url: hubBase(tabs[0].url) + '#studio' }); await chrome.windows.update(tabs[0].windowId, { focused: true }) }
  else { const { hubUrl } = await chrome.storage.local.get('hubUrl'); await chrome.tabs.create({ url: (hubUrl || HUB_DEFAULT) + '#studio' }) }
  return { ok: true, opened: true }
}
const hubBase = u => new URL(u).origin + '/'

/* ------------------------------------------------------------------ Udemy access */
// Runs inside a Udemy tab (same origin, your cookies). Must be self-contained: it is serialised by executeScript.
function pageFetch(url, json) {
  return fetch(url, { headers: json ? { Accept: 'application/json' } : {}, credentials: 'include' })
    .then(async r => ({ s: r.status, b: r.ok ? (json ? await r.json() : await r.text()) : null }))
    .catch(e => ({ s: 0, e: String(e) }))
}

async function udemyTab(open) {
  const [t] = await chrome.tabs.query({ url: 'https://www.udemy.com/*', status: 'complete' })
  if (t) return t.id
  if (!open) return null
  const n = await chrome.tabs.create({ url: 'https://www.udemy.com/home/my-courses/learning/', active: false, pinned: true })
  ownTab = n.id
  for (let i = 0; i < 60; i++) { await sleep(500); const x = await chrome.tabs.get(n.id).catch(() => null); if (!x) break; if (x.status === 'complete') return n.id }
  return n.id
}

class AuthError extends Error { constructor() { super('auth'); this.code = 'auth' } }

/** GET from Udemy. Tries a direct fetch first (works when Chrome sends your Udemy cookies to the extension);
 *  otherwise runs the same fetch inside a Udemy tab. json=false returns text (captions). */
async function get(url, { json = true, open = true } = {}) {
  url = url.startsWith('http') ? url : API + url
  const cdn = /udemycdn\.com/.test(url)
  if (mode !== 'tab' || cdn) {
    try {
      const r = await fetch(url, { credentials: cdn ? 'omit' : 'include', headers: json ? { Accept: 'application/json' } : {} })
      if (r.ok) return json ? r.json() : r.text()
      if ((r.status === 401 || r.status === 403) && mode === 'direct' && !cdn) throw new AuthError()
    } catch (e) { if (e instanceof AuthError) throw e }
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const tab = await udemyTab(open)
    if (!tab) throw new AuthError()
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab }, func: pageFetch, args: [url, json] }).catch(() => [null])
    const r = res?.result
    if (r?.s >= 200 && r.s < 300) return r.b
    if (r?.s === 401 || r?.s === 403) throw new AuthError()
    if (r?.s === 429) { await sleep(4000); continue }
    if (attempt) throw new Error('udemy ' + (r?.s ?? 'tab') + (r?.e ? ' ' + r.e : ''))
    await sleep(800)
  }
}

/** Who is signed in to Udemy? Decides how we fetch (direct or through a tab). */
async function status(deep) {
  const me = 'users/me/?fields[user]=display_name,initials'
  try {
    const r = await fetch(API + me, { credentials: 'include', headers: { Accept: 'application/json' } })
    if (r.ok) { const j = await r.json(); if (j?.id && j.display_name) { mode = 'direct'; return { loggedIn: true, name: j.display_name, via: 'direct' } } }
  } catch {}
  const tab = await udemyTab(!!deep)
  if (!tab) return { loggedIn: false, unsure: true }
  const [res] = await chrome.scripting.executeScript({ target: { tabId: tab }, func: pageFetch, args: [API + me, true] }).catch(() => [null])
  const j = res?.result?.b
  if (j?.id && j.display_name) { mode = 'tab'; return { loggedIn: true, name: j.display_name, via: 'tab' } }
  return { loggedIn: false }
}

async function courses() {
  const out = []
  let url = 'users/me/subscribed-courses/?page_size=100&ordering=-last_accessed&fields[course]=id,title,url,image_240x135,image_480x270,num_published_lectures,completion_ratio,content_info,visible_instructors&fields[user]=display_name'
  while (url && out.length < 400) {
    const j = await get(url)
    for (const c of j.results || []) out.push({ id: c.id, title: c.title, slug: (c.url || '').split('/')[2], url: 'https://www.udemy.com' + (c.url || '').replace(/learn\/?$/, ''), image: c.image_480x270 || c.image_240x135, lectures: c.num_published_lectures, length: c.content_info, done: c.completion_ratio, by: (c.visible_instructors || []).map(u => u.display_name).slice(0, 2).join('، ') })
    url = j.next
  }
  return out
}

/* Open Udemy's sign-in page and watch until you are signed in, then bring the hub back to the front. */
let watching = false
async function login(port) {
  const t = await chrome.tabs.create({ url: 'https://www.udemy.com/join/login-popup/?next=/home/my-courses/learning/' })
  if (watching) return; watching = true
  for (let i = 0; i < 120; i++) {
    await sleep(3000)
    const s = await status(false).catch(() => ({ loggedIn: false }))
    if (s.loggedIn) {
      toHubs({ type: 'status', udemy: s, justLoggedIn: true })
      const h = port?.sender?.tab
      if (h) { await chrome.tabs.update(h.id, { active: true }).catch(() => {}); await chrome.windows.update(h.windowId, { focused: true }).catch(() => {}) }
      break
    }
    if (!(await chrome.tabs.get(t.id).catch(() => null)) && i > 3) { const s2 = await status(false).catch(() => ({})); toHubs({ type: 'status', udemy: s2 }); break }
  }
  watching = false
}

/* ------------------------------------------------------------------ the walk */
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** WEBVTT → one line of text with a [m:ss] marker about every 30 seconds (the hub uses them for chapter times). */
function vttToText(v) {
  const out = []; let last = -99
  for (const block of String(v || '').replace(/\r/g, '').split(/\n\n+/)) {
    const m = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,]\d+\s+-->/.exec(block)
    if (!m) continue
    const sec = (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3])
    const txt = block.split('\n').filter(l => l.trim() && !/-->/.test(l) && !/^\d+$/.test(l.trim()) && !/^(WEBVTT|NOTE|STYLE)/.test(l)).join(' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
    if (!txt) continue
    if (sec - last >= 30) { out.push(`[${mmss(sec)}]`); last = sec }
    out.push(txt)
  }
  return out.join(' ').replace(/\s+/g, ' ').trim()
}
const htmlToText = h => String(h || '').replace(/<(br|\/p|\/li|\/h\d|\/pre)[^>]*>/gi, '\n').replace(/<li[^>]*>/gi, '• ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim()

function pickCaption(caps = []) {
  const en = caps.filter(c => /^en/i.test(c.locale_id || ''))
  return en.find(c => c.source === 'manual') || en[0] || caps.find(c => /^en/i.test(c.video_label || c.title || '')) || null
}

async function runImport({ id, slug }) {
  if (job) job.cancel = true
  const me = job = { cancel: false }
  try {
    if (!id) { const c = await get(`courses/${slug}/?fields[course]=id,title,url`); id = c.id }
    let info = {}
    try { info = await get(`courses/${id}/?fields[course]=id,title,url,image_480x270,headline,visible_instructors,num_published_lectures&fields[user]=display_name`) } catch (e) { if (e.code === 'auth') throw e }
    // curriculum: sections (chapters) + lectures, with caption files and lengths
    const items = []
    let url = `courses/${id}/subscriber-curriculum-items/?page_size=200&fields[lecture]=title,object_index,asset,is_free&fields[chapter]=title,object_index&fields[quiz]=title&fields[practice]=title&fields[asset]=captions,time_estimation,asset_type,length`
    while (url) { const j = await get(url); items.push(...(j.results || [])); url = j.next; if (me.cancel) throw new Error('cancelled') }
    const sections = []; let s = null
    for (const it of items) {
      if (it._class === 'chapter') { s = { title: it.title, lectures: [] }; sections.push(s) }
      else if (it._class === 'lecture') {
        if (!s) { s = { title: 'Introduction', lectures: [] }; sections.push(s) }
        const a = it.asset || {}
        s.lectures.push({ id: it.id, title: it.title, type: a.asset_type || 'Video', min: Math.max(1, Math.round((a.time_estimation || a.length || 0) / 60)), cap: pickCaption(a.captions)?.url || null })
      }
    }
    const cslug = slug || (info.url || '').split('/')[2] || String(id)
    const course = { id, slug: cslug, title: info.title || cslug, headline: info.headline || '', url: `https://www.udemy.com/course/${cslug}/`, image: info.image_480x270 || '', by: (info.visible_instructors || []).map(u => u.display_name).join('، ') }
    const total = sections.reduce((a, x) => a + x.lectures.length, 0)
    emit({ type: 'meta', course, sections: sections.map(x => ({ title: x.title, lectures: x.lectures.map(({ cap, ...l }) => l) })), total })

    // captions, lecture by lecture (cached, so a second run or a resume is instant)
    const key = 'c:' + id, store = (await chrome.storage.local.get(key))[key] || {}
    await chrome.storage.local.set({ ['c:' + cslug]: { id } })
    let dirty = 0
    const flat = []; sections.forEach((x, si) => x.lectures.forEach((l, li) => flat.push({ si, li, l })))
    let next = 0
    const worker = async () => {
      while (next < flat.length) {
        if (me.cancel) return
        const { si, li, l } = flat[next++]
        let text = store[l.id], cached = text != null
        if (!cached) {
          try {
            if (l.cap) text = vttToText(await get(l.cap, { json: false }))
            else if (l.type === 'Article') text = htmlToText((await get(`users/me/subscribed-courses/${id}/lectures/${l.id}/?fields[lecture]=asset&fields[asset]=body`))?.asset?.body)
            else text = ''
          } catch (e) { if (e.code === 'auth') throw e; text = null }
          if (text != null) { store[l.id] = text; if (++dirty % 8 === 0) await chrome.storage.local.set({ [key]: store }) }
          await sleep(120 + Math.random() * 180) // be gentle with Udemy
        }
        emit({ type: 'lecture', si, li, id: l.id, text: text || '', failed: text == null, cached })
      }
    }
    await Promise.all([worker(), worker(), worker()])
    await chrome.storage.local.set({ [key]: store })
    if (me.cancel) { emit({ type: 'cancelled' }); return }
    emit({ type: 'done', courseId: id })
  } catch (e) {
    if (e?.code === 'auth') emit({ type: 'error', code: 'auth', message: 'Sign in to Udemy first' })
    else if (e?.message === 'cancelled') emit({ type: 'cancelled' })
    else emit({ type: 'error', code: 'net', message: String(e?.message || e) })
  } finally {
    if (job === me) job = null
    if (ownTab) { chrome.tabs.remove(ownTab).catch(() => {}); ownTab = null }
  }
}

/* ------------------------------------------------------------------ install: wire up hub tabs that are already open */
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  for (const t of await chrome.tabs.query({ url: HUB_MATCH })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['bridge.js'] }).catch(() => {})
  for (const t of await chrome.tabs.query({ url: 'https://www.udemy.com/*' })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['udemy.js'] }).catch(() => {})
  if (reason === 'install') {
    const [t] = await chrome.tabs.query({ url: HUB_MATCH })
    if (t) { chrome.tabs.update(t.id, { active: true }); chrome.windows.update(t.windowId, { focused: true }) }
    else chrome.tabs.create({ url: HUB_DEFAULT + '#studio' })
  }
})
