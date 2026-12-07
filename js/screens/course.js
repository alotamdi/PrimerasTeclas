// Portada: constancia, botón para continuar y las rutas del curso.
import { store, currentProfile, summary } from '../store.js';
import { UNITS, TRACKS } from '../data/lessons.js';
import { lessonsOf, lessonStatus, lockReason, nextLesson, doneCount } from '../progress.js';
import { app, esc, stars, nav, headRight, ICONS, minutes } from '../ui/core.js';

let track = 'main';

function statsCard() {
  const s = summary();
  const pct = Math.min(100, (s.todaySeconds / s.goalSeconds) * 100);
  const week = s.week.map((d) => `<span class="day ${d.seconds >= 60 ? 'on' : ''} ${d.today ? 'today' : ''}" title="${d.key}: ${minutes(d.seconds)} min"><i></i>${d.letter}</span>`).join('');
  return `<section class="card stats-card" aria-label="Tu constancia">
    <div class="streak"><b>${s.streak}</b><span>${s.streak === 1 ? 'día seguido' : 'días seguidos'}</span></div>
    <div class="goal"><div class="goal-top"><h3>Hoy: ${minutes(s.todaySeconds)} de ${s.goalSeconds / 60} min</h3>${s.goalMet ? '<span class="badge">Objetivo cumplido</span>' : ''}</div>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="Objetivo diario"><i style="width:${pct}%"></i></div>
      <div class="week" aria-hidden="true">${week}</div></div></section>`;
}

function heroCard() {
  const next = nextLesson();
  const s = summary();
  const cont = next
    ? `<a class="hero-main" href="#/leccion/${next.id}"><span class="hero-play">${ICONS.play}</span><span><span class="xs">${Object.keys(store.lessons).length ? 'Continuar' : 'Empezar'}</span><h2>${esc(next.title)}</h2></span></a>`
    : `<a class="hero-main" href="#/canciones"><span class="hero-play">${ICONS.play}</span><span><span class="xs">Curso completado</span><h2>Ir al repertorio</h2></span></a>`;
  const today = Object.keys(store.lessons).length
    ? `<a class="btn ${s.todayDone ? 'btn-secondary' : 'btn-primary'}" href="#/hoy">${s.todayDone ? '✓ Práctica de hoy hecha' : 'Práctica de hoy · 5 min'}</a>` : '';
  return `<section class="hero">${cont}${today}</section>`;
}

export function screenCourse() {
  const render = () => {
    const units = UNITS.filter((u) => u.track === track).map((u, k) => {
      const mine = lessonsOf(track).filter((l) => l.unit === u.id);
      const rows = mine.map((l, n) => {
        const st = lessonStatus(l);
        const inner = `<span class="dot">${st === 'done' ? '✓' : n + 1}</span>
          <span class="row-main"><h3>${esc(l.title)}</h3>${st === 'locked' ? `<span class="small muted">${esc(lockReason(l))}</span>` : ''}</span>
          ${st === 'done' ? stars(store.lessons[l.id]) : ''}`;
        return st === 'locked' ? `<div class="row locked" aria-disabled="true">${inner}</div>` : `<a class="row ${st}" href="#/leccion/${l.id}">${inner}</a>`;
      }).join('');
      return `<section class="card unit"><div class="unit-head"><span class="xs unit-num">Unidad ${k + 1}</span><div><h2>${esc(u.title)}</h2><p class="small muted">${esc(u.blurb)}</p></div></div>${rows}</section>`;
    }).join('');
    const total = lessonsOf(track).length;
    const done = doneCount(track);
    app.innerHTML = `<main class="page">
      <div class="page-head"><div><h1>Hola, ${esc(currentProfile()?.name || '')}</h1><p class="muted">Un poco cada día es lo que más cuenta.</p></div>${headRight()}</div>
      ${statsCard()}${heroCard()}
      <div class="tabs" role="tablist">${TRACKS.map((t) => `<button class="tab" role="tab" aria-selected="${t.id === track}" data-track="${t.id}">${esc(t.name)}</button>`).join('')}</div>
      <div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / total) * 100}%"></i></div>
      <p class="small muted" style="margin-top:6px">${done} de ${total} lecciones · ${esc(TRACKS.find((t) => t.id === track).blurb)}</p></div>
      ${units}</main>${nav('')}`;
    app.querySelectorAll('[data-track]').forEach((b) => { b.onclick = () => { track = b.dataset.track; render(); }; });
  };
  render();
}
