var FCM_VAPID_KEY = "BPS9ssXZdfxnbm2iO461Cf_EiNuxlFF368zcsoUuu5RoSegu7GPHHQW-oPQmR2qG_bFWBzQsTfPlNuPdpRPdniI";
var CLOUDFLARE_WORKER_URL = "https://ngobrolyuk-push-vercel.vercel.app/api/send";

// 0. Menghubungkan aplikasi ke Firebase
var firebaseConfig = {
  apiKey: "AIzaSyBVC_rP50T1RMhk_P5pEP_D5B0JIp7FHuY",
  authDomain: "ngobrolyukk.web.app",
  databaseURL: "https://ngobrolyuk-82385-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ngobrolyuk-82385",
  storageBucket: "ngobrolyuk-82385.firebasestorage.app",
  messagingSenderId: "545703348184",
  appId: "1:545703348184:web:c6e8caf5e4dca4bc64d4ad"
};

firebase.initializeApp(firebaseConfig);
var database = firebase.database();
var auth = firebase.auth();
var messaging = null;

try {
  if (firebase.messaging && firebase.messaging.isSupported()) {
    messaging = firebase.messaging();
    messaging.onMessage(function() {
      // Saat aplikasi sedang dibuka, notifikasi sudah ditangani secara real-time oleh database listener
    });
  }
} catch (e) {}

// 1. Variabel status akun, kontak saling simpan, blokir, grup, QR, foto 1x lihat, & notifikasi
var nomorHpSaya = "";
var kontakAktif = "";
var tipeObrolanAktif = "pribadi";
var daftarNomorKontak = [];
var namaKontakLokal = {};
var favoritKontakLokal = {};
var statusDisimpanSaya = {};
var statusDisimpanTeman = {};
var listenerSimpanTeman = {};
var daftarBlokirSaya = {};
var diblokirOlehLawan = false;
var refDiblokirLawan = null;
var dataGrupSaya = {};
var semuaProfil = {};
var semuaStatus = {};
var lawanMengetik = false;
var timerMengetik = null;
var refMengetikLawan = null;
var pesanPerRuang = {};
var listenerRuangAktif = {};
var muatAwalRuang = {};
var idPesanTerakhirNotif = {};

var SATU_HARI_MS = 24 * 60 * 60 * 1000;
var nadaDeringPilihan = localStorage.getItem("ngobrolyuk_nada_dering") || "tritone";
var konteksAudio = null;
var timerNotifMengambang = null;
var targetNotifAktif = null;
var streamKameraQr = null;
var loopScanQrAktif = false;

var avatarDefault = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23888'><circle cx='12' cy='8' r='4'/><path d='M4 20c0-4 4-6 8-6s8 2 8 6'/></svg>";
var avatarGrupDefault = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23008069'><circle cx='9' cy='8' r='3.5'/><circle cx='16' cy='9' r='2.5'/><path d='M2 19c0-3.5 3.5-5 7-5s7 1.5 7 5'/><path d='M15 14.5c2.5 0 5 1 5 4.5'/></svg>";

var domainEmailResmi = [
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.id",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "live.com",
  "ymail.com"
];

// Menangkap parameter tautan undangan grup (?grup=...) atau tautan kontak (?kontak=...)
(function tangkapTautanAwal() {
  var params = new URLSearchParams(window.location.search);
  var kodeGrupUrl = params.get("grup");
  var nomorKontakUrl = params.get("kontak");
  var bukaChatUrl = params.get("buka_chat");
  var tipeChatUrl = params.get("tipe");

  if (kodeGrupUrl) {
    localStorage.setItem("pending_grup_invite", kodeGrupUrl.trim());
  }
  if (nomorKontakUrl) {
    localStorage.setItem("pending_kontak_invite", nomorKontakUrl.trim());
  }
  if (bukaChatUrl) {
    localStorage.setItem("pending_buka_chat", JSON.stringify({ id: bukaChatUrl, tipe: tipeChatUrl || "pribadi" }));
  }
  if ((kodeGrupUrl || nomorKontakUrl || bukaChatUrl) && window.history && window.history.replaceState) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }
})();

// 2. Mengambil elemen dari HTML
var popupIzinLangsung = document.querySelector("#popup-izin-langsung");
var ketIzinLangsung = document.querySelector("#ket-izin-langsung");
var tombolIzinLangsungYa = document.querySelector("#tombol-izin-langsung-ya");
var tombolIzinLangsungNanti = document.querySelector("#tombol-izin-langsung-nanti");

var notifMengambang = document.querySelector("#notifikasi-mengambang");
var notifFoto = document.querySelector("#notif-foto");
var notifJudul = document.querySelector("#notif-judul");
var notifIsi = document.querySelector("#notif-isi");
var notifTutup = document.querySelector("#notif-tutup");

var bannerIzinNotifAwal = document.querySelector("#banner-izin-notif-awal");
var tombolAktifkanNotifCepat = document.querySelector("#tombol-aktifkan-notif-cepat");

var tombolBukaPengaturanNotif = document.querySelector("#tombol-buka-pengaturan-notif");
var modalPengaturanNotif = document.querySelector("#modal-pengaturan-notif");
var tombolTutupModalNotif = document.querySelector("#tombol-tutup-modal-notif");
var statusIzinNotifTeks = document.querySelector("#status-izin-notif-teks");
var tombolMintaIzinNotif = document.querySelector("#tombol-minta-izin-notif");
var tombolTesNotifPopup = document.querySelector("#tombol-tes-notif-popup");
var pilihNadaDering = document.querySelector("#pilih-nada-dering");
var tombolTesNada = document.querySelector("#tombol-tes-nada");

var tombolQrSaya = document.querySelector("#tombol-qr-saya");
var modalQrSaya = document.querySelector("#modal-qr-saya");
var tombolTutupModalQrSaya = document.querySelector("#tombol-tutup-modal-qr-saya");
var qrSayaNama = document.querySelector("#qr-saya-nama");
var qrSayaNomor = document.querySelector("#qr-saya-nomor");
var wadahQrSaya = document.querySelector("#wadah-qr-saya");
var inputLinkKontakSaya = document.querySelector("#input-link-kontak-saya");
var tombolSalinLinkSaya = document.querySelector("#tombol-salin-link-saya");
var statusSalinQrSaya = document.querySelector("#status-salin-qr-saya");

var tombolScanQr = document.querySelector("#tombol-scan-qr");
var modalScanQr = document.querySelector("#modal-scan-qr");
var tombolTutupModalScan = document.querySelector("#tombol-tutup-modal-scan");
var videoScannerQr = document.querySelector("#video-scanner-qr");
var kanvasScannerQr = document.querySelector("#kanvas-scanner-qr");
var tombolPilihGambarQr = document.querySelector("#tombol-pilih-gambar-qr");
var inputGambarQr = document.querySelector("#input-gambar-qr");
var statusScanQr = document.querySelector("#status-scan-qr");

var tombolLihatProfilKontak = document.querySelector("#tombol-lihat-profil-kontak");
var modalProfilTeman = document.querySelector("#modal-profil-teman");
var tombolTutupModalProfilTeman = document.querySelector("#tombol-tutup-modal-profil-teman");
var profilTemanFoto = document.querySelector("#profil-teman-foto");
var profilTemanNama = document.querySelector("#profil-teman-nama");
var profilTemanDeskripsi = document.querySelector("#profil-teman-deskripsi");
var profilTemanNomor = document.querySelector("#profil-teman-nomor");
var tombolSalinNomorTeman = document.querySelector("#tombol-salin-nomor-teman");
var statusSalinNomorTeman = document.querySelector("#status-salin-nomor-teman");
var wadahQrTeman = document.querySelector("#wadah-qr-teman");
var tombolBagikanKontakTeman = document.querySelector("#tombol-bagikan-kontak-teman");
var boxPilihTujuanBagikan = document.querySelector("#box-pilih-tujuan-bagikan");
var daftarTujuanBagikan = document.querySelector("#daftar-tujuan-bagikan");

var tombolBukaBlokir = document.querySelector("#tombol-buka-blokir");
var modalBlokir = document.querySelector("#modal-blokir");
var tombolTutupModalBlokir = document.querySelector("#tombol-tutup-modal-blokir");
var wadahDaftarBlokir = document.querySelector("#daftar-kontak-diblokir");

var tombolInfoGrup = document.querySelector("#tombol-info-grup");
var tombolBlokirKontak = document.querySelector("#tombol-blokir-kontak");
var modalInfoGrup = document.querySelector("#modal-info-grup");
var tombolTutupModalGrup = document.querySelector("#tombol-tutup-modal-grup");
var judulModalGrup = document.querySelector("#judul-modal-grup");
var fotoProfilGrupModal = document.querySelector("#foto-profil-grup-modal");
var inputFotoGrup = document.querySelector("#input-foto-grup");
var tombolGantiFotoGrup = document.querySelector("#tombol-ganti-foto-grup");
var inputEditNamaGrup = document.querySelector("#input-edit-nama-grup");
var inputEditDeskripsiGrup = document.querySelector("#input-edit-deskripsi-grup");
var tombolSimpanInfoGrup = document.querySelector("#tombol-simpan-info-grup");
var statusInfoGrup = document.querySelector("#status-info-grup");
var inputLinkGrup = document.querySelector("#input-link-grup");
var tombolSalinLinkGrup = document.querySelector("#tombol-salin-link-grup");
var statusSalinLink = document.querySelector("#status-salin-link");
var inputTambahAnggotaGrup = document.querySelector("#input-tambah-anggota-grup");
var tombolProsesTambahAnggota = document.querySelector("#tombol-proses-tambah-anggota");
var labelJumlahAnggota = document.querySelector("#label-jumlah-anggota");
var wadahDaftarAnggotaGrup = document.querySelector("#daftar-anggota-grup");
var tombolKeluarGrup = document.querySelector("#tombol-keluar-grup");

var bannerKontakAsing = document.querySelector("#banner-kontak-asing");
var teksBannerKontak = document.querySelector("#teks-banner-kontak");
var tombolAksiBannerAsing = document.querySelector("#tombol-aksi-banner-asing");
var tombolBannerSimpan = document.querySelector("#tombol-banner-simpan");
var tombolBannerBlokir = document.querySelector("#tombol-banner-blokir");
var formSimpanCepat = document.querySelector("#form-simpan-cepat");
var inputNamaSimpanCepat = document.querySelector("#input-nama-simpan-cepat");
var tombolKonfirmasiSimpanCepat = document.querySelector("#tombol-konfirmasi-simpan-cepat");
var tombolBatalSimpanCepat = document.querySelector("#tombol-batal-simpan-cepat");

var judulKontak = document.querySelector("#ruang-obrolan h3");
var subjudulNomor = document.querySelector("#subjudul-nomor");
var fotoLawan = document.querySelector("#foto-lawan");
var infoHeaderKlik = document.querySelector("#info-header-klik");
var tombolKembali = document.querySelector("#tombol-kembali");
var kotakPesan = document.querySelector("#isi-pesan");
var inputPesan = document.querySelector("#input-pesan");
var tombolHapus = document.querySelector("#tombol-hapus");
var tombolHapusRuang = document.querySelector("#tombol-hapus-ruang");
var tombolKirim = document.querySelector("#tombol-kirim");
var inputFotoChat = document.querySelector("#input-foto-chat");
var tombolPilihFoto = document.querySelector("#tombol-pilih-foto");

var pratinjauFotoPenuh = document.querySelector("#pratinjau-foto-penuh");
var judulPratinjauFoto = document.querySelector("#judul-pratinjau-foto");
var tombolDownloadFoto = document.querySelector("#tombol-download-foto");
var tombolTutupPratinjauFoto = document.querySelector("#tombol-tutup-pratinjau-foto");
var gambarPenuh = document.querySelector("#gambar-penuh");

var inputCari = document.querySelector(".wadah-cari-wa input");
var inputNama = document.querySelector("#input-nama-profil");
var inputDeskripsiProfil = document.querySelector("#input-deskripsi-profil");
var tombolFilter = document.querySelectorAll("#baris-filter button");
var inputKontakBaru = document.querySelector("#kontak-baru");
var inputNamaKontakBaru = document.querySelector("#nama-kontak-baru");
var tombolTambahKontak = document.querySelector("#tombol-tambah");
var boxBuatGrup = document.querySelector("#box-buat-grup");
var inputNamaGrupBaru = document.querySelector("#nama-grup-baru");
var inputDeskripsiGrupBaru = document.querySelector("#deskripsi-grup-baru");
var inputAnggotaGrupBaru = document.querySelector("#anggota-grup-baru");
var tombolBuatGrup = document.querySelector("#tombol-buat-grup");
var inputKodeGabungGrup = document.querySelector("#input-kode-gabung-grup");
var tombolGabungKodeGrup = document.querySelector("#tombol-gabung-kode-grup");
var wadahDaftarKontak = document.querySelector("#daftar-chat ul");

// Fungsi pembantu untuk memperbesar foto profil & membuka foto sekali lihat dengan tombol Download
function bukaPratinjauFoto(sumberFoto, judulTeks, modeFotoAsli, namaFileDownload) {
  if (!sumberFoto) return;
  judulPratinjauFoto.textContent = judulTeks || "Foto Profil";
  gambarPenuh.src = sumberFoto;

  if (modeFotoAsli) {
    gambarPenuh.className = "mode-foto-asli";
    tombolDownloadFoto.style.display = "inline-block";
    tombolDownloadFoto.href = sumberFoto;
    tombolDownloadFoto.download = namaFileDownload || ("NgobrolYuk-Asli-" + Date.now() + ".jpg");
  } else {
    gambarPenuh.className = "";
    tombolDownloadFoto.style.display = "none";
    tombolDownloadFoto.href = "#";
  }

  pratinjauFotoPenuh.style.display = "flex";
}

function tutupPratinjauFoto() {
  pratinjauFotoPenuh.style.display = "none";
  gambarPenuh.src = "";
  tombolDownloadFoto.style.display = "none";
  tombolDownloadFoto.href = "#";
}

if (tombolTutupPratinjauFoto) {
  tombolTutupPratinjauFoto.addEventListener("click", function(e) {
    e.stopPropagation();
    tutupPratinjauFoto();
  });
}

if (pratinjauFotoPenuh) {
  pratinjauFotoPenuh.addEventListener("click", function(e) {
    if (e.target === pratinjauFotoPenuh) {
      tutupPratinjauFoto();
    }
  });
}

// 2A. Sistem Nada Dering Pilihan (7 Variasi), Pendaftaran Token FCM, & Izin Notifikasi Langsung
function bukaKunciAudio() {
  try {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!konteksAudio) {
      konteksAudio = new AudioCtx();
    }
    if (konteksAudio.state === "suspended") {
      konteksAudio.resume();
    }
  } catch (e) {}
}

document.addEventListener("pointerdown", bukaKunciAudio);
document.addEventListener("keydown", bukaKunciAudio);

function simpanTokenFcmKeDatabase(token) {
  if (!nomorHpSaya || !token) return;
  var kunciToken = token.replace(/[.#$\[\]\/]/g, "_");
  localStorage.setItem("ngobrolyuk_fcm_token_key", kunciToken);
  database.ref("fcm_tokens/" + nomorHpSaya + "/" + kunciToken).set({
    token: token,
    updatedAt: Date.now()
  });
}

function daftarkanTokenFcmPerangkat() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then(function(reg) {
      if (reg.active && nomorHpSaya) {
        reg.active.postMessage({ jenis: "set_nomor_sw", nomor: nomorHpSaya });
      }
      if (!nomorHpSaya || !messaging) return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      if (!FCM_VAPID_KEY || FCM_VAPID_KEY.indexOf("TEMPEL_") === 0) return;

      messaging.getToken({
        vapidKey: FCM_VAPID_KEY,
        serviceWorkerRegistration: reg
      }).then(function(currentToken) {
        if (currentToken) {
          simpanTokenFcmKeDatabase(currentToken);
        }
      }).catch(function() {});
    });
  }
}

document.addEventListener("visibilitychange", function() {
  if (!document.hidden && nomorHpSaya) {
    daftarkanTokenFcmPerangkat();
  }
});

// Memunculkan popup izin notifikasi langsung saat aplikasi dibuka
function inisialisasiIzinNotifikasiLangsung() {
  if (!("Notification" in window)) return;
  perbaruiStatusIzinNotif();

  if (Notification.permission === "granted") {
    if (popupIzinLangsung) popupIzinLangsung.style.display = "none";
    daftarkanTokenFcmPerangkat();
    return;
  }

  if (popupIzinLangsung) {
    if (Notification.permission === "denied") {
      ketIzinLangsung.innerHTML = "Izin notifikasi masih terblokir di browser. Ketuk ikon <b>Gembok / Setelan Situs</b> di bilah alamat lalu pilih <b>Izinkan Notifikasi</b>.";
      tombolIzinLangsungYa.textContent = "Cek Ulang";
    } else {
      ketIzinLangsung.innerHTML = "Ketuk <b>Izinkan</b> agar pesan masuk langsung muncul di layar atas & layar kunci seperti WhatsApp.";
      tombolIzinLangsungYa.textContent = "Izinkan";
    }
    popupIzinLangsung.style.display = "block";
  }

  if (Notification.permission === "default") {
    try {
      Notification.requestPermission().then(function() {
        perbaruiStatusIzinNotif();
        if (Notification.permission === "granted") {
          if (popupIzinLangsung) popupIzinLangsung.style.display = "none";
          daftarkanTokenFcmPerangkat();
        }
      }).catch(function() {});
    } catch (e) {}
  }
}

if (tombolIzinLangsungYa) {
  tombolIzinLangsungYa.addEventListener("click", function() {
    bukaKunciAudio();
    if (!("Notification" in window)) {
      popupIzinLangsung.style.display = "none";
      return;
    }
    Notification.requestPermission().then(function() {
      perbaruiStatusIzinNotif();
      if (Notification.permission === "granted") {
        popupIzinLangsung.style.display = "none";
        daftarkanTokenFcmPerangkat();
        tampilkanNotifSistemDanMengambang("NgobrolYuk", "Notifikasi FCM aktif! Siap masuk walau aplikasi ditutup.", "icon-192.png", kontakAktif || nomorHpSaya, "pribadi", true);
      } else if (Notification.permission === "denied") {
        ketIzinLangsung.innerHTML = "Izin ditolak browser. Buka <b>Setelan Situs</b> di browser Anda dan ubah Notifikasi menjadi <b>Izinkan</b>.";
      }
    });
  });
}

if (tombolIzinLangsungNanti) {
  tombolIzinLangsungNanti.addEventListener("click", function() {
    if (popupIzinLangsung) popupIzinLangsung.style.display = "none";
  });
}

inisialisasiIzinNotifikasiLangsung();

if (tombolAktifkanNotifCepat) {
  tombolAktifkanNotifCepat.addEventListener("click", function() {
    bukaKunciAudio();
    if ("Notification" in window) {
      Notification.requestPermission().then(function() {
        perbaruiStatusIzinNotif();
        daftarkanTokenFcmPerangkat();
      });
    }
  });
}

function putarNadaDering(jenisOverride) {
  var jenis = jenisOverride || nadaDeringPilihan;
  if (jenis === "hening") return;
  try {
    bukaKunciAudio();
    if (!konteksAudio) return;

    var sekarang = konteksAudio.currentTime;
    var pola = {
      tritone: { freq: [880, 1174.66], jeda: 0.16, durasi: 0.24, tipe: "sine" },
      kristal: { freq: [1318.5, 1567.98, 2093], jeda: 0.12, durasi: 0.32, tipe: "sine" },
      bubble: { freq: [523.25, 783.99, 1046.5], jeda: 0.09, durasi: 0.16, tipe: "triangle" },
      marimba: { freq: [659.25, 880, 1174.66], jeda: 0.14, durasi: 0.22, tipe: "triangle" },
      aurora: { freq: [587.33, 739.99, 880, 1174.66], jeda: 0.13, durasi: 0.35, tipe: "sine" },
      pulse: { freq: [987.77, 987.77], jeda: 0.13, durasi: 0.15, tipe: "square" }
    };

    var dipilih = pola[jenis] || pola.tritone;
    for (var i = 0; i < dipilih.freq.length; i++) {
      var osc = konteksAudio.createOscillator();
      var gain = konteksAudio.createGain();
      osc.type = dipilih.tipe;
      osc.frequency.setValueAtTime(dipilih.freq[i], sekarang + i * dipilih.jeda);

      var puncakVolume = dipilih.tipe === "square" ? 0.12 : 0.24;
      gain.gain.setValueAtTime(0.001, sekarang + i * dipilih.jeda);
      gain.gain.exponentialRampToValueAtTime(puncakVolume, sekarang + i * dipilih.jeda + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, sekarang + i * dipilih.jeda + dipilih.durasi);

      osc.connect(gain);
      gain.connect(konteksAudio.destination);
      osc.start(sekarang + i * dipilih.jeda);
      osc.stop(sekarang + i * dipilih.jeda + dipilih.durasi + 0.02);
    }
  } catch (e) {}
}

function perbaruiStatusIzinNotif() {
  if (!statusIzinNotifTeks) return;
  if (!("Notification" in window)) {
    statusIzinNotifTeks.textContent = "Browser ini mendukung notifikasi mengambang dalam aplikasi.";
    if (bannerIzinNotifAwal) bannerIzinNotifAwal.style.display = "none";
    return;
  }
  if (Notification.permission === "granted") {
    statusIzinNotifTeks.style.color = "#008069";
    statusIzinNotifTeks.textContent = "✅ Aktif! Jalur FCM siap mengirim pop-up ke layar atas & layar kunci.";
    if (bannerIzinNotifAwal) bannerIzinNotifAwal.style.display = "none";
    if (popupIzinLangsung) popupIzinLangsung.style.display = "none";
  } else if (Notification.permission === "denied") {
    statusIzinNotifTeks.style.color = "#c62828";
    statusIzinNotifTeks.textContent = "⚠️ Diblokir browser. Buka Pengaturan Situs di browser lalu izinkan Notifikasi.";
    if (bannerIzinNotifAwal) bannerIzinNotifAwal.style.display = "flex";
  } else {
    statusIzinNotifTeks.style.color = "#d97706";
    statusIzinNotifTeks.textContent = "⏳ Belum diizinkan. Klik tombol 'Izinkan Notif Pop-up' di bawah.";
    if (bannerIzinNotifAwal) bannerIzinNotifAwal.style.display = "flex";
  }
}

if (pilihNadaDering) {
  pilihNadaDering.value = nadaDeringPilihan;
  pilihNadaDering.addEventListener("change", function() {
    nadaDeringPilihan = this.value;
    localStorage.setItem("ngobrolyuk_nada_dering", nadaDeringPilihan);
    putarNadaDering(nadaDeringPilihan);
  });
}

if (tombolTesNada) {
  tombolTesNada.addEventListener("click", function() {
    bukaKunciAudio();
    putarNadaDering(pilihNadaDering.value);
  });
}

if (tombolBukaPengaturanNotif) {
  tombolBukaPengaturanNotif.addEventListener("click", function() {
    perbaruiStatusIzinNotif();
    modalPengaturanNotif.style.display = "flex";
  });
}

if (tombolTutupModalNotif) {
  tombolTutupModalNotif.addEventListener("click", function() {
    modalPengaturanNotif.style.display = "none";
  });
}

if (tombolMintaIzinNotif) {
  tombolMintaIzinNotif.addEventListener("click", function() {
    bukaKunciAudio();
    if ("Notification" in window) {
      Notification.requestPermission().then(function() {
        perbaruiStatusIzinNotif();
        daftarkanTokenFcmPerangkat();
      });
    }
  });
}

if (tombolTesNotifPopup) {
  tombolTesNotifPopup.addEventListener("click", function() {
    bukaKunciAudio();
    if ("Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission().then(function() {
        perbaruiStatusIzinNotif();
        daftarkanTokenFcmPerangkat();
        tampilkanNotifSistemDanMengambang("NgobrolYuk", "Contoh pop-up mengambang pesan masuk!", "icon-192.png", kontakAktif || nomorHpSaya, "pribadi", true);
      });
    } else {
      tampilkanNotifSistemDanMengambang("NgobrolYuk", "Contoh pop-up mengambang pesan masuk!", "icon-192.png", kontakAktif || nomorHpSaya, "pribadi", true);
    }
  });
}

// Memunculkan Notifikasi Pop-up Sistem (Heads-up OS Banner + Balas Langsung) + Banner Mengambang
function tampilkanNotifSistemDanMengambang(judul, isi, fotoSrc, targetId, targetTipe, paksaSistem) {
  if (!paksaSistem && typeof window.__apakahTargetDiMute === "function" && window.__apakahTargetDiMute(targetId, targetTipe)) {
    return;
  }
  if (typeof bukaKunciAudio === "function") bukaKunciAudio();
  putarNadaDering();
  if (navigator.vibrate) { try { navigator.vibrate([250, 100, 250]); } catch (e) {} }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready.then(function(reg) {
      if (reg && reg.showNotification) {
        reg.showNotification(judul || "NgobrolYuk", {
          body: isi || "Pesan baru",
          icon: "icon-192.png",
          tag: "ngobrolyuk-getar-fg",
          renotify: true,
          silent: false,
          vibrate: [250, 100, 250]
        }).then(function() {
          setTimeout(function() {
            reg.getNotifications({ tag: "ngobrolyuk-getar-fg" }).then(function(ns) {
              ns.forEach(function(n) { n.close(); });
            });
          }, 400);
        }).catch(function() {});
      }
    }).catch(function() {});
  }

  notifJudul.textContent = judul;
  notifIsi.textContent = isi;
  notifFoto.src = fotoSrc || avatarDefault;
  targetNotifAktif = { id: targetId, tipe: targetTipe };
  notifMengambang.style.display = "flex";

  clearTimeout(timerNotifMengambang);
  timerNotifMengambang = setTimeout(function() {
    notifMengambang.style.display = "none";
  }, 5500);

  if ("Notification" in window && Notification.permission === "granted" && (document.hidden || paksaSistem)) {
    var namaSaya = inputNama.value.trim() || nomorHpSaya;
    var opsiNotif = {
      body: isi,
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: "ngobrolyuk-" + (targetId || "umum"),
      renotify: true,
      requireInteraction: true,
      vibrate: [250, 100, 250, 100, 250],
      data: {
        targetId: targetId,
        targetTipe: targetTipe,
        nomorPenerima: nomorHpSaya,
        namaPenerima: namaSaya
      },
      actions: [
        { action: "balas", type: "text", title: "Balas", placeholder: "Ketik balasan..." },
        { action: "tandai_dibaca", title: "Tandai Dibaca" }
      ]
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(function(reg) {
        reg.showNotification(judul, opsiNotif);
      }).catch(function() {
        new Notification(judul, { body: isi, icon: "icon-192.png" });
      });
    } else {
      new Notification(judul, { body: isi, icon: "icon-192.png" });
    }
  }
}

function kirimAntreanNotifKePenerima(nomorTujuan, judul, isi, targetId, targetTipe) {
  if (!nomorTujuan || nomorTujuan === nomorHpSaya) return;
  if (!CLOUDFLARE_WORKER_URL || CLOUDFLARE_WORKER_URL.indexOf("NAMA-SUBDOMAIN-ANDA") !== -1) return;

  var adalahPanggilan = String(isi || "").indexOf("Panggilan Suara Masuk") !== -1 || String(isi || "").indexOf("Panggilan Video Masuk") !== -1;
  var cekMuteServer = (!adalahPanggilan && typeof database !== "undefined")
    ? database.ref("kontak_user/" + nomorTujuan + "/" + targetId + "/dibisukan").once("value").then(function(snap) {
        return Boolean(snap.val());
      }).catch(function() { return false; })
    : Promise.resolve(false);

  cekMuteServer.then(function(sedangDiMute) {
    if (sedangDiMute) return;
    var namaPenerima = ambilNamaTampil(nomorTujuan);
    fetch(CLOUDFLARE_WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nomorTujuan: nomorTujuan,
      judul: judul,
      isi: isi,
      targetId: targetId,
      targetTipe: targetTipe,
      namaPenerima: namaPenerima
    })
  }).catch(function() {});
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", function(event) {
    var data = event.data || {};
    if (data.jenis === "klik_notifikasi" && data.targetId) {
      if (data.aksi === "tandai_dibaca") {
        tandaiSudahDibaca(data.targetId, data.targetTipe);
        if (data.targetTipe === "pribadi") {
          tandaiPesanTerbacaDiServer(data.targetId);
        }
        renderDaftarKontak();
      } else {
        bukaObrolanDariTarget(data.targetId, data.targetTipe);
      }
    }
  });
}

function bukaObrolanDariTarget(targetId, targetTipe) {
  if (!targetId) return;
  kontakAktif = targetId;
  tipeObrolanAktif = targetTipe || "pribadi";
  tandaiSudahDibaca(targetId, tipeObrolanAktif);
  if (tipeObrolanAktif === "pribadi") {
    tandaiPesanTerbacaDiServer(targetId);
    pantauMengetikLawan(targetId);
    pantauStatusDiblokirLawan(targetId);
  } else {
    pantauMengetikLawan("");
    pantauStatusDiblokirLawan("");
  }
  document.body.classList.add("mode-chat-hp");
  perbaruiHeaderObrolan();
  perbaruiBannerKontakAsing();
  tampilkanPesan();
  renderDaftarKontak();
  setTimeout(function() { var k = document.querySelector('#pesan-input, #input-pesan, .area-input-chat input[type=text], .area-input-chat textarea'); if (k && !k.disabled) { k.focus(); } }, 180);
}

if (notifMengambang) {
  notifMengambang.addEventListener("click", function() {
    notifMengambang.style.display = "none";
    if (targetNotifAktif) {
      bukaObrolanDariTarget(targetNotifAktif.id, targetNotifAktif.tipe);
    }
  });
}

if (notifTutup) {
  notifTutup.addEventListener("click", function(event) {
    event.stopPropagation();
    notifMengambang.style.display = "none";
  });
}

