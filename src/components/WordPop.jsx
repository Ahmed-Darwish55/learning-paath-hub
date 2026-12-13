/* ==========================================================================
   WordPop — select any word or short phrase anywhere in the hub → a small liquid-glass popover grows out of the
   selection, right above it (below it on touch screens, where the phone's own copy menu sits above):
     · the word + how it sounds (🔊) · English → Arabic or Arabic → English translation (+ other meanings)
     · a one-to-two line simple explanation · a link to read more (Wikipedia / dictionary / hub glossary)
   Opens like the other Apple-jelly menus: the tail drops out of the word, the panel stretches out of the tail,
   overshoots and settles; closing is the exact reverse back into the word. Turn it off in Settings.
   ========================================================================== */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { reduce } from '../lib/motion.js'
import { cleanSel, lookable, lookupWord, posLabel } from '../lib/lookup.js'
import { Icon } from '../icons/index.jsx'
import { copyText, toast } from './ui.jsx'
import { sfx } from '../lib/sfx.js'

const LANG = { ar: { ar: 'العربية', en: 'Arabic' }, en: { ar: 'الإنجليزية', en: 'English' } }
const VIA = {
  google: { ar: 'ترجمة Google', en: 'Google Translate' }, device: { ar: 'ترجمة على جهازك', en: 'On-device translation' },
  mymemory: { ar: 'MyMemory', en: 'MyMemory' }, wikipedia: { ar: 'ويكيبيديا', en: 'Wikipedia' }, dictionary: { ar: 'قاموس مفتوح', en: 'Free Dictionary' },
  claude: { ar: 'Claude', en: 'Claude' }, glossary: { ar: 'مسرد المنصة', en: 'Hub glossary' }
}
const LINK = {
  wiki: { ar: 'اقرأ المزيد في ويكيبيديا', en: 'Read more on Wikipedia', ic: 'globe' },
  dict: { ar: 'القاموس', en: 'Dictionary', ic: 'glossary' },
  glossary: { ar: 'مسرد المنصة', en: 'Hub glossary', ic: 'lesson' }
}
const GAP = 14, EDGE = 8
const touchy = () => matchMedia('(pointer: coarse)').matches

/** What is selected right now, where it is on screen, and the sentence around it. null = nothing worth a lookup. */
function readSelection() {
  const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null
  const r = s.getRangeAt(0)
  const n = r.commonAncestorContainer, host = n.nodeType === 1 ? n : n.parentElement
  if (!host || host.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], .wp, .no-wp, .gate, .lkg, #splash')) return null
  const text = cleanSel(s.toString()); if (!lookable(text)) return null
  const block = host.closest('p, li, td, th, h1, h2, h3, h4, blockquote, figcaption, dd, dt, label, .card') || host
  const context = cleanSel(block.textContent || '').slice(0, 400)
  return { text, context, range: r.cloneRange() }
}
/** The selection's first line box (the popover points at it). */
function anchorOf(range) {
  const rs = [...range.getClientRects()].filter(x => x.width > 0 && x.height > 0)
  const b = range.getBoundingClientRect()
  const f = rs[0] || b, l = rs[rs.length - 1] || b
  const one = rs.length <= 1 || Math.abs(f.top - l.top) < 4
  return { cx: one ? (b.left + b.right) / 2 : (f.left + f.right) / 2, top: f.top, bottom: one ? b.bottom : f.bottom, lastBottom: l.bottom }
}

