import { buildPiece, parsePitch, midiLabel } from './notation.js';
import { Session } from './player.js';
import { drawStaff } from './staff.js';
import { createKeyboard, rangeFor } from './keyboard.js';
import { midi, onNote, onMidiState, connectMidi, autoConnect, emitNote } from './midi.js';
import { synth, audio, unlockAudio } from './audio.js';
import { store, save, recordLesson, recordSong, resetProgress, AVATARS, profiles, currentProfile, createProfile,
  updateProfile, deleteProfile, switchProfile, importedSongs, addImported, removeImported } from './store.js';
import { parseMidi, midiToSong } from './midifile.js';
import { UNITS, LESSONS, lessonById } from './data/lessons.js';
import { LEVELS, SONGS, songById } from './data/songs.js';

const app = document.getElementById('app');
let cleanup = [];          // se ejecuta al cambiar de pantalla
let noteSink = null;       // la pantalla activa recibe aquí las notas
let songLevel = 1;
const MINE = { id: 0, name: 'Mías', blurb: 'Canciones que has importado desde archivos MIDI.' };
const findSong = (id) => songById(id) || importedSongs().find((x) => x.id === id);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stars = (n, big = false) => `<span class="stars${big ? ' big' : ''}" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map((i) => (i <= n ? '<b>★</b>' : '☆')).join('')}</span>`;
const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  back: icon('<path d="M15 18l-6-6 6-6"/>'),
  course: icon('<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM9 7h6"/>'),
  songs: icon('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  piano: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v9M15 5v9M9 14v5M15 14v5"/>'),
  trash: icon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  settings: icon('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
};

// ── Entrada común: MIDI, teclado en pantalla y teclado del ordenador ──
audio.enabled = store.settings.sound;
onNote((evt) => noteSink?.(evt));
const PC_KEYS = { z: 48, s: 49, x: 50, d: 51, c: 52, v: 53, g: 54, b: 55, h: 56, n: 57, j: 58, m: 59,
  q: 60, 2: 61, w: 62, 3: 63, e: 64, r: 65, 5: 66, t: 67, 6: 68, y: 69, 7: 70, u: 71, i: 72, 9: 73, o: 74, 0: 75, p: 76 };
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const m = PC_KEYS[e.key.toLowerCase()];
  if (m) emitNote({ type: 'on', midi: m, velocity: 0.8, source: 'screen' });
});
addEventListener('keyup', (e) => {
  const m = PC_KEYS[e.key.toLowerCase()];
  if (m) emitNote({ type: 'off', midi: m, source: 'screen' });
});
addEventListener('pointerdown', unlockAudio, { once: true });

const midiChip = () => {
  const on = midi.status === 'ready' && midi.devices.length > 0;
  return `<a class="chip ${on ? 'on' : ''}" href="#/piano" data-midi-chip>${on ? 'Piano conectado' : 'Conectar piano'}</a>`;
};
onMidiState(() => document.querySelectorAll('[data-midi-chip]').forEach((el) => { el.outerHTML = midiChip(); }));

