import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useT } from '../lib/i18n.jsx'
import { Icon } from '../icons/index.jsx'
import { CopyBtn, Rich } from './ui.jsx'
import { reduce, whenVisible } from '../lib/motion.js'
import { ft, useFtAvailable } from '../lib/floatTerm.js'

/** Terminal window that "types" each command when scrolled into view. cmds: [{c, ar, en, out?, danger?}] */
export default function Terminal({ cmds = [], title = 'ahmed@testserv: ~', typing = true }) {
  const { p, t, lang } = useT()
  const box = useRef()
  const [shown, setShown] = useState(typing && !reduce() ? 0 : cmds.length)
  const [chars, setChars] = useState(0)
  useEffect(() => {
    if (!typing || reduce() || !box.current) return
    let started = false
    const fallback = setTimeout(() => { if (!started) setShown(cmds.length) }, 4000)
    const stop = whenVisible(box.current, () => {
      started = true; clearTimeout(fallback)
      let i = 0, j = 0, alive = true
      const tick = () => {
        if (!alive) return
        const c = cmds[i]; if (!c) return
        j++
        if (j <= c.c.length) { setShown(i); setChars(j); setTimeout(tick, 18 + Math.random() * 30) }
        else { i++; j = 0; setShown(i); setChars(0); setTimeout(tick, 260) }
      }
      tick()
      return () => { alive = false }
    }, 0.2)
    return () => { clearTimeout(fallback); stop && stop() }
  }, [cmds, typing])
  const all = cmds.map(x => x.c).join('\n')
  const canRun = useFtAvailable()
  return <div className="terminal" ref={box} dir="ltr">
    <div className="term-head"><i style={{ background: '#ff5f57' }} /><i style={{ background: '#febc2e' }} /><i style={{ background: '#28c840' }} /><span>{title}</span><span className="spacer" />
      <CopyBtn text={all} label={t('copy') + ' ' + p({ ar: 'الكل', en: 'all' })} /></div>
    <div className="term-body">
      {cmds.map((x, i) => {
        const full = i < shown, cur = i === shown
        if (!full && !cur) return null
        const text = full ? x.c : x.c.slice(0, chars)
        return <div key={i} className={'term-line' + (x.danger ? ' danger' : '')}>
          <span className="ps">{x.danger ? '!' : '$'}</span>
          <code className="cmd" tabIndex={0}>{text}{cur && <span className="term-cursor" />}</code>
          {full && <CopyBtn text={x.c} />}
          {full && canRun && !x.danger && <button type="button" className="term-run" onClick={() => ft.run(x.c)} title={p({ ar: 'شغّله في الـ Terminal العائم', en: 'Run it in the floating terminal' })} aria-label={p({ ar: 'شغّل الأمر في الـ Terminal', en: 'Run in terminal' })}><Icon name="play" size={12} /></button>}
          {full && (x.ar || x.en) && <span className="why" dir={lang === 'ar' ? 'rtl' : 'ltr'}><Icon name="chevron" size={12} className="ic-flip" /> <Rich text={p({ ar: x.ar, en: x.en })} /></span>}
          {full && x.out && <span className="out">{x.out}</span>}
        </div>
      })}
    </div>
  </div>
}
