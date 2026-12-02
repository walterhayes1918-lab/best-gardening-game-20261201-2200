// audio.js — tiny WebAudio bleeps, no external files. Mute with M.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.08, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  plant() { tone(520, 0.09, 'triangle', 0.07, 700); },
  water() { tone(900, 0.16, 'sine', 0.05, 420); },
  harvest() { tone(660, 0.1, 'triangle', 0.09, 880); setTimeout(() => tone(990, 0.14, 'triangle', 0.08, 1320), 70); },
  coin() { tone(1180, 0.12, 'sine', 0.07, 1560); },
  buy() { tone(440, 0.08, 'square', 0.04, 660); },
  hoe() { tone(220, 0.08, 'sawtooth', 0.05, 140); },
  spray() { tone(1400, 0.12, 'sine', 0.04, 900); },
  error() { tone(160, 0.16, 'square', 0.05, 110); },
  pest() { tone(300, 0.2, 'sawtooth', 0.06, 180); },
  day() { tone(523, 0.12, 'triangle', 0.07); setTimeout(() => tone(784, 0.18, 'triangle', 0.07), 110); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.08), i * 120)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 140)); },
};
