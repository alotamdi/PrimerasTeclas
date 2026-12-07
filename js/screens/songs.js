// Repertorio: lista por niveles, canciones importadas y pantalla de práctica de una canción.
import { buildPiece } from '../notation.js';
import { store, recordSong, importedSongs, addImported, removeImported } from '../store.js';
import { parseMidi, midiToSong } from '../midifile.js';
import { LEVELS, SONGS, songById } from '../data/songs.js';
import { app, esc, stars, nav, headRight, midiChip, ICONS, onLeave, resultPanel, notFound } from '../ui/core.js';
import { mountPractice, worthReview } from '../ui/practice.js';

let songLevel = 1;
const MINE = { id: 0, name: 'Mías', blurb: 'Canciones que has importado desde archivos MIDI.' };
const findSong = (id) => songById(id) || importedSongs().find((x) => x.id === id);

export function screenSongs() {
  let message = '';
  const row = (s) => {
    const p = store.songs[s.id];
    return `<div class="row-wrap"><a class="row" href="#/cancion/${s.id}"><span class="row-main"><h3>${esc(s.title)}</h3><span class="small muted">${esc(s.composer)}</span></span>
      <span class="badge ${s.lh && s.rh ? 'two' : ''}">${s.lh && s.rh ? 'Dos manos' : 'Una mano'}</span>${stars(p?.stars || 0)}</a>
      ${s.imported ? `<button class="icon-btn" data-remove="${s.id}" aria-label="Quitar ${esc(s.title)}">${ICONS.trash}</button>` : ''}</div>`;
  };
  const render = () => {
    const level = [...LEVELS, MINE].find((l) => l.id === songLevel);
    const songs = songLevel === 0 ? importedSongs() : SONGS.filter((s) => s.level === songLevel);
    const importer = songLevel !== 0 ? '' : `<div class="pad">
      <p class="small">Añade tus propias canciones desde archivos <strong>.mid</strong>. Funcionan mejor los arreglos para piano con una pista por mano.</p>
      <div><label class="btn btn-primary">Importar archivo MIDI<input type="file" accept=".mid,.midi,audio/midi,audio/x-midi" hidden data-import></label></div>
      ${message ? `<div class="notice" role="status">${esc(message)}</div>` : ''}</div>`;
    app.innerHTML = `<main class="page">
      <div class="page-head"><div><h1>Canciones</h1><p class="muted">Por nivel, y las tuyas.</p></div>${headRight()}</div>
      <div class="tabs" role="tablist">${[...LEVELS, MINE].map((l) => `<button class="tab" role="tab" aria-selected="${l.id === songLevel}" data-level="${l.id}">${esc(l.name)}</button>`).join('')}</div>
      <section class="card unit"><div class="unit-head"><div><h2>${esc(level.name)}</h2><p class="small muted">${esc(level.blurb)}</p></div></div>
      ${importer}${songs.map(row).join('')}${songLevel === 0 && !songs.length ? '<p class="empty">Todavía no has importado ninguna canción.</p>' : ''}</section>
      </main>${nav('canciones')}`;
    app.querySelectorAll('[data-level]').forEach((b) => { b.onclick = () => { songLevel = Number(b.dataset.level); message = ''; render(); }; });
    app.querySelectorAll('[data-remove]').forEach((b) => {
      b.onclick = () => {
        const song = findSong(b.dataset.remove);
        if (confirm(`¿Quitar «${song.title}»? También se borran sus estrellas.`)) { removeImported(song.id); message = ''; render(); }
      };
    });
    const input = app.querySelector('[data-import]');
    if (input) input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        if (file.size > 2 * 1024 * 1024) throw new Error('El archivo es demasiado grande (máximo 2 MB).');
        const song = midiToSong(parseMidi(await file.arrayBuffer()), file.name.replace(/\.(mid|midi)$/i, '').replace(/[_-]+/g, ' ').trim());
        buildPiece(song);
        if (!addImported(song)) throw new Error('No queda espacio en el dispositivo para guardarla.');
        message = `«${song.title}» añadida: ${song.noteCount} notas, ${song.rh && song.lh ? 'dos manos' : 'una mano'}.`;
      } catch (err) {
        message = `No se pudo importar: ${err.message || 'archivo no válido.'}`;
      }
      render();
    };
  };
  render();
}

