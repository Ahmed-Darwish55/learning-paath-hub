/* «وضع الأوتو سكرول» — the lesson page with a second way to study it.
 * The learner turns it on from the lesson page; the lesson then plays by itself, one idea at a time
 * (see Player.jsx). The mode stays on while they move from lesson to lesson and turns off when they
 * close it or leave the lessons. It is never remembered between visits. */
import { useEffect } from 'react'
import LessonView from '../views/LessonView.jsx'
import Player from './Player.jsx'
import { autoScroll, useAutoScroll } from './autoscroll.js'


export default function AutoLesson(props) {
  const active = useAutoScroll()
  useEffect(() => {
    if (!active) return
    const h = document.documentElement
    h.classList.add('as-on')
    return () => h.classList.remove('as-on')
  }, [active])
  // leaving the lessons (quiz, notes, home…) ends the mode; going to another lesson keeps it
  useEffect(() => () => { if (!String(location.hash).startsWith('#lesson-')) autoScroll.set(false) }, [])
  // while the mode is on only the player is drawn, so the heavy lesson page does not run underneath it
  if (active) return <Player {...props} onExit={() => { autoScroll.set(false); requestAnimationFrame(() => scrollTo({ top: 0 })) }} />
  return <LessonView {...props} />
}
