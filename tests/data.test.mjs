import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPiece, parseTrack } from '../js/notation.js';
import { SONGS, LEVELS } from '../js/data/songs.js';
import { LESSONS, UNITS } from '../js/data/lessons.js';

// Cada pista debe llenar compases enteros y ninguna nota puede cruzar una línea de compás.
function checkBars(label, src) {
  const piece = buildPiece(src);
  const bar = piece.beatsPerBar;
  for (const hand of [...piece.hands, ...(src.bg ? ['bg'] : [])]) {
    const { events, total } = parseTrack(src[hand]);
    assert.ok(Math.abs(total / bar - Math.round(total / bar)) < 1e-6, `${label} ${hand}: ${total} pulsos no llenan compases de ${bar}`);
    assert.equal(total, piece.total, `${label}: las manos no duran lo mismo`);
    for (const ev of events) {
      const startBar = Math.floor(ev.t / bar + 1e-6);
      const endBar = Math.ceil((ev.t + ev.d) / bar - 1e-6) - 1;
      assert.equal(startBar, endBar, `${label} ${hand}: la figura en el pulso ${ev.t} cruza el compás ${startBar + 1}`);
    }
  }
  assert.ok(piece.notes.length > 0, `${label}: sin notas`);
  for (const n of piece.notes) assert.ok(n.midi >= 36 && n.midi <= 84, `${label}: nota fuera de rango ${n.midi}`);
  return piece;
}

test('las canciones cuadran con su compás', () => {
  const ids = new Set();
  for (const s of SONGS) {
    assert.ok(!ids.has(s.id), `id repetido ${s.id}`); ids.add(s.id);
    assert.ok(LEVELS.some((l) => l.id === s.level));
    checkBars(s.title, s);
  }
  for (const l of LEVELS) assert.ok(SONGS.filter((s) => s.level === l.id).length >= 5, `nivel ${l.id} con pocas canciones`);
});

test('nivel 1 solo usa la mano derecha y teclas blancas', () => {
  for (const s of SONGS.filter((x) => x.level === 1)) {
    const p = buildPiece(s);
    assert.deepEqual(p.hands, ['rh']);
    assert.ok(p.notes.every((n) => !n.acc), s.title);
  }
});

test('las lecciones cuadran y todas tienen ejercicios', () => {
  const ids = new Set();
  for (const l of LESSONS) {
    assert.ok(!ids.has(l.id)); ids.add(l.id);
    assert.ok(UNITS.some((u) => u.id === l.unit));
    assert.ok(l.steps.filter((s) => s.type === 'play').length >= 3, `${l.id} con menos de tres ejercicios`);
    l.steps.forEach((s, i) => {
      if (s.type === 'play') checkBars(`${l.id} paso ${i + 1}`, s.piece);
      if (s.staff) buildPiece(s.staff);
      if (s.keys) parseTrack(s.keys.join(' '));
    });
  }
  for (const u of UNITS) assert.ok(LESSONS.some((l) => l.unit === u.id), `unidad ${u.id} vacía`);
});

test('melodías conocidas: comprobación de intervalos', () => {
  const midis = (id) => buildPiece(SONGS.find((s) => s.id === id)).notes.filter((n) => n.hand === 'rh').map((n) => n.midi);
  assert.deepEqual(midis('himno').slice(0, 8), [64, 64, 65, 67, 67, 65, 64, 62]);
  assert.deepEqual(midis('campanita').slice(0, 7), [60, 60, 67, 67, 69, 69, 67]);
  assert.deepEqual(midis('elisa').slice(0, 9), [76, 75, 76, 75, 76, 71, 74, 72, 69]);
  assert.deepEqual(midis('cumple').slice(0, 6), [67, 67, 69, 67, 72, 71]);
});

test('hay ejercicios con música de fondo y son a tempo', () => {
  const backing = LESSONS.flatMap((l) => l.steps).filter((s) => s.type === 'play' && s.piece.bg);
  assert.ok(backing.length >= 8, `solo ${backing.length}`);
  for (const s of backing) assert.equal(s.mode, 'tempo', s.title);
});