// Menyamakan format nomor HP Indonesia (+628..., 628..., atau 08... -> +628...)
function rapikanNomorHp(nomorMentah) {
  var teks = (nomorMentah || "").trim();
  if (teks.indexOf("kontak=") !== -1) {
    try {
      teks = decodeURIComponent(teks.split("kontak=")[1].split("&")[0]);
    } catch (e) {
      teks = teks.split("kontak=")[1].split("&")[0];
    }
  }
  var bersih = teks.replace(/[\s\-().]/g, "");
  if (bersih === "") {
    return "";
  }
  if (bersih.indexOf("+6208") === 0) {
    bersih = "+628" + bersih.substring(5);
  } else if (bersih.indexOf("6208") === 0) {
    bersih = "+628" + bersih.substring(4);
  } else if (bersih.indexOf("08") === 0) {
    bersih = "+628" + bersih.substring(2);
  } else if (bersih.indexOf("628") === 0) {
    bersih = "+628" + bersih.substring(3);
  } else if (bersih.indexOf("8") === 0) {
    bersih = "+628" + bersih.substring(1);
  }
  return bersih;
}

function validasiNomorIndonesia(nomorRapi) {
  return /^\+628[1-9][0-9]{7,11}$/.test(nomorRapi);
}

function buatIdRuang(nomor1, nomor2) {
  var urutan = [nomor1, nomor2].sort();
  return urutan[0] + "_" + urutan[1];
}

function ambilIdRuangAktif() {
  if (kontakAktif === "") return "";
  if (tipeObrolanAktif === "grup") return kontakAktif;
  return buatIdRuang(nomorHpSaya, kontakAktif);
}

function ambilRiwayatTampil(idRuang) {
  var semua = pesanPerRuang[idRuang] || [];
  var batasHapus = Number(localStorage.getItem("hapusChat_" + nomorHpSaya + "_" + idRuang) || 0);
  var pesanDihapus = JSON.parse(localStorage.getItem("hapusPesanSatuan_" + nomorHpSaya + "_" + idRuang) || "{}");
  var hasil = [];
  for (var i = 0; i < semua.length; i++) {
    var waktuPesan = semua[i].timestamp || 0;
    var idPesan = semua[i].idPesan || "";
    if (waktuPesan > batasHapus && !pesanDihapus[idPesan]) {
      hasil.push(semua[i]);
    }
  }
  return hasil;
}

function sedangMembukaChat(idTarget) {
  if (kontakAktif !== idTarget || idTarget === "") {
    return false;
  }
  if (window.innerWidth <= 768) {
    return document.body.classList.contains("mode-chat-hp");
  }
  return true;
}

function tandaiSudahDibaca(idTarget, tipe) {
  if (!nomorHpSaya || !idTarget) {
    return;
  }
  var idRuang = (tipe === "grup") ? idTarget : buatIdRuang(nomorHpSaya, idTarget);
  var d = pesanPerRuang[idRuang] || [];
  var wMaks = Date.now();
  for (var i = 0; i < d.length; i++) {
    if ((d[i].timestamp || 0) > wMaks) { wMaks = d[i].timestamp; }
    if (d[i].pengirimNomor !== nomorHpSaya) { d[i].dibaca = true; }
  }
  localStorage.setItem("terakhirDibaca_" + nomorHpSaya + "_" + idRuang, wMaks + 1000);
}

function tandaiPesanTerbacaDiServer(nomorLawan) {
  if (!nomorHpSaya || !nomorLawan || tipeObrolanAktif === "grup") {
    return;
  }
  var idRuang = buatIdRuang(nomorHpSaya, nomorLawan);
  var daftar = pesanPerRuang[idRuang] || [];
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].pengirimNomor !== nomorHpSaya && !daftar[i].dibaca && daftar[i].idPesan) {
      database.ref("chat_pribadi/" + idRuang + "/" + daftar[i].idPesan).update({
        dibaca: true
      });
    }
  }
}

function hitungBelumDibaca(idRuang) {
  var riwayat = ambilRiwayatTampil(idRuang);
  var terakhirDibaca = Number(localStorage.getItem("terakhirDibaca_" + nomorHpSaya + "_" + idRuang) || 0);
  var jumlah = 0;
  for (var i = 0; i < riwayat.length; i++) {
    var waktuPesan = riwayat[i].timestamp || 0;
    if (riwayat[i].pengirimNomor !== nomorHpSaya && !riwayat[i].dibaca && waktuPesan > terakhirDibaca) {
      jumlah++;
    }
  }
  return jumlah;
}

function ambilNamaTampil(nomor) {
  if (namaKontakLokal[nomor]) {
    return namaKontakLokal[nomor];
  }
  if (semuaProfil[nomor] && semuaProfil[nomor].nama) {
    return semuaProfil[nomor].nama;
  }
  return nomor;
}

function ambilFotoTampil(nomor) {
  if (semuaProfil[nomor] && semuaProfil[nomor].foto) {
    return semuaProfil[nomor].foto;
  }
  return avatarDefault;
}

function ambilFotoGrupTampil(infoGrup) {
  if (infoGrup && infoGrup.foto) {
    return infoGrup.foto;
  }
  return avatarGrupDefault;
}

function apakahSalingSimpan(nomorTeman) {
  var terdaftar = !!semuaProfil[nomorTeman];
  var sayaSimpan = !!statusDisimpanSaya[nomorTeman];
  var temanSimpan = !!statusDisimpanTeman[nomorTeman];
  return terdaftar && sayaSimpan && temanSimpan;
}

// 2B. Fitur QR Code (Kartu QRIS Profil Saya, QR Profil Teman, & Scanner QR Kamera/Galeri)
function gambarQrKeElemen(wadah, teksUrl, ukuran) {
  if (!wadah) return;
  wadah.innerHTML = "";
  if (typeof QRCode !== "undefined") {
    new QRCode(wadah, {
      text: teksUrl,
      width: ukuran || 180,
      height: ukuran || 180,
      colorDark: "#111b21",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    wadah.innerHTML = "<small>" + teksUrl + "</small>";
  }
}

function buatLinkKontakDariNomor(nomor) {
  return window.location.origin + "/?kontak=" + encodeURIComponent(nomor);
}

if (tombolQrSaya) {
  tombolQrSaya.addEventListener("click", function() {
    if (!nomorHpSaya) return;
    var namaSaya = (semuaProfil[nomorHpSaya] && semuaProfil[nomorHpSaya].nama) || inputNama.value.trim() || nomorHpSaya;
    var linkSaya = buatLinkKontakDariNomor(nomorHpSaya);
    qrSayaNama.textContent = namaSaya;
    qrSayaNomor.textContent = nomorHpSaya;
    inputLinkKontakSaya.value = linkSaya;
    statusSalinQrSaya.textContent = "";
    gambarQrKeElemen(wadahQrSaya, linkSaya, 190);
    modalQrSaya.style.display = "flex";
  });
}

if (tombolTutupModalQrSaya) {
  tombolTutupModalQrSaya.addEventListener("click", function() {
    modalQrSaya.style.display = "none";
  });
}

if (tombolSalinLinkSaya) {
  tombolSalinLinkSaya.addEventListener("click", function() {
    inputLinkKontakSaya.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(inputLinkKontakSaya.value).then(function() {
        statusSalinQrSaya.textContent = "Tautan kontak Anda berhasil disalin!";
      });
    } else {
      document.execCommand("copy");
      statusSalinQrSaya.textContent = "Tautan kontak Anda berhasil disalin!";
    }
  });
}

function hentikanKameraQr() {
  loopScanQrAktif = false;
  if (streamKameraQr) {
    var tracks = streamKameraQr.getTracks();
    for (var i = 0; i < tracks.length; i++) {
      tracks[i].stop();
    }
    streamKameraQr = null;
  }
  if (videoScannerQr) {
    videoScannerQr.srcObject = null;
  }
}

function prosesHasilScanQr(teksHasil) {
  if (!teksHasil) return;
  if (teksHasil.indexOf("grup=") !== -1) {
    hentikanKameraQr();
    modalScanQr.style.display = "none";
    prosesGabungGrupDariUndangan(teksHasil);
    return;
  }

  var nomorHasil = rapikanNomorHp(teksHasil);
  if (validasiNomorIndonesia(nomorHasil)) {
    hentikanKameraQr();
    modalScanQr.style.display = "none";
    if (nomorHasil === nomorHpSaya) {
      alert("Ini adalah kode QR nomor HP Anda sendiri.");
      return;
    }
    simpanDanBukaKontakDariTautan(nomorHasil);
  } else {
    statusScanQr.style.color = "#c62828";
    statusScanQr.textContent = "QR terbaca, tetapi bukan kode kontak NgobrolYuk yang valid.";
  }
}

function mulaiLoopPemindaianKamera() {
  if (!loopScanQrAktif || !videoScannerQr || !kanvasScannerQr) return;
  if (videoScannerQr.readyState === videoScannerQr.HAVE_ENOUGH_DATA) {
    kanvasScannerQr.width = videoScannerQr.videoWidth;
    kanvasScannerQr.height = videoScannerQr.videoHeight;
    var ctx = kanvasScannerQr.getContext("2d");
    ctx.drawImage(videoScannerQr, 0, 0, kanvasScannerQr.width, kanvasScannerQr.height);
    if (typeof jsQR !== "undefined") {
      var imgData = ctx.getImageData(0, 0, kanvasScannerQr.width, kanvasScannerQr.height);
      var kode = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: "dontInvert" });
      if (kode && kode.data) {
        prosesHasilScanQr(kode.data);
        return;
      }
    }
  }
  requestAnimationFrame(mulaiLoopPemindaianKamera);
}

if (tombolScanQr) {
  tombolScanQr.addEventListener("click", function() {
    statusScanQr.style.color = "#008069";
    statusScanQr.textContent = "Membuka kamera...";
    modalScanQr.style.display = "flex";

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
        .then(function(stream) {
          streamKameraQr = stream;
          videoScannerQr.srcObject = stream;
          videoScannerQr.play();
          loopScanQrAktif = true;
          statusScanQr.textContent = "Arahkan kamera ke barcode QR teman...";
          requestAnimationFrame(mulaiLoopPemindaianKamera);
        })
        .catch(function() {
          statusScanQr.style.color = "#d97706";
          statusScanQr.textContent = "Kamera tidak tersedia/ditolak. Gunakan tombol 'Pilih Gambar QR dari Galeri' di bawah.";
        });
    } else {
      statusScanQr.textContent = "Gunakan tombol 'Pilih Gambar QR dari Galeri' di bawah.";
    }
  });
}

if (tombolTutupModalScan) {
  tombolTutupModalScan.addEventListener("click", function() {
    hentikanKameraQr();
    modalScanQr.style.display = "none";
  });
}

if (tombolPilihGambarQr) {
  tombolPilihGambarQr.addEventListener("click", function() {
    inputGambarQr.click();
  });
}

if (inputGambarQr) {
  inputGambarQr.addEventListener("change", function() {
    var file = this.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        if (typeof jsQR !== "undefined") {
          var imageData = ctx.getImageData(0, 0, c.width, c.height);
          var hasil = jsQR(imageData.data, imageData.width, imageData.height);
          if (hasil && hasil.data) {
            prosesHasilScanQr(hasil.data);
          } else {
            statusScanQr.style.color = "#c62828";
            statusScanQr.textContent = "Barcode QR tidak terdeteksi pada gambar tersebut.";
          }
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    this.value = "";
  });
}

function simpanDanBukaKontakDariTautan(nomorTarget) {
  if (!nomorHpSaya || !nomorTarget || nomorTarget === nomorHpSaya) return;
  if (daftarBlokirSaya[nomorTarget]) {
    alert("Nomor ini ada di daftar blokir Anda. Buka blokir terlebih dahulu di menu Diblokir.");
    return;
  }

  if (!statusDisimpanSaya[nomorTarget]) {
    var namaDefault = (semuaProfil[nomorTarget] && semuaProfil[nomorTarget].nama) || "";
    var namaInput = prompt("Simpan kontak " + nomorTarget + " ke daftar kontak Anda?\nMasukkan nama kontak:", namaDefault);
    if (namaInput !== null) {
      var dataSimpan = { nomor: nomorTarget, disimpan: true };
      if (namaInput.trim() !== "") {
        dataSimpan.namaSimpanan = namaInput.trim();
        namaKontakLokal[nomorTarget] = namaInput.trim();
      }
      statusDisimpanSaya[nomorTarget] = true;
      database.ref("kontak_user/" + nomorHpSaya + "/" + nomorTarget).update(dataSimpan);
    }
  }

  if (daftarNomorKontak.indexOf(nomorTarget) === -1) {
    daftarNomorKontak.push(nomorTarget);
  }
  dengarkanRuangChat(nomorTarget);
  pantauSimpanBalikTeman(nomorTarget);
  bukaObrolanDariTarget(nomorTarget, "pribadi");
}

// 2C. Modal Lihat Profil Kontak Teman (Klik Foto Profil Membesar) & Bagikan Kontak
function bukaModalProfilTeman(nomorTarget) {
  if (!nomorTarget) return;
  var profil = semuaProfil[nomorTarget] || {};
  var namaTampil = ambilNamaTampil(nomorTarget);
  var fotoTampil = ambilFotoTampil(nomorTarget);
  var deskripsi = profil.deskripsi || "Ada di NgobrolYuk";

  profilTemanFoto.src = fotoTampil;
  profilTemanNama.textContent = namaTampil;
  profilTemanDeskripsi.textContent = deskripsi;
  profilTemanNomor.value = nomorTarget;
  statusSalinNomorTeman.textContent = "";
  boxPilihTujuanBagikan.style.display = "none";

  gambarQrKeElemen(wadahQrTeman, buatLinkKontakDariNomor(nomorTarget), 160);
  modalProfilTeman.style.display = "flex";
}

if (profilTemanFoto) {
  profilTemanFoto.addEventListener("click", function() {
    bukaPratinjauFoto(this.src, "Foto Profil • " + profilTemanNama.textContent, false, "");
  });
}

if (tombolLihatProfilKontak) {
  tombolLihatProfilKontak.addEventListener("click", function() {
    if (tipeObrolanAktif === "pribadi" && kontakAktif) {
      bukaModalProfilTeman(kontakAktif);
    }
  });
}

if (infoHeaderKlik) {
  infoHeaderKlik.addEventListener("click", function() {
    if (!kontakAktif) return;
    if (tipeObrolanAktif === "pribadi") {
      bukaModalProfilTeman(kontakAktif);
    } else if (tipeObrolanAktif === "grup") {
      renderModalInfoGrup();
      modalInfoGrup.style.display = "flex";
    }
  });
}

if (fotoLawan) {
  fotoLawan.addEventListener("click", function() {
    if (!kontakAktif) return;
    bukaPratinjauFoto(this.src, "Foto Profil • " + judulKontak.textContent, false, "");
  });
}

if (tombolTutupModalProfilTeman) {
  tombolTutupModalProfilTeman.addEventListener("click", function() {
    modalProfilTeman.style.display = "none";
  });
}

if (tombolSalinNomorTeman) {
  tombolSalinNomorTeman.addEventListener("click", function() {
    profilTemanNomor.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(profilTemanNomor.value).then(function() {
        statusSalinNomorTeman.textContent = "Nomor HP berhasil disalin!";
      });
    } else {
      document.execCommand("copy");
      statusSalinNomorTeman.textContent = "Nomor HP berhasil disalin!";
    }
  });
}

if (tombolBagikanKontakTeman) {
  tombolBagikanKontakTeman.addEventListener("click", function() {
    var nomorDibagikan = profilTemanNomor.value;
    var namaDibagikan = profilTemanNama.textContent;
    if (!nomorDibagikan) return;

    daftarTujuanBagikan.innerHTML = "";
    var daftarTujuan = [];

    for (var i = 0; i < daftarNomorKontak.length; i++) {
      var no = daftarNomorKontak[i];
      if (!daftarBlokirSaya[no] && no !== nomorDibagikan) {
        daftarTujuan.push({ id: no, tipe: "pribadi", nama: ambilNamaTampil(no), sub: no });
      }
    }

    var idGrupList = Object.keys(dataGrupSaya);
    for (var g = 0; g < idGrupList.length; g++) {
      var idG = idGrupList[g];
      daftarTujuan.push({ id: idG, tipe: "grup", nama: dataGrupSaya[idG].nama || "Grup", sub: "Grup NgobrolYuk" });
    }

    if (daftarTujuan.length === 0) {
      daftarTujuanBagikan.innerHTML = "<li class='item-modal-list'><small>Belum ada obrolan tujuan lain.</small></li>";
    } else {
      for (var k = 0; k < daftarTujuan.length; k++) {
        var tujuan = daftarTujuan[k];
        var li = document.createElement("li");
        li.className = "item-modal-list";
        li.innerHTML = "<div><strong>" + tujuan.nama + "</strong><small>" + tujuan.sub + "</small></div>";

        var btnKirimKontak = document.createElement("button");
        btnKirimKontak.type = "button";
        btnKirimKontak.textContent = "Kirim";
        (function(targetTujuan) {
          btnKirimKontak.addEventListener("click", function() {
            kirimKartuKontakKeObrolan(targetTujuan.id, targetTujuan.tipe, nomorDibagikan, namaDibagikan);
            modalProfilTeman.style.display = "none";
            bukaObrolanDariTarget(targetTujuan.id, targetTujuan.tipe);
          });
        })(tujuan);

        li.appendChild(btnKirimKontak);
        daftarTujuanBagikan.appendChild(li);
      }
    }

    boxPilihTujuanBagikan.style.display = "flex";
  });
}

function kirimKartuKontakKeObrolan(targetId, targetTipe, nomorKontak, namaKontak) {
  if (!nomorHpSaya || !targetId || !nomorKontak) return;
  var namaSaya = inputNama.value.trim() || nomorHpSaya;
  var waktuSekarang = ambilJamSekarang();
  var teksKartu = "📇 Kontak: " + namaKontak + " (" + nomorKontak + ")";
  var payload = {
    pengirimNomor: nomorHpSaya,
    pengirimNama: namaSaya,
    teks: teksKartu,
    kartuKontak: {
      nomor: nomorKontak,
      nama: namaKontak
    },
    waktu: waktuSekarang,
    timestamp: Date.now()
  };

  if (targetTipe === "grup") {
    database.ref("chat_grup/" + targetId).push(payload);
    var infoG = dataGrupSaya[targetId] || {};
    var anggotaG = infoG.anggota ? Object.keys(infoG.anggota) : [];
    for (var i = 0; i < anggotaG.length; i++) {
      kirimAntreanNotifKePenerima(anggotaG[i], infoG.nama || "Grup NgobrolYuk", namaSaya + ": " + teksKartu, targetId, "grup");
    }
  } else {
    var idRuang = buatIdRuang(nomorHpSaya, targetId);
    payload.dibaca = false;
    database.ref("kontak_user/" + nomorHpSaya + "/" + targetId).update({ nomor: targetId });
    database.ref("kontak_user/" + targetId + "/" + nomorHpSaya).update({ nomor: nomorHpSaya });
    database.ref("chat_pribadi/" + idRuang).push(payload);
    kirimAntreanNotifKePenerima(targetId, namaSaya, teksKartu, nomorHpSaya, "pribadi");
  }
}

// 3. Memperbarui header ruang obrolan & banner dialog kontak belum disimpan / diblokir
function formatWaktuTerakhir(ts) {
  if (!ts) return "";
  var d = new Date(ts);
  var jam = d.getHours();
  var menit = d.getMinutes();
  if (jam < 10) jam = "0" + jam;
  if (menit < 10) menit = "0" + menit;

  var sekarang = new Date();
  if (d.toDateString() === sekarang.toDateString()) {
    return "Terakhir dilihat pukul " + jam + "." + menit;
  }
  var tgl = d.getDate();
  var bln = d.getMonth() + 1;
  if (tgl < 10) tgl = "0" + tgl;
  if (bln < 10) bln = "0" + bln;
  return "Terakhir dilihat " + tgl + "/" + bln + " pukul " + jam + "." + menit;
}

function perbaruiHeaderObrolan() {
  if (kontakAktif === "") {
    judulKontak.textContent = "Pilih Kontak";
    subjudulNomor.textContent = "Tambah kontak lalu pilih untuk mulai chat";
    subjudulNomor.className = "";
    fotoLawan.src = avatarDefault;
    tombolLihatProfilKontak.style.display = "none";
    tombolInfoGrup.style.display = "none";
    tombolBlokirKontak.style.display = "none";
    return;
  }

  if (tipeObrolanAktif === "grup") {
    tombolLihatProfilKontak.style.display = "none";
    tombolInfoGrup.style.display = "inline-block";
    tombolBlokirKontak.style.display = "none";
    var infoGrup = dataGrupSaya[kontakAktif] || {};
    judulKontak.textContent = infoGrup.nama || "Grup NgobrolYuk";
    fotoLawan.src = ambilFotoGrupTampil(infoGrup);
    var daftarAnggota = infoGrup.anggota ? Object.keys(infoGrup.anggota) : [];
    var teksSubGrup = daftarAnggota.length + " anggota";
    if (infoGrup.deskripsi) {
      teksSubGrup += " • " + infoGrup.deskripsi;
    }
    subjudulNomor.textContent = teksSubGrup;
    subjudulNomor.className = "";
    return;
  }

  tombolLihatProfilKontak.style.display = "inline-block";
  tombolInfoGrup.style.display = "none";
  tombolBlokirKontak.style.display = "inline-block";
  tombolBlokirKontak.textContent = daftarBlokirSaya[kontakAktif] ? "Unblock" : "Blokir";

  var namaLawan = ambilNamaTampil(kontakAktif);
  judulKontak.textContent = namaLawan;
  fotoLawan.src = ambilFotoTampil(kontakAktif);

  if (daftarBlokirSaya[kontakAktif]) {
    subjudulNomor.textContent = kontakAktif + " • Diblokir";
    subjudulNomor.className = "";
    return;
  }

  if (lawanMengetik) {
    subjudulNomor.textContent = "Sedang mengetik...";
    subjudulNomor.className = "status-online";
    return;
  }

  var statusLawan = semuaStatus[kontakAktif];
  if (statusLawan && statusLawan.online) {
    subjudulNomor.textContent = "Online";
    subjudulNomor.className = "status-online";
  } else if (statusLawan && statusLawan.terakhir) {
    subjudulNomor.textContent = formatWaktuTerakhir(statusLawan.terakhir);
    subjudulNomor.className = "";
  } else {
    var bioLawan = (semuaProfil[kontakAktif] && semuaProfil[kontakAktif].deskripsi) ? semuaProfil[kontakAktif].deskripsi : (apakahSalingSimpan(kontakAktif) ? "Saling simpan kontak" : "Ketuk untuk lihat profil");
    subjudulNomor.textContent = (namaLawan !== kontakAktif) ? (kontakAktif + " • " + bioLawan) : bioLawan;
    subjudulNomor.className = "";
  }
}

function perbaruiBannerKontakAsing() {
  if (!bannerKontakAsing) return;
  if (kontakAktif === "" || tipeObrolanAktif === "grup") {
    bannerKontakAsing.style.display = "none";
    return;
  }

  if (daftarBlokirSaya[kontakAktif]) {
    bannerKontakAsing.style.display = "flex";
    teksBannerKontak.innerHTML = "Anda telah memblokir <strong>" + kontakAktif + "</strong>. Buka blokir untuk kembali mengirim atau menerima pesan.";
    tombolAksiBannerAsing.style.display = "flex";
    tombolBannerSimpan.style.display = "none";
    tombolBannerBlokir.textContent = "Unblock Kontak Ini";
    tombolBannerBlokir.className = "";
    formSimpanCepat.style.display = "none";
    return;
  }

  if (!statusDisimpanSaya[kontakAktif]) {
    bannerKontakAsing.style.display = "flex";
    var infoTemanSimpan = statusDisimpanTeman[kontakAktif] ? " (Teman ini sudah menyimpan nomor Anda)" : "";
    teksBannerKontak.innerHTML = "Nomor <strong>" + kontakAktif + "</strong> belum ada di daftar kontak Anda" + infoTemanSimpan + ". Simpan nomor ini atau blokir?";
    tombolAksiBannerAsing.style.display = "flex";
    tombolBannerSimpan.style.display = "inline-block";
    tombolBannerBlokir.textContent = "Blokir";
    tombolBannerBlokir.className = "tombol-bahaya";
    formSimpanCepat.style.display = "none";
  } else {
    bannerKontakAsing.style.display = "none";
  }
}

if (tombolBannerSimpan) {
  tombolBannerSimpan.addEventListener("click", function() {
    tombolAksiBannerAsing.style.display = "none";
    formSimpanCepat.style.display = "flex";
    var namaDefault = (semuaProfil[kontakAktif] && semuaProfil[kontakAktif].nama) ? semuaProfil[kontakAktif].nama : "";
    inputNamaSimpanCepat.value = namaDefault;
    inputNamaSimpanCepat.focus();
  });
}

if (tombolBatalSimpanCepat) {
  tombolBatalSimpanCepat.addEventListener("click", function() {
    formSimpanCepat.style.display = "none";
    tombolAksiBannerAsing.style.display = "flex";
  });
}

if (tombolKonfirmasiSimpanCepat) {
  tombolKonfirmasiSimpanCepat.addEventListener("click", function() {
    if (!nomorHpSaya || !kontakAktif) return;
    var namaBaru = inputNamaSimpanCepat.value.trim();
    var dataSimpan = { nomor: kontakAktif, disimpan: true };
    if (namaBaru !== "") {
      dataSimpan.namaSimpanan = namaBaru;
      namaKontakLokal[kontakAktif] = namaBaru;
    }
    statusDisimpanSaya[kontakAktif] = true;
    database.ref("kontak_user/" + nomorHpSaya + "/" + kontakAktif).update(dataSimpan);
    perbaruiBannerKontakAsing();
    perbaruiHeaderObrolan();
    renderDaftarKontak();
  });
}

function blokirNomorTarget(nomorTarget) {
  if (!nomorHpSaya || !nomorTarget) return;
  var yakin = confirm("Blokir " + ambilNamaTampil(nomorTarget) + "? Kontak ini akan dipindahkan ke daftar blokir dan tidak dapat menghubungi Anda.");
  if (!yakin) return;

  database.ref("blokir_user/" + nomorHpSaya + "/" + nomorTarget).set({
    nomor: nomorTarget,
    nama: ambilNamaTampil(nomorTarget),
    waktuBlokir: Date.now()
  });
  database.ref("kontak_user/" + nomorHpSaya + "/" + nomorTarget).remove();

  if (kontakAktif === nomorTarget) {
    kontakAktif = "";
    pantauMengetikLawan("");
    pantauStatusDiblokirLawan("");
    document.body.classList.remove("mode-chat-hp");
    perbaruiHeaderObrolan();
    perbaruiBannerKontakAsing();
    tampilkanPesan();
  }
}

function bukaBlokirNomorTarget(nomorTarget) {
  if (!nomorHpSaya || !nomorTarget) return;
  database.ref("blokir_user/" + nomorHpSaya + "/" + nomorTarget).remove();
  database.ref("kontak_user/" + nomorHpSaya + "/" + nomorTarget).update({
    nomor: nomorTarget,
    disimpan: true
  });
}

if (tombolBannerBlokir) {
  tombolBannerBlokir.addEventListener("click", function() {
    if (!kontakAktif) return;
    if (daftarBlokirSaya[kontakAktif]) {
      bukaBlokirNomorTarget(kontakAktif);
    } else {
      blokirNomorTarget(kontakAktif);
    }
  });
}

if (tombolBlokirKontak) {
  tombolBlokirKontak.addEventListener("click", function() {
    if (!kontakAktif || tipeObrolanAktif !== "pribadi") return;
    if (daftarBlokirSaya[kontakAktif]) {
      bukaBlokirNomorTarget(kontakAktif);
    } else {
      blokirNomorTarget(kontakAktif);
    }
  });
}

// Modal Ruangan Daftar Kontak yang Diblokir
function renderDaftarBlokir() {
  var daftarNomorBlokir = Object.keys(daftarBlokirSaya);
  if (tombolBukaBlokir) {
    tombolBukaBlokir.textContent = "🚫 Diblokir (" + daftarNomorBlokir.length + ")";
  }
  if (!wadahDaftarBlokir) return;
  wadahDaftarBlokir.innerHTML = "";

  if (daftarNomorBlokir.length === 0) {
    wadahDaftarBlokir.innerHTML = "<li class='item-modal-list'><small>Tidak ada kontak yang diblokir saat ini.</small></li>";
    return;
  }

  for (var i = 0; i < daftarNomorBlokir.length; i++) {
    var noBlokir = daftarNomorBlokir[i];
    var info = daftarBlokirSaya[noBlokir] || {};
    var namaTampil = (semuaProfil[noBlokir] && semuaProfil[noBlokir].nama) || info.nama || noBlokir;

    var li = document.createElement("li");
    li.className = "item-modal-list";

    var divInfo = document.createElement("div");
    divInfo.innerHTML = "<strong>" + namaTampil + "</strong><small>" + noBlokir + "</small>";

    var btnUnblock = document.createElement("button");
    btnUnblock.type = "button";
    btnUnblock.textContent = "Unblock";
    (function(targetNo) {
      btnUnblock.addEventListener("click", function() {
        bukaBlokirNomorTarget(targetNo);
      });
    })(noBlokir);

    li.appendChild(divInfo);
    li.appendChild(btnUnblock);
    wadahDaftarBlokir.appendChild(li);
  }
}

if (tombolBukaBlokir) {
  tombolBukaBlokir.addEventListener("click", function() {
    renderDaftarBlokir();
    modalBlokir.style.display = "flex";
  });
}

if (tombolTutupModalBlokir) {
  tombolTutupModalBlokir.addEventListener("click", function() {
    modalBlokir.style.display = "none";
  });
}

function pantauMengetikLawan(nomorLawan) {
  if (refMengetikLawan) {
    refMengetikLawan.off();
    refMengetikLawan = null;
  }
  lawanMengetik = false;
  if (!nomorHpSaya || !nomorLawan || tipeObrolanAktif === "grup") {
    return;
  }
  var idRuang = buatIdRuang(nomorHpSaya, nomorLawan);
  refMengetikLawan = database.ref("mengetik/" + idRuang + "/" + nomorLawan);
  refMengetikLawan.on("value", function(snapshot) {
    lawanMengetik = snapshot.val() === true;
    perbaruiHeaderObrolan();
  });
}

function pantauStatusDiblokirLawan(nomorLawan) {
  if (refDiblokirLawan) {
    refDiblokirLawan.off();
    refDiblokirLawan = null;
  }
  diblokirOlehLawan = false;
  if (!nomorHpSaya || !nomorLawan || tipeObrolanAktif === "grup") {
    return;
  }
  refDiblokirLawan = database.ref("blokir_user/" + nomorLawan + "/" + nomorHpSaya);
  refDiblokirLawan.on("value", function(snapshot) {
    diblokirOlehLawan = snapshot.exists();
  });
}

