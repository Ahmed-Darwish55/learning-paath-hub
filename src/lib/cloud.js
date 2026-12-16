/* Accounts + sync + team data.
 * Two backends behind one API:
 *  - "cloud": Supabase (auth, Postgres, row-level security). Turned on by VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.
 *  - "demo" : everything lives in this browser, with a seeded demo team so the manager dashboard,
 *             cohort and reviews can be shown before a backend exists. The UI always labels it "Demo".
 * Views never talk to Supabase directly; they call the functions below. */
import { useSyncExternalStore } from 'react'
import { today } from './store.js'

const SB_URL = import.meta.env.VITE_SUPABASE_URL
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const MODE = SB_URL && SB_KEY ? 'cloud' : 'demo'
const DEMO_KEY = 'learningHub.demo.v1'
const KNOWN_KEY = 'learningHub.known'
/** Has anyone signed in on this browser before? (decides whether the gate opens on "sign in" or "create account") */
export const knownDevice = () => { try { return !!localStorage.getItem(KNOWN_KEY) } catch { return false } }

/* ------------------------------------------------------------------ tiny reactive store */
let snap = { ready: false, user: null, profile: null, sync: 'idle', syncedAt: null, error: null }
const subs = new Set()
const emit = patch => { snap = { ...snap, ...patch }; subs.forEach(f => f()) }
export const useAccount = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => snap)
export const account = () => snap

/** The signed-in user's access token (sent to our own /api so the server can find the team's chosen AI model). */
export async function accessToken() {
  if (MODE !== 'cloud' || !snap.user) return null
  try { const c = await sb(); const { data } = await c.auth.getSession(); return data.session?.access_token || null } catch { return null }
}

let sbp
async function sb() {
  if (!sbp) sbp = import('@supabase/supabase-js').then(({ createClient }) => createClient(SB_URL, SB_KEY, { auth: { persistSession: true, detectSessionInUrl: true } }))
  return sbp
}

/* ------------------------------------------------------------------ demo storage */
const demoRead = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || null } catch { return null } }
const demoWrite = d => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)) } catch { /* private mode */ } }
function demoDb() {
  let d = demoRead()
  if (!d || d.v !== 1) { d = { v: 1, me: null, team: seedTeam(), submissions: seedSubmissions(), courses: [] }; demoWrite(d) }
  if (!Array.isArray(d.team) || !d.team.length) { d.team = seedTeam(); d.submissions = [...seedSubmissions(), ...(d.submissions || [])]; demoWrite(d) }
  if (!Array.isArray(d.submissions)) d.submissions = []
  if (!Array.isArray(d.courses)) d.courses = []
  if (!Array.isArray(d.messages)) { d.messages = [{ id: 'demo-msg-1', from_id: 'demo-mentor', from_name: 'المنتور', to_id: '*me*', body: 'بداية ممتازة في أسبوع Linux. راجع درس الصلاحيات قبل الاختبار.', ref: null, created_at: new Date(Date.now() - 3 * 36e5).toISOString(), read_at: null }]; demoWrite(d) }
  return d
}
const demoSave = fn => { const d = demoDb(); fn(d); demoWrite(d); return d }

