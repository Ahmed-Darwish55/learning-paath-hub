/* Keeps an open tab on the current release.
 * Every deploy renames the code files (hashed names) and removes the old ones. A tab opened before the deploy still
 * asks for the old names when it moves to another page, gets 404 and used to end on a black screen.
 *  - watchRelease(): checks quietly for a new release (on tab focus and every few minutes); when there is one, the
 *    next page change does a normal reload at the new address, so nobody ever requests a removed file.
 *    When the person comes back to the tab (iPhone Safari resumes old tabs without reloading), it reloads right away.
 *  - if a removed file is requested anyway (the check has not run yet), the page reloads once, straight away.
 * Progress is safe: it is written to the browser on every change and flushed to the account before the reload. */
import { flush } from './cloud.js'

const KEY = 'learningHub.reloadAt'
const CHUNK = /dynamically imported module|Importing a module script failed|error loading dynamically imported|Unable to preload CSS|ChunkLoadError/i
export const isChunkError = e => CHUNK.test(String(e?.message || e || ''))

/** Reload at most once every 20 s, so a real outage can never turn into a reload loop. Returns false when it held back. */
export function reloadOnce() {
  let last = 0
  try { last = +sessionStorage.getItem(KEY) || 0 } catch { /* private mode */ }
  if (Date.now() - last < 20000) return false
  try { sessionStorage.setItem(KEY, String(Date.now())) } catch { /* ignore */ }
  Promise.resolve(flush()).catch(() => {}).finally(() => location.reload())
  return true
}

let stale = false
const mine = () => [...document.scripts].map(s => s.getAttribute('src') || '').find(s => /assets\/index-[\w-]+\.js/.test(s))?.match(/assets\/index-[\w-]+\.js/)[0]
async function check(back) {
  if (stale || !import.meta.env.PROD) return
  const cur = mine(); if (!cur) return
  try {
    const html = await fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : ''))
    const now = html.match(/assets\/index-[\w-]+\.js/)?.[0]
    if (now && now !== cur) { stale = true; if (back) reloadOnce() }
  } catch { /* offline: try again later */ }
}

export function watchRelease() {
  // a removed code or style file was requested: reload once
  addEventListener('vite:preloadError', e => { if (reloadOnce()) e.preventDefault() })
  addEventListener('unhandledrejection', e => { if (isChunkError(e.reason)) reloadOnce() })
  addEventListener('error', e => { const t = e.target; if (t && (t.tagName === 'LINK' || t.tagName === 'SCRIPT') && /\/assets\//.test(t.href || t.src || '')) reloadOnce() }, true)
  // a new release is out: take it on the next page change (runs before the router, so the old page never renders)
  addEventListener('hashchange', e => { if (stale) { e.stopImmediatePropagation(); reloadOnce() } }, true)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(true) })
  setInterval(check, 3 * 60 * 1000)
  setTimeout(check, 15000)
}
