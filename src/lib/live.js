/* ==========================================================================
   live — who is online right now, and study rooms, over realtime channels.
   - cloud mode: Supabase Realtime (presence + broadcast). No table is needed.
   - demo mode (local dev, no keys): BroadcastChannel between tabs + three
     simulated teammates, so the screens are never empty while testing.
   Team channel  "hub:<team>"           presence = { uid, name, role, hue, h, label, room, at }
                                         events   = cheer, win, msg
   Room channel  "hub:<team>:room:<id>"  presence = { uid, name, hue, label, status, timer }
                                         events   = chat, react, timer, duel, duelAns
   ========================================================================== */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { MODE, client } from './cloud.js'

const BOTS = [
  { uid: 'demo-sara', name: { ar: 'سارة محمود', en: 'Sara Mahmoud' }, hue: 'sky', role: 'learner', label: { ar: 'تقرأ: عناوين IP', en: 'Reading: IP addresses' }, h: '#lesson-linux-l-2-3', status: 'focus' },
  { uid: 'demo-omar', name: { ar: 'عمر خالد', en: 'Omar Khaled' }, hue: 'amber', role: 'learner', label: { ar: 'يحلّ اختبار القسم 2', en: 'Taking the section 2 quiz' }, h: '#quiz-linux-s2', status: 'focus' },
  { uid: 'demo-mona', name: { ar: 'منى عادل', en: 'Mona Adel' }, hue: 'violet', role: 'learner', label: { ar: 'في غرفة المذاكرة', en: 'In a study room' }, h: '#room-week', room: 'week', status: 'break' },
]

/* ---------------------------------------------------------------- channel backends */
function demoChannel(name, key, { bots = [] } = {}) {
  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('lh-' + name) : null
  const peers = new Map() // uid → { meta, seen }
  const handlers = new Set(), syncs = new Set()
  let mine = null, beat
  const now = () => Date.now()
  bots.forEach(b => peers.set(b.uid, { meta: { ...b, at: now() }, seen: Infinity }))
  const sync = () => syncs.forEach(f => f(list()))
  const list = () => { const t = now(); return [...peers.values()].filter(p => t - p.seen < 35e3 || p.seen === Infinity).map(p => p.meta).concat(mine ? [mine] : []) }
  if (bc) bc.onmessage = ({ data }) => {
    if (!data || data.from === key) return
    if (data.kind === 'meta') { const had = peers.has(data.from); peers.set(data.from, { meta: data.meta, seen: now() }); if (!had) post('meta', { meta: mine }); sync() }
    else if (data.kind === 'bye') { peers.delete(data.from); sync() }
    else if (data.kind === 'ev') handlers.forEach(f => f(data.payload))
  }
  const post = (kind, extra) => bc?.postMessage({ kind, from: key, ...extra })
  return {
    track(meta) { mine = { ...meta, at: now() }; post('meta', { meta: mine }); clearInterval(beat); beat = setInterval(() => { post('meta', { meta: mine }); sync() }, 10e3); sync() },
    send(payload) { post('ev', { payload }) },
    onEvent(f) { handlers.add(f); return () => handlers.delete(f) },
    onSync(f) { syncs.add(f); f(list()); return () => syncs.delete(f) },
    inject(payload) { handlers.forEach(f => f(payload)) }, // a simulated teammate "sends" something
    list,
    leave() { clearInterval(beat); post('bye'); bc?.close() },
  }
}

function cloudChannel(name, key) {
  let ch = null, mine = null, ready = false
  const handlers = new Set(), syncs = new Set()
  let cur = []
  const sync = () => {
    const st = ch?.presenceState?.() || {}
    cur = Object.values(st).map(arr => arr[arr.length - 1]).filter(Boolean)
    syncs.forEach(f => f(cur))
  }
  client().then(c => {
    if (!c) return
    ch = c.channel(name, { config: { presence: { key }, broadcast: { self: false } } })
    ch.on('presence', { event: 'sync' }, sync)
    ch.on('broadcast', { event: 'e' }, ({ payload }) => handlers.forEach(f => f(payload)))
    ch.subscribe(status => { if (status === 'SUBSCRIBED') { ready = true; if (mine) ch.track(mine) } })
  })
  return {
    track(meta) { mine = { ...meta, at: Date.now() }; if (ready) ch.track(mine) },
    send(payload) { if (ready) ch.send({ type: 'broadcast', event: 'e', payload }) },
    onEvent(f) { handlers.add(f); return () => handlers.delete(f) },
    onSync(f) { syncs.add(f); f(cur); return () => syncs.delete(f) },
    inject() {},
    list: () => cur,
    leave() { try { ch?.untrack?.(); ch?.unsubscribe?.() } catch { /* closed */ } },
  }
}
const open = (name, key, opts) => (MODE === 'cloud' ? cloudChannel(name, key) : demoChannel(name, key, opts))

