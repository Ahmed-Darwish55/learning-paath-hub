/* Pictures inside notebook entries.
 * - The picture is shrunk in the browser (longest side 1600px, WebP) so a phone photo becomes ~150 KB.
 * - Kept on this device in IndexedDB, and in the account on the server, so it follows you to any device.
 * - The entry itself only stores the picture ids (entry.imgs = ['nimg-…']), so progress sync stays light. */
import { useEffect, useState } from 'react'
import { idbGet, idbPut, idbDel } from './courseStore.js'
import { saveImgCloud, loadImgCloud, deleteImgCloud } from './cloud.js'

export const MAX_IMGS = 6
const mem = new Map()

export async function shrink(file, max = 1600) {
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) throw new Error('not-image')
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k)
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h)
  let src = cv.toDataURL('image/webp', 0.82)
  if (!src.startsWith('data:image/webp')) src = cv.toDataURL('image/jpeg', 0.85) // Safari without WebP encoding
  return { src, w, h }
}

/** File → stored picture id. */
export async function addImage(file) {
  const { src, w, h } = await shrink(file)
  const id = 'nimg-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  const v = { src, w, h }
  mem.set(id, v); await idbPut('img:' + id, v)
  saveImgCloud(id, src).catch(() => {})
  return id
}
export async function getImage(id) {
  if (mem.has(id)) return mem.get(id)
  let v = await idbGet('img:' + id)
  if (!v) { const src = await loadImgCloud(id).catch(() => null); if (src) { v = { src }; idbPut('img:' + id, v) } }
  if (v) mem.set(id, v)
  return v || null
}
export function dropImage(id) { mem.delete(id); idbDel('img:' + id); deleteImgCloud(id).catch(() => {}) }

export function useImage(id) {
  const [v, setV] = useState(() => mem.get(id) || null)
  useEffect(() => { let on = true; if (!mem.has(id)) getImage(id).then(x => on && setV(x)); else setV(mem.get(id)); return () => { on = false } }, [id])
  return v
}

/** Image files from a paste / drop / file input. */
export const imageFiles = list => [...(list || [])].filter(f => f && /^image\//.test(f.type))