/** Fake colleagues with believable, date-stamped progress so charts and "behind" flags have something to show. */
function seedTeam() {
  const people = [
    { id: 'demo-sara', name: { ar: 'سارة محمود', en: 'Sara Mahmoud' }, pace: 1.25, quiz: 0.92, hue: 'sky' },
    { id: 'demo-omar', name: { ar: 'عمر خالد', en: 'Omar Khaled' }, pace: 0.6, quiz: 0.7, hue: 'amber' },
    { id: 'demo-mona', name: { ar: 'منى عادل', en: 'Mona Adel' }, pace: 0.95, quiz: 0.84, hue: 'violet' },
    { id: 'demo-karim', name: { ar: 'كريم يوسف', en: 'Karim Youssef' }, pace: 0.1, quiz: 0.6, hue: 'rose' }
  ]
  return people.map(p => ({ ...p, role: 'learner', email: p.id.replace('demo-', '') + '@demo.team', seed: true }))
}
function seedSubmissions() {
  const at = new Date(Date.now() - 864e5 * 1.2).toISOString()
  return [
    { id: 'demo-sub-1', user_id: 'demo-sara', task_id: 'task-step-1', status: 'submitted', submitted_at: at,
      body: { text: 'Environment card + 3 screenshots. GeoServer 2.24.1 and PostGIS 16 running on test-app-01.', links: ['https://example.com/sara-week1'] }, scores: null, feedback: '' },
    { id: 'demo-sub-2', user_id: 'demo-mona', task_id: 'task-step-1', status: 'approved', submitted_at: at, reviewed_at: at,
      body: { text: 'Week 1 hand-in with notes per step.', links: [] }, scores: { complete: 3, correct: 3, clear: 2, safe: 3 }, feedback: 'ممتاز. وضّحي مكان الـ logs أكثر.' }
  ]
}

/** Deterministic pseudo progress for a seeded colleague, built from the real lesson list. */
export function demoStateFor(member, data) {
  const lessons = []
  for (const s of data.hub.path.steps) for (const cid of s.courses) {
    const c = data.courses[cid]; if (!c?.sections) continue
    c.sections.forEach(sec => sec.lessons.forEach(l => lessons.push({ key: l.id + '@' + cid, sec, cid })))
  }
  const start = new Date(data.hub.path.start + 'T00:00:00')
  const days = Math.max(1, Math.round((Date.now() - start) / 864e5) + 1)
  const n = Math.min(lessons.length, Math.round(days * 6 * member.pace))
  const done = {}, quiz = {}
  lessons.slice(0, n).forEach((l, i) => {
    const d = new Date(start); d.setDate(d.getDate() + Math.min(days - 1, Math.floor(i / Math.max(1, 6 * member.pace))))
    done[l.key] = d.toISOString().slice(0, 10)
  })
  const secs = new Set(lessons.slice(0, n).map(l => l.cid + '|' + l.sec.id))
  for (const k of secs) {
    const [cid, sid] = k.split('|'); const sec = data.courses[cid].sections.find(s => s.id === sid)
    if (sec?.quiz?.length) quiz[cid + '-' + sid] = { best: Math.round(sec.quiz.length * member.quiz), total: sec.quiz.length, attempts: 1, date: today() }
  }
  return { done, quiz, book: {}, tasks: {} }
}

