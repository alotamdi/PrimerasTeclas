import { midiLabel } from '../notation.js';
import { createKeyboard } from '../keyboard.js';
import { midi, onMidiState, connectMidi } from '../midi.js';
import { synth } from '../audio.js';
import { store } from '../store.js';
import { app, esc, nav, onLeave, setNoteSink, screenNote } from '../ui/core.js';

export function screenPiano() {
  const body = () => {
    if (midi.status === 'unsupported' && window.NativeMidi) return `<div class="notice">Este dispositivo no admite MIDI. Puedes tocar con el teclado en pantalla.</div>`;
    if (midi.status === 'unsupported') return `<div class="notice">Este navegador no admite MIDI. En Android usa Chrome; en el ordenador, Chrome o Edge. Mientras tanto puedes tocar con el teclado en pantalla.</div>`;
    if (midi.status === 'denied') return `<div class="notice">El permiso de MIDI está denegado. Actívalo en los ajustes del sitio (el candado junto a la dirección) y vuelve a intentarlo.</div><button class="btn btn-primary" data-connect>Reintentar</button>`;
    if (midi.status === 'ready' && midi.devices.length) return `<p><strong>Conectado:</strong> ${midi.devices.map(esc).join(', ')}</p><p class="small muted">Toca una tecla del piano: debe iluminarse aquí abajo.</p>`;
    if (midi.status === 'ready') return `<p><strong>No se detecta ningún piano.</strong></p><p class="small muted">Comprueba el cable y que el piano está encendido. Se detectará solo al conectarlo.</p>`;
    return `<p>Conecta el piano al dispositivo y pulsa el botón. El navegador te pedirá permiso para usar dispositivos MIDI.</p><button class="btn btn-primary" data-connect ${midi.status === 'asking' ? 'disabled' : ''}>Conectar piano</button>`;
  };
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>Tu piano</h1><p class="muted">Conexión por MIDI.</p></div></div>
    <section class="card pad" data-status></section>
    <section class="card pad"><h2>Prueba de teclas</h2><div class="big-note" data-last aria-live="polite">–</div><div class="kb" style="border-radius:0 0 8px 8px" aria-label="Teclado de prueba"></div></section>
    <section class="card pad"><h2>Cómo conectarlo en Android</h2>
      <ol class="steps-list"><li>Usa un cable USB del piano al móvil. Si el piano tiene USB tipo B, necesitas un adaptador OTG (USB-C a USB-A).</li>
      ${window.NativeMidi ? '<li>Enciende el piano. La app lo detecta sola, sin permisos.</li>' : '<li>Abre la app en Chrome. Tiene que cargarse por HTTPS.</li><li>Pulsa «Conectar piano» y acepta el permiso.</li>'}
      <li>Si el piano tiene altavoces, deja desactivado «Sonar también con el piano» en Ajustes para no oír cada nota dos veces.</li></ol></section>
    </main>${nav('piano')}`;
  const statusEl = app.querySelector('[data-status]');
  const lastEl = app.querySelector('[data-last]');
  const renderStatus = () => {
    statusEl.innerHTML = `<h2>Estado</h2>${body()}`;
    const b = statusEl.querySelector('[data-connect]');
    if (b) b.onclick = () => connectMidi();
  };
  renderStatus();
  onLeave(onMidiState(renderStatus));
  const kb = createKeyboard(app.querySelector('.kb'), { lo: 48, hi: 83, onDown: (m) => screenNote(m, true), onUp: (m) => screenNote(m, false) });
  kb.setLabels(store.settings.names);
  setNoteSink((evt) => {
    if (evt.type === 'on') {
      if (evt.source !== 'midi' || store.settings.echoMidi) synth.down(evt.midi, evt.velocity);
      kb.press(evt.midi, true);
      lastEl.textContent = `${midiLabel(evt.midi, store.settings.names)}${Math.floor(evt.midi / 12) - 1}${evt.source === 'midi' ? ' · MIDI' : ''}`;
    } else { synth.up(evt.midi); kb.press(evt.midi, false); }
  });
}