/* ---------------------------------------------------------------- team presence */
let team = null, me = null, people = [], ver = 0
const subs = new Set()
const bump = () => { ver++; subs.forEach(f => f()) }
export function useLive() {
  useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => ver)
  return { people, me, on: !!team }
}
/** Join the team channel after sign-in. Idempotent; call stopLive() on sign-out. */
export function startLive(profile, uid) {
  if (!uid || !profile) return
  if (team && me?.uid === uid) return
  stopLive()
  me = { uid, name: profile.name || '', role: profile.role || 'learner', hue: 'lime', team: profile.team || 'default' }
  // a learner should look "online" for this browser tab only; the "seen" stamp keeps the mentor's list honest
  team = open('hub:' + me.team, uid, { bots: BOTS })
  team.onSync(list => { people = list; bump() })
  team.onEvent(e => listeners.forEach(f => f(e)))
  team.track({ ...me, h: location.hash || '#home', label: null, room: null, away: document.visibilityState === 'hidden' })
  addEventListener('visibilitychange', vis)
  bump()
}
const vis = () => team && setWhere({ away: document.visibilityState === 'hidden' })
let last = {}
/** Tell the team where I am (page hash + readable label) or that I'm away. */
export function setWhere(patch) {
  if (!team || !me) return
  last = { ...last, ...patch }
  team.track({ ...me, h: location.hash || '#home', ...last })
}
export function stopLive() { if (team) { team.leave(); removeEventListener('visibilitychange', vis) } team = null; people = []; bump() }
const listeners = new Set()
/** Team-wide events: { t: 'cheer' | 'win' | 'msg', from, name, to?, text? } */
export function onTeam(f) { listeners.add(f); return () => listeners.delete(f) }
export function sendTeam(payload) { team?.send({ ...payload, from: me?.uid, name: me?.name }) }
export const myLive = () => me
export const BOT_IDS = BOTS.map(b => b.uid)

