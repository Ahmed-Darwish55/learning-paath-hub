# Learning Hub · Udemy Importer (Chrome extension)

Imports **your own** Udemy courses into the Learning Hub automatically.

- Reads the curriculum and each lecture's English captions with your signed-in Udemy session, inside your browser.
- Streams them to the hub page (no file download). The hub writes one lesson per lecture while the rest is still being read.
- Never sees or stores your Udemy password. Captions are cached in the extension (`chrome.storage.local`) so a resume is instant.

## Install (Load unpacked)
1. Download `learning-hub-importer.zip` from Course Studio (or `public/learning-hub-importer.zip`) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. **Load unpacked** → pick the unzipped folder.

## Pieces
- `bg.js` service worker: Udemy API calls (direct fetch, or inside a Udemy tab when Chrome does not send the cookies), caption → text with `[m:ss]` markers, job/cancel/resume, opens the hub.
- `bridge.js` on the hub origins: `window.postMessage` ⇄ extension port. Page → extension: `ready, status, courses, import, cancel, login`. Extension → page: `present, hello, status, courses, start, meta, lecture, done, error, cancelled, asleep`.
- `udemy.js` on udemy.com: floating "send to the hub" pill on course pages with live progress.
- `popup.*`: status + shortcuts.

After changing anything here run `npm run ext` to rebuild the zip.
