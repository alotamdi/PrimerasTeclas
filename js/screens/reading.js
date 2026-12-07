// Lectura rápida: aparece una nota en el pentagrama y hay que tocarla. Un minuto contra el reloj.
import { buildPiece } from '../notation.js';
import { drawStaff } from '../staff.js';
import { createKeyboard } from '../keyboard.js';
import { synth, unlockAudio } from '../audio.js';
import { store, recordReading, addPracticeTime } from '../store.js';
import { app, esc, nav, headRight, ICONS, onLeave, setNoteSink, screenNote, resultPanel, notFound } from '../ui/core.js';

export const READING_LEVELS = [
  { id: 1, name: 'De Do a Sol', blurb: 'Clave de sol, cinco notas.', hand: 'rh', notes: ['C4', 'D4', 'E4', 'F4', 'G4'], range: [60, 83] },
  { id: 2, name: 'Clave de sol completa', blurb: 'Del Do central al Sol agudo.', hand: 'rh', notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'], range: [60, 83] },
  { id: 3, name: 'Clave de fa', blurb: 'Las notas de la mano izquierda.', hand: 'lh', notes: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'], range: [48, 71] },
  { id: 4, name: 'Con sostenidos y bemoles', blurb: 'Clave de sol con teclas negras.', hand: 'rh', notes: ['C4', 'D4', 'E4', 'F4', 'F#4', 'G4', 'A4', 'Bb4', 'B4', 'C5', 'C#5', 'D5', 'Eb5', 'E5'], range: [60, 83] },
];
const SECONDS = 60;

export function screenReadingMenu() {
  const rows = READING_LEVELS.map((l) => `<a class="row" href="#/lectura/${l.id}"><span class="dot">${l.id}</span>
    <span class="row-main"><h3>${esc(l.name)}</h3><span class="small muted">${esc(l.blurb)}</span></span>
    <span class="badge">${store.reading[l.id] ? `Récord: ${store.reading[l.id]}` : 'Sin jugar'}</span></a>`).join('');
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>Lectura rápida</h1><p class="muted">Aparece una nota: tócala. ¿Cuántas en un minuto?</p></div>${headRight()}</div>
    <section class="card unit"><div class="unit-head"><div><h2>Elige un nivel</h2><p class="small muted">Sin nombres ni ayudas: solo el pentagrama.</p></div></div>${rows}</section>
    </main>${nav('lectura')}`;
}

export function screenReading(arg) {
  const level = READING_LEVELS.find((l) => String(l.id) === arg);
  if (!level) return notFound();
  app.innerHTML = `<div class="play-page">
    <header class="play-head"><a class="icon-btn" href="#/lectura" aria-label="Volver a los niveles">${ICONS.back}</a>
      <div class="titles"><h2>${esc(level.name)}</h2><p class="small muted">Lectura rápida</p></div>
      <div class="game-stats"><span><b data-score>0</b> aciertos</span><span class="clock" data-clock>1:00</span></div></header>
    <div class="practice"><div class="stage single reading"><canvas aria-label="Nota que hay que tocar"></canvas></div>
      <p class="hint muted" aria-live="polite">Toca la nota del pentagrama. El reloj empieza con tu primera tecla.</p>
      <div class="kb" aria-label="Teclado"></div></div></div>`;
  const canvas = app.querySelector('canvas');
  const hint = app.querySelector('.hint');
  const scoreEl = app.querySelector('[data-score]');
  const clockEl = app.querySelector('[data-clock]');
  const kb = createKeyboard(app.querySelector('.kb'), { lo: level.range[0], hi: level.range[1], onDown: (m) => screenNote(m, true), onUp: (m) => screenNote(m, false) });
  let piece, target, score = 0, errors = 0, startedAt = 0, over = false, raf = 0, flash = null;

  const next = () => {
    let name;
    do { name = level.notes[Math.floor(Math.random() * level.notes.length)]; } while (piece && name === target.name && level.notes.length > 1);
    piece = buildPiece({ time: [4, 4], [level.hand]: `${name}:4` });
    target = { name, midi: piece.notes[0].midi };
  };

  const finish = () => {
    over = true;
    addPracticeTime(SECONDS);
    const best = recordReading(level.id, score);
    resultPanel({
      title: '¡Tiempo!', result: { score: 1, scoreText: `${score} notas` },
      note: `${errors} ${errors === 1 ? 'fallo' : 'fallos'} · ${score >= best ? '¡Nuevo récord!' : `Tu récord: ${best}`}`,
      actions: [{ label: 'Otra vez', run: () => screenReading(arg) }, { label: 'Cambiar de nivel', run: () => { location.hash = '#/lectura'; } }],
    });
  };

  const frame = () => {
    if (over) return;
    if (startedAt) {
      const left = Math.max(0, SECONDS - (performance.now() - startedAt) / 1000);
      const secs = Math.ceil(left);
      clockEl.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      clockEl.classList.toggle('low', left <= 10);
      if (left <= 0) return finish();
    }
    drawStaff(canvas, piece, { still: true, showNames: false, states: flash ? { 0: flash } : undefined });
    raf = requestAnimationFrame(frame);
  };

  setNoteSink((evt) => {
    if (evt.type === 'off') { synth.up(evt.midi); kb.press(evt.midi, false); return; }
    unlockAudio();
    if (evt.source !== 'midi' || store.settings.echoMidi) synth.down(evt.midi, evt.velocity);
    kb.press(evt.midi, true);
    if (over) return;
    if (!startedAt) startedAt = performance.now();
    if (evt.midi === target.midi) {
      score++; scoreEl.textContent = score;
      hint.textContent = '¡Bien!'; hint.classList.add('ok');
      next();
    } else {
      errors++; kb.wrong(evt.midi);
      hint.textContent = evt.midi > target.midi ? 'Más grave.' : 'Más aguda.'; hint.classList.remove('ok');
      flash = 'miss'; setTimeout(() => { flash = null; }, 250);
    }
  });
  onLeave(() => { over = true; cancelAnimationFrame(raf); });
  next();
  frame();
}