if (tombolKembali) {
  tombolKembali.addEventListener("click", function() {
    document.body.classList.remove("mode-chat-hp");
  });
}

// 4. Variabel & fungsi Menu Tekan Lama Chat (Balas, Bintang, Hapus, Salin, Teruskan) & Tampilan WhatsApp
var pesanDipilihAksi = null;
var pesanSedangDibalas = null;
var pesanBerbintangLokal = JSON.parse(localStorage.getItem("pesanBerbintang_ngobrolyuk") || "{}");

var headerObrolanEl = document.querySelector("#header-obrolan");
var headerAksiPesanEl = document.querySelector("#header-aksi-pesan");
var tombolBatalPilihPesan = document.querySelector("#tombol-batal-pilih-pesan");
var aksiBalasPesan = document.querySelector("#aksi-balas-pesan");
var aksiBintangPesan = document.querySelector("#aksi-bintang-pesan");
var aksiHapusPesan = document.querySelector("#aksi-hapus-pesan");
var aksiSalinPesan = document.querySelector("#aksi-salin-pesan");
var aksiTeruskanPesan = document.querySelector("#aksi-teruskan-pesan");

var kotakBalasAktif = document.querySelector("#kotak-balas-aktif");
var balasNamaPengirim = document.querySelector("#balas-nama-pengirim");
var balasCuplikanTeks = document.querySelector("#balas-cuplikan-teks");
var tombolBatalBalas = document.querySelector("#tombol-batal-balas");

var tombolMenuChatWa = document.querySelector("#tombol-menu-chat-wa");
var dropdownMenuChatWa = document.querySelector("#dropdown-menu-chat-wa");
var tombolLihatPesanBintang = document.querySelector("#tombol-lihat-pesan-bintang");
var modalPesanBintang = document.querySelector("#modal-pesan-bintang");
var tombolTutupModalBintang = document.querySelector("#tombol-tutup-modal-bintang");
var daftarPesanBintangEl = document.querySelector("#daftar-pesan-bintang");

var modalTeruskanPesan = document.querySelector("#modal-teruskan-pesan");
var tombolTutupModalTeruskan = document.querySelector("#tombol-tutup-modal-teruskan");
var cuplikanPesanDiteruskan = document.querySelector("#cuplikan-pesan-diteruskan");
var daftarTujuanTeruskan = document.querySelector("#daftar-tujuan-teruskan");

if (tombolMenuChatWa && dropdownMenuChatWa) {
  tombolMenuChatWa.addEventListener("click", function(e) {
    e.stopPropagation();
    dropdownMenuChatWa.style.display = (dropdownMenuChatWa.style.display === "flex") ? "none" : "flex";
  });
  document.addEventListener("click", function() {
    dropdownMenuChatWa.style.display = "none";
  });
}

function perbaruiTombolKirimAtauVn() {
  var btnVnEl = document.getElementById("tombol-voice-note");
  if (!inputPesan || !tombolKirim || !btnVnEl) return;
  if (inputPesan.value.trim() !== "") {
    tombolKirim.style.display = "flex";
    btnVnEl.style.display = "none";
  } else {
    tombolKirim.style.display = "none";
    btnVnEl.style.display = "flex";
  }
}

inputPesan.addEventListener("input", perbaruiTombolKirimAtauVn);

function tutupModePilihPesan() {
  pesanDipilihAksi = null;
  if (headerAksiPesanEl) headerAksiPesanEl.style.display = "none";
  if (headerObrolanEl) headerObrolanEl.style.display = "flex";
  var semuaTerpilih = document.querySelectorAll(".baris-pesan-wa.terpilih-aksi");
  for (var i = 0; i < semuaTerpilih.length; i++) {
    semuaTerpilih[i].classList.remove("terpilih-aksi");
  }
}

function bukaModePilihPesan(itemPesan, elemenBaris) {
  tutupModePilihPesan();
  pesanDipilihAksi = itemPesan;
  if (elemenBaris) elemenBaris.classList.add("terpilih-aksi");
  if (headerObrolanEl) headerObrolanEl.style.display = "none";
  if (headerAksiPesanEl) headerAksiPesanEl.style.display = "flex";
  if (navigator.vibrate) {
    try { navigator.vibrate(35); } catch (e) {}
  }
}

if (tombolBatalPilihPesan) {
  tombolBatalPilihPesan.addEventListener("click", tutupModePilihPesan);
}

function aturKutipanBalasan(itemPesan) {
  if (!itemPesan) return;
  pesanSedangDibalas = {
    idPesan: itemPesan.idPesan || "",
    pengirimNomor: itemPesan.pengirimNomor || "",
    namaPengirim: (itemPesan.pengirimNomor === nomorHpSaya) ? "Anda" : ambilNamaTampil(itemPesan.pengirimNomor),
    teks: itemPesan.teks || (itemPesan.voiceNote ? "🎤 Pesan Suara" : (itemPesan.sekaliLihat ? "🔒 Foto 1x Lihat" : "Pesan"))
  };
  if (balasNamaPengirim) balasNamaPengirim.textContent = pesanSedangDibalas.namaPengirim;
  if (balasCuplikanTeks) balasCuplikanTeks.textContent = pesanSedangDibalas.teks;
  if (kotakBalasAktif) kotakBalasAktif.style.display = "flex";
  inputPesan.focus();
}

function batalKutipanBalasan() {
  pesanSedangDibalas = null;
  if (kotakBalasAktif) kotakBalasAktif.style.display = "none";
}

if (tombolBatalBalas) {
  tombolBatalBalas.addEventListener("click", batalKutipanBalasan);
}

if (aksiBalasPesan) {
  aksiBalasPesan.addEventListener("click", function() {
    var target = pesanDipilihAksi;
    tutupModePilihPesan();
    aturKutipanBalasan(target);
  });
}

if (aksiBintangPesan) {
  aksiBintangPesan.addEventListener("click", function() {
    if (!pesanDipilihAksi || !pesanDipilihAksi.idPesan) return;
    var idP = pesanDipilihAksi.idPesan;
    if (pesanBerbintangLokal[idP]) {
      delete pesanBerbintangLokal[idP];
    } else {
      pesanBerbintangLokal[idP] = {
        idPesan: idP,
        ruangId: kontakAktif,
        ruangTipe: tipeObrolanAktif,
        namaPengirim: (pesanDipilihAksi.pengirimNomor === nomorHpSaya) ? "Anda" : ambilNamaTampil(pesanDipilihAksi.pengirimNomor),
        teks: pesanDipilihAksi.teks || (pesanDipilihAksi.voiceNote ? "🎤 Pesan Suara" : "📷 Media"),
        waktu: pesanDipilihAksi.waktu || ""
      };
    }
    localStorage.setItem("pesanBerbintang_ngobrolyuk", JSON.stringify(pesanBerbintangLokal));
    tutupModePilihPesan();
    tampilkanPesan();
  });
}

if (aksiHapusPesan) {
  aksiHapusPesan.addEventListener("click", function() {
    if (!pesanDipilihAksi || !pesanDipilihAksi.idPesan) return;
    var idTarget = pesanDipilihAksi.idPesan;
    tutupModePilihPesan();
    hapusPesanSatuan(idTarget);
  });
}

if (aksiSalinPesan) {
  aksiSalinPesan.addEventListener("click", function() {
    if (!pesanDipilihAksi) return;
    var teksSalin = pesanDipilihAksi.teks || "";
    tutupModePilihPesan();
    if (!teksSalin) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(teksSalin);
    } else {
      var ta = document.createElement("textarea");
      ta.value = teksSalin;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
  });
}

if (aksiTeruskanPesan) {
  aksiTeruskanPesan.addEventListener("click", function() {
    if (!pesanDipilihAksi) return;
    var pesanUntukDiteruskan = pesanDipilihAksi;
    tutupModePilihPesan();

    var teksForward = pesanUntukDiteruskan.teks || (pesanUntukDiteruskan.voiceNote ? "🎤 Pesan Suara" : "");
    if (!teksForward && !pesanUntukDiteruskan.voiceNote) {
      alert("Foto 1x lihat tidak dapat diteruskan demi privasi.");
      return;
    }

    cuplikanPesanDiteruskan.textContent = "Pesan: \"" + teksForward + "\"";
    daftarTujuanTeruskan.innerHTML = "";

    var daftarTujuan = [];
    for (var i = 0; i < daftarNomorKontak.length; i++) {
      var no = daftarNomorKontak[i];
      if (!daftarBlokirSaya[no]) {
        daftarTujuan.push({ id: no, tipe: "pribadi", nama: ambilNamaTampil(no), sub: no });
      }
    }
    var idGrupList = Object.keys(dataGrupSaya);
    for (var g = 0; g < idGrupList.length; g++) {
      var idG = idGrupList[g];
      daftarTujuan.push({ id: idG, tipe: "grup", nama: dataGrupSaya[idG].nama || "Grup", sub: "Grup NgobrolYuk" });
    }

    for (var k = 0; k < daftarTujuan.length; k++) {
      var tujuan = daftarTujuan[k];
      var li = document.createElement("li");
      li.className = "item-modal-list";
      li.innerHTML = "<div><strong>" + tujuan.nama + "</strong><small>" + tujuan.sub + "</small></div>";
      var btnKirimFwd = document.createElement("button");
      btnKirimFwd.type = "button";
      btnKirimFwd.textContent = "Kirim";
      (function(targetT) {
        btnKirimFwd.addEventListener("click", function() {
          var namaSaya = inputNama.value.trim() || nomorHpSaya;
          var jam = ambilJamSekarang();
          var payloadFwd = {
            pengirimNomor: nomorHpSaya,
            pengirimNama: namaSaya,
            teks: teksForward,
            diteruskan: true,
            waktu: jam,
            timestamp: Date.now()
          };
          if (pesanUntukDiteruskan.voiceNote) {
            payloadFwd.voiceNote = pesanUntukDiteruskan.voiceNote;
            payloadFwd.durasiVn = pesanUntukDiteruskan.durasiVn || "00:00";
          }
          if (targetT.tipe === "grup") {
            database.ref("chat_grup/" + targetT.id).push(payloadFwd);
          } else {
            var idR = buatIdRuang(nomorHpSaya, targetT.id);
            payloadFwd.dibaca = false;
            database.ref("chat_pribadi/" + idR).push(payloadFwd);
            kirimAntreanNotifKePenerima(targetT.id, namaSaya, teksForward, nomorHpSaya, "pribadi");
          }
          modalTeruskanPesan.style.display = "none";
          bukaObrolanDariTarget(targetT.id, targetT.tipe);
        });
      })(tujuan);
      li.appendChild(btnKirimFwd);
      daftarTujuanTeruskan.appendChild(li);
    }
    modalTeruskanPesan.style.display = "flex";
  });
}

if (tombolTutupModalTeruskan) {
  tombolTutupModalTeruskan.addEventListener("click", function() {
    modalTeruskanPesan.style.display = "none";
  });
}

if (tombolLihatPesanBintang) {
  tombolLihatPesanBintang.addEventListener("click", function() {
    daftarPesanBintangEl.innerHTML = "";
    var semuaIdBintang = Object.keys(pesanBerbintangLokal);
    if (semuaIdBintang.length === 0) {
      daftarPesanBintangEl.innerHTML = "<li class='item-modal-list'><small>Belum ada pesan berbintang. Tekan lama pesan di chat lalu ketuk ikon ⭐.</small></li>";
    } else {
      for (var i = 0; i < semuaIdBintang.length; i++) {
        var b = pesanBerbintangLokal[semuaIdBintang[i]];
        var li = document.createElement("li");
        li.className = "item-modal-list";
        li.innerHTML = "<div><strong>⭐ " + b.namaPengirim + " (" + b.waktu + ")</strong><small>" + b.teks + "</small></div>";
        daftarPesanBintangEl.appendChild(li);
      }
    }
    modalPesanBintang.style.display = "flex";
  });
}

if (tombolTutupModalBintang) {
  tombolTutupModalBintang.addEventListener("click", function() {
    modalPesanBintang.style.display = "none";
  });
}

function formatLabelTanggalChat(ts) {
  if (!ts) return "";
  var d = new Date(ts);
  var sekarang = new Date();
  var kemaren = new Date(sekarang.getTime() - 86400000);
  if (d.toDateString() === sekarang.toDateString()) return "Hari ini";
  if (d.toDateString() === kemaren.toDateString()) return "Kemarin";
  var namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return d.getDate() + " " + namaBulan[d.getMonth()] + " " + d.getFullYear();
}

function bersihkanFotoKadaluarsa(pathKoleksi, daftarPesan) {
  var sekarang = Date.now();
  for (var i = 0; i < daftarPesan.length; i++) {
    var msg = daftarPesan[i];
    if (msg && msg.idPesan && msg.gambar) {
      var batas = msg.kadaluarsaPada || ((msg.timestamp || sekarang) + SATU_HARI_MS);
      if (sekarang >= batas) {
        database.ref(pathKoleksi + "/" + msg.idPesan).update({
          gambar: null,
          kadaluarsa: true
        });
      }
    }
  }
}

setInterval(function() {
  if (!nomorHpSaya) return;
  var semuaKunciRuang = Object.keys(pesanPerRuang);
  for (var i = 0; i < semuaKunciRuang.length; i++) {
    var k = semuaKunciRuang[i];
    var path = (k.indexOf("grup_") === 0) ? ("chat_grup/" + k) : ("chat_pribadi/" + k);
    bersihkanFotoKadaluarsa(path, pesanPerRuang[k] || []);
  }
}, 30000);

function bukaDanHapusFotoSekaliLihat(pathPesan, dataGambarAsli, namaFileAsli) {
  if (!dataGambarAsli) {
    alert("Foto ini sudah pernah dibuka atau telah kedaluwarsa (1x24 jam) dan terhapus otomatis dari sistem.");
    return;
  }

  bukaPratinjauFoto(dataGambarAsli, "🔒 Foto 1x Lihat • Kualitas Asli", true, namaFileAsli || ("NgobrolYuk-Asli-" + Date.now() + ".jpg"));

  database.ref(pathPesan).update({
    gambar: null,
    sudahDibuka: true,
    dibukaOleh: nomorHpSaya,
    dibukaPada: Date.now()
  });
}

function tampilkanPesan() {
  tutupModePilihPesan();
  kotakPesan.innerHTML = "";
  if (kontakAktif === "" || nomorHpSaya === "") {
    kotakPesan.innerHTML = "<div class='chip-tanggal-wa'>Pilih kontak di sebelah kiri atau tambahkan nomor HP teman untuk mulai mengobrol.</div>";
    return;
  }

  var idRuang = ambilIdRuangAktif();
  var pathKoleksi = (tipeObrolanAktif === "grup") ? ("chat_grup/" + idRuang) : ("chat_pribadi/" + idRuang);
  var daftar = ambilRiwayatTampil(idRuang);

  if (daftar.length === 0) {
    var namaRuang = (tipeObrolanAktif === "grup") ? ((dataGrupSaya[kontakAktif] && dataGrupSaya[kontakAktif].nama) || "grup ini") : ambilNamaTampil(kontakAktif);
    kotakPesan.innerHTML = "<div class='chip-tanggal-wa'>Belum ada pesan di " + namaRuang + ". Ketik pesan di bawah untuk mulai mengobrol.</div>";
    return;
  }

  var labelTanggalTerakhir = "";

  for (var i = 0; i < daftar.length; i++) {
    var item = daftar[i];

    if (item.timestamp) {
      var labelTgl = formatLabelTanggalChat(item.timestamp);
      if (labelTgl && labelTgl !== labelTanggalTerakhir) {
        labelTanggalTerakhir = labelTgl;
        var chipTgl = document.createElement("div");
        chipTgl.className = "chip-tanggal-wa";
        chipTgl.textContent = labelTgl;
        kotakPesan.appendChild(chipTgl);
      }
    }

    if (item.sistem) {
      var pSis = document.createElement("p");
      pSis.className = "pesan-sistem";
      pSis.textContent = item.teks;
      kotakPesan.appendChild(pSis);
      continue;
    }

    var pengirimNomor = item.pengirimNomor || "";
    var isSaya = (pengirimNomor === nomorHpSaya);

    var barisWa = document.createElement("div");
    if (item.id) barisWa.setAttribute("data-id-pesan", item.id);
    barisWa._dataPesanAsli = {
      idPesan: item.id || item.idPesan || "",
      pengirimNomor: item.pengirimNomor || "",
      pengirimNama: item.pengirimNama || "",
      teks: item.teks || "",
      voiceNote: !!item.voiceNote,
      sekaliLihat: !!item.sekaliLihat
    };
    barisWa.className = "baris-pesan-wa" + (isSaya ? " pesan-saya" : "");

    var bubble = document.createElement("div");
    bubble.className = "gelembung-wa";

    // Pasang deteksi Tekan Lama (Long Press 450ms) persis WhatsApp
    (function(msgObj, rowEl) {
      var timerTekan = null;
      rowEl.addEventListener("pointerdown", function(ev) {
        if (ev.button && ev.button !== 0) return;
        timerTekan = setTimeout(function() {
          bukaModePilihPesan(msgObj, rowEl);
        }, 450);
      });
      rowEl.addEventListener("pointerup", function() { clearTimeout(timerTekan); });
      rowEl.addEventListener("pointermove", function() { clearTimeout(timerTekan); });
      rowEl.addEventListener("pointercancel", function() { clearTimeout(timerTekan); });
      rowEl.addEventListener("contextmenu", function(ev) {
        ev.preventDefault();
        bukaModePilihPesan(msgObj, rowEl);
      });
    })(item, barisWa);

    if (item.diteruskan) {
      var lblFwd = document.createElement("small");
      lblFwd.style.cssText = "display:block; color:#667781; font-style:italic; font-size:11px; margin-bottom:2px;";
      lblFwd.textContent = "↪ Diteruskan";
      bubble.appendChild(lblFwd);
    }

    if (!isSaya && tipeObrolanAktif === "grup") {
      var namaGrupPengirim = document.createElement("span");
      namaGrupPengirim.className = "nama-pengirim-grup-wa";
      namaGrupPengirim.textContent = ambilNamaTampil(pengirimNomor);
      bubble.appendChild(namaGrupPengirim);
    }

    if (item.balasanUntuk && item.balasanUntuk.teks) {
      var quoteBox = document.createElement("div");
      quoteBox.className = "kutipan-dalam-gelembung";
      quoteBox.innerHTML =
        "<strong>" + (item.balasanUntuk.namaPengirim || "Pesan") + "</strong>" +
        "<small>" + item.balasanUntuk.teks + "</small>";
      bubble.appendChild(quoteBox);
    }

    if (item.riwayatCall) {
      var callCard = document.createElement("div");
      callCard.className = "kartu-riwayat-panggilan-wa";
      var judulCall = item.riwayatCall.jenis === "video" ? "Panggilan video" : "Telepon suara";
      var subCall = item.riwayatCall.keterangan || "Panggilan selesai";
      callCard.innerHTML =
        "<div class='ikon-call-bubble'>📞</div>" +
        "<div class='info-call-bubble'><strong>" + judulCall + "</strong><small>" + subCall + "</small></div>";
      bubble.appendChild(callCard);
    } else if (item.voiceNote) {
      var vnWrap = document.createElement("div");
      vnWrap.className = "vn-player-bubble";

      var btnPlay = document.createElement("button");
      btnPlay.type = "button";
      btnPlay.className = "vn-btn-play";
      btnPlay.textContent = "▶";

      var progWrap = document.createElement("div");
      progWrap.className = "vn-progress-wrap";

      var slider = document.createElement("input");
      slider.type = "range";
      slider.className = "vn-progress-bar";
      slider.min = 0;
      slider.max = 100;
      slider.value = 0;

      var metaRow = document.createElement("div");
      metaRow.className = "vn-meta-row";
      var durSpan = document.createElement("span");
      durSpan.textContent = item.durasiVn || "00:00";
      var speedBtn = document.createElement("button");
      speedBtn.type = "button";
      speedBtn.className = "vn-btn-speed";
      speedBtn.textContent = "1x";

      metaRow.appendChild(durSpan);
      metaRow.appendChild(speedBtn);
      progWrap.appendChild(slider);
      progWrap.appendChild(metaRow);

      vnWrap.appendChild(btnPlay);
      vnWrap.appendChild(progWrap);

      var audioEl = new Audio(item.voiceNote);
      var kecepatanList = [1, 1.5, 2];
      var idxSpeed = 0;

      btnPlay.addEventListener("click", function() {
        if (audioEl.paused) {
          audioEl.play();
          btnPlay.textContent = "⏸";
        } else {
          audioEl.pause();
          btnPlay.textContent = "▶";
        }
      });

      speedBtn.addEventListener("click", function() {
        idxSpeed = (idxSpeed + 1) % kecepatanList.length;
        audioEl.playbackRate = kecepatanList[idxSpeed];
        speedBtn.textContent = kecepatanList[idxSpeed] + "x";
      });

      audioEl.addEventListener("timeupdate", function() {
        if (audioEl.duration && !isNaN(audioEl.duration)) {
          slider.value = (audioEl.currentTime / audioEl.duration) * 100;
          var m = Math.floor(audioEl.currentTime / 60);
          var d = Math.floor(audioEl.currentTime % 60);
          durSpan.textContent = (m < 10 ? "0" : "") + m + ":" + (d < 10 ? "0" : "") + d;
        }
      });

      slider.addEventListener("input", function() {
        if (audioEl.duration && !isNaN(audioEl.duration)) {
          audioEl.currentTime = (slider.value / 100) * audioEl.duration;
        }
      });

      audioEl.addEventListener("ended", function() {
        btnPlay.textContent = "▶";
        slider.value = 0;
        durSpan.textContent = item.durasiVn || "00:00";
      });

      bubble.appendChild(vnWrap);
    } else if (item.kartuKontak && item.kartuKontak.nomor) {
      var kData = item.kartuKontak;
      var kartuDiv = document.createElement("div");
      kartuDiv.className = "kartu-kontak-chat";
      kartuDiv.innerHTML =
        "<strong>📇 " + (kData.nama || kData.nomor) + "</strong>" +
        "<small>" + kData.nomor + " • Ketuk untuk lihat profil / chat</small>";
      (function(noKartu) {
        kartuDiv.addEventListener("click", function() {
          if (noKartu === nomorHpSaya) {
            alert("Ini adalah nomor HP Anda sendiri.");
            return;
          }
          simpanDanBukaKontakDariTautan(noKartu);
        });
      })(kData.nomor);
      bubble.appendChild(kartuDiv);
    } else if (item.teks) {
      var spanTeks = document.createElement("span");
      var regexUrl = /(https?:\/\/[^\s<>"']+)/gi;
      var bagianTeks = String(item.teks).split(regexUrl);
      for (var idxBag = 0; idxBag < bagianTeks.length; idxBag++) {
        var segmen = bagianTeks[idxBag];
        if (!segmen) continue;
        if (/^https?:\/\/[^\s<>"']+$/i.test(segmen)) {
          var tautan = document.createElement("a");
          tautan.href = segmen;
          tautan.textContent = segmen;
          tautan.target = "_blank";
          tautan.rel = "noopener noreferrer";
          tautan.style.color = "#0b57d0";
          tautan.style.textDecoration = "underline";
          tautan.style.wordBreak = "break-all";
          tautan.addEventListener("click", function(ev) {
            ev.stopPropagation();
            try {
              var uObj = new URL(this.href);
              var kodeGrup = uObj.searchParams.get("grup");
              if (kodeGrup && typeof prosesGabungGrupDariLink === "function") {
                ev.preventDefault();
                prosesGabungGrupDariLink(kodeGrup);
              }
            } catch (e) {}
          });
          spanTeks.appendChild(tautan);
        } else {
          spanTeks.appendChild(document.createTextNode(segmen));
        }
      }
      bubble.appendChild(spanTeks);
    }

    if (item.sekaliLihat || item.gambar || item.sudahDibuka || item.kadaluarsa) {
      var kotakFoto = document.createElement("div");
      var sudahTerhapus = !item.gambar || item.sudahDibuka || item.kadaluarsa;

      if (sudahTerhapus) {
        kotakFoto.className = "kartu-foto-sekali-lihat sudah-hilang";
        var statusHapus = item.kadaluarsa
          ? "⌛ Foto tidak dibuka 1x24 jam & telah terhapus otomatis di sistem"
          : "🚫 Foto 1x lihat sudah dibuka & terhapus otomatis dari sistem";
        kotakFoto.innerHTML = "<strong>" + statusHapus + "</strong>";
      } else if (isSaya) {
        kotakFoto.className = "kartu-foto-sekali-lihat";
        kotakFoto.innerHTML =
          "<strong>🔒 Foto Kualitas Asli Terkirim (1x Lihat)</strong>" +
          "<small>" + (item.infoUkuranAsli || "Kualitas Asli") + " • Otomatis terhapus setelah dibuka atau 1x24 jam</small>";
      } else {
        kotakFoto.className = "kartu-foto-sekali-lihat";
        kotakFoto.innerHTML =
          "<strong>🔒 Foto Sekali Lihat (Kualitas Asli)</strong>" +
          "<small>" + (item.infoUkuranAsli || "Kualitas Asli") + " • Hanya bisa dibuka 1 kali & langsung terhapus di sistem</small>";

        var btnBukaFoto = document.createElement("button");
        btnBukaFoto.type = "button";
        btnBukaFoto.className = "tombol-buka-sekali-lihat";
        btnBukaFoto.textContent = "👁️ Buka Foto & Download";
        (function(pathTarget, sumberAsli, namaAsli) {
          btnBukaFoto.addEventListener("click", function() {
            bukaDanHapusFotoSekaliLihat(pathTarget, sumberAsli, namaAsli);
          });
        })(pathKoleksi + "/" + item.idPesan, item.gambar, item.namaFileAsli);
        kotakFoto.appendChild(btnBukaFoto);
      }

      bubble.appendChild(kotakFoto);
    }

    var metaBawah = document.createElement("span");
    metaBawah.className = "meta-waktu-wa";
    var ikonBintang = (item.idPesan && pesanBerbintangLokal[item.idPesan]) ? "★ " : "";
    var tandaCentang = "";
    if (isSaya && tipeObrolanAktif === "pribadi") {
      var kelasCentang = item.dibaca ? "centang-pesan dibaca" : "centang-pesan";
      tandaCentang = "<span class='" + kelasCentang + "'>✓✓</span>";
    }
    metaBawah.innerHTML = ikonBintang + (item.waktu || "") + " " + tandaCentang;
    bubble.appendChild(metaBawah);

    barisWa.appendChild(bubble);
    kotakPesan.appendChild(barisWa);
  }

  kotakPesan.scrollTop = kotakPesan.scrollHeight;
}

function ambilJamSekarang() {
  var sekarang = new Date();
  var jam = sekarang.getHours();
  var menit = sekarang.getMinutes();
  if (jam < 10) jam = "0" + jam;
  if (menit < 10) menit = "0" + menit;
  return jam + "." + menit;
}

// 5. Mengirim pesan teks (termasuk kutipan balasan) & foto kualitas asli 1x lihat
function kirimPesan() {
  if (kontakAktif === "" || nomorHpSaya === "") {
    alert("Tambahkan atau pilih kontak/grup terlebih dahulu.");
    return;
  }

  if (tipeObrolanAktif === "pribadi") {
    if (daftarBlokirSaya[kontakAktif]) {
      alert("Anda telah memblokir nomor ini. Klik Unblock terlebih dahulu untuk mengirim pesan.");
      return;
    }
    if (diblokirOlehLawan) {
      alert("Pesan tidak dapat dikirim karena kontak ini memblokir Anda.");
      return;
    }
  }

  var teksBaru = inputPesan.value.trim();
  if (teksBaru === "") {
    return;
  }

  var namaSaya = inputNama.value.trim() || nomorHpSaya;
  var waktuSekarang = ambilJamSekarang();
  var payloadPesan = {
    pengirimNomor: nomorHpSaya,
    pengirimNama: namaSaya,
    teks: teksBaru,
    waktu: waktuSekarang,
    timestamp: Date.now()
  };

  if (pesanSedangDibalas) {
    payloadPesan.balasanUntuk = pesanSedangDibalas;
  }

  if (tipeObrolanAktif === "grup") {
    database.ref("chat_grup/" + kontakAktif).push(payloadPesan);
    var infoG = dataGrupSaya[kontakAktif] || {};
    var anggotaG = infoG.anggota ? Object.keys(infoG.anggota) : [];
    for (var i = 0; i < anggotaG.length; i++) {
      kirimAntreanNotifKePenerima(anggotaG[i], infoG.nama || "Grup NgobrolYuk", namaSaya + ": " + teksBaru, kontakAktif, "grup");
    }
  } else {
    var idRuang = buatIdRuang(nomorHpSaya, kontakAktif);
    payloadPesan.dibaca = false;
    database.ref("kontak_user/" + nomorHpSaya + "/" + kontakAktif).update({
      nomor: kontakAktif
    });
    database.ref("kontak_user/" + kontakAktif + "/" + nomorHpSaya).update({
      nomor: nomorHpSaya
    });
    database.ref("chat_pribadi/" + idRuang).push(payloadPesan);
    kirimAntreanNotifKePenerima(kontakAktif, namaSaya, teksBaru, nomorHpSaya, "pribadi");
  }

  inputPesan.value = "";
  batalKutipanBalasan();
  perbaruiTombolKirimAtauVn();
  clearTimeout(timerMengetik);
  aturStatusMengetik(false);
}

tombolKirim.addEventListener("click", kirimPesan);
inputPesan.addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    kirimPesan();
  }
});

