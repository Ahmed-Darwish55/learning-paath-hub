/* "Tidy your library" card at the top of the courses page (only when there is something to do):
 * one row for duplicates (hold to delete them, the best copy of each stays) and one for courses still in English
 * (translate them all to Arabic; English stays available with the language switch). */
import { useState } from 'react'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton } from './liquid/Liquid.jsx'
import { toast } from './ui.jsx'
import { findDuplicates, removeCourse, englishCourses } from '../lib/library.js'
import { translateAll, useImport } from '../lib/importer.js'

export default function LibraryCare({ store }) {
  const { p } = useT()
  const imp = useImport()
  const [run, setRun] = useState(null) // { i, n } while translating
  const dups = findDuplicates(store.state.custom, store.state.done)
  const drop = dups.flatMap(g => g.drop)
  const dropIds = new Set(drop.map(c => c.id))
  const en = englishCourses(store.state.custom).filter(c => !dropIds.has(c.id))
  if (!drop.length && !en.length) return null
  const title = c => p(c.title) || c.id
  const cleanUp = () => { drop.forEach(c => removeCourse(store, c)); toast(p({ ar: `حُذف ${drop.length} من المقررات المكررة`, en: `Removed ${drop.length} duplicate courses` })) }
  const arabize = async () => {
    const n = await translateAll(en.map(c => c.id), (i, total) => setRun(i < total ? { i, n: total } : null))
    setRun(null)
    toast(n ? p({ ar: `عُرِّب ${n} من المقررات`, en: `${n} courses translated` }) : p({ ar: 'تعذّرت الترجمة الآن. تحتاج إلى Chrome حديث أو مفتاح الذكاء الاصطناعي.', en: 'Translation is not available right now (needs recent Chrome or the AI key).' }))
  }
  return <section className="libcare glass">
    <header className="libcare-h"><span className="libcare-ic"><Icon name="sparkle" size={20} /></span>
      <span className="stack" style={{ gap: 2 }}><b>{p({ ar: 'رتّب مكتبتك', en: 'Tidy your library' })}</b><small className="muted">{p({ ar: 'خطوتان تجعلان كل مقرراتك نظيفة وبالعربية', en: 'Two steps to a clean, Arabic library' })}</small></span></header>
    {drop.length > 0 && <div className="libcare-row">
      <div className="libcare-t"><b>{p({ ar: `${drop.length} مقرر مكرر`, en: `${drop.length} duplicate courses` })}</b>
        <ul>{dups.map(g => <li key={g.keep.id}><Icon name="check" size={13} /><span dir="auto">{p({ ar: 'نُبقي: ', en: 'Keep: ' })}<b>{title(g.keep)}</b></span><small className="muted">{p({ ar: `ونحذف ${g.drop.length} نسخة`, en: `and remove ${g.drop.length} copy` })}</small></li>)}</ul></div>
      <LiquidButton size="sm" color="danger" icon="close" hold={900} label={p({ ar: 'اضغط مطوّلًا للحذف', en: 'Hold to remove' })} onAction={cleanUp} />
    </div>}
    {en.length > 0 && <div className="libcare-row">
      <div className="libcare-t"><b>{p({ ar: `${en.length} مقرر ما زال بالإنجليزية`, en: `${en.length} courses still in English` })}</b>
        <small className="muted">{p({ ar: 'تُترجم الدروس إلى العربية الفصحى، ويبقى النص الإنجليزي متاحًا من زر اللغة.', en: 'Lessons are translated to Arabic; English stays one switch away.' })}</small>
        {run && <div className="libcare-prog"><i style={{ width: Math.round(((run.i + (imp.trJob?.total ? imp.trJob.done / imp.trJob.total : 0)) / run.n) * 100) + '%' }} /><small className="num">{run.i + 1} / {run.n}{imp.trJob?.total ? ` · ${imp.trJob.done}/${imp.trJob.total}` : ''}</small></div>}</div>
      <LiquidButton size="sm" color="lime" icon="lang" label={run ? p({ ar: 'جارٍ التعريب…', en: 'Translating…' }) : p({ ar: 'عرّب الكل', en: 'Translate all' })} onAction={arabize} disabled={!!run || !!imp.trJob} />
    </div>}
  </section>
}
