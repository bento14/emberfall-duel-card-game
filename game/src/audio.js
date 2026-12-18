// audio.js — tiny WebAudio synth: card snaps, clash booms, win/loss stingers.
// No audio files, no network; starts only after a user gesture.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  pick()  { tone(660, 0.09, "triangle", 0.08, 880); },
  play()  { tone(220, 0.14, "triangle", 0.14, 440); tone(1180, 0.07, "sine", 0.05, null, 0.05); },
  foe()   { tone(196, 0.16, "sawtooth", 0.05, 147); },
  clash() { tone(90, 0.4, "sine", 0.28, 45); tone(1400, 0.12, "square", 0.04, 700); },
  hurt()  { tone(320, 0.25, "sawtooth", 0.1, 110); },
  heal()  { tone(523, 0.18, "sine", 0.1); tone(784, 0.22, "sine", 0.1, null, 0.1); },
  sigil() { tone(880, 0.16, "triangle", 0.12, 1320); tone(1760, 0.2, "sine", 0.07, null, 0.07); },
  momentum() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.22, "triangle", 0.12, null, i * 0.09)); },
  win()   { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.14, null, i * 0.13)); },
  loss()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, null, i * 0.16)); },
};
