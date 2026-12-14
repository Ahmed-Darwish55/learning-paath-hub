/* Hero illustrations for the new feature pages. Flat-isometric line art in the hub palette (tokens.css),
 * drawn on a 320×220 box so they sit inside FeatureHero. Small parts float (class "fl") or blink ("bl"). */
const S = { stroke: 'var(--illu-edge)', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' }
const Shadow = ({ cx = 160, cy = 200, rx = 110 }) => <ellipse cx={cx} cy={cy} rx={rx} ry={10} fill="var(--illu-shadow)" opacity=".55" />

export function LabArt() {
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    {/* server tower */}
    <g {...S}><path d="M222 60l44 22v96l-44-22z" fill="var(--illu-body-2)" /><path d="M222 60l40-20 44 22-40 20z" fill="var(--illu-body)" /><path d="M266 82l40-20v96l-40 20z" fill="var(--illu-body)" />
      {[0, 1, 2, 3].map(i => <g key={i}><path d={`M272 ${96 + i * 18}l28-14`} /><circle className="bl" cx={276} cy={104 + i * 18} r="2.2" fill={i === 1 ? 'var(--illu-led-on)' : 'var(--illu-led-ok)'} stroke="none" style={{ animationDelay: i * 0.4 + 's' }} /></g>)}</g>
    {/* terminal window */}
    <g className="fl" style={{ '--d': '0s' }}>
      <rect x="28" y="40" width="190" height="128" rx="14" fill="var(--illu-slot)" {...S} />
      <path d="M28 54a14 14 0 0 1 14-14h162a14 14 0 0 1 14 14v6H28z" fill="var(--illu-body-2)" {...S} />
      <circle cx="44" cy="50" r="3.5" fill="#ff5f57" /><circle cx="56" cy="50" r="3.5" fill="#febc2e" /><circle cx="68" cy="50" r="3.5" fill="#28c840" />
      <g fontFamily="var(--mono)" fontSize="11" direction="ltr">
        <text x="42" y="82" fill="var(--gold-hi)">$</text><text x="54" y="82" fill="#e9efec">mkdir -p projects/geo</text>
        <text x="42" y="102" fill="var(--gold-hi)">$</text><text x="54" y="102" fill="#e9efec">chmod 600 config.env</text>
        <text x="42" y="122" fill="var(--gold-hi)">$</text><text x="54" y="122" fill="#e9efec">sudo apt install apache2</text>
        <text x="42" y="146" fill="var(--gold-hi)">$</text><rect className="bl" x="54" y="137" width="8" height="12" fill="var(--gold-hi)" />
      </g>
    </g>
    {/* check badges */}
    <g className="fl" style={{ '--d': '.6s' }}><circle cx="226" cy="40" r="17" fill="var(--lime)" {...S} /><path d="M218 40l6 6 10-11" fill="none" stroke="#1c2a26" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>
    <g className="fl" style={{ '--d': '1.2s' }}><rect x="12" y="150" width="70" height="30" rx="15" fill="var(--glass-bg-strong)" {...S} /><text x="47" y="170" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--accent)" fontFamily="var(--mono)">6/6 ✓</text></g>
  </svg>
}

