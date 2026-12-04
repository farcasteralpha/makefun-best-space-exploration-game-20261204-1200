// VELA DRIFT — sound: a tiny WebAudio synth, no audio files.
// Every sound is an oscillator shaped in code: thrust hum, scan blips,
// discovery chimes, impact thuds, and a quiet ambient pad. M mutes.

export function createAudio() {
  return { ctx: null, muted: false, padNodes: null, thrustNodes: null };
}

function ensureContext(audio) {
  if (!audio.ctx) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
    } catch (err) {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

export function unlockAudio(audio) {
  ensureContext(audio);
  startAmbientPad(audio);
}

function startAmbientPad(audio) {
  const ctx = audio.ctx;
  if (!ctx || audio.padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  gain.connect(ctx.destination);
  const oscA = ctx.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 55;
  const oscB = ctx.createOscillator();
  oscB.type = 'sine';
  oscB.frequency.value = 82.5;
  oscA.connect(gain);
  oscB.connect(gain);
  oscA.start();
  oscB.start();
  audio.padNodes = { gain, oscA, oscB };
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.padNodes) audio.padNodes.gain.gain.value = muted ? 0 : 0.035;
  if (muted) setThrustSound(audio, false);
}

function blip(audio, freq, duration, type, volume, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playScanBlip(audio) {
  blip(audio, 880, 0.09, 'sine', 0.07, 1320);
}

export function playDiscovery(audio) {
  blip(audio, 523, 0.16, 'sine', 0.14);
  setTimeout(() => blip(audio, 659, 0.16, 'sine', 0.14), 110);
  setTimeout(() => blip(audio, 784, 0.28, 'sine', 0.16), 220);
}

export function playImpact(audio) {
  blip(audio, 120, 0.22, 'sawtooth', 0.2, 55);
}

export function playPickup(audio) {
  blip(audio, 660, 0.1, 'triangle', 0.12, 990);
}

export function playClick(audio) {
  blip(audio, 440, 0.06, 'square', 0.05);
}

export function setThrustSound(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (on && !audio.thrustNodes) {
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 68;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    audio.thrustNodes = { gain, osc };
  } else if (!on && audio.thrustNodes) {
    try { audio.thrustNodes.osc.stop(); } catch (err) { /* already stopped */ }
    audio.thrustNodes.gain.disconnect();
    audio.thrustNodes = null;
  }
}
