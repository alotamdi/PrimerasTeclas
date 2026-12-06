// Notación compacta -> eventos con tiempo.
// "C4:1 D4:0.5 E4+G4:2 r:1"  (nota o acorde, dos puntos, duración en negras)

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LATIN = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function parsePitch(token) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(token);
  if (!m) throw new Error(`Nota no válida: "${token}"`);
  const [, letter, acc = '', octStr] = m;
  const oct = Number(octStr);
  const midi = 12 * (oct + 1) + SEMI[letter] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);
  return { midi, letter, acc, oct, step: oct * 7 + LETTERS.indexOf(letter) };
}

export function parseTrack(str) {
  const events = [];
  let t = 0;
  for (const tok of (str || '').trim().split(/\s+/).filter(Boolean)) {
    const [head, durStr = '1'] = tok.split(':');
    const d = Number(durStr);
    if (!(d > 0)) throw new Error(`Duración no válida en "${tok}"`);
    const notes = head === 'r' ? [] : head.split('+').map(parsePitch);
    events.push({ t, d, notes });
    t = Math.round((t + d) * 1000) / 1000;
  }
  return { events, total: t };
}

export function buildPiece(src) {
  const time = src.time || [4, 4];
  const beatsPerBar = (time[0] * 4) / time[1];
  const piece = {
    bpm: src.bpm || 80, time, beatsPerBar, notes: [], rests: [], hands: [], total: 0,
  };
  for (const hand of ['rh', 'lh']) {
    if (!src[hand]) continue;
    const { events, total } = parseTrack(src[hand]);
    piece.hands.push(hand);
    piece.total = Math.max(piece.total, total);
    for (const ev of events) {
      if (!ev.notes.length) piece.rests.push({ t: ev.t, d: ev.d, hand });
      for (const n of ev.notes) {
        piece.notes.push({ id: piece.notes.length, t: ev.t, d: ev.d, hand, ...n });
      }
    }
  }
  piece.notes.sort((a, b) => a.t - b.t || a.midi - b.midi);
  piece.notes.forEach((n, i) => { n.id = i; });
  // Pista de fondo: la toca siempre la app y no aparece en la partitura.
  piece.bg = [];
  if (src.bg) {
    const { events, total } = parseTrack(src.bg);
    piece.total = Math.max(piece.total, total);
    for (const ev of events) for (const n of ev.notes) piece.bg.push({ id: `bg${piece.bg.length}`, t: ev.t, d: ev.d, hand: 'bg', ...n });
  }
  return piece;
}

// Agrupa las notas de las manos activas por instante.
export function momentsOf(piece, hands) {
  const out = [];
  for (const n of piece.notes) {
    if (!hands.includes(n.hand)) continue;
    const last = out[out.length - 1];
    if (last && Math.abs(last.t - n.t) < 1e-6) last.notes.push(n);
    else out.push({ t: n.t, notes: [n] });
  }
  return out;
}

export function noteLabel(note, system = 'latin') {
  const acc = note.acc === '#' ? '♯' : note.acc === 'b' ? '♭' : '';
  return (system === 'latin' ? LATIN[note.letter] : note.letter) + acc;
}

export function midiLabel(midi, system = 'latin') {
  const name = SHARP_NAMES[midi % 12];
  const base = system === 'latin' ? LATIN[name[0]] : name[0];
  return base + (name.length > 1 ? '♯' : '');
}

export const isBlack = (midi) => [1, 3, 6, 8, 10].includes(midi % 12);
