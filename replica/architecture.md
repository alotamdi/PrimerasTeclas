# Arquitectura: Primeras Teclas

## Stack

| capa | elección | por qué |
| --- | --- | --- |
| app | HTML + módulos ES sin compilación | cero dependencias, se sirve como archivos estáticos |
| entrada | Web MIDI API | Chrome en Android reconoce pianos USB; sin módulos nativos |
| sonido | Web Audio API | sintetizador propio, sin muestras con licencia |
| notación | Canvas 2D | pentagrama dibujado a mano, sin fuentes musicales |
| datos | `localStorage` | progreso local, sin cuentas |
| instalación | manifiesto + service worker | se añade a la pantalla de inicio y funciona sin conexión |
| alojamiento | cualquier host estático con HTTPS | Web MIDI exige contexto seguro |

Sin base de datos ni API: el esquema SQL y las rutas de servidor del método no aplican.

## Módulos

```
index.html, styles.css, manifest.webmanifest, sw.js, icon.svg
js/notation.js   texto compacto -> eventos con tiempo (beats)
js/midi.js       acceso, dispositivos, note on/off
js/audio.js      sintetizador y metrónomo
js/staff.js      dibujo del pentagrama y cursor
js/keyboard.js   teclado en pantalla y teclado del ordenador
js/player.js     motor: modos esperar / a tempo / escuchar, puntuación
js/store.js      progreso y ajustes
js/data/lessons.js, js/data/songs.js
js/app.js        rutas y pantallas
tests/           validación de datos y del motor (node --test)
```

## Formato de música

`"C4:1 D4:1 E4+G4:2 r:1"`: nota o acorde, dos puntos, duración en negras. Cada pista (`rh`, `lh`) debe sumar un número entero de compases; lo comprueban las pruebas.

## Partes que muerden

- **Latencia:** el audio de respuesta suena al recibir la nota; la evaluación usa el reloj de `performance.now()`.
- **Ventana de acierto:** ±180 ms perfecto, ±350 ms aceptable en modo a tempo.
- **Desconexión en caliente:** `statechange` actualiza el estado y la práctica sigue con el teclado en pantalla.
- **Contexto seguro:** en el móvil hace falta HTTPS o `adb reverse` hacia `localhost`.

## Orden de construcción

1. Porción vertical: una canción, modo esperar, teclado en pantalla.
2. MIDI, modo a tempo, resultado y estrellas.
3. Curso y repertorio completos.
4. Instalación sin conexión.
