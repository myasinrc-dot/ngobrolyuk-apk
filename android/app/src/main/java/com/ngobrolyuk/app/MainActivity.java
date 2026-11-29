package com.ngobrolyuk.app;

import android.Manifest;
import android.app.KeyguardManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {
    private PermissionRequest pendingWebPermissionRequest = null;
    private Ringtone ringtonePanggilan = null;
    private Vibrator vibratorPanggilan = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        aktifkanLayarPenuhPanggilan();
        buatSaluranNotifikasiLengkap();
        mintaSemuaIzinOtomatis();
        daftarkanBridgeVersiApk();
        konfigurasiWebViewAudioVideo();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        aktifkanLayarPenuhPanggilan();
    }

    @Override
    public void onStart() {
        super.onStart();
        daftarkanBridgeVersiApk();
        konfigurasiWebViewAudioVideo();
    }

    @Override
    public void onDestroy() {
        hentikanDeringNative();
        super.onDestroy();
    }

    private void buatSaluranNotifikasiLengkap() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            NotificationChannel chPesan = new NotificationChannel(
                "notifikasi_pesan_wa",
                "Notifikasi pesan",
                NotificationManager.IMPORTANCE_HIGH
            );
            chPesan.setDescription("Notifikasi pesan masuk pribadi");
            chPesan.enableVibration(true);
            nm.createNotificationChannel(chPesan);

            NotificationChannel chGrup = new NotificationChannel(
                "notifikasi_grup_wa",
                "Notifikasi grup",
                NotificationManager.IMPORTANCE_HIGH
            );
            chGrup.setDescription("Notifikasi pesan masuk grup");
            chGrup.enableVibration(true);
            nm.createNotificationChannel(chGrup);

            NotificationChannel chCall = new NotificationChannel(
                "notifikasi_panggilan_wa",
                "Notifikasi panggilan",
                NotificationManager.IMPORTANCE_HIGH
            );
            chCall.setDescription("Nada dering dan getar panggilan masuk");
            Uri ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            AudioAttributes attrCall = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
            chCall.setSound(ringtoneUri, attrCall);
            chCall.enableVibration(true);
            chCall.setVibrationPattern(new long[]{0, 800, 400, 800, 400});
            nm.createNotificationChannel(chCall);
        }
    }

    private void aktifkanLayarPenuhPanggilan() {
        NgobrolYukFcmService.hentikanDeringDanGetarTerusMenerus(this);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null) {
                km.requestDismissKeyguard(this, null);
            }
        }
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD |
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        );
    }

    private void mulaiDeringDanGetarNative() {
        try {
            if (ringtonePanggilan == null) {
                Uri uriDering = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
                ringtonePanggilan = RingtoneManager.getRingtone(getApplicationContext(), uriDering);
                if (ringtonePanggilan != null) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        ringtonePanggilan.setLooping(true);
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        ringtonePanggilan.setAudioAttributes(
                            new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build()
                        );
                    }
                }
            }
            if (ringtonePanggilan != null && !ringtonePanggilan.isPlaying()) {
                ringtonePanggilan.play();
            }

            if (vibratorPanggilan == null) {
                vibratorPanggilan = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vibratorPanggilan != null && vibratorPanggilan.hasVibrator()) {
                long[] polaGetar = {0, 800, 400, 800, 400};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibratorPanggilan.vibrate(VibrationEffect.createWaveform(polaGetar, 0));
                } else {
                    vibratorPanggilan.vibrate(polaGetar, 0);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void hentikanDeringNative() {
        NgobrolYukFcmService.hentikanDeringDanGetarTerusMenerus(this);
        try {
            if (ringtonePanggilan != null && ringtonePanggilan.isPlaying()) {
                ringtonePanggilan.stop();
            }
            if (vibratorPanggilan != null) {
                vibratorPanggilan.cancel();
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void konfigurasiWebViewAudioVideo() {
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setAllowFileAccess(true);
            settings.setAllowContentAccess(true);

            webView.setWebChromeClient(new BridgeWebChromeClient(this.bridge) {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(() -> {
                        boolean butuhAudio = false;
                        boolean butuhKamera = false;
                        for (String res : request.getResources()) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                                butuhAudio = true;
                            }
                            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                                butuhKamera = true;
                            }
                        }

                        List<String> izinKurang = new ArrayList<>();
                        if (butuhAudio && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            izinKurang.add(Manifest.permission.RECORD_AUDIO);
                        }
                        if (butuhKamera && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                            izinKurang.add(Manifest.permission.CAMERA);
                        }

                        if (!izinKurang.isEmpty()) {
                            pendingWebPermissionRequest = request;
                            ActivityCompat.requestPermissions(MainActivity.this, izinKurang.toArray(new String[0]), 102);
                        } else {
                            request.grant(request.getResources());
                        }
                    });
                }
            });
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 102 && pendingWebPermissionRequest != null) {
            try {
                pendingWebPermissionRequest.grant(pendingWebPermissionRequest.getResources());
            } catch (Exception e) {
                e.printStackTrace();
            } finally {
                pendingWebPermissionRequest = null;
            }
        }
    }

    private void daftarkanBridgeVersiApk() {
        try {
            PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
            final String appVersionName = pInfo.versionName != null ? pInfo.versionName : "";
            final int appVersionCode = pInfo.versionCode;

            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().addJavascriptInterface(new Object() {
                    @JavascriptInterface
                    public String getVersionName() {
                        return appVersionName;
                    }

                    @JavascriptInterface
                    public int getVersionCode() {
                        return appVersionCode;
                    }

                    @JavascriptInterface
                    public void bangunkanLayarPanggilan() {
                        runOnUiThread(() -> {
                            try {
                                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                                if (pm != null && !pm.isInteractive()) {
                                    PowerManager.WakeLock wl = pm.newWakeLock(
                                        PowerManager.FULL_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                                        "NgobrolYukk:CallWakeLock"
                                    );
                                    wl.acquire(20000);
                                }
                                aktifkanLayarPenuhPanggilan();
                                mulaiDeringDanGetarNative();
                                Intent intent = new Intent(MainActivity.this, MainActivity.class);
                                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                                startActivity(intent);
                            } catch (Exception e) {
                                e.printStackTrace();
                            }
                        });
                    }

                    @JavascriptInterface
                    public void matikanDeringPanggilan() {
                        runOnUiThread(() -> hentikanDeringNative());
                    }
                }, "NgobrolYukNative");
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void mintaSemuaIzinOtomatis() {
        List<String> daftarIzin = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            daftarIzin.add(Manifest.permission.CAMERA);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            daftarIzin.add(Manifest.permission.RECORD_AUDIO);
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.MODIFY_AUDIO_SETTINGS) != PackageManager.PERMISSION_GRANTED) {
            daftarIzin.add(Manifest.permission.MODIFY_AUDIO_SETTINGS);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                daftarIzin.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }
        if (!daftarIzin.isEmpty()) {
            ActivityCompat.requestPermissions(this, daftarIzin.toArray(new String[0]), 101);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            try {
                Intent intentOverlay = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()));
                startActivity(intentOverlay);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
}