/* on/off switch of «وضع الأوتو سكرول», shared by the lesson page and the player. Kept in memory only. */
import { useSyncExternalStore } from 'react'

let on = false
const subs = new Set()
export const autoScroll = {
  get: () => on,
  set: v => { if (on !== !!v) { on = !!v; subs.forEach(f => f()) } },
  sub: f => { subs.add(f); return () => subs.delete(f) },
}
export const useAutoScroll = () => useSyncExternalStore(autoScroll.sub, autoScroll.get, autoScroll.get)
