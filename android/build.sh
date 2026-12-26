#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17}"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$JAVA_HOME/bin:$sdk/build-tools/35.0.0:$PATH"
jar="$sdk/platforms/android-36/android.jar"
node build.mjs
node android/prepare.mjs
mkdir -p tmp/classes installers
javac --release 11 -cp "$jar" -d tmp/classes android/TableActivity.java tmp/HomeHosts.java
d8 --min-api 26 --lib "$jar" --output tmp tmp/classes/ie/riverwise/practice/*.class
aapt package -f -M android/AndroidManifest.xml -I "$jar" -S tmp/res -A public -F tmp/app.apk
(cd tmp && zip -q app.apk classes.dex)
zipalign -f 4 tmp/app.apk tmp/aligned.apk
sign_args=()
if [[ -n "${RIVERWISE_STORE_PASS:-}" ]]; then sign_args=(--ks-pass env:RIVERWISE_STORE_PASS); fi
apksigner sign --ks "${RIVERWISE_KEYSTORE:-$HOME/.android/debug.keystore}" "${sign_args[@]}" --out installers/Riverwise.apk tmp/aligned.apk
apksigner verify --verbose installers/Riverwise.apk
aapt dump badging installers/Riverwise.apk | head -8
