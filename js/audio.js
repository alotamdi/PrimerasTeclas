// Sintetizador con Web Audio: sin muestras, todo generado.
// Piano por suma de armónicos con golpe de macillo, algo de sala y una batería sencilla.

let ctx = null;
let master = null;
let wet = null;
let noise = null;
const held = new Map();
export const audio = { enabled: true };

function impulse(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
  }
  return buf;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    // Sala: una reverberación corta le quita el sonido "de pitido".
    const room = ctx.createConvolver();
    room.buffer = impulse(1.3);
    wet = ctx.createGain();
    wet.gain.value = 0.16;
    wet.connect(room).connect(comp);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Hay que llamarlo desde un gesto del usuario (lo exige el navegador).
export const unlockAudio = () => { ensure(); };

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Armónicos de una cuerda de piano: cada uno un poco más agudo de lo exacto y más débil.
const PARTIALS = [[1, 1], [2, 0.5], [3, 0.3], [4, 0.16], [5, 0.1], [6, 0.05]];

function voice(midi, velocity) {
  const t = ctx.currentTime;
  const f = freq(midi);
  const out = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 0.6;
  // Cuanto más fuerte se toca, más brillante; el brillo se apaga antes que el sonido.
  filter.frequency.setValueAtTime(Math.min(11000, f * (3 + 7 * velocity)), t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(350, f * 1.6), t + 1.4);
  const oscs = [];
  for (const [mult, level] of PARTIALS) {
    const pf = f * mult * (1 + 0.0004 * mult * mult);
    if (pf > 9000) break;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = pf;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(level * 0.25, t + 2.2 / mult);   // los agudos mueren antes
    o.connect(g).connect(filter);
    o.start(t);
    oscs.push(o);
  }
  // Segunda cuerda ligeramente desafinada: da cuerpo.
  const twin = ctx.createOscillator();
  const twinGain = ctx.createGain();
  twin.type = 'triangle'; twin.frequency.value = f * 1.0025; twinGain.gain.value = 0.35;
  twin.connect(twinGain).connect(filter); twin.start(t); oscs.push(twin);
  // Golpe del macillo
  const thump = ctx.createBufferSource();
  const thumpGain = ctx.createGain();
  const thumpFilter = ctx.createBiquadFilter();
  thump.buffer = noise; thumpFilter.type = 'bandpass'; thumpFilter.frequency.value = Math.min(4000, f * 3);
  thumpGain.gain.setValueAtTime(0.25 * velocity, t);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  thump.connect(thumpFilter).connect(thumpGain).connect(out);
  thump.start(t); thump.stop(t + 0.05);

  filter.connect(out);
  out.connect(master); out.connect(wet);
  const sustain = Math.max(1.6, 5.5 - (midi - 36) * 0.06);   // las graves duran más
  const peak = 0.32 * (0.35 + 0.65 * velocity);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(peak, t + 0.006);
  out.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.25);
  out.gain.exponentialRampToValueAtTime(0.0001, t + sustain);
  oscs.forEach((o) => o.stop(t + sustain + 0.1));
  const stop = (when) => {
    out.gain.cancelScheduledValues(when);
    out.gain.setTargetAtTime(0.0001, when, 0.07);
    oscs.forEach((o) => { try { o.stop(when + 0.5); } catch { /* ya parado */ } });
  };
  return { stop };
}

function burst(t, { type = 'highpass', hz, level, decay }) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = noise; filter.type = type; filter.frequency.value = hz;
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(filter).connect(g).connect(master);
  src.start(t); src.stop(t + decay + 0.02);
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
  // Batería suave para los ejercicios con acompañamiento.
  drum(kind) {
    if (!audio.enabled || !ensure()) return;
    const t = ctx.currentTime;
    if (kind === 'kick') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.2);
    } else if (kind === 'snare') {
      burst(t, { type: 'bandpass', hz: 1800, level: 0.16, decay: 0.12 });
    } else {
      burst(t, { hz: 7000, level: 0.06, decay: 0.04 });
    }
  },
};