/* ------------------------------------------------------------------ session */
export async function initAccount() {
  if (MODE === 'demo') {
    const d = demoDb()
    emit({ ready: true, user: d.me ? { id: d.me.id, email: d.me.email } : null, profile: d.me })
    return
  }
  try {
    const c = await sb()
    const { data } = await c.auth.getSession()
    await adoptSession(data.session)
    // never await Supabase calls inside this callback: it runs while the auth lock is held, and a query
    // from in here waits for that same lock forever (every later save would hang). Defer to the next tick.
    // back from a "reset password" mail: Supabase signs them in for this one job, so keep the gate up for a new password
    if (/type=recovery/.test(location.hash + location.search)) emit({ recovery: true })
    // a mail link that failed (expired, already used, opened twice) comes back as #error=…: say so on the lock
    const hp = new URLSearchParams(location.hash.replace(/^#/, ''))
    if (hp.get('error_description') || hp.get('error_code')) { emit({ linkError: hp.get('error_code') || 'link' }); history.replaceState(null, '', location.pathname + location.search) }
    c.auth.onAuthStateChange((e, session) => { if (e === 'PASSWORD_RECOVERY') emit({ recovery: true }); setTimeout(() => adoptSession(session), 0) })
  } catch (e) { emit({ ready: true, error: String(e?.message || e) }) }
}
async function adoptSession(session) {
  if (!session) { hydrated = null; emit({ ready: true, user: null, profile: null }); return }
  const c = await sb()
  const u = session.user
  if (snap.user?.id === u.id && snap.profile) return // token refresh / tab focus: same person, nothing to redo
  try { localStorage.setItem(KNOWN_KEY, '1') } catch { /* private mode */ }
  let { data: profile } = await c.from('profiles').select('*').eq('id', u.id).maybeSingle()
  if (!profile) {
    const meta = u.user_metadata || {}
    const row = { id: u.id, email: u.email, name: meta.name || u.email.split('@')[0], role: meta.role === 'manager' ? 'manager' : 'learner', team: meta.team || 'default' }
    const r = await c.from('profiles').upsert(row).select().single()
    profile = r.data || row
  }
  // when this sign-in happened: the idle lock must not treat a fresh sign-in (password, magic link, reset link)
  // as "came back after a long absence" just because the last activity stamp is old
  const signedAt = Date.parse(u.last_sign_in_at || '') || 0
  if (Date.now() - signedAt < 10 * 60 * 1000) { try { localStorage.setItem('learningHub.active', String(Date.now())) } catch { /* private mode */ } }
  emit({ ready: true, user: { id: u.id, email: u.email, signedAt }, profile })
}

/** Demo sign-in: no password, just who you are and which hat you wear. */
export async function signIn({ email, password, name, role = 'learner', team = 'default', create = false }) {
  email = String(email || '').trim().toLowerCase() // a trailing space or a capital from the phone keyboard must not read as "wrong password"
  if (MODE === 'demo') {
    const me = { id: 'me', email: email || 'me@demo.team', name: name || (email || 'me').split('@')[0], role, team, seed: false }
    demoSave(d => { d.me = me })
    try { localStorage.setItem(KNOWN_KEY, '1') } catch { /* private mode */ }
    emit({ user: { id: me.id, email: me.email }, profile: me })
    return { ok: true }
  }
  const c = await sb()
  const r = create
    ? await c.auth.signUp({ email, password, options: { data: { name, role, team }, emailRedirectTo: location.href.split('#')[0] } })
    : await c.auth.signInWithPassword({ email, password })
  if (r.error) return { ok: false, error: r.error.message }
  if (create && !r.data.session) return { ok: true, confirm: true }
  try { localStorage.setItem('learningHub.active', String(Date.now())) } catch { /* private mode */ }
  return { ok: true }
}
export async function magicLink(email) {
  if (MODE === 'demo') return signIn({ email })
  const c = await sb()
  const r = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0] } })
  return r.error ? { ok: false, error: r.error.message } : { ok: true, sent: true }
}
/** Forgot password: mail a link that brings them back here to choose a new one. */
export async function resetPassword(email) {
  email = String(email || '').trim().toLowerCase()
  if (MODE === 'demo') return { ok: true }
  const c = await sb()
  const r = await c.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}
/** Set the new password (only valid in the session the reset link opened). */
export async function setNewPassword(password) {
  if (MODE === 'demo') { emit({ recovery: false }); return { ok: true } }
  const c = await sb()
  const r = await c.auth.updateUser({ password })
  if (r.error) return { ok: false, error: r.error.message }
  return { ok: true }
}
export function endRecovery() { emit({ recovery: false }) }
/** Send the sign-up confirmation mail again. */
export async function resendConfirm(email) {
  if (MODE === 'demo') return { ok: true }
  const c = await sb()
  const r = await c.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.href.split('#')[0] } })
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}
/** Manager only (enforced by the guard_role trigger): change a teammate's role. */
export async function setRole(id, role) {
  if (MODE === 'demo') { demoSave(d => { const m = d.team.find(x => x.id === id); if (m) m.role = role }); return { ok: true } }
  const c = await sb()
  const r = await c.from('profiles').update({ role }).eq('id', id).select('role').single()
  if (r.error) return { ok: false, error: r.error.message }
  return r.data?.role === role ? { ok: true } : { ok: false, error: 'not allowed' }
}
export async function signOut() {
  await flush() // save the last changes before the session goes away
  hydrated = null
  if (MODE === 'demo') { demoSave(d => { d.me = null }); emit({ user: null, profile: null }); return }
  const c = await sb(); await c.auth.signOut(); emit({ user: null, profile: null })
}
export async function updateProfile(patch) {
  const p = { ...snap.profile, ...patch }
  if (MODE === 'demo') { demoSave(d => { d.me = p }); emit({ profile: p }); return { ok: true } }
  const c = await sb()
  const r = await c.from('profiles').update({ name: p.name, team: p.team }).eq('id', p.id).select().single()
  if (r.error) return { ok: false, error: r.error.message }
  emit({ profile: r.data }); return { ok: true }
}

