import fs from 'node:fs'
import { V86 } from 'v86'
const MEM = +(process.env.MEM || 384)
const t0 = Date.now()
const emu = new V86({
  wasm_path: new URL('./node_modules/v86/build/v86.wasm', import.meta.url).pathname,
  bios: { url: '/opt/vm/bios/seabios.bin' }, vga_bios: { url: '/opt/vm/bios/vgabios.bin' },
  memory_size: MEM * 1024 * 1024, vga_memory_size: 2 * 1024 * 1024,
  filesystem: { basefs: '/opt/vm/ubuntu-fs.json', baseurl: '/opt/vm/ubuntu-flat/' },
  bzimage_initrd_from_filesystem: true,
  cmdline: 'rw root=host9p rootfstype=9p rootflags=trans=virtio,version=9p2000.L,cache=loose console=ttyS0 tsc=reliable mitigations=off random.trust_cpu=on nowatchdog quiet loglevel=3 init_on_free=1',
  autostart: true, disable_keyboard: true, disable_mouse: true,
})
let out = '', sent = false, done = false
emu.add_listener('serial0-output-byte', b => {
  const c = String.fromCharCode(b); out += c; process.stdout.write(c)
  const plain = () => out.replace(/\x1b\][^\x07]*\x07/g, '').replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '')
  if (!sent && c === ' ' && /ahmed@testserv:~\$ $/.test(plain())) {
    sent = true
    console.error(`\n[prompt after ${((Date.now() - t0) / 1000).toFixed(1)}s]`)
    setTimeout(() => emu.serial0_send('sudo sync; echo 3 | sudo tee /proc/sys/vm/drop_caches >/dev/null; history -c; clear; echo -n READY; echo -TO-SAVE\n'), 1500)
  } else if (sent && !done && c === ' ' && /READY-TO-SAVE[\s\S]*\$ $/.test(plain())) {
    done = true
    setTimeout(async () => {
      const fsst = emu.v86.cpu.devices?.virtio_9p?.fs; if (fsst) { const d = Object.values(fsst.inodedata); console.error('[9p written files', d.length, (d.reduce((a, b) => a + b.byteLength, 0) / 1e6).toFixed(1), 'MB]') }
      const st = await emu.save_state()
      fs.writeFileSync('/opt/vm/state.bin', Buffer.from(st))
      console.error(`[state ${(st.byteLength / 1e6).toFixed(1)} MB after ${((Date.now() - t0) / 1000).toFixed(1)}s]`)
      emu.destroy(); process.exit(0)
    }, 2500)
  }
})
setTimeout(() => { console.error('\n[timeout]'); process.exit(1) }, 900000)