// ── Componente de práctica: pentagrama + teclado + sesión ──
function mountPractice(host, src, opts) {
  const piece = buildPiece(src);
  const state = { mode: 'wait', hands: piece.hands, tempoScale: 1, labels: true, ...opts };
  host.innerHTML = `
    <div class="practice">
      <div class="stage ${piece.hands.length === 1 ? 'single' : ''}">
        <canvas aria-label="Partitura"></canvas>
        <div class="count" hidden></div>
        <button class="btn btn-primary start-hint" data-start>Empezar</button>
      </div>
      <p class="hint muted" aria-live="polite"></p>
      <div class="kb" aria-label="Teclado"></div>
    </div>`;
  const canvas = host.querySelector('canvas');
  const countEl = host.querySelector('.count');
  const startBtn = host.querySelector('[data-start]');
  const hintEl = host.querySelector('.hint');
  const kb = createKeyboard(host.querySelector('.kb'), {
    ...rangeFor(piece),
    onDown: (m) => emitNote({ type: 'on', midi: m, velocity: 0.8, source: 'screen' }),
    onUp: (m) => emitNote({ type: 'off', midi: m, source: 'screen' }),
  });
  let session = null;
  let targetKey = '';
  let raf = 0;
  let last = performance.now();
  let alive = true;

  const showLabels = () => state.labels && store.settings.labels;
  const setHint = (text, ok = false) => { hintEl.textContent = text; hintEl.classList.toggle('ok', ok); };
  const idleHint = () => setHint(state.hint || (state.mode === 'listen' ? 'Escucha cómo suena.' : 'Toca cualquier tecla o pulsa Empezar.'));

  function reset() {
    session = null; targetKey = '';
    kb.setLabels(showLabels() ? store.settings.names : null);
    kb.setTargets([]);
    startBtn.hidden = false;
    startBtn.textContent = state.mode === 'listen' ? 'Escuchar' : 'Empezar';
    countEl.hidden = true;
    idleHint();
    opts.onState?.('idle');
  }

  function start() {
    unlockAudio();
    session = new Session(piece, {
      mode: state.mode, hands: state.hands, tempoScale: state.tempoScale, synth,
      metronome: store.settings.metronome,
      onFinish: (result) => {
        kb.setTargets([]);
        opts.onState?.('done');
        if (state.mode === 'listen') { setTimeout(() => alive && reset(), 600); return; }
        setHint('¡Terminado!', true);
        setTimeout(() => alive && opts.onDone?.(result), 500);
      },
    });
    last = performance.now();
    session.start();
    startBtn.hidden = true;
    setHint(state.mode === 'wait' ? (state.hint || 'La partitura espera a que toques la nota correcta.') : state.mode === 'tempo' ? 'Toca cada nota cuando llegue a la línea.' : 'Escucha cómo suena.');
    opts.onState?.('running');
  }

  // El reloj no depende del repintado: si el navegador dibuja despacio, el tempo no se retrasa.
  function advance() {
    const now = performance.now();
    const dt = Math.min(500, now - last); last = now;
    if (!session) return;
    session.tick(dt);
    const targets = session.targets();
    const key = targets.map((n) => n.id).join(',');
    if (key !== targetKey) { targetKey = key; kb.setTargets(targets); }
    if (session.running && session.beat < 0 && session.mode !== 'wait') {
      countEl.hidden = false;
      countEl.textContent = Math.max(1, Math.ceil(-session.beat / (4 / piece.time[1])));
    } else countEl.hidden = true;
  }

  function frame() {
    if (!alive) return;
    advance();
    drawStaff(canvas, piece, {
      beat: session ? session.beat : 0,
      states: session?.state,
      currentIds: session ? new Set(session.targets().map((n) => n.id)) : null,
      showNames: showLabels(), system: store.settings.names,
    });
    raf = requestAnimationFrame(frame);
  }

  const onHide = () => {
    if (document.hidden && session?.running && session.mode !== 'wait') { session.pause(); opts.onState?.('paused'); }
  };

  function handleNote(evt) {
    if (evt.type === 'off') { synth.up(evt.midi); kb.press(evt.midi, false); return; }
    if (evt.source !== 'midi' || store.settings.echoMidi) synth.down(evt.midi, evt.velocity);
    kb.press(evt.midi, true);
    if (!session) {
      if (state.mode === 'listen') return;
      start();
      if (state.mode !== 'wait') return;
    }
    advance();
    if (session.noteOn(evt.midi) === 'wrong') kb.wrong(evt.midi);
  }

  startBtn.onclick = start;
  noteSink = handleNote;
  reset();
  raf = requestAnimationFrame(frame);
  const clock = setInterval(advance, 10);
  document.addEventListener('visibilitychange', onHide);

  return {
    piece,
    set(patch) { Object.assign(state, patch); reset(); },
    restart() { reset(); },
    toggle() {
      if (!session || session.finished) return start();
      if (session.running) { session.pause(); opts.onState?.('paused'); } else { last = performance.now(); session.start(); opts.onState?.('running'); }
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); clearInterval(clock);
      document.removeEventListener('visibilitychange', onHide);
      if (noteSink === handleNote) noteSink = null;
    },
  };
}

