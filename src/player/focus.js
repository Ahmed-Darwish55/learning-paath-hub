/* «وضع التركيز» (Focus mode) switch, shared by the look menu, the lesson page and the player.
 * Two layers:
 *  - store.state.focus: the learner chose Focus mode in the look menu, so every lesson opens as the player. Remembered.
 *  - this in-memory override: «open the full page» / ✕ inside the player shows the normal page for now (false),
 *    or the lesson-page button opens the player once (true). Cleared when the learner leaves the lessons. */
import { useSyncExternalStore } from 'react'

let over = null
const subs = new Set()
export const focusMode = {
  get: () => over,
  set: v => { const n = v == null ? null : !!v; if (over !== n) { over = n; subs.forEach(f => f()) } },
  sub: f => { subs.add(f); return () => subs.delete(f) },
}
const useOverride = () => useSyncExternalStore(focusMode.sub, focusMode.get, focusMode.get)
/** is the player showing for lessons right now */
export const useFocusOn = store => { const o = useOverride(); return o ?? !!store.state.focus }
