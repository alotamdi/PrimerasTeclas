// Práctica de hoy: una sesión corta que mezcla repaso de lo ya aprendido con un fragmento de canción.
import { buildPiece, sliceBars, barCount } from '../notation.js';
import { store, currentProfile, summary, markTodayDone } from '../store.js';
import { dayKey, seeded } from '../stats.js';
import { LESSONS } from '../data/lessons.js';
import { SONGS } from '../data/songs.js';
import { songLevelFor } from '../progress.js';
import { app, nav, resultPanel } from '../ui/core.js';
import { runSteps } from '../ui/steps.js';

// Elige los ejercicios del día. Con la misma fecha y el mismo perfil sale siempre lo mismo.
export function todaySteps(lessonsDone, songs, level, seedText) {
  const rnd = seeded(seedText);
  const pick = (list) => list.splice(Math.floor(rnd() * list.length), 1)[0];
  const steps = [];
  // Repaso: primero las lecciones con menos estrellas.
  const pool = LESSONS.filter((l) => lessonsDone[l.id])
    .sort((a, b) => lessonsDone[a.id] - lessonsDone[b.id])
    .slice(0, 8);
  while (pool.length && steps.length < 3) {
    const lesson = pick(pool);
    const plays = lesson.steps.filter((s) => s.type === 'play');
    const step = plays[Math.floor(rnd() * plays.length)];
    steps.push({ ...step, title: `Repaso: ${step.title}` });
  }
  // Un fragmento de una canción de tu nivel que aún no tengas dominada.
  const candidates = SONGS.filter((s) => s.level <= level && (songs[s.id]?.stars || 0) < 3);
  if (candidates.length) {
    const song = candidates[Math.floor(rnd() * candidates.length)];
    const piece = buildPiece(song);
    const bars = Math.min(4, barCount(piece));
    steps.push({ type: 'play', mode: 'wait', title: `Canción: ${song.title}`, hint: 'Los primeros compases, a tu ritmo.',
      piece: sliceBars(piece, Array.from({ length: bars }, (_, k) => k)) });
  }
  return steps;
}

export function screenToday() {
  const steps = todaySteps(store.lessons, store.songs, songLevelFor(), `${dayKey()}:${currentProfile().id}`);
  if (steps.length < 2) {
    app.innerHTML = `<main class="page"><div class="empty"><h2>Práctica de hoy</h2><p>Completa tu primera lección y aquí tendrás cada día un repaso a tu medida.</p>
      <p style="margin-top:16px"><a class="btn btn-primary" href="#/">Ir al curso</a></p></div></main>${nav('')}`;
    return;
  }
  runSteps({
    title: 'Práctica de hoy', steps, backHref: '#/', backLabel: 'Salir de la práctica', learned: false,
    onFinish: (earned) => {
      markTodayDone();
      const s = summary();
      resultPanel({
        title: '¡Práctica de hoy hecha!', result: { stars: earned },
        note: `Hoy llevas ${Math.floor(s.todaySeconds / 60)} min. ${s.streak > 1 ? `Racha de ${s.streak} días.` : 'Vuelve mañana para empezar una racha.'}`,
        actions: [{ label: 'Volver al curso', run: () => { location.hash = '#/'; } }],
      });
    },
  });
}
