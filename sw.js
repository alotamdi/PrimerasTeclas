// Red primero, caché como respaldo: siempre al día con conexión y utilizable sin ella.
const CACHE = 'primeras-teclas-v4';
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'js/app.js', 'js/notation.js', 'js/fingering.js', 'js/player.js', 'js/staff.js', 'js/keyboard.js', 'js/midi.js', 'js/audio.js',
  'js/store.js', 'js/stats.js', 'js/progress.js', 'js/midifile.js', 'js/data/lessons.js', 'js/data/songs.js',
  'js/ui/core.js', 'js/ui/practice.js', 'js/ui/steps.js',
  'js/screens/course.js', 'js/screens/songs.js', 'js/screens/lesson.js', 'js/screens/today.js', 'js/screens/reading.js',
  'js/screens/piano.js', 'js/screens/settings.js', 'js/screens/profiles.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))),
  );
});