export function screenSong(id) {
  const song = findSong(id);
  if (!song) return notFound();
  const two = Boolean(song.lh && song.rh);
  const st = { mode: 'wait', hands: 'both', tempo: 100 };
  const seg = (name, options) => `<div class="seg" role="group" aria-label="${name}">${options.map(([v, label]) => `<button data-${name}="${v}" aria-pressed="${st[name] === v}">${label}</button>`).join('')}</div>`;
  app.innerHTML = `<div class="play-page">
    <header class="play-head"><a class="icon-btn" href="#/canciones" aria-label="Volver a canciones">${ICONS.back}</a>
      <div class="titles"><h2>${esc(song.title)}</h2><p class="small muted">${esc(song.composer)}</p></div>${midiChip()}</header>
    <div class="controls">
      ${seg('mode', [['wait', 'Aprender'], ['tempo', 'A tempo'], ['listen', 'Escuchar']])}
      ${two ? seg('hands', [['both', 'Dos manos'], ['rh', 'Derecha'], ['lh', 'Izquierda']]) : ''}
      <label class="tempo">Tempo <input type="range" min="50" max="120" step="10" value="100" aria-label="Tempo en porcentaje"><output>100%</output></label>
      <span class="spacer"></span>
      <button class="btn btn-secondary" data-toggle>Empezar</button>
      <button class="btn btn-ghost" data-restart>Reiniciar</button>
    </div>
    <div data-host style="flex:1;min-height:0;display:flex;flex-direction:column"></div></div>`;
  const toggleBtn = app.querySelector('[data-toggle]');
  const handsOf = () => (st.hands === 'both' || !two ? ['rh', 'lh'] : [st.hands]);
  const practice = mountPractice(app.querySelector('[data-host]'), song, {
    mode: st.mode, hands: handsOf(), tempoScale: 1, learned: (store.songs[song.id]?.stars || 0) >= 2,
    onState: (s) => { toggleBtn.textContent = s === 'running' ? 'Pausa' : s === 'paused' ? 'Seguir' : 'Empezar'; },
    onDone: (result) => {
      const counts = st.mode === 'tempo' && st.tempo >= 100 && (st.hands === 'both' || !two);
      if (counts) recordSong(song.id, result.stars, result.score);
      const fix = worthReview(result) ? [{ label: `Repasar fallos (${result.badBars.length} ${result.badBars.length === 1 ? 'compás' : 'compases'})`, run: () => practice.review(result.badBars) }] : [];
      resultPanel({
        title: song.title, result,
        note: counts ? '' : 'Las estrellas se guardan tocando a tempo, al 100 % y con la partitura completa.',
        actions: [...fix, { label: 'Repetir', run: () => practice.restart() }, { label: 'Volver a canciones', run: () => { location.hash = '#/canciones'; } }],
      });
    },
  });
  onLeave(() => practice.destroy());
  const apply = () => {
    practice.set({ mode: st.mode, hands: handsOf(), tempoScale: st.tempo / 100 });
    app.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === st.mode));
    app.querySelectorAll('[data-hands]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.hands === st.hands));
  };
  app.querySelector('.controls').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode) { st.mode = b.dataset.mode; apply(); }
    else if (b.dataset.hands) { st.hands = b.dataset.hands; apply(); }
    else if ('toggle' in b.dataset) practice.toggle();
    else if ('restart' in b.dataset) practice.restart();
  };
  const range = app.querySelector('input[type=range]');
  range.oninput = () => { st.tempo = Number(range.value); range.nextElementSibling.textContent = `${st.tempo}%`; };
  range.onchange = apply;
}