function kirimFotoKualitasAsli(dataGambarAsli, namaFileAsli, infoUkuranAsli) {
  if (kontakAktif === "" || nomorHpSaya === "" || !dataGambarAsli) {
    return;
  }

  if (tipeObrolanAktif === "pribadi" && (daftarBlokirSaya[kontakAktif] || diblokirOlehLawan)) {
    alert("Tidak dapat mengirim foto ke kontak yang diblokir.");
    return;
  }

  var caption = inputPesan.value.trim();
  var namaSaya = inputNama.value.trim() || nomorHpSaya;
  var waktuSekarang = ambilJamSekarang();
  var waktuKirim = Date.now();

  var payloadFoto = {
    pengirimNomor: nomorHpSaya,
    pengirimNama: namaSaya,
    teks: caption,
    gambar: dataGambarAsli,
    sekaliLihat: true,
    namaFileAsli: namaFileAsli || ("NgobrolYuk-Asli-" + waktuKirim + ".jpg"),
    infoUkuranAsli: infoUkuranAsli || "Kualitas Asli",
    waktu: waktuSekarang,
    timestamp: waktuKirim,
    kadaluarsaPada: waktuKirim + SATU_HARI_MS
  };

  if (tipeObrolanAktif === "grup") {
    database.ref("chat_grup/" + kontakAktif).push(payloadFoto);
    var infoG = dataGrupSaya[kontakAktif] || {};
    var anggotaG = infoG.anggota ? Object.keys(infoG.anggota) : [];
    for (var i = 0; i < anggotaG.length; i++) {
      kirimAntreanNotifKePenerima(anggotaG[i], infoG.nama || "Grup NgobrolYuk", namaSaya + ": 🔒 Foto 1x Lihat (Kualitas Asli)", kontakAktif, "grup");
    }
  } else {
    var idRuang = buatIdRuang(nomorHpSaya, kontakAktif);
    payloadFoto.dibaca = false;
    database.ref("kontak_user/" + nomorHpSaya + "/" + kontakAktif).update({
      nomor: kontakAktif
    });
    database.ref("kontak_user/" + kontakAktif + "/" + nomorHpSaya).update({
      nomor: nomorHpSaya
    });
    database.ref("chat_pribadi/" + idRuang).push(payloadFoto);
    kirimAntreanNotifKePenerima(kontakAktif, namaSaya, "🔒 Foto 1x Lihat (Kualitas Asli)", nomorHpSaya, "pribadi");
  }

  inputPesan.value = "";
  perbaruiTombolKirimAtauVn();
  clearTimeout(timerMengetik);
  aturStatusMengetik(false);
}

tombolPilihFoto.addEventListener("click", function() {
  if (kontakAktif === "" || nomorHpSaya === "") {
    alert("Tambahkan atau pilih kontak/grup terlebih dahulu.");
    return;
  }
  inputFotoChat.click();
});

inputFotoChat.addEventListener("change", function() {
  var file = this.files[0];
  if (!file) return;

  if (file.size > 9500000) {
    alert("Ukuran file foto melebihi batas 9,5 MB. Pilih foto di bawah 9,5 MB agar kualitas asli dapat terkirim penuh.");
    this.value = "";
    return;
  }

  var ukuranMb = (file.size / (1024 * 1024)).toFixed(2);
  var infoUkuran = (ukuranMb >= 1 ? (ukuranMb + " MB") : (Math.round(file.size / 1024) + " KB")) + " • Kualitas Asli";

  var uObj = URL.createObjectURL(file);
  var imgT = new Image();
  imgT.onload = function() {
    try {
      var maks = 1280, w = imgT.width, h = imgT.height;
      if (w > maks || h > maks) {
        if (w > h) { h = Math.round((h * maks) / w); w = maks; }
        else { w = Math.round((w * maks) / h); h = maks; }
      }
      var k = document.createElement("canvas");
      k.width = w; k.height = h;
      k.getContext("2d").drawImage(imgT, 0, 0, w, h);
      var dK = k.toDataURL("image/jpeg", 0.78);
      k.width = 0; k.height = 0;
      URL.revokeObjectURL(uObj);
      kirimFotoKualitasAsli(dK, file.name, infoUkuran);
    } catch (err) {
      URL.revokeObjectURL(uObj);
      alert("Memori perangkat penuh saat memproses foto.");
    }
  };
  imgT.onerror = function() { URL.revokeObjectURL(uObj); alert("Gagal memuat foto."); };
  imgT.src = uObj;
  this.value = "";
});

function aturStatusMengetik(sedangKetik) {
  if (!nomorHpSaya || !kontakAktif || tipeObrolanAktif === "grup") return;
  var idRuang = buatIdRuang(nomorHpSaya, kontakAktif);
  var refSaya = database.ref("mengetik/" + idRuang + "/" + nomorHpSaya);
  if (sedangKetik) {
    refSaya.set(true);
    refSaya.onDisconnect().remove();
  } else {
    refSaya.remove();
  }
}

inputPesan.addEventListener("input", function() {
  if (!nomorHpSaya || !kontakAktif || tipeObrolanAktif === "grup") return;
  aturStatusMengetik(true);
  clearTimeout(timerMengetik);
  timerMengetik = setTimeout(function() {
    aturStatusMengetik(false);
  }, 2500);
});

// 6. Menampilkan daftar chat & daftar kontak saling simpan
function ubahStatusFavorit(nomorTarget) {
  if (!nomorHpSaya || !nomorTarget) return;
  var statusBaru = !favoritKontakLokal[nomorTarget];
  database.ref("kontak_user/" + nomorHpSaya + "/" + nomorTarget).update({
    nomor: nomorTarget,
    favorit: statusBaru
  });
}

function renderDaftarKontak() {
  var kataKunci = inputCari.value.toLowerCase();
  var tabAktif = document.querySelector("#baris-filter button.aktif");
  var modeFilter = tabAktif ? tabAktif.textContent.toLowerCase() : "semua";

  if (boxBuatGrup) {
    boxBuatGrup.style.display = (modeFilter === "grup") ? "flex" : "none";
  }

  wadahDaftarKontak.innerHTML = "";
  var semuaItem = [];

  for (var i = 0; i < daftarNomorKontak.length; i++) {
    var no = daftarNomorKontak[i];
    if (daftarBlokirSaya[no]) {
      continue;
    }
    var idRuang = buatIdRuang(nomorHpSaya, no);
    var riwayat = ambilRiwayatTampil(idRuang);
    var waktuTerakhir = riwayat.length > 0 ? (riwayat[riwayat.length - 1].timestamp || 0) : 0;
    var salingSimpan = apakahSalingSimpan(no);

    semuaItem.push({
      tipe: "pribadi",
      id: no,
      idRuang: idRuang,
      nama: ambilNamaTampil(no),
      foto: ambilFotoTampil(no),
      favorit: !!favoritKontakLokal[no],
      disimpan: !!statusDisimpanSaya[no],
      salingSimpan: salingSimpan,
      riwayat: riwayat,
      waktuTerakhir: waktuTerakhir
    });
  }

  var daftarIdGrup = Object.keys(dataGrupSaya);
  for (var g = 0; g < daftarIdGrup.length; g++) {
    var idGrup = daftarIdGrup[g];
    var infoGrup = dataGrupSaya[idGrup] || {};
    var riwayatGrup = ambilRiwayatTampil(idGrup);
    var waktuTerakhirGrup = riwayatGrup.length > 0 ? (riwayatGrup[riwayatGrup.length - 1].timestamp || 0) : (infoGrup.dibuatPada || 0);
    semuaItem.push({
      tipe: "grup",
      id: idGrup,
      idRuang: idGrup,
      nama: infoGrup.nama || "Grup NgobrolYuk",
      foto: ambilFotoGrupTampil(infoGrup),
      favorit: false,
      disimpan: true,
      salingSimpan: false,
      riwayat: riwayatGrup,
      waktuTerakhir: waktuTerakhirGrup
    });
  }

  var mapPinChatAktif = {};
  try { mapPinChatAktif = JSON.parse(localStorage.getItem("ngobrolyuk_pin_chat_v1") || "{}"); } catch (e) {}
  semuaItem.sort(function(a, b) {
    var pinA = mapPinChatAktif[a.idRuang] ? 1 : 0;
    var pinB = mapPinChatAktif[b.idRuang] ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;
    return b.waktuTerakhir - a.waktuTerakhir;
  });

  for (var k = 0; k < semuaItem.length; k++) {
    var item = semuaItem[k];
    var jumlahBaru = hitungBelumDibaca(item.idRuang);

    if (modeFilter === "belum dibaca" && jumlahBaru === 0) {
      continue;
    }
    if (modeFilter === "favorit" && !item.favorit) {
      continue;
    }
    if (modeFilter === "grup" && item.tipe !== "grup") {
      continue;
    }
    if (modeFilter === "kontak") {
      if (item.tipe !== "pribadi" || !item.disimpan) {
        continue;
      }
    }

    var cuplikan = (item.tipe === "grup") ? "Ketuk untuk chat grup" : (item.salingSimpan ? "Terdaftar • Saling simpan kontak" : "Ketuk untuk mulai chat");
    var cuplikanHtml = cuplikan;

    if (modeFilter !== "kontak" && item.riwayat.length > 0) {
      var terakhir = item.riwayat[item.riwayat.length - 1];
      var isPesanSaya = terakhir.pengirimNomor === nomorHpSaya;
      var awalan = isPesanSaya ? "Anda: " : (item.tipe === "grup" && terakhir.pengirimNomor ? ambilNamaTampil(terakhir.pengirimNomor) + ": " : "");
      var waktu = terakhir.waktu ? " (" + terakhir.waktu + ")" : "";
      var labelFoto = terakhir.sekaliLihat ? "🔒 Foto 1x Lihat" : (terakhir.gambar ? "📷 Foto" : "");
      var isiCuplikan = terakhir.teks || labelFoto;
      if (labelFoto && terakhir.teks) {
        isiCuplikan = labelFoto + " • " + terakhir.teks;
      }
      cuplikan = awalan + isiCuplikan + waktu;

      var centangCuplikan = "";
      if (isPesanSaya && item.tipe === "pribadi" && !terakhir.sistem) {
        var kelasCentangKecil = terakhir.dibaca ? "centang-pesan dibaca" : "centang-pesan";
        centangCuplikan = " <span class='" + kelasCentangKecil + "'>✓✓</span>";
      }
      cuplikanHtml = cuplikan + centangCuplikan;
    } else if (modeFilter === "kontak") {
      var bioSingkat = (semuaProfil[item.id] && semuaProfil[item.id].deskripsi) ? (" • " + semuaProfil[item.id].deskripsi) : "";
      cuplikan = item.id + (item.salingSimpan ? " • Saling simpan" : "") + bioSingkat;
      cuplikanHtml = cuplikan;
    }

    var teksGabungan = (item.nama + " " + item.id + " " + cuplikan).toLowerCase();
    if (kataKunci !== "" && teksGabungan.indexOf(kataKunci) === -1) {
      continue;
    }

    var li = document.createElement("li");
    li.className = "item-kontak" + (jumlahBaru > 0 ? " belum-dibaca" : "");

    var mapPinLokal = {};
    var mapMuteLokal = {};
    try { mapPinLokal = JSON.parse(localStorage.getItem("ngobrolyuk_pin_chat_v1") || "{}"); } catch (e) {}
    try { mapMuteLokal = JSON.parse(localStorage.getItem("ngobrolyuk_mute_chat_v1") || "{}"); } catch (e) {}
    var isPinnedChat = !!mapPinLokal[item.idRuang];
    var isMutedChat = !!mapMuteLokal[item.idRuang];

    var lencanaPinHtml = isPinnedChat ? "<span style='background:#e0f2f1;color:#00695c;font-size:10px;padding:1px 5px;border-radius:6px;margin-right:4px;font-weight:700;'>PIN</span>" : "";
    var lencanaMuteHtml = isMutedChat ? "<span style='background:#f1f3f4;color:#5f6368;font-size:10px;padding:1px 5px;border-radius:6px;margin-left:4px;'>MUTE</span>" : "";
    var lencanaSalingSimpan = (item.tipe === "pribadi" && item.salingSimpan) ? "<span class='lencana-saling-simpan'>Saling Simpan</span>" : "";

    var kiri = document.createElement("div");
    kiri.className = "kiri-kontak";
    kiri.innerHTML =
      "<img class='foto-kontak-kecil' src='" + item.foto + "' alt='Foto'>" +
      "<div class='info-kontak-kecil'>" +
        "<strong>" + lencanaPinHtml + item.nama + lencanaSalingSimpan + lencanaMuteHtml + "</strong>" +
        "<small>" + cuplikanHtml + "</small>" +
      "</div>";

    var kanan = document.createElement("div");
    kanan.className = "kanan-kontak";
    kanan.style.display = "flex";
    kanan.style.alignItems = "center";
    kanan.style.gap = "4px";

    var btnPinMuteOpsi = document.createElement("button");
    btnPinMuteOpsi.type = "button";
    btnPinMuteOpsi.innerHTML = "&#8942;";
    btnPinMuteOpsi.title = "Sematkan / Bisukan Chat";
    btnPinMuteOpsi.style.cssText = "border:none;background:transparent;color:#54656f;font-size:18px;font-weight:700;padding:4px 8px;cursor:pointer;border-radius:50%;";
    (function(idRuangTarget, namaTarget) {
      btnPinMuteOpsi.addEventListener("click", function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof window.__bukaModalPinMute === "function") {
          window.__bukaModalPinMute(idRuangTarget, namaTarget);
        }
      });
    })(item.idRuang, item.nama);
    kanan.appendChild(btnPinMuteOpsi);

    if (jumlahBaru > 0) {
      var lencana = document.createElement("span");
      lencana.className = "lencana-belum-dibaca";
      lencana.textContent = jumlahBaru;
      kanan.appendChild(lencana);
    }

    if (item.tipe === "pribadi") {
      var btnFav = document.createElement("button");
      btnFav.type = "button";
      btnFav.className = "tombol-favorit" + (item.favorit ? " aktif" : "");
      btnFav.textContent = item.favorit ? "★" : "☆";
      btnFav.title = item.favorit ? "Hapus dari Favorit" : "Tandai Favorit";
      (function(nomorFav) {
        btnFav.addEventListener("click", function(event) {
          event.stopPropagation();
          ubahStatusFavorit(nomorFav);
        });
      })(item.id);
      kanan.appendChild(btnFav);
    }

    li.appendChild(kiri);
    li.appendChild(kanan);

    (function(targetItem) {
      li.addEventListener("click", function() {
        bukaObrolanDariTarget(targetItem.id, targetItem.tipe);
      });
    })(item);

    wadahDaftarKontak.appendChild(li);
  }
}

inputCari.addEventListener("input", renderDaftarKontak);

// 7. Mendengarkan pesan secara real-time + pembersihan foto 1x24 jam + notifikasi pop-up instan
function pantauSimpanBalikTeman(nomorTeman) {
  if (listenerSimpanTeman[nomorTeman]) {
    return;
  }
  listenerSimpanTeman[nomorTeman] = true;

  database.ref("kontak_user/" + nomorTeman + "/" + nomorHpSaya).on("value", function(snapshot) {
    var val = snapshot.val();
    statusDisimpanTeman[nomorTeman] = !!(val && (val.disimpan || val.namaSimpanan));
    renderDaftarKontak();
    if (kontakAktif === nomorTeman && tipeObrolanAktif === "pribadi") {
      perbaruiHeaderObrolan();
      perbaruiBannerKontakAsing();
    }
  });
}

function dengarkanRuangChat(nomorLawan) {
  var idRuang = buatIdRuang(nomorHpSaya, nomorLawan);
  if (listenerRuangAktif[idRuang]) {
    return;
  }
  listenerRuangAktif[idRuang] = true;

  database.ref("chat_pribadi/" + idRuang).on("value", function(snapshot) {
    var dataPesan = snapshot.val();
    var daftarBaru = [];
    if (dataPesan) {
      for (var id in dataPesan) {
        var itemPesan = dataPesan[id];
        itemPesan.idPesan = id;
        daftarBaru.push(itemPesan);
      }
    }
    if (daftarBaru.length > 80) { daftarBaru = daftarBaru.slice(daftarBaru.length - 80); } pesanPerRuang[idRuang] = daftarBaru;
    bersihkanFotoKadaluarsa("chat_pribadi/" + idRuang, daftarBaru);

    if (daftarBaru.length > 0) {
      var terakhir = daftarBaru[daftarBaru.length - 1];
      if (!muatAwalRuang[idRuang]) {
        muatAwalRuang[idRuang] = true;
        idPesanTerakhirNotif[idRuang] = terakhir.idPesan;
      } else if (terakhir.idPesan !== idPesanTerakhirNotif[idRuang]) {
        idPesanTerakhirNotif[idRuang] = terakhir.idPesan;
        if (terakhir.pengirimNomor !== nomorHpSaya && !daftarBlokirSaya[nomorLawan]) {
          if (!sedangMembukaChat(nomorLawan) || tipeObrolanAktif !== "pribadi" || document.hidden) {
            var isiNotif = terakhir.teks || (terakhir.sekaliLihat ? "🔒 Foto 1x Lihat (Kualitas Asli)" : (terakhir.gambar ? "📷 Mengirim foto" : "Pesan baru"));
            tampilkanNotifSistemDanMengambang(ambilNamaTampil(nomorLawan), isiNotif, ambilFotoTampil(nomorLawan), nomorLawan, "pribadi", false);
          }
        }
      }
    } else {
      muatAwalRuang[idRuang] = true;
    }

    if (sedangMembukaChat(nomorLawan) && tipeObrolanAktif === "pribadi") {
      tandaiSudahDibaca(nomorLawan, "pribadi");
      tandaiPesanTerbacaDiServer(nomorLawan);
    }
    renderDaftarKontak();
    if (kontakAktif === nomorLawan && tipeObrolanAktif === "pribadi") {
      tampilkanPesan();
    }
  });
}

function dengarkanRuangGrup(idGrup) {
  if (listenerRuangAktif[idGrup]) {
    return;
  }
  listenerRuangAktif[idGrup] = true;

  database.ref("chat_grup/" + idGrup).limitToLast(80).on("value", function(snapshot) {
    var dataPesan = snapshot.val();
    var daftarBaru = [];
    if (dataPesan) {
      for (var id in dataPesan) {
        var itemPesan = dataPesan[id];
        itemPesan.idPesan = id;
        daftarBaru.push(itemPesan);
      }
    }
    pesanPerRuang[idGrup] = daftarBaru;
    bersihkanFotoKadaluarsa("chat_grup/" + idGrup, daftarBaru);

    if (daftarBaru.length > 0) {
      var terakhir = daftarBaru[daftarBaru.length - 1];
      if (!muatAwalRuang[idGrup]) {
        muatAwalRuang[idGrup] = true;
        idPesanTerakhirNotif[idGrup] = terakhir.idPesan;
      } else if (terakhir.idPesan !== idPesanTerakhirNotif[idGrup]) {
        idPesanTerakhirNotif[idGrup] = terakhir.idPesan;
        if (terakhir.pengirimNomor !== nomorHpSaya && !terakhir.sistem) {
          if (!dataGrupSaya[idGrup] && nomorHpSaya) {
            var arsipG2 = JSON.parse(localStorage.getItem("arsipGrupDihapus_" + nomorHpSaya) || "{}");
            var cacheG = JSON.parse(localStorage.getItem("cacheMetaGrup_" + nomorHpSaya) || "{}");
            var metaPulih = arsipG2[idGrup] || cacheG[idGrup];
            if (arsipG2[idGrup]) {
              delete arsipG2[idGrup];
              localStorage.setItem("arsipGrupDihapus_" + nomorHpSaya, JSON.stringify(arsipG2));
            }
            if (metaPulih && metaPulih.nama) {
              dataGrupSaya[idGrup] = metaPulih;
              database.ref("grup_user/" + nomorHpSaya + "/" + idGrup).set(metaPulih);
            } else if (terakhir.pengirimNomor) {
              database.ref("grup_user/" + terakhir.pengirimNomor + "/" + idGrup).once("value", function(snapTeman) {
                var infoDariTeman = snapTeman.val();
                if (infoDariTeman && infoDariTeman.anggota && infoDariTeman.anggota[nomorHpSaya]) {
                  dataGrupSaya[idGrup] = infoDariTeman;
                  database.ref("grup_user/" + nomorHpSaya + "/" + idGrup).set(infoDariTeman);
                }
              });
            }
          }
          if (!sedangMembukaChat(idGrup) || tipeObrolanAktif !== "grup" || document.hidden) {
            var infoG = dataGrupSaya[idGrup] || {};
            var namaGrup = infoG.nama || "Grup NgobrolYuk";
            var namaPengirim = ambilNamaTampil(terakhir.pengirimNomor);
            var isiNotif = namaPengirim + ": " + (terakhir.teks || (terakhir.sekaliLihat ? "🔒 Foto 1x Lihat (Kualitas Asli)" : (terakhir.gambar ? "📷 Mengirim foto" : "Pesan baru")));
            tampilkanNotifSistemDanMengambang(namaGrup, isiNotif, ambilFotoGrupTampil(infoG), idGrup, "grup", false);
          }
        }
      }
    } else {
      muatAwalRuang[idGrup] = true;
    }

    if (sedangMembukaChat(idGrup) && tipeObrolanAktif === "grup") {
      tandaiSudahDibaca(idGrup, "grup");
    }
    renderDaftarKontak();
    if (kontakAktif === idGrup && tipeObrolanAktif === "grup") {
      tampilkanPesan();
    }
  });
}

// 8. Menambah & menyimpan kontak pribadi (+62 / 62 / 08 / Link Tautan) serta mengelola Grup
function buatKontakBaru() {
  var mentah = inputKontakBaru.value.trim();
  if (mentah.indexOf("grup=") !== -1) {
    inputKontakBaru.value = "";
    prosesGabungGrupDariUndangan(mentah);
    return;
  }

  var nomorBaru = rapikanNomorHp(mentah);
  var namaSimpanan = inputNamaKontakBaru.value.trim();

  if (!validasiNomorIndonesia(nomorBaru)) {
    alert("Masukkan nomor HP yang valid (diawali +628, 628, atau 08) atau tempel tautan kontak.");
    return;
  }

  if (nomorBaru === nomorHpSaya) {
    alert("Tidak bisa menambahkan nomor HP sendiri.");
    return;
  }

  if (daftarBlokirSaya[nomorBaru]) {
    alert("Nomor ini ada di daftar blokir Anda. Buka blokir terlebih dahulu di menu Diblokir.");
    return;
  }

  var dataSimpan = { nomor: nomorBaru, disimpan: true };
  if (namaSimpanan !== "") {
    dataSimpan.namaSimpanan = namaSimpanan;
    namaKontakLokal[nomorBaru] = namaSimpanan;
  }
  statusDisimpanSaya[nomorBaru] = true;

  database.ref("kontak_user/" + nomorHpSaya + "/" + nomorBaru).update(dataSimpan);

  if (daftarNomorKontak.indexOf(nomorBaru) === -1) {
    daftarNomorKontak.push(nomorBaru);
  }

  inputKontakBaru.value = "";
  inputNamaKontakBaru.value = "";
  dengarkanRuangChat(nomorBaru);
  pantauSimpanBalikTeman(nomorBaru);
  bukaObrolanDariTarget(nomorBaru, "pribadi");
}

tombolTambahKontak.addEventListener("click", buatKontakBaru);
inputKontakBaru.addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    buatKontakBaru();
  }
});

function buatKodeUndanganGrup() {
  return "INV_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 7).toUpperCase();
}

if (tombolBuatGrup) {
  tombolBuatGrup.addEventListener("click", function() {
    if (nomorHpSaya === "") return;
    var namaGrup = inputNamaGrupBaru.value.trim();
    var deskripsiGrup = inputDeskripsiGrupBaru ? inputDeskripsiGrupBaru.value.trim() : "";
    var teksAnggota = inputAnggotaGrupBaru.value.trim();

    if (namaGrup === "") {
      alert("Masukkan nama grup terlebih dahulu.");
      return;
    }

    var petaAnggota = {};
    petaAnggota[nomorHpSaya] = true;

    if (teksAnggota !== "") {
      var potongan = teksAnggota.split(",");
      for (var i = 0; i < potongan.length; i++) {
        var noRapi = rapikanNomorHp(potongan[i]);
        if (validasiNomorIndonesia(noRapi) && !petaAnggota[noRapi]) {
          petaAnggota[noRapi] = true;
        }
      }
    }

    var idGrupBaru = "grup_" + Date.now();
    var kodeUndangan = buatKodeUndanganGrup();
    var infoGrupBaru = {
      idGrup: idGrupBaru,
      nama: namaGrup,
      deskripsi: deskripsiGrup,
      foto: "",
      dibuatOleh: nomorHpSaya,
      dibuatPada: Date.now(),
      kodeUndangan: kodeUndangan,
      anggota: petaAnggota
    };

    var semuaAnggota = Object.keys(petaAnggota);
    for (var j = 0; j < semuaAnggota.length; j++) {
      database.ref("grup_user/" + semuaAnggota[j] + "/" + idGrupBaru).set(infoGrupBaru);
    }
    database.ref("undangan_grup/" + kodeUndangan).set(infoGrupBaru);

    inputNamaGrupBaru.value = "";
    if (inputDeskripsiGrupBaru) inputDeskripsiGrupBaru.value = "";
    inputAnggotaGrupBaru.value = "";
    dengarkanRuangGrup(idGrupBaru);
    bukaObrolanDariTarget(idGrupBaru, "grup");
  });
}

function prosesGabungGrupDariUndangan(mentah) {
  if (!nomorHpSaya || !mentah) return;
  var kode = mentah.trim();
  if (kode.indexOf("grup=") !== -1) {
    kode = kode.split("grup=")[1].split("&")[0].trim();
  }
  if (kode === "") return;

  database.ref("undangan_grup/" + kode).once("value")
    .then(function(snapshot) {
      var dataUndangan = snapshot.val();
      if (!dataUndangan || !dataUndangan.idGrup) {
        alert("Tautan atau kode undangan grup tidak valid / sudah tidak aktif.");
        return;
      }

      var idGrup = dataUndangan.idGrup;
      var anggotaBaru = dataUndangan.anggota || {};
      var sudahJadiAnggota = !!anggotaBaru[nomorHpSaya];
      anggotaBaru[nomorHpSaya] = true;
      dataUndangan.anggota = anggotaBaru;

      var daftarAnggota = Object.keys(anggotaBaru);
      var updates = {};
      updates["undangan_grup/" + kode + "/anggota/" + nomorHpSaya] = true;
      updates["grup_user/" + nomorHpSaya + "/" + idGrup] = dataUndangan;

      for (var i = 0; i < daftarAnggota.length; i++) {
        if (daftarAnggota[i] !== nomorHpSaya) {
          updates["grup_user/" + daftarAnggota[i] + "/" + idGrup + "/anggota/" + nomorHpSaya] = true;
        }
      }

      database.ref().update(updates).then(function() {
        if (!sudahJadiAnggota) {
          database.ref("chat_grup/" + idGrup).push({
            pengirimNomor: nomorHpSaya,
            teks: ambilNamaTampil(nomorHpSaya) + " (" + nomorHpSaya + ") bergabung melalui tautan undangan",
            waktu: ambilJamSekarang(),
            timestamp: Date.now(),
            sistem: true
          });
        }
        dengarkanRuangGrup(idGrup);
        bukaObrolanDariTarget(idGrup, "grup");
      });
    });
}

if (tombolGabungKodeGrup) {
  tombolGabungKodeGrup.addEventListener("click", function() {
    var nilai = inputKodeGabungGrup.value.trim();
    if (nilai === "") {
      alert("Tempel tautan undangan grup atau kodenya terlebih dahulu.");
      return;
    }
    inputKodeGabungGrup.value = "";
    prosesGabungGrupDariUndangan(nilai);
  });
}

// Modal Info Grup: Foto Grup (Klik Membesar), Deskripsi Grup, Daftar Anggota, Tambah Anggota, Link, & Keluar Grup
function renderModalInfoGrup() {
  if (tipeObrolanAktif !== "grup" || !kontakAktif) return;
  var infoGrup = dataGrupSaya[kontakAktif] || {};
  judulModalGrup.textContent = "👥 " + (infoGrup.nama || "Info Grup");
  fotoProfilGrupModal.src = ambilFotoGrupTampil(infoGrup);
  inputEditNamaGrup.value = infoGrup.nama || "";
  inputEditDeskripsiGrup.value = infoGrup.deskripsi || "";
  statusInfoGrup.textContent = "";
  statusSalinLink.textContent = "";

  if (!infoGrup.kodeUndangan) {
    var kodeBaru = buatKodeUndanganGrup();
    infoGrup.kodeUndangan = kodeBaru;
    database.ref("grup_user/" + nomorHpSaya + "/" + kontakAktif + "/kodeUndangan").set(kodeBaru);
    database.ref("undangan_grup/" + kodeBaru).set(infoGrup);
  }

  var tautanLengkap = window.location.origin + "/?grup=" + infoGrup.kodeUndangan;
  inputLinkGrup.value = tautanLengkap;

  var daftarAnggota = infoGrup.anggota ? Object.keys(infoGrup.anggota) : [];
  labelJumlahAnggota.textContent = "Daftar Anggota Grup (" + daftarAnggota.length + " orang):";
  wadahDaftarAnggotaGrup.innerHTML = "";

  for (var i = 0; i < daftarAnggota.length; i++) {
    var noAnggota = daftarAnggota[i];
    var namaProfil = (semuaProfil[noAnggota] && semuaProfil[noAnggota].nama) || ambilNamaTampil(noAnggota);
    var labelPeran = "";
    if (noAnggota === infoGrup.dibuatOleh) labelPeran += " • Pembuat Grup";
    if (noAnggota === nomorHpSaya) labelPeran += " • Anda";

    var li = document.createElement("li");
    li.className = "item-modal-list";
    li.innerHTML =
      "<div>" +
        "<strong>" + namaProfil + labelPeran + "</strong>" +
        "<small>" + noAnggota + "</small>" +
      "</div>";
    wadahDaftarAnggotaGrup.appendChild(li);
  }
}

if (fotoProfilGrupModal) {
  fotoProfilGrupModal.addEventListener("click", function() {
    bukaPratinjauFoto(this.src, "Foto Grup • " + (inputEditNamaGrup.value || "Grup"), false, "");
  });
}

if (tombolGantiFotoGrup) {
  tombolGantiFotoGrup.addEventListener("click", function() {
    inputFotoGrup.click();
  });
}

