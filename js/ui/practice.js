// Componente de práctica: pentagrama + teclado + sesión, con repaso de los compases fallados.
import { buildPiece, sliceBars, barCount } from '../notation.js';
import { Session } from '../player.js';
import { drawStaff } from '../staff.js';
import { createKeyboard, rangeFor } from '../keyboard.js';
import { synth, unlockAudio } from '../audio.js';
import { store, addPracticeTime } from '../store.js';
import { setNoteSink, clearNoteSink, screenNote } from './core.js';

// ¿Merece la pena repasar solo esos compases? No, si son casi toda la pieza.
export const worthReview = (result) => result.badBars.length > 0 && result.bars >= 4 && result.badBars.length <= result.bars / 2;

// opts: mode, hands, tempoScale, hint, labels (el paso permite nombres), learned (ya dominada),
//       onState(estado), onDone(resultado)
export function mountPractice(host, src, opts) {
  const full = src.notes ? src : buildPiece(src);
  let piece = full;
  let review = null;            // { bars } mientras se repasan fallos
  const state = { mode: 'wait', hands: full.hands, tempoScale: 1, labels: true, ...opts };
  host.innerHTML = `
    <div class="practice">
      <div class="review-bar" hidden><span data-review-text></span><button class="btn btn-ghost" data-review-exit>Salir del repaso</button></div>
      <div class="stage">
        <canvas aria-label="Partitura"></canvas>
        <div class="count" hidden></div>
        <button class="btn btn-primary start-hint" data-start>Empezar</button>
      </div>
      <p class="hint muted" aria-live="polite"></p>
      <div class="kb" aria-label="Teclado"></div>
    </div>`;
  const canvas = host.querySelector('canvas');
  const stage = host.querySelector('.stage');
  const countEl = host.querySelector('.count');
  const startBtn = host.querySelector('[data-start]');
  const hintEl = host.querySelector('.hint');
  const reviewBar = host.querySelector('.review-bar');
  let kb = null;
  let session = null;
  let targetKey = '';
  let raf = 0;
  let last = performance.now();
  let alive = true;
  let unsaved = 0;              // milisegundos de práctica aún sin guardar
  let timer = 0;

  const showLabels = () => {
    const pref = store.settings.labels;
    if (pref === 'never' || !state.labels) return false;
    return pref === 'always' || !state.learned;
  };
  const showFingers = () => store.settings.fingers && showLabels();
  const setHint = (text, ok = false) => { hintEl.textContent = text; hintEl.classList.toggle('ok', ok); };
  const idleHint = () => setHint(review ? 'Solo los compases que fallaste, más despacio.' : state.hint || (state.mode === 'listen' ? 'Escucha cómo suena.' : 'Toca cualquier tecla o pulsa Empezar.'));

  function load(next) {
    piece = next;
    stage.classList.toggle('single', piece.hands.length === 1);
    kb = createKeyboard(host.querySelector('.kb'), { ...rangeFor(piece), onDown: (m) => screenNote(m, true), onUp: (m) => screenNote(m, false) });
    reset();
  }

  function reset() {
    clearTimeout(timer);
    session = null; targetKey = '';
    kb.setLabels(showLabels() ? store.settings.names : null);
    kb.setTargets([]);
    startBtn.hidden = false;
    startBtn.textContent = state.mode === 'listen' ? 'Escuchar' : 'Empezar';
    countEl.hidden = true;
    reviewBar.hidden = !review;
    if (review) host.querySelector('[data-review-text]').textContent = `Repaso: ${review.bars.length} ${review.bars.length === 1 ? 'compás' : 'compases'}`;
    idleHint();
    opts.onState?.('idle');
  }

  function exitReview() {
    review = null;
    load(full);
  }

  function finished(result) {
    kb.setTargets([]);
    opts.onState?.('done');
    if (state.mode === 'listen') { timer = setTimeout(() => alive && reset(), 600); return; }
    if (review) {
      // El repaso se repite hasta que sale limpio y entonces se vuelve a la pieza entera.
      if (result.badBars.length) {
        setHint('Casi. Otra vez, sin prisa.');
        timer = setTimeout(() => alive && reset(), 1500);
      } else {
        setHint('¡Corregido! Ahora la pieza entera.', true);
        timer = setTimeout(() => alive && exitReview(), 1500);
      }
      return;
    }
    setHint('¡Terminado!', true);
    timer = setTimeout(() => alive && opts.onDone?.(result), 500);
  }

  function start() {
    unlockAudio();
    const hands = state.hands.filter((h) => piece.hands.includes(h));
    session = new Session(piece, {
      mode: state.mode, hands: hands.length ? hands : piece.hands, synth,
      tempoScale: review && state.mode === 'tempo' ? Math.min(state.tempoScale, 0.7) : state.tempoScale,
      metronome: store.settings.metronome, drums: store.settings.drums,
      onFinish: finished,
    });
    last = performance.now();
    session.start();
    startBtn.hidden = true;
    setHint(state.mode === 'wait' ? (state.hint && !review ? state.hint : 'La partitura espera a que toques la nota correcta.') : state.mode === 'tempo' ? 'Toca cada nota cuando llegue a la línea.' : 'Escucha cómo suena.');
    opts.onState?.('running');
  }

  const flushTime = () => { if (unsaved >= 1000) { addPracticeTime(unsaved / 1000); unsaved = 0; } };

  // El reloj no depende del repintado: si el navegador dibuja despacio, el tempo no se retrasa.
  function advance() {
    const now = performance.now();
    const dt = Math.min(500, now - last); last = now;
    if (!session) return;
    if (session.running && session.mode !== 'listen') { unsaved += dt; if (unsaved >= 10000) flushTime(); }
    session.tick(dt);
    const targets = session.targets();
    const key = targets.map((n) => n.id).join(',');
    if (key !== targetKey) { targetKey = key; kb.setTargets(targets, showFingers()); }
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
      showNames: showLabels(), showFingers: showFingers(), system: store.settings.names,
    });
    raf = requestAnimationFrame(frame);
  }

  const onHide = () => {
    if (!document.hidden) return;
    flushTime();
    if (session?.running && session.mode !== 'wait') { session.pause(); opts.onState?.('paused'); }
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
  host.querySelector('[data-review-exit]').onclick = exitReview;
  setNoteSink(handleNote);
  load(full);
  raf = requestAnimationFrame(frame);
  const clock = setInterval(advance, 10);
  document.addEventListener('visibilitychange', onHide);

  return {
    piece: full,
    bars: barCount(full),
    set(patch) { Object.assign(state, patch); if (review) exitReview(); else reset(); },
    restart() { if (review) exitReview(); else reset(); },
    // Carga solo los compases indicados y los repite, más despacio, hasta que salen limpios.
    review(bars) { review = { bars }; load(sliceBars(full, bars)); },
    toggle() {
      if (!session || session.finished) return start();
      if (session.running) { session.pause(); opts.onState?.('paused'); } else { last = performance.now(); session.start(); opts.onState?.('running'); }
    },
    destroy() {
      alive = false; cancelAnimationFrame(raf); clearInterval(clock); clearTimeout(timer);
      flushTime();
      document.removeEventListener('visibilitychange', onHide);
      clearNoteSink(handleNote);
    },
  };
}
