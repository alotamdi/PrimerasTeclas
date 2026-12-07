// Estado del curso: qué lecciones están hechas, cuál toca y cuáles siguen bloqueadas.
import { store } from './store.js';
import { UNITS, LESSONS, TRACKS } from './data/lessons.js';

const trackOf = (lesson) => UNITS.find((u) => u.id === lesson.unit).track;
export const lessonsOf = (track) => LESSONS.filter((l) => trackOf(l) === track);

export function lessonStatus(lesson) {
  if (store.lessons[lesson.id]) return 'done';
  const list = lessonsOf(trackOf(lesson));
  const i = list.indexOf(lesson);
  if (i > 0) return store.lessons[list[i - 1].id] ? 'next' : 'locked';
  const needs = TRACKS.find((t) => t.id === trackOf(lesson)).requires;
  return !needs || store.lessons[needs] ? 'next' : 'locked';
}

// Por qué está bloqueada, para decirlo en la lista.
export function lockReason(lesson) {
  const list = lessonsOf(trackOf(lesson));
  if (list.indexOf(lesson) > 0) return 'Completa la lección anterior';
  const needs = TRACKS.find((t) => t.id === trackOf(lesson)).requires;
  return `Completa antes «${LESSONS.find((l) => l.id === needs).title}»`;
}

// La siguiente lección pendiente: primero el curso principal y luego las demás rutas.
export function nextLesson() {
  for (const t of TRACKS) {
    const found = lessonsOf(t.id).find((l) => lessonStatus(l) === 'next');
    if (found) return found;
  }
  return null;
}

export function nextInTrack(lesson) {
  const list = lessonsOf(trackOf(lesson));
  return list[list.indexOf(lesson) + 1] || null;
}

export const doneCount = (track) => lessonsOf(track).filter((l) => store.lessons[l.id]).length;

// Nivel del repertorio que corresponde a lo avanzado en el curso principal.
export function songLevelFor() {
  const done = doneCount('main');
  return done >= 21 ? 3 : done >= 12 ? 2 : 1;
}
