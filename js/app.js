// Enrutador. Cada pantalla vive en js/screens; lo común, en js/ui.
import { autoConnect } from './midi.js';
import { audio } from './audio.js';
import { store, currentProfile } from './store.js';
import { app, leave, notFound } from './ui/core.js';
import { screenCourse } from './screens/course.js';
import { screenSongs, screenSong } from './screens/songs.js';
import { screenLesson } from './screens/lesson.js';
import { screenToday } from './screens/today.js';
import { screenReadingMenu, screenReading } from './screens/reading.js';
import { screenPiano } from './screens/piano.js';
import { screenSettings } from './screens/settings.js';
import { screenProfiles, screenProfileEdit } from './screens/profiles.js';

const SCREENS = {
  '': () => screenCourse(),
  canciones: () => screenSongs(),
  cancion: (arg) => screenSong(arg),
  leccion: (arg) => screenLesson(arg),
  hoy: () => screenToday(),
  lectura: (arg) => (arg ? screenReading(arg) : screenReadingMenu()),
  piano: () => screenPiano(),
  ajustes: () => screenSettings(),
  perfiles: () => screenProfiles(),
  perfil: (arg) => screenProfileEdit(arg),
};

// Las listas recuerdan por dónde ibas: al volver de una lección no hay que buscarla otra vez.
const scrollMemory = new Map();
let shown = null;

function route() {
  if (shown !== null) scrollMemory.set(shown, window.scrollY);
  leave();
  const hash = location.hash.replace(/^#\/?/, '');
  const [name = '', arg] = hash.split('/');
  audio.enabled = store.settings.sound;
  // Sin perfil no hay dónde guardar el progreso: primero se crea uno.
  if (!currentProfile() && name !== 'perfil') screenProfileEdit('nuevo');
  else (SCREENS[name] || notFound)(arg);
  shown = hash;
  window.scrollTo(0, scrollMemory.get(hash) || 0);
  // Entrada suave de la pantalla nueva.
  app.classList.remove('enter');
  void app.offsetWidth;
  app.classList.add('enter');
}

addEventListener('hashchange', route);
route();
autoConnect();
// Contexto seguro: HTTPS o localhost. Tras la primera carga la app queda guardada en el dispositivo.
if ('serviceWorker' in navigator && window.isSecureContext && !window.NativeMidi) navigator.serviceWorker.register('sw.js').catch(() => {});
