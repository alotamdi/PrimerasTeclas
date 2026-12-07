// Perfiles, progreso y ajustes, guardados en el dispositivo.
import { dayKey, streakOf, weekOf } from './stats.js';

const KEY = 'primeras-teclas:v2';
const LEGACY_KEY = 'primeras-teclas:v1';

export const AVATARS = ['🎹', '🎵', '🎸', '🥁', '🎺', '🎻', '🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🚀', '⭐', '🌈', '🍀'];

// labels: 'always' | 'auto' (se ocultan en lo que ya dominas) | 'never'
const defaultSettings = () => ({ names: 'latin', labels: 'always', fingers: true, sound: true, echoMidi: false, metronome: true, drums: true, goal: 10 });
const blankProfile = () => ({ id: '', name: '', avatar: AVATARS[0], lessons: {}, songs: {}, days: {}, reading: {}, today: null, settings: defaultSettings() });

function normalize(p) {
  const out = { ...blankProfile(), ...p, settings: { ...defaultSettings(), ...(p.settings || {}) } };
  if (typeof out.settings.labels === 'boolean') out.settings.labels = out.settings.labels ? 'always' : 'never';
  for (const key of ['lessons', 'songs', 'days', 'reading']) if (!out[key] || typeof out[key] !== 'object') out[key] = {};
  return out;
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}

function load() {
  const raw = read(KEY);
  const db = { profiles: [], current: null, imported: [], legacy: null };
  if (raw) {
    db.profiles = (raw.profiles || []).map(normalize);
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
  get reading() { return cur().reading; },
  get songs() { return cur().songs; },
  get settings() { return cur().settings; },
};

export function createProfile(name, avatar) {
  const p = { ...blankProfile(), id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, name: name.trim(), avatar };
  if (db.legacy) {
    p.lessons = db.legacy.lessons || {};
    p.songs = db.legacy.songs || {};
    p.settings = normalize({ settings: db.legacy.settings }).settings;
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
  p.lessons = {}; p.songs = {}; p.reading = {}; p.today = null;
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

// ── Constancia: tiempo de práctica, racha y objetivo diario ──
export function addPracticeTime(seconds) {
  const p = currentProfile();
  if (!p || !(seconds > 0)) return;
  const key = dayKey();
  p.days[key] = Math.round((p.days[key] || 0) + seconds);
  // Solo se conservan los últimos 400 días.
  const keys = Object.keys(p.days).sort();
  for (const old of keys.slice(0, Math.max(0, keys.length - 400))) delete p.days[old];
  save();
}

export function summary() {
  const p = cur();
  const todaySeconds = p.days[dayKey()] || 0;
  const goalSeconds = (p.settings.goal || 10) * 60;
  return {
    todaySeconds, goalSeconds, goalMet: todaySeconds >= goalSeconds,
    streak: streakOf(p.days), week: weekOf(p.days),
    totalMinutes: Math.round(Object.values(p.days).reduce((a, b) => a + b, 0) / 60),
    todayDone: p.today === dayKey(),
  };
}

export function markTodayDone() {
  const p = currentProfile();
  if (p) { p.today = dayKey(); save(); }
}

export function recordReading(level, score) {
  const best = Math.max(store.reading[level] || 0, score);
  store.reading[level] = best;
  save();
  return best;
}

// ── Copia de seguridad ──
export function exportData() {
  return JSON.stringify({ app: 'primeras-teclas', format: 2, exported: new Date().toISOString(),
    data: { profiles: db.profiles, current: db.current, imported: db.imported } }, null, 1);
}

// Sustituye todo lo guardado por el contenido de una copia. Devuelve el número de perfiles.
export function importData(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('El archivo no es una copia válida.'); }
  const data = parsed?.app === 'primeras-teclas' ? parsed.data : null;
  if (!data || !Array.isArray(data.profiles) || !data.profiles.length) throw new Error('El archivo no es una copia de Primeras Teclas.');
  const list = data.profiles.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim()).map(normalize);
  if (!list.length) throw new Error('La copia no contiene perfiles.');
  const before = { profiles: db.profiles, current: db.current, imported: db.imported };
  db.profiles = list;
  db.current = list.some((p) => p.id === data.current) ? data.current : list[0].id;
  db.imported = Array.isArray(data.imported) ? data.imported.filter((s) => s && typeof s.id === 'string' && s.imported) : [];
  if (!save()) { Object.assign(db, before); throw new Error('No queda espacio en el dispositivo.'); }
  return list.length;
}
