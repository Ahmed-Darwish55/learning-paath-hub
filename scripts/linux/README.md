# Real Ubuntu machine (floating terminal, "حقيقي" mode)

The browser runs a real Ubuntu 22.04 (i386 userland, kernel 5.4 HWE) inside the
[v86](https://github.com/copy/v86) emulator. Files served from `public/linux/v1/`:

- `seabios.bin`, `vgabios.bin`: BIOS images from v86.
- `ubuntu-fs.json` + `flat/<sha256>.bin.zst`: the root filesystem, fetched lazily over 9p.
- `state.bin.zst`: a snapshot taken at the shell prompt (256 MB RAM), so the machine opens in ~1 s.

Machine: host `testserv`, user `ahmed` (password `ahmed`, passwordless sudo), no network.
Offline apt shelf at `/var/local-repo`: apache2, postgresql, git, python3, ufw, vim (+ deps).

## Rebuild (Linux host, root)
1. debootstrap `--arch=i386 --variant=minbase jammy rootfs` (main+universe), then configure
   (see `pack.sh` comments): kernel + modules from bionic-updates, initramfs with `COMPRESS=gzip`
   and 9p modules, serial-getty autologin, masked timers, journald `Storage=volatile`.
2. `pack.sh` → tar (no `./` prefix) → `fs2json.py --zstd` → `copy-to-sha256.py`.
3. `MEM=256 node boot.mjs` boots, drops caches at the prompt and writes `state.bin.zst`.
4. Copy everything into `public/linux/vN/` (new N for a new image; files are cached immutable).
