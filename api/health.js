import { provider } from './_lib.js'
import { choose, hasClaude, CHOICES, DEFAULT_CHOICE } from './_model.js'
import { hasGemini } from './_gemini.js'

/** What answers for THIS caller (their team's chosen model), and which choices this deployment can serve. */
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  const p = provider()
  const pick = p ? await choose(req) : null
  res.status(200).json({
    ai: !!p, provider: pick?.provider || null, model: pick?.model || null,
    choice: pick?.choice || null, wanted: pick?.wanted || null, note: pick?.note || null, manager: !!pick?.manager,
    fallback: DEFAULT_CHOICE,
    available: Object.fromEntries(Object.entries(CHOICES).map(([k, c]) => [k, c.provider === 'claude' ? hasClaude() : hasGemini()]))
  })
}
