// Curso desde cero. Cada lección alterna tarjetas de teoría ("info") y ejercicios ("play").
// info:  { title, body: [párrafos], keys?: [notas a iluminar], staff?: { rh?, lh?, time? } }
// play:  { title, hint, mode: 'wait' | 'tempo', labels?: false, piece: { bpm, time, rh?, lh? } }

const info = (title, body, extra = {}) => ({ type: 'info', title, body, ...extra });
const play = (title, hint, piece, extra = {}) => ({ type: 'play', title, hint, mode: 'wait', piece: { bpm: 72, time: [4, 4], ...piece }, ...extra });

export const UNITS = [
  { id: 1, title: 'Conoce el teclado', blurb: 'Dónde está cada nota y cómo colocar la mano.' },
  { id: 2, title: 'El ritmo', blurb: 'El pulso y cuánto dura cada nota.' },
  { id: 3, title: 'Leer el pentagrama', blurb: 'De la partitura a la tecla.' },
  { id: 4, title: 'La mano izquierda', blurb: 'La clave de fa y las notas graves.' },
  { id: 5, title: 'Manos juntas', blurb: 'Coordinar las dos manos.' },
  { id: 6, title: 'Más ritmo', blurb: 'Corcheas, puntillos y compás de tres.' },
  { id: 7, title: 'Ampliar el teclado', blurb: 'Salir de los cinco dedos: la escala.' },
  { id: 8, title: 'Las teclas negras', blurb: 'Sostenidos, bemoles y nuevas escalas.' },
  { id: 9, title: 'Acordes', blurb: 'Varias notas a la vez y acompañamiento.' },
];

