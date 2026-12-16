/* Cumulative command review: at the end of every lesson, every command the course has taught so far
 * (lesson 1 up to this one), grouped by command, plus a quiz on all of them. At the last lesson it covers
 * the whole course. Scores live in state.cmdq[lessonKey] = { best, last, total, at }. */
import { lessonsOf, lessonNo } from './data.js'

const norm = s => (s || '').trim().replace(/\s+/g, ' ')
const skip = c => /[<>]\w*[<>]/.test(c) || /^#/.test(c) || c.length > 70
/** The program a line runs (sudo/env prefixes skipped): "sudo apt install x" → "apt". */
export function baseOf(c) {
  const t = norm(c).split(' ')
  let i = 0; while (i < t.length - 1 && /^(sudo|time|nohup|env)$/.test(t[i])) i++
  return (t[i] || '').replace(/^\.\//, './')
}

/** Every command taught up to and including `lessonId`, oldest first. */
export function commandsSoFar(course, lessonId) {
  const all = lessonsOf(course)
  const upto = all.findIndex(l => l.id === lessonId)
  const seen = new Map()
  all.slice(0, upto + 1).forEach(l => {
    const no = lessonNo(l.si, l.li)
    for (const x of [...(l.chapters || []).flatMap(ch => ch.cmds || []), ...(l.cmds || [])]) {
      const c = norm(x?.c); if (!c || skip(c) || seen.has(c)) continue
      seen.set(c, { c, ar: x.ar || x.en || '', en: x.en || x.ar || '', base: baseOf(c), no, lesson: l.id, isNew: l.id === lessonId })
    }
  })
  return [...seen.values()]
}

/** Commands grouped by program, in the order they were first taught. */
export function groups(list) {
  const m = new Map()
  for (const x of list) { if (!m.has(x.base)) m.set(x.base, []); m.get(x.base).push(x) }
  return [...m.entries()].map(([base, items]) => ({ base, items, isNew: items.some(i => i.isNew), first: items[0].no }))
}

const shuffle = (a, r = Math.random) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/** Up to `n` questions: every new command of this lesson, then older ones picked at random from lesson 1 onward. Three kinds:
 *  pick = meaning → choose the command; mean = command → choose its meaning; type = meaning → type the command. */
export function makeQuiz(list, n = 12, only) {
  const pool = only ? list.filter(x => only.includes(x.c)) : list
  if (list.length < 4 || !pool.length) return []
  const fresh = pool.filter(x => x.isNew), old = pool.filter(x => !x.isNew)
  const want = Math.min(n, pool.length)
  const pickOld = shuffle(old)
  const chosen = shuffle([...shuffle(fresh).slice(0, Math.ceil(want / 2)), ...pickOld].slice(0, want))
  return chosen.map((x, i) => {
    const kind = only ? ['pick', 'type', 'mean'][i % 3] : ['pick', 'mean', 'type'][i % 3]
    // distractors: same program first (cd .. vs cd ../..), then others, never the same meaning
    const others = list.filter(o => o.c !== x.c && o.ar !== x.ar)
    const near = shuffle(others.filter(o => o.base === x.base)), far = shuffle(others.filter(o => o.base !== x.base))
    const wrong = [...near.slice(0, 2), ...far].slice(0, 3)
    return { id: i, kind, x, opts: shuffle([x, ...wrong]) }
  })
}

/** Typed answer check: spaces and quote style don't matter; the command itself does. */
export const sameCmd = (a, b) => norm(a).replace(/[“”]/g, '"').replace(/[‘’]/g, "'") === norm(b)
