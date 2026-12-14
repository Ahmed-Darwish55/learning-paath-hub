/* A real Ubuntu 22.04 (32-bit) running inside the browser with the v86 emulator.
   - The machine image lives at /linux/ (built by scripts/linux/, downloaded at build time by scripts/fetch-linux.mjs):
     seabios.bin, vgabios.bin, ubuntu-fs.json, flat/ (files, fetched only when Linux opens them), state.bin.zst.
   - state.bin.zst is the machine already booted and signed in as ahmed, so it opens in seconds instead of a full boot.
   - One machine per tab. It survives page changes inside the hub; "new machine" restores the saved state again.
   - No internet inside: apt installs from a local package shelf baked into the image. */
import wasmUrl from 'v86/build/v86.wasm?url'
import { seedFs } from './practiceFiles.js'

const BASE = (import.meta.env.VITE_LINUX_BASE || '/linux/v1/').replace(/\/?$/, '/')
const MEM = 256 * 1024 * 1024

let emu = null, booting = null, ready = false
const subs = { out: new Set(), status: new Set() }
let status = { phase: 'idle', progress: 0 } // idle | loading | ready | error

function setStatus(s) { status = { ...status, ...s }; subs.status.forEach(f => f(status)) }
export const linuxStatus = () => status
export function onStatus(f) { subs.status.add(f); f(status); return () => subs.status.delete(f) }
export function onOutput(f) { subs.out.add(f); return () => subs.out.delete(f) }

/** Is the image deployed on this site? (local dev without the image falls back to the simulated terminal) */
export async function linuxAvailable() {
  try { const r = await fetch(BASE + 'ubuntu-fs.json', { method: 'HEAD' }); return r.ok && !/text\/html/.test(r.headers.get('content-type') || '') } catch { return false }
}

export function startLinux() {
  if (ready) return Promise.resolve(emu)
  if (booting) return booting
  setStatus({ phase: 'loading', progress: 0, error: null })
  booting = (async () => {
    const { V86 } = await import('v86')
    const e = new V86({
      wasm_path: wasmUrl,
      bios: { url: BASE + 'seabios.bin' }, vga_bios: { url: BASE + 'vgabios.bin' },
      memory_size: MEM, vga_memory_size: 2 * 1024 * 1024,
      filesystem: { basefs: BASE + 'ubuntu-fs.json', baseurl: BASE + 'flat/' },
      initial_state: { url: BASE + 'state.bin.zst' },
      autostart: true, disable_keyboard: true, disable_mouse: true, disable_speaker: true,
    })
    e.add_listener('download-progress', ev => {
      if (/state/.test(ev.file_name || '') && ev.total) setStatus({ progress: Math.min(0.97, ev.loaded / ev.total) })
    })
    // bytes arrive one by one; batch them per tick so UTF-8 (tree lines, nano borders) decodes correctly
    let buf = [], queued = false
    const flush = () => { queued = false; const a = Uint8Array.from(buf); buf = []; subs.out.forEach(f => f(a)) }
    e.add_listener('serial0-output-byte', b => { buf.push(b); if (!queued) { queued = true; queueMicrotask(flush) } })
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('timeout')), 180000)
      const ok = () => { clearTimeout(t); res() }; e.add_listener('emulator-loaded', ok); e.add_listener('emulator-ready', ok)
    })
    seedFs(e.fs9p) // syslog, auth.log and the lessons' practice files (see practiceFiles.js)
    emu = e; ready = true
    setStatus({ phase: 'ready', progress: 1 })
    return e
  })().catch(err => { booting = null; setStatus({ phase: 'error', error: String(err?.message || err) }); throw err })
  return booting
}

/** Hold the machine still while the window animates: the emulator shares the page's thread, so a running CPU
    steals frames from the genie. Returns a function that lets it run again (calls can overlap). */
let holds = 0
export function holdLinux() {
  if (!emu || !ready || !emu.is_running()) return () => {}
  holds++; emu.stop()
  let done = false
  return () => { if (done) return; done = true; if (--holds === 0 && emu) emu.run() }
}

export function send(text) { if (emu && ready) emu.serial0_send(text) }

/** Fresh machine: reload the saved state (everything typed or installed is gone). */
export async function resetLinux() {
  if (!emu) return startLinux()
  setStatus({ phase: 'loading', progress: 0.5 })
  const r = await fetch(BASE + 'state.bin.zst')
  const buf = await r.arrayBuffer()
  await emu.restore_state(buf)
  seedFs(emu.fs9p) // restoring the state also restored the disk, so add them again
  setStatus({ phase: 'ready', progress: 1 })
}

