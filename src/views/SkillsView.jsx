import { useMemo } from 'react'
import { useT, pick } from '../lib/i18n.jsx'
import { Reveal } from '../components/ui.jsx'
import { Icon } from '../icons/index.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import Chart, { useChartTheme } from '../components/Chart.jsx'
import Loader from '../components/Loader.jsx'
import { alpha } from '../lib/charts.js'
import { skillsOf, comingSkills, weakest, strongest } from '../lib/skills.js'
import { useLabs } from './LabView.jsx'
import { useGisLabs } from './GisView.jsx'

export const LEVEL = {
  strong: { cls: 'ok', ar: 'قوية', en: 'Strong' },
  mid: { cls: 'info', ar: 'متوسط', en: 'Getting there' },
  weak: { cls: 'bad', ar: 'ضعيفة', en: 'Weak' },
  none: { cls: '', ar: 'لم تبدأ بعد', en: 'Not started' },
}
const NEXT = {
  lesson: { icon: 'lesson', ar: 'تابع الدروس', en: 'Continue lessons' },
  quiz: { icon: 'quiz', ar: 'حُلّ الأسئلة', en: 'Take the quiz' },
  lab: { icon: 'terminal', ar: 'افتح الـ Lab', en: 'Open the lab' },
  gis: { icon: 'map', ar: 'افتح GIS Lab', en: 'Open GIS lab' },
}

export function skillRadar(skills, { tokens, lang }) {
  const ind = skills.map(s => ({ name: pick(s.title, lang), max: 100 }))
  while (ind.length < 3) ind.push({ name: ' ', max: 100 })
  const vals = skills.map(s => s.score); while (vals.length < 3) vals.push(0)
  return {
    tooltip: { trigger: 'item', formatter: () => skills.map(s => `${pick(s.title, lang)}: <b>${s.score}%</b>`).join('<br/>') },
    radar: { indicator: ind, radius: '60%', center: ['50%', '52%'], splitNumber: 4, shape: 'polygon',
      axisName: { color: tokens.text2, fontSize: 11, fontFamily: tokens.font, width: 104, overflow: 'break' },
      splitLine: { lineStyle: { color: tokens.line } }, splitArea: { areaStyle: { color: [alpha(tokens.text, 0.02), 'transparent'] } }, axisLine: { lineStyle: { color: tokens.line } } },
    series: [{ type: 'radar', symbol: 'circle', symbolSize: 8, data: [{ value: vals, name: 'skills' }],
      lineStyle: { color: tokens.accent, width: 2 }, itemStyle: { color: tokens.accent, borderColor: tokens.theme === 'dark' ? tokens.text : '#fff', borderWidth: 2 }, areaStyle: { color: alpha(tokens.accent, 0.2) } }],
  }
}

/** Hook used by this view and by the team dashboard. */
export function useSkillLabs() { const labs = useLabs(), gis = useGisLabs(); return labs && gis ? { labs, gis } : null }

export default function SkillsView({ data, store }) {
  const { p, lang } = useT()
  const tokens = useChartTheme()
  const src = useSkillLabs()
  const skills = useMemo(() => (src ? skillsOf(data, store.state, src.labs, src.gis) : []), [data, store.state, src])
  if (!src) return <Loader label="Skills" />
  const weak = weakest(skills), top = strongest(skills), coming = comingSkills(data)
  const avg = skills.length ? Math.round(skills.reduce((a, s) => a + s.score, 0) / skills.length) : 0
  return <Reveal className="view">
    <FeatureHero art="review" icon="dashboard" eyebrow={p({ ar: 'خريطة المهارات', en: 'Skills map' })} title={p({ ar: 'فيمَ أنت قوي، وعلامَ تحتاج إلى العمل', en: 'Where you are strong, and what needs work' })}
      lead={p({ ar: 'تُحسب كل مهارة من الدروس التي أنهيتها، ونتائج الأسئلة، والـ Lab.', en: 'Each skill is scored from finished lessons, quiz results and the lab.' })} badge={avg + '%'}>
      {weak?.next && <LiquidButton color="lime" icon="play" label={p({ ar: 'اعمل على أضعف مهارة', en: 'Work on the weakest skill' })} href={weak.next.href} />}
    </FeatureHero>
    <div className="sk-grid">
      <div className="card sk-radar">
        <Chart option={skillRadar(skills, { tokens, lang })} height={360} ariaLabel="skills radar" />
        <div className="sk-callouts">
          {top && <span className="sk-call ok"><Icon name="trophy" size={18} /><span><small>{p({ ar: 'أقوى مهارة', en: 'Strongest' })}</small><b>{p(top.title)}</b></span><b className="num">{top.score}%</b></span>}
          {weak && <span className="sk-call bad"><Icon name="flag" size={18} /><span><small>{p({ ar: 'تحتاج إلى عمل', en: 'Needs work' })}</small><b>{p(weak.title)}</b></span><b className="num">{weak.score}%</b></span>}
        </div>
      </div>
      <div className="sk-list">
        {skills.map((s, i) => { const L = LEVEL[s.level], nx = s.next && NEXT[s.next.kind]; return <div key={s.id} className={'card sk-row lvl-' + s.level} style={{ '--i': i }}>
          <div className="sk-top"><span className="stack" style={{ gap: 0, minWidth: 0 }}><b>{p(s.title)}</b><small className="muted">{p(s.course)}</small></span><span className={'chip sm ' + L.cls}>{p(L)}</span></div>
          <div className="sk-meter" role="img" aria-label={s.score + '%'}><i style={{ '--v': s.score / 100 }} /><b className="num">{s.score}%</b></div>
          <div className="sk-parts">
            {s.parts.lessons != null && <span><Icon name="lesson" size={14} />{p({ ar: 'الدروس', en: 'Lessons' })}<b className="num">{Math.round(s.parts.lessons * 100)}%</b></span>}
            {s.parts.quiz != null && <span><Icon name="quiz" size={14} />{p({ ar: 'الأسئلة', en: 'Quiz' })}<b className="num">{Math.round(s.parts.quiz * 100)}%</b></span>}
            {s.parts.lab != null && <span><Icon name="terminal" size={14} />Lab<b className="num">{Math.round(s.parts.lab * 100)}%</b></span>}
            {nx && <a className="chip sm sk-next" href={s.next.href}><Icon name={nx.icon} size={13} />{p(nx)}</a>}
          </div>
        </div> })}
      </div>
    </div>
    {coming.length > 0 && <div className="card sk-coming">
      <b>{p({ ar: 'مهارات قادمة مع بقية الكورسات', en: 'Skills coming with the next courses' })}</b>
      <div className="sk-chips">{coming.map((c, i) => <span key={i} className="chip sm"><Icon name="lock" size={12} />{p(c)}</span>)}</div>
    </div>}
  </Reveal>
}
