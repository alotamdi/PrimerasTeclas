import { store, recordLesson, summary } from '../store.js';
import { lessonById } from '../data/lessons.js';
import { lessonStatus, nextInTrack } from '../progress.js';
import { notFound, resultPanel } from '../ui/core.js';
import { runSteps } from '../ui/steps.js';

export function screenLesson(id) {
  const lesson = lessonById(id);
  if (!lesson || lessonStatus(lesson) === 'locked') return notFound();
  runSteps({
    title: lesson.title, steps: lesson.steps, backHref: '#/', backLabel: 'Salir de la lección',
    learned: Boolean(store.lessons[lesson.id]),
    onFinish: (earned) => {
      recordLesson(lesson.id, earned);
      const next = nextInTrack(lesson);
      const s = summary();
      resultPanel({
        title: '¡Lección completada!', result: { stars: earned },
        note: s.streak > 1 ? `${lesson.title} · Racha de ${s.streak} días` : lesson.title,
        actions: [
          next ? { label: 'Siguiente lección', run: () => { location.hash = `#/leccion/${next.id}`; } } : { label: 'Ir a las canciones', run: () => { location.hash = '#/canciones'; } },
          { label: 'Volver al curso', run: () => { location.hash = '#/'; } },
        ],
      });
    },
  });
}
