const fs = require("fs");

// 1. Baca versionName terbaru dari android/app/build.gradle
const gradlePath = "android/app/build.gradle";
const gradle = fs.readFileSync(gradlePath, "utf8");
const match = gradle.match(/versionName\s+["']([^"']+)["']/);
if (!match) {
  console.error("Gagal membaca versionName dari build.gradle!");
  process.exit(1);
}
const versi = match[1];

// 2. Perbarui versi fallback web di script.js (APK tetap membaca getVersionName() secara dinamis)
let script = fs.readFileSync("script.js", "utf8");
script = script.replace(
  /(var VERSI_FALLBACK_WEB\s*=\s*["'])[^"']*(['"])/,
  "$1" + versi + "$2"
);
fs.writeFileSync("script.js", script);

// 3. Perbarui nama cache di sw.js agar Service Worker tidak mengunci versi lama
if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  sw = sw.replace(
    /(CACHE_NAME\s*=\s*["'])[^"']+(["'])/,
    "$1ngobrolyuk-v" + versi + "$2"
  );
  fs.writeFileSync("sw.js", sw);
}

console.log("✅ Berhasil sinkron ke versi:", versi);