// Sound: tiny WebAudio synth, no audio files. A soft click for a
// stone hit, a brush swish while sweeping, a chime when an end is
// scored. Sound starts only after the first user gesture.

let audioCtx = null;
let sweepNode = null;

export function ensureAudio() {
  if (audioCtx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
}

function tone(freq, dur, type, gain) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  osc.connect(g).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + dur);
}

/** Short knock when two stones collide; harder hit, louder knock. */
export function playClick(strength) {
  tone(180 + strength * 120, 0.08, 'triangle', Math.min(0.25, 0.05 + strength * 0.2));
}

/** A soft whoosh when a stone is thrown. */
export function playThrow() {
  tone(320, 0.18, 'sine', 0.12);
}

/** Rising chime when an end is scored. */
export function playScore() {
  tone(523, 0.15, 'sine', 0.15);
  setTimeout(() => tone(659, 0.15, 'sine', 0.15), 120);
  setTimeout(() => tone(784, 0.3, 'sine', 0.15), 240);
}

/** Start the brushing noise while the player sweeps; stop it after. */
export function startSweepSound() {
  if (!audioCtx || sweepNode) return;
  const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.5, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.15;
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1200;
  const g = audioCtx.createGain();
  g.gain.value = 0.5;
  src.connect(filter).connect(g).connect(audioCtx.destination);
  src.start();
  sweepNode = { src, g };
}

export function stopSweepSound() {
  if (!sweepNode) return;
  try { sweepNode.src.stop(); } catch { /* already stopped */ }
  sweepNode = null;
}
