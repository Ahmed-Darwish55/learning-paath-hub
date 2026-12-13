#!/bin/sh
set -e
cd /opt/vm
rm -f rootfs.tar
(cd rootfs && tar -cf ../rootfs.tar *)
python3 fs2json.py --zstd --out ubuntu-fs.json rootfs.tar 2>&1 | grep -v Unsupported | tail -1
mkdir -p ubuntu-flat
python3 copy-to-sha256.py --zstd rootfs.tar ubuntu-flat 2>&1 | tail -1
ls ubuntu-flat | wc -l
