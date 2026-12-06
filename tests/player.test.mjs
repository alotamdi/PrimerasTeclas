import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPiece } from '../js/notation.js';
import { Session, starsFor } from '../js/player.js';

const piece = () => buildPiece({ bpm: 60, time: [4, 4], rh: 'C4 D4 E4+G4:2', lh: 'C3:4' });

test('modo esperar: avanza solo con la nota correcta y exige el acorde completo', () => {
  let done = null;
  const s = new Session(piece(), { mode: 'wait', hands: ['rh'], onFinish: (r) => { done = r; } });
  s.start();
  assert.equal(s.noteOn(62), 'wrong');
  assert.equal(s.idx, 0);
  assert.equal(s.noteOn(60), 'hit');
  assert.equal(s.idx, 1);
  s.noteOn(62);
  s.noteOn(64);
  assert.equal(s.idx, 2, 'falta una nota del acorde');
  assert.deepEqual(s.targets().map((n) => n.midi), [67]);
  s.noteOn(67);
  assert.ok(done);
  assert.equal(done.wrong, 1);
  assert.ok(Math.abs(done.score - 2 / 3) < 1e-9);
  assert.equal(done.stars, 1);
});

test('modo esperar: la app acompaña la mano que no se toca', () => {
  const played = [];
  const s = new Session(piece(), { mode: 'wait', hands: ['rh'], synth: { play: (m) => played.push(m), click() {} } });
  s.start(); s.noteOn(60);
  assert.deepEqual(played, [48]);
});

test('modo a tempo: puntúa aciertos, retrasos y fallos', () => {
  let done = null;
  const s = new Session(piece(), { mode: 'tempo', hands: ['rh'], metronome: false, onFinish: (r) => { done = r; } });
  s.start();
  assert.equal(s.beat, -4, 'un compás de cuenta');
  s.tick(4000);            // pulso 0
  assert.equal(s.noteOn(60), 'hit');
  s.tick(1250);            // pulso 1.25: tarde pero dentro
  assert.equal(s.noteOn(62), 'good');
  assert.equal(s.noteOn(61), 'wrong');
  s.tick(750);             // pulso 2
  assert.equal(s.noteOn(64), 'hit');
  s.tick(3000);            // Sol sin tocar -> fallo, y fin
  assert.ok(done);
  assert.deepEqual([done.perfect, done.good, done.missed, done.wrong], [2, 1, 1, 1]);
  assert.ok(Math.abs(done.score - (2.7 / 4 - 0.01)) < 1e-9);
});

test('modo a tempo: en pausa no corre el reloj', () => {
  const s = new Session(piece(), { mode: 'tempo', metronome: false });
  s.start(); s.tick(1000); s.pause(); s.tick(5000);
  assert.equal(s.beat, -3);
});

test('escuchar: suena todo y no puntúa', () => {
  const played = [];
  const s = new Session(piece(), { mode: 'listen', synth: { play: (m) => played.push(m), click() {} } });
  s.start(); s.tick(4000); s.tick(4800);
  assert.deepEqual(played.sort(), [48, 60, 62, 64, 67]);
  assert.equal(s.noteOn(60), null);
  assert.ok(s.finished);
});

test('estrellas', () => {
  assert.deepEqual([0.5, 0.6, 0.8, 0.93, 1].map(starsFor), [0, 1, 2, 3, 3]);
});
