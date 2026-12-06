import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMidi, midiToSong } from '../js/midifile.js';
import { buildPiece, parseTrack } from '../js/notation.js';

// Construye un .mid de formato 1 a partir de pistas de eventos [delta, ...bytes].
function smf(tracks, division = 480) {
  const vl = (n) => { const out = [n & 0x7f]; while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80); return out; };
  const chunks = tracks.map((events) => {
    const body = events.flatMap(([delta, ...bytes]) => [...vl(delta), ...bytes]).concat([0, 0xff, 0x2f, 0]);
    return [0x4d, 0x54, 0x72, 0x6b, (body.length >>> 24) & 255, (body.length >>> 16) & 255, (body.length >>> 8) & 255, body.length & 255, ...body];
  });
  return new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, division >> 8, division & 255, ...chunks.flat()]).buffer;
}

test('lee tempo, compás, nombre y notas de dos pistas', () => {
  const file = smf([
    [[0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20], [0, 0xff, 0x58, 4, 3, 2, 24, 8], [0, 0xff, 0x03, 4, 0x56, 0x61, 0x6c, 0x73]],
    // derecha: Mi negra, Sol corchea (con running status), Do5 blanca ligeramente adelantada
    [[0, 0x90, 64, 90], [480, 0x80, 64, 0], [0, 0x90, 67, 90], [240, 67, 0], [230, 0x90, 72, 80], [960, 0x80, 72, 0]],
    // izquierda: acorde Do-Sol de tres pulsos y percusión que se ignora
    [[0, 0x90, 48, 70], [0, 0x90, 55, 70], [0, 0x99, 36, 100], [1440, 0x80, 48, 0], [0, 0x80, 55, 0], [0, 0x89, 36, 0]],
  ]);
  const parsed = parseMidi(file);
  assert.equal(Math.round(parsed.bpm), 120);
  assert.deepEqual(parsed.time, [3, 4]);
  assert.equal(parsed.name, 'Vals');
  assert.equal(parsed.tracks.length, 2);

  const song = midiToSong(parsed);
  assert.equal(song.title, 'Vals');
  assert.equal(song.rh, 'E4:1 G4:0.5 r:0.5 C5:2 r:2');
  assert.equal(song.lh, 'C3+G3:3 r:2 r:1');
  const piece = buildPiece(song);
  assert.equal(piece.total, 6);
  assert.equal(parseTrack(song.rh).total, parseTrack(song.lh).total);
});

test('una sola pista se reparte entre las manos por el Do central', () => {
  const song = midiToSong(parseMidi(smf([[[0, 0x90, 60, 90], [0, 0x90, 43, 90], [480, 0x80, 60, 0], [0, 0x80, 43, 0], [0, 0x90, 61, 90], [480, 0x80, 61, 0]]])), 'Prueba');
  assert.equal(song.rh, 'C4:1 C#4:1 r:2');
  assert.equal(song.lh, 'G2:1 r:2 r:1');
  assert.deepEqual(song.time, [4, 4]);
  assert.equal(song.bpm, 100);
});

test('rechaza lo que no es MIDI', () => {
  assert.throws(() => parseMidi(new TextEncoder().encode('esto no es un archivo midi').buffer), /No es un archivo MIDI/);
  assert.throws(() => parseMidi(smf([[[0, 0xff, 0x51, 3, 7, 0xa1, 0x20]]])), /no contiene notas/);
});