function resultPanel({ title, result, note, actions }) {
  const el = document.createElement('div');
  el.className = 'overlay';
  el.innerHTML = `
    <div class="panel" role="dialog" aria-modal="true" aria-label="Resultado">
      <h2>${esc(title)}</h2>
      ${stars(result.stars, true)}
      ${result.score != null ? `<div class="score">${Math.round(result.score * 100)}%</div>` : ''}
      ${result.total != null ? `<div class="stats">
        <div><b>${result.perfect}</b><span>Perfectas</span></div>
        <div><b>${result.good}</b><span>Casi</span></div>
        <div><b>${result.missed}</b><span>Perdidas</span></div>
        <div><b>${result.wrong}</b><span>Erróneas</span></div></div>` : ''}
      ${note ? `<p class="small muted">${esc(note)}</p>` : ''}
      <div class="actions">${actions.map((a, i) => `<button class="btn ${i === 0 ? 'btn-primary' : 'btn-secondary'}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>
    </div>`;
  el.onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    el.remove();
    actions[Number(b.dataset.i)].run();
  };
  document.body.appendChild(el);
  el.querySelector('button').focus();
  cleanup.push(() => el.remove());
}

const avatarBtn = () => {
  const p = currentProfile();
  return p ? `<a class="avatar" href="#/perfiles" aria-label="Cambiar de perfil. Ahora: ${esc(p.name)}">${p.avatar}</a>` : '';
};
const headRight = () => `<div class="head-right">${midiChip()}${avatarBtn()}</div>`;

// ── Pantallas ──
const NAV = [['', 'Curso', ICONS.course], ['canciones', 'Canciones', ICONS.songs], ['piano', 'Piano', ICONS.piano], ['ajustes', 'Ajustes', ICONS.settings]];
const nav = (current) => `<nav class="nav" aria-label="Principal">${NAV.map(([r, label, ic]) => `<a href="#/${r}" ${r === current ? 'aria-current="page"' : ''}>${ic}<span>${label}</span></a>`).join('')}</nav>`;

function lessonStatus(i) {
  const done = store.lessons[LESSONS[i].id];
  if (done) return 'done';
  return i === 0 || store.lessons[LESSONS[i - 1].id] ? 'next' : 'locked';
}

function screenCourse() {
  const doneCount = LESSONS.filter((l) => store.lessons[l.id]).length;
  const units = UNITS.map((u) => {
    const rows = LESSONS.map((l, i) => ({ l, i })).filter(({ l }) => l.unit === u.id).map(({ l, i }) => {
      const st = lessonStatus(i);
      const n = LESSONS.filter((x) => x.unit === u.id).indexOf(l) + 1;
      const inner = `<span class="dot">${st === 'done' ? '✓' : n}</span>
        <span class="row-main"><h3>${esc(l.title)}</h3>${st === 'locked' ? '<span class="small muted">Completa la lección anterior</span>' : ''}</span>
        ${st === 'done' ? stars(store.lessons[l.id]) : ''}`;
      return st === 'locked' ? `<div class="row locked" aria-disabled="true">${inner}</div>` : `<a class="row ${st}" href="#/leccion/${l.id}">${inner}</a>`;
    }).join('');
    return `<section class="card unit"><div class="unit-head"><span class="xs unit-num">Unidad ${u.id}</span><div><h2>${esc(u.title)}</h2><p class="small muted">${esc(u.blurb)}</p></div></div>${rows}</section>`;
  }).join('');
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>Hola, ${esc(currentProfile()?.name || '')}</h1><p class="muted">Curso de piano desde cero, paso a paso.</p></div>${headRight()}</div>
    <div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${LESSONS.length}" aria-valuenow="${doneCount}"><i style="width:${(doneCount / LESSONS.length) * 100}%"></i></div>
    <p class="small muted" style="margin-top:6px">${doneCount} de ${LESSONS.length} lecciones completadas</p></div>
    ${units}</main>${nav('')}`;
}

