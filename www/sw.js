var DB_URL = "https://ngobrolyuk-82385-default-rtdb.asia-southeast1.firebasedatabase.app";
var CLOUDFLARE_WORKER_URL = "https://ngobrolyuk-push-vercel.vercel.app/api/send";

importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBVC_rP50T1RMhk_P5pEP_D5B0JIp7FHuY",
  authDomain: "ngobrolyuk-82385.firebaseapp.com",
  databaseURL: "https://ngobrolyuk-82385-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ngobrolyuk-82385",
  storageBucket: "ngobrolyuk-82385.firebasestorage.app",
  messagingSenderId: "545703348184",
  appId: "1:545703348184:web:c6e8caf5e4dca4bc64d4ad"
});

var messaging = firebase.messaging();
var nomorAktifSw = "";
var timerDeringSw = null;

self.addEventListener("install", function(event) {
  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(namaCacheList) {
      return Promise.all(
        namaCacheList.map(function(namaCache) {
          if (namaCache === "ngobrolyuk-meta-v1") return Promise.resolve(); return caches.delete(namaCache);
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function(event) {
  var req = event.request;
  if (req.method !== "GET" || req.url.indexOf("firebasedatabase.app") !== -1) {
    return;
  }
  if (req.mode === "navigate" || req.url.indexOf("index.html") !== -1) {
    event.respondWith(
      fetch(new Request(req.url, { cache: "reload" })).catch(function() {
        return caches.match(req);
      })
    );
    return;
  }
  var opsiFetch = (req.url.indexOf(".js") !== -1 || req.url.indexOf(".css") !== -1)
    ? { cache: "no-store" }
    : {};
  event.respondWith(
    fetch(req, opsiFetch).catch(function() {
      return caches.match(req);
    })
  );
});

function simpanNomorPersistenSw(no) {
  if (!no) return Promise.resolve();
  nomorAktifSw = no;
  return caches.open("ngobrolyuk-meta-v1").then(function(c) {
    return c.put("/__nomor_aktif__", new Response(String(no)));
  }).catch(function() {});
}

function bacaNomorPersistenSw() {
  if (nomorAktifSw) return Promise.resolve(nomorAktifSw);
  return caches.open("ngobrolyuk-meta-v1").then(function(c) {
    return c.match("/__nomor_aktif__");
  }).then(function(res) {
    return res ? res.text() : "";
  }).then(function(txt) {
    if (txt) nomorAktifSw = txt.trim();
    return nomorAktifSw;
  }).catch(function() { return ""; });
}

self.addEventListener("message", function(event) {
  var data = event.data || {};
  if (data.jenis === "set_nomor_sw" && data.nomor) {
    simpanNomorPersistenSw(data.nomor);
  }
  if (data.jenis === "hentikan_dering_sw") {
    hentikanLoopDeringSw();
  }
});

function hentikanLoopDeringSw() {
  if (timerDeringSw) {
    clearInterval(timerDeringSw);
    timerDeringSw = null;
  }
  self.registration.getNotifications({ tag: "ngobrolyuk-panggilan-masuk" }).then(function(list) {
    list.forEach(function(n) { n.close(); });
  });
}

// Menangani sinyal FCM data-only saat aplikasi ditutup total atau HP terkunci
function prosesJadwalLatarBelakangSw() {
  if (!nomorAktifSw) return Promise.resolve();
  var urlJadwal = DB_URL + "/jadwal_pesan/" + encodeURIComponent(nomorAktifSw) + ".json";
  return fetch(urlJadwal).then(function(r) { return r.json(); }).then(function(dataJ) {
    if (!dataJ) return;
    var now = Date.now();
    var keys = Object.keys(dataJ);
    var tugas = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var it = dataJ[k];
      if (it && it.waktuKirim && it.waktuKirim <= now) {
        var d = new Date();
        var jam = (d.getHours() < 10 ? "0" : "") + d.getHours() + "." + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes();
        var payload = {
          pengirimNomor: nomorAktifSw,
          pengirimNama: it.pengirimNama || nomorAktifSw,
          teks: it.teks,
          waktu: jam,
          timestamp: now
        };
        var pathKirim = "";
        if (it.tipeTarget === "grup") {
          pathKirim = "/chat_grup/" + encodeURIComponent(it.kontakTarget) + ".json";
        } else {
          payload.dibaca = false;
          var urut = [nomorAktifSw, it.kontakTarget].sort();
          pathKirim = "/chat_pribadi/" + encodeURIComponent(urut[0] + "_" + urut[1]) + ".json";
        }
        tugas.push(
          fetch(DB_URL + pathKirim, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }).then(function() {
            return fetch(DB_URL + "/jadwal_pesan/" + encodeURIComponent(nomorAktifSw) + "/" + encodeURIComponent(k) + ".json", { method: "DELETE" });
          })
        );
        if (it.tipeTarget !== "grup" && CLOUDFLARE_WORKER_URL) {
          tugas.push(
            fetch(CLOUDFLARE_WORKER_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                nomorTujuan: it.kontakTarget,
                judul: it.pengirimNama || nomorAktifSw,
                isi: it.teks,
                targetId: nomorAktifSw,
                targetTipe: "pribadi",
                namaPenerima: it.kontakTarget
              })
            }).catch(function() {})
          );
        }
      }
    }
    return Promise.all(tugas);
  }).catch(function() {});
}

