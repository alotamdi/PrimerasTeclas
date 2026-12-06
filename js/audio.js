// Sintetizador sencillo con Web Audio: sin muestras, todo generado.

let ctx = null;
let master = null;
const held = new Map();
export const audio = { enabled: true };

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Hay que llamarlo desde un gesto del usuario (lo exige el navegador).
export const unlockAudio = () => { ensure(); };

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

function voice(midi, velocity) {
  const t = ctx.currentTime;
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(9000, freq(midi) * 6), t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq(midi) * 2), t + 1.2);
  const oscs = [['triangle', 1, 0.7], ['sine', 2, 0.22], ['sine', 3, 0.08]].map(([type, mult, level]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq(midi) * mult; g.gain.value = level;
    o.connect(g).connect(filter);
    o.start(t);
    return o;
  });
  filter.connect(gain).connect(master);
  const peak = 0.55 * velocity;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
  const stop = (when) => {
    gain.gain.cancelScheduledValues(when);
    gain.gain.setTargetAtTime(0.0001, when, 0.06);
    oscs.forEach((o) => o.stop(when + 0.4));
  };
  oscs.forEach((o) => o.stop(t + 3.6));
  return { stop };
}

export const synth = {
  down(midi, velocity = 0.8) {
    if (!audio.enabled || !ensure()) return;
    held.get(midi)?.stop(ctx.currentTime);
    held.set(midi, voice(midi, velocity));
  },
  up(midi) {
    if (!ctx) return;
    held.get(midi)?.stop(ctx.currentTime);
    held.delete(midi);
  },
  play(midi, seconds = 0.5, velocity = 0.7) {
    if (!audio.enabled || !ensure()) return;
    voice(midi, velocity).stop(ctx.currentTime + Math.max(0.12, seconds * 0.95));
  },
  click(accent = false) {
    if (!audio.enabled || !ensure()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square'; o.frequency.value = accent ? 1600 : 1100;
    g.gain.setValueAtTime(accent ? 0.16 : 0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.06);
  },
};