export const LESSONS = [
  // ── Unidad 1 ────────────────────────────────────────────
  {
    id: 'u1l1', unit: 1, title: 'El Do central',
    steps: [
      info('Siéntate bien', [
        'Colócate frente al centro del teclado, con la espalda recta y los hombros sueltos.',
        'Los antebrazos quedan más o menos paralelos al suelo. La mano va redondeada, como si sujetara una pelota pequeña: tocan las yemas, no los dedos estirados.',
      ]),
      info('Las teclas negras son tu mapa', [
        'Las teclas negras se agrupan de dos en dos y de tres en tres. Ese dibujo se repite en todo el teclado.',
        'La tecla blanca que está justo a la izquierda de cada grupo de dos negras es un Do. El Do más cercano al centro del piano se llama Do central.',
      ], { keys: ['C4', 'C5'], range: ['C3', 'B5'] }),
      play('Toca el Do central', 'Busca el grupo de dos teclas negras del centro y toca la blanca de su izquierda con el pulgar derecho.', { rh: 'C4 C4 C4 C4' }),
      play('Do central y Do agudo', 'El siguiente Do hacia la derecha está ocho teclas blancas más allá. Eso es una octava.', { rh: 'C4:2 C5:2 C4:2 C5:2' }),
    ],
  },
  {
    id: 'u1l2', unit: 1, title: 'Do, Re y Mi',
    steps: [
      info('Los dedos tienen número', [
        'En las dos manos, el pulgar es el dedo 1 y el meñique el dedo 5.',
        'Pon el pulgar derecho (1) en el Do central, el índice (2) en Re y el corazón (3) en Mi. Un dedo por tecla, sin mover la mano.',
      ], { keys: ['C4', 'D4', 'E4'] }),
      play('Subir y bajar', 'Dedos 1, 2 y 3. Deja la mano quieta y mueve solo los dedos.', { rh: 'C4 D4 E4:2 E4 D4 C4:2' }),
      play('Tres notas en juego', 'La app espera a que aciertes: ve sin prisa.', { rh: 'C4 D4 E4 D4 C4 E4 D4:2 E4 E4 D4 D4 C4:4' }),
    ],
  },
  {
    id: 'u1l3', unit: 1, title: 'Fa y Sol: la posición de Do',
    steps: [
      info('Cinco dedos, cinco notas', [
        'Añade el anular (4) en Fa y el meñique (5) en Sol. A esta colocación se le llama posición de Do.',
        'Con ella ya puedes tocar muchísimas melodías sin desplazar la mano.',
      ], { keys: ['C4', 'D4', 'E4', 'F4', 'G4'] }),
      play('De Do a Sol', 'Dedos 1-2-3-4-5 al subir y 5-4-3-2-1 al bajar.', { rh: 'C4 D4 E4 F4 G4:4 G4 F4 E4 D4 C4:4' }),
      play('Saltando notas', 'Entre Do y Mi te saltas una tecla; entre Mi y Sol, otra.', { rh: 'C4 E4 G4 E4 D4 F4 D4:2 C4 E4 G4 G4 C4:4' }),
      play('Tu primera canción', 'El comienzo de «Mary tenía un corderito».', { rh: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2' }),
    ],
  },

  // ── Unidad 2 ────────────────────────────────────────────
  {
    id: 'u2l1', unit: 2, title: 'Negras, blancas y redondas',
    steps: [
      info('El pulso', [
        'La música tiene un latido regular: el pulso. El metrónomo lo marca con un clic.',
        'Una negra dura un pulso. Una blanca dura dos. Una redonda dura cuatro.',
        'La negra tiene la cabeza rellena; la blanca, hueca; la redonda es hueca y no tiene palo.',
      ], { staff: { rh: 'C4 C4 C4:2 C4:4' } }),
      play('Sigue el clic', 'Ahora la partitura avanza sola. Escucha un compás de cuenta y toca cada nota cuando llegue a la línea.', { rh: 'C4 C4 C4 C4 C4:2 C4:2 C4:4', bpm: 66 }, { mode: 'tempo' }),
      play('Largas y cortas', 'Mantén pulsadas las blancas y la redonda mientras cuentas.', { rh: 'C4 D4 E4:2 E4 D4 C4:2 C4:2 E4:2 C4:4', bpm: 66 }, { mode: 'tempo' }),
    ],
  },
  {
    id: 'u2l2', unit: 2, title: 'El compás y los silencios',
    steps: [
      info('Cuatro pulsos por compás', [
        'Las líneas verticales dividen la música en compases. El 4/4 del principio significa que en cada compás caben cuatro negras.',
        'El silencio también cuenta: dura lo mismo que su nota, pero no se toca nada.',
      ], { staff: { rh: 'C4 D4 E4 r E4:2 r:2' } }),
      play('Respira en los silencios', 'Levanta el dedo en el silencio y sigue contando por dentro.', { rh: 'C4 D4 E4 r E4 F4 G4 r G4:2 r:2 C4:4', bpm: 66 }, { mode: 'tempo' }),
    ],
  },
  {
    id: 'u2l3', unit: 2, title: 'Una melodía a tempo',
    steps: [
      info('Antes de tocar, mira', [
        'Echa un vistazo a toda la melodía: dónde sube, dónde baja y dónde hay notas largas.',
        'Si te pierdes, no pares: espera a la siguiente nota y vuelve a entrar.',
      ]),
      play('Himno a la alegría', 'La primera frase, en posición de Do.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:2 D4:2', bpm: 72 }, { mode: 'tempo' }),
    ],
  },

  // ── Unidad 3 ────────────────────────────────────────────
  {
    id: 'u3l1', unit: 3, title: 'La clave de sol',
    steps: [
      info('Cinco líneas y cuatro espacios', [
        'El pentagrama tiene cinco líneas. Cuanto más arriba está una nota, más aguda suena, y más a la derecha está su tecla.',
        'La clave de sol se enrosca en la segunda línea: ahí vive el Sol. Con ella se escribe la mano derecha.',
        'El Do central queda por debajo del pentagrama, con una línea corta propia.',
      ], { staff: { rh: 'C4:2 E4:2 G4:4' } }),
      play('Línea, línea, línea', 'Do, Mi y Sol están sobre línea. Fíjate en la altura de cada uno.', { rh: 'C4:2 E4:2 G4:2 E4:2 C4 E4 G4 E4 C4:4' }),
    ],
  },
  {
    id: 'u3l2', unit: 3, title: 'Pasos y saltos',
    steps: [
      info('Leer por distancias', [
        'No hace falta nombrar cada nota. Mira cuánto sube o baja respecto a la anterior.',
        'De línea a espacio vecino es un paso: la tecla de al lado. De línea a línea, o de espacio a espacio, es un salto: te dejas una tecla en medio.',
      ], { staff: { rh: 'C4 D4 E4 F4 C4 E4 G4:2' } }),
      play('Solo pasos', 'Cada nota es la tecla de al lado.', { rh: 'C4 D4 E4 F4 G4 F4 E4 D4 E4 F4 G4 F4 E4 D4 C4:2' }),
      play('Pasos y saltos', 'Los saltos van de línea a línea o de espacio a espacio.', { rh: 'C4 E4 D4 F4 E4 G4 F4 D4 E4 C4 D4 G4 C4:4' }),
    ],
  },
  {
    id: 'u3l3', unit: 3, title: 'Lectura sin ayuda',
    steps: [
      info('Ahora sin nombres', [
        'En estos ejercicios no verás el nombre de las notas bajo el pentagrama ni en las teclas.',
        'Truco: Do cuelga debajo, Mi está en la primera línea y Sol en la segunda. Las demás quedan entre ellas.',
      ], { staff: { rh: 'C4 D4 E4 F4 G4:4' } }),
      play('A primera vista', 'Lee la altura y toca. Si dudas, compara con la nota anterior.', { rh: 'E4 D4 C4 D4 E4 G4 G4:2 F4 E4 D4 E4 C4:4' }, { labels: false }),
      play('Otra más', 'Fíjate en los saltos.', { rh: 'G4 E4 C4 E4 F4 D4 G4:2 E4 F4 G4 E4 D4:2 C4:2' }, { labels: false }),
    ],
  },

  // ── Unidad 4 ────────────────────────────────────────────
  {
    id: 'u4l1', unit: 4, title: 'La clave de fa',
    steps: [
      info('Las notas graves', [
        'La mano izquierda se escribe en clave de fa. Sus dos puntos abrazan la cuarta línea: ahí está el Fa.',
        'Coloca el meñique izquierdo (5) en el Do que queda una octava por debajo del Do central, y los demás dedos en Re, Mi, Fa y Sol. El pulgar (1) cae en Sol.',
      ], { keys: ['C3', 'D3', 'E3', 'F3', 'G3'], range: ['C3', 'B4'], hand: 'lh', staff: { lh: 'C3 D3 E3 F3 G3:4' } }),
      play('De Do a Sol con la izquierda', 'Dedos 5-4-3-2-1 al subir.', { lh: 'C3 D3 E3 F3 G3:4 G3 F3 E3 D3 C3:4' }),
      play('Saltos en el grave', 'Do, Mi y Sol con los dedos 5, 3 y 1.', { lh: 'C3 E3 G3 E3 C3:2 G3:2 C3 G3 E3 G3 C3:4' }),
    ],
  },
  {
    id: 'u4l2', unit: 4, title: 'Melodías con la izquierda',
    steps: [
      info('La izquierda también canta', [
        'Suele costar más que la derecha, y es normal. Toca despacio y con el mismo cuidado.',
      ]),
      play('Canción grave', 'Mantén la mano redondeada, sin hundir la muñeca.', { lh: 'E3 D3 C3 D3 E3 E3 E3:2 D3 D3 D3:2 E3 G3 G3:2' }),
      play('A tempo', 'La misma idea, ahora con el metrónomo.', { lh: 'C3 D3 E3 C3 E3 F3 G3:2 G3 F3 E3 D3 C3:4', bpm: 66 }, { mode: 'tempo' }),
    ],
  },
  {
    id: 'u4l3', unit: 4, title: 'Pregunta y respuesta',
    steps: [
      info('Dos pentagramas a la vez', [
        'Cuando tocan las dos manos, la partitura une dos pentagramas: arriba la derecha, abajo la izquierda.',
        'Aquí las manos se turnan: mientras una toca, la otra descansa.',
      ], { staff: { rh: 'C4 D4 E4:2 r:4', lh: 'r:4 E3 D3 C3:2' } }),
      play('Por turnos', 'La derecha pregunta y la izquierda responde.', { rh: 'C4 D4 E4:2 r:4 E4 F4 G4:2 r:4', lh: 'r:4 E3 D3 C3:2 r:4 G3 E3 C3:2' }),
    ],
  },

  // ── Unidad 5 ────────────────────────────────────────────
  {
    id: 'u5l1', unit: 5, title: 'Notas largas en la izquierda',
    steps: [
      info('Una mano sostiene, la otra se mueve', [
        'La forma más fácil de juntar las manos: la izquierda toca una nota larga y la derecha hace la melodía encima.',
        'Las notas que están alineadas en vertical se tocan a la vez.',
      ], { staff: { rh: 'C4 D4 E4 F4', lh: 'C3:4' } }),
      play('Bajo de redondas', 'Toca juntas la primera nota de cada compás y deja la izquierda pulsada.', { rh: 'C4 D4 E4 F4 G4:4 G4 F4 E4 D4 C4:4', lh: 'C3:4 G3:4 G3:4 C3:4' }),
      play('Bajo de blancas', 'La izquierda cambia cada dos pulsos.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4:4', lh: 'C3:2 C3:2 G3:2 G3:2 C3:4' }),
    ],
  },
  {
    id: 'u5l2', unit: 5, title: 'Las dos manos a la vez',
    steps: [
      info('Movimiento paralelo', [
        'Ahora las dos manos tocan las mismas notas a distancia de octava. Los dedos no coinciden: cuando la derecha usa el 1, la izquierda usa el 5.',
      ], { staff: { rh: 'C4 D4 E4 F4', lh: 'C3 D3 E3 F3' } }),
      play('En paralelo', 'Despacio. Mira que las dos notas suenen a la vez.', { rh: 'C4 D4 E4 F4 G4:4 G4 F4 E4 D4 C4:4', lh: 'C3 D3 E3 F3 G3:4 G3 F3 E3 D3 C3:4' }),
      play('En espejo', 'Las manos se alejan y se acercan: los dedos sí coinciden.', { rh: 'C4 D4 E4 F4 G4:4 G4 F4 E4 D4 C4:4', lh: 'G3 F3 E3 D3 C3:4 C3 D3 E3 F3 G3:4' }),
    ],
  },
  {
    id: 'u5l3', unit: 5, title: 'Himno a dos manos',
    steps: [
      info('Tu primera pieza completa', [
        'Practica primero cada mano por separado si lo necesitas: en las canciones puedes elegir qué mano tocas y la app hace la otra.',
      ]),
      play('Himno a la alegría', 'Melodía en la derecha y bajo en la izquierda, a tempo.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:2 D4:2', lh: 'C3:4 G3:4 C3:4 C3:2 G3:2', bpm: 66 }, { mode: 'tempo' }),
    ],
  },

  // ── Unidad 6 ────────────────────────────────────────────
  {
    id: 'u6l1', unit: 6, title: 'Las corcheas',
    steps: [
      info('Dos notas por pulso', [
        'Una corchea dura medio pulso: caben dos en cada clic. Se reconoce por el ganchito del palo.',
        'Cuenta «un-y, dos-y»: una corchea en el número y otra en la «y».',
      ], { staff: { rh: 'C4 C4 C4:0.5 C4:0.5 C4:0.5 C4:0.5' } }),
      play('Corre y frena', 'Las corcheas van el doble de rápido que las negras.', { rh: 'C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:2 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:2', bpm: 60 }, { mode: 'tempo' }),
      play('Fray Santiago', 'El trozo de las campanas.', { rh: 'G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4', bpm: 66 }, { mode: 'tempo' }),
    ],
  },
  {
    id: 'u6l2', unit: 6, title: 'La negra con puntillo',
    steps: [
      info('El puntillo alarga', [
        'Un punto a la derecha de una nota le suma la mitad de lo que dura. Una negra con puntillo dura un pulso y medio.',
        'Casi siempre va seguida de una corchea, que completa los dos pulsos: «laaar-go, cor-to».',
      ], { staff: { rh: 'E4:1.5 D4:0.5 D4:2' } }),
      play('Largo, corto', 'Espera a la «y» del segundo pulso para la corchea.', { rh: 'E4:1.5 D4:0.5 D4:2 D4:1.5 C4:0.5 C4:2', bpm: 66 }, { mode: 'tempo' }),
      play('El puente de Londres', 'Empieza con negra con puntillo y corchea.', { rh: 'G4:1.5 A4:0.5 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2', bpm: 72 }, { mode: 'tempo' }),
    ],
  },
  {
    id: 'u6l3', unit: 6, title: 'El compás de tres',
    steps: [
      info('Un, dos, tres', [
        'En 3/4 caben tres negras por compás. Es el compás del vals: el primer pulso pesa más.',
        'La nota que llena el compás entero es la blanca con puntillo: tres pulsos.',
      ], { staff: { rh: 'E4 E4 E4 E4:3', time: [3, 4] } }),
      play('Vals pequeño', 'Cuenta tres pulsos por compás.', { rh: 'E4 D4 C4 D4:3 E4 F4 G4 E4:3', time: [3, 4], bpm: 84 }, { mode: 'tempo' }),
      play('Vals a dos manos', 'La izquierda marca el primer pulso de cada compás.', { rh: 'E4 D4 C4 D4:3 E4 F4 G4 E4:3 G4:2 E4 D4:2 E4 C4:3', lh: 'C3:3 G3:3 C3:3 C3:3 C3:3 G3:3 C3:3', time: [3, 4], bpm: 80 }, { mode: 'tempo' }),
    ],
  },

  // ── Unidad 7 ────────────────────────────────────────────
  {
    id: 'u7l1', unit: 7, title: 'La y Si',
    steps: [
      info('Más allá del meñique', [
        'Después de Sol vienen La y Si, y luego otra vez Do. Para alcanzar La basta con abrir un poco el meñique.',
      ], { keys: ['A4', 'B4', 'C5'] }),
      play('Campanita del lugar', 'Estira el meñique hasta La y vuelve.', { rh: 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2' }),
    ],
  },
  {
    id: 'u7l2', unit: 7, title: 'La escala de Do mayor',
    steps: [
      info('El paso del pulgar', [
        'Ocho notas y solo cinco dedos: hay que recolocar la mano en marcha.',
        'Al subir con la derecha, toca Do, Re, Mi con 1-2-3 y pasa el pulgar por debajo hasta Fa. Desde ahí sigues con 1-2-3-4-5 hasta el Do agudo.',
        'Al bajar es al revés: 5-4-3-2-1 hasta Fa, y el dedo 3 cruza por encima del pulgar para caer en Mi.',
      ], { keys: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] }),
      play('Subir', 'Pulgar por debajo después de Mi.', { rh: 'C4 D4 E4 F4 G4 A4 B4 C5' }),
      play('Subir y bajar', 'Al bajar, el dedo 3 cruza por encima después de Fa.', { rh: 'C4 D4 E4 F4 G4 A4 B4 C5 C5 B4 A4 G4 F4 E4 D4 C4' }),
    ],
  },
  {
    id: 'u7l3', unit: 7, title: 'La escala con la izquierda',
    steps: [
      info('El mismo truco, en espejo', [
        'La izquierda sube con 5-4-3-2-1 de Do a Sol; entonces el dedo 3 cruza por encima hasta La y termina 3-2-1.',
        'Al bajar: 1-2-3 y el pulgar pasa por debajo hasta Sol.',
      ], { keys: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'], range: ['C3', 'B4'], hand: 'lh' }),
      play('Subir y bajar', 'Despacio y parejo.', { lh: 'C3 D3 E3 F3 G3 A3 B3 C4 C4 B3 A3 G3 F3 E3 D3 C3' }),
      play('Escala a dos manos', 'Las dos manos cruzan en momentos distintos: ve muy despacio.', { rh: 'C4 D4 E4 F4 G4 A4 B4 C5:1', lh: 'C3 D3 E3 F3 G3 A3 B3 C4:1' }),
    ],
  },

  // ── Unidad 8 ────────────────────────────────────────────
  {
    id: 'u8l1', unit: 8, title: 'Sostenidos y bemoles',
    steps: [
      info('Medio paso arriba o abajo', [
        'El sostenido (♯) sube la nota a la tecla inmediatamente a su derecha. El bemol (♭) la baja a la de su izquierda. Casi siempre es una tecla negra.',
        'Fa sostenido es la primera negra del grupo de tres. Si bemol es la última de ese grupo.',
      ], { keys: ['F#4', 'Bb4'] }),
      play('Fa y Fa sostenido', 'Usa un dedo largo (2 o 3) para las negras.', { rh: 'F4 F#4 G4:2 G4 F#4 F4:2' }),
      play('Si y Si bemol', 'El bemol baja a la negra de la izquierda.', { rh: 'A4 Bb4 B4:2 B4 Bb4 A4:2 G4 A4 Bb4 A4 G4:4' }),
    ],
  },
  {
    id: 'u8l2', unit: 8, title: 'La escala de Sol mayor',
    steps: [
      info('Una escala con un sostenido', [
        'Si empiezas la escala en Sol, para que suene igual que la de Do necesitas Fa sostenido en lugar de Fa.',
        'La digitación es la misma que en Do: 1-2-3, pulgar por debajo, 1-2-3-4-5.',
      ], { keys: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'], range: ['C4', 'B5'] }),
      play('Sol mayor', 'El penúltimo sonido es Fa sostenido.', { rh: 'G4 A4 B4 C5 D5 E5 F#5 G5 G5 F#5 E5 D5 C5 B4 A4 G4' }),
    ],
  },
  {
    id: 'u8l3', unit: 8, title: 'La escala de Fa mayor',
    steps: [
      info('Una escala con un bemol', [
        'La escala de Fa necesita Si bemol. Aquí cambia la digitación de la derecha: 1-2-3-4 y pulgar por debajo, para no tocar la negra con el pulgar.',
      ], { keys: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'], range: ['C4', 'B5'] }),
      play('Fa mayor', 'Dedos 1-2-3-4 y luego 1-2-3-4.', { rh: 'F4 G4 A4 Bb4 C5 D5 E5 F5 F5 E5 D5 C5 Bb4 A4 G4 F4' }),
    ],
  },

  // ── Unidad 9 ────────────────────────────────────────────
  {
    id: 'u9l1', unit: 9, title: 'El acorde de Do',
    steps: [
      info('Tres notas a la vez', [
        'Un acorde son varias notas que suenan juntas. El de Do mayor se forma con Do, Mi y Sol: una tecla sí, una no.',
        'En la partitura se escriben apiladas. Baja los tres dedos (1, 3 y 5) de golpe, con la muñeca suelta.',
      ], { keys: ['C4', 'E4', 'G4'], staff: { rh: 'C4 E4 G4 C4+E4+G4' } }),
      play('Del arpegio al acorde', 'Primero las notas de una en una y luego juntas.', { rh: 'C4 E4 G4 E4 C4+E4+G4:4 C4 E4 G4 E4 C4+E4+G4:4' }),
      play('Con la izquierda', 'Dedos 5, 3 y 1.', { lh: 'C3 E3 G3 E3 C3+E3+G3:4 C3+E3+G3:2 C3+E3+G3:2 C3+E3+G3:4' }),
    ],
  },
  {
    id: 'u9l2', unit: 9, title: 'Fa y Sol: los tres acordes',
    steps: [
      info('Cambiar de acorde moviendo poco', [
        'Con Do, Fa y Sol se acompañan miles de canciones. Para no saltar por el teclado, se recolocan las notas.',
        'Desde el acorde de Do en la izquierda: para Fa, deja el Do y sube los otros dos a Fa y La. Para Sol, deja el Sol y baja los otros dos a Si y Re.',
      ], { keys: ['C3', 'F3', 'A3'], range: ['C2', 'B3'], hand: 'lh', staff: { lh: 'C3+E3+G3:2 C3+F3+A3:2 B2+D3+G3:2 C3+E3+G3:2' } }),
      play('Do y Fa', 'El meñique no se mueve.', { lh: 'C3+E3+G3:2 C3+F3+A3:2 C3+E3+G3:2 C3+F3+A3:2 C3+E3+G3:4' }),
      play('Do, Fa, Sol, Do', 'En Sol, el pulgar se queda y los otros dos dedos bajan.', { lh: 'C3+E3+G3:4 C3+F3+A3:4 B2+D3+G3:4 C3+E3+G3:4' }),
    ],
  },
  {
    id: 'u9l3', unit: 9, title: 'Acompañar una melodía',
    steps: [
      info('Melodía y acordes', [
        'Ya tienes todo: la derecha lleva la melodía y la izquierda cambia de acorde al empezar cada compás.',
        'Cuando te salga, pasa al repertorio: las canciones están ordenadas por nivel.',
      ]),
      play('Himno con acordes', 'Un acorde por compás, sin prisa.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:2 D4:2', lh: 'C3+E3+G3:4 B2+D3+G3:4 C3+E3+G3:4 C3+E3+G3:2 B2+D3+G3:2' }),
      play('Ahora a tempo', 'La misma pieza con metrónomo.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:2 C4:2', lh: 'C3+E3+G3:4 B2+D3+G3:4 C3+E3+G3:4 B2+D3+G3:2 C3+E3+G3:2', bpm: 60 }, { mode: 'tempo' }),
    ],
  },
];

// ── Más práctica ────────────────────────────────────────
// Ejercicios extra por lección. Los que llevan "bg" tienen música de fondo: la app toca
// esa pista y en la partitura solo aparecen las notas que te tocan a ti.
const HIMNO_5 = 'E5 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 E5:1.5 D5:0.5 D5:2';
const HIMNO_4 = 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2';
const MARY = 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2';
const CAMPANITA = 'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2';
const CHORDS_CFG = 'C3+E3+G3:4 C3+F3+A3:2 C3+E3+G3:2 C3+F3+A3:2 C3+E3+G3:2 B2+D3+G3:2 C3+E3+G3:2';
const T = { mode: 'tempo' };
const FONDO = 'La música suena sola. Tú tocas solo las notas de la partitura, cuando lleguen a la línea.';

const EXTRA = {
  u1l1: [
    play('Do largo y corto', 'Mantén pulsadas las notas huecas el doble de tiempo.', { rh: 'C4:2 C4:2 C4 C4 C4:2' }),
    play('Con música: el Do de cada compás', FONDO, { bg: HIMNO_5, rh: 'C4:4 C4:4 C4:4 C4:4', bpm: 72 }, T),
  ],
  u1l2: [
    play('Eco', 'Cada nota se repite.', { rh: 'C4 C4 D4 D4 E4 E4 D4:2 E4 D4 C4 D4 C4:4' }),
    play('Escalones', 'Sube un escalón, baja otro.', { rh: 'C4 D4 C4 D4 E4 D4 E4:2 E4 D4 E4 D4 C4:4' }),
    play('Con música: tres notas', FONDO, { bg: 'C3:4 C3:4 G3:4 C3:4', rh: 'E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 D4 C4:2', bpm: 66 }, T),
  ],
  u1l3: [
    play('Al claro de la luna', 'Una canción entera con cinco dedos.', { rh: 'C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4' }),
    play('Zigzag', 'Salta una tecla y vuelve a la de al lado.', { rh: 'C4 E4 D4 F4 E4 G4 F4 D4 C4:4' }),
    play('Con música: Mary tenía un corderito', FONDO, { bg: 'C3:4 C3:4 G3:4 C3:4', rh: MARY, bpm: 72 }, T),
  ],
  u2l1: [
    play('Solo blancas', 'Dos pulsos por nota.', { rh: 'C4:2 D4:2 E4:2 D4:2 C4:2 E4:2 C4:4', bpm: 66 }, T),
    play('Con música: marca el pulso', 'La app toca la melodía. Tú marcas cada pulso, como un tambor.', { bg: HIMNO_5, rh: 'C4 C4 G4 G4 C4 C4 G4 G4 C4 C4 G4 G4 C4 C4 G4:2', bpm: 72 }, T),
  ],
  u2l2: [
    play('Eco con silencios', 'Toca y calla, sin perder la cuenta.', { rh: 'C4 r C4 r D4 D4 E4 r E4 r D4 r C4:2 r:2', bpm: 66 }, T),
    play('Con música: entra a tiempo', 'Espera dos pulsos en silencio antes de cada nota.', { bg: 'C3 G3 E3 G3 C3 G3 E3 G3 C3 G3 E3 G3 C3 G3 E3 G3', rh: 'r:2 E4:2 r:2 G4:2 r:2 E4:2 C4:4', bpm: 72 }, T),
  ],
  u2l3: [
    play('Himno, segunda frase', 'Igual que la primera, pero termina en Do.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:2 C4:2', bpm: 72 }, T),
    play('Mary a tempo', 'Ya la conoces: ahora con el metrónomo.', { rh: MARY, bpm: 76 }, T),
  ],
  u3l1: [
    play('Los espacios: Re y Fa', 'Re cuelga bajo la primera línea; Fa está en el primer espacio.', { rh: 'D4:2 F4:2 D4 F4 D4:2 C4 D4 E4 F4 G4:4' }),
    play('Líneas y espacios', 'Do, Mi y Sol en línea; Re y Fa en espacio.', { rh: 'C4 E4 G4:2 D4 F4 D4:2 E4 G4 E4:2 C4:4' }),
  ],
  u3l2: [
    play('Sube y baja', 'Todo por pasos.', { rh: 'C4 D4 E4 D4 E4 F4 G4 F4 E4 D4 C4 D4 C4:4' }),
    play('Saltos encadenados', 'Mira si la siguiente nota está en línea o en espacio.', { rh: 'C4 E4 G4 E4 D4 F4 D4 F4 E4 C4 E4 G4 C4:4' }),
  ],
  u3l3: [
    play('Tercera lectura', 'Sin nombres. Compara cada nota con la anterior.', { rh: 'C4 D4 E4 C4 D4 E4 F4 D4 E4 F4 G4 E4 C4:4' }, { labels: false }),
    play('Con música: lectura a tempo', 'Sin nombres y con acompañamiento.', { bg: 'C3:4 G3:4 C3:4 C3:4', rh: 'E4:2 G4:2 F4:2 D4:2 E4 D4 C4 D4 C4:4', bpm: 66 }, { mode: 'tempo', labels: false }),
  ],
  u4l1: [
    play('Pasos graves', 'Todo por teclas vecinas.', { lh: 'C3 D3 E3 D3 E3 F3 G3 F3 E3 D3 C3 D3 C3:4' }),
    play('Con música: el bajo del Himno', 'La app toca la melodía. Tú pones el bajo con la izquierda.', { bg: HIMNO_4, lh: 'C3:4 G3:4 C3:4 C3:2 G3:2', bpm: 72 }, T),
  ],
  u4l2: [
    play('Al claro de la luna, en grave', 'La misma canción, ahora con la izquierda.', { lh: 'C3 C3 C3 D3 E3:2 D3:2 C3 E3 D3 D3 C3:4' }),
    play('Saltos a tempo', 'Dedos 5, 3 y 1.', { lh: 'C3 E3 G3 E3 C3 E3 G3:2 G3 E3 C3 E3 C3:4', bpm: 66 }, T),
  ],
  u4l3: [
    play('Eco entre manos', 'La izquierda repite lo que hace la derecha.', { rh: 'C4 E4 G4:2 r:4 G4 E4 C4:2 r:4', lh: 'r:4 C3 E3 G3:2 r:4 G3 E3 C3:2' }),
    play('Turnos cortos', 'Dos notas cada mano.', { rh: 'C4 D4 r:2 E4 F4 r:2 G4:4 r:4', lh: 'r:2 C3 D3 r:2 E3 F3 r:4 G3:2 C3:2' }),
  ],
  u5l1: [
    play('Mary con bajo', 'Una nota larga en la izquierda por compás.', { rh: MARY, lh: 'C3:4 C3:4 G3:4 C3:4' }),
    play('Al claro de la luna con bajo', 'La izquierda cambia a mitad de compás.', { rh: 'C4 C4 C4 D4 E4:2 D4:2 C4 E4 D4 D4 C4:4', lh: 'C3:4 C3:2 G3:2 C3:2 G3:2 C3:4' }),
  ],
  u5l2: [
    play('Saltos en paralelo', 'Las dos manos saltan a la vez.', { rh: 'C4 E4 G4 E4 C4:4 G4 E4 C4 E4 C4:4', lh: 'C3 E3 G3 E3 C3:4 G3 E3 C3 E3 C3:4' }),
    play('Espejo con saltos', 'Los mismos dedos en las dos manos.', { rh: 'C4 E4 G4:2 G4 E4 C4:2', lh: 'G3 E3 C3:2 C3 E3 G3:2' }),
  ],
  u5l3: [
    play('Himno, segunda frase', 'Termina en Do en las dos manos.', { rh: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:2 C4:2', lh: 'C3:4 G3:4 C3:4 G3:2 C3:2', bpm: 66 }, T),
    play('El puente de Londres', 'Versión sencilla a dos manos.', { rh: 'G4 G4 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2', lh: 'C3:4 C3:4 G3:4 C3:4', bpm: 72 }, T),
  ],
  u6l1: [
    play('Corcheas repetidas', 'Dos toques iguales por pulso.', { rh: 'C4:0.5 C4:0.5 D4:0.5 D4:0.5 E4:2 E4:0.5 E4:0.5 D4:0.5 D4:0.5 C4:2', bpm: 60 }, T),
    play('Con música: responde a la app', 'La app canta el principio de Fray Santiago y tú contestas con las campanas.', { bg: 'C5 D5 E5 C5 C5 D5 E5 C5 r:4 r:4', rh: 'r:4 r:4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4', bpm: 66 }, T),
  ],
  u6l2: [
    play('Himno con puntillo', 'Ahora con el ritmo de verdad en el cuarto compás.', { rh: HIMNO_4, bpm: 72 }, T),
    play('Cascabel', 'El puntillo está en el tercer compás.', { rh: 'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4', bpm: 80 }, T),
  ],
  u6l3: [
    play('Vals de pasos', 'Tres negras y una nota de tres pulsos.', { rh: 'C4 D4 E4 F4:3 E4 D4 C4 D4:3 E4 F4 G4 C4:3', time: [3, 4], bpm: 84 }, T),
    play('Con música: el bajo de Noche de paz', 'La app toca la melodía. Tú, una nota por compás.', { bg: 'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3', lh: 'C3:3 C3:3 C3:3 C3:3 G3:3 G3:3 C3:3 C3:3', time: [3, 4], bpm: 80 }, T),
  ],
  u7l1: [
    play('Hasta el La', 'Abre el meñique sin mover la mano.', { rh: 'C4 D4 E4 F4 G4 A4 G4:2 A4 G4 F4 E4 D4:2 C4:2' }),
    play('Campanita, segunda parte', 'Aquí no hace falta estirarse.', { rh: 'G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2' }),
  ],
  u7l2: [
    play('Escala en corcheas', 'Igual, pero más ligera.', { rh: 'C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:0.5' }),
    play('Con música: la escala acompañada', FONDO, { bg: 'C3+G3:4 C3+G3:4 G2+G3:4 C3+G3:4', rh: 'C4 D4 E4 F4 G4 A4 B4 C5 C5 B4 A4 G4 F4 E4 D4 C4', bpm: 72 }, T),
  ],
  u7l3: [
    play('Medio camino', 'Hasta La y vuelta: el dedo 3 cruza por encima.', { lh: 'C3 D3 E3 F3 G3 A3 G3:2 A3 G3 F3 E3 D3:2 C3:2' }),
    play('Movimiento contrario', 'La derecha sube y la izquierda baja.', { rh: 'C4 D4 E4 F4 G4:4', lh: 'C3 B2 A2 G2 F2:4' }),
  ],
  u8l1: [
    play('Do sostenido y Mi bemol', 'Las dos negras del grupo de dos.', { rh: 'C4 C#4 D4:2 E4 Eb4 D4:2 C4 C#4 D4 Eb4 E4:4' }),
    play('Las tres negras', 'Fa, Sol y La sostenidos, con los dedos 2, 3 y 4.', { rh: 'F#4 G#4 A#4:2 A#4 G#4 F#4:2' }),
  ],
  u8l2: [
    play('Melodía en Sol', 'Recuerda: Fa es sostenido.', { rh: 'G4 A4 B4 G4 B4 C5 D5:2 D5 E5 F#5 E5 D5 B4 G4:2' }),
    play('Minueto en Sol: el comienzo', 'Una pieza de verdad en Sol mayor.', { rh: 'D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4', time: [3, 4] }),
  ],
  u8l3: [
    play('Melodía en Fa', 'Recuerda: Si es bemol.', { rh: 'F4 G4 A4 F4 A4 Bb4 C5:2 C5 Bb4 A4 G4 F4:4' }),
    play('Fa mayor con la izquierda', 'Dedos 5-4-3-2-1 y luego 3-2-1.', { lh: 'F2 G2 A2 Bb2 C3 D3 E3 F3 F3 E3 D3 C3 Bb2 A2 G2 F2' }),
  ],
  u9l1: [
    play('Acordes a tempo', 'Los tres dedos bajan a la vez.', { rh: 'C4+E4+G4:2 C4+E4+G4:2 C4+E4+G4:4 C4+E4+G4 C4+E4+G4 C4+E4+G4:2 C4+E4+G4:4', bpm: 60 }, T),
    play('Con música: acompaña con Do', 'Un acorde por compás mientras la app toca la melodía.', { bg: 'E5 G5 C5 G5 E5 G5 C5:2 G5 E5 C5 E5 C5:4', lh: 'C3+E3+G3:4 C3+E3+G3:4 C3+E3+G3:4 C3+E3+G3:4', bpm: 66 }, T),
  ],
  u9l2: [
    play('Do y Sol', 'El pulgar se queda en Sol.', { lh: 'C3+E3+G3:2 B2+D3+G3:2 C3+E3+G3:2 B2+D3+G3:2 C3+E3+G3:4' }),
    play('Con música: acompaña Campanita', 'La app toca la melodía. Tú cambias de acorde.', { bg: 'C5 C5 G5 G5 A5 A5 G5:2 F5 F5 E5 E5 D5 D5 C5:2', lh: CHORDS_CFG, bpm: 66 }, T),
  ],
  u9l3: [
    play('Mary con acordes', 'Un acorde por compás.', { rh: MARY, lh: 'C3+E3+G3:4 C3+E3+G3:4 B2+D3+G3:4 C3+E3+G3:4' }),
    play('Campanita con acordes', 'Tres acordes distintos: Do, Fa y Sol.', { rh: CAMPANITA, lh: CHORDS_CFG }),
  ],
};
for (const lesson of LESSONS) lesson.steps.push(...(EXTRA[lesson.id] || []));

export const lessonById = (id) => LESSONS.find((l) => l.id === id);
