import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'

/** A link that leads nowhere: say so, and offer the two ways back (home, courses) instead of silently showing the home page. */
export default function NotFound() {
  const { p } = useT()
  return <div className="view nf">
    <svg className="nf-art" viewBox="0 0 320 170" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="nf-o" d="M20 140h280" />
      <path className="nf-o" d="M60 140V70l40-30 40 30v70M180 140V56l50-26 50 26v84" />
      <path className="nf-l" d="M100 140v-34h0M230 140v-40" strokeDasharray="4 7" />
      <circle className="nf-l" cx="160" cy="92" r="22" />
      <path className="nf-l" d="M176 108l22 22" />
      <path className="nf-o" d="M152 86l16 12M168 86l-16 12" />
    </svg>
    <h1 className="h1">{p({ ar: 'هذه الصفحة غير موجودة', en: 'This page does not exist' })}</h1>
    <p>{p({ ar: 'ربما تغيّر الرابط أو كُتب بشكل غير صحيح. اختر إلى أين تريد الذهاب:', en: 'The link may have changed or been mistyped. Pick where to go:' })}</p>
    <div className="row">
      <a className="btn lime" href="#home"><Icon name="home" size={16} />{p({ ar: 'الرئيسية', en: 'Home' })}</a>
      <a className="btn ghost" href="#courses"><Icon name="courses" size={16} />{p({ ar: 'الكورسات', en: 'Courses' })}</a>
    </div>
  </div>
}
