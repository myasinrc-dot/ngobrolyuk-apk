var DB_URL = "https://ngobrolyuk-82385-default-rtdb.asia-southeast1.firebasedatabase.app";
var CLOUDFLARE_WORKER_URL = "https://ngobrolyuk-push.myasinrc.workers.dev";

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

self.addEventListener("install", function(event) {
  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function(event) {
  event.respondWith(
    fetch(event.request).catch(function() {
      return caches.match(event.request);
    })
  );
});

self.addEventListener("message", function(event) {
  var data = event.data || {};
  if (data.jenis === "set_nomor_sw" && data.nomor) {
    nomorAktifSw = data.nomor;
  }
});

// Menangani sinyal FCM data-only saat aplikasi ditutup total atau HP terkunci
messaging.onBackgroundMessage(function(payload) {
  var data = (payload && payload.data) ? payload.data : {};
  return tampilkanPopUpHeadsUp({
    judul: data.judul || "NgobrolYuk",
    isi: data.isi || "Pesan baru masuk",
    targetId: data.targetId || "",
    targetTipe: data.targetTipe || "pribadi",
    nomorPenerima: data.nomorPenerima || nomorAktifSw,
    namaPenerima: data.namaPenerima || data.nomorPenerima || nomorAktifSw
  });
});

function tampilkanPopUpHeadsUp(item) {
  var penerima = item.nomorPenerima || nomorAktifSw;
  var opsi = {
    body: item.isi || "Pesan baru masuk",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: "ngobrolyuk-" + (item.targetId || "chat"),
    renotify: true,
    requireInteraction: true,
    vibrate: [250, 100, 250, 100, 250],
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

// Menangani klik & balas cepat langsung dari pop-up layar kunci
self.addEventListener("notificationclick", function(event) {
  var rawData = event.notification.data || {};
  var dataNotif = (rawData.FCM_MSG && rawData.FCM_MSG.data) ? rawData.FCM_MSG.data : rawData;
  var pengirimBalasan = dataNotif.nomorPenerima || nomorAktifSw;
  var aksi = event.action;
  var teksBalasan = (event.reply || "").trim();
  event.notification.close();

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