self.addEventListener("sync", function(event) {
  if (event.tag === "ngobrolyuk-jadwal-sync") {
    event.waitUntil(prosesJadwalLatarBelakangSw());
  }
});

self.addEventListener("periodicsync", function(event) {
  if (event.tag === "ngobrolyuk-jadwal-periodic") {
    event.waitUntil(prosesJadwalLatarBelakangSw());
  }
});

messaging.onBackgroundMessage(function(payload) {
  var data = (payload && payload.data) ? payload.data : {};
  return bacaNomorPersistenSw().then(function(noTersimpan) {
    var penerima = data.nomorPenerima || noTersimpan || nomorAktifSw;
  var targetId = data.targetId || "";
  var isiPesan = data.isi || "Pesan baru masuk";
  var adalahPanggilan = isiPesan.indexOf("Panggilan Suara Masuk") !== -1 || isiPesan.indexOf("Panggilan Video Masuk") !== -1;

  prosesJadwalLatarBelakangSw();

  if (!adalahPanggilan && penerima && targetId) {
    var urutMute = [penerima, targetId].sort();
    var idRuangPribadi = urutMute[0] + "_" + urutMute[1];
    return fetch(DB_URL + "/kontak_user/" + encodeURIComponent(penerima) + "/" + encodeURIComponent(targetId) + "/dibisukan.json")
      .then(function(r) { return r.json(); })
      .then(function(muteData) {
        var diMute = (muteData === true || muteData === "true");
        if (diMute) {
          return Promise.resolve();
        }
        return tampilkanPopUpHeadsUp({
          judul: data.judul || "NgobrolYuk",
          isi: isiPesan,
          targetId: targetId,
          targetTipe: data.targetTipe || "pribadi",
          nomorPenerima: penerima,
          namaPenerima: data.namaPenerima || penerima
        });
      })
      .catch(function() {
        return tampilkanPopUpHeadsUp({
          judul: data.judul || "NgobrolYuk",
          isi: isiPesan,
          targetId: targetId,
          targetTipe: data.targetTipe || "pribadi",
          nomorPenerima: penerima,
          namaPenerima: penerima
        });
      });
  }

      return tampilkanPopUpHeadsUp({
      judul: data.judul || "NgobrolYuk",
      isi: isiPesan,
      targetId: targetId,
      targetTipe: data.targetTipe || "pribadi",
      nomorPenerima: penerima,
      namaPenerima: data.namaPenerima || penerima
    });
  });
});

function tampilkanPopUpHeadsUp(item) {
  var penerima = item.nomorPenerima || nomorAktifSw;
  var isiPesan = item.isi || "Pesan baru masuk";
  var adalahPanggilan = isiPesan.indexOf("Panggilan Suara Masuk") !== -1 || isiPesan.indexOf("Panggilan Video Masuk") !== -1;

  if (adalahPanggilan) {
    var opsiCall = {
      body: isiPesan + " — Ketuk untuk mengangkat",
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: "ngobrolyuk-panggilan-masuk",
      renotify: true,
      requireInteraction: true,
      vibrate: [600, 300, 600, 300, 600, 300, 600],
      data: {
        adalahPanggilan: true,
        targetId: item.targetId || "",
        targetTipe: "pribadi",
        nomorPenerima: penerima,
        namaPenerima: item.namaPenerima || penerima
      },
      actions: [
        { action: "jawab_call", title: "📞 Jawab" },
        { action: "tolak_call", title: "📵 Tolak" }
      ]
    };

    // Ulangi bunyi, getar, dan banner notifikasi setiap 4 detik selama panggilan masih berdering
    hentikanLoopDeringSw();
    var hitungan = 0;
    timerDeringSw = setInterval(function() {
      hitungan++;
      if (hitungan > 11 || !penerima) {
        hentikanLoopDeringSw();
        return;
      }
      fetch(DB_URL + "/panggilan_masuk/" + encodeURIComponent(penerima) + ".json")
        .then(function(res) { return res.json(); })
        .then(function(dataCall) {
          if (!dataCall || !dataCall.idPanggilan) {
            hentikanLoopDeringSw();
          } else {
            self.registration.showNotification(item.judul || "Panggilan Masuk", opsiCall);
          }
        })
        .catch(function() {});
    }, 4000);

    return self.registration.showNotification(item.judul || "Panggilan Masuk", opsiCall);
  }

  var opsi = {
    body: isiPesan,
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: "ngobrolyuk-" + (item.targetId || "chat"),
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 120, 300, 120, 300],
    data: {
      targetId: item.targetId || "",
      targetTipe: item.targetTipe || "pribadi",
      nomorPenerima: penerima,
      namaPenerima: item.namaPenerima || penerima
    },
    actions: [
      { action: "balas", type: "text", title: "Balas", placeholder: "Ketik balasan..." },
      { action: "tandai_dibaca", title: "Tandai Dibaca" }
    ]
  };
  return self.registration.showNotification(item.judul || "NgobrolYuk", opsi);
}