if (inputFotoGrup) {
  inputFotoGrup.addEventListener("change", function() {
    var file = this.files[0];
    if (!file || tipeObrolanAktif !== "grup" || !kontakAktif) return;
    var pembaca = new FileReader();
    pembaca.onload = function(e) {
      var gambar = new Image();
      gambar.onload = function() {
        var ukuran = 640;
        var kanvas = document.createElement("canvas");
        kanvas.width = ukuran;
        kanvas.height = ukuran;
        var ctx = kanvas.getContext("2d");
        ctx.drawImage(gambar, 0, 0, ukuran, ukuran);
        var fotoGrupBaru = kanvas.toDataURL("image/jpeg", 0.88);
        fotoProfilGrupModal.src = fotoGrupBaru;

        var infoGrup = dataGrupSaya[kontakAktif];
        if (!infoGrup) return;
        var daftarAnggota = infoGrup.anggota ? Object.keys(infoGrup.anggota) : [nomorHpSaya];
        var updates = {};
        for (var i = 0; i < daftarAnggota.length; i++) {
          updates["grup_user/" + daftarAnggota[i] + "/" + kontakAktif + "/foto"] = fotoGrupBaru;
        }
        if (infoGrup.kodeUndangan) {
          updates["undangan_grup/" + infoGrup.kodeUndangan + "/foto"] = fotoGrupBaru;
        }
        database.ref().update(updates).then(function() {
          statusInfoGrup.textContent = "Foto profil grup HD diperbarui!";
          perbaruiHeaderObrolan();
          renderDaftarKontak();
        });
      };
      gambar.src = e.target.result;
    };
    pembaca.readAsDataURL(file);
    this.value = "";
  });
}

if (tombolSimpanInfoGrup) {
  tombolSimpanInfoGrup.addEventListener("click", function() {
    if (tipeObrolanAktif !== "grup" || !kontakAktif) return;
    var namaBaru = inputEditNamaGrup.value.trim();
    var deskripsiBaru = inputEditDeskripsiGrup.value.trim();
    if (namaBaru === "") {
      alert("Nama grup tidak boleh kosong.");
      return;
    }

    var infoGrup = dataGrupSaya[kontakAktif];
    if (!infoGrup) return;
    var daftarAnggota = infoGrup.anggota ? Object.keys(infoGrup.anggota) : [nomorHpSaya];
    var updates = {};
    for (var i = 0; i < daftarAnggota.length; i++) {
      updates["grup_user/" + daftarAnggota[i] + "/" + kontakAktif + "/nama"] = namaBaru;
      updates["grup_user/" + daftarAnggota[i] + "/" + kontakAktif + "/deskripsi"] = deskripsiBaru;
    }
    if (infoGrup.kodeUndangan) {
      updates["undangan_grup/" + infoGrup.kodeUndangan + "/nama"] = namaBaru;
      updates["undangan_grup/" + infoGrup.kodeUndangan + "/deskripsi"] = deskripsiBaru;
    }

    database.ref().update(updates).then(function() {
      statusInfoGrup.textContent = "Nama dan deskripsi grup berhasil disimpan!";
      judulModalGrup.textContent = "👥 " + namaBaru;
      perbaruiHeaderObrolan();
      renderDaftarKontak();
    });
  });
}

if (tombolInfoGrup) {
  tombolInfoGrup.addEventListener("click", function() {
    renderModalInfoGrup();
    modalInfoGrup.style.display = "flex";
  });
}

if (tombolTutupModalGrup) {
  tombolTutupModalGrup.addEventListener("click", function() {
    modalInfoGrup.style.display = "none";
  });
}

if (tombolSalinLinkGrup) {
  tombolSalinLinkGrup.addEventListener("click", function() {
    inputLinkGrup.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(inputLinkGrup.value).then(function() {
        statusSalinLink.textContent = "Tautan grup berhasil disalin! Bagikan ke teman untuk bergabung.";
      });
    } else {
      document.execCommand("copy");
      statusSalinLink.textContent = "Tautan grup berhasil disalin!";
    }
  });
}

if (tombolProsesTambahAnggota) {
  tombolProsesTambahAnggota.addEventListener("click", function() {
    if (tipeObrolanAktif !== "grup" || !kontakAktif) return;
    var mentah = inputTambahAnggotaGrup.value.trim();
    if (mentah === "") {
      alert("Masukkan nomor HP anggota baru terlebih dahulu.");
      return;
    }

    var infoGrup = dataGrupSaya[kontakAktif];
    if (!infoGrup) return;

    var potongan = mentah.split(",");
    var anggotaSaatIni = infoGrup.anggota || {};
    var daftarDitambah = [];

    for (var i = 0; i < potongan.length; i++) {
      var noRapi = rapikanNomorHp(potongan[i]);
      if (validasiNomorIndonesia(noRapi) && !anggotaSaatIni[noRapi]) {
        anggotaSaatIni[noRapi] = true;
        daftarDitambah.push(noRapi);
      }
    }

    if (daftarDitambah.length === 0) {
      alert("Nomor tidak valid atau sudah menjadi anggota grup ini.");
      return;
    }

    infoGrup.anggota = anggotaSaatIni;
    var semuaAnggota = Object.keys(anggotaSaatIni);
    var updates = {};

    for (var j = 0; j < semuaAnggota.length; j++) {
      updates["grup_user/" + semuaAnggota[j] + "/" + kontakAktif] = infoGrup;
    }
    if (infoGrup.kodeUndangan) {
      updates["undangan_grup/" + infoGrup.kodeUndangan + "/anggota"] = anggotaSaatIni;
    }

    database.ref().update(updates).then(function() {
      database.ref("chat_grup/" + kontakAktif).push({
        pengirimNomor: nomorHpSaya,
        teks: ambilNamaTampil(nomorHpSaya) + " menambahkan " + daftarDitambah.join(", ") + " ke grup",
        waktu: ambilJamSekarang(),
        timestamp: Date.now(),
        sistem: true
      });
      inputTambahAnggotaGrup.value = "";
      renderModalInfoGrup();
      perbaruiHeaderObrolan();
    });
  });
}

if (tombolKeluarGrup) {
  tombolKeluarGrup.addEventListener("click", function() {
    if (tipeObrolanAktif !== "grup" || !kontakAktif) return;
    var infoGrup = dataGrupSaya[kontakAktif] || {};
    var yakin = confirm("Keluar dari grup " + (infoGrup.nama || "ini") + "?");
    if (!yakin) return;

    var idGrupKeluar = kontakAktif;
    var anggotaLain = infoGrup.anggota ? Object.keys(infoGrup.anggota) : [];

    database.ref("chat_grup/" + idGrupKeluar).push({
      pengirimNomor: nomorHpSaya,
      teks: ambilNamaTampil(nomorHpSaya) + " (" + nomorHpSaya + ") keluar dari grup",
      waktu: ambilJamSekarang(),
      timestamp: Date.now(),
      sistem: true
    }).then(function() {
      var updates = {};
      updates["grup_user/" + nomorHpSaya + "/" + idGrupKeluar] = null;
      for (var i = 0; i < anggotaLain.length; i++) {
        if (anggotaLain[i] !== nomorHpSaya) {
          updates["grup_user/" + anggotaLain[i] + "/" + idGrupKeluar + "/anggota/" + nomorHpSaya] = null;
        }
      }
      if (infoGrup.kodeUndangan) {
        updates["undangan_grup/" + infoGrup.kodeUndangan + "/anggota/" + nomorHpSaya] = null;
      }
      return database.ref().update(updates);
    }).then(function() {
      modalInfoGrup.style.display = "none";
      kontakAktif = "";
      tipeObrolanAktif = "pribadi";
      document.body.classList.remove("mode-chat-hp");
      perbaruiHeaderObrolan();
      perbaruiBannerKontakAsing();
      tampilkanPesan();
    });
  });
}

// 9. Tombol filter chat
for (var n = 0; n < tombolFilter.length; n++) {
  tombolFilter[n].addEventListener("click", function() {
    for (var p = 0; p < tombolFilter.length; p++) {
      tombolFilter[p].className = "";
    }
    this.className = "aktif";
    renderDaftarKontak();
  });
}
tombolFilter[0].className = "aktif";

// 10. Hapus pesan satuan, hapus riwayat chat, dan hapus ruang obrolan
function hapusPesanSatuan(idPesan) {
  if (kontakAktif === "" || nomorHpSaya === "" || !idPesan) {
    return;
  }
  var yakin = confirm("Hapus pesan ini di perangkat Anda saja?");
  if (!yakin) {
    return;
  }
  var idRuang = ambilIdRuangAktif();
  var kunciLokal = "hapusPesanSatuan_" + nomorHpSaya + "_" + idRuang;
  var pesanDihapus = JSON.parse(localStorage.getItem(kunciLokal) || "{}");
  pesanDihapus[idPesan] = true;
  localStorage.setItem(kunciLokal, JSON.stringify(pesanDihapus));
  tampilkanPesan();
  renderDaftarKontak();
}

tombolHapus.addEventListener("click", function() {
  if (kontakAktif === "" || nomorHpSaya === "") {
    return;
  }
  var yakin = confirm("Hapus semua isi chat di obrolan ini pada perangkat Anda saja? Pesan di HP anggota/lawan bicara tetap ada.");
  if (!yakin) {
    return;
  }
  var idRuang = ambilIdRuangAktif();
  localStorage.setItem("hapusChat_" + nomorHpSaya + "_" + idRuang, Date.now());
  tampilkanPesan();
  renderDaftarKontak();
});

tombolHapusRuang.addEventListener("click", function() {
  if (kontakAktif === "" || nomorHpSaya === "") {
    return;
  }
  var namaRuang = (tipeObrolanAktif === "grup") ? ((dataGrupSaya[kontakAktif] && dataGrupSaya[kontakAktif].nama) || "grup ini") : ambilNamaTampil(kontakAktif);
  var yakin = confirm("Hapus ruang obrolan " + namaRuang + " dari daftar chat Anda?");
  if (!yakin) {
    return;
  }
  var idRuang = ambilIdRuangAktif();
  localStorage.setItem("hapusChat_" + nomorHpSaya + "_" + idRuang, Date.now());

  if (tipeObrolanAktif === "grup") {
    if (nomorHpSaya && dataGrupSaya[kontakAktif]) {
      var arsipG = JSON.parse(localStorage.getItem("arsipGrupDihapus_" + nomorHpSaya) || "{}");
      arsipG[kontakAktif] = dataGrupSaya[kontakAktif];
      localStorage.setItem("arsipGrupDihapus_" + nomorHpSaya, JSON.stringify(arsipG));
    }
    database.ref("grup_user/" + nomorHpSaya + "/" + kontakAktif).remove();
  } else {
    database.ref("kontak_user/" + nomorHpSaya + "/" + kontakAktif).remove();
  }

  kontakAktif = "";
  tipeObrolanAktif = "pribadi";
  pantauMengetikLawan("");
  pantauStatusDiblokirLawan("");
  document.body.classList.remove("mode-chat-hp");
  perbaruiHeaderObrolan();
  perbaruiBannerKontakAsing();
  tampilkanPesan();
});

// 11. Sistem Login Google (Web Popup & Android Native), Email & Kata Sandi, Lupa Sandi, Verifikasi Email, & Klaim Nomor HP
var halamanLogin = document.querySelector("#halaman-login");
var tombolLoginGoogle = document.querySelector("#tombol-login-google");
var inputEmail = document.querySelector("#input-email");
var inputPassword = document.querySelector("#input-password");
var tombolLoginEmail = document.querySelector("#tombol-login-email");
var tombolDaftarEmail = document.querySelector("#tombol-daftar-email");
var tombolLupaSandi = document.querySelector("#tombol-lupa-sandi");
var pesanLogin = document.querySelector("#pesan-login");

var halamanVerifikasiEmail = document.querySelector("#halaman-verifikasi-email");
var teksEmailVerifikasi = document.querySelector("#teks-email-verifikasi");
var tombolCekVerifikasi = document.querySelector("#tombol-cek-verifikasi");
var tombolKirimUlangVerifikasi = document.querySelector("#tombol-kirim-ulang-verifikasi");
var tombolKeluarVerifikasi = document.querySelector("#tombol-keluar-verifikasi");
var pesanVerifikasi = document.querySelector("#pesan-verifikasi");

var halamanKlaimNomor = document.querySelector("#halaman-klaim-nomor");
var inputKlaimNomor = document.querySelector("#input-klaim-nomor");
var inputKlaimNama = document.querySelector("#input-klaim-nama");
var tombolSimpanNomor = document.querySelector("#tombol-simpan-nomor");
var tombolKeluarKlaim = document.querySelector("#tombol-keluar-klaim");
var pesanKlaim = document.querySelector("#pesan-klaim");

var panelDaftarChat = document.querySelector("#daftar-chat");
var panelRuangObrolan = document.querySelector("#ruang-obrolan");
var tombolKeluar = document.querySelector("#tombol-keluar");

function cekEmailResmi(email) {
  var bagian = email.split("@");
  if (bagian.length !== 2 || bagian[0].length < 2) {
    return false;
  }
  var domain = bagian[1].toLowerCase();
  return domainEmailResmi.indexOf(domain) !== -1;
}

tombolLoginGoogle.addEventListener("click", function() {
  pesanLogin.style.color = "#54656f";
  pesanLogin.textContent = "Membuka jendela masuk Google...";

  var isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  var GoogleAuthPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.GoogleAuth;

  if (isNative) {
    if (!GoogleAuthPlugin) {
      pesanLogin.style.color = "#c62828";
      pesanLogin.textContent = "Plugin GoogleAuth belum terpasang di APK. Pastikan APK terbaru dari GitHub sudah diinstal.";
      return;
    }

    Promise.resolve()
      .then(function() {
        if (typeof GoogleAuthPlugin.initialize === "function") {
          return GoogleAuthPlugin.initialize({
            clientId: "545703348184-sgo7lvq1a92379jueh1mefa7gp91loqk.apps.googleusercontent.com",
            scopes: ["profile", "email"],
            grantOfflineAccess: true
          });
        }
      })
      .then(function() {
        return GoogleAuthPlugin.signIn();
      })
      .then(function(googleUser) {
        var idToken = googleUser && googleUser.authentication && googleUser.authentication.idToken;
        if (!idToken) {
          throw new Error("Token Google tidak ditemukan.");
        }
        var credential = firebase.auth.GoogleAuthProvider.credential(idToken);
        return auth.signInWithCredential(credential);
      })
      .then(function() {
        pesanLogin.textContent = "";
      })
      .catch(function(error) {
        pesanLogin.style.color = "#c62828";
        var kodeErr = error && error.code ? " [" + error.code + "]" : "";
        pesanLogin.textContent = "Gagal masuk dengan Google" + kodeErr + ": " + (error && error.message ? error.message : JSON.stringify(error));
      });
  } else {
    var provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider)
      .then(function() {
        pesanLogin.textContent = "";
      })
      .catch(function(error) {
        pesanLogin.style.color = "#c62828";
        pesanLogin.textContent = "Gagal masuk dengan Google: " + error.message;
      });
  }
});

tombolLoginEmail.addEventListener("click", function() {
  var email = inputEmail.value.trim();
  var sandi = inputPassword.value;
  if (email === "" || sandi === "") {
    pesanLogin.style.color = "#c62828";
    pesanLogin.textContent = "Masukkan email dan kata sandi terlebih dahulu.";
    return;
  }

  pesanLogin.style.color = "#54656f";
  pesanLogin.textContent = "Memeriksa akun...";
  auth.signInWithEmailAndPassword(email, sandi)
    .then(function() {
      pesanLogin.textContent = "";
      inputPassword.value = "";
    })
    .catch(function(error) {
      pesanLogin.style.color = "#c62828";
      pesanLogin.textContent = "Gagal masuk: " + error.message;
    });
});

tombolDaftarEmail.addEventListener("click", function() {
  var email = inputEmail.value.trim();
  var sandi = inputPassword.value;
  if (email === "" || sandi === "") {
    pesanLogin.style.color = "#c62828";
    pesanLogin.textContent = "Isi alamat email dan kata sandi baru terlebih dahulu.";
    return;
  }
  if (!cekEmailResmi(email)) {
    pesanLogin.style.color = "#c62828";
    pesanLogin.textContent = "Gunakan email resmi (@gmail.com, @yahoo.com, @outlook.com, @hotmail.com, atau @icloud.com) untuk mencegah akun palsu.";
    return;
  }
  if (sandi.length < 6) {
    pesanLogin.style.color = "#c62828";
    pesanLogin.textContent = "Kata sandi minimal 6 karakter.";
    return;
  }

  pesanLogin.style.color = "#54656f";
  pesanLogin.textContent = "Mendaftarkan akun & mengirim verifikasi email...";
  auth.createUserWithEmailAndPassword(email, sandi)
    .then(function(hasil) {
      inputPassword.value = "";
      if (hasil.user) {
        hasil.user.sendEmailVerification();
      }
    })
    .catch(function(error) {
      pesanLogin.style.color = "#c62828";
      pesanLogin.textContent = "Gagal mendaftar: " + error.message;
    });
});

tombolLupaSandi.addEventListener("click", function() {
  var email = inputEmail.value.trim();
  if (email === "") {
    pesanLogin.style.color = "#c62828";
    pesanLogin.textContent = "Ketik alamat email Anda di kolom atas terlebih dahulu, lalu klik Lupa Kata Sandi.";
    return;
  }

  pesanLogin.style.color = "#54656f";
  pesanLogin.textContent = "Mengirim link atur ulang kata sandi...";
  auth.sendPasswordResetEmail(email)
    .then(function() {
      pesanLogin.style.color = "#008069";
      pesanLogin.textContent = "Link reset kata sandi sudah dikirim ke " + email + ". Silakan cek kotak masuk atau folder Spam.";
    })
    .catch(function(error) {
      pesanLogin.style.color = "#c62828";
      pesanLogin.textContent = "Gagal mengirim reset sandi: " + error.message;
    });
});

tombolCekVerifikasi.addEventListener("click", function() {
  var userSekarang = auth.currentUser;
  if (!userSekarang) return;
  pesanVerifikasi.style.color = "#54656f";
  pesanVerifikasi.textContent = "Memeriksa status verifikasi...";
  userSekarang.reload().then(function() {
    if (auth.currentUser && auth.currentUser.emailVerified) {
      pesanVerifikasi.textContent = "";
      periksaStatusMasukUser(auth.currentUser);
    } else {
      pesanVerifikasi.style.color = "#c62828";
      pesanVerifikasi.textContent = "Email belum terverifikasi. Pastikan Anda sudah menekan tautan di dalam email.";
    }
  });
});

tombolKirimUlangVerifikasi.addEventListener("click", function() {
  var userSekarang = auth.currentUser;
  if (!userSekarang) return;
  userSekarang.sendEmailVerification()
    .then(function() {
      pesanVerifikasi.style.color = "#008069";
      pesanVerifikasi.textContent = "Tautan verifikasi baru telah dikirim ke email Anda.";
    })
    .catch(function(error) {
      pesanVerifikasi.style.color = "#c62828";
      pesanVerifikasi.textContent = "Gagal mengirim ulang: " + error.message;
    });
});

tombolSimpanNomor.addEventListener("click", function() {
  var userSekarang = auth.currentUser;
  if (!userSekarang) return;

  var nomorRapi = rapikanNomorHp(inputKlaimNomor.value);
  var namaAwal = inputKlaimNama.value.trim();

  if (!validasiNomorIndonesia(nomorRapi)) {
    pesanKlaim.style.color = "#c62828";
    pesanKlaim.textContent = "Nomor HP tidak valid. Gunakan awalan +628, 628, atau 08 (10–14 digit).";
    return;
  }

  pesanKlaim.style.color = "#54656f";
  pesanKlaim.textContent = "Memeriksa ketersediaan nomor HP...";

  database.ref("nomor_ke_uid/" + nomorRapi).once("value")
    .then(function(snapshot) {
      if (snapshot.exists() && snapshot.val() !== userSekarang.uid) {
        pesanKlaim.style.color = "#c62828";
        pesanKlaim.textContent = "Nomor HP ini sudah terdaftar pada akun lain.";
        return;
      }

      var updates = {};
      updates["nomor_ke_uid/" + nomorRapi] = userSekarang.uid;
      updates["uid_ke_nomor/" + userSekarang.uid] = nomorRapi;

      database.ref().update(updates)
        .then(function() {
          var dataProfilAwal = { nomor: nomorRapi };
          if (namaAwal !== "") {
            dataProfilAwal.nama = namaAwal;
          }
          return database.ref("profil/" + nomorRapi).update(dataProfilAwal);
        })
        .then(function() {
          pesanKlaim.textContent = "";
          inputKlaimNomor.value = "";
          inputKlaimNama.value = "";
          masukKeRuangUtama(nomorRapi);
        })
        .catch(function(error) {
          pesanKlaim.style.color = "#c62828";
          pesanKlaim.textContent = "Gagal menyimpan nomor HP: " + error.message;
        });
    });
});

function keluarDariAplikasi() {
  hentikanKameraQr();
  if (nomorHpSaya !== "") {
    var kunciTokenLama = localStorage.getItem("ngobrolyuk_fcm_token_key");
    if (kunciTokenLama) {
      database.ref("fcm_tokens/" + nomorHpSaya + "/" + kunciTokenLama).remove().catch(function() {});
      localStorage.removeItem("ngobrolyuk_fcm_token_key");
    }

    aturStatusMengetik(false);
    database.ref("status_user/" + nomorHpSaya).set({
      online: false,
      terakhir: firebase.database.ServerValue.TIMESTAMP
    }).then(function() {
      auth.signOut();
    }).catch(function() {
      auth.signOut();
    });
  } else {
    auth.signOut();
  }
}

tombolKeluar.addEventListener("click", keluarDariAplikasi);
tombolKeluarVerifikasi.addEventListener("click", keluarDariAplikasi);
tombolKeluarKlaim.addEventListener("click", keluarDariAplikasi);

// 12. Pengaturan Nama, Deskripsi Suasana Hati, & Foto Profil HD (Klik Foto Profil Membesar)
var fotoProfilSaya = document.querySelector("#foto-profil-saya");
var infoNomorSaya = document.querySelector("#info-nomor-saya");
var inputFotoProfil = document.querySelector("#input-foto-profil");
var tombolSimpanProfil = document.querySelector("#tombol-simpan-profil");
var statusProfil = document.querySelector("#status-profil");
var fotoProfilSementara = "";

if (fotoProfilSaya) {
  fotoProfilSaya.addEventListener("click", function() {
    bukaPratinjauFoto(this.src, "Foto Profil Saya", false, "");
  });
}

inputFotoProfil.addEventListener("change", function() {
  var file = this.files[0];
  if (!file) {
    return;
  }

  var pembaca = new FileReader();
  pembaca.onload = function(e) {
    var gambar = new Image();
    gambar.onload = function() {
      var ukuran = 640;
      var kanvas = document.createElement("canvas");
      kanvas.width = ukuran;
      kanvas.height = ukuran;
      var konteks = kanvas.getContext("2d");
      konteks.drawImage(gambar, 0, 0, ukuran, ukuran);
      fotoProfilSementara = kanvas.toDataURL("image/jpeg", 0.88);
      fotoProfilSaya.src = fotoProfilSementara;
      statusProfil.textContent = "Foto HD siap disimpan. Klik Simpan Profil.";
    };
    gambar.src = e.target.result;
  };
  pembaca.readAsDataURL(file);
});

tombolSimpanProfil.addEventListener("click", function() {
  if (nomorHpSaya === "") {
    return;
  }

  var namaBaru = inputNama.value.trim();
  if (namaBaru === "") {
    namaBaru = nomorHpSaya;
  }
  var deskripsiBaru = inputDeskripsiProfil ? inputDeskripsiProfil.value.trim() : "";

  database.ref("profil/" + nomorHpSaya).set({
    nomor: nomorHpSaya,
    nama: namaBaru,
    deskripsi: deskripsiBaru,
    foto: fotoProfilSementara
  }).then(function() {
    statusProfil.textContent = "Profil & deskripsi berhasil disimpan!";
  });
});

function muatProfilSaya() {
  var avatarHeader = document.querySelector("#avatar-header-saya");
  infoNomorSaya.textContent = "Nomor: " + nomorHpSaya;
  fotoProfilSementara = "";
  fotoProfilSaya.src = avatarDefault;
  if (avatarHeader) avatarHeader.src = avatarDefault;
  inputNama.value = "";
  if (inputDeskripsiProfil) inputDeskripsiProfil.value = "";

  database.ref("profil/" + nomorHpSaya).once("value", function(snapshot) {
    var dataProfil = snapshot.val();
    if (dataProfil) {
      inputNama.value = dataProfil.nama || "";
      if (inputDeskripsiProfil) inputDeskripsiProfil.value = dataProfil.deskripsi || "";
      if (dataProfil.foto) {
        fotoProfilSementara = dataProfil.foto;
        fotoProfilSaya.src = dataProfil.foto;
        if (avatarHeader) avatarHeader.src = dataProfil.foto;
      }
    }
  });
}

function mulaiSinkronisasiData() {
  database.ref(".info/connected").on("value", function(snapshot) {
    if (snapshot.val() === true && nomorHpSaya !== "") {
      var refStatusSaya = database.ref("status_user/" + nomorHpSaya);
      refStatusSaya.onDisconnect().set({
        online: false,
        terakhir: firebase.database.ServerValue.TIMESTAMP
      });
      refStatusSaya.set({
        online: true,
        terakhir: firebase.database.ServerValue.TIMESTAMP
      });
    }
  });

  database.ref("status_user").on("value", function(snapshot) {
    semuaStatus = snapshot.val() || {};
    perbaruiHeaderObrolan();
  });

  database.ref("profil").on("value", function(snapshot) {
    semuaProfil = snapshot.val() || {};
    renderDaftarKontak();
    perbaruiHeaderObrolan();
    perbaruiBannerKontakAsing();
    tampilkanPesan();
  });

  database.ref("blokir_user/" + nomorHpSaya).on("value", function(snapshot) {
    daftarBlokirSaya = snapshot.val() || {};
    renderDaftarBlokir();
    renderDaftarKontak();
    perbaruiHeaderObrolan();
    perbaruiBannerKontakAsing();
  });

  database.ref("kontak_user/" + nomorHpSaya).on("value", function(snapshot) {
    var dataKontak = snapshot.val() || {};
    daftarNomorKontak = Object.keys(dataKontak);
    namaKontakLokal = {};
    favoritKontakLokal = {};
    statusDisimpanSaya = {};

    for (var i = 0; i < daftarNomorKontak.length; i++) {
      var no = daftarNomorKontak[i];
      var itemK = dataKontak[no] || {};
      if (itemK.namaSimpanan) {
        namaKontakLokal[no] = itemK.namaSimpanan;
      }
      if (itemK.favorit) {
        favoritKontakLokal[no] = true;
      }
      if (itemK.disimpan || itemK.namaSimpanan) {
        statusDisimpanSaya[no] = true;
      }
      dengarkanRuangChat(no);
      pantauSimpanBalikTeman(no);
    }

    renderDaftarKontak();
    perbaruiHeaderObrolan();
    perbaruiBannerKontakAsing();
    tampilkanPesan();
  });

  database.ref("grup_user/" + nomorHpSaya).on("value", function(snapshot) {
    dataGrupSaya = snapshot.val() || {};
    var cacheGrupLokal = JSON.parse(localStorage.getItem("cacheMetaGrup_" + nomorHpSaya) || "{}");
    var kunciG = Object.keys(dataGrupSaya);
    for (var cg = 0; cg < kunciG.length; cg++) {
      cacheGrupLokal[kunciG[cg]] = dataGrupSaya[kunciG[cg]];
    }
    localStorage.setItem("cacheMetaGrup_" + nomorHpSaya, JSON.stringify(cacheGrupLokal));
    var arsipGrupLokal = JSON.parse(localStorage.getItem("arsipGrupDihapus_" + nomorHpSaya) || "{}");
    var semuaIdGrupPantau = Object.assign({}, arsipGrupLokal, dataGrupSaya);
    var daftarIdGrup = Object.keys(semuaIdGrupPantau);
    for (var j = 0; j < daftarIdGrup.length; j++) {
      dengarkanRuangGrup(daftarIdGrup[j]);
    }
    renderDaftarKontak();
    perbaruiHeaderObrolan();
    if (modalInfoGrup && modalInfoGrup.style.display === "flex") {
      renderModalInfoGrup();
    }
    tampilkanPesan();
  });

  var pendingInvite = localStorage.getItem("pending_grup_invite");
  if (pendingInvite) {
    localStorage.removeItem("pending_grup_invite");
    prosesGabungGrupDariUndangan(pendingInvite);
  }

  var pendingKontak = localStorage.getItem("pending_kontak_invite");
  if (pendingKontak) {
    localStorage.removeItem("pending_kontak_invite");
    var noTautan = rapikanNomorHp(pendingKontak);
    if (validasiNomorIndonesia(noTautan)) {
      simpanDanBukaKontakDariTautan(noTautan);
    }
  }

  var pendingBukaChat = localStorage.getItem("pending_buka_chat");
  if (pendingBukaChat) {
    localStorage.removeItem("pending_buka_chat");
    try {
      var infoBuka = JSON.parse(pendingBukaChat);
      if (infoBuka && infoBuka.id) {
        bukaObrolanDariTarget(infoBuka.id, infoBuka.tipe || "pribadi");
      }
    } catch (e) {}
  }
}

function sembunyikanSemuaLayar() {
  halamanLogin.style.display = "none";
  halamanVerifikasiEmail.style.display = "none";
  halamanKlaimNomor.style.display = "none";
  panelDaftarChat.style.display = "none";
  panelRuangObrolan.style.display = "none";
}

function masukKeRuangUtama(nomorTerdaftar) {
  nomorHpSaya = nomorTerdaftar;
  sembunyikanSemuaLayar();
  panelDaftarChat.style.display = "";
  panelRuangObrolan.style.display = "";
  muatProfilSaya();
  mulaiSinkronisasiData();
  inisialisasiIzinNotifikasiLangsung();
  daftarkanTokenFcmPerangkat();
  perbaruiHeaderObrolan();
  perbaruiBannerKontakAsing();
  tampilkanPesan();
}

function periksaStatusMasukUser(user) {
  if (!user.emailVerified) {
    sembunyikanSemuaLayar();
    teksEmailVerifikasi.textContent = user.email || "";
    halamanVerifikasiEmail.style.display = "flex";
    return;
  }

  database.ref("uid_ke_nomor/" + user.uid).once("value")
    .then(function(snapshot) {
      var nomorTersimpan = snapshot.val();
      if (nomorTersimpan) {
        masukKeRuangUtama(nomorTersimpan);
      } else {
        sembunyikanSemuaLayar();
        inputKlaimNama.value = user.displayName || "";
        halamanKlaimNomor.style.display = "flex";
      }
    });
}