/* ------------------------------------------------------------------ progress sync */
const SYNC_KEYS = ['done', 'quiz', 'book', 'tasks', 'card', 'plan', 'lab', 'srs', 'custom', 'last', 'where', 'fix', 'mo', 'ai']
const pickSync = s => Object.fromEntries(SYNC_KEYS.map(k => [k, s[k]]))

/** Merge two progress states without losing work done on either device. */
export function mergeState(a = {}, b = {}) {
  const out = { ...a }
  const union = (x = {}, y = {}, win) => { const o = { ...x }; for (const [k, v] of Object.entries(y || {})) o[k] = k in o ? win(o[k], v) : v; return o }
  out.done = union(a.done, b.done, (x, y) => (x < y ? x : y))
  out.quiz = union(a.quiz, b.quiz, (x, y) => { const w = x.best >= y.best ? x : y, l = w === x ? y : x; return { ...w, attempts: Math.max(x.attempts || 0, y.attempts || 0), ...(w.ans || l.ans ? { ans: w.ans || l.ans } : {}) } })
  out.tasks = union(a.tasks, b.tasks, (x, y) => x || y)
  out.card = union(a.card, b.card, (x, y) => (String(x || '').length >= String(y || '').length ? x : y))
  out.lab = union(a.lab, b.lab, (x, y) => ({ ...x, ...y, done: { ...(x?.done || {}), ...(y?.done || {}) } }))
  out.srs = union(a.srs, b.srs, (x, y) => ((x?.seen || '') >= (y?.seen || '') ? x : y))
  out.custom = union(a.custom, b.custom, (x, y) => ((x?.updated || '') >= (y?.updated || '') ? x : y))
  out.book = union(a.book, b.book, (x, y) => { const m = new Map(); [...(y || []), ...(x || [])].forEach(e => { const o = m.get(e.id); if (!o || (e.upd || e.at) > (o.upd || o.at)) m.set(e.id, e) }); return [...m.values()].sort((p, q) => (q.at > p.at ? 1 : -1)) })
  out.ch = union(a.ch, b.ch, (x, y) => ({ ...(y || {}), ...(x || {}) }))
  out.tools = union(a.tools, b.tools, (x, y) => ((x?.at || '') >= (y?.at || '') ? x : y))
  out.fix = union(a.fix, b.fix, (x, y) => ((x?.score || 0) >= (y?.score || 0) ? x : y))
  out.mo = mergeMo(a.mo, b.mo)
  out.plan = a.plan || b.plan
  out.ai = (a.ai?.at || '') >= (b.ai?.at || '') ? a.ai || b.ai : b.ai // Darwish AI model (managers): newest choice wins
  out.where = (a.where?.at || '') >= (b.where?.at || '') ? a.where || b.where : b.where
  out.last = out.where === a.where ? a.last || b.last : b.last || a.last
  return out
}

