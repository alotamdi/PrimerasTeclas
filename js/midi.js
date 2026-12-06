// Entrada MIDI (Web MIDI API). En Android: Chrome + piano por USB (cable OTG).

const listeners = new Set();
const stateListeners = new Set();

export const midi = {
  status: 'idle',   // 'unsupported' | 'idle' | 'asking' | 'denied' | 'ready'
  devices: [],
  access: null,
  lastNote: null,
};

// Dentro del APK de Android las notas llegan por un puente nativo, no por Web MIDI.
const native = typeof window !== 'undefined' ? window.NativeMidi : null;

if (native) midi.status = native.supported() ? 'ready' : 'unsupported';
else if (typeof navigator === 'undefined' || !navigator.requestMIDIAccess) midi.status = 'unsupported';

export const onNote = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const onMidiState = (fn) => { stateListeners.add(fn); return () => stateListeners.delete(fn); };
const emitState = () => stateListeners.forEach((fn) => fn(midi));

const handleMessage = (e) => handleBytes(e.data[0], e.data[1], e.data[2] ?? 0);

function handleBytes(status, note, velocity) {
  const kind = status & 0xf0;
  if (kind === 0x90 && velocity > 0) {
    midi.lastNote = note;
    listeners.forEach((fn) => fn({ type: 'on', midi: note, velocity: velocity / 127, source: 'midi' }));
  } else if (kind === 0x80 || (kind === 0x90 && velocity === 0)) {
    listeners.forEach((fn) => fn({ type: 'off', midi: note, source: 'midi' }));
  }
}

function refresh() {
  midi.devices = [];
  for (const input of midi.access.inputs.values()) {
    input.onmidimessage = handleMessage;
    if (input.state !== 'disconnected') midi.devices.push(input.name || 'Dispositivo MIDI');
  }
  emitState();
}

export async function connectMidi() {
  if (native) return midi;
  if (midi.status === 'unsupported' || midi.status === 'asking') return midi;
  midi.status = 'asking'; emitState();
  try {
    midi.access = await navigator.requestMIDIAccess({ sysex: false });
    midi.status = 'ready';
    midi.access.onstatechange = refresh;
    refresh();
  } catch {
    midi.status = 'denied'; emitState();
  }
  return midi;
}

// Reconecta sin preguntar si el permiso ya estaba concedido.
export async function autoConnect() {
  if (midi.status !== 'idle') return;
  try {
    const perm = await navigator.permissions.query({ name: 'midi' });
    if (perm.state === 'granted') await connectMidi();
  } catch { /* el navegador no expone el permiso: se conecta a mano */ }
}

// El teclado en pantalla y el del ordenador entran por el mismo canal.
export const emitNote = (evt) => listeners.forEach((fn) => fn(evt));

if (native && midi.status === 'ready') {
  window.__nativeMidi = handleBytes;
  window.__nativeMidiDevices = (names) => { midi.devices = names; emitState(); };
  native.ready();
}

export const isNativeApp = Boolean(native);