auth.onAuthStateChanged(function(user) {
  if (user) {
    periksaStatusMasukUser(user);
  } else {
    nomorHpSaya = "";
    kontakAktif = "";
    tipeObrolanAktif = "pribadi";
    pantauMengetikLawan("");
    pantauStatusDiblokirLawan("");
    daftarNomorKontak = [];
    namaKontakLokal = {};
    favoritKontakLokal = {};
    statusDisimpanSaya = {};
    statusDisimpanTeman = {};
    listenerSimpanTeman = {};
    daftarBlokirSaya = {};
    dataGrupSaya = {};
    pesanPerRuang = {};
    listenerRuangAktif = {};
    muatAwalRuang = {};
    idPesanTerakhirNotif = {};
    document.body.classList.remove("mode-chat-hp");
    sembunyikanSemuaLayar();
    halamanLogin.style.display = "flex";
  }
});

// === INTEGRASI PUSH NOTIFICATION NATIVE ANDROID (CAPACITOR) ===
(function() {
  if (!window.Capacitor || !window.Capacitor.isNativePlatform || !window.Capacitor.isNativePlatform()) {
    return;
  }
  var PushNotifications = window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications;
  if (!PushNotifications) return;

  var nativeTokenTerakhir = "";

  function simpanTokenNativeKeDb(tokenStr) {
    if (!tokenStr) return;
    nativeTokenTerakhir = tokenStr;
    if (!nomorHpSaya) return;

    var keyPerangkat = "native_" + tokenStr.slice(-18).replace(/[^a-zA-Z0-9]/g, "");
    localStorage.setItem("ngobrolyuk_fcm_token_key", keyPerangkat);
    database.ref("fcm_tokens/" + nomorHpSaya + "/" + keyPerangkat).set({
      token: tokenStr,
      platform: "android-native",
      updatedAt: Date.now()
    });
  }

  PushNotifications.addListener("registration", function(token) {
    if (token && token.value) {
      simpanTokenNativeKeDb(token.value);
    }
  });

  PushNotifications.addListener("pushNotificationActionPerformed", function(action) {
    var data = (action && action.notification && action.notification.data) ? action.notification.data : {};
    if (data.targetId) {
      bukaObrolanDariTarget(data.targetId, data.targetTipe || "pribadi");
    }
  });

  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications) {
    var PN = window.Capacitor.Plugins.PushNotifications;
    PN.createChannel({
      id: "notifikasi_pesan_wa",
      name: "Notifikasi pesan",
      description: "Notifikasi pesan masuk pribadi",
      importance: 4,
      visibility: 1,
      vibration: true
    }).catch(function () {});
    PN.createChannel({
      id: "notifikasi_grup_wa",
      name: "Notifikasi grup",
      description: "Notifikasi pesan masuk grup",
      importance: 4,
      visibility: 1,
      vibration: true
    }).catch(function () {});
    PN.createChannel({
      id: "notifikasi_panggilan_wa",
      name: "Notifikasi panggilan",
      description: "Nada dering & getar panggilan masuk",
      importance: 5,
      visibility: 1,
      vibration: true
    }).catch(function () {});
  }

  PushNotifications.requestPermissions().then(function(result) {
    if (result && result.receive === "granted") {
      PushNotifications.register();
    }
  }).catch(function() {});

  setInterval(function() {
    if (nativeTokenTerakhir && nomorHpSaya) {
      simpanTokenNativeKeDb(nativeTokenTerakhir);
    }
  }, 10000);
})();

// === SINKRONISASI TOMBOL BACK HP ANDROID & FITUR UPDATE APLIKASI ===
(function() {
  var tombolKembaliHeader = document.querySelector("#tombol-kembali");
  if (tombolKembaliHeader) {
    tombolKembaliHeader.addEventListener("click", function() {
      tanganiTombolBackHp();
    });
  }

  var VERSI_APK_TERKUNCI_LAMA = "1.2.5";
  var dataUpdateServer = null;

  function bacaVersiAplikasiTerpasang() {
    try {
      if (window.NgobrolYukNative && typeof window.NgobrolYukNative.getVersionName === "function") {
        var vApk = String(window.NgobrolYukNative.getVersionName() || "").trim();
        if (vApk) return vApk;
      }
    } catch (e) {}

    var isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (isNative) {
      return VERSI_APK_TERKUNCI_LAMA;
    }

    return (dataUpdateServer && dataUpdateServer.versiTerbaru) ? dataUpdateServer.versiTerbaru : "1.2.5";
  }

  var VERSI_APLIKASI_SAAT_INI = bacaVersiAplikasiTerpasang();

  var tombolCekUpdate = document.querySelector("#tombol-cek-update");
  var bannerUpdate = document.querySelector("#banner-update-aplikasi");
  var judulBannerUpdate = document.querySelector("#judul-banner-update");
  var ketBannerUpdate = document.querySelector("#ket-banner-update");
  var tombolJalankanUpdate = document.querySelector("#tombol-jalankan-update");

  var modalUpdate = document.querySelector("#modal-update-aplikasi");
  var tombolTutupModalUpdate = document.querySelector("#tombol-tutup-modal-update");
  var statusVersiSekarang = document.querySelector("#status-versi-sekarang");
  var infoVersiTerbaru = document.querySelector("#info-versi-terbaru");
  var catatanRilisUpdate = document.querySelector("#catatan-rilis-update");
  var tombolMulaiUpdateModal = document.querySelector("#tombol-mulai-update-modal");

  function bandingkanVersi(vLokal, vServer) {
    var a = String(vLokal || "0").split(".").map(Number);
    var b = String(vServer || "0").split(".").map(Number);
    for (var i = 0; i < Math.max(a.length, b.length); i++) {
      var numA = a[i] || 0;
      var numB = b[i] || 0;
      if (numB > numA) return 1;  // Ada versi lebih baru
      if (numB < numA) return -1;
    }
    return 0;
  }

  function eksekusiUpdate() {
    if (!dataUpdateServer) {
      window.location.reload(true);
      return;
    }
    if (dataUpdateServer.urlApk && dataUpdateServer.urlApk.trim() !== "") {
      window.open(dataUpdateServer.urlApk.trim(), "_system");
    } else {
      if ("caches" in window) {
        caches.keys().then(function(names) {
          for (var i = 0; i < names.length; i++) caches.delete(names[i]);
        });
      }
      window.location.reload(true);
    }
  }

  function perbaruiTampilanUpdate(info) {
    VERSI_APLIKASI_SAAT_INI = bacaVersiAplikasiTerpasang();
    dataUpdateServer = info;
    if (statusVersiSekarang) {
      statusVersiSekarang.innerHTML = "Versi aplikasi Anda saat ini: <strong>" + VERSI_APLIKASI_SAAT_INI + "</strong>";
    }

    if (!info || !info.versiTerbaru) {
      if (bannerUpdate) bannerUpdate.style.display = "none";
      if (infoVersiTerbaru) infoVersiTerbaru.textContent = "Aplikasi sudah menggunakan versi terbaru.";
      if (catatanRilisUpdate) catatanRilisUpdate.textContent = "";
      if (tombolMulaiUpdateModal) tombolMulaiUpdateModal.style.display = "none";
      return;
    }

    var adaUpdate = bandingkanVersi(VERSI_APLIKASI_SAAT_INI, info.versiTerbaru) === 1;
    if (adaUpdate) {
      if (tombolCekUpdate) {
        tombolCekUpdate.textContent = "🔄 Update (Baru!)";
        tombolCekUpdate.style.background = "#d97706";
        tombolCekUpdate.style.color = "#fff";
      }
      if (bannerUpdate) {
        judulBannerUpdate.textContent = "🚀 Update v" + info.versiTerbaru + " Tersedia!";
        ketBannerUpdate.textContent = info.catatan || "Ketuk tombol di samping untuk memperbarui aplikasi.";
        bannerUpdate.style.display = "flex";
      }
      if (infoVersiTerbaru) infoVersiTerbaru.textContent = "Tersedia Versi Baru: v" + info.versiTerbaru;
      if (catatanRilisUpdate) catatanRilisUpdate.textContent = info.catatan || "Perbaikan performa dan fitur baru.";
      if (tombolMulaiUpdateModal) {
        tombolMulaiUpdateModal.textContent = info.urlApk ? "⬇️ Unduh & Instal APK v" + info.versiTerbaru : "🔄 Terapkan Update v" + info.versiTerbaru;
        tombolMulaiUpdateModal.style.display = "block";
      }
    } else {
      if (tombolCekUpdate) {
        tombolCekUpdate.textContent = "🔄 Update";
        tombolCekUpdate.style.background = "";
        tombolCekUpdate.style.color = "";
      }
      if (bannerUpdate) bannerUpdate.style.display = "none";
      if (infoVersiTerbaru) infoVersiTerbaru.textContent = "✅ Aplikasi Anda sudah versi terbaru (v" + VERSI_APLIKASI_SAAT_INI + ")";
      if (catatanRilisUpdate) catatanRilisUpdate.textContent = info.catatan ? ("Catatan versi ini:\n" + info.catatan) : "";
      if (tombolMulaiUpdateModal) tombolMulaiUpdateModal.style.display = "none";
    }
  }

  database.ref("info_update_aplikasi").on("value", function(snapshot) {
    perbaruiTampilanUpdate(snapshot.val());
  });

  if (tombolJalankanUpdate) {
    tombolJalankanUpdate.addEventListener("click", eksekusiUpdate);
  }
  if (tombolMulaiUpdateModal) {
    tombolMulaiUpdateModal.addEventListener("click", eksekusiUpdate);
  }
  if (tombolCekUpdate) {
    tombolCekUpdate.addEventListener("click", function() {
      perbaruiTampilanUpdate(dataUpdateServer);
      if (modalUpdate) modalUpdate.style.display = "flex";
    });
  }
  if (tombolTutupModalUpdate) {
    tombolTutupModalUpdate.addEventListener("click", function() {
      if (modalUpdate) modalUpdate.style.display = "none";
    });
  }

  function tanganiTombolBackHp() {
    if (pesanDipilihAksi) {
      tutupModePilihPesan();
      return true;
    }
    if (pratinjauFotoPenuh && pratinjauFotoPenuh.style.display === "flex") {
      tutupPratinjauFoto();
      return true;
    }
    var daftarModal = [
      modalPengaturanNotif,
      modalQrSaya,
      modalScanQr,
      modalProfilTeman,
      modalBlokir,
      modalInfoGrup,
      modalTeruskanPesan,
      modalPesanBintang,
      modalUpdate
    ];
    for (var i = 0; i < daftarModal.length; i++) {
      if (daftarModal[i] && daftarModal[i].style.display === "flex") {
        if (daftarModal[i] === modalScanQr) hentikanKameraQr();
        daftarModal[i].style.display = "none";
        return true;
      }
    }
    if (document.body.classList.contains("mode-chat-hp")) {
      document.body.classList.remove("mode-chat-hp");
      kontakAktif = "";
      pantauMengetikLawan("");
      pantauStatusDiblokirLawan("");
      return true;
    }
    return false;
  }

  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
    window.Capacitor.Plugins.App.addListener("backButton", function() {
      var sudahDitangani = tanganiTombolBackHp();
      if (!sudahDitangani) {
        window.Capacitor.Plugins.App.exitApp();
      }
    });
  }
})();

// === KAMERA REAL PENUH (TANPA CROP) UNTUK CHAT & IZIN KAMERA/MIKROFON OTOMATIS ===
(function() {
  var tombolKameraChat = document.querySelector("#tombol-kamera-chat");
  var modalKameraChat = document.querySelector("#modal-kamera-chat");
  var tombolTutupKameraChat = document.querySelector("#tombol-tutup-kamera-chat");
  var tombolBalikKameraChat = document.querySelector("#tombol-balik-kamera-chat");
  var tombolJepretKameraChat = document.querySelector("#tombol-jepret-kamera-chat");
  var tombolFlashKameraChat = document.querySelector("#tombol-flash-kamera-chat");
  var tombolGaleriDalamKamera = document.querySelector("#tombol-galeri-dalam-kamera");
  var videoKameraChat = document.querySelector("#video-kamera-chat");
  var kanvasKameraChat = document.querySelector("#kanvas-kamera-chat");

  var streamKameraChat = null;
  var modeKameraChat = "environment";
  var flashAktifKamera = false;

  function terapkanFlashStream(stream, nyala) {
    if (!stream) return;
    var vTracks = stream.getVideoTracks();
    if (!vTracks || vTracks.length === 0) return;
    var track = vTracks[0];
    if (track.applyConstraints) {
      track.applyConstraints({ advanced: [{ torch: nyala }] }).catch(function() {});
    }
  }

  function matikanKameraChat() {
    flashAktifKamera = false;
    if (tombolFlashKameraChat) tombolFlashKameraChat.style.background = "rgba(0,0,0,0.5)";
    if (streamKameraChat) {
      var tracks = streamKameraChat.getTracks();
      for (var i = 0; i < tracks.length; i++) tracks[i].stop();
      streamKameraChat = null;
    }
    if (videoKameraChat) videoKameraChat.srcObject = null;
  }

  function tutupModalKameraDariTombolAtauBack(dariBack) {
    if (!modalKameraChat || modalKameraChat.style.display === "none") return;
    matikanKameraChat();
    modalKameraChat.style.display = "none";
    if (!dariBack && window.history && window.history.state && window.history.state.modalOverlay === "kamera") {
      window.history.back();
    }
  }

  function nyalakanKameraChat() {
    matikanKameraChat();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Perangkat tidak mendukung akses kamera langsung.");
      modalKameraChat.style.display = "none";
      return;
    }
    navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: modeKameraChat,
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      },
      audio: false
    }).then(function(stream) {
      streamKameraChat = stream;
      videoKameraChat.srcObject = stream;
      videoKameraChat.style.transform = (modeKameraChat === "user") ? "scaleX(-1)" : "none";
      videoKameraChat.play();
    }).catch(function(err) {
      alert("Izin kamera ditolak atau sedang dipakai aplikasi lain: " + err.message);
      modalKameraChat.style.display = "none";
    });
  }

  if (tombolKameraChat) {
    tombolKameraChat.addEventListener("click", function() {
      if (kontakAktif === "" || nomorHpSaya === "") {
        alert("Tambahkan atau pilih kontak/grup terlebih dahulu.");
        return;
      }
      modalKameraChat.style.display = "flex";
      if (window.history && window.history.pushState) {
        window.history.pushState({ modalOverlay: "kamera" }, "");
      }
      nyalakanKameraChat();
    });
  }

  if (tombolFlashKameraChat) {
    tombolFlashKameraChat.addEventListener("click", function() {
      flashAktifKamera = !flashAktifKamera;
      tombolFlashKameraChat.style.background = flashAktifKamera ? "#f59e0b" : "rgba(0,0,0,0.5)";
      terapkanFlashStream(streamKameraChat, flashAktifKamera);
    });
  }

  if (tombolGaleriDalamKamera) {
    tombolGaleriDalamKamera.addEventListener("click", function() {
      tutupModalKameraDariTombolAtauBack(false);
      if (inputFotoChat) inputFotoChat.click();
    });
  }

  if (tombolBalikKameraChat) {
    tombolBalikKameraChat.addEventListener("click", function() {
      modeKameraChat = (modeKameraChat === "environment") ? "user" : "environment";
      nyalakanKameraChat();
    });
  }

  if (tombolTutupKameraChat) {
    tombolTutupKameraChat.addEventListener("click", function() {
      tutupModalKameraDariTombolAtauBack(false);
    });
  }

  if (tombolJepretKameraChat) {
    tombolJepretKameraChat.addEventListener("click", function() {
      if (!videoKameraChat || !videoKameraChat.videoWidth) return;
      var lebarAsli = videoKameraChat.videoWidth;
      var tinggiAsli = videoKameraChat.videoHeight;
      kanvasKameraChat.width = lebarAsli;
      kanvasKameraChat.height = tinggiAsli;

      var ctx = kanvasKameraChat.getContext("2d");
      if (modeKameraChat === "user") {
        ctx.translate(lebarAsli, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoKameraChat, 0, 0, lebarAsli, tinggiAsli);

      var dataUrlAsli = kanvasKameraChat.toDataURL("image/jpeg", 0.92);
      var infoDimensi = lebarAsli + "x" + tinggiAsli + " - Kamera Asli";

      tutupModalKameraDariTombolAtauBack(false);
      kirimFotoKualitasAsli(dataUrlAsli, "Kamera-NgobrolYuk-" + Date.now() + ".jpg", infoDimensi);
    });
  }

  var tombolFlashQr = document.querySelector("#tombol-flash-qr");
  var flashQrAktif = false;
  if (tombolFlashQr) {
    tombolFlashQr.addEventListener("click", function() {
      var vidQr = document.querySelector("#video-scanner-qr");
      if (!vidQr || !vidQr.srcObject) return;
      flashQrAktif = !flashQrAktif;
      tombolFlashQr.style.background = flashQrAktif ? "#f59e0b" : "rgba(0,0,0,0.5)";
      terapkanFlashStream(vidQr.srcObject, flashQrAktif);
    });
  }

  var modalScanQrEl = document.querySelector("#modal-scan-qr");
  if (modalScanQrEl && typeof MutationObserver !== "undefined") {
    var obsQr = new MutationObserver(function() {
      if (modalScanQrEl.style.display !== "none") {
        if (window.history && window.history.pushState && (!window.history.state || window.history.state.modalOverlay !== "scan_qr")) {
          window.history.pushState({ modalOverlay: "scan_qr" }, "");
        }
      }
    });
    obsQr.observe(modalScanQrEl, { attributes: true, attributeFilter: ["style"] });
  }

  window.addEventListener("popstate", function() {
    if (modalKameraChat && modalKameraChat.style.display !== "none") {
      tutupModalKameraDariTombolAtauBack(true);
    }
    if (modalScanQrEl && modalScanQrEl.style.display !== "none") {
      var btnTutupQr = document.querySelector("#tombol-tutup-modal-scan");
      if (btnTutupQr) btnTutupQr.click();
    }
  });

  document.addEventListener("backbutton", function(ev) {
    if (modalKameraChat && modalKameraChat.style.display !== "none") {
      ev.preventDefault();
      tutupModalKameraDariTombolAtauBack(true);
    } else if (modalScanQrEl && modalScanQrEl.style.display !== "none") {
      ev.preventDefault();
      var btnTutupQr = document.querySelector("#tombol-tutup-modal-scan");
      if (btnTutupQr) btnTutupQr.click();
    }
  }, false);
  // Pancing izin kamera & mikrofon otomatis sejak awal
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(function(s) {
      var t = s.getTracks();
      for (var i = 0; i < t.length; i++) t[i].stop();
    }).catch(function() {});
  }
})();

