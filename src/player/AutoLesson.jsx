/* «وضع التركيز» (Focus mode): the lesson played one idea at a time, read aloud if wanted, with the stops on the
 * progress line and each stop's question popping up in the flow (see Player.jsx).
 * It is turned on for every lesson from the look menu in the top bar (the 4th choice), or for one lesson from the
 * button on the lesson page. ✕ in the player returns to the full lesson page. */
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import LessonView from '../views/LessonView.jsx'
import Player from './Player.jsx'
import { focusMode, useFocusOn } from './focus.js'

export default function AutoLesson(props) {
  const active = useFocusOn(props.store)
  useEffect(() => {
    if (!active) return
    const h = document.documentElement
    h.classList.add('as-on')
    return () => h.classList.remove('as-on')
  }, [active])
  // leaving the lessons (quiz, notes, home…) drops the one-off choice; going to another lesson keeps it
  useEffect(() => () => { if (!String(location.hash).startsWith('#lesson-')) focusMode.set(null) }, [])
  // while the mode is on only the player is drawn, so the heavy lesson page does not run underneath it
  // drawn on <body>, above the app's tab bar and floating buttons (the page stage is its own layer and would trap it)
  if (active) return createPortal(<Player {...props} onExit={() => { focusMode.set(false); requestAnimationFrame(() => scrollTo({ top: 0 })) }} />, document.body)
  return <LessonView {...props} />
}