function screenSongs() {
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

function screenSong(id) {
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
    mode: st.mode, hands: handsOf(), tempoScale: 1,
    onState: (s) => { toggleBtn.textContent = s === 'running' ? 'Pausa' : s === 'paused' ? 'Seguir' : 'Empezar'; },
    onDone: (result) => {
      const counts = st.mode === 'tempo' && st.tempo >= 100 && (st.hands === 'both' || !two);
      if (counts) recordSong(song.id, result.stars, result.score);
      resultPanel({
        title: song.title, result,
        note: counts ? '' : 'Las estrellas se guardan tocando a tempo, al 100 % y con la partitura completa.',
        actions: [{ label: 'Repetir', run: () => practice.restart() }, { label: 'Volver a canciones', run: () => { location.hash = '#/canciones'; } }],
      });
    },
  });
  cleanup.push(() => practice.destroy());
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

function screenLesson(id) {
  const lesson = lessonById(id);
  const index = LESSONS.indexOf(lesson);
  if (!lesson || lessonStatus(index) === 'locked') return notFound();
  const got = [];
  let i = 0;
  let practice = null;
  let illusRaf = 0;
  let autoTimer = 0;

  const finish = () => {
    const scored = got.filter((v) => v != null);
    const avg = scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : 3;
    const earned = Math.max(1, Math.round(avg));
    recordLesson(lesson.id, earned);
    const next = LESSONS[index + 1];
    resultPanel({
      title: '¡Lección completada!', result: { stars: earned },
      note: lesson.title,
      actions: [
        next ? { label: 'Siguiente lección', run: () => { location.hash = `#/leccion/${next.id}`; } } : { label: 'Ir a las canciones', run: () => { location.hash = '#/canciones'; } },
        { label: 'Volver al curso', run: () => { location.hash = '#/'; } },
      ],
    });
  };

  const show = () => {
    practice?.destroy(); practice = null; cancelAnimationFrame(illusRaf); clearTimeout(autoTimer);
    const step = lesson.steps[i];
    const lastStep = i === lesson.steps.length - 1;
    const dots = lesson.steps.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
    const head = `<header class="play-head"><a class="icon-btn" href="#/" aria-label="Salir de la lección">${ICONS.back}</a><div class="steps" aria-label="Paso ${i + 1} de ${lesson.steps.length}">${dots}</div></header>`;
    const foot = (label, disabled) => `<footer class="foot">${i > 0 ? '<button class="btn btn-ghost" data-prev>Atrás</button>' : '<span></span>'}
      <span class="grow"></span>${step.type === 'play' ? '<button class="btn btn-secondary" data-again>Repetir</button>' : ''}
      <button class="btn btn-primary" data-next ${disabled ? 'disabled' : ''}>${label}</button></footer>`;

    if (step.type === 'info') {
      app.innerHTML = `<div class="play-page">${head}<div class="info">
        <p class="xs muted">${esc(lesson.title)}</p><h1>${esc(step.title)}</h1>
        ${step.body.map((p) => `<p>${esc(p)}</p>`).join('')}
        ${step.staff ? `<div class="illus ${step.staff.rh && step.staff.lh ? 'grand' : ''}"><canvas aria-label="Ejemplo en el pentagrama"></canvas></div>` : ''}
        ${step.keys ? '<div class="illus"><div class="kb" aria-label="Teclas de ejemplo"></div></div>' : ''}
        </div>${foot(lastStep ? 'Terminar' : 'Continuar', false)}</div>`;
      if (step.staff) {
        const piece = buildPiece({ time: [4, 4], ...step.staff });
        const canvas = app.querySelector('.illus canvas');
        const draw = () => { drawStaff(canvas, piece, { still: true, showNames: true, system: store.settings.names }); illusRaf = requestAnimationFrame(draw); };
        draw();
      }
      if (step.keys) {
        const notes = step.keys.map(parsePitch);
        const [lo, hi] = (step.range || ['C4', 'B5']).map((k) => parsePitch(k).midi);
        const kb = createKeyboard(app.querySelector('.illus .kb'), {
          lo, hi,
          onDown: (m) => emitNote({ type: 'on', midi: m, velocity: 0.8, source: 'screen' }),
          onUp: (m) => emitNote({ type: 'off', midi: m, source: 'screen' }),
        });
        kb.setLabels(store.settings.names);
        kb.setTargets(notes.map((n) => ({ midi: n.midi, hand: step.hand || 'rh' })));
        noteSink = (evt) => {
          if (evt.type === 'on') { if (evt.source !== 'midi' || store.settings.echoMidi) synth.down(evt.midi, evt.velocity); kb.press(evt.midi, true); }
          else { synth.up(evt.midi); kb.press(evt.midi, false); }
        };
      } else noteSink = null;
    } else {
      app.innerHTML = `<div class="play-page">${head}<h2 class="step-title">${esc(step.title)}</h2>
        <div data-host style="flex:1;min-height:0;display:flex;flex-direction:column"></div>${foot(lastStep ? 'Terminar' : 'Continuar', got[i] == null)}</div>`;
      practice = mountPractice(app.querySelector('[data-host]'), step.piece, {
        mode: step.mode, hint: step.hint, labels: step.labels !== false,
        onDone: (result) => {
          got[i] = Math.max(got[i] || 0, result.stars);
          const btn = app.querySelector('[data-next]');
          const hint = app.querySelector('.hint');
          hint.classList.toggle('ok', result.stars > 0);
          // Con dos estrellas o más se pasa solo al siguiente paso; sin estrellas se repite.
          if (result.stars >= 2) {
            hint.innerHTML = `${stars(result.stars)} &nbsp;¡Muy bien!`;
            autoTimer = setTimeout(() => { if (lastStep) finish(); else { i++; show(); } }, 1300);
          } else if (result.stars === 0) {
            hint.textContent = 'Todavía sin estrella. Empieza de nuevo, más despacio.';
            autoTimer = setTimeout(() => practice?.restart(), 1800);
          } else {
            btn.disabled = false;
            hint.innerHTML = `${stars(1)} &nbsp;Bien. Repítelo para afianzarlo o continúa.`;
            btn.focus();
          }
        },
      });
      app.querySelector('[data-again]').onclick = () => { clearTimeout(autoTimer); practice.restart(); };
    }
    app.querySelector('[data-next]').onclick = () => { if (lastStep) finish(); else { i++; show(); } };
    const prev = app.querySelector('[data-prev]');
    if (prev) prev.onclick = () => { i--; show(); };
  };
  cleanup.push(() => { practice?.destroy(); cancelAnimationFrame(illusRaf); clearTimeout(autoTimer); });
  show();
}

