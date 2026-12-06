import test from 'node:test';
import assert from 'node:assert/strict';

test('dentro del APK las notas llegan por el puente nativo', async () => {
  let readyCalls = 0;
  globalThis.window = { NativeMidi: { supported: () => true, ready: () => { readyCalls++; } } };
  const { midi, onNote, onMidiState, connectMidi, isNativeApp } = await import('../js/midi.js?native');
  assert.equal(isNativeApp, true);
  assert.equal(midi.status, 'ready');
  assert.equal(readyCalls, 1);
  const notes = []; let states = 0;
  onNote((e) => notes.push(`${e.type}:${e.midi}:${e.source}`));
  onMidiState(() => { states++; });
  window.__nativeMidiDevices(['Piano USB']);
  assert.deepEqual(midi.devices, ['Piano USB']);
  assert.equal(states, 1);
  window.__nativeMidi(0x90, 60, 100);   // nota
  window.__nativeMidi(0x91, 64, 0);     // nota con velocidad 0 = soltar, otro canal
  window.__nativeMidi(0x80, 60, 0);     // soltar
  window.__nativeMidi(0xB0, 64, 127);   // pedal: se ignora
  assert.deepEqual(notes, ['on:60:midi', 'off:64:midi', 'off:60:midi']);
  await connectMidi();
  assert.equal(midi.status, 'ready');
  delete globalThis.window;
});
