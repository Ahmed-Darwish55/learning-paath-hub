#!/bin/sh
# Builds public/learning-hub-importer.zip from extension/ (the Chrome extension users install with "Load unpacked").
set -e
cd "$(dirname "$0")/.."
rm -f public/learning-hub-importer.zip
(cd extension && zip -qr -X ../public/learning-hub-importer.zip . -x '.*')
echo "packed public/learning-hub-importer.zip"
