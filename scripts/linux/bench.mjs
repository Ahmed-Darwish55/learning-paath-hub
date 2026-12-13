import fs from 'node:fs'
import { V86 } from 'v86'
const emu = new V86({
  wasm_path: new URL('./node_modules/v86/build/v86.wasm', import.meta.url).pathname,
  bios: { url: '/opt/vm/bios/seabios.bin' }, vga_bios: { url: '/opt/vm/bios/vgabios.bin' },
  memory_size: 256 * 1024 * 1024, vga_memory_size: 2 * 1024 * 1024,
  filesystem: { basefs: '/opt/vm/ubuntu-fs.json', baseurl: '/opt/vm/ubuntu-flat/' },
  initial_state: { url: '/opt/vm/state.bin' }, autostart: true, disable_keyboard: true, disable_mouse: true,
})
let out = '', t0
emu.add_listener('emulator-loaded', () => { setTimeout(() => { t0 = Date.now(); emu.serial0_send(process.argv[2] + '; echo DONE-$?\n') }, 500) })
emu.add_listener('serial0-output-byte', b => { out += String.fromCharCode(b); if (/DONE-\d/.test(out.slice(-12)) && !/echo DONE/.test(out.slice(-12))) { console.log(out.slice(-600)); console.log('[took', ((Date.now() - t0) / 1000).toFixed(1), 's]'); process.exit(0) } })
setTimeout(() => { console.log(out.slice(-800)); console.log('[timeout]'); process.exit(1) }, 600000)
