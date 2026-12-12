/* Email helpers for the sign-up form: shape check, common domain typos, and where the user's inbox lives. */

const SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/
const TYPOS = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmil.com': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotnail.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com',
  'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com',
  'icloud.co': 'icloud.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com',
}

/** → { ok, code?, fix? }  code: empty | at | domain | space | shape | typo (typo is a warning: ok stays true, with a suggested fix) */
export function checkEmail(value) {
  const v = String(value || '').trim()
  if (!v) return { ok: false, code: 'empty' }
  if (/\s/.test(v)) return { ok: false, code: 'space' }
  if (!v.includes('@')) return { ok: false, code: 'at' }
  const [user, domain = ''] = v.split('@')
  if (!user || !domain.includes('.') || domain.endsWith('.')) return { ok: false, code: 'domain' }
  if (!SHAPE.test(v) || domain.split('.').pop().length < 2) return { ok: false, code: 'shape' }
  const fixed = TYPOS[domain.toLowerCase()]
  if (fixed) return { ok: true, code: 'typo', fix: user + '@' + fixed }
  return { ok: true }
}

// Search that finds the confirmation mail even if it landed in spam. No personal data in the URL.
const GMAIL = 'https://mail.google.com/mail/u/0/#search/in%3Aanywhere+newer_than%3A1d+%22Confirm+Your+Signup%22'
const PROVIDERS = [
  { id: 'gmail', name: 'Gmail', hue: '#ea4335', url: GMAIL, test: /^(gmail|googlemail)\.com$/ },
  { id: 'outlook', name: 'Outlook', hue: '#0f6cbd', url: 'https://outlook.live.com/mail/0/', test: /^(outlook|hotmail|live|msn)\.[a-z.]+$/ },
  { id: 'yahoo', name: 'Yahoo Mail', hue: '#6001d2', url: 'https://mail.yahoo.com/', test: /^(yahoo|ymail)\.[a-z.]+$/ },
  { id: 'icloud', name: 'iCloud Mail', hue: '#3693f3', url: 'https://www.icloud.com/mail', test: /^(icloud|me|mac)\.com$/ },
  { id: 'proton', name: 'Proton Mail', hue: '#6d4aff', url: 'https://mail.proton.me/u/0/inbox', test: /^(proton|protonmail|pm)\.(me|com)$/ },
]
/** The inbox(es) worth offering for this address: the matching provider, or Gmail + Outlook for a work domain. */
export function inboxesFor(email) {
  const domain = String(email || '').split('@')[1]?.toLowerCase() || ''
  const hit = PROVIDERS.find(x => x.test.test(domain))
  return hit ? [hit] : [PROVIDERS[0], { ...PROVIDERS[1], url: 'https://outlook.office.com/mail/' }]
}
