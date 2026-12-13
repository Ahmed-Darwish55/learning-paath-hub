/* ==========================================================================
   sfx — tiny WebAudio sound kit, synthesised (no audio files).
   Voices were matched to the two reference reels Ahmed sent (frequency analysis):
   - key:      soft key tick (noise ~200/420 Hz) + a faint 1.34 kHz blip
   - clink:    glassy ping 2.48 / 3.26 / 4.5 kHz partials (dots falling off the field)
   - thud:     low 240 Hz knock (dot lands)
   - check:    rising tone 600 → 760 Hz (≈0.4 s) while "Checking…"
   - latch:    heavy mechanical clunk 220 Hz + 60 Hz sub, 0.5 s decay (shackle pops)
   - chime:    E5 (660) + B5 (988) bell, ~1.2 s decay (unlocked)
   - ping:     short 2.5 / 3.3 kHz UI tick
   - whoosh:   low swell 60–220 Hz (card sinks away)
   Silent when the user turned sound off (localStorage learningHub.sound = "off") or before any user gesture.
   ========================================================================== */
let ctx = null, master = null
const KEY = 'learningHub.sound'
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
export const setSound = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* ignore */ } }

function ac() {
  if (!soundOn()) return null
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return null
    ctx = new C(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
let noiseBuf = null
function noise(c) {
  if (noiseBuf) return noiseBuf
  noiseBuf = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate)
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return noiseBuf
}
function tone(c, { f, f2, t = 0, dur = 0.2, gain = 0.2, type = 'sine', attack = 0.004 }) {
  const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur)
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05)
}
function hiss(c, { t = 0, dur = 0.05, gain = 0.15, freq = 400, q = 1.2, type = 'bandpass', sweep }) {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime + t
  s.buffer = noise(c); f.type = type; f.frequency.setValueAtTime(freq, t0); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t0 + dur); f.Q.value = q
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.05)
}

export const sfx = {
  key() { const c = ac(); if (!c) return; hiss(c, { dur: 0.035, gain: 0.16, freq: 300 + Math.random() * 160, q: 0.9 }); tone(c, { f: 1340 + Math.random() * 200, dur: 0.05, gain: 0.025 }) },
  back() { const c = ac(); if (!c) return; hiss(c, { dur: 0.04, gain: 0.14, freq: 220, q: 0.8 }) },
  clink(i = 0) { const c = ac(); if (!c) return; const k = 1 + (i % 3) * 0.04; tone(c, { f: 2481 * k, dur: 0.14, gain: 0.05 }); tone(c, { f: 3261 * k, dur: 0.1, gain: 0.035 }); tone(c, { f: 4502 * k, dur: 0.06, gain: 0.02 }) },
  thud() { const c = ac(); if (!c) return; tone(c, { f: 380, f2: 220, dur: 0.16, gain: 0.18 }); hiss(c, { dur: 0.08, gain: 0.1, freq: 240, q: 0.7, type: 'lowpass' }) },
  check() { const c = ac(); if (!c) return; tone(c, { f: 600, f2: 760, dur: 0.42, gain: 0.06, attack: 0.05 }) },
  latch() { const c = ac(); if (!c) return; hiss(c, { dur: 0.09, gain: 0.32, freq: 340, q: 0.6, type: 'lowpass' }); tone(c, { f: 220, f2: 200, dur: 0.5, gain: 0.22 }); tone(c, { f: 60, dur: 0.45, gain: 0.25 }) },
  chime() { const c = ac(); if (!c) return; tone(c, { f: 659.3, dur: 1.3, gain: 0.12, attack: 0.01 }); tone(c, { f: 987.8, t: 0.12, dur: 1.2, gain: 0.1, attack: 0.01 }); tone(c, { f: 1975, t: 0.12, dur: 0.5, gain: 0.015 }) },
  ping() { const c = ac(); if (!c) return; tone(c, { f: 2481, dur: 0.09, gain: 0.045 }); tone(c, { f: 3261, t: 0.05, dur: 0.08, gain: 0.03 }) },
  whoosh() { const c = ac(); if (!c) return; hiss(c, { dur: 0.55, gain: 0.22, freq: 220, sweep: 60, q: 0.5, type: 'lowpass' }); tone(c, { f: 60, dur: 0.5, gain: 0.18, attack: 0.03 }) },
  // the key: lifts off the button (airy swish), slides into the keyhole (metal scrape), turns (two detent clicks)
  lift() { const c = ac(); if (!c) return; hiss(c, { dur: 0.5, gain: 0.08, freq: 900, sweep: 2600, q: 0.7 }); tone(c, { f: 1975, t: 0.05, dur: 0.25, gain: 0.012 }) },
  insert() { const c = ac(); if (!c) return; hiss(c, { dur: 0.22, gain: 0.14, freq: 3200, sweep: 1500, q: 2.5 }); [0, 0.06, 0.12].forEach((t, i) => tone(c, { f: 2900 - i * 260, t, dur: 0.04, gain: 0.03 })); tone(c, { f: 420, t: 0.2, dur: 0.12, gain: 0.08 }) },
  turn() { const c = ac(); if (!c) return; [0, 0.11].forEach((t, i) => { hiss(c, { t, dur: 0.03, gain: 0.22, freq: 1800 - i * 400, q: 3 }); tone(c, { f: 1100 - i * 180, t, dur: 0.05, gain: 0.05 }) }) },
  rattle() { const c = ac(); if (!c) return; [0, 0.07, 0.15].forEach((t, i) => hiss(c, { t, dur: 0.05, gain: 0.12 - i * 0.03, freq: 1900, q: 4 })) },
}
