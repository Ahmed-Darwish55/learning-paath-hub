/* Runs on the Learning Hub pages. A thin pipe: page <-> extension. The page speaks with window.postMessage
 * ({src:'lh-hub'}) and hears back ({src:'lh-ext'}). Nothing from the page can reach Udemy except these commands. */
(() => {
  if (window.__lhBridge) return
  window.__lhBridge = true
  const version = chrome.runtime.getManifest().version
  const ALLOWED = new Set(['ready', 'status', 'courses', 'import', 'cancel', 'login'])
  let port = null
  const connect = () => {
    port = chrome.runtime.connect({ name: 'hub' })
    port.onMessage.addListener(m => window.postMessage({ ...m, src: 'lh-ext' }, location.origin))
    port.onDisconnect.addListener(() => { port = null; window.postMessage({ src: 'lh-ext', type: 'asleep' }, location.origin) })
  }
  const send = m => {
    try { if (!port) { connect(); if (m.type !== 'ready') port.postMessage({ type: 'ready' }) } port.postMessage(m) }
    catch { port = null; try { connect(); port.postMessage({ type: 'ready' }); port.postMessage(m) } catch {} }
  }
  window.addEventListener('message', e => {
    if (e.source !== window || e.data?.src !== 'lh-hub' || !ALLOWED.has(e.data.type)) return
    const { src, ...m } = e.data
    send(m)
  })
  document.documentElement.dataset.lhExt = version
  window.postMessage({ src: 'lh-ext', type: 'present', version }, location.origin)
})()
