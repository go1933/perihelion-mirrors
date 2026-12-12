// Tiny WebAudio chimes, synthesized in code — no audio files, no network.
let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type, gainValue) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(gainValue, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function playSound(name, muted) {
  if (muted) return;
  if (name === 'step') tone(220, 0, 0.06, 'sine', 0.03);
  if (name === 'bump') tone(110, 0, 0.1, 'square', 0.04);
  if (name === 'rotate') {
    tone(660, 0, 0.12, 'triangle', 0.08);
    tone(990, 0.07, 0.14, 'triangle', 0.06);
  }
  if (name === 'chart') {
    tone(880, 0, 0.14, 'sine', 0.09);
    tone(1320, 0.09, 0.2, 'sine', 0.07);
  }
  if (name === 'receiver') {
    tone(1046, 0, 0.25, 'sine', 0.1);
    tone(1568, 0.1, 0.3, 'sine', 0.08);
  }
  if (name === 'gate') {
    tone(392, 0, 0.3, 'triangle', 0.1);
    tone(523, 0.14, 0.3, 'triangle', 0.1);
    tone(784, 0.28, 0.45, 'triangle', 0.1);
  }
  if (name === 'win') {
    [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, i * 0.14, 0.5, 'triangle', 0.1));
  }
}
