import { audio } from '../audio.js';
import { store, save, resetProgress, currentProfile, summary, exportData, importData } from '../store.js';
import { dayKey } from '../stats.js';
import { app, esc, nav, onLeave } from '../ui/core.js';

// En la app de Android el archivo lo guarda el sistema; en el navegador se descarga.
function saveFile(name, text) {
  if (window.NativeFiles) { window.NativeFiles.save(name, text); return 'native'; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return 'web';
}

export function screenSettings(message = '') {
  const s = store.settings;
  const toggle = (key, title, desc) => `<label class="setting"><span><h3>${title}</h3><span class="small muted">${desc}</span></span><input class="switch" type="checkbox" role="switch" data-key="${key}" ${s[key] ? 'checked' : ''}></label>`;
  const seg = (key, label, options) => `<div class="seg" role="group" aria-label="${label}">${options.map(([v, text]) => `<button data-set="${key}" data-value="${v}" aria-pressed="${String(s[key]) === String(v)}">${text}</button>`).join('')}</div>`;
  const total = summary().totalMinutes;
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>Ajustes</h1></div></div>
    <section class="card">
      <div class="setting"><span><h3>Nombres de las notas</h3><span class="small muted">Cómo se escriben en la partitura y en las teclas.</span></span>${seg('names', 'Nombres de las notas', [['latin', 'Do Re Mi'], ['english', 'C D E']])}</div>
      <div class="setting wrap"><span><h3>Mostrar nombres</h3><span class="small muted">«Al aprender» los quita en las lecciones y canciones que ya dominas.</span></span>${seg('labels', 'Mostrar nombres', [['always', 'Siempre'], ['auto', 'Al aprender'], ['never', 'Nunca']])}</div>
      ${toggle('fingers', 'Digitación', 'Muestra qué dedo usar en la partitura y en las teclas.')}
      ${toggle('metronome', 'Metrónomo', 'Marca el pulso al tocar a tempo.')}
      ${toggle('drums', 'Ritmo de acompañamiento', 'Batería suave cuando la app toca contigo.')}
      ${toggle('sound', 'Sonido de la app', 'Acompañamiento, metrónomo y teclado en pantalla.')}
      ${toggle('echoMidi', 'Sonar también con el piano', 'Actívalo si tu teclado MIDI no tiene sonido propio.')}
    </section>
    <section class="card"><div class="setting wrap"><span><h3>Objetivo diario</h3><span class="small muted">Minutos de práctica al día. Llevas ${total} min en total.</span></span>${seg('goal', 'Objetivo diario', [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30']])}</div></section>
    <section class="card pad"><h2>Perfil</h2><div class="who"><span class="avatar big">${currentProfile().avatar}</span><div><h3>${esc(currentProfile().name)}</h3><p class="small muted">Los ajustes y el progreso son de este perfil.</p></div></div>
      <div class="btn-row"><a class="btn btn-secondary" href="#/perfil/${currentProfile().id}">Editar perfil</a><a class="btn btn-secondary" href="#/perfiles">Cambiar de perfil</a></div></section>
    <section class="card pad"><h2>Copia de seguridad</h2><p class="small muted">Guarda en un archivo todos los perfiles, su progreso y las canciones importadas. Sirve para no perderlo si desinstalas la app o cambias de dispositivo.</p>
      <div class="btn-row"><button class="btn btn-secondary" data-export>Guardar copia</button><label class="btn btn-secondary">Restaurar copia<input type="file" accept=".json,application/json" hidden data-restore></label></div>
      ${message ? `<div class="notice" role="status">${esc(message)}</div>` : ''}</section>
    <section class="card pad"><h2>Progreso</h2><p class="small muted">Se guarda solo en este dispositivo.</p><div><button class="btn btn-danger" data-reset>Borrar progreso</button></div></section>
    <p class="small muted">Primeras Teclas · Todas las piezas son de dominio público, en arreglos propios.</p>
    </main>${nav('ajustes')}`;
  app.querySelectorAll('.switch').forEach((el) => {
    el.onchange = () => { s[el.dataset.key] = el.checked; audio.enabled = s.sound; save(); };
  });
  app.querySelectorAll('[data-set]').forEach((b) => {
    b.onclick = () => { s[b.dataset.set] = b.dataset.set === 'goal' ? Number(b.dataset.value) : b.dataset.value; save(); screenSettings(); };
  });
  app.querySelector('[data-export]').onclick = () => {
    const how = saveFile(`primeras-teclas-${dayKey()}.json`, exportData());
    if (how === 'web') screenSettings('Copia descargada. Guárdala en un lugar seguro.');
  };
  // La app de Android avisa cuando termina de escribir el archivo.
  window.__nativeFileSaved = (ok) => screenSettings(ok ? 'Copia guardada.' : 'No se guardó la copia.');
  onLeave(() => { delete window.__nativeFileSaved; });
  const restore = app.querySelector('[data-restore]');
  restore.onchange = async () => {
    const file = restore.files[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('El archivo es demasiado grande.');
      const text = await file.text();
      if (!confirm('Restaurar la copia sustituye los perfiles y el progreso que hay ahora en este dispositivo. ¿Continuar?')) return;
      const n = importData(text);
      audio.enabled = store.settings.sound;
      screenSettings(`Copia restaurada: ${n} ${n === 1 ? 'perfil' : 'perfiles'}.`);
    } catch (err) {
      screenSettings(`No se pudo restaurar: ${err.message}`);
    }
  };
  app.querySelector('[data-reset]').onclick = () => {
    if (confirm(`¿Borrar todas las lecciones completadas y las estrellas de ${currentProfile().name}? No se puede deshacer.`)) { resetProgress(); location.hash = '#/'; }
  };
}