function screenPiano() {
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
  cleanup.push(onMidiState(renderStatus));
  const kb = createKeyboard(app.querySelector('.kb'), {
    lo: 48, hi: 83,
    onDown: (m) => emitNote({ type: 'on', midi: m, velocity: 0.8, source: 'screen' }),
    onUp: (m) => emitNote({ type: 'off', midi: m, source: 'screen' }),
  });
  kb.setLabels(store.settings.names);
  noteSink = (evt) => {
    if (evt.type === 'on') {
      if (evt.source !== 'midi' || store.settings.echoMidi) synth.down(evt.midi, evt.velocity);
      kb.press(evt.midi, true);
      lastEl.textContent = `${midiLabel(evt.midi, store.settings.names)}${Math.floor(evt.midi / 12) - 1}${evt.source === 'midi' ? ' · MIDI' : ''}`;
    } else { synth.up(evt.midi); kb.press(evt.midi, false); }
  };
}

function screenSettings() {
  const s = store.settings;
  const toggle = (key, title, desc) => `<label class="setting"><span><h3>${title}</h3><span class="small muted">${desc}</span></span><input class="switch" type="checkbox" role="switch" data-key="${key}" ${s[key] ? 'checked' : ''}></label>`;
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>Ajustes</h1></div></div>
    <section class="card">
      <div class="setting"><span><h3>Nombres de las notas</h3><span class="small muted">Cómo se muestran en la partitura y en las teclas.</span></span>
        <div class="seg" role="group" aria-label="Nombres de las notas"><button data-names="latin" aria-pressed="${s.names === 'latin'}">Do Re Mi</button><button data-names="english" aria-pressed="${s.names === 'english'}">C D E</button></div></div>
      ${toggle('labels', 'Mostrar nombres', 'Escribe el nombre bajo cada nota y en las teclas.')}
      ${toggle('metronome', 'Metrónomo', 'Marca el pulso al tocar a tempo.')}
      ${toggle('sound', 'Sonido de la app', 'Acompañamiento, metrónomo y teclado en pantalla.')}
      ${toggle('echoMidi', 'Sonar también con el piano', 'Actívalo si tu teclado MIDI no tiene sonido propio.')}
    </section>
    <section class="card pad"><h2>Perfil</h2><div class="who"><span class="avatar big">${currentProfile().avatar}</span><div><h3>${esc(currentProfile().name)}</h3><p class="small muted">Los ajustes y el progreso son de este perfil.</p></div></div>
      <div class="btn-row"><a class="btn btn-secondary" href="#/perfil/${currentProfile().id}">Editar perfil</a><a class="btn btn-secondary" href="#/perfiles">Cambiar de perfil</a></div></section>
    <section class="card pad"><h2>Progreso</h2><p class="small muted">Se guarda solo en este dispositivo.</p><div><button class="btn btn-danger" data-reset>Borrar progreso</button></div></section>
    <p class="small muted">Primeras Teclas · Todas las piezas son de dominio público, en arreglos propios.</p>
    </main>${nav('ajustes')}`;
  app.querySelectorAll('.switch').forEach((el) => {
    el.onchange = () => { s[el.dataset.key] = el.checked; audio.enabled = s.sound; save(); };
  });
  app.querySelectorAll('[data-names]').forEach((b) => {
    b.onclick = () => { s.names = b.dataset.names; save(); screenSettings(); };
  });
  app.querySelector('[data-reset]').onclick = () => {
    if (confirm(`¿Borrar todas las lecciones completadas y las estrellas de ${currentProfile().name}? No se puede deshacer.`)) { resetProgress(); location.hash = '#/'; }
  };
}

function screenProfiles() {
  const list = profiles();
  const cards = list.map((p) => {
    const done = LESSONS.filter((l) => p.lessons[l.id]).length;
    return `<div class="profile ${p.id === currentProfile()?.id ? 'current' : ''}">
      <button class="profile-main" data-pick="${p.id}"><span class="avatar big">${p.avatar}</span><h3>${esc(p.name)}</h3>
      <span class="small muted">${done} de ${LESSONS.length} lecciones</span></button>
      <a class="btn btn-ghost" href="#/perfil/${p.id}">Editar</a></div>`;
  }).join('');
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>¿Quién toca?</h1><p class="muted">Cada perfil guarda su progreso y sus ajustes.</p></div></div>
    <div class="profiles">${cards}<a class="profile new" href="#/perfil/nuevo"><span class="avatar big plus">+</span><h3>Nuevo perfil</h3></a></div>
    </main>${nav('perfiles')}`;
  app.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { switchProfile(b.dataset.pick); location.hash = '#/'; }; });
}