// Menangani klik, balas cepat, & tombol Jawab/Tolak panggilan dari layar kunci
self.addEventListener("notificationclick", function(event) {
  var rawData = event.notification.data || {};
  var dataNotif = (rawData.FCM_MSG && rawData.FCM_MSG.data) ? rawData.FCM_MSG.data : rawData;
  var pengirimBalasan = dataNotif.nomorPenerima || nomorAktifSw;
  var aksi = event.action;
  var teksBalasan = (event.reply || "").trim();
  event.notification.close();

  if (aksi === "tolak_call" && pengirimBalasan) {
    hentikanLoopDeringSw();
    event.waitUntil(
      fetch(DB_URL + "/panggilan_masuk/" + encodeURIComponent(pengirimBalasan) + ".json")
        .then(function(r) { return r.json(); })
        .then(function(d) {
          var tugas = [
            fetch(DB_URL + "/panggilan_masuk/" + encodeURIComponent(pengirimBalasan) + ".json", { method: "DELETE" })
          ];
          if (d && d.idPanggilan) {
            tugas.push(
              fetch(DB_URL + "/panggilan_webrtc/" + encodeURIComponent(d.idPanggilan) + ".json", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "ditolak" })
              })
            );
          }
          return Promise.all(tugas);
        })
        .catch(function() {})
    );
    return;
  }

  if (aksi === "jawab_call" || dataNotif.adalahPanggilan) {
    hentikanLoopDeringSw();
  }

  if (aksi === "balas" && teksBalasan !== "" && dataNotif.targetId && pengirimBalasan) {
    var sekarang = new Date();
    var jam = (sekarang.getHours() < 10 ? "0" : "") + sekarang.getHours() + "." + (sekarang.getMinutes() < 10 ? "0" : "") + sekarang.getMinutes();
    var namaPengirim = dataNotif.namaPenerima || pengirimBalasan;
    var payloadBalasan = {
      pengirimNomor: pengirimBalasan,
      pengirimNama: namaPengirim,
      teks: teksBalasan,
      waktu: jam,
      timestamp: Date.now()
    };

    var pathTujuan = "";
    if (dataNotif.targetTipe === "grup") {
      pathTujuan = "/chat_grup/" + encodeURIComponent(dataNotif.targetId) + ".json";
    } else {
      payloadBalasan.dibaca = false;
      var urutan = [pengirimBalasan, dataNotif.targetId].sort();
      var idRuang = urutan[0] + "_" + urutan[1];
      pathTujuan = "/chat_pribadi/" + encodeURIComponent(idRuang) + ".json";
    }

    var kirimDb = fetch(DB_URL + pathTujuan, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadBalasan)
    });

    var kirimPushBalik = Promise.resolve();
    if (dataNotif.targetTipe === "pribadi" && CLOUDFLARE_WORKER_URL.indexOf("NAMA-SUBDOMAIN-ANDA") === -1) {
      kirimPushBalik = fetch(CLOUDFLARE_WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomorTujuan: dataNotif.targetId,
          judul: namaPengirim,
          isi: teksBalasan,
          targetId: pengirimBalasan,
          targetTipe: "pribadi",
          namaPenerima: dataNotif.targetId
        })
      }).catch(function() {});
    }

    event.waitUntil(Promise.all([kirimDb, kirimPushBalik]));
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if ("focus" in client) {
          client.postMessage({
            jenis: "klik_notifikasi",
            aksi: aksi || "buka",
            targetId: dataNotif.targetId || "",
            targetTipe: dataNotif.targetTipe || "pribadi"
          });
          if (aksi !== "tandai_dibaca") {
            return client.focus();
          }
          return;
        }
      }
      if (self.clients.openWindow && aksi !== "tandai_dibaca") {
        var urlTujuan = "/?buka_chat=" + encodeURIComponent(dataNotif.targetId || "") + "&tipe=" + encodeURIComponent(dataNotif.targetTipe || "pribadi");
        return self.clients.openWindow(urlTujuan);
      }
    })
  );
});