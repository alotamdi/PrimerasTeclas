import { AVATARS, profiles, currentProfile, createProfile, updateProfile, deleteProfile, switchProfile } from '../store.js';
import { streakOf } from '../stats.js';
import { LESSONS } from '../data/lessons.js';
import { app, esc, nav, notFound } from '../ui/core.js';

export function screenProfiles() {
  const cards = profiles().map((p) => {
    const done = LESSONS.filter((l) => p.lessons[l.id]).length;
    const streak = streakOf(p.days);
    return `<div class="profile ${p.id === currentProfile()?.id ? 'current' : ''}">
      <button class="profile-main" data-pick="${p.id}"><span class="avatar big">${p.avatar}</span><h3>${esc(p.name)}</h3>
      <span class="small muted">${done} de ${LESSONS.length} lecciones${streak > 1 ? ` · racha ${streak}` : ''}</span></button>
      <a class="btn btn-ghost" href="#/perfil/${p.id}">Editar</a></div>`;
  }).join('');
  app.innerHTML = `<main class="page">
    <div class="page-head"><div><h1>¿Quién toca?</h1><p class="muted">Cada perfil guarda su progreso y sus ajustes.</p></div></div>
    <div class="profiles">${cards}<a class="profile new" href="#/perfil/nuevo"><span class="avatar big plus">+</span><h3>Nuevo perfil</h3></a></div>
    </main>${nav('perfiles')}`;
  app.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { switchProfile(b.dataset.pick); location.hash = '#/'; }; });
}

export function screenProfileEdit(id) {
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
