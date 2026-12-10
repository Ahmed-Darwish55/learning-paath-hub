import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { reduce } from '../../lib/motion.js'

/** Fixed background: glows + slowly drifting blobs + grain. Mounted once by AppShell. */
export default function Stage() {
  const ref = useRef()
  useEffect(() => {
    if (reduce() || !ref.current) return
    const ctx = gsap.context(() => {
      gsap.to('.blob.a', { xPercent: -14, yPercent: 16, scale: 1.1, duration: 22, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      gsap.to('.blob.b', { xPercent: 22, yPercent: -14, duration: 28, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      gsap.to('.blob.d', { yPercent: 28, xPercent: 10, scale: 1.15, duration: 17, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      gsap.to('.blob.c', { xPercent: 18, yPercent: -12, scale: 1.18, duration: 19, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    }, ref)
    const vis = () => document.hidden ? ctx.pause?.() : ctx.resume?.()
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); ctx.revert() }
  }, [])
  return <div ref={ref} className="stage" aria-hidden><i className="blob a" /><i className="blob b" /><i className="blob c" /><i className="blob d" /><i className="grain" /></div>
}