function screenProfileEdit(id) {
  const existing = id === 'nuevo' ? null : profiles().find((p) => p.id === id);
  if (id !== 'nuevo' && !existing) return notFound();
  const first = !profiles().length;
  let avatar = existing?.avatar || AVATARS[profiles().length % AVATARS.length];
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>${existing ? 'Editar perfil' : first ? 'Bienvenida, bienvenido' : 'Nuevo perfil'}</h1>
      <p class="muted">${first ? 'Crea tu perfil para empezar. Puedes añadir más personas después.' : 'Elige un nombre y un avatar.'}</p></div></div>
    <form class="card pad" novalidate>
      <label class="field"><span class="xs muted">Nombre</span><input type="text" name="name" maxlength="20" autocomplete="off" value="${esc(existing?.name || '')}" aria-describedby="name-error"></label>
      <p class="error small" id="name-error" role="alert" hidden></p>
      <div><span class="xs muted" id="avatar-label">Avatar</span>
        <div class="avatars" role="radiogroup" aria-labelledby="avatar-label">${AVATARS.map((a) => `<button type="button" class="avatar big" role="radio" aria-checked="${a === avatar}" data-avatar="${a}">${a}</button>`).join('')}</div></div>
      <div class="btn-row"><button class="btn btn-primary" type="submit">${existing ? 'Guardar' : 'Crear perfil'}</button>
        ${first ? '' : '<a class="btn btn-secondary" href="#/perfiles">Cancelar</a>'}</div>
    </form>
    ${existing ? '<section class="card pad"><h2>Eliminar perfil</h2><p class="small muted">Se borran su progreso y sus ajustes. No se puede deshacer.</p><div><button class="btn btn-danger" data-delete>Eliminar perfil</button></div></section>' : ''}
    </main>${first ? '' : nav('perfiles')}`;
  const form = app.querySelector('form');
  const error = app.querySelector('.error');
  app.querySelectorAll('[data-avatar]').forEach((b) => {
    b.onclick = () => {
      avatar = b.dataset.avatar;
      app.querySelectorAll('[data-avatar]').forEach((x) => x.setAttribute('aria-checked', x === b));
    };
  });
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const taken = profiles().some((p) => p.id !== existing?.id && p.name.toLowerCase() === name.toLowerCase());
    if (!name || taken) {
      error.textContent = name ? 'Ya hay un perfil con ese nombre.' : 'Escribe un nombre.';
      error.hidden = false;
      form.elements.name.focus();
      return;
    }
    if (existing) { updateProfile(existing.id, { name, avatar }); location.hash = '#/perfiles'; }
    else { createProfile(name, avatar); location.hash = '#/'; }
  };
  const del = app.querySelector('[data-delete]');
  if (del) del.onclick = () => {
    if (confirm(`¿Eliminar el perfil de ${existing.name} y todo su progreso?`)) { deleteProfile(existing.id); location.hash = '#/perfiles'; }
  };
  if (!existing) form.elements.name.focus();
}

function notFound() {
  app.innerHTML = `<main class="page"><div class="empty"><h2>Aquí no hay nada</h2><p>Esa página no existe o la lección aún está bloqueada.</p><p style="margin-top:16px"><a class="btn btn-primary" href="#/">Ir al curso</a></p></div></main>${nav('')}`;
}

function route() {
  cleanup.forEach((fn) => fn()); cleanup = []; noteSink = null;
  const [name = '', arg] = location.hash.replace(/^#\/?/, '').split('/');
  window.scrollTo(0, 0);
  audio.enabled = store.settings.sound;
  // Sin perfil no hay dónde guardar el progreso: primero se crea uno.
  if (!currentProfile() && name !== 'perfil') return screenProfileEdit('nuevo');
  if (name === '') screenCourse();
  else if (name === 'canciones') screenSongs();
  else if (name === 'cancion') screenSong(arg);
  else if (name === 'leccion') screenLesson(arg);
  else if (name === 'piano') screenPiano();
  else if (name === 'ajustes') screenSettings();
  else if (name === 'perfiles') screenProfiles();
  else if (name === 'perfil') screenProfileEdit(arg);
  else notFound();
}

addEventListener('hashchange', route);
route();
autoConnect();
// Contexto seguro: HTTPS o localhost. Tras la primera carga la app queda guardada en el dispositivo.
if ('serviceWorker' in navigator && window.isSecureContext && !window.NativeMidi) navigator.serviceWorker.register('sw.js').catch(() => {});
