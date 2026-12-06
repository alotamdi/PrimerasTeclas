// Repertorio: solo obras de dominio público, en arreglos propios.
// Formato: "Nota:duración" en negras; "+" une un acorde; "r" es silencio.

export const LEVELS = [
  { id: 1, name: 'Principiante', blurb: 'Mano derecha, cinco dedos.' },
  { id: 2, name: 'Elemental', blurb: 'Dos manos con bajo sencillo.' },
  { id: 3, name: 'Intermedio', blurb: 'Dos manos independientes.' },
];

const rep = (s, n) => Array(n).fill(s).join(' ');

// Preludio en Do: cada compás repite dos veces un arpegio de cinco notas.
const preludeBars = [
  ['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'D4', 'A4', 'D5', 'F5'],
  ['B3', 'D4', 'G4', 'D5', 'F5'], ['C4', 'E4', 'G4', 'C5', 'E5'],
  ['C4', 'E4', 'A4', 'E5', 'A5'], ['C4', 'D4', 'F#4', 'A4', 'D5'],
  ['B3', 'D4', 'G4', 'D5', 'G5'], ['B3', 'C4', 'E4', 'G4', 'C5'],
];
const preludeRh = preludeBars.map(([, , a, b, c]) => rep(`r:0.5 ${a}:0.25 ${b}:0.25 ${c}:0.25 ${a}:0.25 ${b}:0.25 ${c}:0.25`, 2)).join(' ') + ' G4+C5+E5:4';
const preludeLh = preludeBars.map(([a, b]) => rep(`${a}:0.25 ${b}:1.75`, 2)).join(' ') + ' C3+C4:4';

const odeRh = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 '
  + 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2';

const greenA = 'C5:2 D5 E5:1.5 F#5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4';
const greenEnd = 'C5:1.5 B4:0.5 A4 G#4:1.5 F#4:0.5 G#4 A4:3 A4:3';
const greenB = 'G5:3 G5:1.5 F#5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4';

export const SONGS = [
  // ── Nivel 1 ─────────────────────────────────────────────
  {
    id: 'corderito', level: 1, title: 'Mary tenía un corderito', composer: 'Tradicional', bpm: 92, time: [4, 4],
    rh: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4',
  },
  {
    id: 'himno', level: 1, title: 'Himno a la alegría', composer: 'L. van Beethoven', bpm: 96, time: [4, 4],
    rh: odeRh,
  },
  {
    id: 'luna', level: 1, title: 'Al claro de la luna', composer: 'Tradicional francesa', bpm: 96, time: [4, 4],
    rh: 'C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4 C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4',
  },
  {
    id: 'santiago', level: 1, title: 'Fray Santiago', composer: 'Tradicional francesa', bpm: 100, time: [4, 4],
    rh: 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 '
      + 'G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2',
  },
  {
    id: 'campanita', level: 1, title: 'Campanita del lugar', composer: 'Tradicional francesa', bpm: 100, time: [4, 4],
    rh: 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 '
      + 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2',
  },
  {
    id: 'cascabel', level: 1, title: 'Cascabel', composer: 'J. L. Pierpont', bpm: 108, time: [4, 4],
    rh: 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2 '
      + 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4',
  },

  {
    id: 'yankee', level: 1, title: 'Yankee Doodle', composer: 'Tradicional', bpm: 112, time: [4, 4],
    rh: 'C4 C4 D4 E4 C4 E4 D4 G3 C4 C4 D4 E4 C4:2 B3:2 C4 C4 D4 E4 F4 E4 D4 C4 B3 G3 A3 B3 C4:2 C4:2',
  },

  // ── Nivel 2 ─────────────────────────────────────────────
  {
    id: 'himno2', level: 2, title: 'Himno a la alegría (dos manos)', composer: 'L. van Beethoven', bpm: 92, time: [4, 4],
    rh: odeRh,
    lh: 'C3:4 G3:4 C3:4 C3:2 G3:2 C3:4 G3:4 C3:4 G3:2 C3:2',
  },
  {
    id: 'puente', level: 2, title: 'El puente de Londres', composer: 'Tradicional inglesa', bpm: 104, time: [4, 4],
    rh: 'G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2 G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 D4:2 G4:2 E4 C4:3',
    lh: 'C3:4 C3:4 G3:4 C3:4 C3:4 C3:4 G3:4 C3:4',
  },
  {
    id: 'cumple', level: 2, title: 'Cumpleaños feliz', composer: 'P. y M. Hill', bpm: 96, time: [3, 4],
    rh: 'r:2 G4:0.75 G4:0.25 A4 G4 C5 B4:2 G4:0.75 G4:0.25 A4 G4 D5 C5:2 G4:0.75 G4:0.25 '
      + 'G5 E5 C5 B4 A4 F5:0.75 F5:0.25 E5 C5 D5 C5:3',
    lh: 'r:3 C3:3 G3:3 G3:3 C3:3 C3:3 F3:3 C3:2 G3 C3:3',
  },
  {
    id: 'susana', level: 2, title: 'Oh, Susana', composer: 'S. Foster', bpm: 108, time: [4, 4],
    rh: 'r:3 C4:0.5 D4:0.5 E4 G4 G4:1.5 A4:0.5 G4 E4 C4:1.5 D4:0.5 E4 E4 D4 C4 D4:3 C4:0.5 D4:0.5 '
      + 'E4 G4 G4:1.5 A4:0.5 G4 E4 C4:1.5 D4:0.5 E4 E4 D4 D4 C4:4 '
      + 'F4:2 F4:2 A4 A4:2 A4 G4 G4 E4 C4 D4:3 C4:0.5 D4:0.5 '
      + 'E4 G4 G4:1.5 A4:0.5 G4 E4 C4:1.5 D4:0.5 E4 E4 D4 D4 C4:4',
    lh: 'r:4 C3:4 C3:4 C3:4 G3:4 C3:4 C3:4 C3:2 G3:2 C3:4 F3:4 F3:4 C3:4 G3:4 C3:4 C3:4 C3:2 G3:2 C3:4',
  },
  {
    id: 'noche', level: 2, title: 'Noche de paz', composer: 'F. X. Gruber', bpm: 84, time: [3, 4],
    rh: 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 '
      + 'A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 '
      + 'D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:0.5 D4 C4:3 r:3',
    lh: `${rep('C3:3', 4)} ${rep('G3:3', 2)} ${rep('C3:3', 2)} ${rep('F3:3', 2)} ${rep('C3:3', 2)} `
      + `${rep('F3:3', 2)} ${rep('C3:3', 2)} ${rep('G3:3', 2)} ${rep('C3:3', 2)} C3:3 G3:3 C3:3 C3:3`,
  },

  {
    id: 'cancan', level: 2, title: 'Cancán', composer: 'J. Offenbach', bpm: 120, time: [4, 4],
    rh: `${rep('C4:2 D4:0.5 F4:0.5 E4:0.5 D4:0.5 G4 G4 G4:0.5 A4:0.5 E4:0.5 F4:0.5 D4 D4 D4:0.5 F4:0.5 E4:0.5 D4:0.5', 1)} `
      + 'C4:0.5 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5 '
      + 'C4:2 D4:0.5 F4:0.5 E4:0.5 D4:0.5 G4 G4 G4:0.5 A4:0.5 E4:0.5 F4:0.5 D4 D4 D4:0.5 F4:0.5 E4:0.5 D4:0.5 '
      + 'C4:0.5 G4:0.5 D4:0.5 E4:0.5 C4:2',
    lh: 'C3:4 C3:4 G3:4 C3:2 G3:2 C3:4 C3:4 G3:4 G3:2 C3:2',
  },
  {
    id: 'marinero', level: 2, title: 'El marinero borracho', composer: 'Tradicional', bpm: 112, time: [4, 4],
    rh: 'A4 A4:0.5 A4:0.5 A4 A4:0.5 A4:0.5 A4 D4 F4 A4 G4 G4:0.5 G4:0.5 G4 G4:0.5 G4:0.5 G4 C4 E4 G4 '
      + 'A4 A4:0.5 A4:0.5 A4 A4:0.5 A4:0.5 A4 B4 C5 D5 C5 A4 G4 E4 D4:2 D4:2',
    lh: 'D3:4 D3:4 C3:4 C3:4 D3:4 D3:4 C3:4 D3:4',
  },
  {
    id: 'auld', level: 2, title: 'Auld Lang Syne', composer: 'Tradicional escocesa', bpm: 96, time: [4, 4],
    rh: 'r:3 C4 F4:1.5 F4:0.5 F4 A4 G4:1.5 F4:0.5 G4 A4 F4:1.5 F4:0.5 A4 C5 D5:3 D5 '
      + 'C5:1.5 A4:0.5 A4 F4 G4:1.5 F4:0.5 G4 A4 F4:1.5 D4:0.5 D4 C4 F4:3 D5 '
      + 'C5:1.5 A4:0.5 A4 F4 G4:1.5 F4:0.5 G4 D5 C5:1.5 A4:0.5 A4 C5 D5:3 D5 '
      + 'C5:1.5 A4:0.5 A4 F4 G4:1.5 F4:0.5 G4 A4 F4:1.5 D4:0.5 D4 C4 F4:3 r',
    lh: 'r:4 F3:4 C3:4 F3:4 Bb2:4 F3:4 C3:4 D3:2 C3:2 F3:4 F3:4 C3:4 F3:4 Bb2:4 F3:4 C3:4 D3:2 C3:2 F3:4',
  },
  {
    id: 'serenata', level: 2, title: 'Pequeña serenata nocturna (inicio)', composer: 'W. A. Mozart', bpm: 120, time: [4, 4],
    rh: 'G4 r:0.5 D4:0.5 G4 r:0.5 D4:0.5 G4:0.5 D4:0.5 G4:0.5 B4:0.5 D5 r '
      + 'C5 r:0.5 A4:0.5 C5 r:0.5 A4:0.5 C5:0.5 A4:0.5 F#4:0.5 A4:0.5 D4 r',
    lh: 'G3 r:0.5 D3:0.5 G3 r:0.5 D3:0.5 G3:0.5 D3:0.5 G3:0.5 B3:0.5 D4 r '
      + 'C4 r:0.5 A3:0.5 C4 r:0.5 A3:0.5 C4:0.5 A3:0.5 F#3:0.5 A3:0.5 D3 r',
  },
  {
    id: 'gruta', level: 2, title: 'En la gruta del rey de la montaña', composer: 'E. Grieg', bpm: 100, time: [4, 4],
    rh: `${rep('A3:0.5 B3:0.5 C4:0.5 D4:0.5 E4:0.5 C4:0.5 E4 D#4:0.5 B3:0.5 D#4 D4:0.5 Bb3:0.5 D4 A3:0.5 B3:0.5 C4:0.5 D4:0.5 E4:0.5 C4:0.5 E4:0.5 A4:0.5', 1)} `
      + 'G4:0.5 E4:0.5 C4:0.5 E4:0.5 G4:2 '
      + 'A3:0.5 B3:0.5 C4:0.5 D4:0.5 E4:0.5 C4:0.5 E4 D#4:0.5 B3:0.5 D#4 D4:0.5 Bb3:0.5 D4 A3:0.5 B3:0.5 C4:0.5 D4:0.5 E4:0.5 C4:0.5 E4:0.5 A4:0.5 '
      + 'G4:0.5 E4:0.5 C4:0.5 E4:0.5 A4:2',
    lh: rep('A2 E3 A2 E3', 8),
  },

  // ── Nivel 3 ─────────────────────────────────────────────
  {
    id: 'minueto', level: 3, title: 'Minueto en Sol', composer: 'C. Petzold', bpm: 104, time: [3, 4],
    rh: 'D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4 '
      + 'C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F#4 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3 '
      + 'D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4 '
      + 'C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5 A4 B4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:3',
    lh: 'G3:2 A3 B3:3 C4:3 B3:3 A3:3 G3:3 D4 B3 G3 D4 D3:0.5 C4:0.5 B3:0.5 A3:0.5 '
      + 'B3:2 A3 G3 B3 G3 C4:3 B3 C4:0.5 B3:0.5 A3:0.5 G3:0.5 A3:2 F#3 G3:2 B3 C4 D4 D3 G3:2 G2',
  },
  {
    id: 'canon', level: 3, title: 'Canon en Re (tema)', composer: 'J. Pachelbel', bpm: 72, time: [4, 4],
    rh: 'F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2 D4+F#4:4',
    lh: `${rep('D3:2 A2:2 B2:2 F#2:2 G2:2 D3:2 G2:2 A2:2', 2)} D3:4`,
  },
  {
    id: 'greensleeves', level: 3, title: 'Greensleeves', composer: 'Tradicional inglesa', bpm: 108, time: [3, 4],
    rh: `r:2 A4 ${greenA} C5:2 A4 A4:1.5 G#4:0.5 A4 B4:2 G#4 E4:2 A4 ${greenA} ${greenEnd} `
      + `${greenB} C5:2 A4 A4:1.5 G#4:0.5 A4 B4:2 G#4 E4:3 ${greenB} ${greenEnd}`,
    lh: 'r:3 A2:3 A2:3 G2:3 G2:3 A2:3 A2:3 E3:3 E3:3 A2:3 A2:3 G2:3 G2:3 A2:3 E3:3 A2:3 A2:3 '
      + 'C3:3 C3:3 G2:3 G2:3 A2:3 A2:3 E3:3 E3:3 C3:3 C3:3 G2:3 G2:3 A2:3 E3:3 A2:3 A2:3',
  },
  {
    id: 'elisa', level: 3, title: 'Para Elisa (tema)', composer: 'L. van Beethoven', bpm: 56, time: [3, 8],
    rh: 'r:1 E5:0.25 D#5:0.25 E5:0.25 D#5:0.25 E5:0.25 B4:0.25 D5:0.25 C5:0.25 A4:0.5 r:0.25 C4:0.25 E4:0.25 A4:0.25 '
      + 'B4:0.5 r:0.25 E4:0.25 G#4:0.25 B4:0.25 C5:0.5 r:0.25 E4:0.25 E5:0.25 D#5:0.25 '
      + 'E5:0.25 D#5:0.25 E5:0.25 B4:0.25 D5:0.25 C5:0.25 A4:0.5 r:0.25 C4:0.25 E4:0.25 A4:0.25 '
      + 'B4:0.5 r:0.25 E4:0.25 C5:0.25 B4:0.25 A4:1 r:0.5',
    lh: 'r:1.5 r:1.5 A2:0.25 E3:0.25 A3:0.25 r:0.75 E2:0.25 E3:0.25 G#3:0.25 r:0.75 A2:0.25 E3:0.25 A3:0.25 r:0.75 '
      + 'r:1.5 A2:0.25 E3:0.25 A3:0.25 r:0.75 E2:0.25 E3:0.25 G#3:0.25 r:0.75 A2:0.25 E3:0.25 A3:0.25 r:0.75',
  },
  {
    id: 'gymnopedie', level: 3, title: 'Gymnopédie n.º 1 (inicio)', composer: 'E. Satie', bpm: 72, time: [3, 4],
    rh: 'r:3 r:3 r:3 r:3 r F#5 A5 G5 F#5 C#5 B4 C#5 D5 A4:3 F#4:3 r:3 r:3 r:3',
    lh: `${rep('G2 B3+D4+F#4:2 D3 A3+C#4+F#4:2', 6)}`,
  },
  {
    id: 'preludio', level: 3, title: 'Preludio en Do (inicio)', composer: 'J. S. Bach', bpm: 60, time: [4, 4],
    rh: preludeRh, lh: preludeLh,
  },
  {
    id: 'korobeiniki', level: 3, title: 'Korobéiniki', composer: 'Tradicional rusa', bpm: 120, time: [4, 4],
    rh: 'E5 B4:0.5 C5:0.5 D5 C5:0.5 B4:0.5 A4 A4:0.5 C5:0.5 E5 D5:0.5 C5:0.5 B4:1.5 C5:0.5 D5 E5 C5 A4 A4:2 '
      + 'r:0.5 D5 F5:0.5 A5 G5:0.5 F5:0.5 E5:1.5 C5:0.5 E5 D5:0.5 C5:0.5 B4 B4:0.5 C5:0.5 D5 E5 C5 A4 A4:2',
    lh: 'E3:2 E3:2 A2:2 A2:2 E3:2 E3:2 A2:2 A2:2 D3:2 D3:2 C3:2 C3:2 E3:2 E3:2 A2:2 A2:2',
  },
];

export const songById = (id) => SONGS.find((s) => s.id === id);
