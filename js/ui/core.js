// Piezas comunes a todas las pantallas: contenedor, iconos, navegación y entrada de notas.
import { midi, onNote, onMidiState, emitNote } from '../midi.js';
import { audio, unlockAudio } from '../audio.js';
import { store, currentProfile } from '../store.js';

export const app = document.getElementById('app');

// Lo que la pantalla activa deja pendiente (temporizadores, escuchas) se limpia al salir.
let cleanup = [];
export const onLeave = (fn) => { cleanup.push(fn); };
export const leave = () => { cleanup.forEach((fn) => fn()); cleanup = []; sink = null; };

// La pantalla activa recibe aquí las notas, vengan del piano, de la pantalla o del teclado del ordenador.
let sink = null;
export const setNoteSink = (fn) => { sink = fn; };
export const clearNoteSink = (fn) => { if (sink === fn) sink = null; };
onNote((evt) => sink?.(evt));

export const screenNote = (m, on) => emitNote(on ? { type: 'on', midi: m, velocity: 0.8, source: 'screen' } : { type: 'off', midi: m, source: 'screen' });

const PC_KEYS = { z: 48, s: 49, x: 50, d: 51, c: 52, v: 53, g: 54, b: 55, h: 56, n: 57, j: 58, m: 59,
  q: 60, 2: 61, w: 62, 3: 63, e: 64, r: 65, 5: 66, t: 67, 6: 68, y: 69, 7: 70, u: 71, i: 72, 9: 73, o: 74, 0: 75, p: 76 };
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const m = PC_KEYS[e.key.toLowerCase()];
  if (m) screenNote(m, true);
});
addEventListener('keyup', (e) => {
  const m = PC_KEYS[e.key.toLowerCase()];
  if (m) screenNote(m, false);
});
addEventListener('pointerdown', unlockAudio, { once: true });
audio.enabled = store.settings.sound;

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const stars = (n, big = false) => `<span class="stars${big ? ' big' : ''}" role="img" aria-label="${n} de 3 estrellas">${[1, 2, 3].map((i) => (i <= n ? '<b>★</b>' : '☆')).join('')}</span>`;

const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  back: icon('<path d="M15 18l-6-6 6-6"/>'),
  course: icon('<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM9 7h6"/>'),
  songs: icon('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  reading: icon('<path d="M3 6h18M3 10h18M3 14h18M3 18h18"/><ellipse cx="9" cy="14" rx="2.6" ry="2" fill="currentColor"/><path d="M11.6 14V5"/>'),
  piano: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v9M15 5v9M9 14v5M15 14v5"/>'),
  trash: icon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  settings: icon('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  play: icon('<path d="M7 5l12 7-12 7z" fill="currentColor"/>'),
};

const NAV = [['', 'Curso', ICONS.course], ['canciones', 'Canciones', ICONS.songs], ['lectura', 'Lectura', ICONS.reading],
  ['piano', 'Piano', ICONS.piano], ['ajustes', 'Ajustes', ICONS.settings]];
export const nav = (current) => `<nav class="nav" aria-label="Principal">${NAV.map(([r, label, ic]) => `<a href="#/${r}" ${r === current ? 'aria-current="page"' : ''}>${ic}<span>${label}</span></a>`).join('')}</nav>`;

export const midiChip = () => {
  const on = midi.status === 'ready' && midi.devices.length > 0;
  return `<a class="chip ${on ? 'on' : ''}" href="#/piano" data-midi-chip>${on ? 'Piano conectado' : 'Conectar piano'}</a>`;
};
onMidiState(() => document.querySelectorAll('[data-midi-chip]').forEach((el) => { el.outerHTML = midiChip(); }));

export const avatarBtn = () => {
  const p = currentProfile();
  return p ? `<a class="avatar" href="#/perfiles" aria-label="Cambiar de perfil. Ahora: ${esc(p.name)}">${p.avatar}</a>` : '';
};
export const headRight = () => `<div class="head-right">${midiChip()}${avatarBtn()}</div>`;

export function resultPanel({ title, result, note, actions }) {
  const el = document.createElement('div');
  el.className = 'overlay';
  el.innerHTML = `
    <div class="panel" role="dialog" aria-modal="true" aria-label="Resultado">
      <h2>${esc(title)}</h2>
      ${result.stars != null ? stars(result.stars, true) : ''}
      ${result.score != null ? `<div class="score">${result.scoreText ?? `${Math.round(result.score * 100)}%`}</div>` : ''}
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
  onLeave(() => el.remove());
}

export function notFound() {
  app.innerHTML = `<main class="page"><div class="empty"><h2>Aquí no hay nada</h2><p>Esa página no existe o la lección aún está bloqueada.</p><p style="margin-top:16px"><a class="btn btn-primary" href="#/">Ir al curso</a></p></div></main>${nav('')}`;
}

export const minutes = (seconds) => Math.floor(seconds / 60);
