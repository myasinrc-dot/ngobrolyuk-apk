package com.ngobrolyuk.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.core.app.NotificationCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

public class NgobrolYukFcmService extends FirebaseMessagingService {
    private static Ringtone ringtoneLatarBelakang = null;
    private static Vibrator vibratorLatarBelakang = null;
    private static final Handler timerStopOtomatis = new Handler(Looper.getMainLooper());
    private static final int ID_NOTIF_PANGGILAN = 991122;

    @Override
    public void onNewToken(String token) {
        super.onNewToken(token);
    }

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);
        Map<String, String> data = remoteMessage.getData();
        String targetTipe = (data != null && data.get("targetTipe") != null) ? data.get("targetTipe") : "";
        String judul = (data != null && data.get("judul") != null)
            ? data.get("judul")
            : (remoteMessage.getNotification() != null && remoteMessage.getNotification().getTitle() != null
                ? remoteMessage.getNotification().getTitle()
                : "NgobrolYukk");
        String isi = (data != null && data.get("isi") != null)
            ? data.get("isi")
            : (remoteMessage.getNotification() != null && remoteMessage.getNotification().getBody() != null
                ? remoteMessage.getNotification().getBody()
                : "Panggilan masuk...");

        if ("panggilan".equals(targetTipe)) {
            tanganiPanggilanMasukLatarBelakang(judul, isi);
        }
    }

    private void tanganiPanggilanMasukLatarBelakang(String judul, String isi) {
        bangunkanLayar();
        mulaiDeringDanGetarTerusMenerus(getApplicationContext());
        tampilkanNotifikasiPanggilanLayarPenuh(judul, isi);
    }

    private void bangunkanLayar() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.FULL_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "NgobrolYukk:IncomingCallWake"
                );
                wl.acquire(35000);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static synchronized void mulaiDeringDanGetarTerusMenerus(Context ctx) {
        if (ctx == null) return;
        hentikanDeringDanGetarTerusMenerus(ctx);
        try {
            Uri uriDering = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            ringtoneLatarBelakang = RingtoneManager.getRingtone(ctx.getApplicationContext(), uriDering);
            if (ringtoneLatarBelakang != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    ringtoneLatarBelakang.setLooping(true);
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    ringtoneLatarBelakang.setAudioAttributes(
                        new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    );
                }
                ringtoneLatarBelakang.play();
            }

            vibratorLatarBelakang = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibratorLatarBelakang != null && vibratorLatarBelakang.hasVibrator()) {
                long[] polaGetar = {0, 800, 400, 800, 400};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibratorLatarBelakang.vibrate(VibrationEffect.createWaveform(polaGetar, 0));
                } else {
                    vibratorLatarBelakang.vibrate(polaGetar, 0);
                }
            }

            final Context appCtx = ctx.getApplicationContext();
            timerStopOtomatis.postDelayed(() -> hentikanDeringDanGetarTerusMenerus(appCtx), 45000);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static synchronized void hentikanDeringDanGetarTerusMenerus(Context ctx) {
        timerStopOtomatis.removeCallbacksAndMessages(null);
        try {
            if (ringtoneLatarBelakang != null) {
                if (ringtoneLatarBelakang.isPlaying()) {
                    ringtoneLatarBelakang.stop();
                }
                ringtoneLatarBelakang = null;
            }
            if (vibratorLatarBelakang != null) {
                vibratorLatarBelakang.cancel();
                vibratorLatarBelakang = null;
            }
            if (ctx != null) {
                NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(ID_NOTIF_PANGGILAN);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private void tampilkanNotifikasiPanggilanLayarPenuh(String judul, String isi) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        String channelId = "notifikasi_panggilan_wa";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                channelId,
                "Notifikasi panggilan",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setSound(null, null);
            ch.enableVibration(false);
            nm.createNotificationChannel(ch);
        }

        Intent intentBuka = new Intent(this, MainActivity.class);
        intentBuka.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent piBuka = PendingIntent.getActivity(
            this, 0, intentBuka, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent intentStop = new Intent(this, StopDeringReceiver.class);
        PendingIntent piStop = PendingIntent.getBroadcast(
            this, 1, intentStop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(judul)
            .setContentText(isi)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setOngoing(true)
            .setAutoCancel(true)
            .setContentIntent(piBuka)
            .setFullScreenIntent(piBuka, true)
            .addAction(android.R.drawable.ic_menu_call, "Buka Panggilan", piBuka)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Matikan Dering", piStop);

        Notification notif = builder.build();
        notif.flags |= Notification.FLAG_INSISTENT | Notification.FLAG_ONGOING_EVENT;
        nm.notify(ID_NOTIF_PANGGILAN, notif);
    }

    public static class StopDeringReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            hentikanDeringDanGetarTerusMenerus(context);
        }
    }
}