/** Motivation data from two devices: lists are unioned, counters take the larger, the newest single values win. */
function mergeMo(x = {}, y = {}) {
  if (!x || !Object.keys(x).length) return y || {}
  if (!y || !Object.keys(y).length) return x
  const uni = (a = [], b = []) => [...new Set([...a, ...b])]
  const bonus = new Map(); [...(x.bonus || []), ...(y.bonus || [])].forEach(b => bonus.set(b.id || b.d + b.why + b.pts, b))
  const focus = { ...(y.focus || {}) }; for (const [k, v] of Object.entries(x.focus || {})) focus[k] = Math.max(v, focus[k] || 0)
  return { ...y, ...x, used: uni(x.used, y.used).sort().slice(-60), earned: uni(x.earned, y.earned).slice(-30), wins: uni(x.wins, y.wins),
    bonus: [...bonus.values()].slice(-300), focus, badges: { ...(y.badges || {}), ...(x.badges || {}) },
    rooms: Math.max(x.rooms || 0, y.rooms || 0), cheers: Math.max(x.cheers || 0, y.cheers || 0), duels: Math.max(x.duels || 0, y.duels || 0), best: Math.max(x.best || 0, y.best || 0),
    chest: (x.chest || '') >= (y.chest || '') ? x.chest : y.chest }
}

let pushTimer, pending = null
let hydrated = null // id of the user whose server copy is already merged into this browser
/** Debounced upload of the local state; called by the store on every change while signed in.
 *  Nothing is uploaded before the server copy has been merged in (see pull): otherwise a fresh browser
 *  would overwrite the saved progress with its empty state. */
export function schedulePush(state) {
  if (!snap.user || hydrated !== snap.user.id) return
  if (state.owner && state.owner !== snap.user.id) return // local data still belongs to someone else
  clearTimeout(pushTimer)
  pending = state
  if (snap.sync !== 'pending') emit({ sync: 'pending' })
  pushTimer = setTimeout(() => { const s = pending; pending = null; pushNow(s) }, 1200)
}
/** Upload right now whatever is waiting (tab hidden, page closing, sign-out). */
export async function flush() {
  if (!pending || !snap.user) return
  clearTimeout(pushTimer)
  const s = pending; pending = null
  await pushNow(s)
}
async function pushNow(state) {
  if (MODE === 'demo') { demoSave(d => { d.myState = pickSync(state) }); emit({ sync: 'ok', syncedAt: new Date().toISOString() }); return }
  try {
    const c = await sb()
    const r = await c.from('progress').upsert({ user_id: snap.user.id, state: pickSync(state), updated_at: new Date().toISOString() })
    emit(r.error ? { sync: 'error', error: r.error.message } : { sync: 'ok', syncedAt: new Date().toISOString(), error: null })
  } catch (e) { emit({ sync: 'error', error: String(e?.message || e) }) }
}
/** Fetch the server copy of my progress (on sign-in and when the tab regains focus).
 *  Returns the remote state ({} when nothing is saved yet) or null when it could not be read.
 *  The caller merges it with store.absorb(remote, userId). */
export async function pull() {
  const uid = snap.user?.id
  if (!uid) return null
  emit({ sync: 'pulling' })
  if (MODE === 'demo') { const d = demoDb(); hydrated = uid; emit({ sync: 'ok', syncedAt: new Date().toISOString() }); return d.myState || {} }
  try {
    const c = await sb()
    const { data, error } = await c.from('progress').select('state').eq('user_id', uid).maybeSingle()
    if (error) { emit({ sync: 'error', error: error.message }); return null }
    if (snap.user?.id !== uid) return null
    hydrated = uid
    emit({ sync: 'ok', syncedAt: new Date().toISOString(), error: null })
    return data?.state || {}
  } catch (e) { emit({ sync: 'error', error: String(e?.message || e) }); return null }
}

/* ------------------------------------------------------------------ team */
/** Everyone in my team with their progress state. Managers see all; learners see the cohort (names + progress only). */
export async function teamMembers(data, myState) {
  const me = snap.profile
  if (MODE === 'demo') {
    const d = demoDb()
    const mine = me ? [{ ...me, state: myState, me: true }] : []
    return [...mine, ...d.team.map(m => ({ ...m, state: demoStateFor(m, data) }))]
  }
  const c = await sb()
  const { data: rows, error } = await c.from('team_progress').select('*')
  if (error) throw new Error(error.message)
  return rows.map(r => ({ id: r.user_id, name: r.name, email: r.email, role: r.role, team: r.team, state: r.user_id === me?.id ? myState : r.state || {}, me: r.user_id === me?.id, updated_at: r.updated_at }))
}

