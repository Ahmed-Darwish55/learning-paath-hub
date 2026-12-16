/* Course covers, drawn (not photos): every course gets its own pair of colours and an abstract composition around
 * its subject icon, so a shelf of courses reads like a shelf of albums. The same two colours tint the light behind
 * the player while that course is playing. */
import { Icon } from '../icons/index.jsx'

const PAIRS = [
  ['#ff8a3d', '#ff3d77'], // ember
  ['#7b5cff', '#ff5ca8'], // orchid
  ['#00c2a8', '#2f6bff'], // lagoon
  ['#b6f03c', '#14b88a'], // lime
  ['#3d4bff', '#22d3ee'], // indigo
  ['#ffb020', '#f2445c'], // sunset
  ['#4be3b5', '#7c5cff'], // aurora
  ['#5ac8fa', '#5856d6'], // sky
]
const FIX = { linux: 0 }
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
export function tones(id) {
  const i = FIX[id] ?? hash(id) % PAIRS.length
  return PAIRS[i]
}
export const toneVars = id => { const [a, b] = tones(id); return { '--ca': a, '--cb': b } }

/** variant: 0..3 composition, picked from the id so neighbours on a shelf differ */
export default function Cover({ c, size, className = '', playing = false, round = 22 }) {
  const id = c?.id || 'x', [a, b] = tones(id), v = hash(id + 'v') % 4, gid = 'cg' + hash(id)
  return <span className={'pl-cover ' + className + (playing ? ' is-playing' : '')} style={{ ...(size ? { width: size, height: size } : null), '--ca': a, '--cb': b, '--cr': round + 'px' }} aria-hidden>
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gid + 'g'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <radialGradient id={gid + 'r'} cx=".3" cy=".25" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${gid}g)`} />
      {v === 0 && <g fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.5">{[30, 52, 74, 96, 118, 140].map(r => <circle key={r} cx="150" cy="150" r={r} />)}</g>}
      {v === 1 && <g fill="#fff" fillOpacity=".14">{[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={-20 + i * 38} y={120 - i * 22} width="30" height="200" rx="15" transform={`rotate(-20 ${i * 38} 120)`} />)}</g>}
      {v === 2 && <g fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1.5">{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d={`M-10 ${40 + i * 20} Q 60 ${10 + i * 20} 100 ${45 + i * 20} T 210 ${30 + i * 20}`} />)}</g>}
      {v === 3 && <g fill="#fff">{Array.from({ length: 49 }, (_, i) => <circle key={i} cx={20 + (i % 7) * 27} cy={20 + Math.floor(i / 7) * 27} r={1.2 + ((i * 7) % 5) * 0.7} fillOpacity={0.12 + ((i * 3) % 5) * 0.06} />)}</g>}
      <circle cx="38" cy="40" r="70" fill={`url(#${gid}r)`} />
    </svg>
    <span className="pl-cover-ic"><Icon name={c?.icon || 'courses'} size={44} accent="none" /></span>
    {playing && <span className="pl-eq" aria-hidden><i /><i /><i /><i /></span>}
  </span>
}
