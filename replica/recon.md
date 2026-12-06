# Recon: app de aprendizaje de piano

Referencia: Simply Piano (Simply / JoyTunes). Nombre de trabajo del clon: **Primeras Teclas** (provisional, pendiente de `/replica-brand`).

## Alcance

- **App y plataforma:** app móvil de aprendizaje de piano; el clon es una web instalable (PWA) pensada para Chrome en Android.
- **Porción:** el bucle central: conectar el piano, seguir un curso desde cero, tocar canciones por nivel con evaluación en tiempo real.
- **Para quién:** uso propio del usuario.

## Fuentes

Solo fuentes públicas. No se ha usado ninguna cuenta ni se ha leído código de la app.

| fuente | url | qué aporta |
| --- | --- | --- |
| ficha App Store | https://apps.apple.com/gb/app/id1019442026 | cursos por nivel, lectura de partitura, dos manos, ritmo ajustable en canciones, entrenamientos de 5 min, modelo de suscripción |
| reseña independiente | https://americansongwriter.com/simply-piano-review/ | dos rutas (solista y acordes), la biblioteca se desbloquea a mitad del primer curso, MIDI más preciso que micrófono |

Capturas de referencia: ninguna guardada. El diseño del clon es propio, así que `replica-diff` solo puntúa funciones, no maquetación.

## Pantallas

| ID | pantalla | ruta | propósito | componentes | estados |
| --- | --- | --- | --- | --- | --- |
| S01 | Curso | `#/` | ruta de unidades y lecciones | cabecera, tarjeta de unidad, fila de lección, estrellas | bloqueada, disponible, completada |
| S02 | Canciones | `#/canciones` | repertorio por nivel | pestañas de nivel, tarjeta de canción | sin tocar, con estrellas |
| S03 | Lección | `#/leccion/:id` | pasos: explicación y ejercicios | tarjeta de teoría, pentagrama, teclado | teoría, ejercicio, fin |
| S04 | Práctica | `#/cancion/:id` | tocar con evaluación | pentagrama, teclado, barra de control, contador | preparado, cuenta atrás, tocando, pausa |
| S05 | Resultado | (panel) | precisión, estrellas, repetir | panel, estrellas, botones | 0 a 3 estrellas |
| S06 | Conexión | `#/piano` | estado MIDI y prueba de teclas | lista de dispositivos, teclado de prueba | sin soporte, sin permiso, sin dispositivo, conectado |
| S07 | Ajustes | `#/ajustes` | nombres de nota, sonido, borrar progreso | interruptores, botón de peligro | — |

## Flujos

```
F01 Conectar el piano
    S06 conexión -> permitir MIDI -> pulsar una tecla -> se ilumina
    borde: navegador sin Web MIDI, permiso denegado, cable desconectado a mitad
F02 Hacer una lección
    S01 curso -> S03 teoría -> S03 ejercicio (espera la nota correcta) -> S05 resultado -> siguiente desbloqueada
    borde: nota equivocada, salir a mitad, sin piano (teclado en pantalla)
F03 Tocar una canción
    S02 canciones -> S04 práctica -> elegir modo, mano y tempo -> tocar -> S05 resultado
    borde: pausa, reinicio, tempo lento, solo una mano
F04 Escuchar antes de tocar
    S04 -> escuchar -> la app reproduce y el cursor avanza
F05 Retomar progreso
    cerrar y abrir -> lecciones y estrellas siguen ahí
```

Clics en el camino feliz de F03: 3 (canción, tocar, primera nota).

## Componentes

Botón (primario, secundario, fantasma, peligro), pestañas, tarjeta, fila de lista, insignia de nivel, estrellas, pentagrama (lienzo), teclado en pantalla, control deslizante de tempo, selector segmentado, aviso de estado MIDI, panel modal.

## Modelo de datos inferido

```
Lesson    id, unit, title, steps[] (teoría | ejercicio)         confianza: alta (ficha: cursos por nivel)
Exercise  title, bpm, time, tracks {rh, lh}, hint               confianza: media
Song      id, title, composer, level, bpm, time, key, tracks    confianza: alta
Progress  lessons{id: stars}, songs{id: {stars, best}}          confianza: alta
Settings  noteNames (latina | inglesa), sound, hintLabels       confianza: media
```

Sin servidor: todo vive en el dispositivo.

## No se clona

- **Catálogo de canciones con licencia:** se sustituye por obras de dominio público.
- **Reconocimiento por micrófono:** fuera de alcance; la entrada es MIDI o teclado en pantalla.
- **Vídeos de profesores, cuentas, suscripción, perfiles familiares:** fuera de alcance.
- **Nombre, logotipo, ilustraciones, textos y colores del original:** nunca.

## Tamaño

7 pantallas, 5 flujos, 5 entidades. Partes difíciles: dibujo del pentagrama, sincronía de la evaluación con el tempo, latencia del audio. Tamaño **M**.
