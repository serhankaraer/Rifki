// Basit sesler (Web Audio ile üretilir; ses dosyası yok). Tarayıcı, ses için kullanıcı dokunuşu bekler: unlock() ilk dokunuşta çağrılır.
const KEY = 'rifki.sound';
let ctx = null;
let enabled = true;
try { enabled = localStorage.getItem(KEY) !== '0'; } catch { /* özel pencere */ }

export function soundEnabled() { return enabled; }
export function setSoundEnabled(v) {
  enabled = !!v;
  try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch { /* */ }
}

export function unlock() {
  if (!ctx) {
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return;
    try { ctx = new AC(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

let noiseBuf = null;
function noise() {
  if (noiseBuf || !ctx) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.4);
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function ready() { return enabled && ctx && ctx.state === 'running'; }

function burst({ at = 0, dur = 0.06, freq = 1800, freqEnd = null, q = 0.9, gain = 0.25, type = 'bandpass' }) {
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noise();
  const f = ctx.createBiquadFilter();
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(ctx.destination);
  src.start(t0, Math.random() * 0.2, dur + 0.02);
}

function tone({ at = 0, dur = 0.12, freq = 660, gain = 0.07, type = 'sine' }) {
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  o.type = type; o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

export const sfx = {
  /** Kart masaya düştü. */
  card() { if (!ready()) return; burst({ dur: 0.07, freq: 2200, freqEnd: 900, gain: 0.3 }); tone({ dur: 0.06, freq: 150, gain: 0.08 }); },
  /** El toplandı. */
  sweep() { if (!ready()) return; burst({ dur: 0.22, freq: 500, freqEnd: 2600, q: 0.7, gain: 0.16, type: 'bandpass' }); },
  /** Sıra sende. */
  turn() { if (!ready()) return; tone({ dur: 0.1, freq: 660, gain: 0.05 }); tone({ at: 0.1, dur: 0.14, freq: 880, gain: 0.05 }); },
  /** Eller dağıtıldı. */
  deal() { if (!ready()) return; for (let i = 0; i < 6; i++) burst({ at: i * 0.07, dur: 0.05, freq: 2600 - i * 120, q: 1.1, gain: 0.14 }); },
};
