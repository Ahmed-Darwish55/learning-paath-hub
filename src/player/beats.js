/* Turns a lesson into "beats": the lines the player shows one at a time, like the words of a song.
 * Each stop (chapter) opens with its title, then its explanation broken into single ideas, then its extras
 * (tip, warning, picture, commands, try-it) and closes with its question. The last beat is the recap. */
import { pick } from '../lib/i18n.jsx'

const len = v => String(v || '').length
/** seconds a beat stays on screen at speed 1: long enough to read it comfortably, never a stall */
export function beatSecs(b, lang) {
  switch (b.k) {
    case 'stop': return 2.6
    case 'img': return 5
    case 'shots': return 6
    case 'fig': return 8
    case 'cmds': return 3.5 + b.cmds.length * 1.6
    case 'check': case 'end': case 'deep': case 'do': return Infinity // waits for the learner
    default: {
      const n = b.k === 'item' ? len(b.t) + len(b.d) : len(b.text)
      return Math.min(11, Math.max(2.4, 1.1 + n * (lang === 'ar' ? 0.062 : 0.055)))
    }
  }
}

function bodyBeats(items, ch, out) {
  for (const x of items || []) {
    if (typeof x === 'string') { out.push({ k: 'p', text: x, ch }); continue }
    if (x.lead) out.push({ k: 'lead', text: x.lead, ch })
    for (const it of x.items || []) out.push({ k: 'item', t: it.t, d: it.d, ch })
  }
}

export function buildBeats(c, l, lang) {
  const p = v => pick(v, lang)
  const out = []
  const chapters = l.chapters || []
  if (chapters.length) {
    chapters.forEach((ch, ci) => {
      out.push({ k: 'stop', text: p(ch.t), at: ch.at, n: ci + 1, of: chapters.length, ch: ch.id, ci })
      bodyBeats(p(ch.body), ch.id, out)
      if (ch.tip) out.push({ k: 'tip', text: p(ch.tip), ch: ch.id })
      if (ch.warn) out.push({ k: 'warn', text: p(ch.warn), ch: ch.id })
      if (ch.work) out.push({ k: 'work', text: p(ch.work), ch: ch.id })
      if (ch.fig) out.push({ k: 'fig', fig: ch.fig, ch: ch.id })
      if (ch.img) out.push({ k: 'img', src: ch.img, cap: ch.cap ? p(ch.cap) : '', ch: ch.id })
      if (ch.shots?.length) out.push({ k: 'shots', shots: ch.shots.map(s => ({ src: s.img, cap: s.cap ? p(s.cap) : '' })), ch: ch.id })
      if (ch.cmds?.length) out.push({ k: 'cmds', cmds: ch.cmds, ch: ch.id })
      if (ch.sim || ch.embed) out.push({ k: 'deep', what: ch.sim ? 'sim' : 'embed', ch: ch.id })
      if (ch.do) out.push({ k: 'do', task: p(ch.do.task), sol: ch.do.sol ? p(ch.do.sol) : null, ch: ch.id })
      if (ch.check) out.push({ k: 'check', q: p(ch.check.q), o: p(ch.check.o), a: ch.check.a, why: ch.check.why ? p(ch.check.why) : '', hint: ch.check.hint ? p(ch.check.hint) : '', ch: ch.id, last: true })
      else out[out.length - 1].last = true // closing a stop without a question still marks it done
    })
  } else {
    out.push({ k: 'stop', text: pick({ ar: 'الفكرة', en: 'The idea' }, lang), n: 1, of: 1, ch: 'all', ci: 0 })
    bodyBeats(p(l.summary), 'all', out)
    if (l.story) out.push({ k: 'tip', text: p(l.story), ch: 'all' })
    if (l.work) out.push({ k: 'work', text: p(l.work), ch: 'all' })
    if (l.cmds?.length) out.push({ k: 'cmds', cmds: l.cmds, ch: 'all' })
    if (out.length) out[out.length - 1].last = true
  }
  out.push({ k: 'end', points: l.points ? p(l.points) : [], ch: '_end' })
  return out.map((b, i) => ({ ...b, i }))
}

/** first beat of each stop, for the scrubber marks */
export const stopStarts = beats => beats.filter(b => b.k === 'stop')
