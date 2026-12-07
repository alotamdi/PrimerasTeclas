// Teclado en pantalla: muestra qué tecla toca y sirve de entrada sin piano.
import { isBlack, midiLabel } from './notation.js';

export function rangeFor(piece) {
  const midis = piece.notes.map((n) => n.midi);
  let lo = 12 * Math.floor(Math.min(...midis) / 12);
  let hi = 12 * Math.floor(Math.max(...midis) / 12) + 11;
  if (hi - lo < 23) hi += 12;
  return { lo, hi };
}

export function createKeyboard(root, { lo = 60, hi = 83, onDown = () => {}, onUp = () => {} } = {}) {
  const whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const w = 100 / whites.length;
  const keys = new Map();
  root.classList.add('kb');
  root.innerHTML = '';
  root.style.setProperty('--white-w', `${w}%`);

  const make = (m, cls, left, width) => {
    const el = document.createElement('div');
    el.className = `key ${cls}`;
    el.dataset.midi = m;
    el.style.left = `${left}%`;
    el.style.width = `${width}%`;
    el.innerHTML = '<span class="key-label"></span>';
    root.appendChild(el);
    keys.set(m, el);
  };
  whites.forEach((m, i) => make(m, 'white', i * w, w));
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue;
    const i = whites.indexOf(m - 1);
    if (i >= 0) make(m, 'black', (i + 1) * w - w * 0.31, w * 0.62);
  }

  const pointers = new Map();
  const release = (id) => {
    const m = pointers.get(id);
    if (m === undefined) return;
    pointers.delete(id);
    onUp(m);
  };
  root.onpointerdown = (e) => {
    const el = e.target.closest('.key');
    if (!el) return;
    e.preventDefault();
    const m = Number(el.dataset.midi);
    pointers.set(e.pointerId, m);
    onDown(m);
  };
  root.onpointerup = (e) => release(e.pointerId);
  root.onpointercancel = (e) => release(e.pointerId);
  root.onpointerleave = (e) => release(e.pointerId);

  return {
    lo, hi,
    // Ilumina las teclas que tocan ahora y, si se pide, el dedo de cada una.
    setTargets(notes, showFingers = false) {
      for (const el of keys.values()) { el.classList.remove('target-rh', 'target-lh'); delete el.dataset.finger; }
      for (const n of notes) {
        const el = keys.get(n.midi);
        if (!el) continue;
        el.classList.add(`target-${n.hand}`);
        if (showFingers && n.finger) el.dataset.finger = n.finger;
      }
    },
    press(m, on) { keys.get(m)?.classList.toggle('down', on); },
    wrong(m) {
      const el = keys.get(m);
      if (!el) return;
      el.classList.remove('wrong');
      void el.offsetWidth;
      el.classList.add('wrong');
    },
    setLabels(system) {
      // En teclas estrechas solo caben los Do.
      const narrow = root.clientWidth / whites.length < 24;
      for (const [m, el] of keys) {
        const show = system && !isBlack(m) && (!narrow || m % 12 === 0);
        el.firstChild.textContent = show ? midiLabel(m, system) : '';
        el.classList.toggle('is-c', m % 12 === 0);
      }
    },
  };
}
