#!/usr/bin/env bash
# Genera PrimerasTeclas.apk sin Gradle: aapt2 + javac + d8 + zipalign + apksigner.
# Uso (Git Bash):  bash android/compilar.sh
# La versión se lee de android/version.properties: súbela antes de compilar una actualización.
# Cada APK queda además copiado en versiones/PrimerasTeclas-<versión>.apk.
set -euo pipefail
cd "$(dirname "$0")/.."

export JAVA_HOME="${JAVA_HOME:-$(ls -d "$HOME"/.jdks/jdk-17* | tail -1)}"
SDK="${ANDROID_SDK_ROOT:-$LOCALAPPDATA/Android/Sdk}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
PATH="$JAVA_HOME/bin:$PATH"
FILE_CODE=$(grep "^VERSION_CODE=" android/version.properties | cut -d= -f2 | tr -d '\r')
FILE_NAME=$(grep "^VERSION_NAME=" android/version.properties | cut -d= -f2 | tr -d '\r')
VERSION_CODE="${VERSION_CODE:-$FILE_CODE}"
VERSION_NAME="${VERSION_NAME:-$FILE_NAME}"
OUT=android/build
KS=android/firma.keystore

rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/assets/www"

# 1. La app web va dentro del APK
node empaquetar.mjs >/dev/null
cp -r dist/. "$OUT/assets/www/"
rm -f "$OUT/assets/www/sw.js"

# 2. Recursos y manifiesto
"$BT/aapt2" compile --dir android/res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/app.unaligned.apk" -I "$JAR" --manifest android/AndroidManifest.xml \
  --java "$OUT/gen" --min-sdk-version 23 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" "$OUT/res.zip"

# 3. Código Java -> dex
javac -Xlint:-options --release 8 -classpath "$JAR" -d "$OUT/classes" \
  $(find android/src "$OUT/gen" -name '*.java')
"$BT/d8.bat" --lib "$JAR" --min-api 23 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
(cd "$OUT/dex" && "$JAVA_HOME/bin/jar" uf ../app.unaligned.apk classes.dex)
# Los assets se añaden con jar: aapt2 en Windows los guarda con barras invertidas y Android no los encuentra.
(cd "$OUT" && "$JAVA_HOME/bin/jar" uf app.unaligned.apk assets)

# 4. Alinear y firmar. La misma firma permite actualizar la app sin desinstalarla: conserva el almacén.
"$BT/zipalign" -f -p 4 "$OUT/app.unaligned.apk" "$OUT/app.aligned.apk"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass primerasteclas -keypass primerasteclas -alias app \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Primeras Teclas" >/dev/null 2>&1
fi
"$BT/apksigner.bat" sign --ks "$KS" --ks-pass pass:primerasteclas --key-pass pass:primerasteclas \
  --out PrimerasTeclas.apk "$OUT/app.aligned.apk"
rm -f PrimerasTeclas.apk.idsig
"$BT/apksigner.bat" verify --print-certs PrimerasTeclas.apk | head -2
mkdir -p versiones
cp PrimerasTeclas.apk "versiones/PrimerasTeclas-$VERSION_NAME.apk"
ls -la PrimerasTeclas.apk "versiones/PrimerasTeclas-$VERSION_NAME.apk"
