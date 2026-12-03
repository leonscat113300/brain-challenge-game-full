#!/bin/bash
# Manual APK build for Brain Challenge (no Gradle).
# usage: build.sh <fa|en>
set -e
export JAVA_HOME=/home/z/jdk/jdk17
export PATH=$JAVA_HOME/bin:$PATH
export ANDROID_HOME=/home/z/android-sdk
BT=$ANDROID_HOME/build-tools/34.0.0
AJAR=$ANDROID_HOME/platforms/android-34/android.jar
ROOT=/home/z/my-project/apk-android
V=$1
[ "$V" = "fa" ] || [ "$V" = "en" ] || { echo "usage: build.sh fa|en"; exit 1; }

PKG=com.brainchallenge.$V
WORK=$ROOT/build-$V
OUT=$ROOT/dist
SRC_OUT=/home/z/my-project/apk-build/out-$V
rm -rf "$WORK"; mkdir -p "$WORK/res/values" "$WORK/java/com/brainchallenge/$V" "$WORK/assets/www" "$OUT"

# ---- assets: static export ----
cp -r "$SRC_OUT"/* "$WORK/assets/www/"

# ---- manifest ----
cat > "$WORK/AndroidManifest.xml" << EOF
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="$PKG"
    android:versionCode="1"
    android:versionName="1.0">
    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="34"/>
    <application
        android:label="@string/app_name"
        android:icon="@mipmap/ic_launcher"
        android:theme="@android:style/Theme.Material.Light.NoActionBar"
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="false">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout">
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

# ---- strings ----
if [ "$V" = "fa" ]; then
  NAME='چالش مغز'
else
  NAME='Brain Challenge'
fi
cat > "$WORK/res/values/strings.xml" << EOF
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">$NAME</string>
</resources>
EOF

# ---- icons from public icons ----
python3 - "$SRC_OUT" "$WORK/res" << 'PYEOF'
import sys, os
from PIL import Image
src = sys.argv[1]; res = sys.argv[2]
img = Image.open(os.path.join(src, 'icon-512.png')).convert('RGBA')
for dpi, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    d = os.path.join(res, 'mipmap-' + dpi)
    os.makedirs(d, exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(os.path.join(d, 'ic_launcher.png'))
print('icons done')
PYEOF

# ---- java ----
sed -e "s/PKG/$V/g" -e "s/LANG/$V/g" "$ROOT/MainActivity.template.java" > "$WORK/java/com/brainchallenge/$V/MainActivity.java"

# ---- compile resources ----
cd "$WORK"
$BT/aapt2 compile --dir res -o compiled.flata
$BT/aapt2 link -o base.apk -I "$AJAR" --manifest AndroidManifest.xml -A assets --java gen --auto-add-overlay compiled.flata

# ---- compile java + dex ----
mkdir -p classes dex
$JAVA_HOME/bin/javac --release 8 -classpath "$AJAR" -d classes gen/com/brainchallenge/$V/R.java java/com/brainchallenge/$V/MainActivity.java 2> javac.log || { cat javac.log; exit 1; }
$BT/d8 --min-api 24 --output dex $(find classes -name '*.class')

# ---- package ----
cd dex && zip -q -j ../base.apk classes.dex && cd ..
$BT/zipalign -f 4 base.apk aligned.apk

# ---- sign ----
if [ ! -f "$ROOT/debug.keystore" ]; then
  $JAVA_HOME/bin/keytool -genkeypair -keystore "$ROOT/debug.keystore" -alias brainchallenge \
    -storepass brainchallengestore -keypass brainchallengekey -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Brain Challenge,O=BrainChallenge,C=IR" >/dev/null 2>&1
fi
$BT/apksigner sign --ks "$ROOT/debug.keystore" --ks-pass pass:brainchallenge \
  --out "$OUT/brain-challenge-$V.apk" aligned.apk
$BT/apksigner verify "$OUT/brain-challenge-$V.apk" && echo "VERIFIED: $OUT/brain-challenge-$V.apk"
ls -la "$OUT/brain-challenge-$V.apk"