// === FITUR VOICE NOTE, TELEPON SUARA, & VIDEO CALL ALA WHATSAPP ===
(function() {
  var btnVn = document.getElementById("tombol-voice-note");
  var indikatorVn = document.getElementById("indikator-rekam-vn");
  var timerVnEl = document.getElementById("timer-rekam-vn");
  var teksBatalVn = document.getElementById("teks-geser-batal-vn");
  var inputPesanEl = document.getElementById("input-pesan");
  var btnKirimEl = document.getElementById("tombol-kirim");

  var mediaRecorderVn = null;
  var potonganAudioVn = [];
  var intervalTimerVn = null;
  var detikRekamVn = 0;
  var sedangRekamVn = false;
  var rekamDibatalkan = false;
  var posisiAwalX = 0;

  function formatDetik(totalDetik) {
    var m = Math.floor(totalDetik / 60);
    var s = totalDetik % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function tampilkanModeRekam(aktif) {
    if (indikatorVn) indikatorVn.style.display = aktif ? "flex" : "none";
    if (inputPesanEl) inputPesanEl.style.display = aktif ? "none" : "";
    if (btnKirimEl) btnKirimEl.style.display = aktif ? "none" : "";
    if (btnVn) {
      if (aktif) btnVn.classList.add("sedang-merekam");
      else btnVn.classList.remove("sedang-merekam");
    }
  }

  async function mulaiRekamVoiceNote(clientX) {
    if (sedangRekamVn || !kontakAktif || !nomorHpSaya) return;
    if (tipeObrolanAktif === "pribadi" && (daftarBlokirSaya[kontakAktif] || diblokirOlehLawan)) {
      alert("Tidak dapat mengirim pesan suara karena kontak diblokir.");
      return;
    }
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      sedangRekamVn = true;
      rekamDibatalkan = false;
      posisiAwalX = clientX || 0;
      potonganAudioVn = [];
      detikRekamVn = 0;

      if (timerVnEl) timerVnEl.textContent = "00:00";
      if (teksBatalVn) teksBatalVn.textContent = "◀ Geser kiri untuk batal";
      tampilkanModeRekam(true);

      var mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : (MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "");
      mediaRecorderVn = mimeType ? new MediaRecorder(stream, { mimeType: mimeType }) : new MediaRecorder(stream);

      mediaRecorderVn.ondataavailable = function(e) {
        if (e.data && e.data.size > 0) potonganAudioVn.push(e.data);
      };

      mediaRecorderVn.onstop = function() {
        stream.getTracks().forEach(function(t) { t.stop(); });
        clearInterval(intervalTimerVn);
        tampilkanModeRekam(false);
        sedangRekamVn = false;

        if (rekamDibatalkan || detikRekamVn < 1 || potonganAudioVn.length === 0) return;

        var durasiFinal = formatDetik(detikRekamVn);
        var blobAudio = new Blob(potonganAudioVn, { type: mediaRecorderVn.mimeType || "audio/webm" });
        var reader = new FileReader();
        reader.onloadend = function() {
          var base64Audio = reader.result;
          var idRuang = ambilIdRuangAktif();
          var pathKoleksi = (tipeObrolanAktif === "grup") ? ("chat_grup/" + idRuang) : ("chat_pribadi/" + idRuang);
          var namaSaya = inputNama.value.trim() || nomorHpSaya;
          var jam = ambilJamSekarang();
          var teksLabel = "🎤 Pesan Suara (" + durasiFinal + ")";

          var payloadVn = {
            pengirimNomor: nomorHpSaya,
            pengirimNama: namaSaya,
            teks: teksLabel,
            voiceNote: base64Audio,
            durasiVn: durasiFinal,
            waktu: jam,
            timestamp: Date.now()
          };

          if (tipeObrolanAktif === "grup") {
            database.ref(pathKoleksi).push(payloadVn);
            var infoG = dataGrupSaya[kontakAktif] || {};
            var anggotaG = infoG.anggota ? Object.keys(infoG.anggota) : [];
            for (var i = 0; i < anggotaG.length; i++) {
              kirimAntreanNotifKePenerima(anggotaG[i], infoG.nama || "Grup NgobrolYuk", namaSaya + ": " + teksLabel, kontakAktif, "grup");
            }
          } else {
            payloadVn.dibaca = false;
            database.ref("kontak_user/" + nomorHpSaya + "/" + kontakAktif).update({ nomor: kontakAktif });
            database.ref("kontak_user/" + kontakAktif + "/" + nomorHpSaya).update({ nomor: nomorHpSaya });
            database.ref(pathKoleksi).push(payloadVn);
            kirimAntreanNotifKePenerima(kontakAktif, namaSaya, teksLabel, nomorHpSaya, "pribadi");
          }
        };
        reader.readAsDataURL(blobAudio);
      };

      mediaRecorderVn.start();
      intervalTimerVn = setInterval(function() {
        detikRekamVn++;
        if (timerVnEl) timerVnEl.textContent = formatDetik(detikRekamVn);
        if (detikRekamVn >= 120) hentikanRekamVoiceNote(false);
      }, 1000);
    } catch (err) {
      sedangRekamVn = false;
      tampilkanModeRekam(false);
      alert("Izin mikrofon diperlukan untuk merekam Voice Note. Pastikan izin mikrofon aktif.");
    }
  }

  function hentikanRekamVoiceNote(batal) {
    if (!sedangRekamVn) return;
    rekamDibatalkan = !!batal;
    if (mediaRecorderVn && mediaRecorderVn.state !== "inactive") {
      mediaRecorderVn.stop();
    }
  }

  if (btnVn) {
    btnVn.addEventListener("pointerdown", function(e) {
      e.preventDefault();
      btnVn.setPointerCapture(e.pointerId);
      mulaiRekamVoiceNote(e.clientX);
    });
    btnVn.addEventListener("pointermove", function(e) {
      if (!sedangRekamVn) return;
      if (posisiAwalX - e.clientX > 70) {
        if (teksBatalVn) teksBatalVn.textContent = "🗑️ Lepas untuk membatalkan";
        rekamDibatalkan = true;
      } else {
        if (teksBatalVn) teksBatalVn.textContent = "◀ Geser kiri untuk batal";
        rekamDibatalkan = false;
      }
    });
    btnVn.addEventListener("pointerup", function() {
      hentikanRekamVoiceNote(rekamDibatalkan);
    });
    btnVn.addEventListener("pointercancel", function() {
      hentikanRekamVoiceNote(true);
    });
  }

  // === SISTEM TELEPON SUARA & VIDEO CALL (WEBRTC + FIREBASE) ===
  var btnHeaderWrap = document.getElementById("tombol-panggilan-header");
  var btnAudioCall = document.getElementById("tombol-telepon-suara");
  var btnVideoCall = document.getElementById("tombol-video-call");
  var layarCall = document.getElementById("layar-panggilan-wa");
  var videoLawan = document.getElementById("video-lawan-call");
  var videoSaya = document.getElementById("video-saya-call");
  var fotoLawanCall = document.getElementById("foto-lawan-call");
  var namaLawanCall = document.getElementById("nama-lawan-call");
  var statusCall = document.getElementById("status-panggilan-call");
  var kontrolMasuk = document.getElementById("kontrol-panggilan-masuk");
  var kontrolAktif = document.getElementById("kontrol-panggilan-aktif");
  var btnTerimaCall = document.getElementById("tombol-terima-call");
  var btnTolakCall = document.getElementById("tombol-tolak-call");
  var btnAkhiriCall = document.getElementById("tombol-akhiri-call");
  var btnMuteCall = document.getElementById("tombol-mute-call");
  var btnToggleCam = document.getElementById("tombol-toggle-cam-call");
  var btnGantiCam = document.getElementById("tombol-ganti-kamera-call");
  var btnSpeakerCall = document.getElementById("tombol-speaker-call");

  setInterval(function() {
    if (!btnHeaderWrap) return;
    if (kontakAktif && tipeObrolanAktif === "pribadi" && !daftarBlokirSaya[kontakAktif]) {
      btnHeaderWrap.style.display = "flex";
    } else {
      btnHeaderWrap.style.display = "none";
    }
  }, 500);

  var pcWebRTC = null;
  var streamLokalCall = null;
  var idPanggilanAktif = null;
  var refPanggilanAktif = null;
  var modeVideoCall = false;
  var kameraDepan = true;
  var micDimute = false;
  var camDimatikan = false;
  var speakerAktif = false;
  var intervalDurasiCall = null;
  var detikCall = 0;
  var intervalNadaDering = null;

  var konfigurasiIce = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ]
  };

  function aturTampilanModeCall(isVideo, isTersambung) {
    if (!layarCall) return;
    layarCall.classList.toggle("mode-video", !!isVideo);
    layarCall.classList.toggle("tersambung", !!isTersambung);
    if (btnGantiCam) btnGantiCam.style.display = isVideo ? "flex" : "none";
    if (btnToggleCam) {
      btnToggleCam.style.display = "flex";
      btnToggleCam.classList.toggle("aktif", isVideo && !camDimatikan);
    }
  }

  function bunyikanNadaCall(frekuensi, jedaMs, denganGetar) {
    hentikanNadaCall();
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume().catch(function() {});
      intervalNadaDering = setInterval(function() {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(frekuensi, ctx.currentTime);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setTimeout(function() { osc.stop(); }, 500);

        if (denganGetar && navigator.vibrate) {
          navigator.vibrate([600, 300, 600]);
        }
        if (denganGetar && window.NgobrolYukNative && typeof window.NgobrolYukNative.bangunkanLayarPanggilan === "function") {
          window.NgobrolYukNative.bangunkanLayarPanggilan();
        }
      }, jedaMs);
    } catch (e) {}
  }

  function hentikanNadaCall() {
    if (intervalNadaDering) {
      clearInterval(intervalNadaDering);
      intervalNadaDering = null;
    }
    if (navigator.vibrate) {
      try { navigator.vibrate(0); } catch (e) {}
    }
    if (window.NgobrolYukNative && typeof window.NgobrolYukNative.matikanDeringPanggilan === "function") {
      try { window.NgobrolYukNative.matikanDeringPanggilan(); } catch (e) {}
    }
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ jenis: "hentikan_dering_sw" });
    }
  }

  function mulaiTimerDurasiCall() {
    hentikanNadaCall();
    clearInterval(intervalDurasiCall);
    detikCall = 0;
    aturTampilanModeCall(modeVideoCall, true);
    if (statusCall) statusCall.textContent = "00:00";
    intervalDurasiCall = setInterval(function() {
      detikCall++;
      if (statusCall) statusCall.textContent = formatDetik(detikCall);
    }, 1000);
  }

  function tutupDanBersihkanCall(kirimSinyalAkhiri) {
    if (kirimSinyalAkhiri && nomorHpSaya && kontakAktif && tipeObrolanAktif === "pribadi") {
      var idRuangCall = buatIdRuang(nomorHpSaya, kontakAktif);
      var ketCall = detikCall > 0 ? formatDetik(detikCall) : "Tidak terjawab";
      database.ref("chat_pribadi/" + idRuangCall).push({
        pengirimNomor: nomorHpSaya,
        pengirimNama: inputNama.value.trim() || nomorHpSaya,
        teks: modeVideoCall ? "Panggilan video" : "Telepon suara",
        riwayatCall: {
          jenis: modeVideoCall ? "video" : "audio",
          keterangan: ketCall
        },
        waktu: ambilJamSekarang(),
        timestamp: Date.now(),
        dibaca: false
      });
    }
    hentikanNadaCall();
    clearInterval(intervalDurasiCall);
    if (kirimSinyalAkhiri && refPanggilanAktif) {
      refPanggilanAktif.update({ status: "berakhir" });
    }
    if (refPanggilanAktif) {
      refPanggilanAktif.off();
      refPanggilanAktif = null;
    }
    if (pcWebRTC) {
      pcWebRTC.close();
      pcWebRTC = null;
    }
    if (streamLokalCall) {
      streamLokalCall.getTracks().forEach(function(t) { t.stop(); });
      streamLokalCall = null;
    }
    if (videoLawan) { videoLawan.srcObject = null; videoLawan.style.display = "none"; }
    if (videoSaya) { videoSaya.srcObject = null; videoSaya.style.display = "none"; }
    if (layarCall) {
      layarCall.style.display = "none";
      layarCall.classList.remove("mode-video", "tersambung");
    }
    idPanggilanAktif = null;
    micDimute = false;
    camDimatikan = false;
    speakerAktif = false;
    if (btnMuteCall) btnMuteCall.classList.remove("aktif");
    if (btnToggleCam) btnToggleCam.classList.remove("aktif");
    if (btnSpeakerCall) btnSpeakerCall.classList.remove("aktif");
  }

  async function siapkanMediaDanPeer(denganVideo, cabangIceKirim, cabangIceTerima) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Perangkat atau browser tidak mendukung akses kamera/mikrofon.");
    }

    if (denganVideo) {
      try {
        streamLokalCall = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: kameraDepan ? "user" : "environment" }
        });
      } catch (errFacing) {
        try {
          streamLokalCall = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        } catch (errVideo) {
          streamLokalCall = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        }
      }
    } else {
      streamLokalCall = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }

    if (denganVideo && videoSaya && streamLokalCall.getVideoTracks().length > 0) {
      videoSaya.muted = true;
      videoSaya.playsInline = true;
      videoSaya.srcObject = streamLokalCall;
      videoSaya.style.display = "block";
      videoSaya.play().catch(function() {});
    }

    pcWebRTC = new RTCPeerConnection(konfigurasiIce);
    streamLokalCall.getTracks().forEach(function(track) {
      pcWebRTC.addTrack(track, streamLokalCall);
    });

    pcWebRTC.ontrack = function(event) {
      if (event.streams && event.streams[0] && videoLawan) {
        videoLawan.srcObject = event.streams[0];
        videoLawan.style.display = "block";
        videoLawan.play().catch(function() {});
        if (event.track && event.track.kind === "video") {
          modeVideoCall = true;
          aturTampilanModeCall(true, true);
        }
      }
    };

    pcWebRTC.onicecandidate = function(event) {
      if (event.candidate && refPanggilanAktif) {
        refPanggilanAktif.child(cabangIceKirim).push(event.candidate.toJSON());
      }
    };

    refPanggilanAktif.child(cabangIceTerima).on("child_added", function(snap) {
      var cand = snap.val();
      if (cand && pcWebRTC) {
        pcWebRTC.addIceCandidate(new RTCIceCandidate(cand)).catch(function() {});
      }
    });
  }

  async function mulaiPanggilanKeluar(denganVideo) {
    if (!nomorHpSaya || !kontakAktif || tipeObrolanAktif !== "pribadi") return;
    if (daftarBlokirSaya[kontakAktif] || diblokirOlehLawan) {
      alert("Tidak dapat menghubungi kontak ini.");
      return;
    }

    modeVideoCall = denganVideo;
    camDimatikan = !denganVideo;
    idPanggilanAktif = "call_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    refPanggilanAktif = database.ref("panggilan_webrtc/" + idPanggilanAktif);

    if (fotoLawanCall) fotoLawanCall.src = ambilFotoTampil(kontakAktif);
    if (namaLawanCall) namaLawanCall.textContent = ambilNamaTampil(kontakAktif);
    if (statusCall) statusCall.textContent = denganVideo ? "Memanggil Video..." : "Memanggil Suara...";
    if (kontrolMasuk) kontrolMasuk.style.display = "none";
    if (kontrolAktif) kontrolAktif.style.display = "flex";
    aturTampilanModeCall(denganVideo, false);
    if (layarCall) layarCall.style.display = "flex";

    try {
      await siapkanMediaDanPeer(denganVideo, "icePemanggil", "icePenerima");
      var offer = await pcWebRTC.createOffer();
      await pcWebRTC.setLocalDescription(offer);

      await refPanggilanAktif.set({
        idPanggilan: idPanggilanAktif,
        pemanggil: nomorHpSaya,
        penerima: kontakAktif,
        jenis: denganVideo ? "video" : "audio",
        status: "berdering",
        offer: { type: offer.type, sdp: offer.sdp },
        timestamp: firebase.database.ServerValue.TIMESTAMP
      });

      await database.ref("panggilan_masuk/" + kontakAktif).set({
        idPanggilan: idPanggilanAktif,
        pemanggil: nomorHpSaya,
        jenis: denganVideo ? "video" : "audio",
        timestamp: firebase.database.ServerValue.TIMESTAMP
      });

      var namaSaya = inputNama.value.trim() || nomorHpSaya;
      var labelCall = denganVideo ? "📹 Panggilan Video Masuk..." : "📞 Panggilan Suara Masuk...";
      kirimAntreanNotifKePenerima(kontakAktif, namaSaya, labelCall, nomorHpSaya, "panggilan");

      bunyikanNadaCall(440, 2200, false);

      refPanggilanAktif.on("value", async function(snap) {
        var data = snap.val();
        if (!data) return;
        if (data.status === "ditolak" || data.status === "berakhir") {
          if (statusCall) statusCall.textContent = data.status === "ditolak" ? "Panggilan ditolak" : "Panggilan berakhir";
          setTimeout(function() { tutupDanBersihkanCall(false); }, 900);
          return;
        }
        if (data.renegotiateOffer && pcWebRTC && data.renegotiateOleh !== nomorHpSaya) {
          await pcWebRTC.setRemoteDescription(new RTCSessionDescription(data.renegotiateOffer));
          var reAns = await pcWebRTC.createAnswer();
          await pcWebRTC.setLocalDescription(reAns);
          await refPanggilanAktif.update({
            renegotiateOffer: null,
            renegotiateAnswer: { type: reAns.type, sdp: reAns.sdp }
          });
        }
        if (data.renegotiateAnswer && pcWebRTC && pcWebRTC.signalingState === "have-local-offer") {
          await pcWebRTC.setRemoteDescription(new RTCSessionDescription(data.renegotiateAnswer));
          await refPanggilanAktif.update({ renegotiateAnswer: null });
        }
        if (data.answer && pcWebRTC && !pcWebRTC.currentRemoteDescription) {
          await pcWebRTC.setRemoteDescription(new RTCSessionDescription(data.answer));
          mulaiTimerDurasiCall();
        }
      });
    } catch (err) {
      console.error("Detail Error Panggilan:", err);
      tutupDanBersihkanCall(true);
      var namaErr = (err && err.name) ? err.name : "Error";
      var pesanErr = (err && err.message) ? err.message : String(err || "");
      alert("Gagal memulai panggilan (" + namaErr + "): " + pesanErr + "\n\nPastikan izin mikrofon & kamera aktif di pengaturan.");
    }
  }

  // Pantau Panggilan Masuk Real-Time (Terus berdering & bergetar sampai diangkat/ditolak)
  var nomorTerpantauCall = "";
  setInterval(function() {
    if (!nomorHpSaya || nomorHpSaya === nomorTerpantauCall) return;
    nomorTerpantauCall = nomorHpSaya;

    database.ref("panggilan_masuk/" + nomorHpSaya).on("value", function(snap) {
      var masuk = snap.val();
      if (!masuk || !masuk.idPanggilan) return;
      if (idPanggilanAktif === masuk.idPanggilan) return;
      if (idPanggilanAktif) return;

      database.ref("panggilan_webrtc/" + masuk.idPanggilan).once("value").then(function(sCek) {
        var dCek = sCek.val();
        if (!dCek || dCek.status !== "berdering") {
          database.ref("panggilan_masuk/" + nomorHpSaya).remove();
          return;
        }

        idPanggilanAktif = masuk.idPanggilan;
        modeVideoCall = masuk.jenis === "video";
        camDimatikan = !modeVideoCall;
        refPanggilanAktif = database.ref("panggilan_webrtc/" + idPanggilanAktif);

        var namaPemanggil = ambilNamaTampil(masuk.pemanggil);
        var fotoPemanggil = ambilFotoTampil(masuk.pemanggil);

        if (fotoLawanCall) fotoLawanCall.src = fotoPemanggil;
        if (namaLawanCall) namaLawanCall.textContent = namaPemanggil;
        if (statusCall) statusCall.textContent = modeVideoCall ? "Panggilan Video Masuk..." : "Panggilan Suara Masuk...";
        if (kontrolMasuk) kontrolMasuk.style.display = "flex";
        if (kontrolAktif) kontrolAktif.style.display = "none";
        aturTampilanModeCall(modeVideoCall, false);
        if (layarCall) layarCall.style.display = "flex";

        if (window.NgobrolYukNative && typeof window.NgobrolYukNative.bangunkanLayarPanggilan === "function") {
          window.NgobrolYukNative.bangunkanLayarPanggilan();
        }

        bunyikanNadaCall(660, 2000, true);

        if ("Notification" in window && Notification.permission === "granted") {
          try {
            var nCall = new Notification(namaPemanggil, {
              body: modeVideoCall ? "📹 Panggilan Video Masuk di NgobrolYukk" : "📞 Panggilan Suara Masuk di NgobrolYukk",
              icon: "icon-192.png",
              tag: "panggilan-masuk-wa",
              requireInteraction: true
            });
            nCall.onclick = function() { window.focus(); nCall.close(); };
          } catch (e) {}
        }

        refPanggilanAktif.on("value", async function(sCall) {
          var dCall = sCall.val();
          if (!dCall) return;
          if (dCall.status === "berakhir" || dCall.status === "ditolak") {
            database.ref("panggilan_masuk/" + nomorHpSaya).remove();
            tutupDanBersihkanCall(false);
            return;
          }
          if (dCall.renegotiateOffer && pcWebRTC && dCall.renegotiateOleh !== nomorHpSaya) {
            await pcWebRTC.setRemoteDescription(new RTCSessionDescription(dCall.renegotiateOffer));
            var reAns = await pcWebRTC.createAnswer();
            await pcWebRTC.setLocalDescription(reAns);
            await refPanggilanAktif.update({
              renegotiateOffer: null,
              renegotiateAnswer: { type: reAns.type, sdp: reAns.sdp }
            });
          }
          if (dCall.renegotiateAnswer && pcWebRTC && pcWebRTC.signalingState === "have-local-offer") {
            await pcWebRTC.setRemoteDescription(new RTCSessionDescription(dCall.renegotiateAnswer));
            await refPanggilanAktif.update({ renegotiateAnswer: null });
          }
        });
      });
    });
  }, 1000);

  if (btnTerimaCall) {
    btnTerimaCall.addEventListener("click", async function() {
      if (!refPanggilanAktif) return;
      hentikanNadaCall();
      database.ref("panggilan_masuk/" + nomorHpSaya).remove();
      if (kontrolMasuk) kontrolMasuk.style.display = "none";
      if (kontrolAktif) kontrolAktif.style.display = "flex";
      aturTampilanModeCall(modeVideoCall, true);

      try {
        var snap = await refPanggilanAktif.once("value");
        var data = snap.val();
        if (!data || !data.offer) {
          tutupDanBersihkanCall(false);
          return;
        }
        await siapkanMediaDanPeer(modeVideoCall, "icePenerima", "icePemanggil");
        await pcWebRTC.setRemoteDescription(new RTCSessionDescription(data.offer));
        var answer = await pcWebRTC.createAnswer();
        await pcWebRTC.setLocalDescription(answer);

        await refPanggilanAktif.update({
          status: "terhubung",
          answer: { type: answer.type, sdp: answer.sdp }
        });
        mulaiTimerDurasiCall();
      } catch (err) {
        tutupDanBersihkanCall(true);
        alert("Gagal menerima panggilan. Periksa izin mikrofon/kamera.");
      }
    });
  }

  if (btnTolakCall) {
    btnTolakCall.addEventListener("click", function() {
      database.ref("panggilan_masuk/" + nomorHpSaya).remove();
      if (refPanggilanAktif) refPanggilanAktif.update({ status: "ditolak" });
      tutupDanBersihkanCall(false);
    });
  }

  if (btnAkhiriCall) {
    btnAkhiriCall.addEventListener("click", function() {
      if (nomorHpSaya) database.ref("panggilan_masuk/" + nomorHpSaya).remove();
      tutupDanBersihkanCall(true);
    });
  }

  if (btnSpeakerCall) {
    btnSpeakerCall.addEventListener("click", function() {
      speakerAktif = !speakerAktif;
      btnSpeakerCall.classList.toggle("aktif", speakerAktif);
      if (videoLawan) {
        videoLawan.volume = 1.0;
        videoLawan.muted = false;
      }
    });
  }

  if (btnMuteCall) {
    btnMuteCall.addEventListener("click", function() {
      if (!streamLokalCall) return;
      micDimute = !micDimute;
      streamLokalCall.getAudioTracks().forEach(function(t) { t.enabled = !micDimute; });
      btnMuteCall.classList.toggle("aktif", micDimute);
    });
  }

  if (btnToggleCam) {
    btnToggleCam.addEventListener("click", async function() {
      if (!streamLokalCall || !pcWebRTC) return;
      if (streamLokalCall.getVideoTracks().length === 0) {
        try {
          var sCam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
          var trackBaru = sCam.getVideoTracks()[0];
          streamLokalCall.addTrack(trackBaru);
          pcWebRTC.addTrack(trackBaru, streamLokalCall);
          modeVideoCall = true;
          camDimatikan = false;
          if (videoSaya) {
            videoSaya.srcObject = streamLokalCall;
            videoSaya.style.display = "block";
            videoSaya.play().catch(function() {});
          }
          aturTampilanModeCall(true, true);
          if (refPanggilanAktif) {
            var reOffer = await pcWebRTC.createOffer();
            await pcWebRTC.setLocalDescription(reOffer);
            await refPanggilanAktif.update({
              jenis: "video",
              renegotiateOleh: nomorHpSaya,
              renegotiateOffer: { type: reOffer.type, sdp: reOffer.sdp }
            });
          }
        } catch (e) {
          alert("Kamera tidak tersedia atau izin ditolak.");
        }
        return;
      }

      camDimatikan = !camDimatikan;
      streamLokalCall.getVideoTracks().forEach(function(t) { t.enabled = !camDimatikan; });
      btnToggleCam.classList.toggle("aktif", !camDimatikan);
    });
  }

  if (btnGantiCam) {
    btnGantiCam.addEventListener("click", async function() {
      if (!streamLokalCall || !pcWebRTC || !modeVideoCall) return;
      kameraDepan = !kameraDepan;
      var trackLama = streamLokalCall.getVideoTracks()[0];
      if (trackLama) trackLama.stop();

      var streamBaru = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: kameraDepan ? "user" : "environment" }
      });
      var trackBaru = streamBaru.getVideoTracks()[0];
      var sender = pcWebRTC.getSenders().find(function(s) { return s.track && s.track.kind === "video"; });
      if (sender) sender.replaceTrack(trackBaru);

      streamLokalCall.removeTrack(trackLama);
      streamLokalCall.addTrack(trackBaru);
      if (videoSaya) videoSaya.srcObject = streamLokalCall;
    });
  }

  if (btnAudioCall) btnAudioCall.addEventListener("click", function() { mulaiPanggilanKeluar(false); });
  if (btnVideoCall) btnVideoCall.addEventListener("click", function() { mulaiPanggilanKeluar(true); });
})();

// === KONTROL TAMPILAN AWAL WHATSAPP (MODAL PROFIL POJOK KANAN, MENU ⋮, & FAB +) ===
(function() {
  var btnBukaProfilSaya = document.querySelector("#tombol-buka-profil-saya");
  var modalProfilSaya = document.querySelector("#modal-profil-saya");
  var btnTutupProfilSaya = document.querySelector("#tombol-tutup-modal-profil-saya");
  var avatarHeaderSaya = document.querySelector("#avatar-header-saya");
  var fotoProfilInput = document.querySelector("#foto-profil-saya");

  var btnMenuUtama = document.querySelector("#tombol-menu-utama-wa");
  var dropdownMenuUtama = document.querySelector("#dropdown-menu-utama-wa");
  var btnScanQrMenu = document.querySelector("#tombol-scan-qr-menu");
  var btnScanQrAsli = document.querySelector("#tombol-scan-qr");

  var btnFabTambah = document.querySelector("#tombol-fab-tambah-kontak");
  var modalTambahKontak = document.querySelector("#modal-tambah-kontak");
  var btnTutupTambahKontak = document.querySelector("#tombol-tutup-modal-tambah-kontak");
  var btnTambahKontak = document.querySelector("#tombol-tambah");

  if (btnBukaProfilSaya && modalProfilSaya) {
    btnBukaProfilSaya.addEventListener("click", function() {
      modalProfilSaya.style.display = "flex";
    });
  }
  if (btnTutupProfilSaya && modalProfilSaya) {
    btnTutupProfilSaya.addEventListener("click", function() {
      modalProfilSaya.style.display = "none";
      if (avatarHeaderSaya && fotoProfilInput && fotoProfilInput.src) {
        avatarHeaderSaya.src = fotoProfilInput.src;
      }
    });
  }

  if (btnMenuUtama && dropdownMenuUtama) {
    btnMenuUtama.addEventListener("click", function(e) {
      e.stopPropagation();
      dropdownMenuUtama.style.display = (dropdownMenuUtama.style.display === "flex") ? "none" : "flex";
    });
    document.addEventListener("click", function() {
      dropdownMenuUtama.style.display = "none";
    });
  }

  if (btnScanQrMenu && btnScanQrAsli) {
    btnScanQrMenu.addEventListener("click", function() {
      if (modalProfilSaya) modalProfilSaya.style.display = "none";
      btnScanQrAsli.click();
    });
  }

  if (btnFabTambah && modalTambahKontak) {
    btnFabTambah.addEventListener("click", function() {
      modalTambahKontak.style.display = "flex";
    });
  }
  if (btnTutupTambahKontak && modalTambahKontak) {
    btnTutupTambahKontak.addEventListener("click", function() {
      modalTambahKontak.style.display = "none";
    });
  }
  if (btnTambahKontak && modalTambahKontak) {
    btnTambahKontak.addEventListener("click", function() {
      setTimeout(function() {
        modalTambahKontak.style.display = "none";
      }, 150);
    });
  }
})();

// === MODUL ENKRIPSI END-TO-END (E2EE ECDH P-256 + AES-GCM) ===
(function() {
  if (!window.crypto || !window.crypto.subtle || typeof database === "undefined") return;

  var kunciPrivatE2EE = null;
  var kunciPublikJwkSaya = null;
  var cacheSharedKey = {};
  var cacheTeksTerdekripsi = JSON.parse(localStorage.getItem("ngobrolyuk_e2ee_cache") || "{}");

  function simpanCacheLokal(cipher, plain) {
    cacheTeksTerdekripsi[cipher] = plain;
    try {
      var keys = Object.keys(cacheTeksTerdekripsi);
      if (keys.length > 300) delete cacheTeksTerdekripsi[keys[0]];
      localStorage.setItem("ngobrolyuk_e2ee_cache", JSON.stringify(cacheTeksTerdekripsi));
    } catch (e) {}
  }

  function bufKeBase64(buf) {
    var bin = "";
    var bytes = new Uint8Array(buf);
    for (var i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64KeBuf(b64) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  async function siapkanKunciPerangkatE2EE(nomor) {
    if (!nomor) return;
    var keyStorage = "ngobrolyuk_e2ee_jwk_" + nomor;
    var tersimpan = localStorage.getItem(keyStorage);
    try {
      if (tersimpan) {
        var parsed = JSON.parse(tersimpan);
        kunciPrivatE2EE = await crypto.subtle.importKey(
          "jwk", parsed.priv, { name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]
        );
        kunciPublikJwkSaya = parsed.pub;
      } else {
        var pair = await crypto.subtle.generateKey(
          { name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]
        );
        var privJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
        var pubJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
        localStorage.setItem(keyStorage, JSON.stringify({ priv: privJwk, pub: pubJwk }));
        kunciPrivatE2EE = pair.privateKey;
        kunciPublikJwkSaya = pubJwk;
      }
      database.ref("profil/" + nomor + "/kunciPublikE2EE").set(JSON.stringify(kunciPublikJwkSaya));
    } catch (e) {}
  }

  async function ambilSharedKeyLawan(nomorLawan) {
    if (!kunciPrivatE2EE || !nomorLawan) return null;
    var snap = await database.ref("profil/" + nomorLawan + "/kunciPublikE2EE").once("value");
    var pubStr = snap.val();
    if (!pubStr) return null;
    var cacheId = nomorLawan + "_" + pubStr.slice(-16);
    if (cacheSharedKey[cacheId]) return cacheSharedKey[cacheId];
    var pubKey = await crypto.subtle.importKey(
      "jwk", JSON.parse(pubStr), { name: "ECDH", namedCurve: "P-256" }, false, []
    );
    var aesKey = await crypto.subtle.deriveKey(
      { name: "ECDH", public: pubKey },
      kunciPrivatE2EE,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
    cacheSharedKey[cacheId] = aesKey;
    return aesKey;
  }

  async function enkripsiTeksE2EE(nomorLawan, teksAsli) {
    if (!teksAsli || teksAsli.indexOf("E2EEv1:") === 0) return teksAsli;
    try {
      var aesKey = await ambilSharedKeyLawan(nomorLawan);
      if (!aesKey) return teksAsli;
      var iv = crypto.getRandomValues(new Uint8Array(12));
      var enc = new TextEncoder().encode(teksAsli);
      var cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, aesKey, enc);
      var hasilCipher = "E2EEv1:" + bufKeBase64(iv) + ":" + bufKeBase64(cipher);
      simpanCacheLokal(hasilCipher, teksAsli);
      return hasilCipher;
    } catch (e) {
      return teksAsli;
    }
  }

  async function dekripsiTeksE2EE(nomorLawan, teksCipher) {
    if (!teksCipher || typeof teksCipher !== "string" || teksCipher.indexOf("E2EEv1:") !== 0) {
      return teksCipher;
    }
    if (cacheTeksTerdekripsi[teksCipher]) return cacheTeksTerdekripsi[teksCipher];
    try {
      var bagian = teksCipher.split(":");
      if (bagian.length !== 3) return "🔒 Pesan terenkripsi";
      var aesKey = await ambilSharedKeyLawan(nomorLawan);
      if (!aesKey) return "🔒 Pesan terenkripsi";
      var plainBuf = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(base64KeBuf(bagian[1])) },
        aesKey,
        base64KeBuf(bagian[2])
      );
      var hasil = new TextDecoder().decode(plainBuf);
      simpanCacheLokal(teksCipher, hasil);
      return hasil;
    } catch (e) {
      return "🔒 Pesan terenkripsi";
    }
  }

  var cekNomorInterval = setInterval(function() {
    if (typeof nomorHpSaya !== "undefined" && nomorHpSaya) {
      clearInterval(cekNomorInterval);
      siapkanKunciPerangkatE2EE(nomorHpSaya);
    }
  }, 500);

  // 1. Enkripsi saat kirim (push) & Dekripsi seketika saat membaca (.on) dari chat_pribadi/
  var asliRef = database.ref.bind(database);
  database.ref = function(path) {
    var refObj = asliRef(path);
    if (typeof path === "string" && path.indexOf("chat_pribadi/") === 0) {
      var segmen = path.split("/");
      var idRuang = segmen[1] || "";
      var peserta = idRuang.split("_");

      var asliPush = refObj.push.bind(refObj);
      refObj.push = function(val, onComplete) {
        if (val && typeof val.teks === "string" && !val.riwayatCall && typeof nomorHpSaya !== "undefined") {
          var lawan = (peserta[0] === nomorHpSaya) ? peserta[1] : peserta[0];
          if (lawan) {
            var salinanPayload = Object.assign({}, val);
            enkripsiTeksE2EE(lawan, salinanPayload.teks).then(function(teksTerenkripsi) {
              salinanPayload.teks = teksTerenkripsi;
              asliPush(salinanPayload, onComplete);
            });
            return;
          }
        }
        return asliPush(val, onComplete);
      };

      var asliOn = refObj.on.bind(refObj);
      refObj.on = function(eventType, callback, cancelCallback, context) {
        if (eventType === "value" && typeof callback === "function") {
          var bungkusCallback = function(snapshot) {
            var dataVal = snapshot.val();
            if (!dataVal || typeof dataVal !== "object" || typeof nomorHpSaya === "undefined") {
              callback.call(context, snapshot);
              return;
            }
            var lawan = (peserta[0] === nomorHpSaya) ? peserta[1] : peserta[0];
            var janjiDekripsi = [];
            Object.keys(dataVal).forEach(function(k) {
              var msg = dataVal[k];
              if (msg && typeof msg.teks === "string" && msg.teks.indexOf("E2EEv1:") === 0) {
                if (cacheTeksTerdekripsi[msg.teks]) {
                  msg.teks = cacheTeksTerdekripsi[msg.teks];
                } else {
                  janjiDekripsi.push(
                    dekripsiTeksE2EE(lawan, msg.teks).then(function(teksAsli) {
                      msg.teks = teksAsli;
                    })
                  );
                }
              }
            });
            var snapshotTerdekripsi = {
              val: function() { return dataVal; },
              key: snapshot.key,
              exists: function() { return snapshot.exists(); }
            };
            if (janjiDekripsi.length === 0) {
              callback.call(context, snapshotTerdekripsi);
            } else {
              Promise.all(janjiDekripsi).then(function() {
                callback.call(context, snapshotTerdekripsi);
              });
            }
          };
          return asliOn(eventType, bungkusCallback, cancelCallback, context);
        }
        return asliOn(eventType, callback, cancelCallback, context);
      };
    }
    return refObj;
  };
})();







