import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reduce } from '../../lib/motion.js'

/** Fixed background: glows + slowly drifting blobs + grain. Mounted once by AppShell. */
export default function Stage() {
  const ref = useRef()
  useEffect(() => {
    if (reduce() || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.to('.blob.a', { xPercent: -8, yPercent: 10, duration: 26, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      gsap.to('.blob.b', { xPercent: 10, yPercent: -8, duration: 32, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      gsap.to('.blob.c', { xPercent: -6, yPercent: -6, scale: 1.12, duration: 22, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    }, ref)
    const vis = () => document.hidden ? ctx.pause?.() : ctx.resume?.()
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); ctx.revert() }
  }, [])
  return <div ref={ref} className="stage" aria-hidden><i className="blob a" /><i className="blob b" /><i className="blob c" /><i className="grain" /></div>
}