/* ------------------------------------------------------------------ mentor messages */
/** Messages between a mentor (manager) and a learner: free notes, or comments about a lesson/task (`ref` = hash like #lesson-linux-l-1-2).
 *  Needs the `messages` table from supabase/schema.sql. Returns { rows, missing } — missing = the table is not created yet. */
export async function listMessages(withId) {
  const uid = snap.user?.id; if (!uid) return { rows: [] }
  if (MODE === 'demo') {
    const d = demoDb(); const me = uid
    const rows = (d.messages || []).map(m => ({ ...m, to_id: m.to_id === '*me*' ? me : m.to_id })).filter(m => (m.to_id === me || m.from_id === me) && (!withId || m.to_id === withId || m.from_id === withId))
    return { rows: rows.sort((a, b) => (a.created_at > b.created_at ? 1 : -1)) }
  }
  const c = await sb()
  let q = c.from('messages').select('*').order('created_at', { ascending: true }).limit(300)
  q = withId ? q.or(`and(from_id.eq.${uid},to_id.eq.${withId}),and(from_id.eq.${withId},to_id.eq.${uid})`) : q.or(`from_id.eq.${uid},to_id.eq.${uid}`)
  const { data, error } = await q
  if (error) return { rows: [], missing: /messages/.test(error.message) && /(does not exist|schema cache|relation)/i.test(error.message), error: error.message }
  return { rows: data || [] }
}
export async function sendMessage({ to, body, ref = null, fromName = '' }) {
  const uid = snap.user?.id; if (!uid) return { ok: false, error: 'signin' }
  const row = { from_id: uid, to_id: to, body: String(body).slice(0, 2000), ref, from_name: fromName || snap.profile?.name || '', created_at: new Date().toISOString(), read_at: null }
  if (MODE === 'demo') { const id = 'msg-' + Date.now().toString(36); demoSave(d => { d.messages = [...(d.messages || []), { id, ...row }] }); return { ok: true, row: { id, ...row } } }
  const c = await sb()
  const r = await c.from('messages').insert({ ...row, team: snap.profile?.team || 'default' }).select().single()
  return r.error ? { ok: false, error: r.error.message } : { ok: true, row: r.data }
}
export async function markRead(ids = []) {
  if (!ids.length) return
  const at = new Date().toISOString()
  if (MODE === 'demo') { demoSave(d => { (d.messages || []).forEach(m => { if (ids.includes(m.id)) m.read_at = at }) }); return }
  const c = await sb()
  await c.from('messages').update({ read_at: at }).in('id', ids)
}
/** The Supabase client, for realtime channels (live.js). null in demo mode. */
export const client = () => (MODE === 'cloud' ? sb() : Promise.resolve(null))

