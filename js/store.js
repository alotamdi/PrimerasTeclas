// Perfiles, progreso y ajustes, guardados en el dispositivo.
const KEY = 'primeras-teclas:v2';
const LEGACY_KEY = 'primeras-teclas:v1';

export const AVATARS = ['🎹', '🎵', '🎸', '🥁', '🎺', '🎻', '🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🚀', '⭐', '🌈', '🍀'];

const defaultSettings = () => ({ names: 'latin', labels: true, sound: true, echoMidi: false, metronome: true });
const blankProfile = () => ({ id: '', name: '', avatar: AVATARS[0], lessons: {}, songs: {}, settings: defaultSettings() });

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}

function load() {
  const raw = read(KEY);
  const db = { profiles: [], current: null, imported: [], legacy: null };
  if (raw) {
    db.profiles = (raw.profiles || []).map((p) => ({ ...blankProfile(), ...p, settings: { ...defaultSettings(), ...(p.settings || {}) } }));
    db.current = db.profiles.some((p) => p.id === raw.current) ? raw.current : db.profiles[0]?.id ?? null;
    db.imported = raw.imported || [];
  } else {
    // Progreso de la versión sin perfiles: lo hereda el primer perfil que se cree.
    const old = read(LEGACY_KEY);
    if (old && (Object.keys(old.lessons || {}).length || Object.keys(old.songs || {}).length)) db.legacy = old;
  }
  return db;
}

const db = load();
const guest = blankProfile();   // se usa solo mientras no existe ningún perfil

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ profiles: db.profiles, current: db.current, imported: db.imported }));
    return true;
  } catch { return false; }   // almacenamiento lleno o bloqueado
}

export const profiles = () => db.profiles;
export const currentProfile = () => db.profiles.find((p) => p.id === db.current) || null;
const cur = () => currentProfile() || guest;

// La app lee siempre el perfil activo a través de este objeto.
export const store = {
  get lessons() { return cur().lessons; },
  get songs() { return cur().songs; },
  get settings() { return cur().settings; },
};

export function createProfile(name, avatar) {
  const p = { ...blankProfile(), id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, name: name.trim(), avatar };
  if (db.legacy) {
    p.lessons = db.legacy.lessons || {};
    p.songs = db.legacy.songs || {};
    p.settings = { ...p.settings, ...(db.legacy.settings || {}) };
    db.legacy = null;
  }
  db.profiles.push(p);
  db.current = p.id;
  save();
  return p;
}

export function updateProfile(id, patch) {
  const p = db.profiles.find((x) => x.id === id);
  if (!p) return;
  if (patch.name != null) p.name = patch.name.trim();
  if (patch.avatar != null) p.avatar = patch.avatar;
  save();
}

export function deleteProfile(id) {
  db.profiles = db.profiles.filter((p) => p.id !== id);
  if (db.current === id) db.current = db.profiles[0]?.id ?? null;
  save();
}

export function switchProfile(id) {
  if (db.profiles.some((p) => p.id === id)) { db.current = id; save(); }
}

export function recordLesson(id, stars) {
  store.lessons[id] = Math.max(store.lessons[id] || 0, stars);
  save();
}

export function recordSong(id, stars, score) {
  const prev = store.songs[id] || { stars: 0, best: 0 };
  store.songs[id] = { stars: Math.max(prev.stars, stars), best: Math.max(prev.best, score) };
  save();
}

export function resetProgress() {
  const p = currentProfile();
  if (!p) return;
  p.lessons = {}; p.songs = {};
  save();
}

// Canciones importadas: se comparten entre los perfiles del dispositivo.
export const importedSongs = () => db.imported;
export function addImported(song) {
  db.imported.push(song);
  if (save()) return true;
  db.imported.pop();
  return false;
}
export function removeImported(id) {
  db.imported = db.imported.filter((s) => s.id !== id);
  for (const p of db.profiles) delete p.songs[id];
  save();
}
