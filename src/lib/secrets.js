// Very small heuristic scanner for secrets in user-typed hand-in text.
const RX = [/pass(word)?\s*[:=]/i, /token\s*[:=]/i, /secret\s*[:=]/i, /api[_-]?key/i, /BEGIN [A-Z ]*PRIVATE KEY/, /\bAKIA[0-9A-Z]{16}\b/, /\bghp_[A-Za-z0-9]{20,}/, /\beyJ[A-Za-z0-9_-]{10,}\./, /-p\s*\S{4,}/]
export const looksSecret = s => !!s && RX.some(r => r.test(s))
