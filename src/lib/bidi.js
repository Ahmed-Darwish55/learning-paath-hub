/**
 * Bidi guard: keeps English words, commands, paths and abbreviations in their own left-to-right "island"
 * inside Arabic text, so a line like  "cd / للجذر، cd ~ للبيت"  never comes out as  "/ cd للجذر".
 *
 * How: every Latin/code run inside a string that also has Arabic is wrapped in the invisible Unicode
 * isolate marks LRI (U+2066) … PDI (U+2069). The browser then lays that run out left-to-right as one
 * block and places the blocks in normal right-to-left order. Nothing visible is added.
 *
 * startBidiGuard() applies this to the whole page (text nodes + title/placeholder/aria-label) and keeps
 * watching, so lesson JSON, scenes, UI strings and anything rendered later are all covered from one place.
 */
const AR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/
const LATIN = /[A-Za-z0-9~/\\$|<>*_@#%&+`]/
const LETTER = /[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FF]/ // Arabic letters (not ، ؛ ؟)
const LRI = '⁦', PDI = '⁩'
// a segment = Arabic run | whitespace | anything else (Latin, digits, symbols)
const SEG = /([؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+|\s+|[^\s؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+)/g
const LEAD = /^[("'“«\[]+/
const strong = t => LATIN.test(t) || /^\.{2}$/.test(t) // ".." is the parent directory, a real token

const balanced = (s, o, c) => s.split(o).length === s.split(c).length
const closesOpen = t => /\)[.,;:!?]*$/.test(t) && t.split(')').length > t.split('(').length
const opensOpen = t => (/^\(/.test(t) && !balanced(t, '(', ')')) || (/^["“«]/.test(t) && !/["”»][.,;:!?]*$/.test(t.slice(1)))

/** Trim sentence punctuation / unmatched brackets off a run so they stay in the Arabic flow. */
function trimRun(run) {
  let pre = '', post = ''
  const lead = run.match(LEAD)
  if (lead && !(lead[0].includes('(') && balanced(run, '(', ')')) && !(lead[0].includes('[') && balanced(run, '[', ']'))) { pre = lead[0]; run = run.slice(pre.length) }
  // peel sentence punctuation off the end, one char at a time, but keep what belongs to the run:
  // a matched bracket like (~) or arr[0], and the ".." of "cd .."
  while (run.length > 1 && /[.,;:!?'"’”»)\]]$/.test(run)) {
    const ch = run.slice(-1)
    if ((ch === ')' && balanced(run, '(', ')')) || (ch === ']' && balanced(run, '[', ']'))) break
    if (ch === '.' && /(^|\s)\.\.$/.test(run)) break
    post = ch + post; run = run.slice(0, -1)
  }
  return run ? pre + LRI + run + PDI + post : pre + post
}

const cache = new Map()
/** Wrap every Latin/code run of an Arabic string in LRI…PDI. Pure strings in, pure strings out. */
export function isolate(s) {
  if (typeof s !== 'string' || s.length < 2 || s.includes(LRI) || !AR.test(s) || !LATIN.test(s)) return s
  const hit = cache.get(s); if (hit !== undefined) return hit
  const segs = s.match(SEG) || []
  let out = '', i = 0
  while (i < segs.length) {
    const g = segs[i]
    if (AR.test(g[0]) || /^\s/.test(g) || !strong(g)) { out += g; i++; continue }
    // grow the run over "space + Latin" pairs, so "cd /etc/ssh" or "Show transcript" stays one block
    let j = i, run = g
    // stop at a sentence break ("sudo. sudo shutdown" = two things) and before an opening bracket/quote
    // that closes later in the Arabic text, so brackets stay paired and mirror correctly
    while (j + 2 < segs.length && /^[ \t\u00A0]+$/.test(segs[j + 1]) && !AR.test(segs[j + 2][0]) && !/^\s/.test(segs[j + 2]) && strong(segs[j + 2])
      && !(/[.,;:!?»”"]$/.test(segs[j]) && !/^\.{2,}$/.test(segs[j])) && !opensOpen(segs[j + 2]) && !closesOpen(segs[j])) { run += segs[j + 1] + segs[j + 2]; j += 2 }
    // "وcd" / "بـsudo": a one-letter Arabic prefix glued to English reads as a typo once the English
    // is its own island, so give it a thin space on that side (same for English glued to Arabic after it)
    const glueBefore = i > 0 && LETTER.test(segs[i - 1].slice(-1)) && !/[\u0640]$/.test(segs[i - 1])
    const glueAfter = j + 1 < segs.length && LETTER.test(segs[j + 1][0])
    out += (glueBefore ? '\u2009' : '') + trimRun(run) + (glueAfter ? '\u2009' : ''); i = j + 1
  }
  // "ls وcd وmkdir وrm": a chain of English items joined by و reads as noise (و next to Latin looks like a "g"),
  // so list them with Arabic commas and keep و only before the last one: "ls، cd، mkdir و rm"
  out = out.replace(/\u2069[ \u2009]*و[ \u2009]*\u2066(?=[^\u2069]*\u2069[ \u2009]*و[ \u2009]*\u2066)/g, '\u2069، \u2066')
    .replace(/\u2069[ \u2009]*و[ \u2009]*\u2066/g, '\u2069 و \u2066')
  // "والـ credentials": the article must never be left at the end of a line, away from its word
  out = out.replace(/\u0640[ \u2009]+\u2066/g, '\u0640\u00A0\u2066')
  if (cache.size > 4000) cache.clear()
  cache.set(s, out)
  return out
}

/** Remove the isolate marks again (for search, copy, comparing). */
export const plain = s => typeof s === 'string' ? s.replace(/[⁦-⁩]/g, '') : s

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE', 'KBD', 'SAMP'])
const ATTRS = ['title', 'placeholder', 'aria-label', 'alt']

function skipNode(el) {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.isContentEditable || e.dataset?.bidi === 'off') return true
  }
  return false
}
function fixText(n) {
  const v = n.nodeValue
  if (!v || v.length < 2 || !AR.test(v) || !LATIN.test(v) || v.includes(LRI)) return
  if (skipNode(n.parentElement)) return
  const w = isolate(v); if (w !== v) n.nodeValue = w
}
function fixAttrs(el) {
  for (const a of ATTRS) { const v = el.getAttribute?.(a); if (v && !v.includes(LRI) && AR.test(v)) { const w = isolate(v); if (w !== v) el.setAttribute(a, w) } }
}
function fixTree(root) {
  if (root.nodeType === 3) return fixText(root)
  if (root.nodeType !== 1 || SKIP.has(root.tagName)) return
  fixAttrs(root)
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  for (let n = tw.nextNode(); n; n = tw.nextNode()) n.nodeType === 3 ? fixText(n) : fixAttrs(n)
}

let started = false
export function startBidiGuard(root = document.body) {
  if (started || typeof MutationObserver === 'undefined') return
  started = true
  fixTree(root)
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') fixText(m.target)
      else if (m.type === 'attributes') fixAttrs(m.target)
      else m.addedNodes.forEach(fixTree)
    }
  }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
  // copying text should not carry the invisible marks into a terminal or a search box
  document.addEventListener('copy', e => {
    const sel = String(getSelection() || ''); if (!/[⁦-⁩]/.test(sel)) return
    e.clipboardData?.setData('text/plain', plain(sel)); e.preventDefault()
  })
}
