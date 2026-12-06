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

Usa el JDK 17 de `~/.jdks` y el Android SDK de `%LOCALAPPDATA%\Android\Sdk`. Conserva `android/firma.keystore`: con la misma firma, una versión nueva se instala encima sin perder el progreso. Para publicar una actualización sube el número: `VERSION_CODE=2 bash android/compilar.sh`.

## Pruebas

```
node --test tests/
```

Comprueban que cada canción y ejercicio llena compases enteros y que el motor puntúa bien en los tres modos.

## Contenido

- `js/data/lessons.js`: 9 unidades, 27 lecciones.
- `js/data/songs.js`: 17 obras de dominio público en tres niveles, en arreglos propios.
- `replica/`: mapa de reconocimiento, arquitectura, tokens de diseño y matriz de paridad.

## Pendiente

- Probar con un piano real, en ordenador y en Android.
- Publicar con HTTPS y comprobar la instalación y el uso sin conexión.
- Nombre definitivo y comprobación de marca.

## Versiones

- El código está en git; cada actualización es un commit con su etiqueta (`v1.2`, `v1.3`…).
- Para publicar una versión nueva: sube `VERSION_CODE` y `VERSION_NAME` en `android/version.properties`, ejecuta `bash android/compilar.sh` y haz commit. El APK queda copiado en `versiones/PrimerasTeclas-<versión>.apk`.
- `android/firma.keystore` no se sube a git. Guarda una copia aparte: sin esa clave las actualizaciones no se instalan encima de la app ya instalada.
