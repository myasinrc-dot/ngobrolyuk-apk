const fs = require("fs");
const gradle = fs.readFileSync("android/app/build.gradle", "utf8");
const match = gradle.match(/versionName\s+["']([^"']+)["']/);
const versi = match[1];
let script = fs.readFileSync("script.js", "utf8");
script = script.replace(
  /var VERSI_APLIKASI_SAAT_INI\s*=\s*["'][^"']*["'];/,
  'var VERSI_APLIKASI_SAAT_INI = "' + versi + '";'
);
fs.writeFileSync("script.js", script);
console.log("Berhasil sinkron ke versi:", versi);