// ============================================================================
// MODUL TERPADU TAHAP 1 & TAHAP 2 (v=59) - MUTE BACKGROUND & JADWAL SYNC
// ============================================================================
(function() {
  var KEY_DRAFT = "ngobrolyuk_draft_chat_v1";
  var KEY_PIN_CHAT = "ngobrolyuk_pin_chat_v1";
  var KEY_MUTE_CHAT = "ngobrolyuk_mute_chat_v1";
  var KEY_JADWAL = "ngobrolyuk_jadwal_pesan_v1";
  var KEY_PIN_MSG_LOKAL = "ngobrolyuk_pin_msg_lokal_v1";
  var KEY_SEMENTARA_LOKAL = "ngobrolyuk_sementara_lokal_v1";

  var refPinAktif = null;
  var dataPinSaatIni = null;
  var hasilCariList = [];
  var indeksCariAktif = -1;
  var ruangTerakhirDipantau = "";
  var targetManajemenId = "";
  var refAturanSementara = null;
  var durasiSementaraRuangIni = 0;
  var modalTerbukaId = "";
  var nomorSyncSwTerakhir = "";

  function bacaJson(kunci, defVal) {
    try {
      var raw = localStorage.getItem(kunci);
      return raw ? JSON.parse(raw) : defVal;
    } catch (e) { return defVal; }
  }
  function simpanJson(kunci, val) {
    try { localStorage.setItem(kunci, JSON.stringify(val)); } catch (e) {}
  }

  // Pengecekan mute akurat untuk tampilkanNotifSistemDanMengambang (tidak memunculkan banner kosong 'x' dan tidak berbunyi)
  window.__apakahTargetDiMute = function(targetId, targetTipe) {
    if (!targetId) return false;
    var mMap = bacaJson(KEY_MUTE_CHAT, {});
    if (mMap[targetId]) return true;
    if (targetTipe !== "grup" && typeof nomorHpSaya !== "undefined" && nomorHpSaya && typeof buatIdRuang === "function") {
      var idR = buatIdRuang(nomorHpSaya, targetId);
      if (mMap[idR]) return true;
    }
    return false;
  };

  function sinkronMuteKeFirebase() {
    if (typeof nomorHpSaya === "undefined" || !nomorHpSaya || typeof database === "undefined") return;
    var mMap = bacaJson(KEY_MUTE_CHAT, {});
    if (typeof daftarNomorKontak !== "undefined") {
      for (var i = 0; i < daftarNomorKontak.length; i++) {
        var no = daftarNomorKontak[i];
        var idR = (typeof buatIdRuang === "function") ? buatIdRuang(nomorHpSaya, no) : no;
        var aktifMute = Boolean(mMap[no] || mMap[idR]);
        if (aktifMute) {
          database.ref("kontak_user/" + nomorHpSaya + "/" + no + "/dibisukan").set(true).catch(function() {});
        } else {
          database.ref("kontak_user/" + nomorHpSaya + "/" + no + "/dibisukan").remove().catch(function() {});
        }
      }
    }
  }

  function daftarkanBackgroundSyncJadwal() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(function(reg) {
        if (reg.active && typeof nomorHpSaya !== "undefined" && nomorHpSaya) {
          reg.active.postMessage({ jenis: "set_nomor_sw", nomor: nomorHpSaya });
        }
        if ("sync" in reg) {
          reg.sync.register("ngobrolyuk-jadwal-sync").catch(function() {});
        }
        if ("periodicSync" in reg) {
          reg.periodicSync.register("ngobrolyuk-jadwal-periodic", { minInterval: 60 * 1000 }).catch(function() {});
        }
      }).catch(function() {});
    }
  }

  function bukaModalPaksa(idModal) {
    var el = document.getElementById(idModal);
    if (!el) return;
    modalTerbukaId = idModal;
    el.style.cssText = "display: flex !important; position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 999999 !important; background: rgba(0,0,0,0.58) !important; align-items: center !important; justify-content: center !important; padding: 16px !important;";
    if (window.history && window.history.pushState) {
      if (!window.history.state || window.history.state.modalTahap2 !== idModal) {
        window.history.pushState({ modalTahap2: idModal }, "");
      }
    }
  }

  function tutupModalPaksa(idModal, dariTombolBack) {
    var targetId = idModal || modalTerbukaId;
    if (!targetId) return;
    var el = document.getElementById(targetId);
    if (el) el.style.cssText = "display: none !important;";
    if (modalTerbukaId === targetId) modalTerbukaId = "";
    if (!dariTombolBack && window.history && window.history.state && window.history.state.modalTahap2 === targetId) {
      window.history.back();
    }
  }

  window.addEventListener("popstate", function() {
    if (modalTerbukaId) tutupModalPaksa(modalTerbukaId, true);
  });
  document.addEventListener("backbutton", function(ev) {
    if (modalTerbukaId) {
      ev.preventDefault();
      tutupModalPaksa(modalTerbukaId, true);
    }
  }, false);

  function ambilIdRuangSekarang() {
    if (typeof kontakAktif === "undefined" || !kontakAktif || typeof nomorHpSaya === "undefined" || !nomorHpSaya) return "";
    if (typeof tipeObrolanAktif !== "undefined" && tipeObrolanAktif === "grup") return "grup_" + kontakAktif;
    if (typeof buatIdRuang === "function") return "pribadi_" + buatIdRuang(nomorHpSaya, kontakAktif);
    return "";
  }

  window.__bukaModalPinMute = function(idRuangMentah, namaTampil) {
    if (!idRuangMentah) return;
    targetManajemenId = idRuangMentah;
    var pMap = bacaJson(KEY_PIN_CHAT, {});
    var mMap = bacaJson(KEY_MUTE_CHAT, {});
    var jEl = document.getElementById("judul-manajemen-obrolan");
    var bPin = document.getElementById("tombol-toggle-pin-chat");
    var bMute = document.getElementById("tombol-toggle-mute-chat");
    if (jEl) jEl.textContent = namaTampil || "Opsi Obrolan";
    if (bPin) bPin.textContent = pMap[idRuangMentah] ? "Lepas Sematan Obrolan (Unpin)" : "Sematkan Obrolan di Atas (Pin)";
    if (bMute) bMute.textContent = mMap[idRuangMentah] ? "Bunyikan Notifikasi (Unmute)" : "Bisukan Notifikasi (Mute)";
    bukaModalPaksa("modal-manajemen-obrolan");
  };

  // 1. SWIPE KANAN & SWIPE KIRI UNTUK BALAS CEPAT
  var kotakIsiPesanEl = document.getElementById("isi-pesan");
  var awalX = 0, awalY = 0, barisGeser = null, arahGeserValid = false;

  if (kotakIsiPesanEl) {
    kotakIsiPesanEl.addEventListener("touchstart", function(ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      var el = ev.target.closest ? ev.target.closest(".baris-pesan-wa") : null;
      if (!el) return;
      barisGeser = el;
      awalX = ev.touches[0].clientX;
      awalY = ev.touches[0].clientY;
      arahGeserValid = false;
    }, { passive: true });

    kotakIsiPesanEl.addEventListener("touchmove", function(ev) {
      if (!barisGeser || !ev.touches || ev.touches.length !== 1) return;
      var dx = ev.touches[0].clientX - awalX;
      var dy = Math.abs(ev.touches[0].clientY - awalY);
      if (Math.abs(dx) > 10 && dy < 35) {
        arahGeserValid = true;
        var geserTerbatas = Math.max(-75, Math.min(75, dx));
        barisGeser.style.transform = "translateX(" + geserTerbatas + "px)";
      }
    }, { passive: true });

    kotakIsiPesanEl.addEventListener("touchend", function(ev) {
      if (!barisGeser) return;
      var akhirX = (ev.changedTouches && ev.changedTouches[0]) ? ev.changedTouches[0].clientX : awalX;
      var dx = akhirX - awalX;
      var elTarget = barisGeser;
      elTarget.style.transition = "transform 0.18s ease-out";
      elTarget.style.transform = "translateX(0px)";
      setTimeout(function() { elTarget.style.transition = ""; }, 200);
      barisGeser = null;

      if (arahGeserValid && Math.abs(dx) >= 45) {
        var dataP = elTarget._dataPesanAsli;
        if (!dataP) {
          var teksFallback = (elTarget.querySelector(".bubble-wa span") ? elTarget.querySelector(".bubble-wa span").textContent : "Pesan");
          dataP = {
            idPesan: elTarget.getAttribute("data-id-pesan") || "",
            pengirimNomor: elTarget.classList.contains("pesan-saya") ? nomorHpSaya : kontakAktif,
            teks: teksFallback
          };
        }
        if (typeof aturKutipanBalasan === "function") aturKutipanBalasan(dataP);
      }
    }, { passive: true });
  }

  // 2. SEMATKAN PESAN (PIN MESSAGE)
  var bannerPin = document.getElementById("banner-pin-pesan");
  var pinNamaEl = document.getElementById("pin-nama-pengirim");
  var pinTeksEl = document.getElementById("pin-isi-teks");

  function renderBannerPin(val) {
    dataPinSaatIni = val;
    if (!bannerPin) return;
    if (val && val.teks) {
      if (pinNamaEl) pinNamaEl.textContent = "Disematkan - " + (val.pengirimNama || "Pesan");
      if (pinTeksEl) pinTeksEl.textContent = val.teks;
      bannerPin.style.setProperty("display", "flex", "important");
    } else {
      bannerPin.style.setProperty("display", "none", "important");
    }
  }

  function pasangListenerPin(idRuang) {
    if (refPinAktif) { try { refPinAktif.off(); } catch (e) {} refPinAktif = null; }
    var lokalMap = bacaJson(KEY_PIN_MSG_LOKAL, {});
    renderBannerPin(lokalMap[idRuang] || null);
    if (!idRuang || typeof database === "undefined") return;

    refPinAktif = database.ref("pin_pesan/" + idRuang);
    refPinAktif.on("value", function(snap) {
      var val = snap.val();
      if (val && val.teks) {
        var m = bacaJson(KEY_PIN_MSG_LOKAL, {});
        m[idRuang] = val;
        simpanJson(KEY_PIN_MSG_LOKAL, m);
        renderBannerPin(val);
      }
    }, function() {});
  }

  if (bannerPin) {
    bannerPin.addEventListener("click", function(ev) {
      if (ev.target && ev.target.closest && ev.target.closest("#tombol-lepas-pin-pesan")) return;
      if (dataPinSaatIni && dataPinSaatIni.idPesan) {
        var target = document.querySelector('[data-id-pesan="' + dataPinSaatIni.idPesan + '"]');
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.style.backgroundColor = "rgba(37, 211, 102, 0.3)";
          setTimeout(function() { target.style.backgroundColor = ""; }, 1400);
        }
      }
    });
  }

  // 3. PENCARIAN PESAN & DRAFT OTOMATIS
  var barCari = document.getElementById("bar-cari-dalam-chat");
  var inpCari = document.getElementById("input-cari-dalam-chat");
  var infoCari = document.getElementById("info-hasil-cari-chat");
  var dropdownMenu = document.getElementById("dropdown-menu-chat-wa");

  function cariDalamChat(qRaw) {
    hasilCariList = [];
    indeksCariAktif = -1;
    var q = (qRaw || "").trim().toLowerCase();
    var barisAll = document.querySelectorAll("#isi-pesan .baris-pesan-wa");
    for (var i = 0; i < barisAll.length; i++) {
      if (q && (barisAll[i].innerText || "").toLowerCase().indexOf(q) !== -1) hasilCariList.push(barisAll[i]);
    }
    if (hasilCariList.length > 0) {
      indeksCariAktif = hasilCariList.length - 1;
      lompatHasilCari(indeksCariAktif);
    } else if (infoCari) infoCari.textContent = "0/0";
  }

  function lompatHasilCari(idx) {
    if (hasilCariList.length === 0) return;
    if (idx < 0) idx = hasilCariList.length - 1;
    if (idx >= hasilCariList.length) idx = 0;
    indeksCariAktif = idx;
    if (infoCari) infoCari.textContent = (indeksCariAktif + 1) + "/" + hasilCariList.length;
    var el = hasilCariList[indeksCariAktif];
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.style.backgroundColor = "rgba(255, 235, 59, 0.45)";
    setTimeout(function() { el.style.backgroundColor = ""; }, 1300);
  }

  if (inpCari) inpCari.addEventListener("input", function() { cariDalamChat(inpCari.value); });

  var inpPesanUtama = document.getElementById("input-pesan");
  if (inpPesanUtama) {
    inpPesanUtama.addEventListener("input", function() {
      var idR = ambilIdRuangSekarang();
      if (!idR) return;
      var semuaDraft = bacaJson(KEY_DRAFT, {});
      if (inpPesanUtama.value.trim() !== "") semuaDraft[idR] = inpPesanUtama.value;
      else delete semuaDraft[idR];
      simpanJson(KEY_DRAFT, semuaDraft);
    });
  }

  function pulihkanDraftRuang(idR) {
    if (!inpPesanUtama || !idR) return;
    var semuaDraft = bacaJson(KEY_DRAFT, {});
    inpPesanUtama.value = semuaDraft[idR] || "";
    inpPesanUtama.style.height = "auto";
    inpPesanUtama.dispatchEvent(new Event("input"));
  }

  // 4. PESAN SEMENTARA & PESAN TERJADWAL
  var statusSementaraEl = document.getElementById("status-modal-sementara");
  var bannerStatusT2 = document.getElementById("info-fitur-tahap2-chat");
  var teksStatusT2 = document.getElementById("teks-status-tahap2-chat");

  function teksDurasi(ms) {
    if (!ms || ms <= 0) return "";
    if (ms <= 86400000) return "1 Hari";
    if (ms <= 604800000) return "1 Minggu";
    return "1 Bulan";
  }

  function perbaruiBannerTahap2(idR) {
    if (!bannerStatusT2 || !teksStatusT2) return;
    var semuaJ = bacaJson(KEY_JADWAL, []);
    var jmlJ = semuaJ.filter(function(x) { return x.idRuang === idR; }).length;
    var infoArr = [];
    if (durasiSementaraRuangIni > 0) infoArr.push("Pesan sementara: " + teksDurasi(durasiSementaraRuangIni));
    if (jmlJ > 0) infoArr.push(jmlJ + " pesan terjadwal");
    if (infoArr.length > 0) {
      teksStatusT2.textContent = infoArr.join(" | ");
      bannerStatusT2.style.setProperty("display", "flex", "important");
    } else {
      bannerStatusT2.style.setProperty("display", "none", "important");
    }
  }

  function hapusPesanExpired(idR, batasMs) {
    if (!idR || !batasMs || batasMs <= 0 || typeof database === "undefined") return;
    var path = idR.indexOf("grup_") === 0 ? "chat_grup/" + idR.replace("grup_", "") : "chat_pribadi/" + idR.replace("pribadi_", "");
    var batasTs = Date.now() - batasMs;
    database.ref(path).once("value").then(function(snap) {
      snap.forEach(function(c) {
        var v = c.val();
        if (v && v.timestamp && v.timestamp < batasTs) c.ref.remove();
      });
    }).catch(function() {});
  }

  function pasangListenerSementara(idR) {
    if (refAturanSementara) { try { refAturanSementara.off(); } catch (e) {} refAturanSementara = null; }
    var lokalSem = bacaJson(KEY_SEMENTARA_LOKAL, {});
    durasiSementaraRuangIni = Number(lokalSem[idR] || 0);
    perbaruiBannerTahap2(idR);
    if (durasiSementaraRuangIni > 0) hapusPesanExpired(idR, durasiSementaraRuangIni);
    if (!idR || typeof database === "undefined") return;

    refAturanSementara = database.ref("aturan_sementara/" + idR);
    refAturanSementara.on("value", function(snap) {
      var v = snap.val();
      if (v && v.durasiMs) {
        durasiSementaraRuangIni = Number(v.durasiMs);
        var m = bacaJson(KEY_SEMENTARA_LOKAL, {});
        m[idR] = durasiSementaraRuangIni;
        simpanJson(KEY_SEMENTARA_LOKAL, m);
        perbaruiBannerTahap2(idR);
        hapusPesanExpired(idR, durasiSementaraRuangIni);
      }
    }, function() {});
  }

  function parseWaktuInputLokal(strVal) {
    if (!strVal) return NaN;
    var mIso = strVal.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
    if (mIso) {
      return new Date(Number(mIso[1]), Number(mIso[2]) - 1, Number(mIso[3]), Number(mIso[4]), Number(mIso[5]), 0).getTime();
    }
    return new Date(strVal).getTime();
  }

  function renderAntreanJadwal() {
    var listAntreanJadwal = document.getElementById("daftar-antrean-pesan-jadwal");
    if (!listAntreanJadwal) return;
    var idR = ambilIdRuangSekarang();
    var semuaJ = bacaJson(KEY_JADWAL, []).filter(function(x) { return x.idRuang === idR; });
    listAntreanJadwal.innerHTML = "";
    if (semuaJ.length === 0) {
      listAntreanJadwal.innerHTML = "<small style='color:#667781;text-align:center;'>Belum ada pesan terjadwal.</small>";
      return;
    }
    for (var i = 0; i < semuaJ.length; i++) {
      var it = semuaJ[i];
      var dRow = document.createElement("div");
      dRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:#f0f2f5;border-radius:8px;font-size:12px;";
      var tglStr = new Date(it.waktuKirim).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
      dRow.innerHTML = "<span style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;'><strong>" + tglStr + "</strong>: " + it.teks + "</span>";
      var bDel = document.createElement("button");
      bDel.type = "button";
      bDel.textContent = "Hapus";
      bDel.style.cssText = "border:none;background:#e53935;color:#fff;border-radius:6px;padding:3px 8px;margin-left:8px;cursor:pointer;font-size:11px;";
      (function(idJ) {
        bDel.addEventListener("click", function() {
          var sisa = bacaJson(KEY_JADWAL, []).filter(function(z) { return z.id !== idJ; });
          simpanJson(KEY_JADWAL, sisa);
          if (typeof nomorHpSaya !== "undefined" && nomorHpSaya && typeof database !== "undefined") {
            database.ref("kontak_user/" + nomorHpSaya + "/__jadwal_antrean/" + idJ).remove().catch(function() {});
          }
          renderAntreanJadwal();
          perbaruiBannerTahap2(ambilIdRuangSekarang());
        });
      })(it.id);
      dRow.appendChild(bDel);
      listAntreanJadwal.appendChild(dRow);
    }
  }

  function bukaDialogSementaraLangsung() {
    if (dropdownMenu) dropdownMenu.style.display = "none";
    if (statusSementaraEl) {
      statusSementaraEl.textContent = durasiSementaraRuangIni > 0
        ? "Aktif saat ini: " + teksDurasi(durasiSementaraRuangIni)
        : "Status saat ini: Mati";
    }
    bukaModalPaksa("modal-pesan-sementara");
  }

  function bukaDialogJadwalLangsung() {
    if (dropdownMenu) dropdownMenu.style.display = "none";
    var inpTeksJadwal = document.getElementById("input-teks-pesan-jadwal");
    var inpWaktuJadwal = document.getElementById("input-waktu-pesan-jadwal");
    var statusJadwalEl = document.getElementById("status-simpan-jadwal");
    if (statusJadwalEl) statusJadwalEl.textContent = "";
    if (inpTeksJadwal && inpPesanUtama && inpPesanUtama.value.trim() !== "") inpTeksJadwal.value = inpPesanUtama.value.trim();
    if (inpWaktuJadwal) {
      var plus2 = new Date(Date.now() + 2 * 60000);
      var yyyy = plus2.getFullYear();
      var mm = String(plus2.getMonth() + 1).padStart(2, "0");
      var dd = String(plus2.getDate()).padStart(2, "0");
      var hh = String(plus2.getHours()).padStart(2, "0");
      var mi = String(plus2.getMinutes()).padStart(2, "0");
      inpWaktuJadwal.value = yyyy + "-" + mm + "-" + dd + "T" + hh + ":" + mi;
    }
    renderAntreanJadwal();
    bukaModalPaksa("modal-pesan-terjadwal");
  }

  function simpanJadwalKirimSekarang() {
    var idRj = ambilIdRuangSekarang();
    var inpTeksJadwal = document.getElementById("input-teks-pesan-jadwal");
    var inpWaktuJadwal = document.getElementById("input-waktu-pesan-jadwal");
    var statusJadwalEl = document.getElementById("status-simpan-jadwal");

    if (!idRj) {
      if (statusJadwalEl) { statusJadwalEl.style.color = "#d32f2f"; statusJadwalEl.textContent = "Pilih kontak atau grup terlebih dahulu."; }
      return;
    }
    var teksJ = inpTeksJadwal ? inpTeksJadwal.value.trim() : "";
    var valWaktu = inpWaktuJadwal ? inpWaktuJadwal.value : "";
    var msKirim = parseWaktuInputLokal(valWaktu);

    if (!teksJ) {
      if (statusJadwalEl) { statusJadwalEl.style.color = "#d32f2f"; statusJadwalEl.textContent = "Ketik isi pesan terlebih dahulu."; }
      return;
    }
    if (!msKirim || isNaN(msKirim)) {
      if (statusJadwalEl) { statusJadwalEl.style.color = "#d32f2f"; statusJadwalEl.textContent = "Format waktu tidak valid."; }
      return;
    }
    if (msKirim <= Date.now() + 5000) msKirim = Date.now() + 15000;

    var namaSayaStr = (typeof inputNama !== "undefined" && inputNama && inputNama.value.trim()) ? inputNama.value.trim() : nomorHpSaya;
    var itemBaru = {
      id: "jdw_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      idRuang: idRj,
      kontakTarget: kontakAktif,
      tipeTarget: (typeof tipeObrolanAktif !== "undefined" && tipeObrolanAktif) ? tipeObrolanAktif : "pribadi",
      pengirimNama: namaSayaStr,
      teks: teksJ,
      waktuKirim: msKirim
    };

    var list = bacaJson(KEY_JADWAL, []);
    list.push(itemBaru);
    simpanJson(KEY_JADWAL, list);

    if (typeof nomorHpSaya !== "undefined" && nomorHpSaya && typeof database !== "undefined") {
      database.ref("kontak_user/" + nomorHpSaya + "/__jadwal_antrean/" + itemBaru.id).set(itemBaru).catch(function() {});
    }
    daftarkanBackgroundSyncJadwal();

    if (inpTeksJadwal) inpTeksJadwal.value = "";
    renderAntreanJadwal();
    perbaruiBannerTahap2(idRj);

    if (statusJadwalEl) {
      statusJadwalEl.style.color = "#008069";
      statusJadwalEl.textContent = "Tersimpan! Akan terkirim otomatis pukul " + new Date(msKirim).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    }
    setTimeout(function() {
      tutupModalPaksa("modal-pesan-terjadwal", false);
    }, 700);
  }

  document.addEventListener("click", function(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    if (t.id === "modal-manajemen-obrolan" || t.id === "modal-pesan-sementara" || t.id === "modal-pesan-terjadwal") {
      tutupModalPaksa(t.id, false);
      return;
    }

    if (t.closest("#tombol-tutup-modal-sementara")) { tutupModalPaksa("modal-pesan-sementara", false); return; }
    if (t.closest("#tombol-tutup-modal-jadwal")) { tutupModalPaksa("modal-pesan-terjadwal", false); return; }
    if (t.closest("#tombol-tutup-manajemen-obrolan")) { tutupModalPaksa("modal-manajemen-obrolan", false); return; }

    if (t.closest("#tombol-menu-pesan-sementara")) { bukaDialogSementaraLangsung(); return; }
    if (t.closest("#tombol-menu-pesan-terjadwal")) { bukaDialogJadwalLangsung(); return; }
    if (t.closest("#tombol-simpan-pesan-jadwal")) { simpanJadwalKirimSekarang(); return; }

    if (t.closest("#tombol-buka-cari-chat")) {
      if (dropdownMenu) dropdownMenu.style.display = "none";
      if (barCari) { barCari.style.display = "flex"; if (inpCari) { inpCari.value = ""; inpCari.focus(); } if (infoCari) infoCari.textContent = "0/0"; }
      return;
    }
    if (t.closest("#tombol-cari-sebelumnya")) { lompatHasilCari(indeksCariAktif - 1); return; }
    if (t.closest("#tombol-cari-berikutnya")) { lompatHasilCari(indeksCariAktif + 1); return; }
    if (t.closest("#tombol-tutup-cari-chat")) { if (barCari) barCari.style.display = "none"; if (inpCari) inpCari.value = ""; return; }

    if (t.closest("#aksi-pin-pesan")) {
      var idR = ambilIdRuangSekarang();
      var terpilih = (typeof pesanDipilihAksi !== "undefined") ? pesanDipilihAksi : null;
      if (!idR || !terpilih) return;
      var namaPengirimPin = (terpilih.pengirimNomor === nomorHpSaya)
        ? "Anda"
        : (typeof ambilNamaTampil === "function" ? ambilNamaTampil(terpilih.pengirimNomor) : (terpilih.pengirimNama || "Anggota"));
      var cuplikan = terpilih.teks || (terpilih.sekaliLihat ? "[Foto 1x Lihat]" : (terpilih.voiceNote ? "[Voice Note]" : "[Pesan]"));
      var dataSimpan = {
        idPesan: terpilih.idPesan || terpilih.id || "",
        pengirimNama: namaPengirimPin,
        teks: String(cuplikan).slice(0, 140),
        timestamp: Date.now()
      };
      if (typeof tutupModePilihPesan === "function") tutupModePilihPesan();
      var m = bacaJson(KEY_PIN_MSG_LOKAL, {});
      m[idR] = dataSimpan;
      simpanJson(KEY_PIN_MSG_LOKAL, m);
      renderBannerPin(dataSimpan);
      if (typeof database !== "undefined") database.ref("pin_pesan/" + idR).set(dataSimpan).catch(function() {});
      return;
    }

    if (t.closest("#tombol-lepas-pin-pesan")) {
      var idR2 = ambilIdRuangSekarang();
      if (!idR2) return;
      var m2 = bacaJson(KEY_PIN_MSG_LOKAL, {});
      delete m2[idR2];
      simpanJson(KEY_PIN_MSG_LOKAL, m2);
      renderBannerPin(null);
      if (typeof database !== "undefined") database.ref("pin_pesan/" + idR2).remove().catch(function() {});
      return;
    }

    if (t.closest("#tombol-toggle-pin-chat")) {
      if (!targetManajemenId) return;
      var pMap = bacaJson(KEY_PIN_CHAT, {});
      if (pMap[targetManajemenId]) delete pMap[targetManajemenId];
      else pMap[targetManajemenId] = Date.now();
      simpanJson(KEY_PIN_CHAT, pMap);
      tutupModalPaksa("modal-manajemen-obrolan", false);
      if (typeof renderDaftarKontak === "function") renderDaftarKontak();
      return;
    }

    if (t.closest("#tombol-toggle-mute-chat")) {
      if (!targetManajemenId) return;
      var mMap = bacaJson(KEY_MUTE_CHAT, {});
      var statusBaruMute = !mMap[targetManajemenId];
      if (statusBaruMute) mMap[targetManajemenId] = true;
      else delete mMap[targetManajemenId];
      simpanJson(KEY_MUTE_CHAT, mMap);
      if (typeof nomorHpSaya !== "undefined" && nomorHpSaya && typeof database !== "undefined") {
        var nomorTargetM = targetManajemenId;
        if (targetManajemenId.indexOf("_") !== -1) {
          var bag = targetManajemenId.split("_");
          nomorTargetM = (bag[0] === nomorHpSaya) ? bag[1] : bag[0];
        }
        if (statusBaruMute) {
          database.ref("kontak_user/" + nomorHpSaya + "/" + nomorTargetM + "/dibisukan").set(true).catch(function() {});
        } else {
          database.ref("kontak_user/" + nomorHpSaya + "/" + nomorTargetM + "/dibisukan").remove().catch(function() {});
        }
      }
      sinkronMuteKeFirebase();
      tutupModalPaksa("modal-manajemen-obrolan", false);
      if (typeof renderDaftarKontak === "function") renderDaftarKontak();
      return;
    }

    var opsiSemBtn = t.closest(".tombol-opsi-sementara");
    if (opsiSemBtn) {
      var idRs = ambilIdRuangSekarang();
      var dur = Number(opsiSemBtn.getAttribute("data-durasi") || "0");
      durasiSementaraRuangIni = dur;
      var mSem = bacaJson(KEY_SEMENTARA_LOKAL, {});
      if (dur <= 0) delete mSem[idRs]; else mSem[idRs] = dur;
      simpanJson(KEY_SEMENTARA_LOKAL, mSem);
      perbaruiBannerTahap2(idRs);
      if (dur > 0) hapusPesanExpired(idRs, dur);
      if (idRs && typeof database !== "undefined") {
        if (dur <= 0) database.ref("aturan_sementara/" + idRs).remove().catch(function() {});
        else database.ref("aturan_sementara/" + idRs).set({ durasiMs: dur, updatedAt: Date.now() }).catch(function() {});
      }
      tutupModalPaksa("modal-pesan-sementara", false);
      return;
    }

    if (t.closest("#tombol-kelola-tahap2-chat")) {
      var idRk = ambilIdRuangSekarang();
      var adaJ = bacaJson(KEY_JADWAL, []).some(function(x) { return x.idRuang === idRk; });
      if (adaJ) bukaDialogJadwalLangsung();
      else bukaDialogSementaraLangsung();
      return;
    }
  });

  function cekDanKirimJadwalJatuhTempo() {
    if (typeof nomorHpSaya === "undefined" || !nomorHpSaya || typeof database === "undefined") return;
    var list = bacaJson(KEY_JADWAL, []);
    if (list.length === 0) return;
    var now = Date.now();
    var sisa = [];
    var berubah = false;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.waktuKirim <= now) {
        berubah = true;
        var namaSayaStr = (typeof inputNama !== "undefined" && inputNama && inputNama.value.trim()) ? inputNama.value.trim() : nomorHpSaya;
        var jamStr = (typeof ambilJamSekarang === "function") ? ambilJamSekarang() : new Date().toTimeString().slice(0, 5);
        var payload = {
          pengirimNomor: nomorHpSaya,
          pengirimNama: namaSayaStr,
          teks: it.teks,
          waktu: jamStr,
          timestamp: Date.now()
        };
        if (it.tipeTarget === "grup") {
          database.ref("chat_grup/" + it.kontakTarget).push(payload);
        } else if (typeof buatIdRuang === "function") {
          var idRp = buatIdRuang(nomorHpSaya, it.kontakTarget);
          payload.dibaca = false;
          database.ref("chat_pribadi/" + idRp).push(payload);
          if (typeof kirimAntreanNotifKePenerima === "function") {
            kirimAntreanNotifKePenerima(it.kontakTarget, namaSayaStr, it.teks, nomorHpSaya, "pribadi");
          }
        }
        database.ref("kontak_user/" + nomorHpSaya + "/__jadwal_antrean/" + it.id).remove().catch(function() {});
      } else {
        sisa.push(it);
      }
    }
    if (berubah) {
      simpanJson(KEY_JADWAL, sisa);
      perbaruiBannerTahap2(ambilIdRuangSekarang());
    }
  }

  setInterval(function() {
    if (typeof nomorHpSaya !== "undefined" && nomorHpSaya && nomorSyncSwTerakhir !== nomorHpSaya) {
      nomorSyncSwTerakhir = nomorHpSaya;
      sinkronMuteKeFirebase();
      daftarkanBackgroundSyncJadwal();
    }
    var idR = ambilIdRuangSekarang();
    if (idR && idR !== ruangTerakhirDipantau) {
      ruangTerakhirDipantau = idR;
      if (barCari) barCari.style.display = "none";
      pulihkanDraftRuang(idR);
      pasangListenerPin(idR);
      pasangListenerSementara(idR);
      perbaruiBannerTahap2(idR);
    }
    cekDanKirimJadwalJatuhTempo();
  }, 500);
})();

// ============================================================================
// MODUL TAMBAHAN v=63: PEMICU SCHEDULER SAAT KELUAR & INFO VERSI WEB DI MODAL UPDATE
// ============================================================================
(function() {
  var VERSI_WEB_SAAT_INI = "v63";

  function picuSchedulerCloudflare() {
    try {
      var rawJ = localStorage.getItem("ngobrolyuk_jadwal_pesan_v1");
      var arrJ = rawJ ? JSON.parse(rawJ) : [];
      if (arrJ && arrJ.length > 0) {
        fetch("https://ngobrolyukk-scheduler.myasinrc.workers.dev", { mode: "no-cors", keepalive: true }).catch(function() {});
      }
    } catch (e) {}
  }

  document.addEventListener("visibilitychange", function() {
    if (document.hidden) picuSchedulerCloudflare();
  });
  window.addEventListener("pagehide", picuSchedulerCloudflare);

  function sisipkanInfoVersiWebKeModalUpdate() {
    var modalAll = document.querySelectorAll("div");
    for (var i = 0; i < modalAll.length; i++) {
      var el = modalAll[i];
      if (el.innerText && el.innerText.indexOf("Pembaruan NgobrolYukk") !== -1 && el.innerText.indexOf("Versi aplikasi Anda saat ini") !== -1) {
        if (document.getElementById("box-versi-halaman-web")) return;
        var box = document.createElement("div");
        box.id = "box-versi-halaman-web";
        box.style.cssText = "margin-top:12px;padding:10px 12px;background:#f0f2f5;border-radius:10px;border:1px solid #d1d7db;display:flex;justify-content:space-between;align-items:center;gap:8px;";
        box.innerHTML = "<div style='font-size:12px;color:#111b21;'><div>Versi halaman web: <strong>" + VERSI_WEB_SAAT_INI + "</strong></div><small style='color:#667781;'>Sinkron otomatis dari server</small></div>";
        var btnWeb = document.createElement("button");
        btnWeb.type = "button";
        btnWeb.textContent = "Update Web";
        btnWeb.style.cssText = "border:none;background:#008069;color:#fff;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;";
        btnWeb.addEventListener("click", function() {
          btnWeb.textContent = "Memuat...";
          var hapusCache = ("caches" in window)
            ? caches.keys().then(function(ks) {
                return Promise.all(ks.map(function(k) { return k === "ngobrolyuk-meta-v1" ? Promise.resolve() : caches.delete(k); }));
              })
            : Promise.resolve();
          hapusCache.then(function() {
            var urlBaru = window.location.origin + window.location.pathname + "?web_v=" + Date.now();
            window.location.replace(urlBaru);
          });
        });
        box.appendChild(btnWeb);
        var targetCard = el.querySelector("div") || el;
        targetCard.appendChild(box);
        break;
      }
    }
  }

  document.addEventListener("click", function(ev) {
    if (ev.target && ev.target.closest && ev.target.closest("#tombol-cek-update, [id*='update']")) {
      setTimeout(sisipkanInfoVersiWebKeModalUpdate, 120);
    }
  });
  setInterval(sisipkanInfoVersiWebKeModalUpdate, 1000);
})();