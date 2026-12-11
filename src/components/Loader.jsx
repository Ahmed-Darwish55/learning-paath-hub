import { useT } from '../lib/i18n.jsx'
import '../styles/loader.css'

/** In-app loading state in the splash language: a tiny rack → packet → terminal strip with a shimmer label. */
export default function Loader({ height = 220, label, className = '' }) {
  const { t } = useT()
  return <div className={'loader ' + className} style={{ minHeight: height }} role="status" aria-live="polite">
    <svg viewBox="0 0 220 70" fill="none" stroke-linecap="round" aria-hidden="true">
      <defs><path id="ldp" d="M58 36 C 90 36, 130 36, 162 36" /></defs>
      <path d="M58 36 C 90 36, 130 36, 162 36" stroke="var(--sb-row-line)" strokeWidth="1.5" strokeDasharray="4 6" />
      <path className="ld-draw" d="M58 36 C 90 36, 130 36, 162 36" stroke="var(--lime)" strokeWidth="2" strokeDasharray="110" strokeDashoffset="110" />
      <circle r="3.5" fill="var(--lime)"><animateMotion dur="1.4s" repeatCount="indefinite"><mpath href="#ldp" /></animateMotion></circle>
      <g transform="translate(18 14)"><rect width="40" height="44" rx="8" fill="var(--glass-solid-2)" stroke="var(--text-2)" strokeWidth="1.3" opacity=".9" />
        <g fill="var(--text-2)" opacity=".35"><rect x="7" y="8" width="16" height="4" rx="2" /><rect x="7" y="20" width="16" height="4" rx="2" /><rect x="7" y="32" width="16" height="4" rx="2" /></g>
        <g className="ld-led"><circle cx="31" cy="10" r="2.2" /><circle cx="31" cy="22" r="2.2" /><circle cx="31" cy="34" r="2.2" /></g></g>
      <g transform="translate(162 18)"><rect width="44" height="34" rx="6" fill="var(--glass-solid)" stroke="var(--text-2)" strokeWidth="1.3" opacity=".9" />
        <g className="ld-code" strokeWidth="2.5"><line x1="7" y1="10" x2="24" y2="10" stroke="var(--lime)" /><line x1="7" y1="18" x2="32" y2="18" stroke="var(--sky)" /><line x1="7" y1="26" x2="18" y2="26" stroke="var(--amber)" /></g>
        <rect className="ld-cur" x="21" y="23" width="5" height="5" fill="var(--lime)" /></g>
    </svg>
    <span className="ld-txt">{label || t('loading')}</span>
  </div>
}