export function TeamArt() {
  const P = [[70, 120, 'var(--sky)'], [130, 92, 'var(--lime)'], [195, 104, 'var(--violet)'], [250, 132, 'var(--amber)']]
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    <path d="M40 176 C 110 140, 200 200, 290 150" fill="none" stroke="var(--accent-line)" strokeWidth="2" strokeDasharray="5 6" />
    {P.map(([x, y, c], i) => <g key={i} className="fl" style={{ '--d': i * 0.35 + 's' }}>
      <circle cx={x} cy={y} r="30" fill="none" stroke="var(--line)" strokeWidth="5" />
      <circle cx={x} cy={y} r="30" fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${[150, 120, 90, 40][i]} 200`} transform={`rotate(-90 ${x} ${y})`} />
      <circle cx={x} cy={y - 6} r="8" fill="var(--illu-body)" {...S} /><path d={`M${x - 13} ${y + 16}c2-10 24-10 26 0`} fill="var(--illu-body)" {...S} />
    </g>)}
    <g className="fl" style={{ '--d': '.9s' }}><rect x="112" y="22" width="96" height="40" rx="12" fill="var(--glass-bg-strong)" {...S} />
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x={124 + i * 15} y={50 - [10, 18, 14, 22, 16][i]} width="9" height={[10, 18, 14, 22, 16][i]} rx="2" fill={i === 3 ? 'var(--lime)' : 'var(--accent-fill)'} />)}</g>
    <g className="fl" style={{ '--d': '1.4s' }}><circle cx="278" cy="58" r="16" fill="var(--red)" opacity=".9" /><text x="278" y="63" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">!</text></g>
  </svg>
}

export function StudioArt() {
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    <g className="fl" style={{ '--d': '0s' }}><rect x="20" y="62" width="96" height="66" rx="12" fill="var(--illu-slot)" {...S} /><path d="M58 82v26l22-13z" fill="var(--gold-hi)" />
      {[0, 1, 2].map(i => <rect key={i} x={30} y={140 + i * 10} width={[80, 60, 70][i]} height="5" rx="2.5" fill="var(--line-strong)" />)}</g>
    <path d="M124 96h40" stroke="var(--accent-line)" strokeWidth="3" strokeDasharray="4 6" strokeLinecap="round" />
    <g className="fl" style={{ '--d': '.4s' }}><circle cx="184" cy="96" r="22" fill="var(--lime)" {...S} /><path d="M184 82l3.5 9.5 9.5 3.5-9.5 3.5-3.5 9.5-3.5-9.5-9.5-3.5 9.5-3.5z" fill="#1c2a26" /></g>
    <path d="M208 96h18" stroke="var(--accent-line)" strokeWidth="3" strokeDasharray="4 6" strokeLinecap="round" />
    {[0, 1, 2].map(i => <g key={i} transform={`translate(${232 + i * 10} ${40 + i * 34})`}><g className="fl" style={{ '--d': 0.8 + i * 0.3 + 's' }}>
      <rect width="72" height="50" rx="10" fill="var(--glass-bg-strong)" {...S} />
      <rect x="10" y="10" width="34" height="6" rx="3" fill={['var(--accent-fill)', 'var(--sky)', 'var(--violet)'][i]} />
      <rect x="10" y="22" width="52" height="4" rx="2" fill="var(--line-strong)" /><rect x="10" y="31" width="44" height="4" rx="2" fill="var(--line-strong)" />
    </g></g>)}
  </svg>
}

export function BuddyArt() {
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    <g className="fl" style={{ '--d': '0s' }}><rect x="104" y="70" width="112" height="96" rx="34" fill="var(--illu-body)" {...S} />
      <rect x="120" y="92" width="80" height="44" rx="20" fill="var(--illu-slot)" {...S} />
      <circle className="bl" cx="144" cy="114" r="6" fill="var(--lime)" /><circle className="bl" cx="176" cy="114" r="6" fill="var(--lime)" style={{ animationDelay: '.15s' }} />
      <path d="M160 70V54" {...S} /><circle cx="160" cy="50" r="6" fill="var(--gold-hi)" {...S} /></g>
    <g className="fl" style={{ '--d': '.5s' }}><path d="M22 60h76a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12H48l-12 10v-10h-14a12 12 0 0 1-12-12V72a12 12 0 0 1 12-12z" fill="var(--glass-bg-strong)" {...S} />
      <text x="56" y="86" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--accent)">كيف حالك؟</text></g>
    <g className="fl" style={{ '--d': '1s' }}><path d="M226 120h76a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12h-14v10l-12-10h-50a12 12 0 0 1-12-12v-18a12 12 0 0 1 12-12z" fill="var(--lime)" {...S} />
      <text x="264" y="146" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1c2a26" fontFamily="var(--mono)">chmod 600</text></g>
  </svg>
}

export function ReviewArt() {
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    {[2, 1, 0].map(i => <g key={i} transform={`rotate(${(i - 1) * 7} 160 110)`}><g className="fl" style={{ '--d': i * 0.3 + 's' }}>
      <rect x={92 + i * 6} y={42 + i * 6} width="136" height="96" rx="16" fill={i === 0 ? 'var(--glass-bg-strong)' : 'var(--illu-body-2)'} {...S} />
      {i === 0 && <><text x="160" y="88" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--accent)" fontFamily="var(--mono)">sudo</text><rect x="122" y="104" width="76" height="6" rx="3" fill="var(--line-strong)" /></>}
    </g></g>)}
    <g className="fl" style={{ '--d': '1s' }}><circle cx="262" cy="160" r="22" fill="var(--lime)" {...S} /><text x="262" y="166" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1c2a26">5'</text></g>
    <g className="fl" style={{ '--d': '1.3s' }}><circle cx="60" cy="150" r="18" fill="var(--amber)" {...S} /><path d="M60 140v10l6 4" fill="none" stroke="#1c2a26" strokeWidth="2.5" strokeLinecap="round" /></g>
  </svg>
}

export function CertArt() {
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    <g className="fl" style={{ '--d': '0s' }}><rect x="50" y="36" width="220" height="140" rx="14" fill="var(--glass-bg-strong)" {...S} /><rect x="62" y="48" width="196" height="116" rx="8" fill="none" stroke="var(--gold-line)" strokeWidth="2" strokeDasharray="4 4" />
      <rect x="110" y="70" width="100" height="8" rx="4" fill="var(--accent-fill)" /><rect x="96" y="90" width="128" height="5" rx="2.5" fill="var(--line-strong)" /><rect x="116" y="102" width="88" height="5" rx="2.5" fill="var(--line-strong)" /></g>
    <g className="fl" style={{ '--d': '.5s' }}><path d="M226 150l-10 40 14-8 10 12 4-42z" fill="var(--red)" {...S} /><path d="M246 150l10 40-14-8-10 12-4-42z" fill="var(--red)" {...S} />
      <circle cx="236" cy="146" r="24" fill="var(--gold-hi)" {...S} /><path d="M226 146l7 7 13-14" fill="none" stroke="#1c2a26" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>
  </svg>
}

/** "Fix the server": a broken server (red beacon), the terminal with the real error, and Darwish's visor watching. */
export function FixArt() {
  return <svg viewBox="0 0 320 220" className="fx-art" aria-hidden>
    <Shadow />
    <g {...S}><path d="M222 64l44 22v92l-44-22z" fill="var(--illu-body-2)" /><path d="M222 64l40-20 44 22-40 20z" fill="var(--illu-body)" /><path d="M266 86l40-20v92l-40 20z" fill="var(--illu-body)" />
      {[0, 1, 2].map(i => <g key={i}><path d={`M272 ${102 + i * 20}l28-14`} /><circle className="bl" cx={276} cy={110 + i * 20} r="2.4" fill={i === 0 ? 'var(--bad)' : 'var(--illu-led-ok)'} stroke="none" style={{ animationDelay: i * 0.3 + 's' }} /></g>)}</g>
    {/* warning beacon on the server */}
    <g className="fl" style={{ '--d': '.3s' }}><path d="M262 30l14 24h-28z" fill="var(--bad)" {...S} /><path d="M262 38v8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><circle cx="262" cy="50" r="1.4" fill="#fff" /></g>
    {/* terminal with the real error, then the fix */}
    <g className="fl" style={{ '--d': '0s' }}>
      <rect x="24" y="48" width="196" height="124" rx="14" fill="var(--illu-slot)" {...S} />
      <path d="M24 62a14 14 0 0 1 14-14h168a14 14 0 0 1 14 14v6H24z" fill="var(--illu-body-2)" {...S} />
      <circle cx="40" cy="58" r="3.5" fill="#ff5f57" /><circle cx="52" cy="58" r="3.5" fill="#febc2e" /><circle cx="64" cy="58" r="3.5" fill="#28c840" />
      <g fontFamily="var(--mono)" fontSize="10.5" direction="ltr">
        <text x="38" y="90" fill="var(--gold-hi)">$</text><text x="50" y="90" fill="#e9efec">curl localhost</text>
        <text x="38" y="108" fill="#ff8a80">curl: (7) Connection refused</text>
        <text x="38" y="130" fill="var(--gold-hi)">$</text><text x="50" y="130" fill="#e9efec">sudo systemctl start apache2</text>
        <text x="38" y="154" fill="var(--gold-hi)">$</text><rect className="bl" x="50" y="145" width="8" height="12" fill="var(--gold-hi)" />
      </g>
    </g>
    {/* Darwish's visor, watching */}
    <g className="fl" style={{ '--d': '.8s' }}><rect x="150" y="16" width="62" height="34" rx="17" fill="#f4f6f5" {...S} /><rect x="157" y="22" width="48" height="22" rx="11" fill="#141b18" /><ellipse className="bl" cx="172" cy="33" rx="4" ry="5.5" fill="var(--lime)" /><ellipse className="bl" cx="190" cy="33" rx="4" ry="5.5" fill="var(--lime)" /></g>
    <g className="fl" style={{ '--d': '1.3s' }}><circle cx="228" cy="186" r="16" fill="var(--lime)" {...S} /><path d="M220 186l6 6 10-11" fill="none" stroke="#1c2a26" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>
  </svg>
}

export const ART = { fix: FixArt, lab: LabArt, team: TeamArt, studio: StudioArt, buddy: BuddyArt, review: ReviewArt, cert: CertArt }