/* ---------------------------------------------------------------- rooms */
export const ROOMS = [
  { id: 'focus', ar: 'غرفة التركيز', en: 'Focus room', dAr: 'جلسات 25 دقيقة بصمت', dEn: 'Silent 25-minute sessions' },
  { id: 'week', ar: 'غرفة أسبوع الشبكات', en: 'Networks week room', dAr: 'نذاكر درس الأسبوع معًا', dEn: 'Study this week’s lessons together' },
  { id: 'quiz', ar: 'غرفة الاختبارات', en: 'Quiz room', dAr: 'تحديات ثنائية وأسئلة سريعة', dEn: '1-on-1 duels and quick questions' },
]
/** Live room state for a React view: members, messages, reactions, the shared timer, duels. */
export function useRoom(roomId, meta) {
  const [members, setMembers] = useState([])
  const [feed, setFeed] = useState([])           // chat + system lines
  const [floats, setFloats] = useState([])       // flying reactions
  const [timer, setTimer] = useState(null)       // { start, len, by }
  const [duel, setDuel] = useState(null)
  const [api, setApi] = useState(null)
  useEffect(() => {
    if (!roomId || !me) return
    const roomBots = MODE === 'demo' ? BOTS.map((b, i) => ({ ...b, status: i === 2 ? 'break' : 'focus', timer: null })) : []
    const ch = open(`hub:${me.team}:room:${roomId}`, me.uid, { bots: roomBots })
    const add = line => setFeed(f => [...f.slice(-40), { id: Math.random().toString(36).slice(2), at: Date.now(), ...line }])
    const fly = (text, name) => { const id = Math.random().toString(36).slice(2); setFloats(f => [...f, { id, text, name, x: 15 + Math.random() * 70 }]); setTimeout(() => setFloats(f => f.filter(x => x.id !== id)), 2800) }
    const offS = ch.onSync(list => {
      setMembers(list)
      // a late joiner adopts the newest running timer it can see
      const tm = list.map(m => m.timer).filter(t => t && t.start + t.len * 6e4 > Date.now()).sort((a, b) => b.start - a.start)[0]
      if (tm) setTimer(t => (!t || tm.start > t.start ? tm : t))
    })
    const offE = ch.onEvent(e => {
      if (e.t === 'chat') add({ kind: 'chat', from: e.from, name: e.name, hue: e.hue, text: e.text })
      if (e.t === 'react') fly(e.text, e.name)
      if (e.t === 'timer') { setTimer(e.timer); add({ kind: 'sys', text: e.timer ? { ar: `${pickName(e.name)} بدأ جلسة ${e.timer.len} دقيقة`, en: `${pickName(e.name, 'en')} started a ${e.timer.len}-min session` } : { ar: 'أُوقف المؤقّت', en: 'Timer stopped' } }) }
      if (e.t === 'duel') setDuel(d => (e.to === me.uid || e.from === me.uid ? { ...e.duel, from: e.from, fromName: e.name, to: e.to, ans: {}, state: e.from === me.uid ? 'sent' : 'invite' } : d))
      if (e.t === 'duelAccept') setDuel(d => (d && d.id === e.id ? { ...d, state: 'live', startAt: e.startAt } : d))
      if (e.t === 'duelAns') setDuel(d => (d && d.id === e.id ? { ...d, ans: { ...d.ans, [e.from]: { ...(d.ans[e.from] || {}), [e.i]: e.ok } } } : d))
    })
    const base = { ...me, ...meta, status: 'focus', timer: null }
    ch.track(base)
    const send = payload => { const full = { ...payload, from: me.uid, name: me.name, hue: me.hue }; ch.send(full); return full }
    const a = {
      chat: text => { const e = send({ t: 'chat', text }); add({ kind: 'chat', from: e.from, name: e.name, hue: e.hue, text, mine: true }); if (MODE === 'demo') botReply(ch, text) },
      react: text => { send({ t: 'react', text }); fly(text, me.name) },
      startTimer: len => { const tm = { start: Date.now(), len, by: me.uid }; send({ t: 'timer', timer: tm }); setTimer(tm); ch.track({ ...base, ...meta, timer: tm }) },
      stopTimer: () => { send({ t: 'timer', timer: null }); setTimer(null); ch.track({ ...base, ...meta, timer: null }) },
      status: s => ch.track({ ...base, ...meta, status: s }),
      duel: (to, duelObj) => { send({ t: 'duel', to, duel: duelObj }); setDuel({ ...duelObj, from: me.uid, fromName: me.name, to, ans: {}, state: 'sent' }); if (MODE === 'demo') botDuel(ch, to, duelObj, me.uid) },
      accept: d => { const startAt = Date.now() + 1500; send({ t: 'duelAccept', id: d.id, startAt }); setDuel(x => ({ ...x, state: 'live', startAt })) },
      answer: (d, i, ok) => { send({ t: 'duelAns', id: d.id, i, ok }); setDuel(x => (x ? { ...x, ans: { ...x.ans, [me.uid]: { ...(x.ans[me.uid] || {}), [i]: ok } } } : x)) },
      endDuel: () => setDuel(null),
    }
    setApi(a)
    let botTimer
    if (MODE === 'demo') { // simulated teammates clap now and then
      const words = [{ ar: 'استمر', en: 'Keep going' }, { ar: 'أحسنت', en: 'Nice' }, { ar: 'ركّز', en: 'Focus' }]
      botTimer = setInterval(() => { const b = BOTS[Math.floor(Math.random() * 2)]; ch.inject({ t: 'react', text: words[Math.floor(Math.random() * 3)], name: b.name, from: b.uid }) }, 22e3)
      setTimeout(() => ch.inject({ t: 'chat', from: BOTS[0].uid, name: BOTS[0].name, hue: 'sky', text: { ar: 'أهلًا! سأبدأ قسم العناوين الآن.', en: 'Hi! Starting the addressing section now.' } }), 1200)
    }
    return () => { offS(); offE(); clearInterval(botTimer); ch.leave(); setApi(null) }
  }, [roomId, me?.uid]) // eslint-disable-line react-hooks/exhaustive-deps
  return { members, feed, floats, timer, duel, api }
}
const pickName = (n, lang = 'ar') => (n && typeof n === 'object' ? n[lang] || n.ar : n || '')

function botReply(ch, text) {
  if (!/[?؟]/.test(text)) return
  setTimeout(() => ch.inject({ t: 'chat', from: BOTS[1].uid, name: BOTS[1].name, hue: 'amber', text: { ar: 'سؤال جيد. أظن الإجابة في درس 2.3، لنراجعه معًا.', en: 'Good question. I think lesson 2.3 covers it, let’s review it together.' } }), 2200)
}
function botDuel(ch, to, d, myUid) {
  if (!BOTS.some(b => b.uid === to)) return
  const b = BOTS.find(x => x.uid === to)
  const startAt = Date.now() + 2600
  setTimeout(() => ch.inject({ t: 'duelAccept', id: d.id, startAt, from: to, name: b.name }), 1100)
  d.qs.forEach((_, i) => setTimeout(() => ch.inject({ t: 'duelAns', id: d.id, i, ok: Math.random() < 0.65, from: to, name: b.name }), 2600 + 3200 * (i + 1) + Math.random() * 2500))
  void myUid
}

/** Demo mode only: a simulated teammate reacts to something I did (so the flow can be seen without a second person). */
export function simulate(payload, delay = 2000) {
  if (MODE !== 'demo' || !team) return
  const b = BOTS[0]
  setTimeout(() => listeners.forEach(f => f({ from: b.uid, name: b.name, to: me?.uid, ...payload })), delay)
}
