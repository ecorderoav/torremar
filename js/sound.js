// Small synthesised sound set: wooden move clicks, capture, check, correct/wrong chimes, lesson fanfare.
let ctx = null, muted = false;
try { muted = localStorage.getItem('torremar.mute') === '1'; } catch (e) { }
function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('torremar.mute', m ? '1' : '0'); } catch (e) { } }
function tone(freq, t0, dur, type = 'sine', vol = 0.18, slide) {
  const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime + t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + t0 + dur);
  g.gain.setValueAtTime(0.0001, a.currentTime + t0); g.gain.exponentialRampToValueAtTime(vol, a.currentTime + t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
  o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
}
function knock(t0, f, vol, len) {
  const a = ac(); if (!a) return; const n = a.sampleRate * len | 0, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2.2; g.gain.value = vol;
  src.connect(bp).connect(g).connect(a.destination); src.start(a.currentTime + t0);
}
export function play(name) {
  if (muted) return;
  switch (name) {
    case 'move': knock(0, 1100, 2.2, 0.09); tone(190, 0, 0.06, 'sine', 0.08); break;
    case 'capture': knock(0, 1500, 2.6, 0.08); knock(0.045, 900, 2.2, 0.1); break;
    case 'check': knock(0, 1300, 2, 0.08); tone(660, 0.02, 0.18, 'triangle', 0.08); break;
    case 'castle': knock(0, 1100, 2, 0.08); knock(0.11, 1000, 2, 0.08); break;
    case 'promote': tone(523, 0, 0.12, 'triangle', 0.12); tone(784, 0.08, 0.2, 'triangle', 0.12); break;
    case 'tap': tone(880, 0, 0.05, 'sine', 0.06); break;
    case 'star': tone(1047, 0, 0.09, 'triangle', 0.1); tone(1568, 0.06, 0.14, 'triangle', 0.08); break;
    case 'right': tone(784, 0, 0.12, 'triangle', 0.16); tone(1175, 0.1, 0.22, 'triangle', 0.16); break;
    case 'wrong': tone(220, 0, 0.18, 'square', 0.06, 160); tone(165, 0.12, 0.25, 'square', 0.05, 120); break;
    case 'done': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.13)); break;
    case 'lose': [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.1)); break;
    case 'start': tone(392, 0, 0.12, 'triangle', 0.1); tone(523, 0.1, 0.18, 'triangle', 0.1); break;
  }
}
