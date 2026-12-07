# Primeras Teclas

App web instalable para aprender piano desde cero con un teclado MIDI. Nombre provisional.

## Probarla en el ordenador

```
node server.mjs
```

Abre `http://localhost:5173` en Chrome o Edge. Conecta el piano por USB y pulsa **Conectar piano**.
Sin piano puedes tocar con el teclado en pantalla o con el del ordenador: fila `Q W E R T Y U I` para las blancas desde el Do central, y `Z X C V B N M` para la octava grave.

## Usarla en Android

Web MIDI solo funciona en páginas servidas por HTTPS. Sube esta carpeta tal cual a cualquier alojamiento estático con HTTPS, ábrela en Chrome y elige **Añadir a pantalla de inicio**. El piano se conecta con un cable USB y, si hace falta, un adaptador OTG.

## APK para Android

`PrimerasTeclas.apk` instala la app en una tablet o un móvil con Android 6 o superior. No necesita servidor ni internet: lleva la app dentro y lee el piano con la API MIDI de Android.

Para regenerarlo tras un cambio (Git Bash):

```
bash android/compilar.sh
```

Usa el JDK 17 de `~/.jdks` y el Android SDK de `%LOCALAPPDATA%\Android\Sdk`. Conserva `android/firma.keystore`: con la misma firma, una versión nueva se instala encima sin perder el progreso. El número de versión está en `android/version.properties`.

## Pruebas

```
node --test tests/
```

Comprueban que cada canción y ejercicio llena compases enteros, que el motor puntúa bien en los tres modos, y la racha, el repaso de fallos, la digitación y la lectura de archivos MIDI.

## Contenido

- `js/data/lessons.js`: dos rutas. Curso principal (11 unidades, 33 lecciones) y Acordes (3 unidades, 9 lecciones).
- `js/data/songs.js`: 24 obras de dominio público en tres niveles, en arreglos propios.
- `js/screens/`: una pantalla por archivo. `js/ui/`: lo común (práctica, recorrido de pasos, navegación).
- `pruebas/escala.mid`: archivo MIDI pequeño para probar la importación en un dispositivo.
- `replica/`: mapa de reconocimiento, arquitectura, tokens de diseño y matriz de paridad.

## Pendiente

- Probar en la tablet el selector de archivos (importar MIDI, guardar y restaurar la copia de seguridad).
- Escuchar las canciones y los ejercicios nuevos con un piano: están revisados sobre el papel, no de oído.
- Nombre definitivo y comprobación de marca.

## Versiones

- El código está en git; cada actualización es un commit con su etiqueta (`v1.2`, `v1.3`…).
- Para publicar una versión nueva: sube `VERSION_CODE` y `VERSION_NAME` en `android/version.properties`, ejecuta `bash android/compilar.sh` y haz commit. El APK queda copiado en `versiones/PrimerasTeclas-<versión>.apk`.
- `android/firma.keystore` no se sube a git. Guarda una copia aparte: sin esa clave las actualizaciones no se instalan encima de la app ya instalada.
