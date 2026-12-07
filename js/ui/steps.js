// Recorre una lista de pasos (teoría y ejercicios). Lo usan las lecciones y la práctica de hoy.
import { buildPiece, parsePitch } from '../notation.js';
import { drawStaff } from '../staff.js';
import { createKeyboard } from '../keyboard.js';
import { synth } from '../audio.js';
import { store } from '../store.js';
import { app, esc, stars, ICONS, onLeave, setNoteSink, screenNote } from './core.js';
import { mountPractice, worthReview } from './practice.js';

// cfg: { title, steps, backHref, backLabel, learned, onFinish(estrellas) }
export function runSteps(cfg) {
  const { steps } = cfg;
  const got = [];
  let i = 0;
  let practice = null;
  let illusRaf = 0;
  let autoTimer = 0;

  const finish = () => {
    const scored = got.filter((v) => v != null);
    const avg = scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : 3;
    cfg.onFinish(Math.max(1, Math.round(avg)));
  };
  const go = (delta) => { i += delta; show(); };

  function show() {
    practice?.destroy(); practice = null; cancelAnimationFrame(illusRaf); clearTimeout(autoTimer);
    const step = steps[i];
    const lastStep = i === steps.length - 1;
    const dots = steps.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
    const head = `<header class="play-head"><a class="icon-btn" href="${cfg.backHref}" aria-label="${esc(cfg.backLabel)}">${ICONS.back}</a><div class="steps" aria-label="Paso ${i + 1} de ${steps.length}">${dots}</div></header>`;
    const foot = (label, disabled) => `<footer class="foot">${i > 0 ? '<button class="btn btn-ghost" data-prev>Atrás</button>' : '<span></span>'}
      <span class="grow"></span>${step.type === 'play' ? '<button class="btn btn-secondary" data-fix hidden>Repasar fallos</button><button class="btn btn-secondary" data-again>Repetir</button>' : ''}
      <button class="btn btn-primary" data-next ${disabled ? 'disabled' : ''}>${label}</button></footer>`;

    if (step.type === 'info') {
      app.innerHTML = `<div class="play-page step-enter">${head}<div class="info">
        <p class="xs muted">${esc(cfg.title)}</p><h1>${esc(step.title)}</h1>
        ${step.body.map((p) => `<p>${esc(p)}</p>`).join('')}
        ${step.staff ? `<div class="illus ${step.staff.rh && step.staff.lh ? 'grand' : ''}"><canvas aria-label="Ejemplo en el pentagrama"></canvas></div>` : ''}
        ${step.keys ? '<div class="illus"><div class="kb" aria-label="Teclas de ejemplo"></div></div>' : ''}
        </div>${foot(lastStep ? 'Terminar' : 'Continuar', false)}</div>`;
      if (step.staff) {
        const piece = buildPiece({ time: [4, 4], ...step.staff });
        const canvas = app.querySelector('.illus canvas');
        const draw = () => { drawStaff(canvas, piece, { still: true, showNames: true, showFingers: store.settings.fingers, system: store.settings.names }); illusRaf = requestAnimationFrame(draw); };
        draw();
      }
      if (step.keys) {
        const notes = step.keys.map(parsePitch);
        const [lo, hi] = (step.range || ['C4', 'B5']).map((k) => parsePitch(k).midi);
        const kb = createKeyboard(app.querySelector('.illus .kb'), { lo, hi, onDown: (m) => screenNote(m, true), onUp: (m) => screenNote(m, false) });
        kb.setLabels(store.settings.names);
        kb.setTargets(notes.map((n) => ({ midi: n.midi, hand: step.hand || 'rh' })));
        setNoteSink((evt) => {
          if (evt.type === 'on') { if (evt.source !== 'midi' || store.settings.echoMidi) synth.down(evt.midi, evt.velocity); kb.press(evt.midi, true); }
          else { synth.up(evt.midi); kb.press(evt.midi, false); }
        });
      } else setNoteSink(null);
    } else {
      app.innerHTML = `<div class="play-page step-enter">${head}<h2 class="step-title">${esc(step.title)}</h2>
        <div data-host style="flex:1;min-height:0;display:flex;flex-direction:column"></div>${foot(lastStep ? 'Terminar' : 'Continuar', got[i] == null)}</div>`;
      const fixBtn = app.querySelector('[data-fix]');
      practice = mountPractice(app.querySelector('[data-host]'), step.piece, {
        mode: step.mode, hint: step.hint, labels: step.labels !== false, learned: cfg.learned,
        onDone: (result) => {
          got[i] = Math.max(got[i] || 0, result.stars);
          const btn = app.querySelector('[data-next]');
          const hint = app.querySelector('.hint');
          hint.classList.toggle('ok', result.stars > 0);
          fixBtn.hidden = true;
          // Con dos estrellas o más se pasa solo al siguiente paso; sin estrellas se repite.
          if (result.stars >= 2) {
            hint.innerHTML = `${stars(result.stars)} &nbsp;¡Muy bien!`;
            autoTimer = setTimeout(() => { if (lastStep) finish(); else go(1); }, 1300);
          } else if (result.stars === 0) {
            if (worthReview(result)) {
              hint.textContent = 'Todavía sin estrella. Repasamos los compases que fallaste.';
              autoTimer = setTimeout(() => practice?.review(result.badBars), 1800);
            } else {
              hint.textContent = 'Todavía sin estrella. Empieza de nuevo, más despacio.';
              autoTimer = setTimeout(() => practice?.restart(), 1800);
            }
          } else {
            btn.disabled = false;
            hint.innerHTML = `${stars(1)} &nbsp;Bien. Repítelo para afianzarlo o continúa.`;
            if (worthReview(result)) { fixBtn.hidden = false; fixBtn.onclick = () => { fixBtn.hidden = true; practice.review(result.badBars); }; }
            btn.focus();
          }
        },
      });
      app.querySelector('[data-again]').onclick = () => { clearTimeout(autoTimer); fixBtn.hidden = true; practice.restart(); };
    }
    app.querySelector('[data-next]').onclick = () => { if (lastStep) finish(); else go(1); };
    const prev = app.querySelector('[data-prev]');
    if (prev) prev.onclick = () => go(-1);
  }

  onLeave(() => { practice?.destroy(); cancelAnimationFrame(illusRaf); clearTimeout(autoTimer); });
  show();
}