export default function WordPop({ data, store }) {
  const { p, lang } = useT()
  const [st, setSt] = useState(null) // { text, context, key, res }
  const wrap = useRef(), panel = useRef(), tail = useRef(), body = useRef()
  const rangeRef = useRef(null), ctl = useRef(null), seq = useRef(0), downIn = useRef(false), pointerDown = useRef(false), place = useRef({ up: true })
  const lastH = useRef(0), closing = useRef(false), closeTl = useRef(null)
  const off = store.state.wordPop === false

  /* ---------- position: centred on the word, above it (below on touch / no room), clamped to the screen ---------- */
  const position = useCallback(() => {
    const el = wrap.current, r = rangeRef.current; if (!el || !r) return true
    const a = anchorOf(r)
    if (a.bottom < 0 || a.top > innerHeight) return false
    const w = Math.min(352, innerWidth - EDGE * 2)
    const x = Math.min(Math.max(a.cx - w / 2, EDGE), innerWidth - w - EDGE)
    const spaceUp = a.top - GAP - EDGE, spaceDown = innerHeight - a.lastBottom - GAP - EDGE
    const up = touchy() ? spaceDown < 260 && spaceUp > spaceDown : spaceUp >= 230 || spaceUp > spaceDown
    place.current = { up, ax: 0 }
    el.style.width = w + 'px'; el.style.left = x + 'px'
    if (up) { el.style.top = 'auto'; el.style.bottom = (innerHeight - a.top + GAP) + 'px' }
    else { el.style.bottom = 'auto'; el.style.top = (a.lastBottom + GAP) + 'px' }
    const ax = Math.min(Math.max(a.cx - x, 22), w - 22)
    place.current.ax = ax
    el.style.setProperty('--ax', ax + 'px')
    el.style.setProperty('--max', Math.max(160, up ? spaceUp : spaceDown) + 'px')
    el.classList.toggle('up', up); el.classList.toggle('down', !up)
    return true
  }, [])

  /* ---------- open / close ---------- */
  const open = useCallback(sel => {
    ctl.current?.abort(); const c = ctl.current = new AbortController()
    const key = ++seq.current
    closeTl.current?.kill(); closing.current = false
    rangeRef.current = sel.range
    setSt({ text: sel.text, context: sel.context, key, res: null })
    lookupWord(sel.text, { ui: lang, context: sel.context, glossary: data?.glossary, signal: c.signal,
      onUpdate: res => setSt(s => (s && s.key === key ? { ...s, res } : s)) }).catch(() => setSt(s => (s && s.key === key ? { ...s, res: { status: 'empty', links: [], alts: [], via: [] } } : s)))
  }, [lang, data])

  const close = useCallback((instant) => {
    ctl.current?.abort()
    const el = wrap.current
    if (!el || instant || reduce()) { setSt(null); rangeRef.current = null; return }
    if (closing.current) return
    closing.current = true
    const up = place.current.up
    closeTl.current = gsap.timeline({ onComplete: () => { closing.current = false; setSt(null); rangeRef.current = null } })
      .to(body.current, { opacity: 0, y: up ? 6 : -6, duration: 0.12, ease: 'power2.in' })
      .to(panel.current, { scaleX: 0.92, scaleY: 1.06, duration: 0.1, ease: 'power2.out' }, 0)
      .to(panel.current, { scaleX: 0.18, scaleY: 0.08, opacity: 0, y: up ? 18 : -18, filter: 'blur(6px)', duration: 0.24, ease: 'power3.in' }, 0.08)
      .to(tail.current, { scale: 0, duration: 0.16, ease: 'power2.in' }, 0.2)
  }, [])

  /* ---------- listen for selections ---------- */
  useEffect(() => {
    if (off) return
    let t
    const check = () => {
      if (pointerDown.current) return
      const sel = readSelection(); if (!sel) return
      if (st && sel.text === st.text && wrap.current) { rangeRef.current = sel.range; position(); return }
      closing.current = false
      open(sel)
    }
    const onDown = e => {
      pointerDown.current = true
      downIn.current = !!wrap.current?.contains(e.target)
      if (!downIn.current && wrap.current) close()
    }
    const onUp = e => {
      pointerDown.current = false
      if (downIn.current) return
      clearTimeout(t); t = setTimeout(check, e.pointerType === 'touch' ? 480 : 20)
    }
    const onSel = () => { if (!touchy()) return; clearTimeout(t); t = setTimeout(check, 520) }
    const onKey = e => {
      if (e.key === 'Escape' && wrap.current) { close(); return }
      if (e.shiftKey && /Arrow|Home|End/.test(e.key)) { clearTimeout(t); t = setTimeout(check, 250) }
    }
    const onHash = () => close(true)
    addEventListener('pointerdown', onDown, true); addEventListener('pointerup', onUp, true)
    document.addEventListener('selectionchange', onSel); addEventListener('keyup', onKey); addEventListener('hashchange', onHash)
    return () => { clearTimeout(t); removeEventListener('pointerdown', onDown, true); removeEventListener('pointerup', onUp, true); document.removeEventListener('selectionchange', onSel); removeEventListener('keyup', onKey); removeEventListener('hashchange', onHash) }
  }, [off, st, open, close, position])

  // follow the word while the page scrolls; close when it leaves the screen
  useEffect(() => {
    if (!st) return
    let raf = 0
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!position()) close() }) }
    addEventListener('scroll', go, true); addEventListener('resize', go)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', go, true); removeEventListener('resize', go) }
  }, [st?.key, position, close]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (off && st) close(true) }, [off]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- jelly open: tail drops out of the word, panel stretches out of the tail, overshoots, settles ---------- */
  useLayoutEffect(() => {
    if (!st || !wrap.current) return
    position()
    gsap.set(body.current, { opacity: 1, y: 0 })
    lastH.current = panel.current.offsetHeight
    if (reduce()) { gsap.fromTo(wrap.current, { opacity: 0 }, { opacity: 1, duration: 0.15 }); return }
    const up = place.current.up
    sfx.ping()
    gsap.set(panel.current, { transformOrigin: `${place.current.ax}px ${up ? '100%' : '0%'}` })
    gsap.set(tail.current, { transformOrigin: `50% ${up ? '100%' : '0%'}` })
    const tl = gsap.timeline()
    tl.fromTo(tail.current, { scale: 0 }, { scale: 1, duration: 0.18, ease: 'back.out(3)' })
      .fromTo(panel.current, { scaleX: 0.16, scaleY: 0.06, y: up ? 16 : -16, opacity: 0, filter: 'blur(8px)' },
        { scaleX: 1.05, scaleY: 0.9, y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.24, ease: 'power3.out' }, 0.06)
      .to(panel.current, { scaleX: 1, scaleY: 1, duration: 0.75, ease: 'elastic.out(1, 0.42)' }, 0.3)
      .fromTo(body.current.children, { opacity: 0, y: up ? 8 : -8 }, { opacity: 1, y: 0, duration: 0.32, stagger: 0.04, ease: 'power2.out' }, 0.18)
    return () => tl.kill()
  }, [st?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- results arrive: the panel grows to fit like jelly (no jump) ---------- */
  useLayoutEffect(() => {
    if (!st?.res || !panel.current) return
    const pEl = panel.current, h0 = lastH.current
    pEl.style.height = 'auto'; const h1 = pEl.offsetHeight; lastH.current = h1
    if (reduce() || !h0 || Math.abs(h1 - h0) < 2) return
    gsap.fromTo(pEl, { height: h0 }, { height: h1, duration: 0.6, ease: 'elastic.out(1, 0.7)', clearProps: 'height' })
    gsap.fromTo(body.current.querySelectorAll('.wp-fresh'), { opacity: 0, y: 6, filter: 'blur(3px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.35, stagger: 0.05, ease: 'power2.out' })
  }, [st?.res])

  if (off || !st) return null
  const res = st.res
  const ar = /[؀-ۿ]/.test(st.text)
  const src = res?.src || (ar ? 'ar' : 'en'), tgt = res?.tgt || (ar ? 'en' : 'ar')
  const canSpeak = typeof speechSynthesis !== 'undefined'
  const speak = (text, l) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = l === 'ar' ? 'ar-SA' : 'en-US'; u.rate = 0.92; speechSynthesis.speak(u) } catch { /* no voice */ } }
  const loading = !res || res.status === 'partial'
  const search = `https://${src}.wikipedia.org/w/index.php?search=${encodeURIComponent(st.text)}`

  return createPortal(
    <div className="wp" ref={wrap} role="dialog" aria-label={p({ ar: 'معنى الكلمة', en: 'Word meaning' })} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <span className="wp-tail" ref={tail} aria-hidden="true" />
      <div className="wp-panel" ref={panel}>
        <div className="wp-body" ref={body}>
          <header className="wp-head">
            <span className="wp-word">
              <b dir="auto">{st.text}</b>
              {res?.phonetic && <small className="wp-ph" dir="ltr">{res.phonetic}</small>}
            </span>
            {canSpeak && <button type="button" className="wp-btn" onClick={() => speak(st.text, src)} aria-label={p({ ar: 'انطق الكلمة', en: 'Say it' })} title={p({ ar: 'انطق الكلمة', en: 'Say it' })}><Icon name="speaker" size={17} /></button>}
            <button type="button" className="wp-btn" onClick={() => close()} aria-label={p({ ar: 'إغلاق', en: 'Close' })}><Icon name="close" size={16} /></button>
          </header>

          <div className="wp-dir">
            <span className="wp-lang">{p(LANG[src])}</span>
            <svg className="wp-arrow" viewBox="0 0 28 10" aria-hidden="true"><path d="M1 5h24m-4-4 4 4-4 4" /></svg>
            <span className="wp-lang on">{p(LANG[tgt])}</span>
            {res?.ai && <span className="wp-ai wp-fresh"><Icon name="sparkle" size={12} />{p({ ar: 'حسب السياق', en: 'In context' })}</span>}
          </div>

          {loading && !res?.translation
            ? <div className="wp-skel" aria-label={p({ ar: 'جارٍ البحث', en: 'Looking up' })}><i style={{ width: '58%' }} /><i style={{ width: '92%' }} /><i style={{ width: '74%' }} /></div>
            : res.status === 'empty' && !res.explain
              ? <p className="wp-empty wp-fresh">{p({ ar: 'لم نعثر على معنى لهذا التحديد.', en: 'No meaning found for this selection.' })}</p>
              : <>
                {res.translation && <div className="wp-tr wp-fresh">
                  <span dir="auto"><b>{res.translation}</b></span>
                  {canSpeak && <button type="button" className="wp-btn sm" onClick={() => speak(res.translation, tgt)} aria-label={p({ ar: 'انطق الترجمة', en: 'Say the translation' })}><Icon name="speaker" size={15} /></button>}
                  <button type="button" className="wp-btn sm" onClick={() => { copyText(res.translation); toast(p({ ar: 'نُسخت الترجمة', en: 'Translation copied' })) }} aria-label={p({ ar: 'انسخ الترجمة', en: 'Copy the translation' })}><Icon name="copy" size={15} /></button>
                </div>}
                {res.alts?.length > 0 && <div className="wp-alts wp-fresh">
                  {res.alts.slice(0, 3).map((g, i) => <span key={i} className="wp-alt">
                    {g.pos && <em>{posLabel(g.pos, lang)}</em>}
                    {g.words.slice(0, 4).map(w => <span key={w} className="wp-chip" dir="auto">{w}</span>)}
                  </span>)}
                </div>}
                {res.explain && <p className="wp-ex wp-fresh" dir="auto"><Icon name="bulb" size={16} /><span>{res.explain}</span></p>}
                {res.status === 'partial' && !res.explain && <div className="wp-skel thin" aria-hidden="true"><i style={{ width: '90%' }} /><i style={{ width: '64%' }} /></div>}
              </>}

          <footer className="wp-foot">
            <div className="wp-links">
              {(res?.links?.length ? res.links : []).map(l => <a key={l.kind} className={'wp-link ' + l.kind} href={l.href} target={l.kind === 'glossary' ? undefined : '_blank'} rel="noopener noreferrer" onClick={() => l.kind === 'glossary' && close(true)}>
                <Icon name={LINK[l.kind].ic} size={15} /><span>{p(LINK[l.kind])}</span>{l.kind !== 'glossary' && <Icon name="external" size={13} />}
              </a>)}
              {res?.status === 'empty' && <a className="wp-link wiki" href={search} target="_blank" rel="noopener noreferrer"><Icon name="search" size={15} /><span>{p({ ar: 'ابحث في ويكيبيديا', en: 'Search Wikipedia' })}</span><Icon name="external" size={13} /></a>}
            </div>
            {res?.via?.length > 0 && <small className="wp-via">{p({ ar: 'المصدر: ', en: 'Source: ' })}{res.via.map(v => p(VIA[v] || { ar: v, en: v })).join(' · ')}</small>}
          </footer>
        </div>
      </div>
    </div>, document.body)
}