/* ------------------------------------------------------------------ submissions */
export async function mySubmissions(taskId) {
  const uid = snap.user?.id; if (!uid) return []
  if (MODE === 'demo') return demoDb().submissions.filter(s => s.user_id === uid && (!taskId || s.task_id === taskId)).sort((a, b) => (b.submitted_at > a.submitted_at ? 1 : -1))
  const c = await sb()
  let q = c.from('submissions').select('*').eq('user_id', uid).order('submitted_at', { ascending: false })
  if (taskId) q = q.eq('task_id', taskId)
  const { data } = await q; return data || []
}
export async function submit(taskId, body) {
  const uid = snap.user?.id; if (!uid) return { ok: false, error: 'signin' }
  const row = { task_id: taskId, user_id: uid, body, status: 'submitted', submitted_at: new Date().toISOString(), scores: null, feedback: '' }
  if (MODE === 'demo') { const id = 'sub-' + Date.now().toString(36); demoSave(d => { d.submissions.push({ id, ...row }) }); return { ok: true, id } }
  const c = await sb()
  const r = await c.from('submissions').insert(row).select().single()
  return r.error ? { ok: false, error: r.error.message } : { ok: true, id: r.data.id }
}
/** Manager inbox: all submissions of the team, newest first. */
export async function teamSubmissions() {
  if (MODE === 'demo') return [...demoDb().submissions].sort((a, b) => (b.submitted_at > a.submitted_at ? 1 : -1))
  const c = await sb()
  const { data } = await c.from('submissions').select('*').order('submitted_at', { ascending: false })
  return data || []
}
export async function review(id, { status, scores, feedback }) {
  const patch = { status, scores, feedback, reviewed_at: new Date().toISOString(), reviewer: snap.user?.id }
  if (MODE === 'demo') { demoSave(d => { const s = d.submissions.find(x => x.id === id); if (s) Object.assign(s, patch) }); return { ok: true } }
  const c = await sb()
  const r = await c.from('submissions').update(patch).eq('id', id)
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}

/* ------------------------------------------------------------------ shared generated courses */
export async function publishCourse(course) {
  if (MODE === 'demo') { demoSave(d => { d.courses = [...(d.courses || []).filter(c => c.id !== course.id), course] }); return { ok: true } }
  const c = await sb()
  const r = await c.from('courses').upsert({ id: course.id, owner: snap.user?.id, team: snap.profile?.team, json: course, updated_at: new Date().toISOString() })
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}
export async function teamCourses() {
  if (MODE === 'demo') return demoDb().courses || []
  const c = await sb()
  const { data } = await c.from('courses').select('json')
  // imported Udemy courses are private and compressed (json.z): they load on demand through courseStore
  return (data || []).map(r => r.json).filter(j => j && !j.z && !j.img)
}

/** Imported course → my account on the server (compressed; private to me). */
export async function saveCourseCloud(course) {
  if (MODE === 'demo' || !snap.user) return { ok: false }
  const { pack } = await import('./courseStore.js')
  const json = { id: course.id, private: true, title: course.title, updated: new Date().toISOString(), z: await pack(course) }
  const c = await sb()
  const r = await c.from('courses').upsert({ id: course.id, owner: snap.user.id, team: snap.profile?.team, json, updated_at: json.updated })
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}
export async function loadCourseCloud(id) {
  if (MODE === 'demo' || !snap.user) return null
  const c = await sb()
  const { data } = await c.from('courses').select('json').eq('id', id).maybeSingle()
  if (!data?.json?.z) return null
  const { unpack } = await import('./courseStore.js')
  return unpack(data.json.z)
}
export async function deleteCourseCloud(id) {
  if (MODE === 'demo' || !snap.user) return
  const c = await sb(); await c.from('courses').delete().eq('id', id).eq('owner', snap.user.id)
}

/** Note pictures → my account (private row in the same table as imported courses, so no new table is needed). */
export async function saveImgCloud(id, src) {
  if (MODE === 'demo' || !snap.user) return { ok: false }
  const c = await sb()
  const json = { id, private: true, img: true, src, updated: new Date().toISOString() }
  const r = await c.from('courses').upsert({ id, owner: snap.user.id, team: snap.profile?.team, json, updated_at: json.updated })
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}
export async function loadImgCloud(id) {
  if (MODE === 'demo' || !snap.user) return null
  const c = await sb()
  const { data } = await c.from('courses').select('json').eq('id', id).eq('owner', snap.user.id).maybeSingle()
  return data?.json?.src || null
}
export async function deleteImgCloud(id) {
  if (MODE === 'demo' || !snap.user) return
  const c = await sb(); await c.from('courses').delete().eq('id', id).eq('owner', snap.user.id)
}

/** Resets the demo team (used by the "reset demo" button). */
export function resetDemo() { localStorage.removeItem(DEMO_KEY); demoDb(); emit({ user: null, profile: null }) }
export const isManager = () => snap.profile?.role === 'manager'
