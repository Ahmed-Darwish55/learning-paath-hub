const HUB = ['https://learning-paath-hub.vercel.app/*', 'http://localhost/*', 'http://127.0.0.1/*']
const $ = id => document.getElementById(id)
const mark = (id, ok, txt) => { $(id).className = ok ? 'ok' : 'no'; $(id).querySelector('em').textContent = txt }
;(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const slug = /^https:\/\/www\.udemy\.com\/course\/([^/]+)/.exec(tab?.url || '')?.[1]
  if (slug) $('send').hidden = false
  const hubs = await chrome.tabs.query({ url: HUB })
  mark('h', hubs.length > 0, hubs.length ? 'مفتوحة' : 'مقفولة')
  try {
    const r = await fetch('https://www.udemy.com/api-2.0/users/me/?fields[user]=display_name', { credentials: 'include', headers: { Accept: 'application/json' } })
    const j = r.ok ? await r.json() : null
    if (j?.display_name) mark('u', true, j.display_name)
    else { mark('u', false, 'غير متأكد'); $('login').hidden = false }
  } catch { mark('u', false, 'غير متأكد'); $('login').hidden = false }
  $('send').onclick = async () => { await chrome.runtime.sendMessage({ from: 'udemy', type: 'send', course: { slug } }); window.close() }
  $('hub').onclick = async () => { const { hubUrl } = await chrome.storage.local.get('hubUrl'); const t = hubs[0]; if (t) { await chrome.tabs.update(t.id, { active: true, url: new URL(t.url).origin + '/#studio' }); await chrome.windows.update(t.windowId, { focused: true }) } else await chrome.tabs.create({ url: (hubUrl || 'https://learning-paath-hub.vercel.app/') + '#studio' }); window.close() }
  $('login').onclick = async () => { await chrome.tabs.create({ url: 'https://www.udemy.com/join/login-popup/' }); window.close() }
})()
