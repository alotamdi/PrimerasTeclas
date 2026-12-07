// Motor de práctica. No toca el DOM: el reloj se inyecta con tick(dtMs).
import { momentsOf } from './notation.js';

export const PERFECT_S = 0.18;
export const GOOD_S = 0.35;

export function starsFor(score) {
  return score >= 0.93 ? 3 : score >= 0.8 ? 2 : score >= 0.6 ? 1 : 0;
}

export class Session {
  // mode: 'wait' (espera la nota), 'tempo' (a tempo), 'listen' (escuchar)
  // hands: manos que toca la persona; las demás las acompaña la app.
  constructor(piece, { mode = 'wait', hands = piece.hands, tempoScale = 1, synth = null,
    metronome = true, drums = false, onFinish = () => {} } = {}) {
    Object.assign(this, { piece, mode, synth, metronome, onFinish });
    this.hands = mode === 'listen' ? [] : hands.filter((h) => piece.hands.includes(h));
    this.bps = (piece.bpm * tempoScale) / 60;
    this.countIn = mode === 'wait' ? 0 : piece.beatsPerBar;
    this.beat = -this.countIn;
    this.state = {};            // id -> 'pending' | 'hit' | 'good' | 'miss'
    this.active = piece.notes.filter((n) => this.hands.includes(n.hand));
    this.backing = [...piece.notes.filter((n) => !this.hands.includes(n.hand)), ...(piece.bg || [])].sort((a, b) => a.t - b.t);
    this.moments = momentsOf(piece, this.hands);
    this.drums = drums && this.backing.length > 0;   // batería suave cuando la app acompaña
    this.idx = 0;               // momento actual (modo esperar)
    this.got = new Set();
    this.flawed = false;
    this.clean = 0;
    this.wrong = 0;
    this.lastWrong = null;
    this.backIdx = 0;
    this.lastClick = -Infinity;
    this.running = false;
    this.finished = false;
    for (const n of piece.notes) this.state[n.id] = 'pending';
  }

  start() { this.running = true; }
  pause() { this.running = false; }

  get current() { return this.mode === 'wait' ? this.moments[this.idx] || null : null; }

  // Notas que hay que tocar ahora (para iluminar el teclado).
  targets() {
    if (this.finished) return [];
    if (this.mode === 'wait') return this.current ? this.current.notes.filter((n) => !this.got.has(n.midi)) : [];
    if (this.mode === 'listen') return [];
    const next = this.active.find((n) => this.state[n.id] === 'pending');
    if (!next) return [];
    return this.active.filter((n) => this.state[n.id] === 'pending' && Math.abs(n.t - next.t) < 1e-6);
  }

  tick(dtMs) {
    if (!this.running || this.finished) return;
    if (this.mode === 'wait') {
      const target = this.current ? this.current.t : this.piece.total;
      this.beat += (target - this.beat) * Math.min(1, dtMs / 90);
      return;
    }
    this.beat += (dtMs / 1000) * this.bps;
    const [num, den] = this.piece.time;
    const pulse = Math.floor((this.beat + 1e-6) / (4 / den));
    if (pulse > this.lastClick && this.beat < this.piece.total) {
      this.lastClick = pulse;
      const pos = ((pulse % num) + num) % num;
      // En la cuenta de entrada siempre suena el clic; después, la batería si hay acompañamiento.
      if (this.drums && this.beat >= -1e-6 && this.synth?.drum) this.synth.drum(pos === 0 ? 'kick' : num === 4 && pos === 2 ? 'snare' : 'hat');
      else if (this.metronome || this.drums) this.synth?.click(pos === 0);
    }
    while (this.backIdx < this.backing.length && this.backing[this.backIdx].t <= this.beat) {
      const n = this.backing[this.backIdx++];
      this.synth?.play(n.midi, n.d / this.bps, 0.55);
      this.state[n.id] = 'hit';
    }
    for (const n of this.active) {
      if (this.state[n.id] === 'pending' && (this.beat - n.t) / this.bps > GOOD_S) this.state[n.id] = 'miss';
    }
    if (this.beat >= this.piece.total + 0.75) this.finish();
  }

  noteOn(midi) {
    if (!this.running || this.finished || this.mode === 'listen') return null;
    if (this.mode === 'wait') return this.waitNoteOn(midi);
    let best = null;
    for (const n of this.active) {
      if (this.state[n.id] !== 'pending' || n.midi !== midi) continue;
      const off = Math.abs(n.t - this.beat) / this.bps;
      if (off <= GOOD_S && (!best || off < best.off)) best = { n, off };
    }
    if (!best) { this.wrong++; this.lastWrong = midi; return 'wrong'; }
    this.state[best.n.id] = best.off <= PERFECT_S ? 'hit' : 'good';
    return this.state[best.n.id];
  }

  waitNoteOn(midi) {
    const m = this.current;
    if (!m) return null;
    if (!m.notes.some((n) => n.midi === midi)) {
      this.wrong++; this.flawed = true; this.lastWrong = midi;
      return 'wrong';
    }
    this.got.add(midi);
    if (m.notes.every((n) => this.got.has(n.midi))) {
      for (const n of m.notes) this.state[n.id] = this.flawed ? 'good' : 'hit';
      if (!this.flawed) this.clean++;
      const until = this.moments[this.idx + 1]?.t ?? Infinity;
      while (this.backIdx < this.backing.length && this.backing[this.backIdx].t < until) {
        const n = this.backing[this.backIdx++];
        this.synth?.play(n.midi, n.d / this.bps, 0.55);
        this.state[n.id] = 'hit';
      }
      this.idx++; this.got = new Set(); this.flawed = false;
      if (this.idx >= this.moments.length) this.finish();
    }
    return 'hit';
  }

  // Compases con fallos: notas perdidas a tempo, o acertadas tras equivocarse en modo esperar.
  badBars() {
    const bars = new Set();
    for (const n of this.active) {
      const s = this.state[n.id];
      if (s === 'miss' || (this.mode === 'wait' && s === 'good')) bars.add(Math.floor(n.t / this.piece.beatsPerBar + 1e-6));
    }
    return [...bars].sort((a, b) => a - b);
  }

  result() {
    const count = (s) => this.active.filter((n) => this.state[n.id] === s).length;
    const total = this.active.length || 1;
    let score;
    if (this.mode === 'wait') score = this.moments.length ? this.clean / this.moments.length : 0;
    else score = (count('hit') + 0.7 * count('good')) / total - Math.min(0.2, this.wrong * 0.01);
    score = Math.max(0, Math.min(1, score));
    return {
      mode: this.mode, score, stars: starsFor(score), total: this.active.length,
      perfect: count('hit'), good: count('good'), missed: count('miss'), wrong: this.wrong,
      badBars: this.badBars(), bars: Math.round(this.piece.total / this.piece.beatsPerBar),
    };
  }

  finish() {
    if (this.finished) return;
    this.finished = true; this.running = false;
    this.onFinish(this.result());
  }
}
