import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPiece, sliceBars, barCount } from '../js/notation.js';
import { Session } from '../js/player.js';
import { dayKey, streakOf, weekOf, seeded } from '../js/stats.js';
import { LESSONS, UNITS, TRACKS } from '../js/data/lessons.js';

const daysAgo = (n) => { const d = new Date(2026, 11, 7); d.setDate(d.getDate() - n); return d; };
const TODAY = daysAgo(0);

test('racha: cuenta días seguidos y perdona que hoy aún no se haya tocado', () => {
  const days = { [dayKey(daysAgo(1))]: 300, [dayKey(daysAgo(2))]: 90, [dayKey(daysAgo(4))]: 600 };
  assert.equal(streakOf(days, TODAY), 2);
  days[dayKey(TODAY)] = 120;
  assert.equal(streakOf(days, TODAY), 3);
  assert.equal(streakOf({ [dayKey(daysAgo(2))]: 600 }, TODAY), 0, 'un día en blanco rompe la racha');
  assert.equal(streakOf({ [dayKey(TODAY)]: 20 }, TODAY), 0, 'menos de un minuto no cuenta');
});

test('semana: siete días que terminan hoy', () => {
  const week = weekOf({ [dayKey(TODAY)]: 61 }, TODAY);
  assert.equal(week.length, 7);
  assert.ok(week[6].today);
  assert.equal(week[6].seconds, 61);
  assert.equal(week[0].key, dayKey(daysAgo(6)));
});

test('la semilla del día da siempre la misma secuencia', () => {
  const a = seeded('2026-12-07:p1'), b = seeded('2026-12-07:p1'), c = seeded('2026-12-08:p1');
  const seq = (r) => [r(), r(), r()];
  const first = seq(a);
  assert.deepEqual(first, seq(b));
  assert.notDeepEqual(first, seq(c));
  assert.ok(first.every((x) => x >= 0 && x < 1));
});

test('sliceBars: extrae compases, los recoloca desde cero y conserva el fondo', () => {
  const piece = buildPiece({ time: [4, 4], rh: 'C4 D4 E4 F4 G4:4 A4:2 B4:2 C5:4', lh: 'C3:4 r:4 G3:4 C3:4', bg: 'C2:4 D2:4 E2:4 F2:4' });
  assert.equal(barCount(piece), 4);
  const part = sliceBars(piece, [2, 0]);
  assert.equal(part.total, 8);
  assert.deepEqual(part.notes.filter((n) => n.hand === 'rh').map((n) => [n.midi, n.t]), [[60, 0], [62, 1], [64, 2], [65, 3], [69, 4], [71, 6]]);
  assert.deepEqual(part.bg.map((n) => [n.midi, n.t]), [[36, 0], [40, 4]]);
  assert.deepEqual(part.notes.map((n) => n.id), part.notes.map((_, i) => i));
  const onlyRest = sliceBars(piece, [1]);
  assert.deepEqual(onlyRest.hands, ['rh'], 'una mano que solo tiene silencio no se dibuja');
  assert.equal(onlyRest.rests.length, 0);
});

test('compases fallados: en modo esperar son los que tuvieron notas erróneas', () => {
  const piece = buildPiece({ time: [4, 4], rh: 'C4 D4 E4 F4 G4 A4 B4 C5' });
  let result = null;
  const s = new Session(piece, { mode: 'wait', onFinish: (r) => { result = r; } });
  s.start();
  for (const m of [60, 62, 64, 65, 67, 60, 69, 71, 72]) s.noteOn(m);   // un error en el segundo compás
  assert.deepEqual(result.badBars, [1]);
  assert.equal(result.bars, 2);
});

test('compases fallados: a tempo son los de las notas perdidas', () => {
  const piece = buildPiece({ bpm: 60, time: [4, 4], rh: 'C4:4 D4:4 E4:4' });
  let result = null;
  const s = new Session(piece, { mode: 'tempo', metronome: false, onFinish: (r) => { result = r; } });
  s.start();
  s.tick(4000); s.noteOn(60);          // fin de la cuenta: primera nota a tiempo
  s.tick(4000);                        // segundo compás: no se toca
  s.tick(4000); s.noteOn(64);
  s.tick(6000);
  assert.deepEqual(result.badBars, [1]);
});

test('batería: solo suena cuando la app acompaña, y nunca en la cuenta de entrada', () => {
  const log = [];
  const synth = { play() {}, click: () => log.push('click'), drum: (k) => log.push(k) };
  const withBg = new Session(buildPiece({ bpm: 60, time: [4, 4], rh: 'C4:4', bg: 'C3:4' }), { mode: 'tempo', drums: true, synth });
  withBg.start();
  for (let i = 0; i < 80; i++) withBg.tick(100);
  assert.deepEqual(log.slice(0, 4), ['click', 'click', 'click', 'click']);
  assert.deepEqual(log.slice(4, 8), ['kick', 'hat', 'snare', 'hat']);
  log.length = 0;
  const alone = new Session(buildPiece({ bpm: 60, time: [4, 4], rh: 'C4:4' }), { mode: 'tempo', drums: true, synth });
  alone.start();
  for (let i = 0; i < 80; i++) alone.tick(100);
  assert.ok(log.every((x) => x === 'click'));
});

test('digitación: automática solo con la posición de cinco dedos completa', () => {
  const finger = (src, hand = 'rh') => buildPiece(src).notes.filter((n) => n.hand === hand).map((n) => n.finger);
  assert.deepEqual(finger({ rh: 'C4 D4 E4 F4 G4' }), [1, 2, 3, 4, 5]);
  assert.deepEqual(finger({ lh: 'C3 D3 E3 F3 G3' }, 'lh'), [5, 4, 3, 2, 1]);
  assert.deepEqual(finger({ rh: 'C4+E4+G4:4' }), [1, 3, 5]);
  assert.deepEqual(finger({ rh: 'E4 F4 G4' }), [null, null, null], 'sin la posición completa no se adivina');
  assert.deepEqual(finger({ rh: 'F4 F#4 G4 A4 C5' }), [null, null, null, null, null], 'con alteraciones tampoco');
  assert.deepEqual(finger({ rh: 'C4 D4 E4 F4 G4 A4 B4 C5', fingers: { rh: '1 2 3 1 2 3 4 5' } }), [1, 2, 3, 1, 2, 3, 4, 5]);
});

test('las escalas del curso llevan la digitación escrita completa', () => {
  let scales = 0;
  for (const l of LESSONS) for (const s of l.steps) {
    if (s.type !== 'play' || !s.piece.fingers) continue;
    scales++;
    const piece = buildPiece(s.piece);
    for (const hand of Object.keys(s.piece.fingers)) {
      assert.ok(piece.notes.filter((n) => n.hand === hand).every((n) => n.finger >= 1 && n.finger <= 5), `${l.id} «${s.title}» ${hand}`);
    }
  }
  assert.ok(scales >= 10, `solo ${scales} ejercicios con digitación escrita`);
});

test('rutas del curso: cada unidad pertenece a una y la de acordes tiene requisito válido', () => {
  for (const u of UNITS) assert.ok(TRACKS.some((t) => t.id === u.track), `unidad ${u.id}`);
  const chords = TRACKS.find((t) => t.id === 'chords');
  assert.ok(LESSONS.some((l) => l.id === chords.requires));
  const count = (track) => LESSONS.filter((l) => UNITS.find((u) => u.id === l.unit).track === track).length;
  assert.ok(count('main') >= 30 && count('chords') >= 9);
});
